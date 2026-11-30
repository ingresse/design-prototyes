/* Prévia da planilha em abas (Sessões · Grupos · Ingressos · Lotes), no formato da ferramenta que a operação
   já usa: contagem em cada aba, tabela com a linha da planilha e o status. Linha com aviso fica marcada e a aba ganha um ponto. */

import { useState, type ReactNode } from "react";
import { Tabs } from "@/components/application/tabs/tabs";
import { Badge } from "@/components/base/badges/badges";
import { cx } from "@/utils/cx";
import { brl, diaDaSemana } from "../data/estrutura";
import type { Previa, Problema } from "../data/planilha";

/** Textos da prévia (definidos com o agente de writing). */
export const TXT_PREVIA = {
    abas: { sessoes: "Sessões", grupos: "Grupos", ingressos: "Ingressos", lotes: "Lotes" },
    status: "Status",
    linha: "Linha",
    ok: "OK",
    aviso: "Com aviso",
    todas: "Todas as sessões",
    semData: "Sem data limite",
    col: {
        dataHora: "Data e horário",
        grupo: "Grupo",
        sessao: "Sessão",
        ingresso: "Ingresso",
        lotes: "Lotes",
        lote: "Lote",
        valor: "Valor",
        estoque: "Estoque",
        dataLimite: "Data limite",
    },
};

type Aba = keyof typeof TXT_PREVIA.abas;
interface Linha {
    chave: string;
    /** Linha da planilha (a mesma dos erros e avisos). */
    linha: number;
    /** Título do aviso, mostrado ao passar o mouse no status. */
    aviso: string | null;
    celulas: ReactNode[];
}

export function PreviaEmAbas({ previa, avisos }: { previa: Previa; avisos: Problema[] }) {
    const [aba, setAba] = useState<Aba>("sessoes");
    const T = TXT_PREVIA;
    const sessaoPorNumero = new Map(previa.sessoes.map((s) => [s.numero, s]));
    const temAviso = (abaPlanilha: string, linha: number, coluna?: (c: string) => boolean) =>
        avisos.find((p) => p.aba === abaPlanilha && p.linha === linha && (!coluna || (p.coluna ? coluna(p.coluna) : false)))?.titulo ?? null;
    const grupoAviso = (nome: string) => avisos.find((p) => p.aba === "Grupos" && p.naPlanilha === nome)?.titulo ?? null;

    const dados: Record<Aba, { colunas: Array<{ rotulo: string; direita?: boolean }>; linhas: Linha[] }> = {
        sessoes: {
            colunas: [{ rotulo: T.col.dataHora }],
            linhas: previa.sessoes.map((s) => ({
                chave: `s${s.numero}`,
                linha: s.linha,
                aviso: null,
                celulas: [
                    <>
                        {s.data} às {s.hora} <span className="text-tertiary">({diaDaSemana(s.data)})</span>
                    </>,
                ],
            })),
        },
        grupos: {
            colunas: [{ rotulo: T.col.grupo }, { rotulo: T.col.sessao }],
            linhas: previa.grupos.map((g) => {
                const s = g.sessao !== null ? sessaoPorNumero.get(g.sessao) : null;
                return {
                    chave: `g${g.linha}`,
                    linha: g.linha,
                    aviso: grupoAviso(g.nome),
                    celulas: [g.exibicao, s ? `Sessão ${g.sessao} · ${s.data.slice(0, 5)} às ${s.hora}` : T.todas],
                };
            }),
        },
        ingressos: {
            colunas: [{ rotulo: T.col.grupo }, { rotulo: T.col.ingresso }, { rotulo: T.col.lotes, direita: true }],
            linhas: previa.ingressos.map((i) => ({
                chave: `i${i.linha}`,
                linha: i.linha,
                aviso: temAviso("Ingressos", i.linha),
                celulas: [i.grupo, i.nome, i.lotes.length],
            })),
        },
        lotes: {
            colunas: [
                { rotulo: T.col.grupo },
                { rotulo: T.col.ingresso },
                { rotulo: T.col.lote },
                { rotulo: T.col.valor, direita: true },
                { rotulo: T.col.estoque, direita: true },
                { rotulo: T.col.dataLimite },
            ],
            linhas: previa.ingressos.flatMap((i) =>
                i.lotes.map((l, k) => ({
                    chave: `l${i.linha}-${k}`,
                    linha: i.linha,
                    aviso: temAviso("Ingressos", i.linha, (c) => c.endsWith(`do lote ${k + 1}`)),
                    celulas: [i.grupo, i.nome, l.nome, brl(l.valor), l.estoque.toLocaleString("pt-BR"), l.dataLimite || T.semData],
                })),
            ),
        },
    };

    const atual = dados[aba];
    return (
        <div className="flex flex-col">
            <Tabs selectedKey={aba} onSelectionChange={(k) => setAba(k as Aba)}>
                <Tabs.List type="underline" size="sm" className="border-b border-secondary">
                    {(Object.keys(dados) as Aba[]).map((id) => {
                        const comAviso = dados[id].linhas.some((l) => l.aviso);
                        return (
                            <Tabs.Item key={id} id={id} badge={dados[id].linhas.length.toLocaleString("pt-BR")}>
                                <span className="relative">
                                    {T.abas[id]}
                                    {comAviso && (
                                        <span
                                            aria-label="tem aviso"
                                            className="absolute -top-0.5 -right-2 size-1.5 rounded-full bg-[var(--color-fg-warning-primary)]"
                                        />
                                    )}
                                </span>
                            </Tabs.Item>
                        );
                    })}
                </Tabs.List>
            </Tabs>

            {/* Rola dentro do cartão: com centenas de linhas a página não cresce sem fim. */}
            <div className="max-h-[420px] overflow-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                    <thead className="sticky top-0 z-10 bg-primary text-xs text-tertiary">
                        <tr className="border-b border-secondary">
                            <th className="w-14 px-3 py-2.5 font-semibold">{T.linha}</th>
                            {atual.colunas.map((c) => (
                                <th key={c.rotulo} className={cx("px-3 py-2.5 font-semibold", c.direita && "text-right")}>
                                    {c.rotulo}
                                </th>
                            ))}
                            <th className="sticky right-0 w-28 bg-primary px-3 py-2.5 font-semibold shadow-[-8px_0_8px_-8px_rgb(0_0_0/0.6)]">{T.status}</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border-secondary">
                        {atual.linhas.map((l) => (
                            <tr key={l.chave} className={cx(l.aviso && "bg-warning-primary/30")}>
                                <td className="px-3 py-2.5 text-quaternary tabular-nums">{l.linha}</td>
                                {l.celulas.map((c, k) => (
                                    <td key={k} className={cx("px-3 py-2.5 text-secondary", atual.colunas[k]?.direita && "text-right tabular-nums")}>
                                        {c}
                                    </td>
                                ))}
                                <td
                                    className={cx(
                                        "sticky right-0 px-3 py-2.5 shadow-[-8px_0_8px_-8px_rgb(0_0_0/0.6)]",
                                        l.aviso ? "bg-[color-mix(in_srgb,var(--color-bg-warning-primary)_30%,var(--color-bg-primary))]" : "bg-primary",
                                    )}
                                    title={l.aviso ?? undefined}
                                >
                                    <Badge size="sm" type="pill-color" color={l.aviso ? "warning" : "success"}>
                                        {l.aviso ? T.aviso : T.ok}
                                    </Badge>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
