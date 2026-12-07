import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { AlertCircle, Download01, FilterLines, Printer, RefreshCw01, SearchLg, Ticket02 } from "@untitledui/icons";
import { EmptyState } from "@/components/application/empty-state/empty-state";
import { PaginationCardAdvanced } from "@/components/application/pagination/pagination";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { Select } from "@/components/base/select/select";
import { cx } from "@/utils/cx";
import { BackstageLayout } from "../../components/Backstage";
import { useEventoAtual } from "../../eventos/data/eventos";
import { LinhaCarregando, LinhaIngresso, type EstadoLinha } from "../components/linha-ingresso";
import { ModalEntrada, type AcaoEntrada } from "../components/modal-entrada";
import { PainelSimulacao, type Simulacao } from "../components/painel-simulacao";
import { CabecalhoEntrada, TemaEntrada } from "../components/ui-entrada";
import {
    GRUPOS,
    OPERADOR_APP_SIMULADO,
    ROTULO_CANAL,
    ROTULO_PLATAFORMA,
    gerarIngressos,
    normalizar,
    plural,
    rotuloSessao,
    rotuloValidacao,
    sessoesDoEvento,
    type IngressoEntrada,
    type Plataforma,
} from "../data/ingressos-entrada";

type FiltroStatus = "todos" | "nao-validados" | "validados";
type Carregamento = "carregando" | "ok" | "erro";

const ATRASO_CARREGAR = 900;
const ATRASO_ACAO = 1100;

const PLATAFORMAS: Array<{ id: "todas" | Plataforma; label: string }> = [
    { id: "todas", label: "Todas" },
    ...(Object.keys(ROTULO_PLATAFORMA) as Plataforma[]).map((id) => ({
        id,
        label: ROTULO_PLATAFORMA[id],
    })),
];

const STATUS: Array<{ id: FiltroStatus; label: string }> = [
    { id: "todos", label: "Todos" },
    { id: "nao-validados", label: "Não validados" },
    { id: "validados", label: "Validados" },
];

/** "Grupos e ingressos" num controle só, como no legado: o grupo inteiro ou um ingresso do grupo. */
const GRUPOS_E_INGRESSOS: Array<{
    id: string;
    label: string;
    supportingText?: string;
}> = [
    { id: "todos", label: "Todos" },
    ...GRUPOS.flatMap((g) => [
        { id: `g:${g.id}`, label: g.nome, supportingText: "Todos os ingressos" },
        ...g.tipos.map((t) => ({
            id: `t:${t.id}`,
            label: `${g.nome} · ${t.nome}`,
        })),
    ]),
];

/** Controle de entrada: a equipe da portaria encontra o ingresso e valida (ou desfaz) a entrada. */
export function ControleDeEntrada() {
    const navigate = useNavigate();
    const evento = useEventoAtual();
    const sessoes = useMemo(() => sessoesDoEvento(evento.data), [evento.data]);

    const [ingressos, setIngressos] = useState<IngressoEntrada[]>(() => gerarIngressos(evento.id, sessoes));
    useEffect(() => setIngressos(gerarIngressos(evento.id, sessoes)), [evento.id, sessoes]);

    const [sessaoId, setSessaoId] = useState(sessoes[0].id);
    /** Validar ou desfazer à espera de confirmação no modal. */
    /** Celular: Plataforma, Grupos e Status ficam atrás do botão "Filtros". */
    const [filtrosAbertos, setFiltrosAbertos] = useState(false);
    const [pedido, setPedido] = useState<{ ingresso: IngressoEntrada; acao: AcaoEntrada } | null>(null);
    const [busca, setBusca] = useState("");
    const [plataforma, setPlataforma] = useState<"todas" | Plataforma>("todas");
    const [grupo, setGrupo] = useState("todos");
    const [status, setStatus] = useState<FiltroStatus>("todos");
    const [page, setPage] = useState(0);
    const [pageSize, setPageSize] = useState(25);

    const [carregamento, setCarregamento] = useState<Carregamento>("carregando");
    const [recarga, setRecarga] = useState(0);
    const [estados, setEstados] = useState<Record<string, EstadoLinha>>({});
    /** Ingressos que mudaram de status com um filtro de status ativo: ficam na lista até o filtro mudar, para nada sumir debaixo do cursor. */
    const [retidos, setRetidos] = useState<Set<string>>(new Set());
    const [destaques, setDestaques] = useState<Set<string>>(new Set());
    const [simulacao, setSimulacao] = useState<Simulacao>({
        falharCarregamento: false,
        falharValidacao: false,
        falharDesfazer: false,
        desenho: "hover",
    });
    const simRef = useRef(simulacao);
    simRef.current = simulacao;

    // Carregamento simulado da lista ao abrir, ao trocar de sessão e ao tentar de novo.
    useEffect(() => {
        setCarregamento("carregando");
        const t = window.setTimeout(() => setCarregamento(simRef.current.falharCarregamento ? "erro" : "ok"), ATRASO_CARREGAR);
        return () => window.clearTimeout(t);
    }, [sessaoId, recarga]);

    // Filtro, busca, sessão ou página mudou: o que estava retido volta a seguir o filtro.
    useEffect(() => setRetidos(new Set()), [sessaoId, busca, plataforma, grupo, status, page, pageSize]);

    const sessao = sessoes.find((s) => s.id === sessaoId) ?? sessoes[0];
    const daSessao = useMemo(() => ingressos.filter((i) => i.sessaoId === sessaoId), [ingressos, sessaoId]);
    const validadosNaSessao = daSessao.filter((i) => i.validacao).length;

    const filtrados = useMemo(() => {
        const q = normalizar(busca.trim());
        return daSessao.filter((i) => {
            if (plataforma !== "todas" && i.plataforma !== plataforma) return false;
            if (grupo.startsWith("g:") && i.grupoId !== grupo.slice(2)) return false;
            if (grupo.startsWith("t:") && i.tipoId !== grupo.slice(2)) return false;
            if (!retidos.has(i.id)) {
                if (status === "validados" && !i.validacao) return false;
                if (status === "nao-validados" && i.validacao) return false;
            }
            if (!q) return true;
            return [i.nome, i.email, i.documento, i.codigo].some((c) => normalizar(c).includes(q));
        });
    }, [daSessao, plataforma, grupo, status, busca, retidos]);

    const totalPages = Math.max(1, Math.ceil(filtrados.length / pageSize));
    const safePage = Math.min(page, totalPages - 1);
    const inicio = safePage * pageSize;
    const visiveis = filtrados.slice(inicio, inicio + pageSize);
    const temFiltro = busca.trim() !== "" || plataforma !== "todas" || grupo !== "todos" || status !== "todos";
    const filtrosAtivos = [plataforma !== "todas", grupo !== "todos", status !== "todos"].filter(Boolean).length;

    const comReset =
        <T,>(set: (v: T) => void) =>
        (v: T) => {
            set(v);
            setPage(0);
        };

    const limparFiltros = () => {
        setBusca("");
        setPlataforma("todas");
        setGrupo("todos");
        setStatus("todos");
        setPage(0);
    };

    /* --------------------------- Validar / desfazer --------------------------- */

    const atualizar = (id: string, mudanca: Partial<IngressoEntrada>) => setIngressos((lista) => lista.map((i) => (i.id === id ? { ...i, ...mudanca } : i)));
    const setEstado = (id: string, e: EstadoLinha) => setEstados((m) => ({ ...m, [id]: e }));
    const reter = (id: string) => setRetidos((s) => new Set(s).add(id));

    const alternar = (ingresso: IngressoEntrada, validar: boolean) => {
        reter(ingresso.id);
        setEstado(ingresso.id, validar ? "validando" : "desfazendo");
        window.setTimeout(() => {
            const falhou = validar ? simRef.current.falharValidacao : simRef.current.falharDesfazer;
            if (falhou) {
                setEstado(ingresso.id, validar ? "erro-validar" : "erro-desfazer");
                toast.error(validar ? `Não foi possível validar o ingresso de ${ingresso.nome}` : `Não foi possível desfazer a validação de ${ingresso.nome}`, {
                    description: "A conexão falhou. O status do ingresso não mudou.",
                    action: {
                        label: "Tentar de novo",
                        onClick: () => alternar(ingresso, validar),
                    },
                });
                return;
            }
            atualizar(ingresso.id, {
                validacao: validar ? { em: new Date().toISOString(), canal: "backstage", por: "Você" } : null,
            });
            // Sem aviso flutuante de sucesso: a transição da linha (botão vira status) já é o retorno.
            setEstado(ingresso.id, null);
        }, ATRASO_ACAO);
    };

    /* -------------------- Mudança vinda do app (simulação) -------------------- */

    const destacar = (id: string) => {
        setDestaques((s) => new Set(s).add(id));
        window.setTimeout(
            () =>
                setDestaques((s) => {
                    const n = new Set(s);
                    n.delete(id);
                    return n;
                }),
            3600,
        );
    };

    const mudarPeloApp = (validar: boolean) => {
        // Prefere um ingresso visível nesta página, para a mudança aparecer na tela.
        const livre = (i: IngressoEntrada) => !estados[i.id] && (validar ? !i.validacao : Boolean(i.validacao));
        const alvo = visiveis.find(livre) ?? daSessao.find(livre);
        if (!alvo) {
            toast(validar ? "Não há ingresso para validar nesta sessão" : "Não há validação para desfazer nesta sessão");
            return;
        }
        reter(alvo.id);
        atualizar(alvo.id, {
            validacao: validar
                ? {
                      em: new Date().toISOString(),
                      canal: "app",
                      por: OPERADOR_APP_SIMULADO,
                  }
                : null,
        });
        destacar(alvo.id);
        toast.info(validar ? `${alvo.nome} entrou pelo app de validação` : `Validação de ${alvo.nome} desfeita pelo app`, {
            description: `${OPERADOR_APP_SIMULADO} · agora`,
        });
    };

    /* --------------------------- Exportar e imprimir --------------------------- */

    const linhasParaSaida = () =>
        filtrados.map((i) => ({
            Nome: i.nome,
            "E-mail": i.email,
            CPF: i.documento,
            Plataforma: ROTULO_PLATAFORMA[i.plataforma],
            Ingresso: `${i.grupo} · ${i.tipo}`,
            Código: i.codigo,
            Status: i.validacao ? "Validado" : "Não validado",
            "Validado em": i.validacao ? `${rotuloValidacao(i.validacao.em)} (${ROTULO_CANAL[i.validacao.canal]})` : "",
        }));

    const recorte = `${plural(filtrados.length, "ingresso", "ingressos")} da sessão de ${rotuloSessao(sessao.inicio)}${temFiltro ? ", com os filtros aplicados" : ""}`;

    const exportar = () => {
        const linhas = linhasParaSaida();
        const cab = Object.keys(linhas[0]);
        const csv = [cab, ...linhas.map((l) => cab.map((c) => l[c as keyof typeof l]))]
            .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";"))
            .join("\n");
        const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
        const a = document.createElement("a");
        a.href = url;
        a.download = `controle-de-entrada-${evento.id}-${sessao.id}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success("Lista exportada", {
            description: `Arquivo CSV com ${recorte}.`,
        });
    };

    const imprimir = () => {
        const janela = window.open("", "_blank", "width=900,height=700");
        if (!janela) {
            toast.error("Não foi possível abrir a impressão", {
                description: "Permita pop-ups deste site e tente de novo.",
            });
            return;
        }
        const linhas = linhasParaSaida();
        const cab = Object.keys(linhas[0]).filter((c) => c !== "E-mail");
        const esc = (t: string) => t.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);
        janela.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Controle de entrada · ${esc(evento.nome)}</title>
<style>body{font:12px system-ui,sans-serif;margin:24px;color:#111}h1{font-size:18px;margin:0}p{margin:4px 0 16px;color:#555}table{border-collapse:collapse;width:100%}th,td{border-bottom:1px solid #ddd;padding:6px 8px;text-align:left}th{font-size:11px;text-transform:uppercase;color:#555}</style></head><body>
<h1>${esc(evento.nome)} · ID ${esc(evento.id)}</h1><p>Controle de entrada · ${esc(recorte)}</p>
<table><thead><tr>${cab.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${linhas
            .map((l) => `<tr>${cab.map((c) => `<td>${esc(String(l[c as keyof typeof l]))}</td>`).join("")}</tr>`)
            .join("")}</tbody></table></body></html>`);
        janela.document.close();
        janela.focus();
        janela.print();
        toast.success("Lista enviada para impressão", {
            description: recorte.charAt(0).toUpperCase() + recorte.slice(1) + ".",
        });
    };

    const semDados = carregamento !== "ok" || filtrados.length === 0;

    return (
        <BackstageLayout activeSection="controle-de-entrada" railVariant="gestao-operacao" compactoAteXl>
            <TemaEntrada>
                <CabecalhoEntrada
                    titulo="Controle de entrada"
                    onVoltar={() => navigate("/backstage/")}
                    acoes={
                        <>
                            {/* No celular, só o ícone (o nome fica para leitor de tela). */}
                            <Button size="md" color="secondary" iconLeading={Printer} isDisabled={semDados} onClick={imprimir} aria-label="Imprimir" className="max-sm:size-10 max-sm:gap-0 max-sm:px-0">
                                <span className="max-sm:sr-only">Imprimir</span>
                            </Button>
                            <Button size="md" color="secondary" iconLeading={Download01} isDisabled={semDados} onClick={exportar} aria-label="Exportar" className="max-sm:size-10 max-sm:gap-0 max-sm:px-0">
                                <span className="max-sm:sr-only">Exportar</span>
                            </Button>
                        </>
                    }
                />

                <main className="flex flex-1 flex-col gap-6 px-4 pt-2 pb-10 md:px-6">
                    {/* Desktop: uma linha só (sessão e busca à esquerda, filtros à direita). Tablet: sessão e busca numa linha, filtros na de baixo.
                        Celular: sessão e busca, e os outros filtros atrás do botão "Filtros". */}
                    <div className="flex flex-wrap items-end gap-3">
                        <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-end xl:contents">
                            <div className="w-full sm:w-48 sm:shrink-0">
                                <Select
                                    size="sm"
                                    label="Sessão"
                                    popoverClassName="tema-entrada"
                                    selectedKey={sessaoId}
                                    onSelectionChange={(k) => k && comReset(setSessaoId)(String(k))}
                                    items={sessoes.map((s) => ({ id: s.id, label: rotuloSessao(s.inicio) }))}
                                >
                                    {(item) => (
                                        <Select.Item id={item.id} selectionIndicator="none">
                                            {item.label}
                                        </Select.Item>
                                    )}
                                </Select>
                            </div>
                            <div className="flex min-w-0 flex-1 items-end gap-3">
                                <div className="min-w-0 flex-1">
                                <Input
                                    size="sm"
                                    label="Busca"
                                    icon={SearchLg}
                                    placeholder="Nome, e-mail, CPF ou código"
                                    value={busca}
                                    onChange={comReset(setBusca)}
                                    autoFocus
                                />
                                </div>
                                <Button
                                    size="md"
                                    color="secondary"
                                    iconLeading={FilterLines}
                                    className="sm:hidden"
                                    aria-expanded={filtrosAbertos}
                                    aria-label={filtrosAtivos ? `Filtros, ${filtrosAtivos} ativos` : "Filtros"}
                                    onClick={() => setFiltrosAbertos((a) => !a)}
                                >
                                    {filtrosAtivos ? String(filtrosAtivos) : null}
                                </Button>
                            </div>
                        </div>
                        <div className={cx("w-full flex-col gap-3 sm:flex sm:w-auto sm:flex-row sm:items-end xl:contents", filtrosAbertos ? "flex" : "hidden")}>
                            <div className="w-full sm:w-32">
                                <Select
                                    size="sm"
                                    label="Plataforma"
                                    popoverClassName="tema-entrada"
                                    selectedKey={plataforma}
                                    onSelectionChange={(k) => k && comReset(setPlataforma)(k as typeof plataforma)}
                                    items={PLATAFORMAS}
                                >
                                    {(item) => (
                                        <Select.Item id={item.id} selectionIndicator="none">
                                            {item.label}
                                        </Select.Item>
                                    )}
                                </Select>
                            </div>
                            <div className="w-full sm:w-44">
                                <Select
                                    size="sm"
                                    label="Grupos e ingressos"
                                    popoverClassName="tema-entrada"
                                    selectedKey={grupo}
                                    onSelectionChange={(k) => k && comReset(setGrupo)(String(k))}
                                    items={GRUPOS_E_INGRESSOS}
                                >
                                    {(item) => (
                                        <Select.Item id={item.id} supportingText={item.supportingText} selectionIndicator="none">
                                            {item.label}
                                        </Select.Item>
                                    )}
                                </Select>
                            </div>
                            <div className="w-full sm:w-32">
                                <Select
                                    size="sm"
                                    label="Status"
                                    popoverClassName="tema-entrada"
                                    selectedKey={status}
                                    onSelectionChange={(k) => k && comReset(setStatus)(k as FiltroStatus)}
                                    items={STATUS}
                                >
                                    {(item) => (
                                        <Select.Item id={item.id} selectionIndicator="none">
                                            {item.label}
                                        </Select.Item>
                                    )}
                                </Select>
                            </div>
                        </div>
                    </div>

                    {carregamento === "carregando" ? (
                        <div className="flex flex-col gap-3" role="status" aria-label="Carregando ingressos">
                            <span className="h-5 w-56 animate-pulse rounded bg-tertiary" />
                            {Array.from({ length: 5 }, (_, i) => (
                                <LinhaCarregando key={i} />
                            ))}
                        </div>
                    ) : carregamento === "erro" ? (
                        <Vazio
                            icone={AlertCircle}
                            cor="error"
                            titulo="Não foi possível carregar os ingressos"
                            descricao="A conexão falhou. Os filtros continuam como estavam."
                            acao={{
                                label: "Tentar de novo",
                                icone: RefreshCw01,
                                onClick: () => setRecarga((n) => n + 1),
                            }}
                        />
                    ) : daSessao.length === 0 ? (
                        <Vazio
                            icone={Ticket02}
                            titulo="Esta sessão ainda não tem ingressos"
                            descricao="Quando houver ingressos vendidos ou emitidos para esta sessão, eles aparecem aqui."
                        />
                    ) : (
                        <>
                            {/* Contador e, embaixo, quantos já entraram na sessão. */}
                            <div className="flex flex-col gap-0.5">
                                <p className="text-lg font-semibold text-primary" aria-live="polite">
                                    {filtrados.length === 0
                                        ? "Nenhum ingresso encontrado"
                                        : `${plural(filtrados.length, "ingresso encontrado", "ingressos encontrados")}`}
                                </p>
                                <p className="text-sm text-tertiary tabular-nums">
                                    {validadosNaSessao.toLocaleString("pt-BR")} de {plural(daSessao.length, "ingresso validado", "ingressos validados")} nesta
                                    sessão
                                </p>
                            </div>

                            {filtrados.length === 0 ? (
                                <Vazio
                                    icone={SearchLg}
                                    titulo="Nenhum ingresso com essa busca"
                                    descricao="Confira o que foi digitado ou limpe os filtros para buscar em toda a sessão."
                                    acao={{ label: "Limpar filtros", onClick: limparFiltros }}
                                />
                            ) : (
                                <>
                                    <div className="-mt-3 flex flex-col gap-3">
                                        {visiveis.map((i) => (
                                            <LinhaIngresso
                                                key={i.id}
                                                ingresso={i}
                                                estado={estados[i.id] ?? null}
                                                atualizadoPorOutroCanal={destaques.has(i.id)}
                                                desenho={simulacao.desenho}
                                                onAlternar={(v) => (estados[i.id]?.startsWith("erro") ? alternar(i, v) : setPedido({ ingresso: i, acao: v ? "validar" : "desfazer" }))}
                                            />
                                        ))}
                                    </div>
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
                                </>
                            )}
                        </>
                    )}
                </main>

                <ModalEntrada
                    pedido={pedido}
                    onCancelar={() => setPedido(null)}
                    onConfirmar={() => {
                        if (pedido) alternar(pedido.ingresso, pedido.acao === "validar");
                        setPedido(null);
                    }}
                />
                <PainelSimulacao
                    simulacao={simulacao}
                    onChange={setSimulacao}
                    onValidarPeloApp={() => mudarPeloApp(true)}
                    onDesfazerPeloApp={() => mudarPeloApp(false)}
                    onRecarregar={() => setRecarga((n) => n + 1)}
                />
            </TemaEntrada>
        </BackstageLayout>
    );
}

/* ------------------------------ Estados vazios ------------------------------ */

function Vazio({
    icone,
    cor = "gray",
    titulo,
    descricao,
    acao,
}: {
    icone: typeof SearchLg;
    cor?: "gray" | "error";
    titulo: string;
    descricao: string;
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
                    <EmptyState.Title>{titulo}</EmptyState.Title>
                    <EmptyState.Description>{descricao}</EmptyState.Description>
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
