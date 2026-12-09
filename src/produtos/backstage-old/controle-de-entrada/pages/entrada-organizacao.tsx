import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";
import { AlertCircle, RefreshCw01, SearchLg, Ticket02 } from "@untitledui/icons";
import { PaginationCardAdvanced } from "@/components/application/pagination/pagination";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { Select } from "@/components/base/select/select";
import { cx } from "@/utils/cx";
import { BackstageLayout } from "../../components/Backstage";
import { ROTA_ENTRADA_V2_EVENTO, ativarEntradaV2 } from "../../components/experimento-entrada-v2";
import { setEventoAtual } from "../../eventos/data/eventos";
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
    horaSessao,
    rotuloSessaoV2,
    sessoesEmOperacao,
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
const TODOS = "todos";

/** Atalhos do painel de simulação: cada um mostra um cenário da busca. */
const CENARIOS: Array<{ rotulo: string; termo?: string; evento?: string; sessao?: string }> = [
    { termo: "Mariana Duarte", rotulo: "Mesma pessoa em 2 eventos" },
    { termo: "Lucas Prado", rotulo: "Mesma pessoa em 2 sessões" },
    { termo: "Rafael Monteiro", rotulo: "Eventos com o mesmo nome" },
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
 * eventos em operação agora, identifica o evento (nome, ID e sessão) e valida ou desfaz a validação. Os filtros
 * Evento e Sessão restringem a busca; só com filtros, a tela lista o recorte (hipótese).
 */
export function EntradaOrganizacao() {
    const navigate = useNavigate();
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
    const [simulacao, setSimulacao] = useState<Simulacao>({ falharCarregamento: false, falharValidacao: false, falharDesfazer: false, desenho: "colunas" });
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

    const opcoesEvento = [
        { id: TODOS, label: "Todos os eventos" },
        ...emOperacao.map((e) => ({ id: e.id, label: e.nome, supportingText: `ID ${e.id}` })),
    ];
    // Com um evento: só os horários dele. Com todos: cada sessão com o evento (o Select do DS não tem grupos).
    const opcoesSessao = [
        { id: TODOS, label: "Todas as sessões" },
        ...(eventoSel ? [eventoSel] : emOperacao).flatMap((e) =>
            sessoesEmOperacao(e).map((s) =>
                eventoSel ? { id: chaveSessao(e.id, s.id), label: horaSessao(s) } : { id: chaveSessao(e.id, s.id), label: `${e.nome} · ${horaSessao(s)}`, supportingText: `ID ${e.id}` },
            ),
        ),
    ];

    const escolherEvento = (id: string | null) => {
        setEventoId(id);
        // Trocar de evento limpa a sessão (ela é de outro evento).
        if (!id || !sessao?.startsWith(`${id}:`)) setSessao(null);
    };
    const escolherSessao = (chave: string | null) => {
        setSessao(chave);
        // Escolher a sessão com "Todos os eventos" já leva o evento junto.
        if (chave) setEventoId(chave.split(":")[0]);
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

    /** "Abrir no evento": o evento vira o evento em contexto e a tela do evento abre na sessão do ingresso, com o código na busca. */
    const abrirNoEvento = ({ ingresso, evento, sessao: s }: ResultadoBusca) => {
        setEventoAtual(evento.id);
        const volta = new URLSearchParams(params).toString();
        navigate(`${ROTA_ENTRADA_V2_EVENTO}?busca=${encodeURIComponent(ingresso.codigo)}&sessao=${s.id}&volta=${encodeURIComponent(volta)}`);
    };

    const aplicarCenario = (c: (typeof CENARIOS)[number]) => {
        setTermo(c.termo ?? "");
        if (!c.termo) setBuscado("");
        setEventoId(c.evento ?? null);
        setSessao(c.sessao ?? null);
    };

    const validados = resultados.filter((r) => r.ingresso.validacao).length;

    return (
        <BackstageLayout activeProducer="entrada" showEventContext={false} compactoAteXl>
            <TemaEntrada>
                <CabecalhoEntrada titulo="Controle de entrada" apoio="Busque e valide ingressos de todos os eventos em operação agora." />

                <main className="flex flex-1 flex-col gap-5 px-4 pt-2 pb-10 md:px-6">
                    {emOperacao.length > 0 && <PreviaEventos eventos={emOperacao} selecionado={eventoId} onEscolher={(id) => escolherEvento(id === eventoId ? null : id)} />}

                    {/* Busca em destaque e, ao lado (embaixo no tablet), Evento e Sessão. */}
                    <div className="flex flex-col gap-2">
                        <div className="flex flex-col gap-3 xl:flex-row xl:items-end">
                            <div className="min-w-0 flex-1">
                                <Input
                                    size="md"
                                    label="Busca"
                                    icon={SearchLg}
                                    aria-label="Buscar ingresso por nome, CPF, outro documento ou código"
                                    placeholder="Busque por nome, CPF ou código"
                                    value={termo}
                                    onChange={setTermo}
                                    autoFocus
                                />
                            </div>
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                                <div className="w-full sm:w-64">
                                    <Select
                                        size="md"
                                        label="Evento"
                                        popoverClassName="tema-entrada"
                                        selectedKey={eventoId ?? TODOS}
                                        onSelectionChange={(k) => k && escolherEvento(k === TODOS ? null : String(k))}
                                        items={opcoesEvento}
                                    >
                                        {(item) => (
                                            <Select.Item id={item.id} supportingText={item.supportingText} selectionIndicator="none">
                                                {item.label}
                                            </Select.Item>
                                        )}
                                    </Select>
                                </div>
                                <div className="w-full sm:w-64">
                                    <Select
                                        size="md"
                                        label="Sessão"
                                        popoverClassName="tema-entrada"
                                        selectedKey={sessao ?? TODOS}
                                        onSelectionChange={(k) => k && escolherSessao(k === TODOS ? null : String(k))}
                                        items={opcoesSessao}
                                    >
                                        {(item) => (
                                            <Select.Item id={item.id} supportingText={item.supportingText} selectionIndicator="none">
                                                {item.label}
                                            </Select.Item>
                                        )}
                                    </Select>
                                </div>
                                {(eventoId || sessao) && (
                                    <Button size="md" color="tertiary" onClick={limparFiltros} className="shrink-0">
                                        Limpar filtros
                                    </Button>
                                )}
                            </div>
                        </div>
                        {curto && (
                            <p className="text-sm text-tertiary" aria-live="polite">
                                Digite pelo menos 3 caracteres para buscar.
                            </p>
                        )}
                    </div>

                    {emOperacao.length === 0 ? (
                        <Vazio icone={SearchLg} titulo="Nenhum evento em operação agora" descricao="A busca fica disponível quando a entrada de um evento começar." />
                    ) : consulta === "ociosa" ? (
                        <Vazio
                            icone={SearchLg}
                            titulo="Busque um ingresso"
                            descricao="Digite o nome, o CPF ou o código para encontrar o ingresso em qualquer evento em operação. Ou escolha um evento ou sessão para listar os ingressos."
                        />
                    ) : consulta === "carregando" ? (
                        <div className="flex flex-col gap-3" role="status" aria-label="Buscando ingressos…">
                            <span className="h-5 w-56 animate-pulse rounded bg-tertiary" />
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
                                acao={{ label: "Limpar filtros", onClick: limparFiltros }}
                            />
                        )
                    ) : (
                        <div className="flex flex-col gap-3">
                            <div className="flex flex-col gap-0.5">
                                <p className="text-lg font-semibold text-primary" aria-live="polite">
                                    {buscado
                                        ? recorte
                                            ? `${plural(resultados.length, "ingresso encontrado", "ingressos encontrados")} ${recorte}`
                                            : qtdEventos > 1
                                              ? `${plural(resultados.length, "ingresso", "ingressos")} em ${qtdEventos} eventos`
                                              : plural(resultados.length, "ingresso encontrado", "ingressos encontrados")
                                        : `${plural(resultados.length, "ingresso", "ingressos")} ${recorte}`}
                                </p>
                                {/* Só filtros (hipótese): a lista do recorte, com quantos já entraram. */}
                                {!buscado && (
                                    <p className="text-sm text-tertiary tabular-nums">
                                        {validados ? `${validados.toLocaleString("pt-BR")} de ${resultados.length.toLocaleString("pt-BR")} validados` : "Nenhum validado ainda"}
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
                                    evento={{ nome: r.evento.nome, id: r.evento.id, sessao: rotuloSessaoV2(r.sessao), onAbrir: () => abrirNoEvento(r) }}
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
 * Cards compactos e horizontais com os eventos em que a busca procura (HIPÓTESE da V2: só os que estão com a
 * entrada aberta agora). Uma fileira visível (3 no desktop, 2 no tablet) e "Mostrar todos" para o resto.
 * Tocar num card filtra por aquele evento; tocar de novo tira o filtro.
 */
function PreviaEventos({ eventos, selecionado, onEscolher }: { eventos: EventoV2[]; selecionado: string | null; onEscolher: (id: string) => void }) {
    const [aberto, setAberto] = useState(false);
    return (
        <section aria-labelledby="previa-eventos" className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <h2 id="previa-eventos" className="text-sm font-semibold text-primary">
                        Eventos em operação agora
                    </h2>
                    <Badge size="sm" type="modern" color="gray">
                        {eventos.length}
                    </Badge>
                </div>
                {eventos.length > 2 && (
                    <Button size="sm" color="link-gray" onClick={() => setAberto((a) => !a)} aria-expanded={aberto} className={cx(eventos.length <= 3 && "xl:hidden")}>
                        {aberto ? "Mostrar menos" : `Mostrar todos os ${eventos.length} eventos`}
                    </Button>
                )}
            </div>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {eventos.map((e, i) => (
                    <li key={e.id} className={cx(!aberto && (i >= 3 ? "hidden" : i === 2 ? "hidden xl:block" : undefined))}>
                        <CardEvento evento={e} selecionado={selecionado === e.id} onClick={() => onEscolher(e.id)} />
                    </li>
                ))}
            </ul>
        </section>
    );
}

function CardEvento({ evento, selecionado, onClick }: { evento: EventoV2; selecionado: boolean; onClick: () => void }) {
    const horas = sessoesEmOperacao(evento).map(horaSessao);
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={selecionado}
            aria-label={
                selecionado
                    ? `Remover filtro de ${evento.nome}, ID ${evento.id}`
                    : `Filtrar por ${evento.nome}, ID ${evento.id}. ${horas.length === 1 ? `Sessão das ${horas[0]}` : `Sessões das ${horas.slice(0, -1).join(", ")} e ${horas.at(-1)}`}`
            }
            className={cx(
                "flex w-full cursor-pointer items-center gap-3 rounded-xl bg-primary p-3 text-left ring-1 ring-border-secondary ring-inset outline-focus-ring transition duration-100 ease-linear hover:bg-primary_hover focus-visible:outline-2 focus-visible:outline-offset-2",
                selecionado && "ring-2 ring-border-brand",
            )}
        >
            <img src={evento.capa} alt="" className="size-14 shrink-0 rounded-lg object-cover" />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-sm font-medium text-primary">{evento.nome}</span>
                <span className="truncate text-sm text-tertiary tabular-nums">
                    ID {evento.id} · {dataEvento(evento)}
                </span>
                <span className="flex min-w-0 items-center gap-1.5 pt-0.5">
                    <span className="size-2 shrink-0 rounded-full bg-fg-success-secondary" aria-hidden="true" title="Entrada aberta" />
                    {horas.length === 1 ? (
                        <span className="truncate text-sm text-secondary tabular-nums">Sessão das {horas[0]}</span>
                    ) : (
                        <>
                            <span className="shrink-0 text-sm text-secondary">{horas.length} sessões</span>
                            <span className="flex min-w-0 gap-1 overflow-hidden">
                                {horas.map((h) => (
                                    <Badge key={h} size="sm" type="modern" color="gray" className="tabular-nums">
                                        {h}
                                    </Badge>
                                ))}
                            </span>
                        </>
                    )}
                </span>
            </span>
        </button>
    );
}
