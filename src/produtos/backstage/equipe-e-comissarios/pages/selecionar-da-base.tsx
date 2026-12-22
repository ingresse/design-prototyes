import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { Link01, Users01 } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Select } from "@/components/base/select/select";
import { adicionarComissariosNoEvento, alterarGrupo, comissarioDoGrupo, ingressosDoEvento } from "@/plataforma/comissarios";
import { useDoc } from "@/plataforma";
import { SEM_META, textoDasMetas, type RegrasDeMeta } from "@/plataforma/base-de-comissarios";
import { BackstageLayout } from "../../components/Backstage";
import { SeletorDeRede } from "../components/seletor-de-rede";
import { CabecalhoDaPagina } from "../../components/cabecalho-da-pagina";
import { RodapeDePaginacao, usePaginacao } from "../../components/rodape-de-paginacao";
import { BarraDaLista, CarregandoTabela, CartaoDaTabela, LinhaDaTabela, SemResultados, TituloDaLinha, VazioDaTabela } from "../../components/tabela";
import { useEventoAtual } from "../../eventos/data/eventos";
import { paraBusca } from "../../itens/components/escala";
import { moeda, plural, textoComissao } from "../../comissarios/components/comuns";
import { EditorDeCondicoes, validarCondicoes } from "../../comissarios/components/condicoes";
import { EditorDeMetas, metasValidas } from "../../comissarios/components/metas";
import { BASE_DE_COMISSARIOS, grupoDoComissario, linkDeInscricao, OPCOES_DE_CATEGORIA, useBaseComHistorico, type ComissarioComHistorico } from "../../comissarios/data/base";
import type { Condicoes } from "../../comissarios/data/comissarios";
import { BASE } from "../data/equipe";

/* ------------------------------------------------------------------ */
/*  Selecionar da base para o evento (BAS-35 a BAS-44). Passo 1: quem  */
/*  vende. Passo 2: condições e metas. Cada comissário vira um grupo.  */
/* ------------------------------------------------------------------ */

const PADRAO: Condicoes = { tipo: "percentual", comissao: 10, desconto: null };

export function SelecionarDaBase() {
    const navigate = useNavigate();
    const evento = useEventoAtual();
    const { carregando, organizacao, orgId, lista, estado } = useBaseComHistorico();
    const [passo, setPasso] = useState<1 | 2>(1);
    const [marcados, setMarcados] = useState<string[]>([]);
    const [rede, setRede] = useState<string[]>([]);
    /** Comissário trazido pelo seletor de rede → evento de onde veio. */
    const [daRede, setDaRede] = useState<Record<string, string>>({});
    const [busca, setBusca] = useState("");
    const [tipo, setTipo] = useState("todos");
    const [condicoes, setCondicoes] = useState<Condicoes>(PADRAO);
    const [proprias, setProprias] = useState<Record<string, Condicoes>>({});
    const [metas, setMetas] = useState<RegrasDeMeta>(SEM_META);
    const [tentou, setTentou] = useState(false);

    const documento = useDoc("eventos", evento.id);
    const ingressos = documento ? ingressosDoEvento(documento) : [];
    const doEvento = estado.grupos.filter((g) => g.eventoId === evento.id);
    const disponiveis = useMemo(
        () => lista.filter((c) => c.status === "aprovado" && !doEvento.some((g) => grupoDoComissario(g, c))).sort((a, b) => b.receita - a.receita),
        [lista, estado.grupos, evento.id],
    );
    const termo = paraBusca(busca.trim());
    const filtrados = disponiveis.filter((c) => (tipo === "todos" || c.categorias.includes(tipo)) && (!termo || paraBusca(`${c.nome} ${c.cidade ?? ""} ${c.responsavel.email}`).includes(termo)));
    const paginacao = usePaginacao(filtrados, [busca, tipo]);
    const escolhidos = disponiveis.filter((c) => marcados.includes(c.id));

    // Rede de outros eventos (BAS-36): o mais recente primeiro, só quem ainda pode ser incluído.
    const eventosDaRede = useMemo(() => {
        const inicio = (e: { sessoes?: { inicio: string }[] }) => e.sessoes?.[0]?.inicio ?? "";
        return (organizacao?.eventos ?? [])
            .filter((e) => e.id !== evento.id)
            .map((e) => ({ e, comissarios: disponiveis.filter((c) => c.historico.some((h) => h.eventoId === e.id)).length }))
            .filter((x) => x.comissarios > 0)
            .sort((a, b) => inicio(b.e).localeCompare(inicio(a.e)))
            .map(({ e, comissarios }) => ({ id: e.id, nome: e.nome, capa: e.capa, data: dataDoEvento(inicio(e)), local: e.local, comissarios }));
    }, [organizacao, disponiveis, evento.id]);
    const escolherRede = (ids: string[]) => {
        const emOrdem = eventosDaRede.filter((e) => ids.includes(e.id));
        // De onde vem cada pessoa: o evento escolhido mais recente em que ela vendeu.
        const origem: Record<string, string> = {};
        for (const c of disponiveis) {
            const fonte = emOrdem.find((e) => c.historico.some((h) => h.eventoId === e.id));
            const marcadaNaMao = marcados.includes(c.id) && !(c.id in daRede);
            if (fonte && !marcadaNaMao) origem[c.id] = fonte.id;
        }
        // Quem foi desmarcado na lista continua de fora; quem foi marcado na mão continua marcado.
        const dispensados = Object.keys(daRede).filter((id) => !marcados.includes(id));
        setMarcados([...marcados.filter((id) => !(id in daRede)), ...Object.keys(origem).filter((id) => !dispensados.includes(id))]);
        setProprias((p) => {
            const novo = { ...p };
            for (const id of new Set([...Object.keys(daRede), ...Object.keys(origem)])) {
                if (daRede[id] === origem[id]) continue;
                const condicoesDeLa = disponiveis.find((c) => c.id === id)?.historico.find((h) => h.eventoId === origem[id])?.grupo.condicoes;
                if (condicoesDeLa) novo[id] = condicoesDeLa;
                else delete novo[id];
            }
            return novo;
        });
        setRede(emOrdem.map((e) => e.id));
        setDaRede(origem);
    };
    const daRedeMarcados = Object.keys(daRede).filter((id) => marcados.includes(id)).length;

    // O combinado com a pessoa vem preenchido (BAS-63); quem não tem acordo recebe o do evento.
    const condicoesDe = (c: ComissarioComHistorico) => proprias[c.id] ?? c.acordo?.condicoes ?? condicoes;
    // No evento só se marca e desmarca (BAS-65): desmarcar quem já está desativa o grupo e guarda as vendas.
    const incluidos = lista.filter((c) => doEvento.some((g) => g.ativo && grupoDoComissario(g, c)));
    const tirar = (c: ComissarioComHistorico) => {
        for (const g of doEvento.filter((x) => grupoDoComissario(x, c))) alterarGrupo(g.id, (x) => ({ ...x, ativo: false }));
        toast.success(`${c.nome} saiu deste evento. As vendas ficam no histórico.`);
    };
    const valido = Object.keys(validarCondicoes(condicoes)).length === 0 && metasValidas(metas) && escolhidos.every((c) => Object.keys(validarCondicoes(condicoesDe(c))).length === 0);
    const voltar = () => navigate(BASE);

    const incluir = () => {
        if (!valido) {
            setTentou(true);
            toast.error("Revise os campos marcados.");
            return;
        }
        adicionarComissariosNoEvento(
            evento.id,
            orgId,
            escolhidos.map((c) => ({
                comissarioBaseId: c.id,
                nome: c.nome,
                responsavel: c.responsavel.email,
                pessoas: [{ email: c.responsavel.email, nome: c.responsavel.nome }, ...c.membros.filter((m) => m.status === "ativo").map((m) => ({ email: m.email, nome: m.nome }))],
                condicoes: condicoesDe(c),
                metas,
            })),
        );
        toast.success(`${plural(escolhidos.length, "comissário incluído", "comissários incluídos")} em ${evento.nome}. O link de convite está em cada grupo.`);
        voltar();
    };

    const alternar = (id: string, v: boolean) => setMarcados((m) => (v ? [...m, id] : m.filter((x) => x !== id)));
    const todosMarcados = filtrados.length > 0 && filtrados.every((c) => marcados.includes(c.id));

    return (
        <BackstageLayout activeSection="equipe-e-comissarios" activeItem="equipe-e-comissarios">
            <div className="flex min-w-0 flex-1 flex-col gap-6">
                <CabecalhoDaPagina
                    voltar={{ rotulo: passo === 1 ? "Equipe e comissários" : "Quem vende", onClick: passo === 1 ? voltar : () => setPasso(1) }}
                    titulo={passo === 1 ? "Quem vai vender" : "Condições do evento"}
                    subtitulo={passo === 1 ? `Escolha da sua base quem vende ${evento.nome}. Cada comissário vira um grupo do evento.` : `Passo 2 de 2. Valem para ${plural(escolhidos.length, "comissário", "comissários")} em ${evento.nome}; dá para mudar um a um.`}
                />

                {carregando ? (
                    <CarregandoTabela linhas={5} rotulo="Carregando sua base" />
                ) : disponiveis.length === 0 && incluidos.length === 0 ? (
                    <VazioDaTabela
                        icone={Users01}
                        titulo={lista.some((c) => c.status === "aprovado") ? "Toda a sua base já está neste evento" : "Sua base está vazia"}
                        texto="Adicione comissários à base para incluí-los no evento."
                        acao={
                            <Button size="md" onClick={() => navigate(BASE_DE_COMISSARIOS)}>
                                Abrir a base
                            </Button>
                        }
                    />
                ) : passo === 1 ? (
                    <div className="flex flex-col gap-4">
                        <BarraDaLista busca={{ valor: busca, onChange: setBusca, placeholder: "Nome, cidade ou e-mail", rotulo: "Buscar comissário" }}>
                            <div className="w-full sm:w-44">
                                <Select size="sm" aria-label="Categoria" selectedKey={tipo} onSelectionChange={(k) => k && setTipo(String(k))} items={[{ id: "todos", label: "Todas as categorias" }, ...OPCOES_DE_CATEGORIA]}>
                                    {(item) => (
                                        <Select.Item id={item.id} selectionIndicator="none">
                                            {item.label}
                                        </Select.Item>
                                    )}
                                </Select>
                            </div>
                            {eventosDaRede.length > 0 && <SeletorDeRede eventos={eventosDaRede} escolhidos={rede} onChange={escolherRede} />}
                            <Button
                                size="sm"
                                color="secondary"
                                iconLeading={Link01}
                                onClick={() => {
                                    void navigator.clipboard?.writeText(linkDeInscricao(orgId, evento.id));
                                    toast.success("Link de inscrição deste evento copiado.", { action: { label: "Abrir", onClick: () => window.open(linkDeInscricao(orgId, evento.id), "_blank") } });
                                }}
                            >
                                Copiar link de inscrição
                            </Button>
                        </BarraDaLista>
                        {incluidos.length > 0 && (
                            <CartaoDaTabela>
                                <p className="border-b border-secondary bg-secondary_subtle px-5 py-3 text-sm font-semibold text-secondary md:px-6">Já vendem este evento. Desmarque para tirar.</p>
                                <ul className="flex flex-col divide-y divide-secondary">
                                    {incluidos.map((c) => (
                                        <LinhaDaTabela key={c.id}>
                                            <Checkbox aria-label={`Tirar ${c.nome} deste evento`} isSelected onChange={() => tirar(c)} />
                                            <TituloDaLinha titulo={c.nome} apoio={c.responsavel.email} />
                                        </LinhaDaTabela>
                                    ))}
                                </ul>
                            </CartaoDaTabela>
                        )}
                        {rede.length > 0 && (
                            <p role="status" className="text-sm text-tertiary">
                                {plural(daRedeMarcados, "comissário marcado", "comissários marcados")} de {rede.length === 1 ? eventosDaRede.find((e) => e.id === rede[0])?.nome : `${rede.length} eventos`}, com as condições do evento mais recente de cada um.
                            </p>
                        )}
                        <CartaoDaTabela>
                            {filtrados.length === 0 ? (
                                <SemResultados
                                    texto="Nenhum comissário encontrado com essa busca ou esse filtro."
                                    onLimpar={() => {
                                        setBusca("");
                                        setTipo("todos");
                                    }}
                                />
                            ) : (
                                <>
                                    <div className="border-b border-secondary bg-secondary_subtle px-5 py-3 md:px-6">
                                        <Checkbox
                                            label={`Selecionar ${filtrados.length === 1 ? "o comissário" : `os ${filtrados.length} comissários`}`}
                                            isSelected={todosMarcados}
                                            isIndeterminate={!todosMarcados && filtrados.some((c) => marcados.includes(c.id))}
                                            onChange={(v) => setMarcados((m) => (v ? [...new Set([...m, ...filtrados.map((c) => c.id)])] : m.filter((id) => !filtrados.some((c) => c.id === id))))}
                                        />
                                    </div>
                                    <ul className="flex flex-col divide-y divide-secondary">
                                        {paginacao.visiveis.map((c) => (
                                            <LinhaDaTabela key={c.id} interativa selecionada={marcados.includes(c.id)}>
                                                <Checkbox aria-label={`Selecionar ${c.nome}`} isSelected={marcados.includes(c.id)} onChange={(v) => alternar(c.id, v)} />
                                                <TituloDaLinha
                                                    titulo={c.nome}
                                                    apoio={
                                                        <span className="block whitespace-normal">
                                                            <span className="block break-all">{c.responsavel.email}</span>
                                                            <span className="block">{c.responsavel.telefone ?? "Sem WhatsApp"}</span>
                                                        </span>
                                                    }
                                                />
                                                <span className="shrink-0 border-l border-secondary pl-4 text-right text-sm tabular-nums">
                                                    {c.vendidos > 0 ? (
                                                        <>
                                                            <span className="block font-medium text-primary">{moeda(c.receita)}</span>
                                                            <span className="text-tertiary">{plural(c.historico.length, "evento", "eventos")}</span>
                                                        </>
                                                    ) : (
                                                        <span className="text-tertiary">Nenhuma venda</span>
                                                    )}
                                                </span>
                                            </LinhaDaTabela>
                                        ))}
                                    </ul>
                                    {filtrados.length > 10 && <RodapeDePaginacao {...paginacao} />}
                                </>
                            )}
                        </CartaoDaTabela>
                        <div className="sticky bottom-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-primary p-4 shadow-lg ring-1 ring-secondary">
                            <span role="status" className="text-sm font-medium text-secondary">
                                {plural(escolhidos.length, "selecionado", "selecionados")}
                            </span>
                            <Button size="md" isDisabled={escolhidos.length === 0} onClick={() => setPasso(2)}>
                                Definir condições
                            </Button>
                        </div>
                    </div>
                ) : (
                    <div className="flex max-w-3xl flex-col gap-6">
                        <Cartao titulo="Comissão" apoio="Vale para quem ainda não tem condição combinada.">
                            <EditorDeCondicoes valor={condicoes} onChange={setCondicoes} erros={validarCondicoes(condicoes)} mostrarErros={tentou} />
                        </Cartao>
                        <Cartao titulo="Metas" apoio="Opcional.">
                            <EditorDeMetas ingressos={ingressos} valor={metas} onChange={setMetas} mostrarErros={tentou} />
                            <p className="text-sm text-tertiary">{textoDasMetas(metas)}.</p>
                        </Cartao>
                        <Cartao titulo={`Selecionados (${escolhidos.length})`} apoio="Quem tem condição combinada já vem com ela.">
                            <ul className="flex flex-col divide-y divide-secondary">
                                {escolhidos.map((c) => (
                                    <li key={c.id} className="flex flex-col gap-4 py-3">
                                        <div className="flex items-center justify-between gap-3">
                                            <TituloDaLinha titulo={c.nome} apoio={`${textoComissao(condicoesDe(c))}${proprias[c.id] ? ", só neste evento" : c.acordo?.condicoes ? ", combinada com a pessoa" : ""}`} />
                                            <Button
                                                size="sm"
                                                color="link-color"
                                                onClick={() =>
                                                    setProprias((p) => {
                                                        const { [c.id]: atual, ...resto } = p;
                                                        return atual ? resto : { ...p, [c.id]: { ...condicoesDe(c) } };
                                                    })
                                                }
                                            >
                                                {proprias[c.id] ? "Desfazer" : "Ajustar neste evento"}
                                            </Button>
                                        </div>
                                        {proprias[c.id] && (
                                            <div className="rounded-xl bg-secondary_subtle p-4">
                                                <EditorDeCondicoes valor={proprias[c.id]} onChange={(v) => setProprias((p) => ({ ...p, [c.id]: v }))} erros={validarCondicoes(proprias[c.id])} mostrarErros={tentou} />
                                            </div>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </Cartao>
                        <p className="text-sm text-tertiary">Cada grupo vende todos os ingressos pelo link. Para limitar ingressos ou cota, abra o canal Comissário do grupo.</p>
                        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                            <Button size="lg" color="secondary" onClick={() => setPasso(1)}>
                                Voltar
                            </Button>
                            <Button size="lg" onClick={incluir} isDisabled={escolhidos.length === 0}>
                                Incluir {plural(escolhidos.length, "comissário", "comissários")}
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        </BackstageLayout>
    );
}

/** "21 nov 2026", como na lista de Finanças. */
const dataDoEvento = (iso: string) => {
    if (!iso) return "";
    const d = new Date(iso.length === 10 ? `${iso}T12:00` : iso);
    return `${String(d.getDate()).padStart(2, "0")} ${d.toLocaleString("pt-BR", { month: "short" }).replace(".", "")} ${d.getFullYear()}`;
};

const Cartao = ({ titulo, apoio, children }: { titulo: string; apoio?: string; children: React.ReactNode }) => (
    <section className="flex flex-col gap-4 rounded-2xl bg-primary p-5 ring-1 ring-secondary md:p-6">
        <div>
            <h2 className="text-lg font-semibold text-primary">{titulo}</h2>
            {apoio && <p className="text-sm text-tertiary">{apoio}</p>}
        </div>
        {children}
    </section>
);
