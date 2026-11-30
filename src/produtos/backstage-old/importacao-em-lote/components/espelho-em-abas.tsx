/* Espelho da planilha em 4 abas, na ordem da estrutura (Sessões → Grupos → Ingressos → Lotes), como a ferramenta
   que a operação já usa: contagem em cada aba, uma tabela por aba na largura toda, com a linha da planilha e o status.
   Linha com aviso fica marcada e a aba ganha um ponto. Colunas opcionais só aparecem se vierem preenchidas. */

import { useState, type ReactNode } from "react";
import { Tabs } from "@/components/application/tabs/tabs";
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
    aviso: "Com aviso",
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
    aviso: string | null;
    celulas: ReactNode[];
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

export function EspelhoEmAbas({ previa, avisos }: { previa: Previa; avisos: Problema[] }) {
    const [aba, setAba] = useState<Aba>("sessoes");
    const T = TXT_ESPELHO;
    const sessaoPorNumero = new Map(previa.sessoes.map((s) => [s.numero, s]));
    const avisoEm = (abaPlanilha: string, linha: number, coluna?: (c: string) => boolean) =>
        avisos.find((p) => p.aba === abaPlanilha && p.linha === linha && (!coluna || (p.coluna ? coluna(p.coluna) : false)))?.titulo ?? null;
    const avisoDoGrupo = (nome: string) => avisos.find((p) => p.aba === "Grupos" && p.naPlanilha === nome)?.titulo ?? null;

    // Colunas opcionais: entram só se algum item da aba tiver o valor.
    const temG = (k: keyof Previa["grupos"][number]["detalhes"]) => previa.grupos.some((g) => g.detalhes[k]);
    const temI = (k: keyof Previa["ingressos"][number]["detalhes"]) => previa.ingressos.some((i) => i.detalhes[k]);
    type ColDef<T> = { col: Coluna; valor: (x: T) => ReactNode; mostrar?: boolean };
    const montar = <T,>(defs: ColDef<T>[], itens: T[], chave: (x: T, n: number) => string, numero: (x: T) => ReactNode, aviso: (x: T) => string | null) => {
        const visiveis = defs.filter((d) => d.mostrar !== false);
        return {
            colunas: visiveis.map((d) => d.col),
            linhas: itens.map((x, n) => ({ chave: chave(x, n), numero: numero(x), aviso: aviso(x), celulas: visiveis.map((d) => d.valor(x)) })),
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
                () => null,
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
                            return s ? `Sessão ${g.sessao} · ${s.data.slice(0, 5)} às ${s.hora}` : T.todas;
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
                (g) => avisoDoGrupo(g.nome),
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
        lotes: {
            rotuloNumero: T.linha,
            ...montar<Lot>(
                [
                    { col: { rotulo: "Ingresso" }, valor: ({ i }) => i.nome },
                    { col: { rotulo: "Grupo" }, valor: ({ i }) => i.grupo },
                    { col: { rotulo: "Lote" }, valor: ({ l }) => <span className="font-medium text-primary">{l.nome}</span> },
                    { col: { rotulo: "Valor", direita: true }, valor: ({ l }) => brl(l.valor) },
                    { col: { rotulo: "Estoque", direita: true }, valor: ({ l }) => l.estoque.toLocaleString("pt-BR") },
                    { col: { rotulo: "Data limite" }, valor: ({ l }) => l.dataLimite || T.semData },
                ],
                previa.ingressos.flatMap((i) => i.lotes.map((l, k) => ({ i, l, k }))),
                ({ i, k }) => `l${i.linha}-${k}`,
                ({ i }) => i.linha,
                ({ i, k }) => avisoEm("Ingressos", i.linha, (c) => c.endsWith(`do lote ${k + 1}`)),
            ),
        },
    };

    const atual = dados[aba];
    return (
        <section aria-label="Espelho da planilha" className="flex min-w-0 flex-col gap-4">
            <Tabs selectedKey={aba} onSelectionChange={(k) => setAba(k as Aba)}>
                <Tabs.List type="underline" size="sm" className="border-b border-secondary">
                    {(Object.keys(dados) as Aba[]).map((id) => (
                        <Tabs.Item key={id} id={id} badge={dados[id].linhas.length.toLocaleString("pt-BR")}>
                            <span className="relative">
                                {T.abas[id]}
                                {dados[id].linhas.some((l) => l.aviso) && (
                                    <span
                                        aria-label="tem aviso"
                                        className="absolute -top-0.5 -right-2 size-1.5 rounded-full bg-[var(--color-fg-warning-primary)]"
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
                            <th className="w-16 py-3 pr-3 font-semibold">{atual.rotuloNumero}</th>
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
                    <tbody className="divide-y divide-border-secondary">
                        {atual.linhas.map((l) => (
                            <tr key={l.chave} className={cx(l.aviso && "bg-warning-primary/20")}>
                                <td className="py-3 pr-3 text-quaternary tabular-nums">{l.numero}</td>
                                {l.celulas.map((c, k) => (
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
                                <td
                                    className="sticky right-0 bg-[var(--importacao-fundo-pagina)] py-3 pl-3 shadow-[-12px_0_12px_-12px_rgb(0_0_0/0.9)]"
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
        </section>
    );
}
