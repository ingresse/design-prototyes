import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigationType, useSearchParams } from "react-router";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { toast } from "sonner";
import { AlertCircle, CheckCircle, ChevronDown, RefreshCw01, SearchLg, Ticket02, XClose } from "@untitledui/icons";
import { PaginationCardAdvanced } from "@/components/application/pagination/pagination";
import { ButtonGroup, ButtonGroupItem } from "@/components/base/button-group/button-group";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { cx } from "@/utils/cx";
import { BackstageLayout } from "../../components/Backstage";
import { LinhaCarregando, LinhaIngresso, type EstadoLinha } from "../components/linha-ingresso";
import { ModalEntrada, type AcaoEntrada } from "../components/modal-entrada";
import { DetalhesIngressoV2 } from "../components/detalhes-ingresso-v2";
import { PainelSimulacao, type Simulacao } from "../components/painel-simulacao";
import { CabecalhoEntrada, TemaEntrada } from "../components/ui-entrada";
import { CardEvento, LinhaSessoes, STATUS, TXT_VAZIO, Vazio, type Consulta, type FiltroStatus } from "../components/eventos-entrada";
import { SelecaoEventosV2, TXT_SELECAO_V2 } from "../components/selecao-eventos-v2";
import { registrar } from "../data/historico-entrada";
import { MIN_BUSCA, atualizarIngressos, dataEvento, reiniciarIngressos, rotuloChipSessao, rotuloSessaoV2, useVersaoIngressos, type EventoV2 } from "../data/entrada-v2";
import {
    buscarNova,
    eventoNova,
    impedimentoDe,
    ingressoNova,
    reiniciarImpedimentos,
    retirarDaRevenda,
    useVersaoImpedimentos,
    type PeriodoNova,
    type TipoImpedimento,
} from "../data/entrada-nova";
import { OPERADOR_APP_SIMULADO, normalizar, type IngressoEntrada } from "../data/ingressos-entrada";

const ESPERA_DIGITACAO = 350;
const ATRASO_BUSCA = 700;
const ATRASO_ACAO = 1100;
const EASE = [0.22, 1, 0.36, 1] as const;

/** Copy do agente de Writing (17/12/2026). */
const TXT = {
    titulo: "Encontre um ingresso",
    descricao: "Busque pelo nome, CPF ou código do ingresso.",
    buscaRotulo: "Buscar ingresso",
    placeholder: "Nome, CPF ou código",
    dicaMinimo: "Digite pelo menos 3 caracteres",
    contexto: {
        rotulo: "Buscando em",
        eventos: (nome: string, n: number) => (n > 1 ? `${nome} e mais ${n - 1}` : nome),
        todas: "Todas as sessões",
        acao: "Alterar eventos",
    },
    resultados: (n: number) => (n === 1 ? "1 ingresso encontrado" : `${n.toLocaleString("pt-BR")} ingressos encontrados`),
    semResultados: {
        titulo: "Nenhum ingresso encontrado",
        descricao: "Buscamos só nos eventos selecionados.\nConfira os dados ou altere os eventos.",
    },
    erro: { titulo: "Não foi possível buscar", descricao: "Verifique sua conexão e tente de novo.", acao: "Tentar de novo" },
    impedimento: {
        revenda: {
            badge: "Em revenda",
            leitor: "Ingresso em revenda. Não pode ser validado até o titular retirar o anúncio.",
            cor: "warning" as const,
        },
        antifraude: {
            badge: "Bloqueado",
            leitor: "Ingresso bloqueado pela análise de segurança. Não pode ser validado. Oriente a pessoa a falar com o atendimento da Ingresse.",
            cor: "error" as const,
        },
    } satisfies Record<TipoImpedimento, { badge: string; leitor: string; cor: "warning" | "error" }>,
};

const lerLista = (v: string | null) => v?.split(",").filter(Boolean) ?? [];

/**
 * Rota da V2. Entrar pela URL ou pelo link (navegação "push") reinicia a experiência: validações, histórico e
 * impedimentos voltam ao inicial. A tela só troca a URL com "replace", então não reinicia sozinha.
 */
export function ControleDeEntradaV2Rota() {
    const location = useLocation();
    const tipo = useNavigationType();
    const [rodada, setRodada] = useState(0);
    const chave = useRef(location.key);
    useLayoutEffect(() => {
        if (location.key === chave.current) return;
        chave.current = location.key;
        if (tipo !== "PUSH") return;
        reiniciarIngressos();
        reiniciarImpedimentos();
        setRodada((r) => r + 1);
    }, [location.key, tipo]);
    return <ControleDeEntradaV2 key={rodada} />;
}

/**
 * Controle de entrada V2 (17/12/2026): duas etapas. Primeiro a pessoa escolhe os eventos que vai operar (obrigatório,
 * nada vem marcado); depois, uma busca centralizada, que sobe para o topo quando há termo. Os eventos em operação
 * ficam numa faixa compacta com "Alterar eventos" (meia tela, com confirmação).
 */
export function ControleDeEntradaV2() {
    const [params, setParams] = useSearchParams();
    const reduzir = useReducedMotion();

    /* ------------------------------ Etapa 1: seleção ------------------------------ */
    const [emOperacao, setEmOperacao] = useState<string[]>(() => lerLista(params.get("ev")).filter((id) => eventoNova(id)));
    const [sessoes, setSessoes] = useState<string[]>(() => lerLista(params.get("ss")));
    const [marcados, setMarcados] = useState<string[]>([]);
    const [periodo, setPeriodo] = useState<PeriodoNova>("hoje");
    const [buscaEvento, setBuscaEvento] = useState("");
    const etapa = emOperacao.length ? "busca" : "selecao";

    /**
     * "Alterar eventos" volta para a etapa 1 com os eventos em operação já marcados (17/12/2026, pedido da designer):
     * a pessoa marca outros ou desmarca e confirma em "Iniciar operação". "Cancelar" volta como estava.
     */
    const [anterior, setAnterior] = useState<{ ev: string[]; ss: string[] } | null>(null);
    /**
     * Vários eventos (17/12/2026, pedido da designer): os cards da versão em uso, com as sessões. Escolher um card (ou um
     * horário) busca só nele; tocar de novo volta para todos. Focar a busca ou escolher recolhe os cards numa faixa.
     */
    const [foco, setFoco] = useState<string | null>(() => params.get("fe"));
    /** No celular os cards já entram recolhidos: a busca fica em primeiro plano e "Mostrar eventos" abre as sessões (18/12/2026, pedido da designer). */
    const celular = () => typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;
    const [recolhido, setRecolhido] = useState(() => Boolean(params.get("q") || params.get("fe")) || celular());
    const alterarEventos = () => {
        setAnterior({ ev: emOperacao, ss: sessoes });
        setFoco(null);
        setRecolhido(false);
        setMarcados(emOperacao);
        setBuscaEvento("");
        setEmOperacao([]);
    };
    const cancelarAlteracao = () => {
        if (!anterior) return;
        setEmOperacao(anterior.ev);
        setSessoes(anterior.ss);
        setMarcados([]);
        setAnterior(null);
        setRecolhido(celular());
    };
    const iniciar = () => {
        // Sessões escolhidas continuam valendo nos eventos que ficaram.
        setSessoes(anterior ? anterior.ss.filter((k) => marcados.includes(k.split(":")[0])) : []);
        setEmOperacao(marcados);
        setMarcados([]);
        setAnterior(null);
        setFoco(null);
        setRecolhido(celular());
    };

    /* ------------------------------ Etapa 2: busca ------------------------------ */
    const [termo, setTermo] = useState(() => params.get("q") ?? "");
    const [buscado, setBuscado] = useState(() => (normalizar(params.get("q") ?? "").length >= MIN_BUSCA ? (params.get("q") ?? "").trim() : ""));
    const [status, setStatus] = useState<FiltroStatus>(() => (STATUS.some((x) => x.id === params.get("st")) ? (params.get("st") as FiltroStatus) : "todos"));
    const [retidos, setRetidos] = useState<Set<string>>(new Set());
    const [consulta, setConsulta] = useState<Consulta>("ociosa");
    const [rodada, setRodada] = useState(0);
    const [page, setPage] = useState(0);
    const [pageSize, setPageSize] = useState(25);

    const [estados, setEstados] = useState<Record<string, EstadoLinha>>({});
    const [destaques, setDestaques] = useState<Set<string>>(new Set());
    const [pedido, setPedido] = useState<{ ingresso: IngressoEntrada; acao: AcaoEntrada; eventoId: string } | null>(null);
    const [detalhe, setDetalhe] = useState<string | null>(null);
    const [simulacao, setSimulacao] = useState<Simulacao>({ falharCarregamento: false, falharValidacao: false, falharDesfazer: false, desenho: "hover" });
    const simRef = useRef(simulacao);
    simRef.current = simulacao;
    const statusRef = useRef(status);
    statusRef.current = status;

    useEffect(() => {
        const t = window.setTimeout(() => setBuscado(normalizar(termo).length >= MIN_BUSCA ? termo.trim() : ""), ESPERA_DIGITACAO);
        return () => window.clearTimeout(t);
    }, [termo]);

    // Eventos, sessões, termo e filtro na URL (ev, ss, q, st): o link volta para o mesmo ponto.
    const chaveEv = emOperacao.join(",");
    const chaveSs = sessoes.join(",");
    useEffect(() => {
        const p: Record<string, string> = {};
        if (chaveEv) p.ev = chaveEv;
        if (chaveSs) p.ss = chaveSs;
        if (foco) p.fe = foco;
        if (termo.trim()) p.q = termo.trim();
        if (status !== "todos") p.st = status;
        setParams(p, { replace: true });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [chaveEv, chaveSs, buscado, status, foco]);

    useEffect(() => setRetidos(new Set()), [buscado, chaveEv, chaveSs, foco, status, page, pageSize]);

    useEffect(() => {
        setPage(0);
        if (!buscado || !chaveEv) {
            setConsulta("ociosa");
            return;
        }
        setConsulta("carregando");
        const t = window.setTimeout(() => setConsulta(simRef.current.falharCarregamento ? "erro" : "ok"), ATRASO_BUSCA);
        return () => window.clearTimeout(t);
    }, [buscado, chaveEv, chaveSs, foco, rodada]);

    const versaoStore = useVersaoIngressos();
    const versaoImp = useVersaoImpedimentos();
    const resultados = useMemo(() => buscarNova(buscado, foco ? [foco] : emOperacao, sessoes), [buscado, chaveEv, chaveSs, foco, versaoStore, versaoImp]);
    const filtrados = useMemo(
        () => (status === "todos" ? resultados : resultados.filter((r) => retidos.has(r.ingresso.id) || (status === "validados") === Boolean(r.ingresso.validacao))),
        [resultados, status, retidos],
    );
    const totalPages = Math.max(1, Math.ceil(filtrados.length / pageSize));
    const safePage = Math.min(page, totalPages - 1);
    const visiveis = filtrados.slice(safePage * pageSize, safePage * pageSize + pageSize);
    const curto = termo.trim() !== "" && normalizar(termo).length < MIN_BUSCA;
    /** Com termo, a busca sobe para o topo e a tela vira resultados (como a busca do Google). */
    const comBusca = termo.trim() !== "";

    const limparBusca = () => {
        setTermo("");
        setBuscado("");
        document.querySelector<HTMLInputElement>("#campo-busca input")?.focus();
    };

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
            registrar({ tipo: validar ? "validacao-backstage" : "validacao-desfeita", por: "Você", canal: "backstage", documento: ingresso.documento, ingressoId: ingresso.id });
            setEstado(ingresso.id, null);
            toast.success(validar ? `Entrada de ${ingresso.nome} validada` : `Validação de ${ingresso.nome} desfeita`);
        }, ATRASO_ACAO);
    };

    const mudarPeloApp = (validar: boolean) => {
        const alvo = visiveis.find((r) => !estados[r.ingresso.id] && !impedimentoDe(r.ingresso.id) && (validar ? !r.ingresso.validacao : Boolean(r.ingresso.validacao)));
        if (!alvo) {
            toast(validar ? "Não há ingresso para validar nesta busca" : "Não há validação para desfazer nesta busca");
            return;
        }
        if (status !== "todos") setRetidos((s) => new Set(s).add(alvo.ingresso.id));
        atualizar(alvo.evento.id, alvo.ingresso.id, { validacao: validar ? { em: new Date().toISOString(), canal: "app", por: OPERADOR_APP_SIMULADO } : null });
        registrar({ tipo: validar ? "validacao-app" : "validacao-desfeita", por: OPERADOR_APP_SIMULADO, canal: "app", documento: alvo.ingresso.documento, ingressoId: alvo.ingresso.id });
        setDestaques((s) => new Set(s).add(alvo.ingresso.id));
        window.setTimeout(() => setDestaques((s) => { const n = new Set(s); n.delete(alvo.ingresso.id); return n; }), 3600);
        toast.info(validar ? `Entrada de ${alvo.ingresso.nome} validada no app` : `Validação de ${alvo.ingresso.nome} desfeita no app`, { description: `Por ${OPERADOR_APP_SIMULADO}, agora` });
    };

    /* ------------------------------ Cenários (Shift+D) ------------------------------ */
    const antifraude = ingressoNova("52110-7");
    const cenarios: Array<{ rotulo: string; ev: string[]; q?: string; ss?: string[] }> = [
        { rotulo: "Acesso inicial, sem eventos", ev: [] },
        { rotulo: "Um evento: Festival de Verão", ev: ["52110"] },
        { rotulo: "Duplicados: Sunset Festival e lista de convidados", ev: ["48213", "48214"] },
        { rotulo: "Sessão escolhida: Festival de Verão, 2ª sessão", ev: ["52110"], ss: ["52110:s2"] },
        { rotulo: "Evento futuro: Paulo Rezende na Cantata", ev: ["53020"], q: "Paulo Rezende" },
        { rotulo: "Em revenda: Thiago Moura", ev: ["48213"], q: "Thiago Moura" },
        { rotulo: `Antifraude: ${antifraude?.ingresso.nome ?? ""}`, ev: ["52110"], q: antifraude?.ingresso.nome },
        { rotulo: "Validação desfeita: Camila Brandão", ev: ["52110"], q: "Camila Brandão" },
        { rotulo: "Validado pelo app: Otávio Lemos", ev: ["51027"], q: "Otávio Lemos" },
        { rotulo: "Busca sem resultados", ev: ["51027"], q: "Zuleica Andrade" },
    ];
    const aplicarCenario = (c: (typeof cenarios)[number]) => {
        setAnterior(null);
        setFoco(null);
        setRecolhido(Boolean(c.q) || celular());
        setMarcados([]);
        setEmOperacao(c.ev);
        setSessoes(c.ss ?? []);
        setTermo(c.q ?? "");
        if (!c.q) setBuscado("");
        setStatus("todos");
    };

    const resultadoDetalhe = detalhe ? resultados.find((r) => r.ingresso.id === detalhe) : undefined;
    const eventosOp = emOperacao.map(eventoNova).filter((e): e is EventoV2 => Boolean(e));
    const transicao = { duration: reduzir ? 0 : 0.24, ease: EASE };

    /** Os mesmos botões no cabeçalho (notebook) e na barra fixa de baixo (celular e tablet em pé). */
    const botoesAcao = (size: "md" | "lg") =>
        etapa === "busca" ? (
            <Button size={size} color="primary" onClick={alterarEventos}>
                {TXT.contexto.acao}
            </Button>
        ) : (
            <>
                {anterior && (
                    <Button size={size} color="secondary" onClick={cancelarAlteracao}>
                        Cancelar
                    </Button>
                )}
                <Button size={size} color="primary" isDisabled={marcados.length === 0} onClick={iniciar}>
                    {TXT_SELECAO_V2.cta}
                </Button>
            </>
        );

    return (
        <BackstageLayout activeProducer="entrada" showEventContext={false} compactoAteXl>
            <TemaEntrada temaLivre>
                {/* Ação principal: no notebook, no canto superior direito do cabeçalho; abaixo de 1024 px, numa barra fixa embaixo,
                    como no Gerenciamento de cotas (18/12/2026, pedido da designer). */}
                <CabecalhoEntrada
                    titulo="Controle de entrada"
                    acoes={
                        <div className="hidden items-center gap-3 lg:flex">
                            {etapa === "selecao" && (
                                <span className={cx("text-sm tabular-nums", marcados.length ? "font-medium text-secondary" : "text-tertiary")} role="status">
                                    {TXT_SELECAO_V2.contador(marcados.length)}
                                </span>
                            )}
                            {botoesAcao("md")}
                        </div>
                    }
                />
                <div className="fixed inset-x-0 bottom-0 z-40 flex flex-col gap-2 border-t border-secondary bg-primary px-4 pt-3 pb-4 lg:hidden">
                    {etapa === "selecao" && (
                        <p className={cx("text-sm tabular-nums", marcados.length ? "font-medium text-secondary" : "text-tertiary")} aria-hidden="true">
                            {TXT_SELECAO_V2.contador(marcados.length)}
                        </p>
                    )}
                    <div className="flex gap-3 [&>*]:flex-1">{botoesAcao("lg")}</div>
                </div>

                <main className={cx("flex flex-1 flex-col px-4 pb-10 md:px-6", etapa === "selecao" ? "max-lg:pb-36" : "max-lg:pb-28")}>
                    <AnimatePresence mode="wait" initial={false}>
                        {etapa === "selecao" ? (
                            <motion.section
                                key="selecao"
                                aria-labelledby="titulo-selecao"
                                className="mx-auto flex w-full max-w-[720px] flex-col gap-6 pt-8 md:pt-14"
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -8 }}
                                transition={transicao}
                            >
                                <header className="flex flex-col items-center gap-2 text-center">
                                    <h1 id="titulo-selecao" className="text-display-xs font-semibold text-primary">
                                        {TXT_SELECAO_V2.titulo}
                                    </h1>
                                </header>
                                <SelecaoEventosV2
                                    periodo={periodo}
                                    onPeriodo={setPeriodo}
                                    busca={buscaEvento}
                                    onBusca={setBuscaEvento}
                                    marcados={marcados}
                                    onMarcar={(id) => setMarcados((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]))}
                                    fixos={marcados.map(eventoNova).filter((e): e is EventoV2 => Boolean(e))}
                                />
                            </motion.section>
                        ) : (
                            <motion.section
                                key="busca"
                                aria-labelledby="titulo-busca"
                                className="flex w-full flex-col gap-4 pt-2 md:gap-6"
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -8 }}
                                transition={transicao}
                            >
                                {/* Como na versão em uso: a faixa do evento no topo, a busca à esquerda e os resultados abaixo (17/12/2026, pedido da designer). */}
                                {eventosOp.length > 1 ? (
                                    <AreaEventosV2
                                        eventos={eventosOp}
                                        foco={foco}
                                        sessoes={sessoes}
                                        recolhido={recolhido}
                                        onExpandir={() => setRecolhido(false)}
                                        onFoco={(id) => {
                                            setSessoes([]);
                                            setFoco(id);
                                            if (id) setRecolhido(true);
                                        }}
                                        onSessao={(id, chave) => {
                                            setSessoes(chave ? [chave] : []);
                                            setFoco(id);
                                            if (chave) setRecolhido(true);
                                        }}
                                            />
                                ) : (
                                    <ContextoOperacao eventos={eventosOp} sessoes={sessoes} onSessoes={setSessoes} />
                                )}

                                {/* A busca nunca sai da tela: fica presa no topo ao rolar, abaixo do cabeçalho. */}
                                <div className="flex flex-col gap-3 md:sticky md:top-[61px] md:z-20 md:-mx-6 md:-my-3 md:bg-[var(--entrada-fundo-pagina)] md:px-6 md:py-3 xl:top-[73px]">
                                    <h2 id="titulo-busca" className="text-md font-semibold text-primary md:text-lg">
                                        {TXT.titulo}
                                    </h2>
                                    <div className="flex w-full max-w-2xl flex-col gap-2">
                                        <div id="campo-busca" className="relative" onKeyDown={(e) => e.key === "Escape" && termo && (e.preventDefault(), limparBusca())}>
                                            <Input
                                                size="lg"
                                                icon={SearchLg}
                                                aria-labelledby="titulo-busca"
                                                placeholder={TXT.placeholder}
                                                value={termo}
                                                onChange={setTermo}
                                                autoFocus={eventosOp.length === 1}
                                                onFocus={() => eventosOp.length > 1 && setRecolhido(true)}
                                                wrapperClassName={cx("dark:bg-secondary", termo && "pr-10")}
                                            />
                                            {termo && (
                                                <button
                                                    type="button"
                                                    aria-label="Limpar busca"
                                                    title="Limpar busca"
                                                    onClick={limparBusca}
                                                    className="absolute top-1/2 right-1 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-fg-quaternary outline-focus-ring transition duration-100 ease-linear hover:bg-primary_hover hover:text-fg-quaternary_hover focus-visible:outline-2"
                                                >
                                                    <XClose className="size-5" aria-hidden="true" />
                                                </button>
                                            )}
                                        </div>
                                        {curto && (
                                            <p className="text-sm text-tertiary" aria-live="polite">
                                                {TXT.dicaMinimo}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {comBusca && (
                                    <Resultados
                                        consulta={consulta}
                                        buscado={buscado}
                                        total={resultados.length}
                                        filtrados={filtrados.length}
                                        status={status}
                                        onStatus={setStatus}
                                        onTentar={() => setRodada((n) => n + 1)}
                                    >
                                        {visiveis.map((r) => {
                                            const imp = impedimentoDe(r.ingresso.id);
                                            return (
                                                <LinhaIngresso
                                                    key={r.ingresso.id}
                                                    ingresso={r.ingresso}
                                                    estado={estados[r.ingresso.id] ?? null}
                                                    atualizadoPorOutroCanal={destaques.has(r.ingresso.id)}
                                                    desenho={simulacao.desenho}
                                                    evento={{ nome: r.evento.nome, id: r.evento.id, sessao: rotuloSessaoV2(r.sessao), capa: r.evento.capa }}
                                                    impedimento={imp && !r.ingresso.validacao ? TXT.impedimento[imp.tipo] : undefined}
                                                    onDetalhes={() => setDetalhe(r.ingresso.id)}
                                                    onAlternar={(v) =>
                                                        estados[r.ingresso.id]?.startsWith("erro")
                                                            ? alternar(r.ingresso, r.evento.id, v)
                                                            : setPedido({ ingresso: r.ingresso, eventoId: r.evento.id, acao: v ? "validar" : "desfazer" })
                                                    }
                                                />
                                            );
                                        })}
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
                                    </Resultados>
                                )}
                            </motion.section>
                        )}
                    </AnimatePresence>
                </main>

                <DetalhesIngressoV2
                    aberto={
                        resultadoDetalhe
                            ? {
                                  ingresso: resultadoDetalhe.ingresso,
                                  evento: resultadoDetalhe.evento,
                                  sessao: rotuloSessaoV2(resultadoDetalhe.sessao),
                                  impedimento: impedimentoDe(resultadoDetalhe.ingresso.id)?.tipo,
                              }
                            : null
                    }
                    onFechar={() => setDetalhe(null)}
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
                            <span className="text-xs font-medium text-tertiary">Cenários da V2</span>
                            {cenarios.map((c) => (
                                <Button key={c.rotulo} size="sm" color="secondary" onClick={() => aplicarCenario(c)}>
                                    {c.rotulo}
                                </Button>
                            ))}
                            <Button
                                size="sm"
                                color="secondary"
                                onClick={() => {
                                    retirarDaRevenda("48213-c922");
                                    toast.info("Thiago Moura tirou o ingresso da revenda", { description: "Agora a entrada pode ser validada" });
                                }}
                            >
                                Titular tira Thiago Moura da revenda
                            </Button>
                        </div>
                    }
                />
            </TemaEntrada>
        </BackstageLayout>
    );
}

/**
 * Faixa dos eventos em operação, no formato da versão em uso: um evento mostra capa, nome (com a sessão escolhida),
 * "ID · data" e os horários à direita; vários mostram as capas, "N eventos selecionados" e os nomes,
 * com os horários de cada evento de várias sessões numa linha abaixo. Nenhum horário marcado = todas as sessões.
 */
function ContextoOperacao({
    eventos,
    sessoes,
    onSessoes,
}: {
    eventos: EventoV2[];
    sessoes: string[];
    onSessoes: (s: string[]) => void;
}) {
    if (!eventos.length) return null;
    const um = eventos.length === 1 ? eventos[0] : null;
    const comSessoes = eventos.filter((e) => e.sessoes.length > 1);
    /** Como na versão em uso: uma sessão por evento; tocar de novo na escolhida volta para todas. */
    const linha = (e: EventoV2, className: string) => (
        <LinhaSessoes
            livre
            evento={e}
            sessoes={[...e.sessoes].sort((a, b) => a.inicio.localeCompare(b.inicio))}
            sessao={sessoes.find((k) => k.startsWith(`${e.id}:`)) ?? null}
            onEscolherSessao={(k) => onSessoes([...sessoes.filter((x) => !x.startsWith(`${e.id}:`)), ...(k ? [k] : [])])}
            className={className}
        />
    );
    const nomes = eventos.map((e) => e.nome);
    const listaNomes = nomes.length > 3 ? `${nomes.slice(0, 3).join(", ")} e mais ${nomes.length - 3}` : nomes.length > 1 ? `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}` : nomes[0];
    const escolhidasUm = um ? um.sessoes.filter((s) => sessoes.includes(`${um.id}:${s.id}`)).map(rotuloChipSessao) : [];
    return (
        <section aria-label="Eventos em operação" className="flex flex-col gap-3 rounded-xl bg-primary p-3 ring-1 ring-border-secondary ring-inset">
            <div className="flex min-h-12 flex-wrap items-center gap-x-4 gap-y-3">
                <div className="flex min-w-[18rem] flex-1 basis-0 items-center gap-3">
                    <span aria-hidden="true" className="flex shrink-0 -space-x-2">
                        {eventos.slice(0, 5).map((e, i) => (
                            <img key={e.id} src={e.capa} alt="" style={{ zIndex: 5 - i }} className="relative aspect-[3/4] w-9 rounded-md object-cover ring-2 ring-bg-primary" />
                        ))}
                    </span>
                    <div className="flex min-w-0 flex-col gap-0.5">
                        {um ? (
                            <>
                                <p className="flex min-w-0 text-sm font-semibold text-primary">
                                    <span className="truncate">{um.nome}</span>
                                    {escolhidasUm.length > 0 && <span className="shrink-0 whitespace-pre"> · {escolhidasUm.join(", ")}</span>}
                                </p>
                                <span className="truncate text-sm text-tertiary tabular-nums">
                                    ID {um.id} · {dataEvento(um)}
                                </span>
                            </>
                        ) : (
                            <>
                                <p className="truncate text-sm font-semibold text-primary">{TXT_SELECAO_V2.contador(eventos.length)}</p>
                                <span className="truncate text-sm text-tertiary" title={listaNomes}>
                                    {listaNomes}
                                </span>
                            </>
                        )}
                    </div>
                </div>
                {/* Horários numa linha só; o que não cabe vai para o "+N", que abre a lista. */}
                {um && comSessoes.length > 0 && linha(um, "w-full justify-start md:w-auto md:flex-1 md:basis-0 md:justify-end")}
            </div>
            {!um &&
                comSessoes.map((e) => (
                    <div key={e.id} className="flex min-w-0 items-center gap-3 border-t border-secondary pt-3">
                        <span className="w-[200px] shrink-0 truncate text-sm text-tertiary" title={e.nome}>
                            {e.nome}
                        </span>
                        {linha(e, "flex-1")}
                    </div>
                ))}
        </section>
    );
}

const rotuloSecundario =
    "inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-3.5 py-2.5 text-sm font-semibold text-secondary shadow-xs-skeuomorphic ring-1 ring-primary ring-inset transition duration-100 ease-linear md:min-h-0";

/**
 * Vários eventos em operação: os cards da versão em uso (capa, nome, ID, data e horários). Recolhidos, viram uma faixa
 * que reabre os cards ao tocar; com um evento escolhido, a faixa mostra só ele (e o horário).
 */
function AreaEventosV2({
    eventos,
    foco,
    sessoes,
    recolhido,
    onExpandir,
    onFoco,
    onSessao,
}: {
    eventos: EventoV2[];
    foco: string | null;
    sessoes: string[];
    recolhido: boolean;
    onExpandir: () => void;
    onFoco: (id: string | null) => void;
    onSessao: (eventoId: string, chave: string | null) => void;
}) {
    const reduzir = useReducedMotion();
    const transicao = { duration: reduzir ? 0 : 0.22, ease: EASE };
    const escolhido = foco ? eventos.find((e) => e.id === foco) : undefined;
    const sessaoEscolhida = escolhido?.sessoes.find((s) => sessoes.includes(`${escolhido.id}:${s.id}`));
    const nomes = eventos.map((e) => e.nome);
    const listaNomes = nomes.length > 3 ? `${nomes.slice(0, 3).join(", ")} e mais ${nomes.length - 3}` : `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}`;
    return (
        <AnimatePresence mode="wait" initial={false}>
            {recolhido ? (
                <motion.section
                    key="faixa"
                    aria-label="Eventos em operação"
                    className="group/faixa flex min-h-[72px] flex-wrap items-center gap-x-4 gap-y-3 rounded-xl bg-primary p-3 ring-1 ring-border-secondary ring-inset"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={transicao}
                >
                    <button
                        type="button"
                        aria-expanded={false}
                        onClick={onExpandir}
                        aria-label={`Mostrar eventos. ${escolhido ? `Busca só em ${escolhido.nome}` : `${TXT_SELECAO_V2.contador(eventos.length)}: ${listaNomes}`}`}
                        className="flex min-w-0 flex-1 basis-0 cursor-pointer items-center gap-3 rounded-lg text-left outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2 md:min-w-[18rem]"
                    >
                        <span aria-hidden="true" className="mr-1 flex shrink-0 -space-x-2">
                            {(escolhido ? [escolhido] : eventos.slice(0, 5)).map((e, i) => (
                                <img key={e.id} src={e.capa} alt="" style={{ zIndex: 5 - i }} className="relative aspect-[3/4] w-9 rounded-md object-cover ring-2 ring-bg-primary" />
                            ))}
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                            <span className="flex min-w-0 text-sm font-semibold text-primary">
                                <span className="truncate">{escolhido ? escolhido.nome : TXT_SELECAO_V2.contador(eventos.length)}</span>
                                {sessaoEscolhida && <span className="shrink-0 whitespace-pre"> · {rotuloChipSessao(sessaoEscolhida)}</span>}
                            </span>
                            <span className="truncate text-sm text-tertiary tabular-nums">{escolhido ? `ID ${escolhido.id} · ${dataEvento(escolhido)}` : listaNomes}</span>
                        </span>
                    </button>
                    {/* Evento escolhido com várias sessões: os horários continuam na faixa, como com um evento só (tela 2.3 do Figma).
                        No desktop ficam entre o nome e o "Mostrar eventos"; no celular, numa linha embaixo. */}
                    {escolhido && escolhido.sessoes.length > 1 && (
                        <LinhaSessoes
                            livre
                            evento={escolhido}
                            sessoes={[...escolhido.sessoes].sort((a, b) => a.inicio.localeCompare(b.inicio))}
                            sessao={sessoes.find((k) => k.startsWith(`${escolhido.id}:`)) ?? null}
                            onEscolherSessao={(k) => onSessao(escolhido.id, k)}
                            className="order-last w-full justify-start md:order-none md:w-auto md:flex-1 md:basis-0 md:justify-end"
                        />
                    )}
                    {/* No celular, só a seta: o texto do botão cortava o nome dos eventos. O nome já abre os eventos pelo teclado. */}
                    <button type="button" tabIndex={-1} aria-hidden="true" onClick={onExpandir} className={cx(rotuloSecundario, "hidden shrink-0 cursor-pointer hover:bg-secondary_hover md:inline-flex")}>
                        Mostrar eventos
                    </button>
                    <button type="button" tabIndex={-1} aria-hidden="true" onClick={onExpandir} className={cx(rotuloSecundario, "size-11 shrink-0 cursor-pointer px-0 hover:bg-secondary_hover md:hidden")}>
                        <ChevronDown className="size-5 text-fg-quaternary" />
                    </button>
                </motion.section>
            ) : (
                <motion.section
                    key="cards"
                    aria-label="Eventos em operação"
                    className="flex flex-col gap-3"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={transicao}
                >
                    <p className="text-sm font-semibold text-primary">{TXT_SELECAO_V2.contador(eventos.length)}</p>
                    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {eventos.map((e) => (
                            <li key={e.id}>
                                <CardEvento
                                    livre
                                    evento={e}
                                    selecionado={foco === e.id}
                                    sessao={sessoes.find((k) => k.startsWith(`${e.id}:`)) ?? null}
                                    onClick={() => onFoco(foco === e.id ? null : e.id)}
                                    onEscolherSessao={(chave) => onSessao(e.id, chave)}
                                />
                            </li>
                        ))}
                    </ul>
                </motion.section>
            )}
        </AnimatePresence>
    );
}

function Resultados({
    consulta,
    buscado,
    total,
    filtrados,
    status,
    onStatus,
    onTentar,
    children,
}: {
    consulta: Consulta;
    buscado: string;
    total: number;
    filtrados: number;
    status: FiltroStatus;
    onStatus: (s: FiltroStatus) => void;
    onTentar: () => void;
    children: ReactNode;
}) {
    if (!buscado || consulta === "ociosa") return null;
    if (consulta === "carregando")
        return (
            <div className="flex flex-col gap-3" role="status" aria-label="Buscando ingressos…">
                <span className="h-5 w-48 animate-pulse rounded bg-tertiary" />
                {Array.from({ length: 3 }, (_, i) => (
                    <LinhaCarregando key={i} />
                ))}
            </div>
        );
    if (consulta === "erro")
        return <Vazio icone={AlertCircle} cor="error" titulo={TXT.erro.titulo} descricao={TXT.erro.descricao} acao={{ label: TXT.erro.acao, icone: RefreshCw01, onClick: onTentar }} />;
    if (total === 0) return <Vazio icone={SearchLg} titulo={TXT.semResultados.titulo} descricao={TXT.semResultados.descricao} />;
    return (
        <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between md:gap-6">
                <p className="text-md font-semibold text-primary" aria-live="polite">
                    {TXT.resultados(total)}
                </p>
                <ButtonGroup
                    aria-label="Filtrar por status"
                    selectedKeys={[status]}
                    disallowEmptySelection
                    onSelectionChange={(keys) => {
                        const v = [...keys][0] as FiltroStatus | undefined;
                        if (v) onStatus(v);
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
            {filtrados === 0 && (
                <Vazio
                    icone={status === "validados" ? Ticket02 : CheckCircle}
                    titulo={status === "validados" ? TXT_VAZIO.validados.titulo : TXT_VAZIO.naoValidados.titulo}
                    descricao={status === "validados" ? TXT_VAZIO.validados.descricao : TXT_VAZIO.naoValidados.descricao}
                    acao={{ label: TXT_VAZIO.acao, onClick: () => onStatus("todos") }}
                />
            )}
            {children}
        </div>
    );
}
