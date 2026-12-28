import { useState } from "react";
import { XClose } from "@untitledui/icons";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ButtonGroup, ButtonGroupItem } from "@/components/base/button-group/button-group";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Select } from "@/components/base/select/select";
import { cx } from "@/utils/cx";
import { somar, type Soma, type VendaDoRelatorio } from "./relatorio-vendas";
import { moeda, numero } from "./comuns";

/* ------------------------------------------------------------------ */
/*  Comparativos de quem vende (BAS-85): eventos ou comissários, lado  */
/*  a lado, na organização ou a partir do evento em contexto. Mesma    */
/*  leitura do relatório Comparativos: até 4, o primeiro é a base.     */
/* ------------------------------------------------------------------ */

const MAXIMO = 4;
const CORES = ["#257de0", "#f47230", "#00a888", "#d28e05"];
const TRACOS = ["0", "7 4", "2 3", "11 4"];

type Assunto = "eventos" | "quem";
type Metrica = "receita" | "ingressos" | "comissao";

const METRICAS: { id: Metrica; label: string }[] = [
    { id: "receita", label: "Receita" },
    { id: "ingressos", label: "Ingressos" },
    { id: "comissao", label: "Comissão" },
];
const formatar = (m: Metrica, v: number) => (m === "ingressos" ? numero(v) : moeda(v));

const LINHAS: { rotulo: string; valor: (s: Soma, quem: number) => number; dinheiro?: boolean; soEventos?: boolean }[] = [
    { rotulo: "Valor total", valor: (s) => s.bruto, dinheiro: true },
    { rotulo: "Desconto", valor: (s) => s.bruto - s.receita, dinheiro: true },
    { rotulo: "Valor total c/ desconto", valor: (s) => s.receita, dinheiro: true },
    { rotulo: "Ingressos vendidos", valor: (s) => s.ingressos },
    { rotulo: "Ticket médio", valor: (s) => (s.ingressos ? s.receita / s.ingressos : 0), dinheiro: true },
    { rotulo: "Comissão gerada", valor: (s) => s.comissao, dinheiro: true },
    { rotulo: "Quem vendeu", valor: (_, quem) => quem, soEventos: true },
];

const UM_DIA = 86_400_000;
const meioDia = (iso: string) => {
    const d = new Date(iso);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12).getTime();
};

interface Opcao {
    id: string;
    label: string;
}

export function ComparativosDeVendas({
    vendas,
    eventos,
    nomes,
    eventoAtualId,
}: {
    /** Já no período escolhido; de todos os eventos da organização. */
    vendas: VendaDoRelatorio[];
    eventos: { id: string; nome: string; data?: string }[];
    /** Nome de cada série de `vendas`. */
    nomes: Map<string, string>;
    /** Preenchido no nível do evento: ele é a base entre eventos e o recorte entre comissários. */
    eventoAtualId?: string;
}) {
    const [assunto, setAssunto] = useState<Assunto>(eventoAtualId ? "quem" : "eventos");
    const [metrica, setMetrica] = useState<Metrica>("receita");
    const [escolha, setEscolha] = useState<Partial<Record<Assunto, string[]>>>({});

    const doRecorte = assunto === "quem" && eventoAtualId ? vendas.filter((v) => v.eventoId === eventoAtualId) : vendas;
    const chave = (v: VendaDoRelatorio) => (assunto === "eventos" ? v.eventoId : v.serie);
    const receitaDe = (id: string) => somar(doRecorte.filter((v) => chave(v) === id)).receita;
    const opcoes: Opcao[] = [...new Set([...doRecorte.map(chave), ...(assunto === "eventos" && eventoAtualId ? [eventoAtualId] : [])])]
        .sort((a, b) => receitaDe(b) - receitaDe(a))
        .map((id) => ({ id, label: (assunto === "eventos" ? eventos.find((e) => e.id === id)?.nome : nomes.get(id)) ?? "Sem nome" }));

    const fixo = assunto === "eventos" ? eventoAtualId : undefined;
    const sugestao = [...(fixo ? [fixo] : []), ...opcoes.map((o) => o.id).filter((id) => id !== fixo)].slice(0, 2);
    const ids = (escolha[assunto] ?? sugestao).filter((id) => opcoes.some((o) => o.id === id));
    const mudar = (novos: string[]) => setEscolha((e) => ({ ...e, [assunto]: novos }));

    const itens = ids.map((id, i) => {
        const suas = doRecorte.filter((v) => chave(v) === id);
        return { id, nome: opcoes.find((o) => o.id === id)!.label, cor: CORES[i], traco: TRACOS[i], vendas: suas, soma: somar(suas), quem: new Set(suas.map((v) => v.serie)).size };
    });

    // Eventos se comparam pela distância até a data de cada um; comissários, pelo calendário.
    const posicao = (v: VendaDoRelatorio) => {
        if (assunto === "quem") return meioDia(v.data);
        const data = eventos.find((e) => e.id === v.eventoId)?.data;
        return data ? Math.round((meioDia(v.data) - meioDia(`${data.slice(0, 10)}T12:00`)) / UM_DIA) : 0;
    };
    const pontos = [...new Set(itens.flatMap((i) => i.vendas.map(posicao)))].sort((a, b) => a - b);
    const serie = pontos.map((x) => {
        const linha: Record<string, number> = { x };
        for (const i of itens) {
            // Acumulado; a linha para na última venda de cada um.
            const ultimas = i.vendas.map(posicao);
            if (ultimas.length && x >= Math.min(...ultimas) && x <= Math.max(...ultimas)) linha[i.id] = i.vendas.filter((v) => posicao(v) <= x).reduce((s, v) => s + v[metrica], 0);
        }
        return linha;
    });
    const rotuloX = (x: number) =>
        assunto === "quem" ? new Date(x).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) : x === 0 ? "No dia" : x < 0 ? `${-x} d antes` : `${x} d depois`;

    const livres = opcoes.filter((o) => !ids.includes(o.id));
    const nomeDoAssunto = assunto === "eventos" ? "evento" : "quem vendeu";

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-4 rounded-2xl bg-primary p-4 ring-1 ring-secondary md:p-5">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <ButtonGroup size="sm" aria-label="O que comparar" disallowEmptySelection selectedKeys={[assunto]} onSelectionChange={(k) => setAssunto(String([...k][0]) as Assunto)}>
                        <ButtonGroupItem id="eventos">Eventos</ButtonGroupItem>
                        <ButtonGroupItem id="quem">Comissários e grupos</ButtonGroupItem>
                    </ButtonGroup>
                    <ButtonGroup size="sm" aria-label="Medida do gráfico" disallowEmptySelection selectedKeys={[metrica]} onSelectionChange={(k) => setMetrica(String([...k][0]) as Metrica)}>
                        {METRICAS.map((m) => (
                            <ButtonGroupItem key={m.id} id={m.id}>
                                {m.label}
                            </ButtonGroupItem>
                        ))}
                    </ButtonGroup>
                </div>
                <ul className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
                    {itens.map((i, n) => (
                        <li key={i.id} className="flex min-w-0 items-start gap-3 rounded-lg p-3 ring-1 ring-secondary">
                            <span className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ backgroundColor: i.cor }} />
                            <div className="flex min-w-0 flex-1 flex-col">
                                <span title={i.nome} className="truncate text-sm font-semibold text-primary">{i.nome}</span>
                                <span className="text-xs text-tertiary">{n === 0 ? "Base da comparação" : "Comparado"}</span>
                                <span className="text-lg font-semibold text-primary tabular-nums">{formatar(metrica, i.soma[metrica])}</span>
                            </div>
                            {i.id !== fixo && <ButtonUtility size="xs" color="tertiary" icon={XClose} tooltip={`Tirar ${i.nome}`} onClick={() => mudar(ids.filter((x) => x !== i.id))} />}
                        </li>
                    ))}
                    {itens.length < MAXIMO && livres.length > 0 && (
                        <li className="flex items-center rounded-lg border border-dashed border-secondary p-3">
                            <Select.ComboBox key={ids.join()} shortcut={false} popoverClassName="!w-80" size="sm" aria-label={`Comparar com outro ${nomeDoAssunto}`} placeholder={`Adicionar ${nomeDoAssunto}`} items={livres} onSelectionChange={(k) => k && mudar([...ids, String(k)])}>
                                {(o) => <Select.Item id={o.id}>{o.label}</Select.Item>}
                            </Select.ComboBox>
                        </li>
                    )}
                </ul>
            </div>

            {itens.length < 2 ? (
                <p className="rounded-2xl bg-secondary px-4 py-10 text-center text-sm text-tertiary">
                    {opcoes.length < 2 ? "Não há o que comparar neste período. Mude o período ou o nível do relatório." : "Adicione mais um para comparar."}
                </p>
            ) : (
                <>
                    <section className="flex flex-col gap-4 rounded-2xl bg-primary p-4 ring-1 ring-secondary md:p-5">
                        <div>
                            <h3 className="text-md font-semibold text-primary">{METRICAS.find((m) => m.id === metrica)!.label} acumulada</h3>
                            <p className="text-sm text-tertiary">{assunto === "eventos" ? "Alinhada pela distância até a data de cada evento." : "Por data da venda."}</p>
                        </div>
                        <div className="h-72 w-full" aria-hidden="true">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={serie} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                                    <CartesianGrid vertical={false} stroke="var(--color-border-secondary)" />
                                    <XAxis dataKey="x" type="number" domain={["dataMin", "dataMax"]} tickFormatter={rotuloX} tickLine={false} axisLine={false} minTickGap={24} tick={{ fill: "var(--color-text-tertiary)", fontSize: 12 }} />
                                    <YAxis width={56} tickLine={false} axisLine={false} tick={{ fill: "var(--color-text-tertiary)", fontSize: 12 }} tickFormatter={(v: number) => v.toLocaleString("pt-BR", { notation: "compact" })} />
                                    <Tooltip
                                        content={({ active, label }) => {
                                            const l = serie.find((p) => p.x === Number(label));
                                            if (!active || !l) return null;
                                            return (
                                                <div className="rounded-lg bg-primary-solid px-3 py-2 text-xs text-white shadow-lg">
                                                    <p className="font-semibold">{rotuloX(l.x)}</p>
                                                    {itens.map((i) => i.id in l && (
                                                        <p key={i.id} className="flex items-center gap-2">
                                                            <span className="size-2 rounded-full" style={{ backgroundColor: i.cor }} />
                                                            {i.nome}: {formatar(metrica, l[i.id])}
                                                        </p>
                                                    ))}
                                                </div>
                                            );
                                        }}
                                    />
                                    {itens.map((i) => (
                                        <Line key={i.id} dataKey={i.id} type="stepAfter" stroke={i.cor} strokeDasharray={i.traco} strokeWidth={2} dot={false} connectNulls isAnimationActive={false} />
                                    ))}
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </section>

                    <section className="overflow-x-auto rounded-2xl bg-primary ring-1 ring-secondary">
                        <h3 className="px-4 py-4 text-md font-semibold text-primary">Os números</h3>
                        <table className="w-full text-left text-sm">
                            <thead>
                                <tr className="border-y border-secondary bg-secondary text-tertiary">
                                    <th className="px-4 py-3 font-semibold">Indicador</th>
                                    {itens.map((i) => (
                                        <th key={i.id} className="min-w-40 px-4 py-3 text-right font-semibold">
                                            {i.nome}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-secondary">
                                {LINHAS.filter((l) => assunto === "eventos" || !l.soEventos).map((l) => (
                                    <tr key={l.rotulo}>
                                        <th className="px-4 py-3 font-medium text-tertiary">{l.rotulo}</th>
                                        {itens.map((i, n) => {
                                            const v = l.valor(i.soma, i.quem);
                                            const base = l.valor(itens[0].soma, itens[0].quem);
                                            const variacao = n > 0 && base ? Math.round(((v - base) / base) * 100) : null;
                                            return (
                                                <td key={i.id} className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                                                    <span className="block font-medium text-primary">{l.dinheiro ? moeda(v) : numero(v)}</span>
                                                    {variacao !== null && (
                                                        <span className={cx("text-xs", variacao === 0 ? "text-tertiary" : variacao > 0 ? "text-success-primary" : "text-error-primary")}>
                                                            {variacao > 0 ? "+" : ""}
                                                            {variacao}% sobre a base
                                                        </span>
                                                    )}
                                                </td>
                                            );
                                        })}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </section>
                </>
            )}
        </div>
    );
}
