/** Peças da tela do Controle de entrada: eventos (cards, chips, celular), vazios e textos. */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Button as AriaButton } from "react-aria-components";
import { useSearchParams } from "react-router";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { AlertCircle, ArrowDown, CheckCircle, CheckSquare, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Clock, RefreshCw01, SearchLg, Ticket02, XClose } from "@untitledui/icons";
import { EmptyState } from "@/components/application/empty-state/empty-state";
import { Dialog, Modal, ModalOverlay } from "@/components/application/modals/modal";
import { PaginationCardAdvanced } from "@/components/application/pagination/pagination";
import { Badge } from "@/components/base/badges/badges";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Dropdown } from "@/components/base/dropdown/dropdown";
import { CheckboxBase } from "@/components/base/checkbox/checkbox";
import { ButtonGroup, ButtonGroupItem } from "@/components/base/button-group/button-group";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { Select } from "@/components/base/select/select";
import { Tooltip, TooltipTrigger } from "@/components/base/tooltip/tooltip";
import { FeaturedIcon } from "@/components/foundations/featured-icon/featured-icon";
import { cx } from "@/utils/cx";
import { BackstageLayout } from "../../components/Backstage";
import { LinhaCarregando, LinhaIngresso, type EstadoLinha } from "./linha-ingresso";
import { ModalEntrada, type AcaoEntrada } from "./modal-entrada";
import { PainelSimulacao, type Simulacao } from "./painel-simulacao";
import { CabecalhoEntrada, TemaEntrada } from "./ui-entrada";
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
export const CENARIOS: Array<{ rotulo: string; termo?: string; evento?: string; sessao?: string; eventos?: string[] }> = [
    { termo: "Mariana Duarte", rotulo: "Mesma pessoa em 2 eventos (dias diferentes)" },
    { termo: "Lucas Prado", rotulo: "Ingresso só na última sessão" },
    { termo: "Rafael Monteiro", rotulo: "Mesma pessoa: online e PDV (dias diferentes)" },
    { evento: "52500", rotulo: "Evento com 12 sessões" },
    { evento: "52500", sessao: chaveSessao("52500", "s1"), rotulo: "12 sessões, escolhida pela lista" },
    { termo: "Otávio Lemos", rotulo: "Um resultado, já validado" },
    { termo: "Ana", rotulo: "Muitos resultados" },
    { termo: "Lucas", evento: "52110", rotulo: "Busca só no Festival de Verão" },
    { termo: "Lucas Prado", evento: "52110", sessao: chaveSessao("52110", "s3"), rotulo: "Busca no Festival de Verão, 3ª sessão" },
    { evento: "52110", sessao: chaveSessao("52110", "s2"), rotulo: "Só filtros: uma sessão" },
    { termo: "Beatriz Nogueira", rotulo: "Ingresso de amanhã (ainda fechado)" },
    { termo: "Marcelo Tavares", rotulo: "Réveillon: 31 e 01" },
    // Detalhes e histórico (16/12/2026)
    { termo: "Renata Siqueira", rotulo: "Disponível, sem histórico" },
    { termo: "Otávio Lemos", rotulo: "Validado pelo app" },
    { termo: "Gabriel Fontes", rotulo: "Validado no Backstage" },
    { termo: "Camila Brandão", rotulo: "Validação desfeita" },
    { termo: "Thiago Moura", rotulo: "Transferência pendente" },
    { termo: "Paulo Rezende", rotulo: "3 ingressos e buscas de vários operadores" },
    { termo: "Ana", eventos: ["52110", "48213", "51027"], rotulo: "Busca em 3 eventos selecionados" },
];

/* ------------------------- Seleção de vários eventos (16/12/2026) ------------------------- */

/** Modo de seleção: o botão ao lado da lupa liga; os cards ganham caixa de seleção e a busca vale só nos marcados. */
export interface SelecaoEventos {
    ativo: boolean;
    ids: string[];
    onAlternarModo: () => void;
    onMarcar: (id: string) => void;
    onLimpar: () => void;
}

/** Copy do agente de Writing. */
export const TXT_SELECAO = {
    ligar: "Selecionar eventos",
    /** O botão de ícone, ligado, tira a seleção (não conclui). */
    desligar: "Cancelar seleção",
    contagem: (n: number) => (n === 1 ? "1 evento selecionado" : `${n} eventos selecionados`),
    /** O estado vem do aria-checked (role="checkbox"). */
    card: (nome: string, id: string) => `${nome}, ID ${id}`,
    faixaBotao: "Mudar seleção",
    /** "nos 3 eventos selecionados": não confunde com a busca em todos ("em 5 eventos"). */
    titulo: (n: number) => `nos ${n} eventos selecionados`,
    vazio: (n: number) => `A busca está só nos ${n} eventos selecionados. O ingresso pode ser de outro evento.`,
};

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
    selecao,
}: {
    selecao?: SelecaoEventos;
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
            <CabecalhoEventos id="previa-eventos" periodo={periodo} onPeriodo={onPeriodo} buscaEvento={buscaEvento} onBuscaEvento={onBuscaEvento} total={eventos.length} selecao={selecao} />
            {/* Modo de seleção: quantos estão marcados e desmarcar todos. Sem "Concluir": ir para a busca recolhe os cards. */}
            {selecao?.ativo && <BarraSelecao selecao={selecao} />}
            {eventos.length === 0 ? (
                buscaEvento.trim() ? <VazioBuscaEvento termo={buscaEvento} onLimpar={() => onBuscaEvento("")} /> : <VazioPeriodo periodo={periodo} onPeriodo={onPeriodo} />
            ) : (
                <div className="relative">
                    <div ref={caixa} onScroll={medir} className="rolagem-entrada relative -mr-[18px] -ml-0.5 max-h-[364px] overflow-y-auto overscroll-contain rounded-xl p-0.5 pr-2">
                        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                            {eventos.map((e) => (
                                <li key={e.id}>
                                    <CardEvento
                                        evento={e}
                                        marcavel={selecao?.ativo}
                                        marcado={selecao?.ids.includes(e.id)}
                                        onMarcar={() => selecao?.onMarcar(e.id)}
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

/** Modo de seleção: quantos estão marcados. Sem nenhum marcado, não aparece. Sem "Desmarcar todos": desmarcar tudo é o botão de seleção (16/12/2026). */
export function BarraSelecao({ selecao }: { selecao: SelecaoEventos }) {
    if (!selecao.ids.length) return null;
    return (
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl bg-secondary px-4 py-2" aria-live="polite">
            <span className="text-sm text-secondary">
                <span className="font-semibold text-primary">{TXT_SELECAO.contagem(selecao.ids.length)}</span>
            </span>
        </div>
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
    marcavel = false,
    marcado = false,
    onMarcar,
    livre = false,
}: {
    /** Nova V2 (17/12/2026): todas as sessões do evento, todas escolhíveis (sem janela de horário). */
    livre?: boolean;
    /** Modo de seleção de vários eventos: caixa de seleção no card, sem os horários (a busca vale para todas as sessões). */
    marcavel?: boolean;
    marcado?: boolean;
    onMarcar?: () => void;
    evento: EventoV2;
    selecionado: boolean;
    sessao: string | null;
    onClick: () => void;
    onEscolherSessao: (chave: string | null) => void;
}) {
    const doCard = livre ? [...evento.sessoes].sort((a, b) => a.inicio.localeCompare(b.inicio)) : sessoesDoCard(evento);
    const varias = doCard.length > 1;
    const base = `${evento.nome}, ID ${evento.id}, ${dataPorExtenso(evento)}.`;
    if (marcavel) {
        return (
            <div
                className={cx(
                    "relative flex h-full cursor-pointer items-center gap-3 rounded-xl bg-primary p-3 ring-1 ring-border-secondary ring-inset transition duration-100 ease-linear hover:bg-primary_hover has-[[data-card]:focus-visible]:outline-2 has-[[data-card]:focus-visible]:outline-offset-2 has-[[data-card]:focus-visible]:outline-focus-ring",
                    marcado && "bg-secondary ring-2 ring-fg-primary hover:bg-secondary",
                )}
            >
                <CheckboxBase size="md" isSelected={marcado} className="shrink-0" />
                <img src={evento.capa} alt="" className="aspect-[3/4] w-12 shrink-0 rounded-md object-cover" />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <button
                        type="button"
                        data-card
                        role="checkbox"
                        aria-checked={marcado}
                        onClick={onMarcar}
                        aria-label={TXT_SELECAO.card(evento.nome, evento.id)}
                        className="cursor-pointer truncate text-left text-sm font-semibold text-primary outline-none after:absolute after:inset-0 after:rounded-xl"
                    >
                        {evento.nome}
                    </button>
                    <span className="truncate text-sm text-tertiary tabular-nums">
                        ID {evento.id} · {dataEvento(evento)}
                    </span>
                </div>
            </div>
        );
    }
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
                {/* Evento de um dia só não mostra sessão: não há o que escolher. Os horários vão em fila até onde cabem; o que sobra vai para o "+N". */}
                {varias && (
                    <LinhaSessoes
                        evento={evento}
                        sessoes={doCard}
                        sessao={sessao}
                        onEscolherSessao={onEscolherSessao}
                        livre={livre}
                        className="pointer-events-none z-10 pt-2 *:pointer-events-auto"
                    />
                )}
            </div>
        </div>
    );
}

/** Um horário de sessão: aberto vira chip de filtro; ainda fechado fica apagado, com o horário de abertura no tooltip. */
export function ChipDeSessao({
    eventoId,
    s,
    sessao,
    onEscolherSessao,
    onFechada,
    livre = false,
}: {
    eventoId: string;
    s: SessaoV2;
    sessao: string | null;
    onEscolherSessao: (chave: string | null) => void;
    /** Celular: tocar na sessão fechada explica num modal (no desktop é o tooltip). */
    onFechada?: (s: SessaoV2) => void;
    /** Nova V2 (17/12/2026): sem janela de horário, toda sessão é escolhível. */
    livre?: boolean;
}) {
    const h = rotuloChipSessao(s);
    if (!livre && situacaoSessao(s) !== "em-operacao") {
        if (onFechada) {
            return (
                <button
                    type="button"
                    aria-disabled="true"
                    aria-label={`Sessão ${sessaoDeHoje(s) ? `das ${h}` : `de ${h}`}. Entrada abre ${aberturaNaFrase(s)}`}
                    onClick={() => onFechada(s)}
                    className={cx(chip, "shrink-0 opacity-50")}
                >
                    {h}
                </button>
            );
        }
        return (
            <Tooltip title={`Entrada abre ${sessaoDeHoje(s) ? `às ${aberturaSessao(s)}` : aberturaComDia(s)}`} placement="top">
                <TooltipTrigger
                    aria-disabled="true"
                    aria-label={`Sessão ${sessaoDeHoje(s) ? `das ${h}` : `de ${h}`}. Entrada abre ${aberturaNaFrase(s)}`}
                    className={cx(chip, "shrink-0 cursor-not-allowed opacity-50")}
                >
                    {h}
                </TooltipTrigger>
            </Tooltip>
        );
    }
    const chave = chaveSessao(eventoId, s.id);
    const ativo = sessao === chave;
    return (
        <ChipSessao ativo={ativo} aria-label={ativo ? `Sessão das ${h}, selecionada` : `Sessão das ${h}`} onPress={() => onEscolherSessao(ativo ? null : chave)}>
            {h}
        </ChipSessao>
    );
}

/**
 * Horários em fila, em ordem, numa linha só. Quando não cabem todos na largura disponível (muda com a tela), o último
 * espaço vira "+N", que abre a lista completa. A sessão escolhida nunca some: entra no lugar do último horário à vista.
 * A largura de cada chip é medida numa cópia invisível, e recalculada quando o espaço muda.
 */
export function LinhaSessoes({
    evento,
    sessoes,
    sessao,
    onEscolherSessao,
    onFechada,
    className,
    livre = false,
}: {
    evento: EventoV2;
    sessoes: SessaoV2[];
    sessao: string | null;
    onEscolherSessao: (chave: string | null) => void;
    onFechada?: (s: SessaoV2) => void;
    className?: string;
    /** Nova V2: toda sessão é escolhível (sem janela de horário). */
    livre?: boolean;
}) {
    const caixa = useRef<HTMLDivElement>(null);
    const medidas = useRef<HTMLDivElement>(null);
    const [cabem, setCabem] = useState(sessoes.length);
    /** Com o menu do "+N" aberto, só ele fica destacado: a sessão escolhida volta ao visual normal até o menu fechar (21/12/2026, pedido da designer). */
    const [menuAberto, setMenuAberto] = useState(false);
    useLayoutEffect(() => {
        const c = caixa.current;
        const m = medidas.current;
        if (!c || !m) return;
        const calcular = () => {
            const larguras = [...m.children].map((el) => (el as HTMLElement).offsetWidth);
            const mais = larguras.pop() ?? 0;
            const livre = c.clientWidth;
            const gap = 8;
            const todas = larguras.reduce((t, w) => t + w, 0) + gap * (larguras.length - 1);
            if (todas <= livre) return setCabem(larguras.length);
            let soma = mais;
            let k = 0;
            while (k < larguras.length && soma + larguras[k] + gap <= livre) soma += larguras[k++] + gap;
            setCabem(Math.max(1, k));
        };
        calcular();
        const ro = new ResizeObserver(calcular);
        ro.observe(c);
        return () => ro.disconnect();
    }, [sessoes.length]);
    let visiveis = sessoes.slice(0, cabem);
    const escolhida = sessoes.find((s) => chaveSessao(evento.id, s.id) === sessao);
    if (escolhida && !visiveis.includes(escolhida)) visiveis = [...visiveis.slice(0, -1), escolhida].sort((a, b) => a.inicio.localeCompare(b.inicio));
    const ocultas = sessoes.length - visiveis.length;
    return (
        <div ref={caixa} role="group" aria-label={`Sessões de ${evento.nome}`} className={cx("relative flex min-w-0 gap-2", className)}>
            {visiveis.map((s) => (
                <ChipDeSessao key={s.id} eventoId={evento.id} s={s} sessao={menuAberto ? null : sessao} onEscolherSessao={onEscolherSessao} onFechada={onFechada} livre={livre} />
            ))}
            {/* O "+N" lista só as sessões que não couberam na linha (21/12/2026, pedido da designer). */}
            {ocultas > 0 && <MaisSessoes evento={evento} sessoes={sessoes.filter((s) => !visiveis.includes(s))} sessao={sessao} ocultas={ocultas} onEscolherSessao={onEscolherSessao} onOpenChange={setMenuAberto} livre={livre} />}
            {/* Régua invisível: os mesmos chips, para medir quanto cabe (o último é o "+N" com o maior número possível). */}
            <div ref={medidas} aria-hidden="true" className="invisible absolute top-0 left-0 flex h-0 w-0 gap-2 overflow-hidden *:shrink-0">
                {sessoes.map((s) => (
                    <span key={s.id} className={chip}>
                        {rotuloChipSessao(s)}
                    </span>
                ))}
                <span className={chip}>{TXT_SESSOES.rotulo(sessoes.length)}</span>
            </div>
        </div>
    );
}

/** "+N": abre todas as sessões do dia num menu (escolha única). As que ainda não abriram ficam desabilitadas, com o horário de abertura. */
export function MaisSessoes({
    evento,
    sessoes,
    sessao,
    ocultas,
    onEscolherSessao,
    onOpenChange,
    livre = false,
}: {
    evento: EventoV2;
    sessoes: SessaoV2[];
    sessao: string | null;
    ocultas: number;
    onEscolherSessao: (chave: string | null) => void;
    onOpenChange?: (aberto: boolean) => void;
    livre?: boolean;
}) {
    const fechadas = sessoes.filter((s) => !livre && situacaoSessao(s) !== "em-operacao").map((s) => chaveSessao(evento.id, s.id));
    return (
        <Dropdown.Root onOpenChange={onOpenChange}>
            <Tooltip title={TXT_SESSOES.tooltip} placement="top">
                <AriaButton
                    aria-label={TXT_SESSOES.aria(ocultas)}
                    className={cx(
                        chip,
                        "shrink-0 cursor-pointer hover:bg-secondary_hover hover:text-primary",
                        // Menu aberto: o "+N" fica como chip escolhido, ligado à lista que abriu embaixo (21/12/2026, pedido da designer)
                        "aria-expanded:bg-fg-primary aria-expanded:text-bg-primary aria-expanded:ring-transparent aria-expanded:hover:bg-fg-secondary aria-expanded:hover:text-bg-primary",
                    )}
                >
                    {TXT_SESSOES.rotulo(ocultas)}
                </AriaButton>
            </Tooltip>
            <Dropdown.Popover placement="bottom start" className={cx("tema-entrada", fechadas.length ? "w-48" : "w-36")}>
                <p className="px-4 pt-3 pb-1 text-xs font-semibold text-tertiary">{TXT_SESSOES.titulo}</p>
                <Dropdown.Menu
                    aria-label={`Sessões de ${evento.nome}`}
                    selectionMode="single"
                    selectedKeys={sessao ? [sessao] : []}
                    disabledKeys={fechadas}
                    onAction={(k) => onEscolherSessao(String(k) === sessao ? null : String(k))}
                    className="max-h-80"
                >
                    {sessoes.map((s) => {
                        const k = chaveSessao(evento.id, s.id);
                        const aberta = livre || situacaoSessao(s) === "em-operacao";
                        return (
                            <Dropdown.Item
                                key={k}
                                id={k}
                                label={rotuloChipSessao(s)}
                                textValue={rotuloChipSessao(s)}
                                addon={aberta ? undefined : TXT_SESSOES.abre(s)}
                            />
                        );
                    })}
                </Dropdown.Menu>
            </Dropdown.Popover>
        </Dropdown.Root>
    );
}

/** Copy do "+N" e da lista de sessões (agente de writing). */
export const TXT_SESSOES = {
    rotulo: (n: number) => `+${n}`,
    aria: (n: number) => `Ver mais ${n} ${n === 1 ? "sessão" : "sessões"}`,
    tooltip: "Ver outras sessões",
    titulo: "Outras sessões",
    /** Igual ao tooltip dos chips fechados ("Entrada abre às 16h"), mais curto. */
    abre: (s: SessaoV2) => (sessaoDeHoje(s) ? `Abre às ${aberturaSessao(s)}` : `Abre ${aberturaComDia(s)}`),
};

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
            className={cx(chip, "shrink-0 cursor-pointer hover:bg-secondary_hover hover:text-primary", ativo && chipAtivo)}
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
                {/* Evento de um dia só não mostra sessão. Com várias, a mesma fila do desktop: até onde cabem, e "+N" com todas. */}
                {doCard.length > 1 && <LinhaSessoes evento={evento} sessoes={doCard} sessao={sessao} onEscolherSessao={onEscolherSessao} onFechada={setFechada} />}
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
    selecao,
}: {
    selecao?: SelecaoEventos;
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
    const botaoSelecao = selecao && (
        <ButtonUtility
            size="sm"
            color="secondary"
            icon={CheckSquare}
            tooltip={selecao.ativo ? TXT_SELECAO.desligar : TXT_SELECAO.ligar}
            aria-label={selecao.ativo ? TXT_SELECAO.desligar : TXT_SELECAO.ligar}
            aria-pressed={selecao.ativo}
            className={cx("size-11 shrink-0 justify-center", selecao.ativo && "bg-active ring-2 ring-fg-primary *:data-icon:text-fg-primary")}
            onClick={selecao.onAlternarModo}
        />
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
                        {/* Selecionar vários eventos: ao lado da lupa, no mesmo tamanho; ligado, fica marcado. */}
                        {botaoSelecao}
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
                    {celular && botaoSelecao}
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

/* ------------------------------ Estados vazios ------------------------------ */

export function Vazio({
    icone,
    cor = "gray",
    titulo,
    descricao,
    acao,
}: {
    icone: typeof SearchLg;
    cor?: "gray" | "error";
    titulo: string;
    descricao?: string;
    acao?: { label: string; icone?: typeof SearchLg; onClick: () => void };
}) {
    return (
        <div
            className="flex justify-center rounded-xl bg-primary px-6 py-14 ring-1 ring-border-secondary ring-inset"
            role={cor === "error" ? "alert" : undefined}
        >
            <EmptyState size="md">
                <EmptyState.Header pattern="none">
                    <EmptyState.FeaturedIcon icon={icone} color={cor} theme={cor === "error" ? "light" : "modern"} />
                </EmptyState.Header>
                <EmptyState.Content className={acao ? undefined : "mb-0"}>
                    <EmptyState.Title className="text-center text-balance">{titulo}</EmptyState.Title>
                    {descricao && <EmptyState.Description className="whitespace-pre-line">{descricao}</EmptyState.Description>}
                </EmptyState.Content>
                {acao && (
                    <EmptyState.Footer>
                        <Button size="md" color="secondary" iconLeading={acao.icone} onClick={acao.onClick}>
                            {acao.label}
                        </Button>
                    </EmptyState.Footer>
                )}
            </EmptyState>
        </div>
    );
}
