import { Link, useSearchParams } from "react-router";
import { Download01, SearchLg } from "@untitledui/icons";
import { toast } from "sonner";
import { EmptyState } from "@/components/application/empty-state/empty-state";
import { ButtonGroup, ButtonGroupItem } from "@/components/base/button-group/button-group";
import { Button } from "@/components/base/buttons/button";
import { cx } from "@/utils/cx";
import { COR_DA_PARTE, COR_DO_NEGATIVO, Secao } from "../../components/financas/cascata";
import {
    GRUPO_DA_ENTRADA,
    HOJE,
    ROTULO_DA_ENTRADA,
    entradasDoCalendario,
    repassesAgendados,
    totalizar,
    type Entrada,
    type GrupoDeEntrada,
} from "../../components/financas/dados";
import { baixarCsv, dataDoCsv } from "../../components/financas/csv";
import { AvisoDeBloqueio, Carregando, ErroAoCarregar, TelaFinal } from "../../components/financas/estados";
import { dataComDia, dataCurta, reais } from "../../components/financas/formato";
import { CabecalhoDaPagina, FinancasShell, useCenario, useEventosEscolhidos } from "../../components/financas/shell";

/*
 * Calendário de liberações, aba "Calendário" de Finanças. Refeito em 02/12/2026 pela referência do time financeiro.
 * Pergunta que responde: quando o meu saldo fica disponível, e quanto vou poder sacar até um dia?
 * De cima para baixo:
 *  - "Quando seu saldo fica disponível": Disponível hoje, Disponível até o dia escolhido e Saldo total;
 *  - à esquerda, "Filtrar por data": sempre 12 meses (do mês de hoje em diante), cada um com o total, e o
 *    calendário do mês escolhido. Só os dias com liberação são clicáveis; um clique escolhe o dia, dois
 *    cliques escolhem um período;
 *  - à direita, "Próximas liberações": a lista do mês, do dia ou do período escolhido, com filtro por tipo.
 * O estado fica na URL: `?mes=AAAA-MM`, `?dia=`, `?fim=`, `?tipo=`.
 */

const BASE = "/payout/financas-eventos";

type Filtro = "todos" | GrupoDeEntrada;
/** Os tipos na ordem do passo 2 de "Entenda seu saldo disponível". */
const GRUPOS: Array<{ id: GrupoDeEntrada; rotulo: string; naUrl: string }> = [
    { id: "processamento", rotulo: "Em processamento", naUrl: "processamento" },
    { id: "aLiberar", rotulo: "Antecipável", naUrl: "antecipavel" },
    { id: "retido", rotulo: "A liberar", naUrl: "retido" },
];

const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const DIAS_DA_SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const nomeDoMes = (mes: string) => `${MESES[Number(mes.slice(5, 7)) - 1]} de ${mes.slice(0, 4)}`;
const mesCurto = (mes: string) => `${MESES[Number(mes.slice(5, 7)) - 1].slice(0, 3)} ${mes.slice(0, 4)}`;
const quantos = (n: number, um: string, varios: string) => (n === 1 ? `1 ${um}` : `${n} ${varios}`);
const doisDigitos = (n: number) => String(n).padStart(2, "0");
const ponto = (grupo: GrupoDeEntrada) => <span aria-hidden="true" className={cx("size-2 shrink-0 rounded-full", COR_DA_PARTE[grupo])} />;

/** Os 12 meses da lateral: do mês de hoje em diante. */
const DOZE_MESES = Array.from({ length: 12 }, (_, i) => {
    const m = Number(HOJE.slice(5, 7)) - 1 + i;
    return `${Number(HOJE.slice(0, 4)) + Math.floor(m / 12)}-${doisDigitos((m % 12) + 1)}`;
});
const diasNoMes = (mes: string) => new Date(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)), 0).getDate();
const somar = (itens: Entrada[]) => itens.reduce((s, i) => s + i.valor, 0);

/* ---------------- topo: quando seu saldo fica disponível ---------------- */

const Cartao = ({ rotulo, valor, apoio, tom = "neutro" }: { rotulo: string; valor: number; apoio: string; tom?: "verde" | "vermelho" | "neutro" | "apagado" }) => (
    <div
        className={cx(
            "flex min-w-0 flex-1 flex-col gap-2 rounded-xl p-4 ring-1 ring-inset @6xl:p-5",
            tom === "verde" && "bg-success-primary ring-utility-green-200",
            tom === "vermelho" && "bg-error-primary ring-error_subtle",
            tom === "neutro" && "bg-primary ring-primary",
            tom === "apagado" && "bg-secondary ring-secondary",
        )}
    >
        <dt className="text-md font-semibold text-secondary">{rotulo}</dt>
        <dd className={cx("text-display-xs font-semibold whitespace-nowrap tabular-nums @6xl:text-display-sm", valor < 0 ? COR_DO_NEGATIVO : "text-primary")}>{reais(valor)}</dd>
        <dd className="text-sm text-tertiary">{apoio}</dd>
    </div>
);

/* ---------------- lateral: mês e dia ---------------- */

const CLASSE_DO_FOCO = "outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2";

export function FinancasCalendario() {
    const [cenario, setCenario] = useCenario();
    const [params, setParams] = useSearchParams();

    // O filtro de eventos do topo de Finanças vale para a tela inteira.
    const { escolhidos: eventos } = useEventosEscolhidos();
    const totais = totalizar(eventos);
    const bloqueado = cenario === "bloqueado";
    const comCenario = (rota: string) => `${rota}${cenario === "normal" ? "" : `${rota.includes("?") ? "&" : "?"}cenario=${cenario}`}`;
    const entradas = entradasDoCalendario(eventos);
    const comData = entradas.filter((e) => e.data);
    const semData = somar(entradas.filter((e) => !e.data));

    const antecipar = params.get("antecipar");
    const eventoParaAntecipar = eventos.find((e) => e.id === antecipar);
    const mudar = (mudancas: Record<string, string | null>) => {
        const novo = new URLSearchParams(params);
        for (const [chave, valor] of Object.entries(mudancas)) {
            if (valor === null || valor === "") novo.delete(chave);
            else novo.set(chave, valor);
        }
        setParams(novo, { replace: true });
    };

    const tipoNaUrl = params.get("tipo") ?? "";
    const filtro: Filtro = GRUPOS.find((g) => tipoNaUrl.startsWith(g.naUrl))?.id ?? "todos";

    // Mês, dia e período escolhidos. Um dia só vale se tiver liberação e estiver no mês escolhido.
    const mes = DOZE_MESES.includes(params.get("mes") ?? "") ? params.get("mes")! : DOZE_MESES[0];
    const diasComLiberacao = new Map<string, Set<GrupoDeEntrada>>();
    for (const e of comData) {
        if (!diasComLiberacao.has(e.data!)) diasComLiberacao.set(e.data!, new Set());
        diasComLiberacao.get(e.data!)!.add(GRUPO_DA_ENTRADA[e.tipo]);
    }
    const valido = (d: string | null) => (d && d.startsWith(mes) && diasComLiberacao.has(d) ? d : undefined);
    const dia = valido(params.get("dia"));
    const fim = dia ? valido(params.get("fim")) : undefined;
    const ultimoDoMes = `${mes}-${doisDigitos(diasNoMes(mes))}`;
    const de = dia ?? (mes === DOZE_MESES[0] ? HOJE : `${mes}-01`);
    const ate = fim ?? dia ?? ultimoDoMes;
    const escolherDia = (d: string) => {
        if (!dia || fim) mudar({ dia: d, fim: null });
        else if (d === dia) mudar({ dia: null, fim: null });
        else mudar({ dia: d < dia ? d : dia, fim: d < dia ? dia : d });
    };

    // O topo soma tudo o que libera de hoje até o dia escolhido, de todos os tipos.
    const liberaAteLa = somar(comData.filter((e) => e.data! <= ate));
    const totalDoMes = (m: string) => somar(comData.filter((e) => e.data!.startsWith(m)));
    const depoisDosDozeMeses = somar(comData.filter((e) => e.data!.slice(0, 7) > DOZE_MESES[11]));

    const noPeriodo = comData.filter((e) => e.data! >= de && e.data! <= ate);
    const lista = noPeriodo.filter((e) => filtro === "todos" || GRUPO_DA_ENTRADA[e.tipo] === filtro);
    const dias: Array<{ data: string; itens: Entrada[] }> = [];
    for (const e of lista) {
        let grupo = dias.find((d) => d.data === e.data);
        if (!grupo) dias.push((grupo = { data: e.data!, itens: [] }));
        grupo.itens.push(e);
    }
    const periodo = de === ate ? dataComDia(de) : `${dataCurta(de)} a ${dataCurta(ate)}`;
    // Em processamento conta uma liberação por dia, como aparece na lista.
    const linhasNaLista = dias.reduce((s, d) => s + d.itens.filter((i) => i.tipo !== "processamento").length + (d.itens.some((i) => i.tipo === "processamento") ? 1 : 0), 0);
    const subtitulo = `${dia ? periodo : `${nomeDoMes(mes)}, de ${periodo}`} · ${quantos(linhasNaLista, "liberação", "liberações")}`;
    // Saque agendado não é liberação, mas o produtor procura a data dele aqui.
    const saques = repassesAgendados(eventos).filter((a) => a.repasse.data >= de && a.repasse.data <= ate);
    const rotaDoEvento = (id: string) => comCenario(`${BASE}/${id}`);

    const linhasParaBaixar = () => (filtro === "todos" && !dia ? entradas : lista);
    const baixarExcel = () => {
        const linhas = linhasParaBaixar();
        baixarCsv("financas-calendario.csv", [
            ["Data da liberação", "Evento", "Tipo", "Observação", "Valor"],
            ...linhas.map((e) => [e.data ? dataDoCsv(e.data) : "Sem data definida", e.evento.nome, ROTULO_DA_ENTRADA[e.tipo], e.nota ?? "", e.valor]),
        ]);
        toast.success(`Calendário baixado com ${quantos(linhas.length, "liberação", "liberações")}.`);
    };

    /** Linhas de um dia: Em processamento junta os eventos em uma linha; os outros tipos, uma linha por evento. */
    const linhasDoDia = (itens: Entrada[]) => {
        const processando = itens.filter((i) => i.tipo === "processamento");
        const outras = itens.filter((i) => i.tipo !== "processamento");
        const classe = "flex items-center gap-4 px-6 py-3";
        return (
            <>
                {processando.length > 1 && (
                    <li className={classe}>
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                            <span className="text-sm font-semibold text-primary">{processando.length} eventos</span>
                            <span className="flex items-center gap-1.5 text-sm text-tertiary">{ponto("processamento")}Em processamento</span>
                        </span>
                        <span className="text-md font-semibold whitespace-nowrap text-primary tabular-nums">{reais(somar(processando))}</span>
                    </li>
                )}
                {[...(processando.length === 1 ? processando : []), ...outras].map((e) => (
                    <li key={`${e.evento.id}-${e.tipo}-${e.valor}`}>
                        <Link to={rotaDoEvento(e.evento.id)} className={cx(classe, "transition duration-100 ease-linear hover:bg-primary_hover focus-visible:-outline-offset-2", CLASSE_DO_FOCO)}>
                            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                                <span className="truncate text-sm font-semibold text-primary">{e.evento.nome}</span>
                                <span className="flex items-center gap-1.5 text-sm text-tertiary">
                                    {ponto(GRUPO_DA_ENTRADA[e.tipo])}
                                    <span className="truncate">
                                        {GRUPOS.find((g) => g.id === GRUPO_DA_ENTRADA[e.tipo])!.rotulo}
                                        {GRUPO_DA_ENTRADA[e.tipo] === "retido" && ` · ${ROTULO_DA_ENTRADA[e.tipo]}`}
                                        {e.tipo === "retidoSeguranca" && e.nota && ` · ${e.nota}`}
                                    </span>
                                </span>
                            </span>
                            <span className="text-md font-semibold whitespace-nowrap text-primary tabular-nums">{reais(e.valor)}</span>
                        </Link>
                    </li>
                ))}
            </>
        );
    };

    const calendarioDoMes = () => {
        const vazios = new Date(`${mes}-01T12:00:00`).getDay();
        const numeros = Array.from({ length: diasNoMes(mes) }, (_, i) => `${mes}-${doisDigitos(i + 1)}`);
        return (
            <div role="group" aria-label={`Dias de ${nomeDoMes(mes)}`} className="grid grid-cols-7 gap-1.5">
                {DIAS_DA_SEMANA.map((d) => (
                    <span key={d} aria-hidden="true" className="pb-1 text-center text-xs font-medium text-tertiary">
                        {d}
                    </span>
                ))}
                {Array.from({ length: vazios }, (_, i) => (
                    <span key={`vazio-${i}`} />
                ))}
                {numeros.map((d) => {
                    const grupos = diasComLiberacao.get(d);
                    const ponta = d === dia || d === fim;
                    const noMeio = Boolean(dia && fim && d > dia && d < fim);
                    const numero = Number(d.slice(8));
                    if (!grupos)
                        return (
                            <span key={d} className={cx("flex h-11 flex-col items-center justify-center rounded-lg text-sm tabular-nums", noMeio ? "bg-secondary text-secondary" : "text-quaternary")}>
                                {numero}
                            </span>
                        );
                    const total = somar(comData.filter((e) => e.data === d));
                    return (
                        <button
                            key={d}
                            type="button"
                            aria-pressed={ponta}
                            aria-label={`${dataComDia(d)}${d === HOJE ? ", hoje" : ""}: ${reais(total)} em liberações`}
                            onClick={() => escolherDia(d)}
                            className={cx(
                                "flex h-11 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg text-sm font-semibold tabular-nums ring-1 transition duration-100 ease-linear ring-inset",
                                CLASSE_DO_FOCO,
                                ponta ? "bg-brand-solid text-white ring-transparent hover:bg-brand-solid_hover" : noMeio ? "bg-secondary text-primary ring-primary hover:bg-secondary_hover" : "bg-primary text-primary ring-primary hover:bg-primary_hover",
                            )}
                        >
                            {numero}
                            <span className="flex gap-0.5">
                                {GRUPOS.filter((g) => grupos.has(g.id)).map((g) => (
                                    <span key={g.id} className={cx("size-1.5 rounded-full", ponta ? "bg-fg-white" : COR_DA_PARTE[g.id])} />
                                ))}
                            </span>
                        </button>
                    );
                })}
            </div>
        );
    };

    const conteudo = () => {
        if (antecipar) return <TelaFinal acao="antecipar" evento={eventoParaAntecipar?.nome} valor={eventoParaAntecipar?.aLiberar ?? totais.aLiberar} aoVoltar={() => mudar({ antecipar: null })} />;
        if (cenario === "carregando") return <Carregando variante="lista" />;
        if (cenario === "erro") return <ErroAoCarregar aoTentar={() => setCenario("normal")} />;
        return (
            <>
                {bloqueado && <AvisoDeBloqueio />}

                <Secao titulo="Quando seu saldo fica disponível">
                    <div className="flex flex-col gap-4 px-6 py-5">
                        <p className="text-sm text-tertiary">Escolha um dia no calendário para ver quanto você poderá sacar até lá.</p>
                        <dl className="flex items-stretch gap-4">
                            <Cartao
                                rotulo="Disponível para saque hoje"
                                valor={totais.disponivel}
                                tom={totais.disponivel > 0 ? "verde" : totais.disponivel < 0 ? "vermelho" : "neutro"}
                                apoio={bloqueado ? "Saques pausados até a confirmação da conta" : totais.disponivel > 0 ? "Pronto para saque" : totais.disponivel < 0 ? "Negativo: sai das próximas liberações" : "Nada disponível agora"}
                            />
                            <Cartao rotulo={`Disponível para saque até ${dataCurta(ate)}`} valor={totais.disponivel + liberaAteLa} apoio={`${reais(totais.disponivel)} de hoje + ${reais(liberaAteLa)} que libera até lá`} />
                            <Cartao rotulo="Saldo total" valor={totais.disponivel + somar(entradas)} tom="apagado" apoio="Disponível + a liberar" />
                        </dl>
                    </div>
                    {totais.aLiberar > 0 && (
                        <div className="flex items-center justify-between gap-4 border-t border-secondary px-6 py-3">
                            <span className="flex items-center gap-2 text-sm text-secondary">
                                {ponto("aLiberar")}
                                <span>
                                    Você pode antecipar <span className="font-semibold text-primary tabular-nums">{reais(totais.aLiberar)}</span>
                                </span>
                            </span>
                            <Button size="sm" color="secondary" isDisabled={bloqueado} onClick={() => mudar({ antecipar: "todos" })}>
                                Antecipar
                            </Button>
                        </div>
                    )}
                </Secao>

                {entradas.length === 0 ? (
                    <Secao titulo="Próximas liberações">
                        <div className="flex justify-center px-6 py-16">
                            <EmptyState size="sm">
                                <EmptyState.Header>
                                    <EmptyState.FeaturedIcon icon={SearchLg} color="gray" theme="modern" />
                                </EmptyState.Header>
                                <EmptyState.Content>
                                    <EmptyState.Title>Nenhuma liberação prevista</EmptyState.Title>
                                    <EmptyState.Description>Quando um evento começar a vender, as datas aparecem aqui.</EmptyState.Description>
                                </EmptyState.Content>
                            </EmptyState>
                        </div>
                    </Secao>
                ) : (
                    <div className="flex items-start gap-6">
                        <Secao titulo="Filtrar por data" className="w-md shrink-0">
                            <div className="flex flex-col gap-5 px-6 py-5">
                                <div className="flex flex-col gap-2">
                                    <span id="rotulo-dos-meses" className="text-sm font-semibold text-secondary">
                                        Mês
                                    </span>
                                    <div role="group" aria-labelledby="rotulo-dos-meses" className="grid grid-cols-3 gap-2">
                                        {DOZE_MESES.map((m) => (
                                            <button
                                                key={m}
                                                type="button"
                                                aria-pressed={m === mes}
                                                aria-label={`${nomeDoMes(m)}: ${reais(totalDoMes(m))} em liberações`}
                                                onClick={() => mudar({ mes: m === DOZE_MESES[0] ? null : m, dia: null, fim: null })}
                                                className={cx(
                                                    "flex min-w-0 cursor-pointer flex-col gap-0.5 rounded-lg px-3 py-2.5 text-left ring-inset transition duration-100 ease-linear",
                                                    CLASSE_DO_FOCO,
                                                    m === mes ? "bg-secondary ring-2 ring-brand" : "bg-primary ring-1 ring-primary hover:bg-primary_hover",
                                                )}
                                            >
                                                <span className={cx("text-xs font-medium", m === mes ? "text-primary" : "text-tertiary")}>{mesCurto(m)}</span>
                                                <span className={cx("text-sm font-semibold whitespace-nowrap tabular-nums", totalDoMes(m) ? "text-primary" : "text-quaternary")}>{reais(totalDoMes(m))}</span>
                                            </button>
                                        ))}
                                    </div>
                                    {(semData > 0 || depoisDosDozeMeses > 0) && (
                                        <p className="text-xs text-tertiary">
                                            {[semData > 0 && `${reais(semData)} sem data definida (Pix parcelado)`, depoisDosDozeMeses > 0 && `${reais(depoisDosDozeMeses)} depois de ${mesCurto(DOZE_MESES[11])}`].filter(Boolean).join(" e ")} não aparecem nos meses.
                                        </p>
                                    )}
                                </div>
                                <div className="flex flex-col gap-2">
                                    <div className="flex min-h-5 items-center justify-between gap-2">
                                        <span className="text-sm font-semibold text-secondary">Dia ou período · {nomeDoMes(mes)}</span>
                                        {dia && (
                                            <Button size="sm" color="link-gray" onClick={() => mudar({ dia: null, fim: null })}>
                                                Limpar datas
                                            </Button>
                                        )}
                                    </div>
                                    {calendarioDoMes()}
                                    <p className="text-xs text-tertiary">Clique em um dia para ver as liberações dele, ou em dois dias para escolher um período. Só os dias com liberação são clicáveis.</p>
                                </div>
                            </div>
                        </Secao>

                        <Secao
                            titulo="Próximas liberações"
                            className="min-w-0 flex-1"
                        >
                            <div className="flex flex-col gap-3 border-b border-secondary px-6 py-4">
                                <p className="text-sm text-tertiary">{subtitulo}</p>
                                <ButtonGroup
                                    size="sm"
                                    aria-label="Filtrar por tipo de liberação"
                                    selectedKeys={new Set([filtro])}
                                    disallowEmptySelection
                                    onSelectionChange={(chaves) => {
                                        const escolhido = [...chaves][0];
                                        if (escolhido) mudar({ tipo: GRUPOS.find((g) => g.id === escolhido)?.naUrl ?? null });
                                    }}
                                >
                                    <ButtonGroupItem id="todos">Todos</ButtonGroupItem>
                                    {GRUPOS.map((g) => (
                                        <ButtonGroupItem key={g.id} id={g.id}>
                                            <span className="flex items-center gap-1.5">
                                                {ponto(g.id)}
                                                {g.rotulo}
                                            </span>
                                        </ButtonGroupItem>
                                    ))}
                                </ButtonGroup>
                            </div>
                            {lista.length === 0 ? (
                                <p className="px-6 py-10 text-center text-sm text-tertiary">
                                    {noPeriodo.length === 0 ? `Nenhuma liberação em ${nomeDoMes(mes).toLowerCase()}.` : "Nenhuma liberação desse tipo no período."}
                                </p>
                            ) : (
                                <>
                                    {dias.map(({ data, itens }) => (
                                        <section key={data} aria-label={dataComDia(data)}>
                                            <h3 className="flex items-center justify-between gap-4 border-b border-secondary bg-secondary px-6 py-2 text-sm font-semibold text-secondary">
                                                <span>
                                                    {dataComDia(data)}
                                                    {data === HOJE && " · hoje"}
                                                </span>
                                                <span className="tabular-nums">{reais(somar(itens))}</span>
                                            </h3>
                                            <ul className="flex flex-col divide-y divide-secondary border-b border-secondary">{linhasDoDia(itens)}</ul>
                                        </section>
                                    ))}
                                    <p className="flex items-center justify-between gap-4 px-6 py-4">
                                        <span className="text-sm text-tertiary">{dia ? "Total do período" : `Total de ${nomeDoMes(mes).toLowerCase()}`}</span>
                                        <span className="text-xl font-semibold whitespace-nowrap text-primary tabular-nums">{reais(somar(lista))}</span>
                                    </p>
                                </>
                            )}
                            {saques.map((a) => (
                                <p key={`${a.evento.id}-${a.repasse.data}`} className="flex items-center gap-2 border-t border-secondary px-6 py-3 text-sm text-tertiary">
                                    <span aria-hidden="true" className={cx("size-2 shrink-0 rounded-full", COR_DA_PARTE.agendado)} />
                                    <span>
                                        <span className="font-medium text-secondary">{dataComDia(a.repasse.data)}</span> · Saque agendado de <span className="font-semibold text-primary tabular-nums">{reais(a.repasse.valor)}</span> cai na conta{" "}
                                        {a.repasse.conta.replace("Conta de terceiro · ", "")}. Não é uma liberação: o valor já saiu do seu saldo disponível para saque.
                                    </span>
                                </p>
                            ))}
                        </Secao>
                    </div>
                )}
            </>
        );
    };

    return (
        <FinancasShell jornada="Jornada · Eventos como pastas">
            <CabecalhoDaPagina
                titulo="Finanças"
                aba={antecipar ? undefined : "calendario"}
                acoes={
                    !antecipar &&
                    cenario !== "carregando" &&
                    cenario !== "erro" &&
                    entradas.length > 0 && (
                        <>
                            <Button size="md" color="secondary" iconLeading={Download01} onClick={() => toast(`Aqui baixaria o calendário em PDF, com ${quantos(linhasParaBaixar().length, "liberação", "liberações")}.`)}>
                                Baixar PDF
                            </Button>
                            <Button size="md" color="secondary" iconLeading={Download01} onClick={baixarExcel}>
                                Baixar Excel
                            </Button>
                        </>
                    )
                }
            />
            {conteudo()}
        </FinancasShell>
    );
}
