import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { RefreshCcw01, Users01 } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Select } from "@/components/base/select/select";
import { adicionarComissariosNoEvento, comissarioDoGrupo } from "@/plataforma/comissarios";
import { SEM_META, textoDasMetas, type RegrasDeMeta } from "@/plataforma/base-de-comissarios";
import { BackstageLayout } from "../../components/Backstage";
import { CabecalhoDaPagina } from "../../components/cabecalho-da-pagina";
import { RodapeDePaginacao, usePaginacao } from "../../components/rodape-de-paginacao";
import { BarraDaLista, CarregandoTabela, CartaoDaTabela, LinhaDaTabela, SemResultados, TituloDaLinha, VazioDaTabela } from "../../components/tabela";
import { useEventoAtual } from "../../eventos/data/eventos";
import { paraBusca } from "../../itens/components/escala";
import { moeda, plural, textoComissao } from "../../comissarios/components/comuns";
import { EditorDeCondicoes, validarCondicoes } from "../../comissarios/components/condicoes";
import { EditorDeMetas, metasValidas } from "../../comissarios/components/metas";
import { BASE_DE_COMISSARIOS, grupoDoComissario, ROTULO_TIPO, TIPOS_DE_EVENTO, useBaseComHistorico, type ComissarioComHistorico } from "../../comissarios/data/base";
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
    const [busca, setBusca] = useState("");
    const [tipo, setTipo] = useState("todos");
    const [condicoes, setCondicoes] = useState<Condicoes>(PADRAO);
    const [proprias, setProprias] = useState<Record<string, Condicoes>>({});
    const [metas, setMetas] = useState<RegrasDeMeta>(SEM_META);
    const [tentou, setTentou] = useState(false);

    const doEvento = estado.grupos.filter((g) => g.eventoId === evento.id);
    const disponiveis = useMemo(
        () => lista.filter((c) => c.status === "aprovado" && !doEvento.some((g) => grupoDoComissario(g, c))).sort((a, b) => b.receita - a.receita),
        [lista, estado.grupos, evento.id],
    );
    const termo = paraBusca(busca.trim());
    const filtrados = disponiveis.filter((c) => (tipo === "todos" || c.tiposDeEvento.includes(tipo)) && (!termo || paraBusca(`${c.nome} ${c.cidade ?? ""} ${c.responsavel.email}`).includes(termo)));
    const paginacao = usePaginacao(filtrados, [busca, tipo]);
    const escolhidos = disponiveis.filter((c) => marcados.includes(c.id));

    // Rede do evento anterior: o outro evento com comissários e a data mais próxima antes deste (ou a mais recente).
    const anterior = useMemo(() => {
        const eventos = organizacao?.eventos ?? [];
        const comRede = eventos.filter((e) => e.id !== evento.id && disponiveis.some((c) => c.historico.some((h) => h.eventoId === e.id)));
        const inicio = (e: (typeof eventos)[number]) => e.sessoes?.[0]?.inicio ?? "";
        return comRede.sort((a, b) => inicio(b).localeCompare(inicio(a)))[0];
    }, [organizacao, disponiveis, evento.id]);
    const repetir = () => {
        if (!anterior) return;
        const daRede = disponiveis.filter((c) => c.historico.some((h) => h.eventoId === anterior.id));
        setMarcados((m) => [...new Set([...m, ...daRede.map((c) => c.id)])]);
        // Quem já tinha condição naquele evento mantém a dele.
        setProprias((p) => {
            const novo = { ...p };
            for (const c of daRede) {
                const g = c.historico.find((h) => h.eventoId === anterior.id)?.grupo;
                if (g?.condicoes) novo[c.id] = g.condicoes;
            }
            return novo;
        });
        toast.success(`${plural(daRede.length, "comissário", "comissários")} de ${anterior.nome} selecionados, com as condições de lá.`);
    };

    const condicoesDe = (c: ComissarioComHistorico) => proprias[c.id] ?? condicoes;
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
                ) : disponiveis.length === 0 ? (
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
                                <Select size="sm" aria-label="Tipo de evento" selectedKey={tipo} onSelectionChange={(k) => k && setTipo(String(k))} items={[{ id: "todos", label: "Todos os tipos" }, ...TIPOS_DE_EVENTO.map((t) => ({ id: t, label: t }))]}>
                                    {(item) => (
                                        <Select.Item id={item.id} selectionIndicator="none">
                                            {item.label}
                                        </Select.Item>
                                    )}
                                </Select>
                            </div>
                            {anterior && (
                                <Button size="sm" color="secondary" iconLeading={RefreshCcw01} onClick={repetir}>
                                    Repetir rede de {anterior.nome}
                                </Button>
                            )}
                        </BarraDaLista>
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
                                                <TituloDaLinha titulo={c.nome} apoio={[ROTULO_TIPO[c.tipo], c.cidade, c.tiposDeEvento.join(" e ")].filter(Boolean).join(", ")} />
                                                <span className="shrink-0 text-right text-sm tabular-nums">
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
                        <Cartao titulo="Comissão" apoio="Vale para as próximas vendas de cada grupo.">
                            <EditorDeCondicoes valor={condicoes} onChange={setCondicoes} erros={validarCondicoes(condicoes)} mostrarErros={tentou} />
                        </Cartao>
                        <Cartao titulo="Metas" apoio="Opcional.">
                            <EditorDeMetas valor={metas} onChange={setMetas} mostrarErros={tentou} />
                            <p className="text-sm text-tertiary">{textoDasMetas(metas)}.</p>
                        </Cartao>
                        <Cartao titulo={`Selecionados (${escolhidos.length})`} apoio="Mude a comissão de quem ganha diferente.">
                            <ul className="flex flex-col divide-y divide-secondary">
                                {escolhidos.map((c) => (
                                    <li key={c.id} className="flex flex-col gap-4 py-3">
                                        <div className="flex items-center justify-between gap-3">
                                            <TituloDaLinha titulo={c.nome} apoio={`${textoComissao(condicoesDe(c))}${proprias[c.id] ? ", só deste grupo" : ""}`} />
                                            <Button
                                                size="sm"
                                                color="link-color"
                                                onClick={() =>
                                                    setProprias((p) => {
                                                        const { [c.id]: atual, ...resto } = p;
                                                        return atual ? resto : { ...p, [c.id]: { ...condicoes } };
                                                    })
                                                }
                                            >
                                                {proprias[c.id] ? "Usar a do evento todo" : "Mudar só este"}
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

const Cartao = ({ titulo, apoio, children }: { titulo: string; apoio?: string; children: React.ReactNode }) => (
    <section className="flex flex-col gap-4 rounded-2xl bg-primary p-5 ring-1 ring-secondary md:p-6">
        <div>
            <h2 className="text-lg font-semibold text-primary">{titulo}</h2>
            {apoio && <p className="text-sm text-tertiary">{apoio}</p>}
        </div>
        {children}
    </section>
);
