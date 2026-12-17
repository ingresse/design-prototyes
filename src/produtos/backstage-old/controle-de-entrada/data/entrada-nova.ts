/**
 * Controle de entrada V2 (17/12/2026, review com Viviane Ferreira e Jeferson Assis). Usa os mesmos eventos e o
 * mesmo store de ingressos da versão em uso (`entrada-v2.ts`), com três diferenças, todas só aqui:
 * - Eventos a mais: um duplicado de um evento de hoje (lista de convidados separada) e eventos anteriores.
 * - Sem transferência pendente (no AWA a transferência não depende de aceite).
 * - Impedimentos: ingresso em revenda e ingresso bloqueado pelo antifraude (fictícios).
 * Período por data, não por horário: "Hoje" é o evento com alguma sessão na data de hoje. Sem bloqueio de horário:
 * evento futuro (ou anterior) escolhido de propósito valida normalmente.
 */
import { useSyncExternalStore } from "react";
import {
    CAPA_SUNSET,
    EVENTOS_V2,
    MIN_BUSCA,
    capaSvg,
    chaveSessao,
    ingressosDoEvento,
    registrarEventosExtras,
    sessoesEmHoras,
    type EventoV2,
    type SessaoV2,
} from "./entrada-v2";
import { normalizar, type IngressoEntrada } from "./ingressos-entrada";

/* ------------------------------ Eventos ------------------------------ */

const EXTRAS_NOVA: EventoV2[] = [
    // Duplicado (cenário que motiva a seleção de vários eventos): a lista de convidados é outro evento, mesmo dia e capa.
    { id: "48214", nome: "Sunset Festival · Lista de convidados", local: "Allianz Parque, São Paulo", capa: CAPA_SUNSET, sessoes: sessoesEmHoras(-1) },
    // Anteriores (regra a validar: operar evento que já aconteceu).
    { id: "46910", nome: "Feira do Livro Independente", local: "Biblioteca Mário de Andrade, São Paulo", capa: capaSvg("Feira", "#2b1d0e", "#c58b3a"), sessoes: sessoesEmHoras(-50) },
    { id: "46502", nome: "Virada Cultural no Centro", local: "Vale do Anhangabaú, São Paulo", capa: capaSvg("Virada", "#1a0b2e", "#e0457b"), sessoes: sessoesEmHoras(-150, -147) },
];
registrarEventosExtras(EXTRAS_NOVA);

export const EVENTOS_NOVA: EventoV2[] = [...EVENTOS_V2, ...EXTRAS_NOVA];
export const eventoNova = (id: string) => EVENTOS_NOVA.find((e) => e.id === id);

/** Hoje, próximos 7 dias (de amanhã a hoje + 7) e futuros (todos a partir de amanhã). Revisado em 17/12/2026. */
export type PeriodoNova = "hoje" | "semana" | "futuros";

const inicioDoDia = (t: number) => {
    const d = new Date(t);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
};
const HOJE = () => inicioDoDia(Date.now());
const DIA = 24 * 3600_000;
const dia = (s: SessaoV2) => inicioDoDia(new Date(s.inicio).getTime());

/** Hoje: alguma sessão na data de hoje (qualquer horário). Próximos: começa depois de hoje. Anteriores: tudo antes de hoje. */
export function periodoDoEvento(e: EventoV2): "hoje" | "proximos" | "anteriores" {
    const hoje = HOJE();
    if (e.sessoes.some((s) => dia(s) === hoje)) return "hoje";
    return e.sessoes.every((s) => dia(s) < hoje) ? "anteriores" : "proximos";
}
export const jaAconteceu = (e: EventoV2) => periodoDoEvento(e) === "anteriores";

const primeira = (e: EventoV2) => [...e.sessoes].sort((a, b) => a.inicio.localeCompare(b.inicio))[0].inicio;

export function eventosDoPeriodoNova(p: PeriodoNova, busca = ""): EventoV2[] {
    const q = normalizar(busca.trim());
    const hoje = HOJE();
    const ehFuturo = (e: EventoV2) => periodoDoEvento(e) === "proximos";
    const naSemana = (e: EventoV2) => ehFuturo(e) && e.sessoes.some((s) => dia(s) > hoje && dia(s) <= hoje + 7 * DIA);
    return EVENTOS_NOVA.filter((e) => (p === "hoje" ? periodoDoEvento(e) === "hoje" : p === "semana" ? naSemana(e) : ehFuturo(e)))
        .filter((e) => !q || normalizar(e.nome).includes(q) || e.id.includes(q))
        .sort((a, b) => primeira(a).localeCompare(primeira(b)));
}
export const amanha = () => HOJE() + DIA;

/* ------------------------------ Impedimentos ------------------------------ */

export type TipoImpedimento = "revenda" | "antifraude";
export interface Impedimento {
    tipo: TipoImpedimento;
}

/**
 * Ingressos com impedimento. Thiago Moura (Sunset Festival) e um ingresso da Cantata de Natal (futuro) estão na
 * revenda; dois ingressos gerados estão bloqueados pelo antifraude (Festival de Verão e a lista de convidados).
 */
const IMPEDIMENTOS_INICIAIS: Record<string, Impedimento> = {
    "48213-c922": { tipo: "revenda" },
    "53020-3": { tipo: "revenda" },
    "52110-7": { tipo: "antifraude" },
    "48214-4": { tipo: "antifraude" },
};
let impedimentos: Record<string, Impedimento> = { ...IMPEDIMENTOS_INICIAIS };
let versao = 0;
const ouvintes = new Set<() => void>();
const avisar = () => {
    versao++;
    ouvintes.forEach((o) => o());
};
export const impedimentoDe = (id: string): Impedimento | undefined => impedimentos[id];
/** Simulação: o titular tirou o anúncio da revenda (o ingresso volta a poder ser validado). */
export function retirarDaRevenda(id: string) {
    const { [id]: _, ...resto } = impedimentos;
    impedimentos = resto;
    avisar();
}
export function reiniciarImpedimentos() {
    impedimentos = { ...IMPEDIMENTOS_INICIAIS };
    avisar();
}
export function useVersaoImpedimentos() {
    return useSyncExternalStore(
        (o) => {
            ouvintes.add(o);
            return () => ouvintes.delete(o);
        },
        () => versao,
    );
}
export const IDS_IMPEDIDOS = Object.keys(IMPEDIMENTOS_INICIAIS);

/* ------------------------------ Busca ------------------------------ */

export interface ResultadoNova {
    ingresso: IngressoEntrada;
    evento: EventoV2;
    sessao: SessaoV2;
}

const doEvento = (e: EventoV2) =>
    ingressosDoEvento({ id: e.id, data: e.sessoes[0].inicio }).map((i) =>
        // Ingresso impedido nunca chegou a entrar (os gerados podem ter sorteado uma validação).
        i.transferencia || (IMPEDIMENTOS_INICIAIS[i.id] && i.validacao && !i.validacao.por.startsWith("Você"))
            ? { ...i, transferencia: null, validacao: IMPEDIMENTOS_INICIAIS[i.id] ? null : i.validacao }
            : i,
    );

/** Um ingresso pelo id (para os cenários: nome do ingresso gerado). */
export function ingressoNova(id: string): ResultadoNova | undefined {
    const e = eventoNova(id.split("-")[0]);
    const i = e && doEvento(e).find((x) => x.id === id);
    return e && i ? { ingresso: i, evento: e, sessao: e.sessoes.find((s) => s.id === i.sessaoId)! } : undefined;
}

/**
 * Busca em nome, CPF e código, só nos eventos escolhidos e, em cada um, só nas sessões escolhidas (sem sessão
 * escolhida, todas). Todas as sessões contam, inclusive futuras e passadas: não há janela de horário na V2.
 */
export function buscarNova(termo: string, eventoIds: string[], sessoes: string[]): ResultadoNova[] {
    const q = normalizar(termo.trim());
    if (q.length < MIN_BUSCA) return [];
    return eventoIds
        .map(eventoNova)
        .filter((e): e is EventoV2 => Boolean(e))
        .flatMap((evento) => {
            const doEv = sessoes.filter((k) => k.startsWith(`${evento.id}:`));
            const validas = evento.sessoes.filter((s) => !doEv.length || doEv.includes(chaveSessao(evento.id, s.id)));
            return doEvento(evento)
                .filter((i) => validas.some((s) => s.id === i.sessaoId))
                .filter((i) => [i.nome, i.documento, i.codigo].some((c) => normalizar(c).includes(q)))
                .map((ingresso) => ({ ingresso, evento, sessao: validas.find((s) => s.id === ingresso.sessaoId)! }));
        })
        .sort((a, b) => a.ingresso.nome.localeCompare(b.ingresso.nome, "pt-BR") || a.evento.id.localeCompare(b.evento.id) || a.sessao.inicio.localeCompare(b.sessao.inicio));
}
