/* Tipos da tela de Ingressos de 30/10 (cópia de src/produtos/backstage/ingressos/data/ingressos.ts em ff22ef8)
   e a conversão da estrutura do experimento para eles. */

import { brl, diaDaSemana, plural, type Sessao as SessaoEstrutura } from "./estrutura";

export interface Lote {
    id: string;
    name: string;
    /** Exibe a badge "Auto" (virada automática). */
    auto?: boolean;
    virada: string; // ex.: "25/07 às 10:00"
    preco: string;
    emissoes: string;
}

export interface Ingresso {
    id: string;
    name: string;
    active: boolean;
    /** Ex.: "1 de 6 lotes à venda" */
    lotesLabel: string;
    /** Badge da coluna "Virada de lote" (ex.: "Individual" / "Automática"). */
    virada: string;
    preco: string;
    /** Faixa de preço (ex.: "até R$ 180,00"), exibida abaixo do preço. */
    precoAte?: string;
    emissoes: string;
    pendente: string;
    lotes: Lote[];
    /** Presente quando o ingresso é uma cópia: de onde ele foi duplicado. */
    origem?: { nome: string; grupo: string; sessao: string };
}

export interface Grupo {
    id: string;
    name: string;
    emissoes: string;
    pendentes: string;
    acesso: string;
    ingressos: Ingresso[];
}

export interface Sessao {
    /** Criada pela importação mais recente. */
    importada?: boolean;
    id: string;
    /** Ex.: "10/09/2026 às 21:30" */
    label: string;
    /** Ex.: "Quinta-feira" */
    diaSemana: string;
    grupos: Grupo[];
}

const dm = (dataHora: string) => {
    const [d, h] = dataHora.split(" ");
    return `${d.slice(0, 5)} às ${h}`;
};

/** Converte a estrutura (planilha ou cadastro) para o formato da tela de Ingressos. Emissões começam em zero. */
export function paraTela(sessoes: SessaoEstrutura[]): Sessao[] {
    return sessoes.map((s) => ({
        id: s.id,
        label: `${s.data} às ${s.hora}`,
        diaSemana: diaDaSemana(s.data),
        importada: s.importada,
        grupos: s.grupos.map((g) => {
            const estoque = g.ingressos.reduce((n, i) => n + i.lotes.reduce((m, l) => m + l.estoque, 0), 0);
            return {
                id: g.id,
                name: g.nome,
                emissoes: `0 de ${estoque.toLocaleString("pt-BR")}`,
                pendentes: "0",
                acesso: g.acesso ?? "—",
                ingressos: g.ingressos.map((i) => {
                    const precos = i.lotes.map((l) => l.valor);
                    const total = i.lotes.reduce((n, l) => n + l.estoque, 0);
                    return {
                        id: i.id,
                        name: i.nome,
                        active: true,
                        lotesLabel: `1 de ${plural(i.lotes.length, "lote", "lotes")} à venda`,
                        virada: "Individual",
                        preco: brl(Math.min(...precos)),
                        precoAte: precos.length > 1 ? `até ${brl(Math.max(...precos))}` : undefined,
                        emissoes: `0 de ${total.toLocaleString("pt-BR")}`,
                        pendente: "0 pendente",
                        lotes: i.lotes.map((l, k) => ({
                            id: l.id,
                            name: l.nome,
                            auto: k === 0,
                            virada: l.dataLimite ? dm(l.dataLimite) : "—",
                            preco: brl(l.valor),
                            emissoes: `0 de ${l.estoque.toLocaleString("pt-BR")}`,
                        })),
                    };
                }),
            };
        }),
    }));
}
