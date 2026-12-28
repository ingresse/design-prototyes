import { useSyncExternalStore } from "react";
import { LIMITE_POR_PEDIDO, produtoPorId, type Produto } from "../data/loja";

/**
 * Resumo da loja oficial (o que a pessoa vai adicionando), só nesta sessão do protótipo
 * (sessionStorage): fechar a aba esvazia. Uma linha por produto; o limite vale por produto.
 */
export interface LinhaSacola {
    produto: string;
    quantidade: number;
}

export interface LinhaCompleta extends LinhaSacola {
    dados: Produto;
    foto: string;
    subtotal: number;
}

const CHAVE = "servicos-adicionais:sacola";
const CHAVE_PEDIDO = "servicos-adicionais:pedido-loja";
const ouvintes = new Set<() => void>();
let cache: { bruto: string | null; linhas: LinhaSacola[] } = { bruto: null, linhas: [] };

function ler(): LinhaSacola[] {
    let bruto: string | null = null;
    try {
        bruto = sessionStorage.getItem(CHAVE);
    } catch {
        /* sem storage */
    }
    if (bruto === cache.bruto) return cache.linhas;
    let linhas: LinhaSacola[] = [];
    try {
        linhas = JSON.parse(bruto ?? "[]");
    } catch {
        linhas = [];
    }
    cache = { bruto, linhas };
    return linhas;
}

function gravar(linhas: LinhaSacola[]) {
    try {
        sessionStorage.setItem(CHAVE, JSON.stringify(linhas));
    } catch {
        /* sem storage: a sacola só não sobrevive à navegação */
    }
    ouvintes.forEach((f) => f());
}

/** Quantas unidades do produto já estão no resumo. */
export const naSacola = (linhas: LinhaSacola[], produto: string) => linhas.find((l) => l.produto === produto)?.quantidade ?? 0;

/** Quantidade do produto no resumo (0 tira; até o limite por pedido). A linha nova entra no fim (ordem em que a pessoa escolheu). */
export function definirQuantidade(produto: string, quantidade: number) {
    const q = Math.max(0, Math.min(quantidade, LIMITE_POR_PEDIDO));
    const linhas = ler();
    const existe = linhas.some((l) => l.produto === produto);
    if (q === 0) gravar(linhas.filter((l) => l.produto !== produto));
    else gravar(existe ? linhas.map((l) => (l.produto === produto ? { ...l, quantidade: q } : l)) : [...linhas, { produto, quantidade: q }]);
}

export function esvaziar() {
    gravar([]);
}

/** Devolve o resumo como estava (desfazer do "limpar"). */
export function restaurar(linhas: LinhaSacola[]) {
    gravar(linhas.map(({ produto, quantidade }) => ({ produto, quantidade })));
}

export function completar(linhas: LinhaSacola[]): LinhaCompleta[] {
    return linhas.flatMap((l) => {
        const dados = produtoPorId(l.produto);
        if (!dados) return [];
        return [{ ...l, dados, foto: dados.foto, subtotal: dados.preco * l.quantidade }];
    });
}

/** Nome do produto, já com cor e tamanho ("Camiseta Aurora Preta · M"). */
export const nomeLinha = (l: LinhaCompleta) => l.dados.nome;

export const totalSacola = (linhas: LinhaCompleta[]) => linhas.reduce((t, l) => t + l.subtotal, 0);
export const unidades = (linhas: LinhaSacola[]) => linhas.reduce((t, l) => t + l.quantidade, 0);
export const rotuloItens = (n: number) => `${n} ${n === 1 ? "item" : "itens"}`;

function assinar(f: () => void) {
    ouvintes.add(f);
    const aoMudarStorage = (e: StorageEvent) => e.key === CHAVE && f();
    window.addEventListener("storage", aoMudarStorage);
    return () => {
        ouvintes.delete(f);
        window.removeEventListener("storage", aoMudarStorage);
    };
}

export function useSacola() {
    const linhas = useSyncExternalStore(assinar, ler, () => cache.linhas);
    return completar(linhas);
}

/** Pedido pago: guarda as linhas e a forma de pagamento para a confirmação e o status no hub. */
export interface PedidoLoja {
    linhas: LinhaSacola[];
    forma: "pix" | "cartao";
    codigo: string;
}

export function fecharPedido(forma: "pix" | "cartao"): PedidoLoja {
    const linhas = ler();
    const pedido = { linhas, forma, codigo: `AUR-${String(1000 + unidades(linhas) * 137 + linhas.length * 71).slice(-4)}` };
    try {
        sessionStorage.setItem(CHAVE_PEDIDO, JSON.stringify(pedido));
    } catch {
        /* sem storage */
    }
    gravar([]);
    return pedido;
}

export function lerPedidoLoja(): PedidoLoja | null {
    try {
        return JSON.parse(sessionStorage.getItem(CHAVE_PEDIDO) ?? "null");
    } catch {
        return null;
    }
}
