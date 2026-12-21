/**
 * REFERÊNCIA (18/12/2026): versão anterior do Controle de entrada (CEV3), sem rota. O link e o menu usam a V2
 * (pages/controle-de-entrada-v2.tsx). Fica no projeto só para comparação; não editar como versão em uso.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigationType, useSearchParams } from "react-router";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { toast } from "sonner";
import { AlertCircle, CheckCircle, RefreshCw01, SearchLg, Ticket02, XClose } from "@untitledui/icons";
import { PaginationCardAdvanced } from "@/components/application/pagination/pagination";
import { ButtonGroup, ButtonGroupItem } from "@/components/base/button-group/button-group";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { Tooltip, TooltipTrigger } from "@/components/base/tooltip/tooltip";
import { cx } from "@/utils/cx";
import { BackstageLayout } from "../../components/Backstage";
import { LinhaCarregando, LinhaIngresso, type EstadoLinha } from "../components/linha-ingresso";
import { ModalEntrada, type AcaoEntrada } from "../components/modal-entrada";
import { DetalhesIngresso } from "../components/detalhes-ingresso";
import { registrar, tipoDaBusca } from "../data/historico-entrada";
import { PainelSimulacao, type Simulacao } from "../components/painel-simulacao";
import { CabecalhoEntrada, TemaEntrada } from "../components/ui-entrada";
import {
    MIN_BUSCA,
    atualizarIngressos,
    reiniciarIngressos,
    buscarNaOrganizacao,
    chaveSessao,
    dataEvento,
    diaMes,
    aberturaComDia,
    aberturaNaFrase,
    aberturaSessao,
    entradaAberta,
    eventosAtivos,
    eventosDoPeriodo,
    garantirEventosNoBackstage,
    horaSessao,
    rotuloChipSessao,
    rotuloSessaoV2,
    sessaoDeHoje,
    sessoesDoCard,
    situacaoSessao,
    useVersaoIngressos,
    type EventoV2,
    type Periodo,
    type SessaoV2,
} from "../data/entrada-v2";
import { OPERADOR_APP_SIMULADO, normalizar, plural, type IngressoEntrada } from "../data/ingressos-entrada";
import {
    CENARIOS,
    BarraSelecao,
    CabecalhoEventos,
    CardEvento,
    ChipSessao,
    LinhaSessoes,
    EventoEscolhidoCelular,
    ListaEventosCelular,
    ModalSessaoFechada,
    PERIODOS,
    PreviaEventos,
    STATUS,
    TXT_SELECAO,
    TXT_VAZIO,
    type SelecaoEventos,
    VAZIO_PERIODO,
    VazioBuscaEvento,
    VazioPeriodo,
    chip,
    useCelular,
    type Consulta,
    type FiltroStatus,
    Vazio,
} from "../components/eventos-entrada";

const ESPERA_DIGITACAO = 350;
const ATRASO_BUSCA = 700;
const ATRASO_ACAO = 1100;

/**
 * Rota do Controle de entrada. Entrar pelo menu (navegação "push") reinicia a experiência: zera as validações
 * feitas e remonta a tela do zero. A própria tela só mexe na URL com "replace", então não reinicia sozinha.
 */
export function ControleDeEntradaRota() {
    const location = useLocation();
    const tipo = useNavigationType();
    const [rodada, setRodada] = useState(0);
    const chave = useRef(location.key);

    useLayoutEffect(() => {
        if (location.key === chave.current) return;
        chave.current = location.key;
        if (tipo !== "PUSH") return;
        reiniciarIngressos();
        setRodada((r) => r + 1);
    }, [location.key, tipo]);

    return <ControleDeEntrada key={rodada} />;
}

/**
 * Controle de entrada (antiga V3, feedback do critique, 14/12/2026): a tela da V2 com recolhimento progressivo dos
 * eventos no desktop e no tablet. Ao entrar, os cards ficam abertos. Focar a busca de pessoa ou escolher um
 * evento/sessão recolhe os cards numa faixa compacta com o recorte atual; a faixa reabre os cards sem perder
 * a busca nem os resultados. O celular segue a V2 (a lista já some ao buscar).
 */
export function ControleDeEntrada() {
    const [params, setParams] = useSearchParams();

    garantirEventosNoBackstage();

    const [termo, setTermo] = useState(() => params.get("q") ?? "");
    /** Termo que de fato foi buscado (depois da pausa na digitação). */
    const [buscado, setBuscado] = useState(() => (normalizar(params.get("q") ?? "").length >= MIN_BUSCA ? (params.get("q") ?? "") : ""));
    const [eventoId, setEventoId] = useState<string | null>(() => params.get("e"));
    const [sessao, setSessao] = useState<string | null>(() => params.get("s"));
    /** Vários eventos escolhidos no modo de seleção (16/12/2026); a busca vale só neles. Na URL: es=52110,48213. */
    const [eventoIds, setEventoIds] = useState<string[]>(() => params.get("es")?.split(",").filter(Boolean) ?? []);
    /** Modo de seleção ligado: os cards ganham caixa de seleção. */
    const [selecionando, setSelecionando] = useState(false);
    const chaveIds = eventoIds.join(",");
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
        // Os escolhidos (um ou vários) sempre aparecem, mesmo fora do período ou da busca de eventos.
        const fora = [...(sel ? [sel] : []), ...ativos.filter((e) => eventoIds.includes(e.id))].filter((e) => !lista.some((x) => x.id === e.id));
        return [...fora, ...lista];
    })();
    /** Cards recolhidos na faixa compacta. Abre aberto; com busca ou recorte vindos da URL, abre recolhido. */
    const [recolhido, setRecolhido] = useState(() => Boolean(params.get("q") || params.get("e") || params.get("s") || params.get("es")));
    /** Anúncio para leitor de tela, só na primeira vez que os cards recolhem sozinhos. */
    const [anuncio, setAnuncio] = useState("");
    const anunciado = useRef(false);
    const campoPessoa = useRef<HTMLInputElement>(null);
    const recolher = (porFoco = false) => {
        setRecolhido(true);
        if (porFoco && !anunciado.current) {
            anunciado.current = true;
            setAnuncio("Eventos recolhidos. Para trocar, use Mostrar eventos.");
        }
    };
    /** Depois de escolher evento ou sessão, o foco vai para a busca (só com mouse: no tablet, abriria o teclado). */
    const focarBusca = () => {
        if (window.matchMedia("(pointer: fine)").matches) window.setTimeout(() => campoPessoa.current?.focus({ preventScroll: true }), 0);
    };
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
        if (chaveIds) p.es = chaveIds;
        if (status !== "todos") p.st = status;
        if (periodo !== "agora") p.p = periodo;
        setParams(p, { replace: true });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [buscado, eventoId, sessao, chaveIds, status, periodo]);

    // Recorte, filtro ou página mudou: o que estava retido volta a seguir o filtro.
    useEffect(() => setRetidos(new Set()), [buscado, eventoId, sessao, chaveIds, status, page, pageSize]);

    const ativa = Boolean(buscado || eventoId || sessao || chaveIds);
    useEffect(() => {
        setPage(0);
        if (!ativa) {
            setConsulta("ociosa");
            return;
        }
        setConsulta("carregando");
        const t = window.setTimeout(() => setConsulta(simRef.current.falharCarregamento ? "erro" : "ok"), ATRASO_BUSCA);
        return () => window.clearTimeout(t);
    }, [ativa, buscado, eventoId, sessao, chaveIds, rodada]);

    const versaoStore = useVersaoIngressos();
    const celular = useCelular();
    // Celular: entrar ou sair de um evento é como trocar de tela, então volta para o topo.
    useEffect(() => {
        if (celular) window.scrollTo({ top: 0 });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [eventoId]);
    const resultados = useMemo(() => buscarNaOrganizacao(buscado, { eventoId, sessao, eventoIds }), [buscado, eventoId, sessao, chaveIds, versaoStore]);
    const qtdEventos = new Set(resultados.map((r) => r.evento.id)).size;
    const curto = termo.trim() !== "" && normalizar(termo).length < MIN_BUSCA;

    const filtrados = useMemo(
        () => (status === "todos" ? resultados : resultados.filter((r) => retidos.has(r.ingresso.id) || (status === "validados") === Boolean(r.ingresso.validacao))),
        [resultados, status, retidos],
    );
    const totalPages = Math.max(1, Math.ceil(filtrados.length / pageSize));
    const safePage = Math.min(page, totalPages - 1);
    const visiveis = filtrados.slice(safePage * pageSize, safePage * pageSize + pageSize);

    /* ------------------------- Detalhes do ingresso (meia tela) ------------------------- */

    /** Ingresso aberto na meia tela. Lido de novo dos resultados a cada render, para refletir validações feitas. */
    const [detalhe, setDetalhe] = useState<{ id: string; foco?: "transferencia" } | null>(null);
    const resultadoDetalhe = detalhe ? resultados.find((r) => r.ingresso.id === detalhe.id) : undefined;

    // Toda busca feita aqui entra no histórico de quem ela encontrou (um registro por pessoa, ligado pelo CPF).
    // Busca pelo código aponta o ingresso. Termos curtos ou só filtros não contam como busca.
    const ultimaBusca = useRef("");
    useEffect(() => {
        if (!buscado || consulta !== "ok" || ultimaBusca.current === buscado) return;
        ultimaBusca.current = buscado;
        const porPessoa = new Map<string, typeof resultados>();
        for (const r of resultados) porPessoa.set(r.ingresso.documento, [...(porPessoa.get(r.ingresso.documento) ?? []), r]);
        porPessoa.forEach((lista, documento) => {
            const tipo = tipoDaBusca(buscado, lista[0].ingresso);
            registrar({
                tipo,
                por: "Você",
                canal: "backstage",
                documento,
                termo: buscado,
                encontrados: lista.length,
                ingressoId: tipo === "busca-codigo" ? lista[0].ingresso.id : undefined,
            });
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [buscado, consulta]);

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
        setEventoIds([]);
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
        setEventoIds([]);
        setSelecionando(false);
    };

    /* ----------------------- Seleção de vários eventos (16/12/2026) ----------------------- */

    const eventosMarcados = ativos.filter((e) => eventoIds.includes(e.id));
    /**
     * Liga o modo levando o evento escolhido (se houver) como o primeiro marcado. Com o modo ligado, o mesmo botão
     * cancela: tira a seleção e a busca volta a valer em todos os eventos (16/12/2026, pedido da designer). Para manter
     * os marcados, basta ir para a busca: os cards recolhem com a seleção.
     */
    const alternarSelecao = () => {
        if (selecionando) {
            setEventoIds([]);
            setSelecionando(false);
            return;
        }
        setEventoIds(eventoId ? [eventoId] : eventoIds);
        setEventoId(null);
        setSessao(null);
        setSelecionando(true);
        setRecolhido(false);
    };
    const marcarEvento = (id: string) => setEventoIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
    /**
     * Sem botão "Concluir" (16/12/2026, pedido da designer): marcou e foi para a busca, os cards recolhem na faixa e a
     * seleção fica. Ao recolher, o modo desliga; com um só marcado, ele vira o evento escolhido (com os horários).
     */
    const terminarSelecao = () => {
        setSelecionando(false);
        if (eventoIds.length === 1) {
            setEventoId(eventoIds[0]);
            setEventoIds([]);
        }
    };
    useEffect(() => {
        if (recolhido && selecionando) terminarSelecao();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [recolhido]);
    const selecaoProps = { ativo: selecionando, ids: eventoIds, onAlternarModo: alternarSelecao, onMarcar: marcarEvento, onLimpar: () => setEventoIds([]) };
    const limparBusca = () => {
        setTermo("");
        setBuscado("");
    };

    /** "em Festival de Verão" / "na sessão das 16h". */
    const recorte = sessaoSel ? `na sessão das ${horaSessao(sessaoSel.sessao)}` : eventoSel ? `em ${eventoSel.nome}` : eventoIds.length ? TXT_SELECAO.titulo(eventoIds.length) : "";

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
        }, ATRASO_ACAO);
    };

    const mudarPeloApp = (validar: boolean) => {
        const alvo = visiveis.find((r) => !estados[r.ingresso.id] && !r.ingresso.transferencia && (validar ? !r.ingresso.validacao : Boolean(r.ingresso.validacao)));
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

    const aplicarCenario = (c: (typeof CENARIOS)[number]) => {
        setRecolhido(true);
        setTermo(c.termo ?? "");
        if (!c.termo) setBuscado("");
        setEventoId(c.evento ?? null);
        setSessao(c.sessao ?? null);
        setEventoIds(c.eventos ?? []);
        setSelecionando(false);
    };

    const validados = resultados.filter((r) => r.ingresso.validacao).length;

    /** Título da lista: "41 ingressos em Festival de Verão, sessão das 17h" / "4 resultados para "ana" em …". Com um
     *  card escolhido, o ID fica no card; sem card e com resultados num evento só, o ID entra no título (nomes iguais). */
    const onde = eventoIds.length
        ? TXT_SELECAO.titulo(eventoIds.length)
        : eventoSel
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
                        <AreaEventos
                            recolhido={recolhido}
                            onExpandir={() => {
                                // "Mudar seleção": com vários eventos marcados, os cards reabrem no modo de seleção.
                                if (eventoIds.length) setSelecionando(true);
                                setRecolhido(false);
                            }}
                            periodo={periodo}
                            onPeriodo={setPeriodo}
                            buscaEvento={buscaEvento}
                            onBuscaEvento={setBuscaEvento}
                            eventos={doPeriodo}
                            evento={eventoSel}
                            marcados={eventosMarcados}
                            selecao={selecaoProps}
                            sessao={sessao}
                            sessaoSel={sessaoSel?.sessao}
                            onEscolher={(id) => {
                                if (id === eventoId) {
                                    // Tocar de novo no escolhido tira o filtro; os cards continuam abertos.
                                    escolherEvento(null);
                                    return;
                                }
                                escolherEvento(id);
                                recolher();
                                focarBusca();
                            }}
                            onEscolherSessao={(eid, chave) => {
                                escolherSessao(eid, chave);
                                if (chave) {
                                    recolher();
                                    focarBusca();
                                }
                            }}
                        />
                    )}
                    <span className="sr-only" aria-live="polite">
                        {anuncio}
                    </span>

                    {/* Celular, dentro de um evento: voltar, o evento e os horários; a busca vem logo abaixo, só nele. */}
                    {celular && eventoSel && (
                        <EventoEscolhidoCelular evento={eventoSel} sessao={sessao} onVoltar={limparFiltros} onEscolherSessao={(chave) => escolherSessao(eventoSel.id, chave)} />
                    )}
                    {/* Celular, com vários eventos marcados: a mesma faixa do desktop; tocar reabre a lista no modo de seleção. */}
                    {celular && !eventoSel && eventoIds.length > 0 && !selecionando && (
                        <FaixaEventos periodo={periodo} eventos={doPeriodo} marcados={eventosMarcados} sessao={sessao} onExpandir={() => setSelecionando(true)} onEscolherSessao={() => {}} />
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
                            {/* Com termo, um X à direita limpa a busca e devolve o foco ao campo (mesmo padrão da busca de eventos).
                                Esc no campo faz o mesmo. */}
                            <div className="relative" onKeyDown={(e) => e.key === "Escape" && termo && (e.preventDefault(), limparBusca())}>
                                <Input
                                    size="lg"
                                    aria-labelledby="busca-pessoa"
                                    icon={SearchLg}
                                    placeholder="Nome, CPF ou código do ingresso"
                                    value={termo}
                                    onChange={setTermo}
                                    wrapperClassName={cx("dark:bg-secondary", termo && "pr-10")}
                                    ref={campoPessoa}
                                    onFocus={() => (celular ? selecionando && terminarSelecao() : recolher(true))}
                                />
                                {termo && (
                                    <button
                                        type="button"
                                        aria-label="Limpar busca"
                                        title="Limpar busca"
                                        onClick={() => {
                                            limparBusca();
                                            campoPessoa.current?.focus();
                                        }}
                                        className="absolute top-1/2 right-1 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-fg-quaternary outline-focus-ring transition duration-100 ease-linear hover:bg-primary_hover hover:text-fg-quaternary_hover focus-visible:outline-2"
                                    >
                                        <XClose className="size-5" aria-hidden="true" />
                                    </button>
                                )}
                            </div>
                            {curto && (
                                <p className="text-sm text-tertiary" aria-live="polite">
                                    Digite ao menos 3 caracteres.
                                </p>
                            )}
                        </div>
                    </section>

                    {/* Celular, sem evento e sem busca: os eventos em operação, como no desktop. Tocar entra no evento. */}
                    {celular && ativos.length > 0 && !eventoSel && (selecionando || (!buscado && !curto && eventoIds.length === 0)) && (
                        <section aria-labelledby="eventos-celular" className="flex flex-col gap-3 pt-2">
                            <CabecalhoEventos
                                id="eventos-celular"
                                periodo={periodo}
                                onPeriodo={setPeriodo}
                                buscaEvento={buscaEvento}
                                onBuscaEvento={setBuscaEvento}
                                total={doPeriodo.length}
                                celular
                                selecao={selecaoProps}
                            />
                            {/* Modo de seleção: a lista vira caixas de seleção. Tocar no campo de busca encerra o modo, com a seleção. */}
                            {selecionando && <BarraSelecao selecao={selecaoProps} />}
                            {doPeriodo.length === 0 ? (
                                buscaEvento.trim() ? <VazioBuscaEvento termo={buscaEvento} onLimpar={() => setBuscaEvento("")} /> : <VazioPeriodo periodo={periodo} onPeriodo={setPeriodo} />
                            ) : selecionando ? (
                                <ul className="flex flex-col gap-3">
                                    {doPeriodo.map((e) => (
                                        <li key={e.id}>
                                            <CardEvento
                                                evento={e}
                                                marcavel
                                                marcado={eventoIds.includes(e.id)}
                                                onMarcar={() => marcarEvento(e.id)}
                                                selecionado={false}
                                                sessao={null}
                                                onClick={() => {}}
                                                onEscolherSessao={() => {}}
                                            />
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <ListaEventosCelular eventos={doPeriodo} onEscolher={(id) => escolherEvento(id)} />
                            )}
                        </section>
                    )}

                    {ativos.length === 0 ? (
                        <Vazio icone={SearchLg} titulo={VAZIO_PERIODO.todos.titulo} descricao={VAZIO_PERIODO.todos.descricao} />
                    ) : consulta === "ociosa" || (celular && selecionando) ? null : consulta === "carregando" ? (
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
                                        : eventoIds.length
                                          ? TXT_SELECAO.vazio(eventoIds.length)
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
                                titulo={sessaoSel ? "Nenhum ingresso nesta sessão" : eventoIds.length ? "Nenhum ingresso nesses eventos" : "Nenhum ingresso neste evento"}
                                descricao={
                                    sessaoSel
                                        ? `A sessão das ${horaSessao(sessaoSel.sessao)} ainda não tem ingressos emitidos. Escolha outra sessão ou busque pelo nome, CPF ou código.`
                                        : eventoIds.length
                                          ? "Os eventos selecionados ainda não têm ingressos emitidos."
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
                                    onDetalhes={(foco) => setDetalhe({ id: r.ingresso.id, foco })}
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
                <DetalhesIngresso
                    aberto={
                        resultadoDetalhe
                            ? {
                                  ingresso: resultadoDetalhe.ingresso,
                                  evento: resultadoDetalhe.evento,
                                  sessao: rotuloSessaoV2(resultadoDetalhe.sessao),
                                  entradaFechada: entradaAberta(resultadoDetalhe.sessao) ? undefined : `Entrada abre ${aberturaComDia(resultadoDetalhe.sessao)}`,
                              }
                            : null
                    }
                    foco={detalhe?.foco}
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

/* ------------------------ V3: eventos com recolhimento progressivo ------------------------ */

/** "6 eventos em operação" / "4 eventos hoje" / "1 evento atual ou futuro". Copy do agente de writing. */
const contagemPeriodo = (p: Periodo, n: number) => {
    const um = n === 1;
    const qtd = `${n} ${um ? "evento" : "eventos"}`;
    if (p === "agora") return `${qtd} em operação`;
    if (p === "hoje") return `${qtd} hoje`;
    if (p === "semana") return `${qtd} nos próximos 7 dias`;
    return `${qtd} ${um ? "atual ou futuro" : "atuais e futuros"}`;
};

/** "14/12 às 16h". */
const sessaoCurta = (s: SessaoV2) => `${diaMes(s.inicio)} às ${horaSessao(s)}`;

/** Rótulo "Mostrar eventos" com a cara do botão secundário (como "Validar entrada"): a faixa inteira é o botão. */
const rotuloSecundario =
    "inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-3.5 py-2.5 text-sm font-semibold text-secondary shadow-xs-skeuomorphic ring-1 ring-primary ring-inset transition duration-100 ease-linear md:min-h-0";

const TRANSICAO = { duration: 0.22, ease: [0.22, 1, 0.36, 1] as const };

/**
 * Área de eventos da V3: os cards completos (iguais aos da V2) ou a faixa compacta com o recorte. As duas
 * trocam com uma transição de altura e opacidade, sem salto: uma recolhe enquanto a outra abre.
 */
function AreaEventos({
    recolhido,
    onExpandir,
    periodo,
    onPeriodo,
    buscaEvento,
    onBuscaEvento,
    eventos,
    evento,
    sessao,
    sessaoSel,
    onEscolher,
    onEscolherSessao,
    selecao,
    marcados,
}: {
    selecao: SelecaoEventos;
    marcados: EventoV2[];
    recolhido: boolean;
    onExpandir: () => void;
    periodo: Periodo;
    onPeriodo: (p: Periodo) => void;
    buscaEvento: string;
    onBuscaEvento: (t: string) => void;
    eventos: EventoV2[];
    evento?: EventoV2;
    sessao: string | null;
    sessaoSel?: SessaoV2;
    onEscolher: (id: string) => void;
    onEscolherSessao: (eventoId: string, chave: string | null) => void;
}) {
    const reduzir = useReducedMotion();
    const transicao = reduzir ? { duration: 0 } : TRANSICAO;
    const anim = { initial: { height: 0, opacity: 0 }, animate: { height: "auto", opacity: 1 }, exit: { height: 0, opacity: 0 }, transition: transicao };
    return (
        // Margem negativa + padding: o anel do card escolhido e o foco não são cortados pelo overflow da animação.
        <div className="-m-1">
            <AnimatePresence initial={false}>
                {recolhido ? (
                    <motion.div key="faixa" {...anim} className="overflow-hidden">
                        <div className="p-1">
                            <FaixaEventos
                                periodo={periodo}
                                eventos={eventos}
                                evento={evento}
                                marcados={marcados}
                                sessao={sessao}
                                sessaoSel={sessaoSel}
                                onExpandir={onExpandir}
                                onEscolherSessao={(chave) => evento && onEscolherSessao(evento.id, chave)}
                            />
                        </div>
                    </motion.div>
                ) : (
                    <motion.div key="cards" id="area-eventos" {...anim} className="overflow-hidden">
                        <div className="p-1">
                            <PreviaEventos
                                periodo={periodo}
                                onPeriodo={onPeriodo}
                                buscaEvento={buscaEvento}
                                onBuscaEvento={onBuscaEvento}
                                eventos={eventos}
                                selecionado={evento?.id ?? null}
                                sessao={sessao}
                                onEscolher={onEscolher}
                                onEscolherSessao={onEscolherSessao}
                                dicaSobreFundo
                                selecao={selecao}
                            />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

/**
 * Faixa compacta (uma linha) com o contexto da busca:
 * - sem recorte: "6 eventos em operação · Todas as sessões" e "Mostrar eventos";
 * - com evento: capa, nome, ID · data e os horários (se houver mais de um), "Trocar evento" e "Buscar em todos os eventos";
 * - com sessão: "Festival de Verão · 14/12 às 16h", "Trocar sessão ou evento", "Mostrar todas as sessões" e "Buscar em todos os eventos".
 */
function FaixaEventos({
    periodo,
    eventos: todosEventos,
    marcados,
    evento,
    sessao,
    sessaoSel,
    onExpandir,
    onEscolherSessao,
}: {
    periodo: Periodo;
    eventos: EventoV2[];
    /** Vários eventos escolhidos: a faixa mostra só eles, com "3 eventos selecionados" e "Mudar seleção". */
    marcados: EventoV2[];
    evento?: EventoV2;
    sessao: string | null;
    sessaoSel?: SessaoV2;
    onExpandir: () => void;
    onEscolherSessao: (chave: string | null) => void;
}) {
    const varios = !evento && marcados.length > 0;
    const eventos = varios ? marcados : todosEventos;
    const caixa = "flex min-h-[72px] flex-wrap items-center gap-x-4 gap-y-3 rounded-xl bg-primary p-3 ring-1 ring-border-secondary ring-inset";
    const total = eventos.length;

    if (!evento) {
        // A faixa inteira é o botão que reabre os cards: capas empilhadas e os nomes, só para reconhecer os eventos.
        const nomes = eventos.slice(0, 3).map((e) => e.nome);
        const resto = total - nomes.length;
        const listaNomes = resto > 0 ? `${nomes.join(", ")} e mais ${resto}` : nomes.length > 1 ? `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}` : (nomes[0] ?? "");
        // Desktop: até 6 capas (5 + "+N" com mais). Tablet: até 4 (3 + "+N").
        const noDesktop = total > 6 ? 5 : total;
        const noTablet = total > 4 ? 3 : total;
        return (
            <section aria-label="Filtro de eventos da busca">
                <button
                    type="button"
                    id="faixa-contexto"
                    aria-expanded={false}
                    aria-controls="area-eventos"
                    aria-label={varios ? `${TXT_SELECAO.faixaBotao}. ${TXT_SELECAO.contagem(total)}: ${listaNomes}` : `Mostrar eventos. ${PERIODOS.find((x) => x.id === periodo)!.titulo}: ${listaNomes}`}
                    onClick={onExpandir}
                    className={cx(caixa, "group w-full cursor-pointer flex-nowrap text-left outline-focus-ring transition duration-100 ease-linear hover:bg-primary_hover focus-visible:outline-2 focus-visible:outline-offset-2")}
                >
                    <span aria-hidden="true" className="mr-2 flex shrink-0 -space-x-2">
                        {eventos.slice(0, noDesktop).map((e, i) => (
                            <img
                                key={e.id}
                                src={e.capa}
                                alt=""
                                style={{ zIndex: noDesktop - i }}
                                className={cx(
                                    "relative aspect-[3/4] w-9 rounded-md object-cover ring-2 ring-bg-primary outline-1 -outline-offset-1 outline-black/10 transition duration-100 ease-linear group-hover:ring-bg-primary_hover",
                                    i >= noTablet && "max-xl:hidden",
                                )}
                            />
                        ))}
                        {[
                            { n: total - noTablet, cls: "xl:hidden" },
                            { n: total - noDesktop, cls: "max-xl:hidden" },
                        ].map(
                            ({ n, cls }) =>
                                n > 0 && (
                                    <span key={cls} className={cx("relative z-20 flex aspect-[3/4] w-9 items-center justify-center rounded-md bg-secondary text-xs font-semibold text-tertiary ring-2 ring-bg-primary", cls)}>
                                        +{n}
                                    </span>
                                ),
                        )}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="truncate text-sm text-tertiary">
                            <span className="font-semibold text-primary">{varios ? TXT_SELECAO.contagem(total) : contagemPeriodo(periodo, total)}</span>
                        </span>
                        <span className="truncate text-sm text-tertiary">{listaNomes}</span>
                    </span>
                    {/* Rótulo visível do alvo (a faixa inteira); secundário e sem seta, para não parecer um dropdown. */}
                    <span aria-hidden="true" className={cx(rotuloSecundario, "shrink-0 group-hover:bg-secondary_hover group-hover:text-secondary_hover")}>
                        {varios ? TXT_SELECAO.faixaBotao : "Mostrar eventos"}
                    </span>
                </button>
            </section>
        );
    }

    const doCard = sessoesDoCard(evento);
    return (
        <section aria-label="Filtro de eventos da busca" className={caixa}>
            {/* Mínimo de 18rem: sem espaço, as ações descem para a linha de baixo e o recorte nunca é cortado. */}
            <div className="flex min-w-[18rem] flex-1 basis-0 items-center gap-3">
                <img src={evento.capa} alt="" className="aspect-[3/4] w-9 shrink-0 rounded-md object-cover outline-1 -outline-offset-1 outline-black/10" />
                <div className="flex min-w-0 flex-col gap-0.5">
                    <p id="faixa-contexto" className="flex min-w-0 text-sm font-semibold text-primary">
                        <span className="truncate">{evento.nome}</span>
                        {/* Sem sessão escolhida, nada ao lado do nome: os horários estão à vista e, sem nenhum marcado, a busca é em todos. */}
                        {sessaoSel && <span className="shrink-0 whitespace-pre"> · {sessaoCurta(sessaoSel)}</span>}
                    </p>
                    <span className="truncate text-sm text-tertiary tabular-nums">
                        ID {evento.id} · {dataEvento(evento)}
                    </span>
                </div>
            </div>
            {/* Os horários ficam sempre à mão, em fila até onde cabem; o que sobra vai para o "+N". Tocar de novo no escolhido tira a sessão. */}
            {doCard.length > 1 && <LinhaSessoes evento={evento} sessoes={doCard} sessao={sessao} onEscolherSessao={onEscolherSessao} className="flex-1 basis-0 justify-end" />}
            {/* Divisória e "Trocar evento" secundário, sem seta: não parece um dropdown. */}
            <div className="flex shrink-0 items-center gap-3">
                {doCard.length > 1 && <span aria-hidden="true" className="h-6 w-px bg-border-secondary" />}
                <Button size="md" color="secondary" aria-expanded={false} aria-controls="area-eventos" aria-describedby="faixa-contexto" onClick={onExpandir} className="min-h-11 md:min-h-0">
                    Trocar evento
                </Button>
            </div>
        </section>
    );
}
