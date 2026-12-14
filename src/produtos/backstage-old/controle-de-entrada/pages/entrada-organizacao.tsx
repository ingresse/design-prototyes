import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { AlertCircle, ArrowDown, CheckCircle, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Clock, RefreshCw01, SearchLg, Ticket02, XClose } from "@untitledui/icons";
import { Dialog, Modal, ModalOverlay } from "@/components/application/modals/modal";
import { PaginationCardAdvanced } from "@/components/application/pagination/pagination";
import { Badge } from "@/components/base/badges/badges";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { ButtonGroup, ButtonGroupItem } from "@/components/base/button-group/button-group";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { Select } from "@/components/base/select/select";
import { Tooltip, TooltipTrigger } from "@/components/base/tooltip/tooltip";
import { FeaturedIcon } from "@/components/foundations/featured-icon/featured-icon";
import { cx } from "@/utils/cx";
import { BackstageLayout } from "../../components/Backstage";
import { ativarEntradaV2 } from "../../components/experimento-entrada-v2";
import { LinhaCarregando, LinhaIngresso, type EstadoLinha } from "../components/linha-ingresso";
import { ModalEntrada, type AcaoEntrada } from "../components/modal-entrada";
import { PainelSimulacao, type Simulacao } from "../components/painel-simulacao";
import { CabecalhoEntrada, TemaEntrada } from "../components/ui-entrada";
import {
    MIN_BUSCA,
    atualizarIngressos,
    buscarNaOrganizacao,
    chaveSessao,
    dataEvento,
    aberturaComDia,
    aberturaNaFrase,
    entradaAberta,
    eventosAtivos,
    eventosDoPeriodo,
    rotuloChipSessao,
    sessaoDeHoje,
    type Periodo,
    garantirEventosNoBackstage,
    aberturaSessao,
    horaSessao,
    rotuloSessaoV2,
    sessoesDoCard,
    situacaoSessao,
    useVersaoIngressos,
    type EventoV2,
    type SessaoV2,
    type ResultadoBusca,
} from "../data/entrada-v2";
import { OPERADOR_APP_SIMULADO, normalizar, plural, type IngressoEntrada } from "../data/ingressos-entrada";
import { ControleDeEntrada, Vazio } from "./controle-de-entrada";

export type Consulta = "ociosa" | "carregando" | "ok" | "erro";
export type FiltroStatus = "todos" | "nao-validados" | "validados";

/** Filtro de status da lista, no padrão de grupo de botões do Backstage (rótulos da V1). */
export const STATUS: Array<{ id: FiltroStatus; label: string }> = [
    { id: "todos", label: "Todos" },
    { id: "nao-validados", label: "Não validados" },
    { id: "validados", label: "Validados" },
];

const ESPERA_DIGITACAO = 350;
const ATRASO_BUSCA = 700;
const ATRASO_ACAO = 1100;

/** PROPOSTA (feedback da operação, 11/12/2026): período dos eventos. Copy do agente de writing. */
export const PERIODOS: Array<{ id: Periodo; label: string; titulo: string }> = [
    { id: "agora", label: "Entrada aberta agora", titulo: "Eventos em operação agora" },
    { id: "hoje", label: "Hoje (até a madrugada)", titulo: "Eventos de hoje" },
    { id: "semana", label: "Próximos 7 dias", titulo: "Eventos dos próximos 7 dias" },
    { id: "todos", label: "Atuais e futuros", titulo: "Eventos atuais e futuros" },
];
export const VAZIO_PERIODO: Record<Periodo, { titulo: string; descricao: string; acao?: { label: string; para: Periodo } }> = {
    agora: {
        titulo: "Nenhuma entrada aberta agora",
        descricao: "A entrada abre 2 h antes de cada sessão. A busca continua achando ingressos dos próximos eventos.",
        acao: { label: "Mostrar próximos eventos", para: "todos" },
    },
    hoje: { titulo: "Nenhum evento hoje", descricao: "A busca continua achando ingressos dos próximos eventos.", acao: { label: "Mostrar próximos eventos", para: "todos" } },
    semana: { titulo: "Nenhum evento nos próximos 7 dias", descricao: "A busca continua achando ingressos dos próximos eventos.", acao: { label: "Mostrar todos os eventos", para: "todos" } },
    todos: { titulo: "Nenhum evento por aqui", descricao: "Quando houver eventos atuais ou futuros, eles aparecem aqui." },
};

/** Busca de eventos (nome ou ID). Copy do agente de writing. */
const TXT_BUSCA_EVENTO = {
    rotulo: "Filtrar lista de eventos por nome ou ID",
    placeholder: "Nome ou ID do evento",
    vazioTitulo: "Nenhum evento encontrado",
    vazioDescricao: (t: string) => `Nenhum evento com "${t}" neste período. Confira o nome ou o ID, ou mude o período.`,
    limpar: "Limpar busca de eventos",
    abrir: "Buscar evento por nome ou ID",
    fechar: "Fechar busca de eventos",
};

/** Dica de rolagem da lista de eventos. Copy do agente de writing. */
export const TXT_MAIS = {
    rotulo: (n: number) => (n === 1 ? "Mais 1 evento" : `Mais ${n} eventos`),
    aria: (n: number) => (n === 1 ? "Rolar a lista para mais 1 evento" : `Rolar a lista para mais ${n} eventos`),
};

/** Lista vazia só por causa do filtro de status. Copy do agente de writing. */
export const TXT_VAZIO = {
    validados: { titulo: "Nenhuma entrada validada ainda", descricao: "Quando alguém desta lista entrar, o ingresso aparece aqui." },
    naoValidados: { titulo: "Todo mundo já entrou", descricao: "Todos os ingressos desta lista já foram validados." },
    acao: "Mostrar todos",
};

/** Atalhos do painel de simulação: cada um mostra um cenário da busca. */
export const CENARIOS: Array<{ rotulo: string; termo?: string; evento?: string; sessao?: string }> = [
    { termo: "Mariana Duarte", rotulo: "Mesma pessoa em 2 eventos" },
    { termo: "Lucas Prado", rotulo: "Mesma pessoa em 2 sessões" },
    { termo: "Rafael Monteiro", rotulo: "Mesma pessoa: online e PDV" },
    { evento: "52500", sessao: chaveSessao("52500", "s3"), rotulo: "Evento com 6 sessões" },
    { termo: "Otávio Lemos", rotulo: "Um resultado, já validado" },
    { termo: "Ana", rotulo: "Muitos resultados" },
    { termo: "Lucas", evento: "52110", rotulo: "Busca só no Festival de Verão" },
    { termo: "Lucas Prado", evento: "52110", sessao: chaveSessao("52110", "s3"), rotulo: "Busca no Festival de Verão, 3ª sessão" },
    { evento: "52110", sessao: chaveSessao("52110", "s2"), rotulo: "Só filtros: uma sessão" },
    { termo: "Beatriz Nogueira", rotulo: "Ingresso de amanhã (ainda fechado)" },
    { termo: "Marcelo Tavares", rotulo: "Réveillon: 31 e 01" },
];

/** V2 no nível do evento: a tela da V1 com versao="v2". Os eventos fictícios da V2 precisam existir antes do
 *  primeiro render, para o card do evento mostrar o evento certo mesmo abrindo o link direto. */
export function EntradaEventoV2() {
    garantirEventosNoBackstage();
    return <ControleDeEntrada versao="v2" />;
}

/**
 * Controle de entrada V2, nível da organização: sem escolher evento, a pessoa busca o ingresso em todos os
 * eventos em operação agora, identifica o evento (nome, ID e sessão) e valida ou desfaz a validação. Os cards
 * dos eventos são o filtro: tocar no card limita a busca ao evento e os chips de horário, à sessão. Só com o
 * filtro, a tela lista o recorte (hipótese).
 */
export function EntradaOrganizacao() {
    const [params, setParams] = useSearchParams();

    garantirEventosNoBackstage();
    useEffect(() => ativarEntradaV2(true), []);

    const [termo, setTermo] = useState(() => params.get("q") ?? "");
    /** Termo que de fato foi buscado (depois da pausa na digitação). */
    const [buscado, setBuscado] = useState(() => (normalizar(params.get("q") ?? "").length >= MIN_BUSCA ? (params.get("q") ?? "") : ""));
    const [eventoId, setEventoId] = useState<string | null>(() => params.get("e"));
    const [sessao, setSessao] = useState<string | null>(() => params.get("s"));
    const [status, setStatus] = useState<FiltroStatus>(() => (STATUS.some((x) => x.id === params.get("st")) ? (params.get("st") as FiltroStatus) : "todos"));
    /** Ingressos que mudaram de status com o filtro ativo: ficam na lista até o recorte mudar, para nada sumir debaixo do dedo. */
    const [retidos, setRetidos] = useState<Set<string>>(new Set());
    const [periodo, setPeriodo] = useState<Periodo>(() => (PERIODOS.some((x) => x.id === params.get("p")) ? (params.get("p") as Periodo) : "agora"));
    /** Onde a busca procura: eventos atuais e futuros. */
    const ativos = eventosAtivos();
    /** O que a lista de eventos mostra: o período escolhido (o evento escolhido sempre aparece). */
    /** Busca de eventos (nome ou ID), ao lado do seletor de período. */
    const [buscaEvento, setBuscaEvento] = useState("");
    const doPeriodo = (() => {
        const q = normalizar(buscaEvento.trim());
        const lista = eventosDoPeriodo(periodo).filter((e) => !q || normalizar(e.nome).includes(q) || e.id.includes(q));
        const sel = eventoId ? ativos.find((e) => e.id === eventoId) : undefined;
        return sel && !lista.some((e) => e.id === sel.id) ? [sel, ...lista] : lista;
    })();
    const [infoFechada, setInfoFechada] = useState<SessaoV2 | null>(null);
    const [consulta, setConsulta] = useState<Consulta>("ociosa");
    const [rodada, setRodada] = useState(0);
    const [page, setPage] = useState(0);
    const [pageSize, setPageSize] = useState(25);

    const [estados, setEstados] = useState<Record<string, EstadoLinha>>({});
    const [destaques, setDestaques] = useState<Set<string>>(new Set());
    const [pedido, setPedido] = useState<{ ingresso: IngressoEntrada; acao: AcaoEntrada; eventoId: string } | null>(null);
    const [simulacao, setSimulacao] = useState<Simulacao>({ falharCarregamento: false, falharValidacao: false, falharDesfazer: false, desenho: "hover" });
    const simRef = useRef(simulacao);
    const statusRef = useRef(status);
    statusRef.current = status;
    simRef.current = simulacao;

    // Busca quando a pessoa para de digitar, a partir de 3 caracteres (sem contar ponto, traço e espaço).
    useEffect(() => {
        const t = window.setTimeout(() => setBuscado(normalizar(termo).length >= MIN_BUSCA ? termo.trim() : ""), ESPERA_DIGITACAO);
        return () => window.clearTimeout(t);
    }, [termo]);

    // Termo e filtros ficam na URL (q, e, s), para voltar do evento no mesmo recorte.
    useEffect(() => {
        const p: Record<string, string> = {};
        if (termo.trim()) p.q = termo.trim();
        if (eventoId) p.e = eventoId;
        if (sessao) p.s = sessao;
        if (status !== "todos") p.st = status;
        if (periodo !== "agora") p.p = periodo;
        setParams(p, { replace: true });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [buscado, eventoId, sessao, status, periodo]);

    // Recorte, filtro ou página mudou: o que estava retido volta a seguir o filtro.
    useEffect(() => setRetidos(new Set()), [buscado, eventoId, sessao, status, page, pageSize]);

    const ativa = Boolean(buscado || eventoId || sessao);
    useEffect(() => {
        setPage(0);
        if (!ativa) {
            setConsulta("ociosa");
            return;
        }
        setConsulta("carregando");
        const t = window.setTimeout(() => setConsulta(simRef.current.falharCarregamento ? "erro" : "ok"), ATRASO_BUSCA);
        return () => window.clearTimeout(t);
    }, [ativa, buscado, eventoId, sessao, rodada]);

    const versaoStore = useVersaoIngressos();
    const celular = useCelular();
    // Celular: entrar ou sair de um evento é como trocar de tela, então volta para o topo.
    useEffect(() => {
        if (celular) window.scrollTo({ top: 0 });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [eventoId]);
    const resultados = useMemo(() => buscarNaOrganizacao(buscado, { eventoId, sessao }), [buscado, eventoId, sessao, versaoStore]);
    const qtdEventos = new Set(resultados.map((r) => r.evento.id)).size;
    const curto = termo.trim() !== "" && normalizar(termo).length < MIN_BUSCA;

    const filtrados = useMemo(
        () => (status === "todos" ? resultados : resultados.filter((r) => retidos.has(r.ingresso.id) || (status === "validados") === Boolean(r.ingresso.validacao))),
        [resultados, status, retidos],
    );
    const totalPages = Math.max(1, Math.ceil(filtrados.length / pageSize));
    const safePage = Math.min(page, totalPages - 1);
    const visiveis = filtrados.slice(safePage * pageSize, safePage * pageSize + pageSize);

    /* --------------------------------- Filtros --------------------------------- */

    const eventoSel = eventoId ? ativos.find((e) => e.id === eventoId) : undefined;
    const sessaoSel = useMemo(() => {
        if (!sessao) return undefined;
        const [eid, sid] = sessao.split(":");
        const e = ativos.find((x) => x.id === eid);
        const s = e?.sessoes.find((x) => x.id === sid);
        return e && s ? { evento: e, sessao: s } : undefined;
    }, [sessao, ativos]);

    const escolherEvento = (id: string | null) => {
        setEventoId(id);
        // Trocar de evento limpa a sessão (ela é de outro evento).
        if (!id || !sessao?.startsWith(`${id}:`)) setSessao(null);
    };
    /** Chip de horário: escolhe a sessão e o evento dela; tocar de novo (chave nula) mantém o evento e tira a sessão. */
    const escolherSessao = (eventoDoChip: string, chave: string | null) => {
        setEventoId(eventoDoChip);
        setSessao(chave);
    };
    const limparFiltros = () => {
        setEventoId(null);
        setSessao(null);
    };
    const limparBusca = () => {
        setTermo("");
        setBuscado("");
    };

    /** "em Festival de Verão" / "na sessão das 16h". */
    const recorte = sessaoSel ? `na sessão das ${horaSessao(sessaoSel.sessao)}` : eventoSel ? `em ${eventoSel.nome}` : "";

    /* --------------------------- Validar / desfazer --------------------------- */

    const setEstado = (id: string, e: EstadoLinha) => setEstados((m) => ({ ...m, [id]: e }));
    const atualizar = (eventoId: string, id: string, mudanca: Partial<IngressoEntrada>) =>
        atualizarIngressos(eventoId, (lista) => lista.map((i) => (i.id === id ? { ...i, ...mudanca } : i)));

    const alternar = (ingresso: IngressoEntrada, eventoId: string, validar: boolean) => {
        setEstado(ingresso.id, validar ? "validando" : "desfazendo");
        window.setTimeout(() => {
            const falhou = validar ? simRef.current.falharValidacao : simRef.current.falharDesfazer;
            if (falhou) {
                setEstado(ingresso.id, validar ? "erro-validar" : "erro-desfazer");
                toast.error(validar ? `Não foi possível validar a entrada de ${ingresso.nome}` : `Não foi possível desfazer a validação de ${ingresso.nome}`, {
                    description: validar ? "A conexão falhou e o ingresso continua sem validar." : "A conexão falhou e o ingresso continua validado.",
                    action: { label: "Tentar de novo", onClick: () => alternar(ingresso, eventoId, validar) },
                });
                return;
            }
            if (statusRef.current !== "todos") setRetidos((s) => new Set(s).add(ingresso.id));
            atualizar(eventoId, ingresso.id, { validacao: validar ? { em: new Date().toISOString(), canal: "backstage", por: "Você" } : null });
            setEstado(ingresso.id, null);
        }, ATRASO_ACAO);
    };

    const mudarPeloApp = (validar: boolean) => {
        const alvo = visiveis.find((r) => !estados[r.ingresso.id] && (validar ? !r.ingresso.validacao : Boolean(r.ingresso.validacao)));
        if (!alvo) {
            toast(validar ? "Não há ingresso para validar nesta busca" : "Não há validação para desfazer nesta busca");
            return;
        }
        if (status !== "todos") setRetidos((s) => new Set(s).add(alvo.ingresso.id));
        atualizar(alvo.evento.id, alvo.ingresso.id, { validacao: validar ? { em: new Date().toISOString(), canal: "app", por: OPERADOR_APP_SIMULADO } : null });
        setDestaques((s) => new Set(s).add(alvo.ingresso.id));
        window.setTimeout(() => setDestaques((s) => { const n = new Set(s); n.delete(alvo.ingresso.id); return n; }), 3600);
        toast.info(validar ? `Entrada de ${alvo.ingresso.nome} validada no app` : `Validação de ${alvo.ingresso.nome} desfeita no app`, { description: `Por ${OPERADOR_APP_SIMULADO}, agora` });
    };

    const aplicarCenario = (c: (typeof CENARIOS)[number]) => {
        setTermo(c.termo ?? "");
        if (!c.termo) setBuscado("");
        setEventoId(c.evento ?? null);
        setSessao(c.sessao ?? null);
    };

    const validados = resultados.filter((r) => r.ingresso.validacao).length;

    /** Título da lista: "41 ingressos em Festival de Verão, sessão das 17h" / "4 resultados para "ana" em …". Com um
     *  card escolhido, o ID fica no card; sem card e com resultados num evento só, o ID entra no título (nomes iguais). */
    const onde = eventoSel
        ? `em ${eventoSel.nome}${sessaoSel ? `, sessão das ${horaSessao(sessaoSel.sessao)}` : ""}`
        : qtdEventos > 1
          ? `em ${qtdEventos} eventos`
          : resultados[0]
            ? `em ${resultados[0].evento.nome} (ID ${resultados[0].evento.id})`
            : "";
    const tituloLista = buscado
        ? `${plural(resultados.length, "resultado", "resultados")} para "${buscado}" ${onde}`
        : `${plural(resultados.length, "ingresso", "ingressos")} ${onde}`;

    return (
        <BackstageLayout activeProducer="entrada" showEventContext={false} compactoAteXl>
            <TemaEntrada temaLivre>
                <CabecalhoEntrada titulo="Controle de entrada" />

                <main className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-10 md:gap-6 md:px-6">
                    {ativos.length > 0 && !celular && (
                        <PreviaEventos
                            periodo={periodo}
                            onPeriodo={setPeriodo}
                            buscaEvento={buscaEvento}
                            onBuscaEvento={setBuscaEvento}
                            eventos={doPeriodo}
                            selecionado={eventoId}
                            sessao={sessao}
                            onEscolher={(id) => escolherEvento(id === eventoId ? null : id)}
                            onEscolherSessao={escolherSessao}
                        />
                    )}

                    {/* Celular, dentro de um evento: voltar, o evento e os horários; a busca vem logo abaixo, só nele. */}
                    {celular && eventoSel && (
                        <EventoEscolhidoCelular evento={eventoSel} sessao={sessao} onVoltar={limparFiltros} onEscolherSessao={(chave) => escolherSessao(eventoSel.id, chave)} />
                    )}

                    {/* Título e campo, sempre no mesmo lugar. Celular: a seção se desfaz (contents) para só o campo ficar
                        preso no topo ao rolar; o filtro de eventos vira uma faixa de chips logo abaixo. */}
                    {/* A busca de pessoa nunca sai da tela: fica presa no topo ao rolar (abaixo do cabeçalho), em todos os tamanhos. */}
                    <section
                        aria-labelledby="busca-pessoa"
                        className="flex flex-col gap-3 max-md:contents md:sticky md:top-[61px] md:z-20 md:-mx-6 md:-my-3 md:bg-[var(--entrada-fundo-pagina)] md:px-6 md:py-3 xl:top-[73px]"
                    >
                        <h2 id="busca-pessoa" className="text-md font-semibold text-primary max-md:-mb-2 md:text-lg">
                            Busque uma pessoa ou um ingresso
                        </h2>
                        <div className="flex w-full max-w-2xl flex-col gap-2 max-md:sticky max-md:top-[61px] max-md:z-20 max-md:-mx-4 max-md:w-auto max-md:bg-[var(--entrada-fundo-pagina)] max-md:px-4 max-md:py-2">
                            <Input
                                size="lg"
                                aria-labelledby="busca-pessoa"
                                icon={SearchLg}
                                placeholder="Nome, CPF ou código do ingresso"
                                value={termo}
                                onChange={setTermo}
                                wrapperClassName="dark:bg-secondary"
                                autoFocus={!celular}
                            />
                            {curto && (
                                <p className="text-sm text-tertiary" aria-live="polite">
                                    Digite ao menos 3 caracteres.
                                </p>
                            )}
                        </div>
                    </section>

                    {/* Celular, sem evento e sem busca: os eventos em operação, como no desktop. Tocar entra no evento. */}
                    {celular && ativos.length > 0 && !eventoSel && !buscado && !curto && (
                        <section aria-labelledby="eventos-celular" className="flex flex-col gap-3 pt-2">
                            <CabecalhoEventos id="eventos-celular" periodo={periodo} onPeriodo={setPeriodo} buscaEvento={buscaEvento} onBuscaEvento={setBuscaEvento} total={doPeriodo.length} celular />
                            {doPeriodo.length === 0 ? (
                                buscaEvento.trim() ? <VazioBuscaEvento termo={buscaEvento} onLimpar={() => setBuscaEvento("")} /> : <VazioPeriodo periodo={periodo} onPeriodo={setPeriodo} />
                            ) : (
                                <ListaEventosCelular eventos={doPeriodo} onEscolher={(id) => escolherEvento(id)} />
                            )}
                        </section>
                    )}

                    {ativos.length === 0 ? (
                        <Vazio icone={SearchLg} titulo={VAZIO_PERIODO.todos.titulo} descricao={VAZIO_PERIODO.todos.descricao} />
                    ) : consulta === "ociosa" ? null : consulta === "carregando" ? (
                        <div className="flex flex-col gap-3" role="status" aria-label="Buscando ingressos…">
                            <span className="flex flex-col gap-1">
                                <span className="h-5 w-56 animate-pulse rounded bg-tertiary" />
                                {!buscado && <span className="h-4 w-32 animate-pulse rounded bg-tertiary" />}
                            </span>
                            {Array.from({ length: 3 }, (_, i) => (
                                <LinhaCarregando key={i} />
                            ))}
                        </div>
                    ) : consulta === "erro" ? (
                        <Vazio
                            icone={AlertCircle}
                            cor="error"
                            titulo="Não foi possível buscar"
                            descricao="A conexão falhou. Confira a internet e tente de novo."
                            acao={{ label: "Tentar de novo", icone: RefreshCw01, onClick: () => setRodada((n) => n + 1) }}
                        />
                    ) : resultados.length === 0 ? (
                        buscado && recorte ? (
                            <Vazio
                                icone={SearchLg}
                                titulo={`Nenhum ingresso encontrado para "${buscado}"`}
                                descricao={
                                    sessaoSel
                                        ? `A busca está só na sessão das ${horaSessao(sessaoSel.sessao)} de ${sessaoSel.evento.nome}. O ingresso pode ser de outra sessão.`
                                        : `A busca está só em ${eventoSel?.nome} (ID ${eventoSel?.id}). O ingresso pode ser de outro evento.`
                                }
                                acao={{ label: "Buscar em todos os eventos", onClick: limparFiltros }}
                            />
                        ) : buscado ? (
                            <Vazio
                                icone={SearchLg}
                                titulo={`Nenhum ingresso encontrado para "${buscado}"`}
                                descricao="A busca inclui só eventos em operação agora. Confira o que foi digitado ou busque pelo CPF ou código."
                                acao={{ label: "Limpar busca", onClick: limparBusca }}
                            />
                        ) : (
                            <Vazio
                                icone={Ticket02}
                                titulo={sessaoSel ? "Nenhum ingresso nesta sessão" : "Nenhum ingresso neste evento"}
                                descricao={
                                    sessaoSel
                                        ? `A sessão das ${horaSessao(sessaoSel.sessao)} ainda não tem ingressos emitidos. Escolha outra sessão ou busque pelo nome, CPF ou código.`
                                        : `${eventoSel?.nome} ainda não tem ingressos emitidos.`
                                }
                                acao={{ label: "Buscar em todos os eventos", onClick: limparFiltros }}
                            />
                        )
                    ) : (
                        <div className="flex flex-col gap-3">
                            {/* Um título só diz quantos, o quê e onde (substitui a linha "Buscando em…" abaixo do campo). */}
                            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between md:gap-6">
                            <div className="flex min-w-0 flex-col gap-1">
                                <p className="text-md font-semibold text-primary" aria-live="polite">
                                    {tituloLista}
                                </p>
                                {/* Só o recorte, sem termo (hipótese): quantos já entraram. Com termo, o status está em cada linha. */}
                                {!buscado && (
                                    <p className="text-sm text-tertiary tabular-nums">
                                        {resultados.length === 1
                                            ? validados
                                                ? "Já validado"
                                                : "Ainda não validado"
                                            : validados
                                              ? `${validados.toLocaleString("pt-BR")} de ${resultados.length.toLocaleString("pt-BR")} validados`
                                              : "Nenhum validado ainda"}
                                    </p>
                                )}
                            </div>
                                <ButtonGroup
                                    aria-label="Filtrar por status"
                                    selectedKeys={[status]}
                                    disallowEmptySelection
                                    onSelectionChange={(keys) => {
                                        const v = [...keys][0] as FiltroStatus | undefined;
                                        if (v) {
                                            setStatus(v);
                                            setPage(0);
                                        }
                                    }}
                                    className="w-full shrink-0 md:w-max"
                                >
                                    {STATUS.map((x) => (
                                        <ButtonGroupItem key={x.id} id={x.id} className="flex-1 justify-center md:flex-none">
                                            {x.label}
                                        </ButtonGroupItem>
                                    ))}
                                </ButtonGroup>
                            </div>
                            {filtrados.length === 0 && (
                                <Vazio
                                    icone={status === "validados" ? Ticket02 : CheckCircle}
                                    titulo={status === "validados" ? TXT_VAZIO.validados.titulo : TXT_VAZIO.naoValidados.titulo}
                                    descricao={status === "validados" ? TXT_VAZIO.validados.descricao : TXT_VAZIO.naoValidados.descricao}
                                    acao={{ label: TXT_VAZIO.acao, onClick: () => setStatus("todos") }}
                                />
                            )}
                            {visiveis.map((r) => (
                                <LinhaIngresso
                                    key={r.ingresso.id}
                                    ingresso={r.ingresso}
                                    estado={estados[r.ingresso.id] ?? null}
                                    atualizadoPorOutroCanal={destaques.has(r.ingresso.id)}
                                    desenho={simulacao.desenho}
                                    evento={{ nome: r.evento.nome, id: r.evento.id, sessao: rotuloSessaoV2(r.sessao), capa: r.evento.capa }}
                                    entradaFechada={entradaAberta(r.sessao) ? undefined : { rotulo: `Abre ${aberturaComDia(r.sessao)}`, onInfo: () => setInfoFechada(r.sessao) }}
                                    onAlternar={(v) =>
                                        estados[r.ingresso.id]?.startsWith("erro")
                                            ? alternar(r.ingresso, r.evento.id, v)
                                            : setPedido({ ingresso: r.ingresso, eventoId: r.evento.id, acao: v ? "validar" : "desfazer" })
                                    }
                                />
                            ))}
                            {filtrados.length > pageSize && (
                                <div className="overflow-hidden rounded-xl bg-primary ring-1 ring-border-secondary ring-inset">
                                    <PaginationCardAdvanced
                                        className="border-t-0"
                                        page={safePage + 1}
                                        total={totalPages}
                                        pageSize={pageSize}
                                        onPageChange={(p) => setPage(Math.max(0, Math.min(totalPages - 1, p - 1)))}
                                        onPageSizeChange={(s) => {
                                            setPageSize(s);
                                            setPage(0);
                                        }}
                                    />
                                </div>
                            )}
                        </div>
                    )}
                </main>

                <ModalSessaoFechada sessao={infoFechada} paraValidar onFechar={() => setInfoFechada(null)} />
                <ModalEntrada
                    pedido={pedido}
                    onCancelar={() => setPedido(null)}
                    onConfirmar={() => {
                        if (pedido) alternar(pedido.ingresso, pedido.eventoId, pedido.acao === "validar");
                        setPedido(null);
                    }}
                />
                <PainelSimulacao
                    simulacao={simulacao}
                    onChange={setSimulacao}
                    onValidarPeloApp={() => mudarPeloApp(true)}
                    onDesfazerPeloApp={() => mudarPeloApp(false)}
                    onRecarregar={() => setRodada((n) => n + 1)}
                    rotuloFalharCarregar="Falhar a busca"
                    rotuloRecarregar="Refazer a busca"
                    extra={
                        <div className="flex flex-col gap-2">
                            <span className="text-xs font-medium text-tertiary">Cenários da busca</span>
                            {CENARIOS.map((c) => (
                                <Button key={c.rotulo} size="sm" color="secondary" onClick={() => aplicarCenario(c)}>
                                    {c.rotulo}
                                </Button>
                            ))}
                        </div>
                    }
                />
            </TemaEntrada>
        </BackstageLayout>
    );
}

/* ------------------------- Prévia dos eventos em operação ------------------------- */

/**
 * Cards dos eventos em que a busca procura (HIPÓTESE da V2: só os que estão com a entrada aberta agora). Uma
 * fileira visível (3 no desktop, 2 no tablet) e "Mostrar todos" para o resto. O card é o filtro: tocar no card
 * limita a busca ao evento; tocar de novo tira. Evento com várias sessões mostra os horários como chips.
 */
export function PreviaEventos({
    periodo,
    onPeriodo,
    buscaEvento,
    onBuscaEvento,
    eventos,
    selecionado,
    sessao,
    onEscolher,
    onEscolherSessao,
    dicaSobreFundo = false,
}: {
    periodo: Periodo;
    onPeriodo: (p: Periodo) => void;
    buscaEvento: string;
    onBuscaEvento: (t: string) => void;
    eventos: EventoV2[];
    selecionado: string | null;
    sessao: string | null;
    onEscolher: (id: string) => void;
    onEscolherSessao: (eventoId: string, chave: string | null) => void;
    /** V3: a parte de baixo do degradê é sólida, para "Mais N eventos" nunca ficar por cima de um card. */
    dicaSobreFundo?: boolean;
}) {
    // A lista tem altura máxima (três fileiras) e rola por dentro: com 25 eventos, a busca de pessoa continua à vista.
    const caixa = useRef<HTMLDivElement>(null);
    const [abaixo, setAbaixo] = useState(0);
    /** Quantos eventos ainda estão abaixo da área visível (para a dica de rolagem). */
    const medir = () => {
        const c = caixa.current;
        if (!c) return;
        const fim = c.scrollTop + c.clientHeight;
        setAbaixo([...c.querySelectorAll("li")].filter((li) => li.offsetTop + li.offsetHeight / 2 > fim).length);
    };
    const temMais = abaixo > 0;
    useEffect(() => {
        medir();
        if (caixa.current) caixa.current.scrollTop = 0;
    }, [periodo, buscaEvento, eventos.length]);
    // O evento escolhido sempre fica à vista dentro da lista.
    useEffect(() => {
        const c = caixa.current;
        const el = c?.querySelector<HTMLElement>("[data-card][aria-pressed=true]")?.closest("li");
        if (c && el && (el.offsetTop < c.scrollTop || el.offsetTop + el.offsetHeight > c.scrollTop + c.clientHeight)) c.scrollTo({ top: el.offsetTop - 4 });
    }, [selecionado]);
    return (
        <section aria-labelledby="previa-eventos" className="flex flex-col gap-3">
            <CabecalhoEventos id="previa-eventos" periodo={periodo} onPeriodo={onPeriodo} buscaEvento={buscaEvento} onBuscaEvento={onBuscaEvento} total={eventos.length} />
            {eventos.length === 0 ? (
                buscaEvento.trim() ? <VazioBuscaEvento termo={buscaEvento} onLimpar={() => onBuscaEvento("")} /> : <VazioPeriodo periodo={periodo} onPeriodo={onPeriodo} />
            ) : (
                <div className="relative">
                    <div ref={caixa} onScroll={medir} className="rolagem-entrada relative max-h-[364px] overflow-y-auto overscroll-contain rounded-xl p-0.5 pr-2">
                        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                            {eventos.map((e) => (
                                <li key={e.id}>
                                    <CardEvento
                                        evento={e}
                                        selecionado={selecionado === e.id}
                                        sessao={selecionado === e.id ? sessao : null}
                                        onClick={() => onEscolher(e.id)}
                                        onEscolherSessao={(chave) => onEscolherSessao(e.id, chave)}
                                    />
                                </li>
                            ))}
                        </ul>
                    </div>
                    {/* Dica de que há mais eventos abaixo: degradê e um botão que rola a lista (somem no fim). */}
                    <span
                        aria-hidden="true"
                        className={cx(
                            "pointer-events-none absolute inset-x-0 bottom-0 rounded-b-xl bg-gradient-to-t from-[var(--entrada-fundo-pagina)] to-transparent transition-opacity duration-150",
                            dicaSobreFundo ? "z-20 h-28 from-50%" : "h-16",
                            temMais ? "opacity-100" : "opacity-0",
                        )}
                    />
                    <AnimatePresence>
                        {temMais && (
                            <motion.div
                                key="mais"
                                initial={{ opacity: 0, y: 4 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 4 }}
                                transition={{ duration: 0.15 }}
                                className={cx("absolute left-1/2 -translate-x-1/2", dicaSobreFundo ? "z-30 bottom-1.5" : "bottom-2")}
                            >
                                <Button
                                    size="sm"
                                    color="secondary"
                                    iconLeading={ArrowDown}
                                    aria-label={TXT_MAIS.aria(abaixo)}
                                    onClick={() => caixa.current?.scrollBy({ top: caixa.current.clientHeight - 48, behavior: "smooth" })}
                                    className="rounded-full shadow-lg"
                                >
                                    {TXT_MAIS.rotulo(abaixo)}
                                </Button>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            )}
        </section>
    );
}

const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
export const dataPorExtenso = (e: EventoV2) => {
    const d = new Date(e.sessoes[0].inicio);
    return `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`;
};

export function CardEvento({
    evento,
    selecionado,
    sessao,
    onClick,
    onEscolherSessao,
}: {
    evento: EventoV2;
    selecionado: boolean;
    sessao: string | null;
    onClick: () => void;
    onEscolherSessao: (chave: string | null) => void;
}) {
    const doCard = sessoesDoCard(evento);
    const varias = doCard.length > 1;
    const base = `${evento.nome}, ID ${evento.id}, ${dataPorExtenso(evento)}.`;
    return (
        // O botão do evento cobre o card inteiro (::after); os chips ficam por cima dele, com z-index.
        <div
            className={cx(
                "relative flex h-full cursor-pointer items-center gap-3 rounded-xl bg-primary p-3 ring-1 ring-border-secondary ring-inset transition duration-100 ease-linear hover:bg-primary_hover has-[[data-card]:focus-visible]:outline-2 has-[[data-card]:focus-visible]:outline-offset-2 has-[[data-card]:focus-visible]:outline-focus-ring",
                selecionado && "bg-secondary ring-2 ring-fg-primary hover:bg-secondary",
            )}
        >
            <img src={evento.capa} alt="" className="aspect-[3/4] w-12 shrink-0 rounded-md object-cover" />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <button
                    type="button"
                    data-card
                    onClick={onClick}
                    aria-pressed={selecionado}
                    aria-label={selecionado ? `${base} Busca só neste evento. Toque para buscar em todos` : `${base} Buscar só neste evento`}
                    className="cursor-pointer truncate text-left text-sm font-semibold text-primary outline-none after:absolute after:inset-0 after:rounded-xl"
                >
                    {evento.nome}
                </button>
                <span className="truncate text-sm text-tertiary tabular-nums">
                    ID {evento.id} · {dataEvento(evento)}
                </span>
                {/* Evento de um dia só não mostra sessão: não há o que escolher. */}
                {varias && (
                    <div role="group" aria-label={`Sessões de ${evento.nome}`} className="pointer-events-none relative z-10 flex flex-wrap gap-2 pt-2 *:pointer-events-auto">
                        {doCard.map((s) => {
                            const chave = chaveSessao(evento.id, s.id);
                            const h = rotuloChipSessao(s);
                            if (situacaoSessao(s) !== "em-operacao") {
                                return (
                                    <Tooltip key={s.id} title={`Entrada abre ${sessaoDeHoje(s) ? `às ${aberturaSessao(s)}` : aberturaComDia(s)}`} placement="top">
                                        <TooltipTrigger
                                            aria-disabled="true"
                                            aria-label={`Sessão ${sessaoDeHoje(s) ? `das ${h}` : `de ${h}`}. Entrada abre ${aberturaNaFrase(s)}`}
                                            className={cx(chip, "cursor-not-allowed opacity-50")}
                                        >
                                            {h}
                                        </TooltipTrigger>
                                    </Tooltip>
                                );
                            }
                            const ativo = sessao === chave;
                            return (
                                <ChipSessao key={s.id} ativo={ativo} aria-label={ativo ? `Sessão das ${h}, selecionada` : `Sessão das ${h}`} onPress={() => onEscolherSessao(ativo ? null : chave)}>
                                    {h}
                                </ChipSessao>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}

export const chipAtivo = "bg-fg-primary text-bg-primary ring-transparent hover:bg-fg-secondary hover:text-bg-primary";

export const chip =
    "inline-flex h-11 min-w-11 xl:h-8 items-center justify-center rounded-md px-2.5 text-sm font-medium tabular-nums ring-1 ring-inset outline-focus-ring transition duration-100 ease-linear focus-visible:outline-2 focus-visible:outline-offset-2 bg-primary text-secondary ring-border-primary";

export function ChipSessao({ ativo, onPress, children, "aria-label": ariaLabel }: { ativo: boolean; onPress: () => void; children: string; "aria-label": string }) {
    return (
        <button
            type="button"
            aria-pressed={ativo}
            aria-label={ariaLabel}
            onClick={onPress}
            className={cx(chip, "cursor-pointer hover:bg-secondary_hover hover:text-primary", ativo && chipAtivo)}
        >
            {children}
        </button>
    );
}

/* --------------------------------- Celular --------------------------------- */

/** Abaixo de 768 px: o campo fica preso no topo; os eventos viram uma lista e tocar entra no evento. */
export function useCelular() {
    const consulta = "(max-width: 767px)";
    const [celular, setCelular] = useState(() => typeof window !== "undefined" && window.matchMedia(consulta).matches);
    useEffect(() => {
        const mq = window.matchMedia(consulta);
        const onChange = () => setCelular(mq.matches);
        mq.addEventListener("change", onChange);
        return () => mq.removeEventListener("change", onChange);
    }, []);
    return celular;
}

/** Celular, estado inicial: os eventos em operação em cards (capa, nome, ID · data). Tocar entra no evento. */
export function ListaEventosCelular({ eventos, onEscolher }: { eventos: EventoV2[]; onEscolher: (id: string) => void }) {
    return (
        <ul className="flex flex-col gap-3">
            {eventos.map((e) => (
                <li key={e.id}>
                    <button
                        type="button"
                        onClick={() => onEscolher(e.id)}
                        aria-label={`${e.nome}, ID ${e.id}, ${dataPorExtenso(e)}. Buscar só neste evento`}
                        className="flex min-h-16 w-full cursor-pointer items-center gap-3 rounded-xl bg-primary p-3 text-left ring-1 ring-border-secondary ring-inset transition duration-100 ease-linear outline-focus-ring hover:bg-primary_hover focus-visible:outline-2 focus-visible:outline-offset-2"
                    >
                        <img src={e.capa} alt="" className="aspect-[3/4] w-12 shrink-0 rounded-md object-cover" />
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                            <span className="line-clamp-2 text-sm font-semibold text-primary">{e.nome}</span>
                            <span className="truncate text-sm text-tertiary tabular-nums">
                                ID {e.id} · {dataEvento(e)}
                            </span>
                        </span>
                        <ChevronRight className="size-5 shrink-0 text-fg-quaternary" aria-hidden="true" />
                    </button>
                </li>
            ))}
        </ul>
    );
}

/**
 * Celular, dentro de um evento: "Todos os eventos" para voltar, o card do evento escolhido e, com várias sessões,
 * os horários numa faixa horizontal (tocar de novo na sessão escolhida tira o filtro). Sessão que ainda não abriu fica apagada; tocar explica
 * num modal (no desktop é um tooltip).
 */
export function EventoEscolhidoCelular({
    evento,
    sessao,
    onVoltar,
    onEscolherSessao,
}: {
    evento: EventoV2;
    sessao: string | null;
    onVoltar: () => void;
    onEscolherSessao: (chave: string | null) => void;
}) {
    const [fechada, setFechada] = useState<SessaoV2 | null>(null);
    const doCard = sessoesDoCard(evento);
    return (
        <motion.section
            key={evento.id}
            aria-labelledby="evento-celular"
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col gap-3"
        >
            <Button size="md" color="link-gray" iconLeading={ChevronLeft} onClick={onVoltar} className="min-h-11 self-start">
                Todos os eventos
            </Button>
            <div className="flex flex-col gap-3 rounded-xl bg-primary p-3 ring-1 ring-border-secondary ring-inset">
                <div className="flex items-center gap-3">
                    <img src={evento.capa} alt="" className="aspect-[3/4] w-12 shrink-0 rounded-md object-cover" />
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <h2 id="evento-celular" className="line-clamp-2 text-sm font-semibold text-primary">
                            {evento.nome}
                        </h2>
                        <span className="truncate text-sm text-tertiary tabular-nums">
                            ID {evento.id} · {dataEvento(evento)}
                        </span>
                    </div>
                </div>
                {/* Evento de um dia só não mostra sessão: não há o que escolher. */}
                {doCard.length > 1 && (
                    <div role="group" aria-label={`Sessões de ${evento.nome}`} className="-mx-3 flex snap-x scroll-px-3 gap-2 overflow-x-auto px-3 [scrollbar-width:none]">
                        {doCard.map((s) => {
                            const h = rotuloChipSessao(s);
                            if (situacaoSessao(s) !== "em-operacao") {
                                return (
                                    <button
                                        key={s.id}
                                        type="button"
                                        aria-disabled="true"
                                        aria-label={`Sessão ${sessaoDeHoje(s) ? `das ${h}` : `de ${h}`}. Entrada abre ${aberturaNaFrase(s)}`}
                                        onClick={() => setFechada(s)}
                                        className={cx(chip, "shrink-0 snap-start opacity-50")}
                                    >
                                        {h}
                                    </button>
                                );
                            }
                            const chave = chaveSessao(evento.id, s.id);
                            const ativo = sessao === chave;
                            return (
                                <span key={s.id} className="shrink-0 snap-start">
                                    <ChipSessao ativo={ativo} aria-label={ativo ? `Sessão das ${h}, selecionada` : `Sessão das ${h}`} onPress={() => onEscolherSessao(ativo ? null : chave)}>
                                        {h}
                                    </ChipSessao>
                                </span>
                            );
                        })}
                    </div>
                )}
            </div>
            <ModalSessaoFechada sessao={fechada} onFechar={() => setFechada(null)} />
        </motion.section>
    );
}

/** Celular: tocar numa sessão que ainda não abriu explica por quê (no desktop, o tooltip faz isso). Copy do agente de writing. */
export function ModalSessaoFechada({ sessao, onFechar, paraValidar = false }: { sessao: SessaoV2 | null; onFechar: () => void; paraValidar?: boolean }) {
    return (
        <ModalOverlay isOpen={!!sessao} onOpenChange={(a) => !a && onFechar()} isDismissable className="bg-black/40 backdrop-blur-[16px]">
            <Modal className="max-w-[400px]">
                <Dialog aria-labelledby="sessao-fechada">
                    {sessao && (
                        <div className="tema-entrada relative flex w-full flex-col gap-5 overflow-hidden rounded-2xl bg-primary p-6 shadow-xl ring-1 ring-border-secondary ring-inset">
                            <button
                                type="button"
                                onClick={onFechar}
                                aria-label="Fechar"
                                className="absolute top-3 right-3 flex size-11 items-center justify-center rounded-lg text-fg-quaternary transition duration-100 ease-linear hover:bg-primary_hover hover:text-fg-quaternary_hover"
                            >
                                <XClose className="size-5" aria-hidden="true" />
                            </button>
                            <FeaturedIcon icon={Clock} color="gray" theme="modern" size="lg" />
                            <div className="flex flex-col gap-1">
                                <h2 id="sessao-fechada" className="text-md font-semibold text-primary">
                                    Entrada ainda fechada
                                </h2>
                                <p className="text-sm text-tertiary">
                                    {sessaoDeHoje(sessao) && !paraValidar
                                        ? `A entrada da sessão das ${horaSessao(sessao)} abre às ${aberturaSessao(sessao)}.`
                                        : `A entrada da sessão de ${rotuloSessaoV2(sessao).replace("Sessão de ", "")} abre ${aberturaNaFrase(sessao)}.`}{" "}
                                    {paraValidar ? "A partir daí, você pode validar este ingresso." : "A partir daí, você pode escolher essa sessão."}
                                </p>
                            </div>
                            <Button size="lg" color="secondary" onClick={onFechar} autoFocus>
                                Entendi
                            </Button>
                        </div>
                    )}
                </Dialog>
            </Modal>
        </ModalOverlay>
    );
}

/** Título da lista de eventos (muda com o período), contagem, busca de eventos e o seletor de período (PROPOSTA). */
export function CabecalhoEventos({
    id,
    periodo,
    onPeriodo,
    buscaEvento,
    onBuscaEvento,
    total,
    celular = false,
}: {
    id: string;
    periodo: Periodo;
    onPeriodo: (p: Periodo) => void;
    buscaEvento: string;
    onBuscaEvento: (t: string) => void;
    total: number;
    celular?: boolean;
}) {
    const titulo = PERIODOS.find((x) => x.id === periodo)!.titulo;
    // Busca de eventos discreta: só a lupa; tocar abre o campo. Com termo, o campo fica aberto.
    const [aberta, setAberta] = useState(() => buscaEvento.trim() !== "");
    const campo = useRef<HTMLDivElement>(null);
    const fechar = () => {
        onBuscaEvento("");
        setAberta(false);
    };
    const lupa = !aberta && (
        <ButtonUtility size="sm" color="secondary" icon={SearchLg} tooltip={TXT_BUSCA_EVENTO.abrir} aria-label={TXT_BUSCA_EVENTO.abrir} className="size-11 justify-center" onClick={() => setAberta(true)} />
    );
    const campoBusca = (
        <AnimatePresence initial={false}>
            {aberta && (
                <motion.div
                    ref={campo}
                    key="busca-evento"
                    initial={{ opacity: 0, width: celular ? "100%" : 0 }}
                    animate={{ opacity: 1, width: celular ? "100%" : 280 }}
                    exit={{ opacity: 0, width: celular ? "100%" : 0 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className="relative overflow-hidden"
                    onBlur={(e) => {
                        // Saiu do campo sem termo: volta a ser só a lupa.
                        if (!buscaEvento.trim() && !campo.current?.contains(e.relatedTarget as Node)) setAberta(false);
                    }}
                    onKeyDown={(e) => e.key === "Escape" && fechar()}
                >
                    <Input
                        size="lg"
                        aria-label={TXT_BUSCA_EVENTO.rotulo}
                        icon={SearchLg}
                        placeholder={TXT_BUSCA_EVENTO.placeholder}
                        value={buscaEvento}
                        onChange={onBuscaEvento}
                        autoFocus
                        wrapperClassName="dark:bg-secondary pr-8"
                    />
                    <button
                        type="button"
                        aria-label={TXT_BUSCA_EVENTO.fechar}
                        onClick={fechar}
                        className={cx(
                            "absolute top-1/2 right-1 flex -translate-y-1/2 items-center justify-center rounded-md text-fg-quaternary transition duration-100 ease-linear hover:bg-primary_hover hover:text-fg-quaternary_hover",
                            "size-10",
                        )}
                    >
                        <XClose className="size-4" aria-hidden="true" />
                    </button>
                </motion.div>
            )}
        </AnimatePresence>
    );
    return (
        <div className={cx("flex gap-3", celular ? "flex-col" : "flex-wrap items-center justify-between")}>
            <div className="flex items-center gap-2">
                <h2 id={id} className={cx("font-semibold text-primary", celular ? "text-md" : "text-lg")}>
                    {titulo}
                </h2>
                <Badge size="sm" type="modern" color="gray">
                    {total}
                </Badge>
            </div>
            <div className={cx("flex gap-2", celular ? "flex-col" : "items-center")}>
                {!celular && (
                    <>
                        {lupa}
                        {campoBusca}
                    </>
                )}
                <div className={cx(celular ? "flex w-full items-center gap-2" : "w-60 shrink-0")}>
                    <div className="min-w-0 flex-1">
                        <Select
                            size="lg"
                            aria-label="Período dos eventos"
                            popoverClassName="tema-entrada"
                            selectedKey={periodo}
                            onSelectionChange={(k) => k && onPeriodo(k as Periodo)}
                            items={PERIODOS}
                        >
                            {(item) => (
                                <Select.Item id={item.id} selectionIndicator="none">
                                    {item.label}
                                </Select.Item>
                            )}
                        </Select>
                    </div>
                    {celular && lupa}
                </div>
                {/* Celular: o campo abre abaixo do seletor, na largura toda. */}
                {celular && aberta && campoBusca}
            </div>
        </div>
    );
}

/** Nenhum evento bate com a busca de eventos. */
export function VazioBuscaEvento({ termo, onLimpar }: { termo: string; onLimpar: () => void }) {
    return (
        <div className="flex flex-col items-start gap-1 rounded-xl bg-primary p-4 ring-1 ring-border-secondary ring-inset">
            <p className="text-sm font-semibold text-primary">{TXT_BUSCA_EVENTO.vazioTitulo}</p>
            <p className="text-sm text-tertiary">{TXT_BUSCA_EVENTO.vazioDescricao(termo.trim())}</p>
            <Button size="sm" color="link-gray" className="mt-2 min-h-11 md:min-h-0" onClick={onLimpar}>
                {TXT_BUSCA_EVENTO.limpar}
            </Button>
        </div>
    );
}

/** Período sem eventos: explica e oferece trocar de período. */
export function VazioPeriodo({ periodo, onPeriodo }: { periodo: Periodo; onPeriodo: (p: Periodo) => void }) {
    const v = VAZIO_PERIODO[periodo];
    return (
        <div className="flex flex-col items-start gap-1 rounded-xl bg-primary p-4 ring-1 ring-border-secondary ring-inset">
            <p className="text-sm font-semibold text-primary">{v.titulo}</p>
            <p className="text-sm text-tertiary">{v.descricao}</p>
            {v.acao && (
                <Button size="sm" color="link-gray" className="mt-2 min-h-11 md:min-h-0" onClick={() => onPeriodo(v.acao!.para)}>
                    {v.acao.label}
                </Button>
            )}
        </div>
    );
}
