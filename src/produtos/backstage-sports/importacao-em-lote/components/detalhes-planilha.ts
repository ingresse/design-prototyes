/* Como os campos opcionais da planilha aparecem na revisão (textos definidos com o agente de writing). */

import type { GrupoPrevia, Previa } from "../data/planilha";

const n = (v?: string) => (v && /^\d+$/.test(v.trim()) ? Number(v) : null);
const igual = (a?: string, b?: string) => (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();

function quantidade(min?: string, max?: string) {
    const a = n(min);
    const b = n(max);
    if (a !== null && b !== null) return a === b ? `${a} por pessoa` : `De ${a} a ${b} por pessoa`;
    if (a !== null) return `Mínimo de ${a} por pessoa`;
    if (b !== null) return `Até ${b} por pessoa`;
    return null;
}

const TAXA: Record<string, string> = {
    comprador: "Taxa paga pelo comprador",
    organizacao: "Taxa paga pela organização",
    organização: "Taxa paga pela organização",
};
const TRANSFERENCIA: Record<string, string> = { "somente na compra": "Transferência só na compra", "nunca permitir": "Sem transferência" };
const PORTADOR: Record<string, string> = {
    "usuario ou dependente": "Portador: usuário ou dependente",
    "usuário ou dependente": "Portador: usuário ou dependente",
    "somente usuario": "Portador: só o usuário",
    "somente usuário": "Portador: só o usuário",
};
const ENTRADA: Record<string, string> = {
    "codigo qr": "Entrada com código QR",
    "código qr": "Entrada com código QR",
    facial: "Entrada com reconhecimento facial",
};
const mapear = (mapa: Record<string, string>, v: string | undefined, padrao: (v: string) => string) => (v ? (mapa[v.trim().toLowerCase()] ?? padrao(v)) : null);

/** "Meia-entrada · De 1 a 4 por pessoa · Taxa paga pelo comprador · Sem transferência · Portador: só o usuário" */
export function linhaDoIngresso(i: Previa["ingressos"][number]) {
    const d = i.detalhes;
    return [
        d.tipo && !igual(d.tipo, i.nome) ? d.tipo : null,
        d.produto && !igual(d.produto, "ingresso") ? d.produto : null,
        quantidade(d.minimo, d.maximo),
        mapear(TAXA, d.taxas, (v) => `Taxa: ${v}`),
        mapear(TRANSFERENCIA, d.transferencia, (v) => `Transferência: ${v}`),
        mapear(PORTADOR, d.portador, (v) => `Portador: ${v}`),
    ]
        .filter(Boolean)
        .join(" · ");
}

/** "Estoque: 5.000 · Acesso: Portão A · Entrada com código QR" */
export function linhaDoGrupo(g: GrupoPrevia) {
    const d = g.detalhes;
    const estoque = n(d.estoque);
    return [
        estoque !== null ? `Estoque: ${estoque.toLocaleString("pt-BR")}` : d.estoque ? `Estoque: ${d.estoque}` : null,
        d.acesso ? `Acesso: ${d.acesso}` : null,
        mapear(ENTRADA, d.tipo, (v) => `Entrada: ${v}`),
    ]
        .filter(Boolean)
        .join(" · ");
}

/** Colunas da tabela de ingressos com os campos opcionais (só entram as que vierem preenchidas em algum ingresso). */
export const COLUNAS_OPCIONAIS = [
    { id: "tipo", rotulo: "Tipo" },
    { id: "quantidade", rotulo: "Por pessoa" },
    { id: "taxas", rotulo: "Taxa paga por" },
    { id: "transferencia", rotulo: "Transferência" },
    { id: "portador", rotulo: "Portador" },
] as const;
export type ColunaOpcional = (typeof COLUNAS_OPCIONAIS)[number]["id"];

const CURTO: Record<string, string> = {
    "somente na compra": "Só na compra",
    "nunca permitir": "Não permitida",
    "usuario ou dependente": "Usuário ou dependente",
    "usuário ou dependente": "Usuário ou dependente",
    "somente usuario": "Só o usuário",
    "somente usuário": "Só o usuário",
};
const curto = (v?: string) => (v ? (CURTO[v.trim().toLowerCase()] ?? v) : null);

export function valorOpcional(i: Previa["ingressos"][number], coluna: ColunaOpcional): string | null {
    const d = i.detalhes;
    switch (coluna) {
        case "tipo":
            return d.tipo ?? null;
        case "quantidade": {
            const a = n(d.minimo);
            const b = n(d.maximo);
            if (a !== null && b !== null) return a === b ? `${a}` : `${a} a ${b}`;
            if (a !== null) return `Mín. ${a}`;
            if (b !== null) return `Até ${b}`;
            return null;
        }
        case "taxas":
            return d.taxas ?? null;
        case "transferencia":
            return curto(d.transferencia);
        case "portador":
            return curto(d.portador);
    }
}
