import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";
import { AlertCircle, Calendar, Check, ChevronDown, ChevronUp, RefreshCw01, SearchLg, Ticket02, XClose } from "@untitledui/icons";
import { Dialog, Modal, ModalOverlay } from "@/components/application/modals/modal";
import { PaginationCardAdvanced } from "@/components/application/pagination/pagination";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Input } from "@/components/base/input/input";
import { Tooltip, TooltipTrigger } from "@/components/base/tooltip/tooltip";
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
    eventosEmOperacao,
    garantirEventosNoBackstage,
    aberturaSessao,
    horaSessao,
    rotuloSessaoV2,
    sessoesDoCard,
    situacaoSessao,
    useVersaoIngressos,
    type EventoV2,
    type ResultadoBusca,
} from "../data/entrada-v2";
import { OPERADOR_APP_SIMULADO, normalizar, plural, type IngressoEntrada } from "../data/ingressos-entrada";
import { ControleDeEntrada, Vazio } from "./controle-de-entrada";

type Consulta = "ociosa" | "carregando" | "ok" | "erro";

const ESPERA_DIGITACAO = 350;
const ATRASO_BUSCA = 700;
const ATRASO_ACAO = 1100;

/** Atalhos do painel de simulação: cada um mostra um cenário da busca. */
const CENARIOS: Array<{ rotulo: string; termo?: string; evento?: string; sessao?: string }> = [
    { termo: "Mariana Duarte", rotulo: "Mesma pessoa em 2 eventos" },
    { termo: "Lucas Prado", rotulo: "Mesma pessoa em 2 sessões" },
    { termo: "Rafael Monteiro", rotulo: "Mesma pessoa: online e PDV" },
    { evento: "52500", sessao: chaveSessao("52500", "s3"), rotulo: "Evento com 6 sessões" },
    { termo: "Otávio Lemos", rotulo: "Um resultado, já validado" },
    { termo: "Ana", rotulo: "Muitos resultados" },
    { termo: "Lucas", evento: "52110", rotulo: "Busca só no Festival de Verão" },
    { termo: "Lucas Prado", evento: "52110", sessao: chaveSessao("52110", "s3"), rotulo: "Busca no Festival de Verão, 3ª sessão" },
    { evento: "52110", sessao: chaveSessao("52110", "s2"), rotulo: "Só filtros: uma sessão" },
    { termo: "Beatriz Nogueira", rotulo: "Só em evento fora da busca" },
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

    const emOperacao = eventosEmOperacao();
    const [termo, setTermo] = useState(() => params.get("q") ?? "");
    /** Termo que de fato foi buscado (depois da pausa na digitação). */
    const [buscado, setBuscado] = useState(() => (normalizar(params.get("q") ?? "").length >= MIN_BUSCA ? (params.get("q") ?? "") : ""));
    const [eventoId, setEventoId] = useState<string | null>(() => params.get("e"));
    const [sessao, setSessao] = useState<string | null>(() => params.get("s"));
    const [consulta, setConsulta] = useState<Consulta>("ociosa");
    const [rodada, setRodada] = useState(0);
    const [page, setPage] = useState(0);
    const [pageSize, setPageSize] = useState(25);

    const [estados, setEstados] = useState<Record<string, EstadoLinha>>({});
    const [destaques, setDestaques] = useState<Set<string>>(new Set());
    const [pedido, setPedido] = useState<{ ingresso: IngressoEntrada; acao: AcaoEntrada; eventoId: string } | null>(null);
    const [simulacao, setSimulacao] = useState<Simulacao>({ falharCarregamento: false, falharValidacao: false, falharDesfazer: false, desenho: "hover" });
    const simRef = useRef(simulacao);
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
        setParams(p, { replace: true });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [buscado, eventoId, sessao]);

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
    const [folhaAberta, setFolhaAberta] = useState(false);
    const resultados = useMemo(() => buscarNaOrganizacao(buscado, { eventoId, sessao }), [buscado, eventoId, sessao, versaoStore]);
    const qtdEventos = new Set(resultados.map((r) => r.evento.id)).size;
    const curto = termo.trim() !== "" && normalizar(termo).length < MIN_BUSCA;

    const totalPages = Math.max(1, Math.ceil(resultados.length / pageSize));
    const safePage = Math.min(page, totalPages - 1);
    const visiveis = resultados.slice(safePage * pageSize, safePage * pageSize + pageSize);

    /* --------------------------------- Filtros --------------------------------- */

    const eventoSel = eventoId ? emOperacao.find((e) => e.id === eventoId) : undefined;
    const sessaoSel = useMemo(() => {
        if (!sessao) return undefined;
        const [eid, sid] = sessao.split(":");
        const e = emOperacao.find((x) => x.id === eid);
        const s = e?.sessoes.find((x) => x.id === sid);
        return e && s ? { evento: e, sessao: s } : undefined;
    }, [sessao, emOperacao]);

    const escolherEvento = (id: string | null) => {
        setEventoId(id);
        // Trocar de evento limpa a sessão (ela é de outro evento).
        if (!id || !sessao?.startsWith(`${id}:`)) setSessao(null);
    };
    /** Chip de horário: escolhe a sessão e o evento dela; "Todas" (chave nula) mantém o evento e tira a sessão. */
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
    /** Celular: contagem curta na barra fixa, no lugar do título da lista. */
    const contagemCurta =
        consulta !== "ok" || curto
            ? ""
            : buscado
              ? resultados.length === 0
                  ? "Nenhum resultado"
                  : plural(resultados.length, "resultado", "resultados")
              : eventoSel
                ? validados
                    ? `${validados.toLocaleString("pt-BR")} de ${resultados.length.toLocaleString("pt-BR")} validados`
                    : "Nenhum validado ainda"
                : "";
    const tituloLista = buscado
        ? `${plural(resultados.length, "resultado", "resultados")} para "${buscado}" ${onde}`
        : `${plural(resultados.length, "ingresso", "ingressos")} ${onde}`;

    return (
        <BackstageLayout activeProducer="entrada" showEventContext={false} compactoAteXl>
            <TemaEntrada temaLivre>
                <CabecalhoEntrada titulo="Controle de entrada" />

                <main className="flex flex-1 flex-col gap-6 px-4 pt-2 pb-10 md:px-6">
                    {emOperacao.length > 0 && !celular && (
                        <PreviaEventos
                            eventos={emOperacao}
                            selecionado={eventoId}
                            sessao={sessao}
                            onEscolher={(id) => escolherEvento(id === eventoId ? null : id)}
                            onEscolherSessao={escolherSessao}
                        />
                    )}

                    {/* Desktop e tablet: título e campo, sempre no mesmo lugar. Celular: barra fixa no topo com o campo, o
                        botão de escopo (abre a folha com os eventos) e a contagem curta; os cards dos eventos saem. */}
                    <section
                        aria-labelledby="busca-pessoa"
                        className="sticky top-[61px] z-20 -mx-4 flex flex-col gap-2 border-b border-secondary bg-[var(--entrada-fundo-pagina)] px-4 pt-2 pb-3 md:static md:mx-0 md:gap-3 md:border-0 md:bg-transparent md:p-0"
                    >
                        <h2 id="busca-pessoa" className="sr-only md:not-sr-only md:text-lg md:font-semibold md:text-primary">
                            Busque uma pessoa ou um ingresso
                        </h2>
                        <div className="flex w-full max-w-2xl flex-col gap-2">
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
                        {celular && emOperacao.length > 0 && (
                            <div className="flex items-center gap-2">
                                <Button
                                    size="md"
                                    color="secondary"
                                    iconLeading={Calendar}
                                    iconTrailing={ChevronDown}
                                    onClick={() => setFolhaAberta(true)}
                                    aria-label={`Escolher evento e sessão. Agora: ${eventoSel ? `${eventoSel.nome}${sessaoSel ? `, sessão das ${horaSessao(sessaoSel.sessao)}` : ""}` : "todos os eventos"}`}
                                    className="min-h-11 min-w-0 flex-1 justify-start [&>span]:truncate"
                                >
                                    {eventoSel ? `${eventoSel.nome}${sessaoSel ? ` · ${horaSessao(sessaoSel.sessao)}` : ""}` : `Todos os eventos · ${emOperacao.length}`}
                                </Button>
                                {eventoSel && <ButtonUtility size="sm" color="tertiary" icon={XClose} aria-label="Voltar para todos os eventos" className="size-11 shrink-0 justify-center" onClick={limparFiltros} />}
                                {contagemCurta && (
                                    <span className="ml-auto shrink-0 text-sm text-tertiary tabular-nums" aria-live="polite">
                                        {contagemCurta}
                                    </span>
                                )}
                            </div>
                        )}
                    </section>

                    {/* Celular, estado zero: a lista leve dos eventos (tocar escolhe o evento). */}
                    {celular && emOperacao.length > 0 && !eventoId && !buscado && !curto && (
                        <section aria-labelledby="eventos-celular" className="flex flex-col gap-2">
                            <h2 id="eventos-celular" className="text-md font-semibold text-primary">
                                Eventos em operação agora
                            </h2>
                            <ListaEventosCelular eventos={emOperacao} selecionado={eventoId} sessao={sessao} onEscolher={escolherSessao} />
                        </section>
                    )}

                    {emOperacao.length === 0 ? (
                        <Vazio icone={SearchLg} titulo="Nenhum evento em operação agora" descricao="A busca fica disponível quando a entrada de um evento começar." />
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
                            {/* No celular, a contagem curta fica na barra fixa. */}
                            <div className="hidden flex-col gap-1 md:flex">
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
                            {visiveis.map((r) => (
                                <LinhaIngresso
                                    key={r.ingresso.id}
                                    ingresso={r.ingresso}
                                    estado={estados[r.ingresso.id] ?? null}
                                    atualizadoPorOutroCanal={destaques.has(r.ingresso.id)}
                                    desenho={simulacao.desenho}
                                    evento={{ nome: r.evento.nome, id: r.evento.id, sessao: rotuloSessaoV2(r.sessao), capa: r.evento.capa }}
                                    onAlternar={(v) =>
                                        estados[r.ingresso.id]?.startsWith("erro")
                                            ? alternar(r.ingresso, r.evento.id, v)
                                            : setPedido({ ingresso: r.ingresso, eventoId: r.evento.id, acao: v ? "validar" : "desfazer" })
                                    }
                                />
                            ))}
                            {resultados.length > pageSize && (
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

                <FolhaEventos
                    aberta={folhaAberta && celular}
                    onFechar={() => setFolhaAberta(false)}
                    eventos={emOperacao}
                    selecionado={eventoId}
                    sessao={sessao}
                    onEscolher={(eid, chave) => {
                        if (eid) escolherSessao(eid, chave);
                        else limparFiltros();
                        setFolhaAberta(false);
                    }}
                />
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
function PreviaEventos({
    eventos,
    selecionado,
    sessao,
    onEscolher,
    onEscolherSessao,
}: {
    eventos: EventoV2[];
    selecionado: string | null;
    sessao: string | null;
    onEscolher: (id: string) => void;
    onEscolherSessao: (eventoId: string, chave: string | null) => void;
}) {
    const [aberto, setAberto] = useState(false);
    // O evento escolhido nunca fica escondido atrás do "Mostrar todos".
    const indiceSel = eventos.findIndex((e) => e.id === selecionado);
    const expandido = aberto || indiceSel >= 3;
    const terceiroVisivel = expandido || indiceSel === 2;
    return (
        <section aria-labelledby="previa-eventos" className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
                <h2 id="previa-eventos" className="text-lg font-semibold text-primary">
                    Eventos em operação agora
                </h2>
                <Badge size="sm" type="modern" color="gray">
                    {eventos.length}
                </Badge>
            </div>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {eventos.map((e, i) => (
                    <li key={e.id} className={cx(!expandido && (i >= 3 ? "hidden" : i === 2 && !terceiroVisivel ? "hidden xl:block" : undefined))}>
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
            {eventos.length > 2 && (
                <Button
                    size="sm"
                    color="link-gray"
                    iconTrailing={expandido ? ChevronUp : ChevronDown}
                    onClick={() => setAberto((a) => !a)}
                    aria-expanded={expandido}
                    isDisabled={indiceSel >= 3}
                    className={cx("self-end", eventos.length <= 3 && "xl:hidden")}
                >
                    {expandido ? "Mostrar menos" : `Mostrar todos os ${eventos.length} eventos`}
                </Button>
            )}
        </section>
    );
}

const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const dataPorExtenso = (e: EventoV2) => {
    const d = new Date(e.sessoes[0].inicio);
    return `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`;
};

function CardEvento({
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
                            const h = horaSessao(s);
                            if (situacaoSessao(s) !== "em-operacao") {
                                return (
                                    <Tooltip key={s.id} title={`Entrada abre às ${aberturaSessao(s)}`} placement="top">
                                        <TooltipTrigger
                                            aria-disabled="true"
                                            aria-label={`Sessão das ${h}. Entrada abre às ${aberturaSessao(s)}`}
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
                        {selecionado && (
                            <ChipSessao ativo={!sessao} aria-label={!sessao ? "Todas as sessões, selecionado" : "Todas as sessões"} onPress={() => onEscolherSessao(null)}>
                                Todas
                            </ChipSessao>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

const chip =
    "inline-flex h-11 min-w-11 xl:h-8 items-center justify-center rounded-md px-2.5 text-sm font-medium tabular-nums ring-1 ring-inset outline-focus-ring transition duration-100 ease-linear focus-visible:outline-2 focus-visible:outline-offset-2 bg-primary text-secondary ring-border-primary";

function ChipSessao({ ativo, onPress, children, "aria-label": ariaLabel }: { ativo: boolean; onPress: () => void; children: string; "aria-label": string }) {
    return (
        <button
            type="button"
            aria-pressed={ativo}
            aria-label={ariaLabel}
            onClick={onPress}
            className={cx(chip, "cursor-pointer hover:bg-secondary_hover hover:text-primary", ativo && "bg-fg-primary text-bg-primary ring-transparent hover:bg-fg-secondary hover:text-bg-primary")}
        >
            {children}
        </button>
    );
}

/* --------------------------------- Celular --------------------------------- */

/** Abaixo de 768 px: a busca vira barra fixa e o filtro de evento vai para uma folha de baixo para cima. */
function useCelular() {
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

/** Folha de baixo para cima com "Todos os eventos" e os eventos em operação, cada um com os horários. */
function FolhaEventos({
    aberta,
    onFechar,
    eventos,
    selecionado,
    sessao,
    onEscolher,
}: {
    aberta: boolean;
    onFechar: () => void;
    eventos: EventoV2[];
    selecionado: string | null;
    sessao: string | null;
    onEscolher: (eventoId: string | null, chave: string | null) => void;
}) {
    return (
        <ModalOverlay isOpen={aberta} onOpenChange={(a) => !a && onFechar()} isDismissable className="items-end p-0 pb-0 sm:items-end sm:p-0">
            <Modal
                className={(s) =>
                    cx(
                        "fixed inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-2xl bg-primary pb-[env(safe-area-inset-bottom)] shadow-xl ring-1 ring-border-secondary max-sm:rounded-b-none",
                        s.isEntering && "duration-250 ease-out animate-in slide-in-from-bottom motion-reduce:animate-none",
                        s.isExiting && "duration-200 ease-in animate-out slide-out-to-bottom motion-reduce:animate-none",
                    )
                }
            >
                <Dialog aria-labelledby="folha-eventos" className="tema-entrada block">
                    <div className="flex flex-col">
                        <span className="mx-auto mt-2 h-1 w-10 rounded-full bg-quaternary" aria-hidden="true" />
                        <div className="flex items-center justify-between px-4 pt-3 pb-2">
                            <h2 id="folha-eventos" className="text-md font-semibold text-primary">
                                Escolha o evento
                            </h2>
                            <ButtonUtility size="sm" color="tertiary" icon={XClose} aria-label="Fechar" className="size-11 justify-center" onClick={onFechar} />
                        </div>
                        <button
                            type="button"
                            aria-pressed={!selecionado}
                            onClick={() => onEscolher(null, null)}
                            className={cx("flex min-h-14 items-center gap-3 px-4 py-3 text-left transition duration-100 ease-linear hover:bg-primary_hover", !selecionado && "bg-secondary")}
                        >
                            <span className="flex min-w-0 flex-1 flex-col">
                                <span className="text-sm font-semibold text-primary">Todos os eventos</span>
                                <span className="text-sm text-tertiary">{eventos.length} em operação agora</span>
                            </span>
                            {!selecionado && <Check className="size-5 shrink-0 text-fg-primary" aria-hidden="true" />}
                        </button>
                        <div className="pb-4">
                            <ListaEventosCelular eventos={eventos} selecionado={selecionado} sessao={sessao} onEscolher={onEscolher} naFolha />
                        </div>
                    </div>
                </Dialog>
            </Modal>
        </ModalOverlay>
    );
}

/** Lista de eventos do celular (estado zero e folha): capa, nome, ID · data e, com várias sessões, os horários em faixa horizontal. */
function ListaEventosCelular({
    eventos,
    selecionado,
    sessao,
    onEscolher,
    naFolha = false,
}: {
    eventos: EventoV2[];
    selecionado: string | null;
    sessao: string | null;
    onEscolher: (eventoId: string, chave: string | null) => void;
    naFolha?: boolean;
}) {
    return (
        <ul className={cx("flex flex-col", naFolha ? "divide-y divide-secondary border-t border-secondary" : "divide-y divide-secondary overflow-hidden rounded-xl bg-primary ring-1 ring-border-secondary ring-inset")}>
            {eventos.map((e) => {
                const escolhido = selecionado === e.id;
                const doCard = sessoesDoCard(e);
                const varias = doCard.length > 1;
                return (
                    <li key={e.id} className={cx("flex flex-col gap-2 py-3", escolhido && "bg-secondary")}>
                        <button
                            type="button"
                            aria-pressed={escolhido}
                            onClick={() => onEscolher(e.id, null)}
                            className="flex min-h-12 items-center gap-3 px-4 text-left"
                        >
                            <img src={e.capa} alt="" className="aspect-[3/4] w-10 shrink-0 rounded-md object-cover" />
                            <span className="flex min-w-0 flex-1 flex-col">
                                <span className="line-clamp-2 text-sm font-semibold text-primary">{e.nome}</span>
                                <span className="text-sm text-tertiary tabular-nums">
                                    ID {e.id} · {dataEvento(e)}
                                </span>
                            </span>
                            {escolhido && <Check className="size-5 shrink-0 text-fg-primary" aria-hidden="true" />}
                        </button>
                        {varias && (
                            <div role="group" aria-label={`Sessões de ${e.nome}`} className="flex snap-x scroll-pl-[68px] gap-2 overflow-x-auto pr-4 pl-[68px] [scrollbar-width:none]">
                                {doCard.map((s) => {
                                    const h = horaSessao(s);
                                    if (situacaoSessao(s) !== "em-operacao") {
                                        return (
                                            <span key={s.id} className="flex shrink-0 snap-start flex-col items-start gap-0.5" aria-label={`Sessão das ${h}. Entrada abre às ${aberturaSessao(s)}`}>
                                                <span className={cx(chip, "h-11 cursor-not-allowed opacity-50")} aria-hidden="true">
                                                    {h}
                                                </span>
                                                <span className="text-xs whitespace-nowrap text-tertiary" aria-hidden="true">
                                                    Entrada abre às {aberturaSessao(s)}
                                                </span>
                                            </span>
                                        );
                                    }
                                    const chave = chaveSessao(e.id, s.id);
                                    const ativo = escolhido && sessao === chave;
                                    return (
                                        <span key={s.id} className="shrink-0 snap-start">
                                            <ChipSessao ativo={ativo} aria-label={ativo ? `Sessão das ${h}, selecionada` : `Sessão das ${h}`} onPress={() => onEscolher(e.id, chave)}>
                                                {h}
                                            </ChipSessao>
                                        </span>
                                    );
                                })}
                                {escolhido && (
                                    <span className="shrink-0 snap-start">
                                        <ChipSessao ativo={!sessao} aria-label={!sessao ? "Todas as sessões, selecionado" : "Todas as sessões"} onPress={() => onEscolher(e.id, null)}>
                                            Todas
                                        </ChipSessao>
                                    </span>
                                )}
                            </div>
                        )}
                    </li>
                );
            })}
        </ul>
    );
}
