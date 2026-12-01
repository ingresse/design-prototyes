import { useSyncExternalStore } from "react";
import { INGRESSOS, INGRESSO_POR_ID, PROTECAO_PERCENTUAL, TAXA_PROCESSAMENTO, TAXA_SERVICO } from "./evento";

/** Escolha da proteção: `null` enquanto o comprador ainda não decidiu. */
export type EscolhaProtecao = "com" | "sem" | null;
/** Onde a proteção foi aceita: muda o que o resumo do checkout oferece ("Remover" só para quem aceitou no checkout). */
export type OrigemProtecao = "atribuicao" | "checkout" | null;
export type UsoIngresso = "meu" | "outro";

interface Pedido {
    ingressos: string[];
    uso: Record<string, UsoIngresso>;
    protecao: EscolhaProtecao;
    origem: OrigemProtecao;
    /** Vira `true` quando o comprador sai da atribuição; sem isso o checkout volta para o início. */
    emCheckout: boolean;
}

const inicial = (): Pedido => ({ ingressos: INGRESSOS.map((i) => i.id), uso: {}, protecao: null, origem: null, emCheckout: false });

let pedido: Pedido = inicial();
const ouvintes = new Set<() => void>();

const publicar = (proximo: Pedido) => {
    pedido = proximo;
    ouvintes.forEach((o) => o());
};

const assinar = (ouvinte: () => void) => {
    ouvintes.add(ouvinte);
    return () => {
        ouvintes.delete(ouvinte);
    };
};

/** Pedido em memória, compartilhado entre a atribuição e o checkout (some ao recarregar a página). */
export function usePedido() {
    const atual = useSyncExternalStore(assinar, () => pedido);

    const itens = atual.ingressos.map((id) => INGRESSO_POR_ID[id]);
    const qtdIngressos = itens.length;
    const subtotal = itens.reduce((s, i) => s + i.preco, 0);
    const valorProtecao = Math.round(subtotal * PROTECAO_PERCENTUAL * 100) / 100;
    const taxaServico = TAXA_SERVICO;
    const taxaProcessamento = TAXA_PROCESSAMENTO;
    const taxas = taxaServico + taxaProcessamento;
    const total = subtotal + taxas + (atual.protecao === "com" ? valorProtecao : 0);

    return {
        ...atual,
        itens,
        qtdIngressos,
        subtotal,
        valorProtecao,
        taxaServico,
        taxaProcessamento,
        taxas,
        total,
        definirUso: (id: string, uso: UsoIngresso) => publicar({ ...pedido, uso: { ...pedido.uso, [id]: uso } }),
        removerIngresso: (id: string) => publicar({ ...pedido, ingressos: pedido.ingressos.filter((i) => i !== id) }),
        removerTodos: () => publicar({ ...pedido, ingressos: [] }),
        restaurarIngressos: () => publicar({ ...pedido, ingressos: INGRESSOS.map((i) => i.id) }),
        /** Volta a jornada para o começo da atribuição, sem escolha de proteção. */
        voltarParaAtribuicao: () => publicar({ ...pedido, protecao: null, origem: null, emCheckout: false }),
        /** Sai da atribuição: com proteção ela já entra no pedido; sem, o checkout pede a escolha. */
        irParaCheckout: (comProtecao: boolean) =>
            publicar({ ...pedido, protecao: comProtecao ? "com" : null, origem: comProtecao ? "atribuicao" : null, emCheckout: true }),
        escolherNoCheckout: (protecao: "com" | "sem") => publicar({ ...pedido, protecao, origem: protecao === "com" ? "checkout" : null }),
        removerProtecao: () => publicar({ ...pedido, protecao: null, origem: null }),
    };
}
