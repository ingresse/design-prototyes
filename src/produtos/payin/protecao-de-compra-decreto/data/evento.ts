/* Evento mock da jornada "Proteção de compra - Decreto" (mesmo evento dos frames do Figma: Réveillon Carneiros 2027). */

export interface IngressoEvento {
    id: string;
    /** Nome como aparece no card de atribuição e no resumo da compra. */
    nome: string;
    lote: string;
    periodo: string;
    preco: number;
}

export const EVENTO = {
    nome: "Réveillon Carneiros 2027",
    local: "Carneiros - PE",
    /** Nome do ingresso agrupado no resumo do checkout ("2 Night Pass"). */
    ingressoResumo: "Night Pass",
    /** Período como aparece no resumo do checkout. */
    dataResumo: "Dom, 27/12/26 a Sáb, 02/01/27",
};

/** Sessões do passaporte, mostradas como etiquetas em cada ingresso. */
export const SESSOES = ["dom, 27/12/26 • 22h00", "seg, 28/12/26 • 22h00", "ter, 29/12/26 • 22h00", "qui, 31/12/26 • 20h00", "sáb, 02/01/27 • 22h00"];

export const INGRESSOS: IngressoEvento[] = [
    { id: "night-pass-feminino", nome: "NIGHT PASS | FEMININO", lote: "Atual", periodo: "5 noites · 27/12 a 02/01", preco: 7000 },
    { id: "night-pass-masculino", nome: "NIGHT PASS | MASCULINO", lote: "Atual", periodo: "5 noites · 27/12 a 02/01", preco: 8000 },
];

export const INGRESSO_POR_ID: Record<string, IngressoEvento> = Object.fromEntries(INGRESSOS.map((i) => [i.id, i]));

/** Proteção de compra: percentual sobre o valor dos ingressos (R$ 150,00 para os dois ingressos do Figma). */
export const PROTECAO_PERCENTUAL = 0.01;
/** Taxas do pedido, valores fixos do Figma. */
export const TAXA_SERVICO = 15;
export const TAXA_PROCESSAMENTO = 20;

export const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
