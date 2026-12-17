import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ChevronRight, XClose } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { ProgressBarBase } from "@/components/base/progress-indicators/progress-indicators";
import { Select } from "@/components/base/select/select";
import { Surgir } from "@/components/foundations/transicao";
import type { Evento, Recorrencia, TarefaDaRecorrencia } from "@/plataforma";
import { CampoNumero } from "../../components/campo-numero";
import { ModalDeConfirmacao } from "../../components/modal-de-confirmacao";
import { RodapeDePaginacao, usePaginacao } from "../../components/rodape-de-paginacao";
import { BarraDaLista, CabecalhoDaTabela, CartaoDaTabela, Celula, LinhaDaTabela, SemResultados } from "../../components/tabela";
import { CampoPreco } from "../../itens/components/comuns";
import { gravarRecorrencia } from "../data/acoes";
import {
    DIAS_DA_SEMANA,
    semanaDaRegra,
    editarEmMassa,
    hojeISO,
    ingressosDoModelo,
    novaTarefa,
    plural,
    resumirLista,
    sessoesEntre,
    somarDias,
    type AcaoEmMassa,
    type EstadoDaSessao,
    type ResumoDaSessao,
    type SessaoRecorrente,
} from "../data/recorrencia";
import { formatarDataHora, formatarDiaComSemana, formatarHorario, formatarNumero, formatarPorcento } from "../data/textos";
import { ESTADOS_DA_SESSAO, EstadoDaSessaoBadge, TEXTO_DA_FILA } from "./estado-da-sessao";

/*
 * Lista das sessões (REC-01, REC-50): filtros por período, dia da semana, horário e estado; paginação;
 * seleção para editar em massa (pausar, retomar, preço, estoque, voltar ao modelo). A edição de muitas
 * sessões roda em segundo plano (REC-40). Sessão realizada não entra na seleção: o que passou não muda.
 */

type Periodo = "proximos-7" | "proximos-30" | "este-mes" | "proximo-mes" | "futuras" | "realizadas" | "todas";

const PERIODOS: { id: Periodo; label: string }[] = [
    { id: "futuras", label: "Todas as futuras" },
    { id: "proximos-7", label: "Próximos 7 dias" },
    { id: "proximos-30", label: "Próximos 30 dias" },
    { id: "este-mes", label: "Este mês" },
    { id: "proximo-mes", label: "Próximo mês" },
    { id: "realizadas", label: "Realizadas" },
    { id: "todas", label: "Todas" },
];

const mesDe = (iso: string, n: number) => {
    const [a, m] = iso.split("-").map(Number);
    const d = new Date(a, m - 1 + n, 1, 12);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
};

function intervalo(periodo: Periodo, r: Recorrencia): [string, string] {
    const hoje = hojeISO();
    switch (periodo) {
        case "proximos-7":
            return [somarDias(hoje, -1), somarDias(hoje, 6)];
        case "proximos-30":
            return [somarDias(hoje, -1), somarDias(hoje, 29)];
        case "este-mes":
            return [mesDe(hoje, 0), somarDias(mesDe(hoje, 1), -1)];
        case "proximo-mes":
            return [mesDe(hoje, 1), somarDias(mesDe(hoje, 2), -1)];
        case "futuras":
            return [somarDias(hoje, -1), r.fim];
        case "realizadas":
            return [r.inicio, hoje];
        default:
            return [r.inicio, r.fim];
    }
}

type Pedido = { tipo: "pausar" | "restaurar" } | { tipo: "preco" | "estoque" };

export function ListaDeSessoes({
    evento,
    recorrencia: r,
    agora,
    agoraMs,
    emAndamento,
    indice,
    onAbrir,
}: {
    evento: Evento;
    recorrencia: Recorrencia;
    agora: string;
    agoraMs: number;
    emAndamento: TarefaDaRecorrencia[];
    indice: Map<string, number>;
    onAbrir: (s: SessaoRecorrente) => void;
}) {
    const [periodo, setPeriodo] = useState<Periodo>("futuras");
    const [dia, setDia] = useState("todos");
    const [horario, setHorario] = useState("todos");
    const [estado, setEstado] = useState<"todos" | EstadoDaSessao>("todos");
    const [selecao, setSelecao] = useState<Set<string>>(new Set());
    const [pedido, setPedido] = useState<Pedido | null>(null);
    const [gravando, setGravando] = useState(false);

    const [de, ate] = intervalo(periodo, r);
    const resumos = useMemo(() => {
        const lista = resumirLista(evento, sessoesEntre(evento.id, r, de, ate), agora, emAndamento, indice, agoraMs).filter((x) => {
            if (periodo === "realizadas") return x.estado === "realizada";
            if (periodo === "futuras" || periodo === "proximos-7" || periodo === "proximos-30") return x.estado !== "realizada";
            return true;
        });
        return periodo === "realizadas" ? lista.reverse() : lista;
    }, [evento, r, de, ate, periodo, agora, emAndamento, indice, agoraMs]);

    const filtrados = useMemo(
        () =>
            resumos.filter(
                (x) =>
                    (dia === "todos" || String(new Date(`${x.sessao.dia}T12:00`).getDay()) === dia) &&
                    (horario === "todos" || x.sessao.hora === horario) &&
                    (estado === "todos" || x.estado === estado),
            ),
        [resumos, dia, horario, estado],
    );
    const paginacao = usePaginacao(filtrados, [periodo, dia, horario, estado]);
    // Filtro mudou: a seleção sai, para não editar sessão que a pessoa não está vendo.
    useEffect(() => setSelecao(new Set()), [periodo, dia, horario, estado]);

    const editavel = (x: ResumoDaSessao) => x.estado !== "realizada" && x.estado !== "gerando";
    const selecionados = filtrados.filter((x) => selecao.has(x.sessao.id));
    const naPagina = paginacao.visiveis.filter(editavel);
    const todosNaPagina = naPagina.length > 0 && naPagina.every((x) => selecao.has(x.sessao.id));
    const algunsNaPagina = !todosNaPagina && naPagina.some((x) => selecao.has(x.sessao.id));
    const editaveisNoFiltro = filtrados.filter(editavel);
    const podeSelecionarTodos = todosNaPagina && selecionados.length < editaveisNoFiltro.length;

    const alternar = (id: string, on: boolean) =>
        setSelecao((s) => {
            const n = new Set(s);
            if (on) n.add(id);
            else n.delete(id);
            return n;
        });
    const selecionarPagina = (on: boolean) =>
        setSelecao((s) => {
            const n = new Set(s);
            for (const x of naPagina) on ? n.add(x.sessao.id) : n.delete(x.sessao.id);
            return n;
        });
    const limparFiltros = () => {
        setDia("todos");
        setHorario("todos");
        setEstado("todos");
    };

    const executar = async (acao: AcaoEmMassa, resumo: string) => {
        const sessoes = selecionados.map((x) => x.sessao);
        if (!sessoes.length) return;
        setGravando(true);
        try {
            const { ajustes, estoqueNoVendido } = editarEmMassa(evento, sessoes, acao, agora);
            const tarefa = novaTarefa(
                "editar-em-massa",
                sessoes.length,
                resumo,
                sessoes.map((s) => s.id),
            );
            await gravarRecorrencia(evento.id, (x) => ({ ...x, ajustes }), tarefa);
            if (estoqueNoVendido) toast.info(`Em ${plural(estoqueNoVendido, "ingresso", "ingressos")}, o estoque ficou igual ao que já foi vendido, porque o novo era menor.`);
            setSelecao(new Set());
            setPedido(null);
        } catch {
            toast.error("Não foi possível editar as sessões. Tente de novo.");
        } finally {
            setGravando(false);
        }
    };

    const n = selecionados.length;
    const algumaPausada = selecionados.some((x) => x.estado === "pausada");
    const algumaAtiva = selecionados.some((x) => x.estado !== "pausada");
    const algumaComAjuste = selecionados.some((x) => x.personalizada || x.modeloAnterior);
    // Os horários de início que existem no período escolhido (a semana pode ter horários diferentes por dia).
    const horarios = [...new Set(resumos.map((x) => x.sessao.hora))].sort();
    const semana = semanaDaRegra(r);
    const comFiltro = dia !== "todos" || horario !== "todos" || estado !== "todos";

    return (
        <div className="flex flex-col gap-4">
            <BarraDaLista>
                <Select size="sm" aria-label="Período" className="w-full sm:w-48" items={PERIODOS} selectedKey={periodo} onSelectionChange={(k) => setPeriodo(k as Periodo)}>
                    {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                </Select>
                <Select
                    size="sm"
                    aria-label="Dia da semana"
                    className="w-full sm:w-44"
                    items={[{ id: "todos", label: "Todos os dias" }, ...DIAS_DA_SEMANA.filter((d) => semana[d.id].length > 0).map((d) => ({ id: String(d.id), label: d.longo.charAt(0).toUpperCase() + d.longo.slice(1) }))]}
                    selectedKey={dia}
                    onSelectionChange={(k) => setDia(String(k))}
                >
                    {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                </Select>
                {horarios.length > 1 && (
                    <Select
                        size="sm"
                        aria-label="Horário"
                        className="w-full sm:w-44"
                        items={[{ id: "todos", label: "Todos os horários" }, ...horarios.map((h) => ({ id: h, label: `Às ${h}` }))]}
                        selectedKey={horario}
                        onSelectionChange={(k) => setHorario(String(k))}
                    >
                        {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                    </Select>
                )}
                <Select
                    size="sm"
                    aria-label="Estado"
                    className="w-full sm:w-52"
                    items={[{ id: "todos", label: "Todos os estados" }, ...ESTADOS_DA_SESSAO.map((e) => ({ id: e.id, label: e.rotulo }))]}
                    selectedKey={estado}
                    onSelectionChange={(k) => setEstado(k as "todos" | EstadoDaSessao)}
                >
                    {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                </Select>
            </BarraDaLista>

            <CartaoDaTabela>
                {/* Ações em massa dentro do cartão, como em Cupons e Passkey (CUP-65). */}
                <Surgir visivel={n > 0}>
                    <div role="toolbar" aria-label="Ações para as sessões selecionadas" className="flex flex-wrap items-center gap-2 border-b border-secondary bg-secondary_subtle px-5 py-3 md:px-6">
                        <span className="mr-auto text-sm font-semibold text-primary">
                            {plural(n, "sessão selecionada", "sessões selecionadas")}
                            {podeSelecionarTodos && (
                                <Button color="link-color" size="sm" className="ml-2" onClick={() => setSelecao(new Set(editaveisNoFiltro.map((x) => x.sessao.id)))}>
                                    Selecionar as {formatarNumero(editaveisNoFiltro.length)} do filtro
                                </Button>
                            )}
                        </span>
                        {algumaAtiva && (
                            <Button color="secondary" size="sm" onClick={() => setPedido({ tipo: "pausar" })}>
                                Pausar vendas
                            </Button>
                        )}
                        {algumaPausada && (
                            <Button color="secondary" size="sm" isDisabled={gravando} onClick={() => void executar({ tipo: "retomar" }, `Venda retomada em ${plural(n, "sessão", "sessões")}.`)}>
                                Retomar vendas
                            </Button>
                        )}
                        <Button color="secondary" size="sm" onClick={() => setPedido({ tipo: "preco" })}>
                            Alterar preço
                        </Button>
                        <Button color="secondary" size="sm" onClick={() => setPedido({ tipo: "estoque" })}>
                            Alterar estoque
                        </Button>
                        {algumaComAjuste && (
                            <Button color="secondary" size="sm" onClick={() => setPedido({ tipo: "restaurar" })}>
                                Voltar ao modelo
                            </Button>
                        )}
                        <ButtonUtility icon={XClose} color="tertiary" size="sm" tooltip="Limpar seleção" onClick={() => setSelecao(new Set())} />
                    </div>
                </Surgir>

                {/* O cabeçalho fica também no cartão estreito, por causa do "selecionar a página" (UI-MOB-005). */}
                <CabecalhoDaTabela ordenavel className="flex">
                    <Checkbox size="sm" aria-label="Selecionar as sessões da página" isSelected={todosNaPagina} isIndeterminate={algunsNaPagina} isDisabled={!naPagina.length} onChange={selecionarPagina} />
                    <span aria-hidden="true" className="min-w-0 flex-1">
                        <span className="@min-[44rem]:hidden">Selecionar a página</span>
                        <span className="hidden @min-[44rem]:inline">Sessão</span>
                    </span>
                    <span aria-hidden="true" className="hidden w-44 @min-[44rem]:block">
                        Estado
                    </span>
                    <span aria-hidden="true" className="hidden w-32 text-right @min-[44rem]:block">
                        Vendidos
                    </span>
                    <span aria-hidden="true" className="hidden w-40 @min-[44rem]:block">
                        Ocupação
                    </span>
                    <span aria-hidden="true" className="hidden w-5 @min-[44rem]:block" />
                </CabecalhoDaTabela>

                {filtrados.length === 0 ? (
                    <SemResultados texto={comFiltro ? "Nenhuma sessão com esses filtros." : "Nenhuma sessão neste período."} onLimpar={comFiltro ? limparFiltros : undefined} />
                ) : (
                    <ul className="flex flex-col divide-y divide-secondary">
                        {paginacao.visiveis.map((x) => {
                            const { sessao } = x;
                            const marcas = [x.personalizada && "Ajustada nesta sessão", x.modeloAnterior && "Com o modelo anterior"].filter(Boolean).join(". ");
                            const apoio = x.naFila ? TEXTO_DA_FILA[x.naFila] : x.estado === "agendada" && x.abreEm ? `Abre em ${formatarDataHora(x.abreEm)}` : marcas || undefined;
                            return (
                                <LinhaDaTabela key={sessao.id} interativa selecionada={selecao.has(sessao.id)} className="relative">
                                    <div className="relative z-1">
                                        <Checkbox
                                            size="sm"
                                            aria-label={`Selecionar ${formatarDiaComSemana(sessao.dia)}, ${formatarHorario(sessao.inicio, sessao.fim)}`}
                                            isSelected={selecao.has(sessao.id)}
                                            isDisabled={!editavel(x)}
                                            onChange={(on) => alternar(sessao.id, on)}
                                            className="mt-0.5 @min-[44rem]:mt-0"
                                        />
                                    </div>
                                    <div className="flex min-w-0 flex-1 flex-col gap-2 @min-[44rem]:flex-row @min-[44rem]:items-center @min-[44rem]:gap-4">
                                        {/* O botão cobre a linha inteira: tocar abre a sessão; o checkbox fica por cima (UI-MOB-005). */}
                                        <button
                                            type="button"
                                            onClick={() => onAbrir(sessao)}
                                            className="flex min-w-0 flex-1 cursor-pointer flex-col text-left outline-focus-ring after:absolute after:inset-0 focus-visible:after:rounded-md focus-visible:after:outline-2 focus-visible:after:-outline-offset-2"
                                        >
                                            <span className="truncate text-sm font-semibold text-primary">
                                                {formatarDiaComSemana(sessao.dia)}, {formatarHorario(sessao.inicio, sessao.fim)}
                                            </span>
                                            {apoio && <span className="truncate text-sm text-tertiary">{apoio}</span>}
                                        </button>
                                        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 @min-[44rem]:contents">
                                            <div className="@min-[44rem]:w-44">
                                                <EstadoDaSessaoBadge estado={x.estado} />
                                            </div>
                                            <Celula rotulo="Vendidos" numero className="@min-[44rem]:w-32">
                                                {x.capacidade ? `${formatarNumero(x.totalVendido)} de ${formatarNumero(x.capacidade)}` : "Sem ingressos"}
                                            </Celula>
                                            <div className="flex w-full items-center gap-3 @min-[44rem]:w-40">
                                                <ProgressBarBase value={x.ocupacao * 100} className="flex-1" progressClassName={x.estado === "esgotada" ? "bg-fg-error-primary" : undefined} />
                                                <span className="w-10 text-right text-sm text-secondary tabular-nums">{formatarPorcento(x.ocupacao)}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <ChevronRight aria-hidden="true" className="hidden size-5 shrink-0 text-fg-quaternary @min-[44rem]:block" />
                                </LinhaDaTabela>
                            );
                        })}
                    </ul>
                )}
                {filtrados.length > 0 && <RodapeDePaginacao {...paginacao} />}
            </CartaoDaTabela>

            <ModalDeConfirmacao
                aberto={pedido?.tipo === "pausar"}
                titulo={`Pausar a venda de ${plural(n, "sessão", "sessões")}?`}
                descricao="Quem já comprou não é afetado. As sessões param de vender até você retomar."
                confirmar="Pausar vendas"
                carregando={gravando}
                onFechar={() => setPedido(null)}
                onConfirmar={() => void executar({ tipo: "pausar" }, `Venda pausada em ${plural(n, "sessão", "sessões")}.`)}
            />
            <ModalDeConfirmacao
                aberto={pedido?.tipo === "restaurar"}
                titulo={`Voltar ${plural(n, "sessão", "sessões")} ao modelo?`}
                descricao="Preço, estoque e venda ajustados nelas voltam aos do modelo. O estoque nunca fica abaixo do que já foi vendido. Sessão pausada continua pausada."
                confirmar="Voltar ao modelo"
                carregando={gravando}
                onFechar={() => setPedido(null)}
                onConfirmar={() => void executar({ tipo: "restaurar" }, `${plural(n, "sessão voltou", "sessões voltaram")} ao modelo.`)}
            />
            {(pedido?.tipo === "preco" || pedido?.tipo === "estoque") && (
                <EdicaoDeValor
                    tipo={pedido.tipo}
                    recorrencia={r}
                    quantidade={n}
                    gravando={gravando}
                    onFechar={() => setPedido(null)}
                    onConfirmar={(ingressos, valor) =>
                        void executar(
                            { tipo: pedido.tipo, ingressos, valor },
                            pedido.tipo === "preco" ? `Preço alterado em ${plural(n, "sessão", "sessões")}.` : `Estoque alterado em ${plural(n, "sessão", "sessões")}.`,
                        )
                    }
                />
            )}
        </div>
    );
}

/** Preço ou estoque para várias sessões: quais ingressos e o valor novo. */
function EdicaoDeValor({
    tipo,
    recorrencia: r,
    quantidade,
    gravando,
    onFechar,
    onConfirmar,
}: {
    tipo: "preco" | "estoque";
    recorrencia: Recorrencia;
    quantidade: number;
    gravando: boolean;
    onFechar: () => void;
    onConfirmar: (ingressos: string[], valor: number) => void;
}) {
    const ingressos = ingressosDoModelo(r.modelo);
    const [escolhidos, setEscolhidos] = useState<Set<string>>(() => new Set(ingressos.length === 1 ? [ingressos[0].id] : []));
    const [valor, setValor] = useState<number | undefined>(undefined);
    const [tentou, setTentou] = useState(false);
    const erroIngressos = !escolhidos.size ? "Escolha ao menos um ingresso." : undefined;
    const erroValor = valor === undefined || (tipo === "estoque" && valor < 1) ? (tipo === "preco" ? "Informe o preço." : "Informe o estoque, de ao menos 1.") : undefined;

    return (
        <ModalDeConfirmacao
            aberto
            titulo={tipo === "preco" ? `Alterar o preço em ${plural(quantidade, "sessão", "sessões")}` : `Alterar o estoque em ${plural(quantidade, "sessão", "sessões")}`}
            confirmar="Aplicar"
            carregando={gravando}
            onFechar={onFechar}
            onConfirmar={() => {
                setTentou(true);
                if (erroIngressos || erroValor) return;
                onConfirmar([...escolhidos], valor!);
            }}
            descricao={
                <div className="flex flex-col gap-5 pt-2">
                    <fieldset className="flex flex-col gap-3">
                        <legend className="mb-3 text-sm font-medium text-secondary">Ingressos</legend>
                        {r.modelo.map((g) => (
                            <div key={g.id} className="flex flex-col gap-3">
                            {r.modelo.length > 1 && <span className="text-sm text-tertiary">{g.nome}</span>}
                            {g.ingressos.map((t) => (
                                <Checkbox
                                    key={t.id}
                                    label={t.nome}
                                    isSelected={escolhidos.has(t.id)}
                                    onChange={(on) =>
                                        setEscolhidos((s) => {
                                            const n = new Set(s);
                                            if (on) n.add(t.id);
                                            else n.delete(t.id);
                                            return n;
                                        })
                                    }
                                />
                            ))}
                            </div>
                        ))}
                        {tentou && erroIngressos && <p className="text-sm text-error-primary">{erroIngressos}</p>}
                    </fieldset>
                    {tipo === "preco" ? (
                        <CampoPreco label="Preço novo" opcional valor={valor} onChange={setValor} isRequired isInvalid={tentou && !!erroValor} hint={tentou ? erroValor : "Vale para as próximas vendas; quem já comprou paga o que pagou."} />
                    ) : (
                        <CampoNumero
                            label="Estoque novo por sessão"
                            isRequired
                            vazio
                            minimo={0}
                            valor={valor}
                            onChange={setValor}
                            isInvalid={tentou && !!erroValor}
                            hint={tentou && erroValor ? erroValor : "Onde já vendeu mais que isso, o estoque fica igual ao vendido."}
                        />
                    )}
                </div>
            }
        />
    );
}
