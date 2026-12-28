import { CoinsHand, CoinsStacked01, CurrencyDollarCircle, Package, Receipt, Tag01 } from "@untitledui/icons";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { MetricsIcon03 } from "@/components/application/metrics/metrics";
import { moeda, numero, plural } from "./comuns";

/* ------------------------------------------------------------------ */
/*  Os blocos do relatório de Vendas, aplicados a quem vende (BAS-84). */
/* ------------------------------------------------------------------ */

/** Uma venda paga (cortesia e cancelado ficam de fora). */
export interface VendaDoRelatorio {
    /** Quem vendeu: a pessoa ou o grupo, somado entre eventos. */
    serie: string;
    tipo: "comissarios" | "grupos";
    eventoId: string;
    data: string;
    ingresso: string;
    ingressos: number;
    /** Antes do desconto. */
    bruto: number;
    /** O que foi pago. */
    receita: number;
    comissao: number;
}

export interface Soma {
    ingressos: number;
    bruto: number;
    receita: number;
    comissao: number;
}

export const somar = (vendas: VendaDoRelatorio[]): Soma =>
    vendas.reduce((s, v) => ({ ingressos: s.ingressos + v.ingressos, bruto: s.bruto + v.bruto, receita: s.receita + v.receita, comissao: s.comissao + v.comissao }), { ingressos: 0, bruto: 0, receita: 0, comissao: 0 });

export function CartoesDeVendas({ vendas }: { vendas: VendaDoRelatorio[] }) {
    const s = somar(vendas);
    const classe = "flex-1 [&_p+div]:hidden";
    const cartoes = [
        { icon: CurrencyDollarCircle, title: moeda(s.bruto), subtitle: "Valor total" },
        { icon: CoinsStacked01, title: moeda(s.receita), subtitle: "Valor total c/ desconto" },
        { icon: Tag01, title: moeda(Math.max(0, s.bruto - s.receita)), subtitle: "Desconto" },
        { icon: Receipt, title: moeda(s.ingressos ? s.receita / s.ingressos : 0), subtitle: "Ticket médio" },
        { icon: Package, title: numero(s.ingressos), subtitle: "Quantidade de ingressos" },
        { icon: CoinsHand, title: moeda(s.comissao), subtitle: "Comissão gerada" },
    ];
    return (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {cartoes.map((c) => (
                <MetricsIcon03 key={c.subtitle} {...c} change={null} changeTrend="positive" actions={false} className={classe} />
            ))}
        </div>
    );
}

const Bloco = ({ titulo, children }: { titulo: string; children: React.ReactNode }) => (
    <section className="overflow-clip rounded-xl bg-primary ring-1 ring-secondary">
        <header className="border-b border-secondary px-4 py-4">
            <h3 className="text-md font-semibold text-primary">{titulo}</h3>
        </header>
        {children}
    </section>
);

const Valor = ({ rotulo, valor }: { rotulo: string; valor: string }) => (
    <div className="flex min-w-32 flex-col gap-0.5">
        <span className="text-sm text-tertiary">{rotulo}</span>
        <span className="text-sm font-medium text-primary tabular-nums">{valor}</span>
    </div>
);

export function MixDeReceita({ vendas }: { vendas: VendaDoRelatorio[] }) {
    const total = somar(vendas).receita || 1;
    const fatias = (
        [
            { id: "comissarios", nome: "Comissários", cor: "#257de0" },
            { id: "grupos", nome: "Venda para grupos", cor: "#f47230" },
        ] as const
    ).map((t) => ({ ...t, ...somar(vendas.filter((v) => v.tipo === t.id)) }));
    return (
        <Bloco titulo="Mix de receita">
            <div className="flex flex-col gap-6 px-4 py-5 md:flex-row md:items-center md:gap-8 md:px-5">
                <div className="size-40 shrink-0 self-center" aria-hidden="true">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie data={fatias} dataKey="receita" innerRadius="65%" outerRadius="100%" paddingAngle={2} startAngle={90} endAngle={-270} stroke="none" isAnimationActive={false}>
                                {fatias.map((f) => (
                                    <Cell key={f.id} fill={f.cor} />
                                ))}
                            </Pie>
                        </PieChart>
                    </ResponsiveContainer>
                </div>
                <ul className="flex w-full flex-1 flex-col divide-y divide-secondary">
                    {fatias.map((f) => (
                        <li key={f.id} className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 lg:flex-row lg:items-center">
                            <div className="flex min-w-0 items-center gap-3 lg:flex-1">
                                <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: f.cor }} />
                                <div className="flex flex-col">
                                    <span className="text-sm font-semibold text-primary">{f.nome}</span>
                                    <span className="text-sm text-tertiary">{Math.round((f.receita / total) * 100)}% do total</span>
                                </div>
                            </div>
                            <div className="flex flex-wrap gap-4">
                                <Valor rotulo="Quantidade" valor={numero(f.ingressos)} />
                                <Valor rotulo="Valor total bruto" valor={moeda(f.bruto)} />
                                <Valor rotulo="Desconto" valor={moeda(f.bruto - f.receita)} />
                                <Valor rotulo="Valor total c/ desconto" valor={moeda(f.receita)} />
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        </Bloco>
    );
}

export function VendasPorIngresso({ vendas }: { vendas: VendaDoRelatorio[] }) {
    const linhas = [...new Set(vendas.map((v) => v.ingresso))].map((ingresso) => ({ ingresso, ...somar(vendas.filter((v) => v.ingresso === ingresso)) })).sort((a, b) => b.receita - a.receita);
    const num = "px-4 py-3 text-right whitespace-nowrap tabular-nums";
    return (
        <Bloco titulo="Vendas por ingresso">
            <table className="w-full text-left text-sm text-tertiary">
                <thead>
                    <tr className="border-b border-secondary bg-secondary font-semibold">
                        <th className="px-4 py-3">Ingresso</th>
                        <th className={num}>Quantidade</th>
                        <th className={`${num} hidden lg:table-cell`}>Valor total bruto</th>
                        <th className={`${num} hidden lg:table-cell`}>Desconto</th>
                        <th className={num}>Valor total c/ desconto</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-secondary">
                    {linhas.map((l) => (
                        <tr key={l.ingresso}>
                            <td className="px-4 py-3 font-medium text-primary">{l.ingresso}</td>
                            <td className={num}>{plural(l.ingressos, "ingresso", "ingressos")}</td>
                            <td className={`${num} hidden lg:table-cell`}>{moeda(l.bruto)}</td>
                            <td className={`${num} hidden lg:table-cell`}>{moeda(l.bruto - l.receita)}</td>
                            <td className={`${num} font-medium text-primary`}>{moeda(l.receita)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </Bloco>
    );
}
