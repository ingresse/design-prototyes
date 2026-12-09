import { useEffect, useMemo, useRef, useState } from "react";
import { Button as AriaButton, Dialog as AriaDialog, DialogTrigger as AriaDialogTrigger, Popover as AriaPopover } from "react-aria-components";
import { useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";
import { AlertCircle, RefreshCw01, SearchLg } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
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
    eventosEmOperacao,
    eventosForaDaBusca,
    garantirEventosNoBackstage,
    rotuloJanela,
    rotuloSessaoV2,
    situacao,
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
const CENARIOS = [
    { termo: "Mariana Duarte", rotulo: "Mesma pessoa em 2 eventos" },
    { termo: "Rafael Monteiro", rotulo: "Eventos com o mesmo nome" },
    { termo: "Otávio Lemos", rotulo: "Um resultado, já validado" },
    { termo: "Ana", rotulo: "Muitos resultados" },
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
 * eventos em operação agora, identifica o evento (nome e ID) e valida ou desfaz a validação.
 */
export function EntradaOrganizacao() {
    const navigate = useNavigate();
    const [params, setParams] = useSearchParams();

    garantirEventosNoBackstage();
    useEffect(() => ativarEntradaV2(true), []);

    const [termo, setTermo] = useState(() => params.get("q") ?? "");
    /** Termo que de fato foi buscado (depois da pausa na digitação). */
    const [buscado, setBuscado] = useState(() => (normalizar(params.get("q") ?? "").length >= MIN_BUSCA ? (params.get("q") ?? "") : ""));
    const [consulta, setConsulta] = useState<Consulta>("ociosa");
    const [rodada, setRodada] = useState(0);

    const [estados, setEstados] = useState<Record<string, EstadoLinha>>({});
    const [destaques, setDestaques] = useState<Set<string>>(new Set());
    const [pedido, setPedido] = useState<{ ingresso: IngressoEntrada; acao: AcaoEntrada; eventoId: string } | null>(null);
    const [simulacao, setSimulacao] = useState<Simulacao>({ falharCarregamento: false, falharValidacao: false, falharDesfazer: false, desenho: "colunas" });
    const simRef = useRef(simulacao);
    simRef.current = simulacao;

    // Busca quando a pessoa para de digitar, a partir de 3 caracteres (sem contar ponto, traço e espaço).
    useEffect(() => {
        const t = window.setTimeout(() => {
            const valido = normalizar(termo).length >= MIN_BUSCA;
            setBuscado(valido ? termo.trim() : "");
            setParams(termo.trim() ? { q: termo.trim() } : {}, { replace: true });
        }, ESPERA_DIGITACAO);
        return () => window.clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [termo]);

    useEffect(() => {
        if (!buscado) {
            setConsulta("ociosa");
            return;
        }
        setConsulta("carregando");
        const t = window.setTimeout(() => setConsulta(simRef.current.falharCarregamento ? "erro" : "ok"), ATRASO_BUSCA);
        return () => window.clearTimeout(t);
    }, [buscado, rodada]);

    const versaoStore = useVersaoIngressos();
    const resultados = useMemo(() => (buscado ? buscarNaOrganizacao(buscado) : []), [buscado, versaoStore]);
    const qtdEventos = new Set(resultados.map((r) => r.evento.id)).size;
    const emOperacao = eventosEmOperacao();
    const curto = termo.trim() !== "" && normalizar(termo).length < MIN_BUSCA;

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
        const alvo = resultados.find((r) => !estados[r.ingresso.id] && (validar ? !r.ingresso.validacao : Boolean(r.ingresso.validacao)));
        if (!alvo) {
            toast(validar ? "Não há ingresso para validar nesta busca" : "Não há validação para desfazer nesta busca");
            return;
        }
        atualizar(alvo.evento.id, alvo.ingresso.id, { validacao: validar ? { em: new Date().toISOString(), canal: "app", por: OPERADOR_APP_SIMULADO } : null });
        setDestaques((s) => new Set(s).add(alvo.ingresso.id));
        window.setTimeout(() => setDestaques((s) => { const n = new Set(s); n.delete(alvo.ingresso.id); return n; }), 3600);
        toast.info(validar ? `Entrada de ${alvo.ingresso.nome} validada no app` : `Validação de ${alvo.ingresso.nome} desfeita no app`, { description: `Por ${OPERADOR_APP_SIMULADO}, agora` });
    };

    /** "Abrir no evento": o evento vira o evento em contexto e a tela do evento abre com o código na busca. */
    const abrirNoEvento = ({ ingresso, evento }: ResultadoBusca) => {
        setEventoAtual(evento.id);
        navigate(`${ROTA_ENTRADA_V2_EVENTO}?busca=${encodeURIComponent(ingresso.codigo)}&q=${encodeURIComponent(buscado)}`);
    };

    const limpar = () => {
        setTermo("");
        setBuscado("");
    };

    return (
        <BackstageLayout activeProducer="entrada" showEventContext={false} compactoAteXl>
            <TemaEntrada>
                <CabecalhoEntrada titulo="Controle de entrada" apoio="Busque e valide ingressos de todos os eventos em operação agora." />

                <main className="flex flex-1 flex-col gap-6 px-4 pt-2 pb-10 md:px-6">
                    <div className="flex max-w-[720px] flex-col gap-2">
                        <Input
                            size="md"
                            icon={SearchLg}
                            aria-label="Buscar ingresso por nome, CPF, outro documento ou código"
                            placeholder="Busque por nome, CPF ou código"
                            value={termo}
                            onChange={setTermo}
                            autoFocus
                        />
                        {curto ? (
                            <p className="text-sm text-tertiary" aria-live="polite">
                                Digite pelo menos 3 caracteres para buscar.
                            </p>
                        ) : (
                            <EscopoDaBusca emOperacao={emOperacao} />
                        )}
                    </div>

                    {emOperacao.length === 0 ? (
                        <Vazio icone={SearchLg} titulo="Nenhum evento em operação agora" descricao="A busca fica disponível quando a entrada de um evento começar." />
                    ) : consulta === "ociosa" ? (
                        <Vazio icone={SearchLg} titulo="Busque um ingresso" descricao="Digite o nome, o CPF ou o código para encontrar o ingresso em qualquer evento em operação." />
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
                        <Vazio
                            icone={SearchLg}
                            titulo={`Nenhum ingresso encontrado para "${buscado}"`}
                            descricao="A busca inclui só eventos em operação agora. Confira o que foi digitado ou busque pelo CPF ou código."
                            acao={{ label: "Limpar busca", onClick: limpar }}
                        />
                    ) : (
                        <div className="flex flex-col gap-3">
                            <p className="text-lg font-semibold text-primary" aria-live="polite">
                                {qtdEventos > 1
                                    ? `${plural(resultados.length, "ingresso", "ingressos")} em ${qtdEventos} eventos`
                                    : plural(resultados.length, "ingresso encontrado", "ingressos encontrados")}
                            </p>
                            {resultados.map((r) => (
                                <LinhaIngresso
                                    key={r.ingresso.id}
                                    ingresso={r.ingresso}
                                    estado={estados[r.ingresso.id] ?? null}
                                    atualizadoPorOutroCanal={destaques.has(r.ingresso.id)}
                                    desenho={simulacao.desenho}
                                    evento={{ nome: r.evento.nome, id: r.evento.id, sessao: rotuloSessaoV2(r.evento), onAbrir: () => abrirNoEvento(r) }}
                                    onAlternar={(v) =>
                                        estados[r.ingresso.id]?.startsWith("erro")
                                            ? alternar(r.ingresso, r.evento.id, v)
                                            : setPedido({ ingresso: r.ingresso, eventoId: r.evento.id, acao: v ? "validar" : "desfazer" })
                                    }
                                />
                            ))}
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
                                <Button key={c.termo} size="sm" color="secondary" onClick={() => setTermo(c.termo)}>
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

/** Em quais eventos a busca procura (HIPÓTESE da V2: só os que estão com a entrada aberta agora). */
function EscopoDaBusca({ emOperacao }: { emOperacao: EventoV2[] }) {
    const fora = eventosForaDaBusca();
    return (
        <div className="flex flex-wrap items-center gap-x-2 text-sm text-tertiary">
            <span>{emOperacao.length === 1 ? "Busca em 1 evento em operação agora" : `Busca em ${emOperacao.length} eventos em operação agora`}</span>
            <AriaDialogTrigger>
                <AriaButton className="cursor-pointer rounded-sm font-semibold text-brand-secondary underline underline-offset-2 outline-focus-ring transition duration-100 ease-linear hover:text-brand-secondary_hover hover:underline focus-visible:outline-2 focus-visible:outline-offset-2">
                    Mostrar eventos
                </AriaButton>
                <AriaPopover
                    offset={8}
                    placement="bottom start"
                    className={({ isEntering, isExiting }) =>
                        cx(
                            "tema-entrada will-change-transform",
                            isEntering && "duration-150 ease-out animate-in fade-in slide-in-from-top-0.5",
                            isExiting && "duration-100 ease-in animate-out fade-out slide-out-to-top-0.5",
                        )
                    }
                >
                    <AriaDialog aria-label="Eventos em operação agora" className="flex w-[360px] max-w-[calc(100vw-2rem)] flex-col gap-4 rounded-xl bg-primary p-4 shadow-xl ring-1 ring-border-secondary_alt outline-none">
                        <div className="flex flex-col gap-0.5">
                            <span className="text-sm font-semibold text-primary">Eventos em operação agora</span>
                            <span className="text-sm text-tertiary">A busca inclui só estes eventos.</span>
                        </div>
                        <ul className="flex flex-col gap-3">
                            {emOperacao.map((e) => (
                                <ItemEvento key={e.id} evento={e} />
                            ))}
                        </ul>
                        {fora.length > 0 && (
                            <div className="flex flex-col gap-3 border-t border-secondary pt-3">
                                <span className="text-sm text-tertiary">Eventos encerrados ou que ainda não começaram ficam fora da busca.</span>
                                <ul className="flex flex-col gap-3 opacity-70">
                                    {fora.map((e) => (
                                        <ItemEvento key={e.id} evento={e} fora />
                                    ))}
                                </ul>
                            </div>
                        )}
                    </AriaDialog>
                </AriaPopover>
            </AriaDialogTrigger>
        </div>
    );
}

function ItemEvento({ evento, fora }: { evento: EventoV2; fora?: boolean }) {
    return (
        <li className="flex flex-col">
            <span className="text-sm font-medium text-primary">{evento.nome}</span>
            <span className="text-sm text-tertiary tabular-nums">
                ID {evento.id} · {fora ? (situacao(evento) === "encerrado" ? "Encerrado" : "Ainda não começou") : rotuloJanela(evento)}
            </span>
        </li>
    );
}
