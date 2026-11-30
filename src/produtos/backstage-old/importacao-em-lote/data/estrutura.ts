/**
 * Evento fictício do experimento e a estrutura de ingressos dele (sessões › grupos › ingressos › lotes).
 * Tudo em memória: recarregar a página volta ao cenário escolhido no painel de simulação.
 */

import { useSyncExternalStore } from "react";
import eventCover from "@/assets/event-cover.png";
import { comData, eventos } from "../../components/eventos/eventos";

export const EVENTO_ID = "7311";
export const EVENTO_NOME = "Seleção Feminina em Campo";

/** Inclui o evento do experimento na lista da organização (só em memória, sem mexer no arquivo de eventos). */
export function garantirEvento() {
    if (eventos.some((e) => e.id === EVENTO_ID)) return;
    eventos.unshift(
        comData({
            id: EVENTO_ID,
            nome: EVENTO_NOME,
            produtor: "Ingresse Interno",
            cover: eventCover,
            status: "rascunho" as const,
            data: "2026-12-11T19:00:00",
            local: "Arena Ingresse • São Paulo, SP",
        }),
    );
}

/* ------------------------------ Tipos ------------------------------ */

export interface Lote {
    id: string;
    nome: string;
    estoque: number;
    /** Em reais. */
    valor: number;
    /** "dd/mm/aaaa hh:mm" ou vazio. */
    dataLimite: string;
}

export interface Ingresso {
    id: string;
    nome: string;
    tipo: string;
    modalidade: string;
    atribuicao: string;
    transferencia: string;
    minimo: number;
    maximo: number;
    lotes: Lote[];
}

export interface Grupo {
    id: string;
    nome: string;
    ingressos: Ingresso[];
}

export interface Sessao {
    id: string;
    /** "18/12/2026" */
    data: string;
    /** "10:00" */
    hora: string;
    grupos: Grupo[];
    /** Criada pela importação mais recente (destaque na tela de Ingressos). */
    importada?: boolean;
}

export type Cenario = "vazio" | "com-estrutura";

export interface ResumoEstrutura {
    sessoes: number;
    grupos: number;
    ingressos: number;
    lotes: number;
}

export const contar = (ss: Sessao[]): ResumoEstrutura => ({
    sessoes: ss.length,
    grupos: ss.reduce((n, s) => n + s.grupos.length, 0),
    ingressos: ss.reduce((n, s) => n + s.grupos.reduce((m, g) => m + g.ingressos.length, 0), 0),
    lotes: ss.reduce((n, s) => n + s.grupos.reduce((m, g) => m + g.ingressos.reduce((k, i) => k + i.lotes.length, 0), 0), 0),
});

export const chaveSessao = (s: { data: string; hora: string }) => `${s.data} ${s.hora}`;

const DIAS = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
export function diaDaSemana(data: string) {
    const [d, m, a] = data.split("/").map(Number);
    return DIAS[new Date(a, m - 1, d).getDay()];
}

export const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const plural = (n: number, um: string, varios: string) => `${n.toLocaleString("pt-BR")} ${n === 1 ? um : varios}`;

/** "3 sessões, 6 grupos, 12 ingressos e 24 lotes" */
export function frasePorExtenso(r: ResumoEstrutura) {
    return `${plural(r.sessoes, "sessão", "sessões")}, ${plural(r.grupos, "grupo", "grupos")}, ${plural(r.ingressos, "ingresso", "ingressos")} e ${plural(r.lotes, "lote", "lotes")}`;
}

/* -------------------- Estrutura já cadastrada (cenário 2) -------------------- */

function estruturaExistente(): Sessao[] {
    const ingresso = (id: string, nome: string, tipo: string, valor: number): Ingresso => ({
        id,
        nome,
        tipo,
        modalidade: "Pago",
        atribuicao: "Na compra",
        transferencia: "Permitida",
        minimo: 1,
        maximo: 4,
        lotes: [
            { id: `${id}-l1`, nome: "1º lote", estoque: 800, valor, dataLimite: "04/12/2026 23:59" },
            { id: `${id}-l2`, nome: "2º lote", estoque: 800, valor: valor + 20, dataLimite: "" },
        ],
    });
    return [
        {
            id: "ex-s1",
            data: "11/12/2026",
            hora: "19:00",
            grupos: [
                {
                    id: "ex-s1-arq",
                    nome: "Arquibancada",
                    ingressos: [ingresso("ex-arq-int", "Inteira", "Inteira", 60), ingresso("ex-arq-meia", "Meia-entrada", "Meia-entrada", 30)],
                },
                { id: "ex-s1-cad", nome: "Cadeira Superior", ingressos: [ingresso("ex-cad-int", "Inteira", "Inteira", 90)] },
            ],
        },
    ];
}

/* ------------------------------ Store ------------------------------ */

const CHAVE_CENARIO = "backstage-old:importacao-em-lote:cenario";

function lerCenario(): Cenario {
    try {
        return window.localStorage.getItem(CHAVE_CENARIO) === "com-estrutura" ? "com-estrutura" : "vazio";
    } catch {
        return "vazio";
    }
}

let estado: { cenario: Cenario; sessoes: Sessao[] } = (() => {
    const cenario = typeof window === "undefined" ? "vazio" : lerCenario();
    return { cenario, sessoes: cenario === "com-estrutura" ? estruturaExistente() : [] };
})();
const ouvintes = new Set<() => void>();
const emitir = () => ouvintes.forEach((o) => o());

export function useEstrutura() {
    return useSyncExternalStore(
        (o) => {
            ouvintes.add(o);
            return () => ouvintes.delete(o);
        },
        () => estado,
        () => estado,
    );
}

export function lerEstrutura() {
    return estado;
}

/** Troca o cenário e recomeça a estrutura do zero. */
export function definirCenario(cenario: Cenario) {
    try {
        window.localStorage.setItem(CHAVE_CENARIO, cenario);
    } catch {
        /* sem storage: vale só nesta visita */
    }
    estado = { cenario, sessoes: cenario === "com-estrutura" ? estruturaExistente() : [] };
    emitir();
}

/** Acrescenta a estrutura importada. Nada do que já existe muda (hipótese do experimento). */
export function adicionarImportadas(novas: Sessao[]) {
    estado = {
        ...estado,
        sessoes: [...estado.sessoes.map((s) => ({ ...s, importada: false })), ...novas.map((s) => ({ ...s, importada: true }))].sort((a, b) =>
            ordenavel(a).localeCompare(ordenavel(b)),
        ),
    };
    emitir();
}

const ordenavel = (s: Sessao) => {
    const [d, m, a] = s.data.split("/");
    return `${a}${m}${d}${s.hora}`;
};
