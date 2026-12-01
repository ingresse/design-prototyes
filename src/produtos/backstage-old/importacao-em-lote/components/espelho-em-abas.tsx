/* Espelho da planilha em 4 abas, na ordem da estrutura (Sessões → Grupos → Ingressos → Lotes), como a ferramenta
   que a operação já usa: contagem em cada aba, uma tabela por aba na largura toda, com a linha da planilha e o status.
   Linha com aviso fica marcada e a aba ganha um ponto. Colunas opcionais só aparecem se vierem preenchidas. */

import { useState, type ReactNode } from "react";
import { AlertCircle } from "@untitledui/icons";
import { Tabs } from "@/components/application/tabs/tabs";
import { FeaturedIcon } from "@/components/foundations/featured-icon/featured-icon";
import { Badge } from "@/components/base/badges/badges";
import { cx } from "@/utils/cx";
import { brl, diaDaSemana } from "../data/estrutura";
import type { Previa, Problema } from "../data/planilha";

/** Textos do espelho (revisados com o agente de writing). */
export const TXT_ESPELHO = {
    abas: { sessoes: "Sessões", grupos: "Grupos", ingressos: "Ingressos", lotes: "Lotes" },
    linha: "Linha",
    status: "Status",
    ok: "OK",
    aviso: "A conferir",
    erro: "A corrigir",
    todas: "Todas as sessões",
    semData: "Sem data limite",
    vazio: "—",
};

type Aba = keyof typeof TXT_ESPELHO.abas;
interface Coluna {
    rotulo: string;
    direita?: boolean;
    /** Célula que pode quebrar linha (texto longo), com limite de largura. */
    largura?: string;
}
interface Linha {
    chave: string;
    numero: ReactNode;
    /** Erros e avisos desta linha da planilha (aparecem embaixo dela). */
    problemas: Problema[];
    celulas: ReactNode[];
    /** Aba Lotes: os lotes de um ingresso estão na mesma linha da planilha. A 1ª linha mostra o número, o ingresso e o grupo;
     *  as seguintes ficam agrupadas embaixo (sem repetir) e o divisor só aparece depois do último lote da linha. */
    continua?: boolean;
    segue?: boolean;
}

/** Formas curtas dos valores da planilha (agente de writing): o cabeçalho já dá o contexto. */
const CURTO: Record<string, string> = {
    "somente na compra": "Só na compra",
    "nunca permitir": "Não permitida",
    "somente usuario": "Só o usuário",
    "somente usuário": "Só o usuário",
    facial: "Reconhecimento facial",
};
const curto = (v?: string) => (v ? (CURTO[v.trim().toLowerCase()] ?? v) : TXT_ESPELHO.vazio);

const chip = (v?: string | null) =>
    v && v !== TXT_ESPELHO.vazio ? (
        <Badge size="sm" type="modern" color="gray">
            {v}
        </Badge>
    ) : (
        TXT_ESPELHO.vazio
    );

/** Marca as linhas de lote que continuam a mesma linha da planilha (ex.: Lote 1 e Lote 2 da linha 2). */
function agruparPorLinha<D extends { linhas: Linha[] }>(d: D): D {
    const ln = d.linhas.map((l) => String(l.numero));
    return { ...d, linhas: d.linhas.map((l, n) => ({ ...l, continua: n > 0 && ln[n - 1] === ln[n], segue: n < ln.length - 1 && ln[n + 1] === ln[n] })) };
}

export function EspelhoEmAbas({ previa, problemas: avisos }: { previa: Previa; problemas: Problema[] }) {
    const T = TXT_ESPELHO;
    const sessaoPorNumero = new Map(previa.sessoes.map((s) => [s.numero, s]));
    const avisoEm = (abaPlanilha: string, linha: number, coluna?: (c: string) => boolean) =>
        avisos.filter((p) => p.aba === abaPlanilha && p.linha === linha && (!coluna || (p.coluna ? coluna(p.coluna) : false)));

    // Colunas opcionais: entram só se algum item da aba tiver o valor.
    const temG = (k: keyof Previa["grupos"][number]["detalhes"]) => previa.grupos.some((g) => g.detalhes[k]);
    const temI = (k: keyof Previa["ingressos"][number]["detalhes"]) => previa.ingressos.some((i) => i.detalhes[k]);
    type ColDef<T> = { col: Coluna; valor: (x: T) => ReactNode; mostrar?: boolean };
    const montar = <T,>(defs: ColDef<T>[], itens: T[], chave: (x: T, n: number) => string, numero: (x: T) => ReactNode, aviso: (x: T) => Problema[]) => {
        const visiveis = defs.filter((d) => d.mostrar !== false);
        return {
            colunas: visiveis.map((d) => d.col),
            linhas: itens.map((x, n) => ({ chave: chave(x, n), numero: numero(x), problemas: aviso(x), celulas: visiveis.map((d) => d.valor(x)) })),
        };
    };

    type Sess = Previa["sessoes"][number];
    type Gru = Previa["grupos"][number];
    type Ing = Previa["ingressos"][number];
    type Lot = { i: Ing; l: Ing["lotes"][number]; k: number };

    const dados: Record<Aba, { colunas: Coluna[]; linhas: Linha[]; rotuloNumero: string }> = {
        sessoes: {
            rotuloNumero: "Sessão",
            ...montar<Sess>(
                [
                    { col: { rotulo: "Data e horário" }, valor: (s) => `${s.data} às ${s.hora}` },
                    { col: { rotulo: "Dia" }, valor: (s) => diaDaSemana(s.data) },
                ],
                previa.sessoes,
                (s) => `s${s.numero}`,
                (s) => s.numero,
                (s) => avisoEm("Sessões", s.linha, (c) => c === "Data" || c === s.coluna),
            ),
        },
        grupos: {
            rotuloNumero: T.linha,
            ...montar<Gru>(
                [
                    { col: { rotulo: "Grupo" }, valor: (g) => <span className="font-medium text-primary">{g.nome}</span> },
                    {
                        col: { rotulo: "Sessão" },
                        valor: (g) => {
                            const s = g.sessao !== null ? sessaoPorNumero.get(g.sessao) : null;
                            return s ? `Sessão ${g.sessao} · ${s.data.slice(0, 5)} às ${s.hora}` : g.sessao !== null ? `Sessão ${g.sessao}` : T.todas;
                        },
                    },
                    { col: { rotulo: "Entrada" }, valor: (g) => chip(curto(g.detalhes.tipo)), mostrar: temG("tipo") },
                    {
                        col: { rotulo: "Estoque", direita: true },
                        valor: (g) => (g.detalhes.estoque ? Number(g.detalhes.estoque).toLocaleString("pt-BR") : T.vazio),
                        mostrar: temG("estoque"),
                    },
                    { col: { rotulo: "Acesso" }, valor: (g) => g.detalhes.acesso ?? T.vazio, mostrar: temG("acesso") },
                ],
                previa.grupos,
                (g) => `g${g.linha}`,
                (g) => g.linha,
                (g) => avisoEm("Grupos", g.linha),
            ),
        },
        ingressos: {
            rotuloNumero: T.linha,
            ...montar<Ing>(
                [
                    { col: { rotulo: "Ingresso" }, valor: (i) => <span className="font-medium text-primary">{i.nome}</span> },
                    { col: { rotulo: "Grupo" }, valor: (i) => i.grupo },
                    {
                        col: { rotulo: "Tipo" },
                        valor: (i) => chip(i.detalhes.tipo),
                        mostrar: previa.ingressos.some((i) => i.detalhes.tipo && i.detalhes.tipo.trim().toLowerCase() !== i.nome.trim().toLowerCase()),
                    },
                    {
                        col: { rotulo: "Item" },
                        valor: (i) => chip(i.detalhes.produto),
                        mostrar: new Set(previa.ingressos.map((i) => (i.detalhes.produto ?? "").toLowerCase())).size > 1,
                    },
                    { col: { rotulo: "Mín. por pessoa", direita: true }, valor: (i) => i.detalhes.minimo ?? T.vazio, mostrar: temI("minimo") },
                    { col: { rotulo: "Máx. por pessoa", direita: true }, valor: (i) => i.detalhes.maximo ?? T.vazio, mostrar: temI("maximo") },
                    { col: { rotulo: "Taxa paga por" }, valor: (i) => i.detalhes.taxas ?? T.vazio, mostrar: temI("taxas") },
                    { col: { rotulo: "Transferência" }, valor: (i) => curto(i.detalhes.transferencia), mostrar: temI("transferencia") },
                    { col: { rotulo: "Portador" }, valor: (i) => curto(i.detalhes.portador), mostrar: temI("portador") },
                    {
                        col: { rotulo: "Descrição", largura: "max-w-[220px]" },
                        valor: (i) =>
                            i.detalhes.descricao ? (
                                <span className="block truncate" title={i.detalhes.descricao}>
                                    {i.detalhes.descricao}
                                </span>
                            ) : (
                                T.vazio
                            ),
                        mostrar: temI("descricao"),
                    },
                ],
                previa.ingressos,
                (i) => `i${i.linha}`,
                (i) => i.linha,
                (i) => avisoEm("Ingressos", i.linha, (c) => !/do lote \d+$/.test(c)),
            ),
        },
        lotes: agruparPorLinha({
            rotuloNumero: T.linha,
            ...montar<Lot>(
                [
                    { col: { rotulo: "Ingresso" }, valor: ({ i }) => i.nome },
                    { col: { rotulo: "Grupo" }, valor: ({ i }) => i.grupo },
                    { col: { rotulo: "Lote" }, valor: ({ l }) => <span className="font-medium text-primary">{l.nome}</span> },
                    { col: { rotulo: "Valor", direita: true }, valor: ({ l }) => (l.bruto ? l.bruto.valor : brl(l.valor)) },
                    { col: { rotulo: "Estoque", direita: true }, valor: ({ l }) => (l.bruto ? l.bruto.estoque : l.estoque.toLocaleString("pt-BR")) },
                    { col: { rotulo: "Data limite" }, valor: ({ l }) => l.dataLimite || T.semData },
                ],
                previa.ingressos.flatMap((i) => i.lotes.map((l, k) => ({ i, l, k }))),
                ({ i, k }) => `l${i.linha}-${k}`,
                ({ i }) => i.linha,
                ({ i, k }) => avisoEm("Ingressos", i.linha, (c) => c.endsWith(`do lote ${k + 1}`)),
            ),
        }),
    };

    const abas = Object.keys(dados) as Aba[];
    const tem = (id: Aba, g: "erro" | "aviso") => dados[id].linhas.some((l) => l.problemas.some((p) => p.gravidade === g));
    const [aba, setAba] = useState<Aba>(() => abas.find((id) => tem(id, "erro")) ?? "sessoes");
    const atual = dados[aba];
    const colunasTotal = atual.colunas.length + 2;
    return (
        <section aria-label="Espelho da planilha" className="flex min-w-0 flex-col gap-4">
            <Tabs selectedKey={aba} onSelectionChange={(k) => setAba(k as Aba)}>
                <Tabs.List type="underline" size="sm" className="border-b border-secondary">
                    {(Object.keys(dados) as Aba[]).map((id) => (
                        <Tabs.Item key={id} id={id} badge={dados[id].linhas.length.toLocaleString("pt-BR")}>
                            <span className="relative">
                                {T.abas[id]}
                                {(tem(id, "erro") || tem(id, "aviso")) && (
                                    <span
                                        aria-label={tem(id, "erro") ? "tem erro" : "tem aviso"}
                                        className={cx(
                                            "absolute -top-0.5 -right-2 size-1.5 rounded-full",
                                            tem(id, "erro") ? "bg-[var(--color-fg-error-primary)]" : "bg-[var(--color-fg-warning-primary)]",
                                        )}
                                    />
                                )}
                            </span>
                        </Tabs.Item>
                    ))}
                </Tabs.List>
            </Tabs>

            {/* Tabela da aba, na largura toda; se não couber, rola para o lado com o status fixo à direita. */}
            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                    <thead>
                        <tr className="border-b border-secondary text-xs text-tertiary">
                            <th className="w-16 py-3 pr-3 pl-3 font-semibold">{atual.rotuloNumero}</th>
                            {atual.colunas.map((c) => (
                                <th key={c.rotulo} className={cx("px-3 py-3 font-semibold", c.direita && "text-right")}>
                                    {c.rotulo}
                                </th>
                            ))}
                            <th className="sticky right-0 bg-[var(--importacao-fundo-pagina)] py-3 pl-3 font-semibold shadow-[-12px_0_12px_-12px_rgb(0_0_0/0.9)]">
                                {T.status}
                            </th>
                        </tr>
                    </thead>
                    {atual.linhas.map((l) => {
                        const erro = l.problemas.some((p) => p.gravidade === "erro");
                        const aviso = !erro && l.problemas.length > 0;
                        // Sem fundo colorido: a linha com problema ganha só um traço fino à esquerda, o status e o motivo embaixo.
                        const fundo = "bg-[var(--importacao-fundo-pagina)]";
                        const marca = erro
                            ? "shadow-[inset_2px_0_0_var(--color-fg-error-primary)]"
                            : aviso
                              ? "shadow-[inset_2px_0_0_var(--color-fg-warning-primary)]"
                              : "";
                        return (
                            <tbody key={l.chave} className={cx(!l.segue && "border-b border-secondary")}>
                                <tr className={fundo}>
                                    <td className={cx("py-3 pr-3 pl-3 text-quaternary tabular-nums", marca)}>{l.continua ? null : l.numero}</td>
                                    {(l.continua ? l.celulas.map((c, k) => (k < 2 ? null : c)) : l.celulas).map((c, k) => (
                                        <td
                                            key={k}
                                            className={cx(
                                                "px-3 py-3 text-secondary",
                                                atual.colunas[k]?.direita && "text-right tabular-nums",
                                                atual.colunas[k]?.largura,
                                            )}
                                        >
                                            {c}
                                        </td>
                                    ))}
                                    <td className={cx("sticky right-0 py-3 pl-3 shadow-[-12px_0_12px_-12px_rgb(0_0_0/0.9)]", fundo)}>
                                        <Badge size="sm" type="pill-color" color={erro ? "error" : aviso ? "warning" : "success"}>
                                            {erro ? T.erro : aviso ? T.aviso : T.ok}
                                        </Badge>
                                    </td>
                                </tr>
                                {/* O motivo fica embaixo da própria linha: o que está errado, onde e como corrigir. */}
                                {l.problemas.map((p) => (
                                    <tr key={p.id} className={fundo}>
                                        <td className={marca} />
                                        <td colSpan={colunasTotal - 1} className="px-3 pt-1 pb-4 whitespace-normal">
                                            <CaixaProblema problema={p} />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        );
                    })}
                </table>
            </div>
        </section>
    );
}

/** Caixinha no desenho do alerta do DS (ícone em destaque + texto), neutra: o que é, como corrigir e onde está,
 *  um embaixo do outro. Usada na linha do espelho e nos erros da planilha inteira (com a aba). */
/** semOnde: erros estruturais (arquivo, aba, cabeçalho) mostram só o título e o como corrigir; o texto já diz onde. */
export function CaixaProblema({
    problema: p,
    comAba = false,
    semOnde = false,
    className,
}: {
    problema: Problema;
    comAba?: boolean;
    semOnde?: boolean;
    className?: string;
}) {
    const onde = [
        comAba && p.aba !== "Arquivo" && `Aba ${p.aba}`,
        comAba && p.linha && `Linha ${p.linha}`,
        p.coluna && `Coluna ${p.coluna}`,
        p.celula && `Célula ${p.celula}`,
        p.naPlanilha && (p.naPlanilha.startsWith("Abas: ") ? `Abas na planilha: ${p.naPlanilha.slice(6)}` : `Na planilha: “${p.naPlanilha}”`),
    ].filter(Boolean) as string[];
    return (
        <div
            role={p.gravidade === "erro" ? "alert" : "status"}
            className={cx("flex max-w-[880px] items-start gap-4 rounded-xl bg-secondary px-4 py-4 ring-1 ring-border-secondary ring-inset", className)}
        >
            <FeaturedIcon icon={AlertCircle} color={p.gravidade === "erro" ? "error" : "warning"} theme="outline" size="sm" className="shrink-0" />
            <div className="flex min-w-0 flex-col gap-1.5 pt-1">
                <p className="text-sm font-semibold text-primary">{p.titulo}</p>
                <p className="text-sm text-secondary">{p.comoCorrigir}</p>
                {!semOnde && onde.length > 0 && (
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-tertiary">
                        {onde.map((t, i) => (
                            <span key={t} className="flex items-center gap-2">
                                {/* Bolinha separadora entre coluna, célula e valor. */}
                                {i > 0 && <span aria-hidden="true" className="size-1 shrink-0 rounded-full bg-[var(--color-fg-quaternary)]" />}
                                {t}
                            </span>
                        ))}
                    </p>
                )}
            </div>
        </div>
    );
}
