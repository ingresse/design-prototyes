import type { Evento } from "@/plataforma";
import type { Condicoes } from "@/plataforma/comissarios";

/* O que ajuda a decidir se vale vender: lote aberto, momento e quanto dá para ganhar (BAS-31). */

/** Lote aberto do primeiro ingresso à venda: o primeiro não pausado e com data válida. */
export function loteAberto(e: Evento | undefined) {
    const agora = new Date().toISOString();
    for (const item of (e?.sessoes ?? []).flatMap((s) => s.grupos.flatMap((g) => g.ingressos))) {
        const lote = item.lotes.find((l) => !l.pausado && (!l.dataLimite || l.dataLimite > agora) && l.preco > 0);
        if (lote) return { ingresso: item.nome, lote: lote.nome, preco: lote.preco };
    }
}

export function momentoDoEvento(inicio: string | undefined) {
    if (!inicio) return "Data a confirmar";
    const dias = Math.ceil((new Date(inicio).getTime() - Date.now()) / 86_400_000);
    return dias > 1 ? `Faltam ${dias} dias` : dias === 1 ? "É amanhã" : "Vendas abertas";
}

/** Comissão estimada de `quantidade` ingressos no lote aberto. Só as condições que dão um número. */
export function ganhoEstimado(c: Condicoes | undefined, preco: number, quantidade: number) {
    if (!c) return;
    if (c.tipo === "percentual") return (preco * c.comissao * quantidade) / 100;
    return c.comissao * quantidade;
}
