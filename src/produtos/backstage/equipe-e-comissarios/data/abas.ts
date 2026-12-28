import type { ComissarioDaBase } from "@/plataforma/base-de-comissarios";
import type { GrupoEquipe } from "@/plataforma/equipe";

/* Abas de Equipe e comissários (BAS-82); o menu do evento leva direto a cada uma. */

export type AbaDaEquipe = "comissarios" | "grupos" | "equipe";

export const lerAba = (v: string | null): AbaDaEquipe => (v === "grupos" || v === "equipe" ? v : "comissarios");

/**
 * Sem comissário: equipe interna. Com comissário, o tipo do cadastro na base separa a pessoa do grupo
 * (atlética, assessoria); sem vínculo com a base, mais de um operador conta como grupo.
 */
export function abaDoGrupo(g: GrupoEquipe, temComissario: boolean, base: ComissarioDaBase[]): AbaDaEquipe {
    if (!temComissario) return "equipe";
    const tipo = base.find((c) => c.id === g.comissarioBaseId || (!g.comissarioBaseId && c.responsavel.email.toLowerCase() === (g.responsavel ?? "").toLowerCase()))?.tipo;
    return (tipo ?? (g.operadores.length > 1 ? "organizacao" : "individual")) === "organizacao" ? "grupos" : "comissarios";
}

export const ITEM_DA_ABA = { comissarios: "equipe-e-comissarios", grupos: "grupos-e-assessorias", equipe: "equipe-interna" } as const;

export const VAZIO_DA_ABA: Record<AbaDaEquipe, string> = {
    comissarios: "Nenhum comissário neste evento. Use Meus comissários para incluir quem vende.",
    grupos: "Nenhum grupo ou assessoria neste evento. Use Meus comissários para incluir quem vende.",
    equipe: "Ninguém da equipe interna neste evento. Crie um grupo para PDV, bilheteria ou cortesias.",
};
