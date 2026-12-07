import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { CalendarPlus01, ChevronDown, ChevronLeft, ChevronRight, Edit01, HomeLine, Plus, Trash01 } from "@untitledui/icons";
import { Dialog, Modal, ModalOverlay } from "@/components/application/modals/modal";
import { BadgeWithDot } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Input } from "@/components/base/input/input";
import { Select } from "@/components/base/select/select";
import { Surgir } from "@/components/foundations/transicao";
import {
    estadoDaAbertura,
    excluirAberturaDePacotes,
    lerPacotesMultieventos,
    multieventosEncerrado,
    novoIdDeConfiguracao,
    pacotesDaAbertura,
    pacotesDoMultieventos,
    PUBLICOS_DO_PACOTE,
    publicosDoPacote,
    salvarAberturaDePacotes,
    situacaoDoPacote,
    type AberturaDePacotes,
    type ConfiguracaoDaAbertura,
    type EstadoDosPacotes,
    type PacoteMultieventos,
    type PublicoDoPacote,
} from "@/plataforma";
import { cx } from "@/utils/cx";
import { CheckboxSelect } from "../../components/CheckboxSelect";
import { ModalDeConfirmacao } from "../../components/modal-de-confirmacao";
import { SemResultados, VazioDaTabela } from "../../components/tabela";
import { TITULO_PAGINA } from "../../components/titulo-pagina";
import { Aviso } from "../components/aviso";
import { CampoDataHora } from "../components/campo-data-hora";
import { MolduraDoMultieventos } from "../components/moldura-do-multieventos";
import { rotaDoMultieventos, useMultieventosDaRota } from "../data/plataforma";

/*
 * Aberturas de vendas do pacote multieventos (PMV-50 a PMV-56), com a cara e o jeito da tela
 * Aberturas de vendas do Backstage de hoje: breadcrumb e "Nova abertura" no topo, voltar e título,
 * filtros (Público alvo e Pacotes; sem "Grupos de ingressos", porque pacote não tem grupo) e cada
 * abertura num cartão sanfona: nome, período, excluir, editar e abrir. Aberta, mostra as linhas de
 * configuração: Vender para (um ou mais públicos), Pacotes e Canais de vendas (só o site, travado),
 * com a lixeira da linha, "Nova configuração" e "Salvar".
 */

const T = {
    titulo: "Aberturas de vendas",
    inicio: "Pacotes multieventos",
    voltar: (nome: string) => `Voltar para os pacotes de ${nome}`,
    nova: "Nova abertura",
    filtros: {
        publico: "Público alvo",
        publicoPlaceholder: "Filtrar por público-alvo",
        pacotes: "Pacotes",
        pacotesPlaceholder: "Filtrar por pacote",
        todos: "Todos",
    },
    nadaNoFiltro: "Nenhuma abertura com esse filtro.",
    vazio: "Nenhuma abertura de vendas",
    vazioDica: "Sem abertura, os pacotes não aparecem no site. Crie uma e diga para quem vende cada pacote.",
    estados: { vigente: "Vigente", agendada: "Agendada", encerrada: "Encerrada" },
    semVender: (n: number) => (n === 1 ? "1 pacote não está vendendo" : `${n} pacotes não estão vendendo`),
    periodo: (inicio: string, fim: string) => `${inicio} - ${fim}`,
    excluir: "Excluir abertura",
    editar: "Editar abertura",
    abrir: "Expandir",
    fechar: "Recolher",
    colunas: { publico: "Vender para", pacotes: "Pacotes", canais: "Canais de vendas" },
    selecionar: "Clique para selecionar",
    publicosSelecionados: (n: number) => `${n} públicos selecionados`,
    pacotesSelecionados: (n: number) => `${n} selecionados`,
    site: "Site",
    removerConfig: (n: number) => `Remover configuração ${n}`,
    novaConfig: "Nova configuração",
    salvar: "Salvar",
    naoSalvo: "Alterações não salvas",
    semConfig: "Adicione uma configuração: sem ela, esta abertura não vende nada.",
    desligado: "Desligado. Ligue em Pacotes.",
    semPublico: "Sem ingressos para os públicos escolhidos",
    parado: "Parado: ",
    erros: {
        publico: (n: number) => `Linha ${n}: escolha para quem vender.`,
        pacotes: (n: number) => `Linha ${n}: escolha pelo menos um pacote.`,
        conflito: (pacote: string, publico: string, abertura: string) =>
            `"${pacote}" já vende para ${publico} na abertura "${abertura}" no mesmo período. Tire o pacote de uma delas ou ajuste as datas.`,
    },
    corrija: "Corrija para salvar",
    salva: "Abertura salva",
    salvaParados: (nomes: string) => `Atenção: ${nomes} está parado e não aparece no site.`,
    salvaPublicado: "Os pacotes aparecem no site no período da abertura.",
    salvaRascunho: "Publique o pacote multieventos para os pacotes aparecerem no site.",
    excluirTitulo: "Excluir abertura?",
    excluirDescricao: "Os pacotes dela deixam de vender neste período. Esta ação não pode ser desfeita.",
    excluida: (nome: string) => `${nome} excluída`,
    modal: {
        nova: "Nova abertura de vendas",
        editar: "Editar abertura de vendas",
        programado: "Pacote multieventos vigente",
        nome: "Nome",
        nomePlaceholder: "Ex.: Pré-venda Sócio Ouro, venda geral",
        nomeDica: "Este nome será exibido para o comprador.",
        dataInicio: "Data de início",
        horaInicio: "Hora de início",
        dataFim: "Data de término",
        horaFim: "Hora de término",
        voltar: "Voltar",
        salvar: "Salvar",
        erros: {
            nome: "Dê um nome à abertura.",
            inicio: "Escolha a data e a hora de início.",
            fim: "Escolha a data e a hora de término.",
            fimAntes: "Escolha um fim depois do começo.",
            fimDepois: (data: string) => `O fim passa do fim do pacote multieventos (${data}).`,
        },
        criada: (nome: string) => `${nome} criada`,
        criadaDica: "Agora diga para quem vender e quais pacotes.",
    },
};

const MESES = ["jan.", "fev.", "mar.", "abr.", "mai.", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."];
/** "2027-02-15T10:00" → "15 de fev. às 10:00", como na tela Aberturas de vendas. */
const dataHora = (iso: string) => {
    const d = new Date(iso);
    return `${d.getDate()} de ${MESES[d.getMonth()]} às ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};
const dataHoraNumerica = (iso: string) => new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

const iguais = (a: ConfiguracaoDaAbertura[], b: ConfiguracaoDaAbertura[]) => JSON.stringify(a) === JSON.stringify(b);

export function AberturasDoMultieventos() {
    const { E, multieventos: m } = useMultieventosDaRota();
    const navegar = useNavigate();
    const [abertaId, setAbertaId] = useState<string | null>(null);
    const [modal, setModal] = useState<{ abertura?: AberturaDePacotes } | null>(null);
    const [excluindo, setExcluindo] = useState<AberturaDePacotes | null>(null);
    const [filtroPublico, setFiltroPublico] = useState<string>("todos");
    const [filtroPacote, setFiltroPacote] = useState<string>("todos");
    // Rascunho das configurações de cada abertura, até "Salvar". Recolher não perde o que foi feito.
    const [rascunhos, setRascunhos] = useState<Record<string, ConfiguracaoDaAbertura[]>>({});

    const pacotes = useMemo(() => (m ? pacotesDoMultieventos(E, m) : []), [E, m]);
    if (!m) return null;
    const encerrado = multieventosEncerrado(m);
    const publicos = (Object.keys(PUBLICOS_DO_PACOTE) as PublicoDoPacote[]).filter((p) => p === "geral" || m.programaDeMembros);

    const filtradas = [...m.aberturas]
        .sort((a, b) => +new Date(a.inicio) - +new Date(b.inicio))
        .filter((a) => filtroPublico === "todos" || a.configuracoes.some((c) => c.publicos.includes(filtroPublico as PublicoDoPacote)))
        .filter((a) => filtroPacote === "todos" || pacotesDaAbertura(a).includes(filtroPacote));
    const filtrando = filtroPublico !== "todos" || filtroPacote !== "todos";

    const novaAbertura = () => setModal({});

    return (
        <MolduraDoMultieventos multieventos={m} atual="aberturas">
            {/* Breadcrumb e a ação principal, como na tela Aberturas de vendas do Backstage. */}
            <div data-linha-do-titulo className="flex min-h-10 flex-wrap items-center justify-between gap-3">
                <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm text-tertiary">
                    <ButtonUtility size="sm" color="tertiary" icon={HomeLine} tooltip={T.inicio} onClick={() => navegar("/backstage/pacotes")} />
                    <ChevronRight className="size-4 shrink-0 text-fg-quaternary" aria-hidden="true" />
                    <span className="truncate max-sm:hidden">{m.nome}</span>
                    <ChevronRight className="size-4 shrink-0 text-fg-quaternary max-sm:hidden" aria-hidden="true" />
                    <span aria-current="page" className="shrink-0 rounded-md bg-secondary px-2 py-0.5 font-medium text-secondary">
                        {T.titulo}
                    </span>
                </nav>
                {!encerrado && m.aberturas.length > 0 && (
                    <Button size="md" color="secondary" iconLeading={Plus} onClick={novaAbertura}>
                        {T.nova}
                    </Button>
                )}
            </div>
            <header className="flex items-center gap-3">
                <ButtonUtility size="sm" color="secondary" icon={ChevronLeft} tooltip={T.voltar(m.nome)} onClick={() => navegar(rotaDoMultieventos(m.id, "pacotes"))} />
                <h1 className={TITULO_PAGINA}>{T.titulo}</h1>
            </header>

            {!m.aberturas.length ? (
                <div className="rounded-2xl bg-primary ring-1 ring-secondary">
                    <VazioDaTabela
                        icone={CalendarPlus01}
                        titulo={T.vazio}
                        texto={T.vazioDica}
                        acao={
                            !encerrado && (
                                <Button iconLeading={Plus} onClick={novaAbertura}>
                                    {T.nova}
                                </Button>
                            )
                        }
                    />
                </div>
            ) : (
                <>
                    <div className="grid gap-4 md:grid-cols-2">
                        <Select
                            label={T.filtros.publico}
                            placeholder={T.filtros.publicoPlaceholder}
                            selectedKey={filtroPublico}
                            onSelectionChange={(k) => setFiltroPublico(String(k))}
                            items={[{ id: "todos", label: T.filtros.todos }, ...publicos.map((p) => ({ id: p, label: PUBLICOS_DO_PACOTE[p] }))]}
                        >
                            {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                        </Select>
                        <Select
                            label={T.filtros.pacotes}
                            placeholder={T.filtros.pacotesPlaceholder}
                            selectedKey={filtroPacote}
                            onSelectionChange={(k) => setFiltroPacote(String(k))}
                            items={[{ id: "todos", label: T.filtros.todos }, ...pacotes.map((p) => ({ id: p.id, label: p.nome }))]}
                        >
                            {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                        </Select>
                    </div>

                    {filtrando && !filtradas.length ? (
                        <div className="rounded-2xl bg-primary ring-1 ring-secondary">
                            <SemResultados
                                texto={T.nadaNoFiltro}
                                onLimpar={() => {
                                    setFiltroPublico("todos");
                                    setFiltroPacote("todos");
                                }}
                            />
                        </div>
                    ) : (
                        <ul className="flex flex-col gap-4">
                            {filtradas.map((a) => (
                                <li key={a.id}>
                                    <CartaoDaAbertura
                                        E={E}
                                        multieventos={m}
                                        abertura={a}
                                        publicos={publicos}
                                        somenteLeitura={encerrado}
                                        aberta={abertaId === a.id}
                                        onAlternar={() => setAbertaId((x) => (x === a.id ? null : a.id))}
                                        onEditar={() => setModal({ abertura: a })}
                                        onExcluir={() => setExcluindo(a)}
                                        rascunho={rascunhos[a.id] ?? a.configuracoes}
                                        onRascunho={(c) => setRascunhos((r) => ({ ...r, [a.id]: c }))}
                                        onSalvo={() =>
                                            setRascunhos((r) => {
                                                const resto = { ...r };
                                                delete resto[a.id];
                                                return resto;
                                            })
                                        }
                                    />
                                </li>
                            ))}
                        </ul>
                    )}
                </>
            )}

            {modal && <ModalDaAbertura multieventos={m} abertura={modal.abertura} onFechar={() => setModal(null)} onCriada={(id) => setAbertaId(id)} />}
            <ModalDeConfirmacao
                aberto={!!excluindo}
                titulo={T.excluirTitulo}
                descricao={T.excluirDescricao}
                confirmar={T.excluir}
                cancelar={T.modal.voltar}
                destrutiva
                icone={Trash01}
                onConfirmar={() => {
                    if (!excluindo) return;
                    excluirAberturaDePacotes(m.id, excluindo.id);
                    toast.success(T.excluida(excluindo.nome));
                    setExcluindo(null);
                }}
                onFechar={() => setExcluindo(null)}
            />
        </MolduraDoMultieventos>
    );
}

/* ------------------------------------------------------------------ */

function CartaoDaAbertura({
    E,
    multieventos: m,
    abertura: a,
    publicos,
    somenteLeitura,
    aberta,
    onAlternar,
    onEditar,
    onExcluir,
    rascunho,
    onRascunho,
    onSalvo,
}: {
    E: EstadoDosPacotes;
    multieventos: PacoteMultieventos;
    abertura: AberturaDePacotes;
    publicos: PublicoDoPacote[];
    somenteLeitura: boolean;
    aberta: boolean;
    onAlternar: () => void;
    onEditar: () => void;
    onExcluir: () => void;
    rascunho: ConfiguracaoDaAbertura[];
    onRascunho: (c: ConfiguracaoDaAbertura[]) => void;
    onSalvo: () => void;
}) {
    const [tentou, setTentou] = useState(false);
    const estado = estadoDaAbertura(a);
    const pacotes = pacotesDoMultieventos(E, m);
    const semVender = pacotesDaAbertura(a)
        .map((id) => E.pacotes.find((p) => p.id === id))
        .filter((p): p is NonNullable<typeof p> => !!p && situacaoDoPacote(E, p).id !== "a-venda").length;
    const alterado = !iguais(rascunho, a.configuracoes);

    const mudarLinha = (i: number, parcial: Partial<ConfiguracaoDaAbertura>) => onRascunho(rascunho.map((c, k) => (k === i ? { ...c, ...parcial } : c)));

    // Validação ao salvar (PMV-53): público e pacote em cada linha; o mesmo pacote para o mesmo
    // público em outra abertura com período que se cruza é conflito.
    const erros: string[] = [];
    rascunho.forEach((c, i) => {
        if (!c.publicos.length) erros.push(T.erros.publico(i + 1));
        if (!c.pacotes.length) erros.push(T.erros.pacotes(i + 1));
    });
    m.aberturas
        .filter((b) => b.id !== a.id && new Date(a.inicio) < new Date(b.fim) && new Date(a.fim) > new Date(b.inicio))
        .forEach((b) =>
            rascunho.forEach((c) =>
                b.configuracoes.forEach((d) =>
                    c.publicos
                        .filter((p) => d.publicos.includes(p))
                        .forEach((p) =>
                            c.pacotes
                                .filter((id) => d.pacotes.includes(id))
                                .forEach((id) => {
                                    const msg = T.erros.conflito(pacotes.find((x) => x.id === id)?.nome ?? id, PUBLICOS_DO_PACOTE[p], b.nome);
                                    if (!erros.includes(msg)) erros.push(msg);
                                }),
                        ),
                ),
            ),
        );

    const salvar = () => {
        setTentou(true);
        if (erros.length) return;
        salvarAberturaDePacotes(m.id, { nome: a.nome, inicio: a.inicio, fim: a.fim, configuracoes: rascunho }, a.id);
        setTentou(false);
        onSalvo();
        const E2 = lerPacotesMultieventos();
        const ids = [...new Set(rascunho.flatMap((c) => c.pacotes))];
        const parados = ids.map((id) => E2.pacotes.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => !!p && situacaoDoPacote(E2, p).id === "parado");
        if (parados.length) toast.warning(T.salva, { description: T.salvaParados(parados.map((p) => p.nome).join(", ")) });
        else toast.success(T.salva, { description: m.status === "publicado" ? T.salvaPublicado : T.salvaRascunho });
    };

    const COLUNAS = "md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_11rem_2.75rem]";

    return (
        <article className="rounded-2xl bg-primary ring-1 ring-secondary">
            <div className="flex items-start justify-between gap-3 px-5 py-4">
                <button type="button" onClick={onAlternar} aria-expanded={aberta} className="flex min-w-0 flex-1 flex-col items-start gap-1 rounded-md text-left outline-focus-ring focus-visible:outline-2">
                    <span className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold tracking-wide text-primary uppercase">{a.nome}</span>
                        <BadgeWithDot size="sm" type="pill-color" color={estado === "vigente" ? "success" : estado === "agendada" ? "blue" : "gray"}>
                            {T.estados[estado]}
                        </BadgeWithDot>
                    </span>
                    <span className="text-sm text-tertiary">{T.periodo(dataHora(a.inicio), dataHora(a.fim))}</span>
                    {semVender > 0 && <span className="text-xs text-warning-primary">{T.semVender(semVender)}</span>}
                </button>
                <div className="flex shrink-0 items-center gap-1">
                    {!somenteLeitura && <ButtonUtility size="sm" color="tertiary" icon={Trash01} tooltip={T.excluir} onClick={onExcluir} />}
                    {!somenteLeitura && <ButtonUtility size="sm" color="tertiary" icon={Edit01} tooltip={T.editar} onClick={onEditar} />}
                    <ButtonUtility
                        size="sm"
                        color="tertiary"
                        tooltip={aberta ? T.fechar : T.abrir}
                        onClick={onAlternar}
                        icon={<ChevronDown className={cx("size-5 transition-transform duration-200 motion-reduce:transition-none", aberta && "rotate-180")} />}
                    />
                </div>
            </div>

            <Surgir visivel={aberta}>
                <div className="flex flex-col gap-4 border-t border-secondary px-5 py-5">
                    <Surgir visivel={tentou && erros.length > 0}>
                        <Aviso tom="erro" titulo={T.corrija}>
                            <ul className="list-disc pl-5">
                                {erros.map((e) => (
                                    <li key={e}>{e}</li>
                                ))}
                            </ul>
                        </Aviso>
                    </Surgir>

                    {/* Cabeçalho das colunas: só no desktop; no celular cada campo leva o próprio rótulo. */}
                    <div className={cx("hidden items-center gap-3 rounded-lg bg-secondary_subtle px-3 py-2.5 md:grid", COLUNAS)} aria-hidden="true">
                        <span className="text-xs font-semibold tracking-wide text-tertiary uppercase">{T.colunas.publico}</span>
                        <span className="text-xs font-semibold tracking-wide text-tertiary uppercase">{T.colunas.pacotes}</span>
                        <span className="text-xs font-semibold tracking-wide text-tertiary uppercase">{T.colunas.canais}</span>
                        <span />
                    </div>

                    {rascunho.length ? (
                        <ul className="flex flex-col divide-y divide-secondary md:divide-y-0">
                            {rascunho.map((c, i) => {
                                // Pacote desligado ou sem ingresso para os públicos marcados não marca (PMV-53).
                                const opcoes = pacotes.map((p) => {
                                    const s = situacaoDoPacote(E, p);
                                    const semPublico = c.publicos.length > 0 && !publicosDoPacote(p).some((x) => c.publicos.includes(x));
                                    const motivo = !p.ativo ? T.desligado : semPublico ? T.semPublico : s.id === "parado" ? `${T.parado}${s.motivo}` : undefined;
                                    return { id: p.id, label: p.nome, sub: motivo, bloqueado: !p.ativo || semPublico };
                                });
                                const bloqueados = opcoes.filter((o) => o.bloqueado).map((o) => o.id);
                                return (
                                    <li key={c.id} className={cx("grid grid-cols-[minmax(0,1fr)_2.75rem] items-start gap-3 py-3 md:py-1.5", COLUNAS)}>
                                        <div className="flex flex-col gap-1.5">
                                            <span className="text-xs font-semibold tracking-wide text-tertiary uppercase md:sr-only">{T.colunas.publico}</span>
                                            <CheckboxSelect
                                                placeholder={T.selecionar}
                                                options={publicos.map((p) => ({ id: p, label: PUBLICOS_DO_PACOTE[p] }))}
                                                selected={new Set(c.publicos)}
                                                onChange={(n) => mudarLinha(i, { publicos: [...n] as PublicoDoPacote[] })}
                                                resumoDeVarios={T.publicosSelecionados}
                                                showChips={false}
                                                isDisabled={somenteLeitura}
                                                erro={tentou && !c.publicos.length ? T.erros.publico(i + 1) : undefined}
                                            />
                                        </div>
                                        <div className="row-start-2 flex flex-col gap-1.5 md:row-start-auto">
                                            <span className="text-xs font-semibold tracking-wide text-tertiary uppercase md:sr-only">{T.colunas.pacotes}</span>
                                            <CheckboxSelect
                                                placeholder={T.selecionar}
                                                options={opcoes.map(({ id, label, sub }) => ({ id, label, sub }))}
                                                disabledKeys={bloqueados}
                                                selected={new Set(c.pacotes.filter((id) => !bloqueados.includes(id)))}
                                                onChange={(n) => mudarLinha(i, { pacotes: [...n] })}
                                                resumoDeVarios={T.pacotesSelecionados}
                                                showChips={false}
                                                isDisabled={somenteLeitura}
                                                erro={tentou && !c.pacotes.length ? T.erros.pacotes(i + 1) : undefined}
                                            />
                                        </div>
                                        <div className="row-start-3 flex flex-col gap-1.5 md:row-start-auto">
                                            <span className="text-xs font-semibold tracking-wide text-tertiary uppercase md:sr-only">{T.colunas.canais}</span>
                                            {/* Canal fixo: só o site nesta versão. Só leitura, sem como trocar. */}
                                            <Input aria-label={T.colunas.canais} value={T.site} isDisabled isReadOnly inputClassName="py-2.5 text-sm" />
                                        </div>
                                        <div className="col-start-2 row-start-1 flex justify-end pt-5 md:col-start-auto md:row-start-auto md:pt-0">
                                            {!somenteLeitura && (
                                                <ButtonUtility
                                                    size="sm"
                                                    color="tertiary"
                                                    icon={Trash01}
                                                    tooltip={T.removerConfig(i + 1)}
                                                    className="text-fg-error-secondary hover:text-fg-error-primary"
                                                    onClick={() => onRascunho(rascunho.filter((_, k) => k !== i))}
                                                />
                                            )}
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    ) : (
                        <p className="text-sm text-warning-primary">{T.semConfig}</p>
                    )}

                    {!somenteLeitura && (
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-secondary pt-4">
                            <Button size="sm" color="tertiary" iconLeading={Plus} onClick={() => onRascunho([...rascunho, { id: novoIdDeConfiguracao(), publicos: [], pacotes: [] }])}>
                                {T.novaConfig}
                            </Button>
                            <div className="flex items-center gap-3">
                                {alterado && <span className="text-sm text-tertiary">{T.naoSalvo}</span>}
                                <Button size="md" onClick={salvar}>
                                    {T.salvar}
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </Surgir>
        </article>
    );
}

/* ------------------------------------------------------------------ */

function ModalDaAbertura({ multieventos: m, abertura, onFechar, onCriada }: { multieventos: PacoteMultieventos; abertura?: AberturaDePacotes; onFechar: () => void; onCriada: (id: string) => void }) {
    const [nome, setNome] = useState(abertura?.nome ?? "");
    const [inicio, setInicio] = useState(abertura?.inicio ?? "");
    const [fim, setFim] = useState(abertura?.fim ?? m.fim);
    const [tentou, setTentou] = useState(false);

    const errNome = !nome.trim() ? T.modal.erros.nome : undefined;
    const errInicio = !inicio ? T.modal.erros.inicio : undefined;
    const errFim = !fim
        ? T.modal.erros.fim
        : inicio && new Date(fim) <= new Date(inicio)
          ? T.modal.erros.fimAntes
          : new Date(fim) > new Date(m.fim)
            ? T.modal.erros.fimDepois(dataHoraNumerica(m.fim))
            : undefined;
    const ver = (e?: string) => (tentou ? e : undefined);

    const salvar = () => {
        setTentou(true);
        if (errNome || errInicio || errFim) return;
        if (abertura) {
            salvarAberturaDePacotes(m.id, { nome: nome.trim(), inicio, fim, configuracoes: abertura.configuracoes }, abertura.id);
            toast.success(T.salva);
        } else {
            // A abertura nova nasce com uma linha vazia, já aberta, para escolher público e pacotes.
            salvarAberturaDePacotes(m.id, { nome: nome.trim(), inicio, fim, configuracoes: [{ id: novoIdDeConfiguracao(), publicos: [], pacotes: [] }] });
            const criada = lerPacotesMultieventos().multieventos.find((x) => x.id === m.id)?.aberturas.at(-1);
            if (criada) onCriada(criada.id);
            toast.success(T.modal.criada(nome.trim()), { description: T.modal.criadaDica });
        }
        onFechar();
    };

    return (
        <ModalOverlay isOpen onOpenChange={(o) => !o && onFechar()} isDismissable>
            <Modal>
                <Dialog aria-label={abertura ? T.modal.editar : T.modal.nova}>
                    <div className="flex max-h-[90dvh] w-full max-w-lg flex-col gap-5 overflow-y-auto rounded-2xl bg-primary p-6 shadow-xl ring-1 ring-secondary">
                        <h2 className="text-lg font-semibold text-primary">{abertura ? T.modal.editar : T.modal.nova}</h2>
                        <div className="flex flex-col rounded-xl bg-secondary px-4 py-3">
                            <span className="text-xs text-tertiary">{T.modal.programado}</span>
                            <span className="text-sm font-semibold text-primary">{T.periodo(dataHoraNumerica(m.inicio), dataHoraNumerica(m.fim))}</span>
                        </div>
                        <Input
                            label={T.modal.nome}
                            isRequired
                            placeholder={T.modal.nomePlaceholder}
                            value={nome}
                            onChange={setNome}
                            isInvalid={!!ver(errNome)}
                            hint={ver(errNome) ?? T.modal.nomeDica}
                        />
                        <CampoDataHora rotuloData={T.modal.dataInicio} rotuloHora={T.modal.horaInicio} valor={inicio} onChange={setInicio} erro={ver(errInicio)} />
                        <CampoDataHora rotuloData={T.modal.dataFim} rotuloHora={T.modal.horaFim} valor={fim} onChange={setFim} erro={ver(errFim)} />
                        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                            <Button color="secondary" onClick={onFechar}>
                                {T.modal.voltar}
                            </Button>
                            <Button onClick={salvar}>{T.modal.salvar}</Button>
                        </div>
                    </div>
                </Dialog>
            </Modal>
        </ModalOverlay>
    );
}
