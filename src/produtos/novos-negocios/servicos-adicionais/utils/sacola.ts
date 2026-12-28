import { useSyncExternalStore } from "react";
import { LIMITE_POR_PEDIDO, produtoPorId, type Produto } from "../data/loja";

/**
 * Sacola da loja oficial, só nesta sessão do protótipo (sessionStorage): fechar a aba esvazia.
 * Uma linha por variação (produto + cor + tamanho). O limite vale por produto, somando as variações.
 */
export interface LinhaSacola {
    produto: string;
    cor: string;
    tamanho?: string;
    quantidade: number;
}

export interface LinhaCompleta extends LinhaSacola {
    dados: Produto;
    nomeCor: string;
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

const mesma = (a: LinhaSacola, b: Omit<LinhaSacola, "quantidade">) => a.produto === b.produto && a.cor === b.cor && a.tamanho === b.tamanho;

/** Quantas unidades do produto já estão na sacola (todas as variações). */
export const naSacola = (linhas: LinhaSacola[], produto: string) => linhas.filter((l) => l.produto === produto).reduce((t, l) => t + l.quantidade, 0);

export function adicionar(item: LinhaSacola) {
    const linhas = ler();
    const livre = LIMITE_POR_PEDIDO - naSacola(linhas, item.produto);
    const qtd = Math.min(item.quantidade, livre);
    if (qtd <= 0) return 0;
    const existe = linhas.find((l) => mesma(l, item));
    gravar(existe ? linhas.map((l) => (l === existe ? { ...l, quantidade: l.quantidade + qtd } : l)) : [...linhas, { ...item, quantidade: qtd }]);
    return qtd;
}

export function alterarQuantidade(item: Omit<LinhaSacola, "quantidade">, quantidade: number) {
    gravar(ler().map((l) => (mesma(l, item) ? { ...l, quantidade } : l)));
}

export function remover(item: Omit<LinhaSacola, "quantidade">) {
    gravar(ler().filter((l) => !mesma(l, item)));
}

export function esvaziar() {
    gravar([]);
}

export function completar(linhas: LinhaSacola[]): LinhaCompleta[] {
    return linhas.flatMap((l) => {
        const dados = produtoPorId(l.produto);
        const cor = dados?.cores.find((c) => c.id === l.cor);
        if (!dados || !cor) return [];
        return [{ ...l, dados, nomeCor: cor.nome, foto: cor.fotos[0], subtotal: dados.preco * l.quantidade }];
    });
}

/** "Camiseta Aurora · Preta · M" (sem a cor quando o produto tem uma só). */
export const nomeLinha = (l: LinhaCompleta) => [l.dados.nome, l.dados.cores.length > 1 ? l.nomeCor : null, l.tamanho].filter(Boolean).join(" · ");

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
