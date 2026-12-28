import { GradeDeQuadrados, MetricaDoRelatorio, PainelDeMetricas, PainelDoRelatorio } from "../../relatorios/components/visual-dos-relatorios";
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
    return (
        <PainelDeMetricas rotulo="Resumo das vendas de quem vende">
            <MetricaDoRelatorio rotulo="Valor total" valor={moeda(s.bruto)} destaque />
            <MetricaDoRelatorio rotulo="Valor total c/ desconto" valor={moeda(s.receita)} />
            <MetricaDoRelatorio rotulo="Desconto" valor={moeda(Math.max(0, s.bruto - s.receita))} />
            <MetricaDoRelatorio rotulo="Ticket médio" valor={moeda(s.ingressos ? s.receita / s.ingressos : 0)} />
            <MetricaDoRelatorio rotulo="Quantidade de ingressos" valor={numero(s.ingressos)} />
            <MetricaDoRelatorio rotulo="Comissão gerada" valor={moeda(s.comissao)} />
        </PainelDeMetricas>
    );
}

const Bloco = ({ titulo, children }: { titulo: string; children: React.ReactNode }) => (
    <PainelDoRelatorio titulo={titulo}>
        <div className="pt-3">{children}</div>
    </PainelDoRelatorio>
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
                {/* Grade de quadrados no lugar da pizza, como nos outros relatórios (REL-203). */}
                <GradeDeQuadrados className="w-full shrink-0 md:w-64" colunas={10} fatias={fatias.map((f) => ({ id: f.id, nome: f.nome, valor: f.receita, cor: f.cor }))} />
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
