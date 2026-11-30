/* Problemas da planilha, por aba. Cada item diz onde (linha, coluna, célula), o que é e como corrigir.
   O mesmo problema em 3 linhas ou mais vira um item só, para a lista não ficar densa. */

import { motion, useReducedMotion } from "motion/react";
import { Badge } from "@/components/base/badges/badges";
import type { Aba, Problema } from "../data/planilha";

const ORDEM: Aba[] = ["Arquivo", "Sessões", "Grupos", "Ingressos"];

interface Item {
    chave: string;
    problemas: Problema[];
}

function agrupar(lista: Problema[]): Item[] {
    const porChave = new Map<string, Problema[]>();
    for (const p of lista) {
        const chave = `${p.codigo}|${p.titulo}|${p.coluna ?? ""}|${p.comoCorrigir}`;
        porChave.set(chave, [...(porChave.get(chave) ?? []), p]);
    }
    const itens: Item[] = [];
    for (const [chave, ps] of porChave) {
        if (ps.length >= 3) itens.push({ chave, problemas: ps });
        else ps.forEach((p) => itens.push({ chave: p.id, problemas: [p] }));
    }
    return itens.sort((a, b) => (a.problemas[0].linha ?? 0) - (b.problemas[0].linha ?? 0));
}

const listaPt = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} e ${xs.at(-1)}`);

function onde(ps: Problema[]) {
    const p = ps[0];
    const partes: string[] = [];
    const linhas = [...new Set(ps.map((x) => x.linha).filter((l): l is number => !!l))];
    if (linhas.length === 1) partes.push(`Linha ${linhas[0]}`);
    else if (linhas.length > 1)
        partes.push(linhas.length > 6 ? `Linhas ${linhas.slice(0, 5).join(", ")} e mais ${linhas.length - 5}` : `Linhas ${listaPt(linhas.map(String))}`);
    if (p.coluna) partes.push(`Coluna ${p.coluna}`);
    return partes;
}

export function ListaDeProblemas({ problemas, gravidade }: { problemas: Problema[]; gravidade: "erro" | "aviso" }) {
    const reduzir = useReducedMotion();
    const daGravidade = problemas.filter((p) => p.gravidade === gravidade);
    const abas = ORDEM.filter((a) => daGravidade.some((p) => p.aba === a));

    return (
        <div className="flex flex-col gap-6">
            {abas.map((aba) => {
                const itens = agrupar(daGravidade.filter((p) => p.aba === aba));
                const total = daGravidade.filter((p) => p.aba === aba).length;
                return (
                    <section key={aba} aria-label={aba === "Arquivo" ? "Arquivo" : `Aba ${aba}`} className="flex flex-col gap-3">
                        <h3 className="flex items-center gap-2 text-sm font-semibold text-primary">
                            {aba === "Arquivo" ? "Arquivo" : `Aba ${aba}`}
                            <Badge size="sm" type="pill-color" color={gravidade === "erro" ? "error" : "warning"}>
                                {gravidade === "erro" ? (total === 1 ? "1 erro" : `${total} erros`) : total === 1 ? "1 aviso" : `${total} avisos`}
                            </Badge>
                        </h3>
                        <ul className="flex flex-col divide-y divide-border-secondary overflow-hidden rounded-xl ring-1 ring-border-secondary">
                            {itens.map((item, k) => {
                                const p = item.problemas[0];
                                const exemplos = [...new Set(item.problemas.map((x) => x.naPlanilha).filter(Boolean))] as string[];
                                const celulas = item.problemas.map((x) => x.celula).filter(Boolean) as string[];
                                return (
                                    <motion.li
                                        key={item.chave}
                                        initial={reduzir ? false : { opacity: 0, y: 4 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.2, delay: Math.min(k, 8) * 0.03 }}
                                        className="flex flex-col gap-1 bg-primary px-4 py-3.5"
                                    >
                                        {onde(item.problemas).length > 0 && (
                                            <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-tertiary">
                                                {onde(item.problemas).map((t, i) => (
                                                    <span key={t} className="flex items-center gap-1.5">
                                                        {i > 0 && <span aria-hidden="true">·</span>}
                                                        {t}
                                                    </span>
                                                ))}
                                                {celulas.length > 0 && celulas.length <= 3 && (
                                                    <>
                                                        <span aria-hidden="true">·</span>
                                                        <span>
                                                            {celulas.length === 1 ? "Célula" : "Células"} <span className="font-mono">{listaPt(celulas)}</span>
                                                        </span>
                                                    </>
                                                )}
                                            </p>
                                        )}
                                        <p className="text-sm font-semibold text-primary">{p.titulo}</p>
                                        <p className="text-sm text-tertiary">{p.comoCorrigir}</p>
                                        {exemplos.length > 0 && (
                                            <p className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-tertiary">
                                                Na planilha:
                                                {exemplos.slice(0, 3).map((e) => (
                                                    <span
                                                        key={e}
                                                        className="rounded-md bg-secondary px-1.5 py-0.5 font-mono text-xs text-secondary ring-1 ring-border-secondary"
                                                    >
                                                        {e}
                                                    </span>
                                                ))}
                                                {exemplos.length > 3 && <span>e mais {exemplos.length - 3}</span>}
                                            </p>
                                        )}
                                    </motion.li>
                                );
                            })}
                        </ul>
                    </section>
                );
            })}
        </div>
    );
}
