/**
 * Controle de entrada V2: eventos da organização e os ingressos de cada um, compartilhados entre a busca
 * da organização e a tela do evento (validar num lugar aparece no outro). Tudo fictício e em memória;
 * os horários são relativos à hora em que o protótipo abre, para sempre haver eventos em operação.
 */
import { useSyncExternalStore } from "react";
import { comData, eventos, type Evento } from "../../eventos/data/eventos";
import { GRUPOS, gerarIngressos, normalizar, sessoesDoEvento, type IngressoEntrada, type Plataforma, type Sessao } from "./ingressos-entrada";

/* ------------------------------ Janela de operação ------------------------------ */

/** HIPÓTESE da V2 (a validar com produto e engenharia): a entrada de uma sessão abre 2 h antes do início e fecha 8 h depois. */
export const JANELA_ABRE_ANTES_H = 2;
export const JANELA_FECHA_DEPOIS_H = 8;

export interface EventoV2 {
    id: string;
    nome: string;
    local: string;
    /** Início da sessão, em ISO. Cada evento da V2 tem uma sessão. */
    inicio: string;
}

const HORA = 3600_000;
const agoraHora = (() => {
    const d = new Date();
    d.setMinutes(0, 0, 0);
    return d.getTime();
})();
const emHoras = (h: number) => new Date(agoraHora + h * HORA).toISOString();

/** Um evento físico (Sunset Festival) cadastrado em vários eventos; dois têm o mesmo nome. */
export const EVENTOS_V2: EventoV2[] = [
    { id: "48213", nome: "Sunset Festival", local: "Allianz Parque, São Paulo", inicio: emHoras(-1) },
    { id: "48214", nome: "Sunset Festival", local: "Allianz Parque, São Paulo", inicio: emHoras(-1) },
    { id: "48215", nome: "Sunset Festival - Promoters", local: "Allianz Parque, São Paulo", inicio: emHoras(-1) },
    { id: "51027", nome: "Baile da Ilha", local: "Clube Atlético Paulistano, São Paulo", inicio: emHoras(1) },
    // Fora da busca: encerrado ontem e outro que só começa amanhã (mesmo nome, ID diferente).
    { id: "47790", nome: "Noite Clássica", local: "Sala São Paulo, São Paulo", inicio: emHoras(-26) },
    { id: "48230", nome: "Sunset Festival", local: "Allianz Parque, São Paulo", inicio: emHoras(23) },
];

export const janelaDe = (e: EventoV2) => {
    const ini = new Date(e.inicio).getTime();
    return { abre: ini - JANELA_ABRE_ANTES_H * HORA, fecha: ini + JANELA_FECHA_DEPOIS_H * HORA };
};

export type SituacaoOperacao = "em-operacao" | "encerrado" | "nao-comecou";
export function situacao(e: EventoV2, agora = Date.now()): SituacaoOperacao {
    const { abre, fecha } = janelaDe(e);
    if (agora < abre) return "nao-comecou";
    if (agora > fecha) return "encerrado";
    return "em-operacao";
}

export const eventosEmOperacao = () => EVENTOS_V2.filter((e) => situacao(e) === "em-operacao");
export const eventosForaDaBusca = () => EVENTOS_V2.filter((e) => situacao(e) !== "em-operacao");
export const eventoV2 = (id: string) => EVENTOS_V2.find((e) => e.id === id);

/* ------------------------------ Ingressos ------------------------------ */

const PRE = ["Ana", "Bruno", "Camila", "Diego", "Eduarda", "Felipe", "Gabriela", "Henrique", "Isabela", "João Pedro", "Karina", "Lucas", "Letícia", "Nicolas", "Olívia", "Pedro", "Rafaela", "Samuel", "Tatiane", "Vinícius", "Yasmin", "André", "Bianca", "Caio", "Débora", "Enzo", "Fernanda", "Gustavo", "Helena", "Igor", "Juliana", "Leonardo", "Manuela", "Murilo", "Paula", "Renan", "Sofia", "Thiago", "Valéria", "Wesley"];
const SOB = ["Souza", "Carvalho", "Rocha", "Martins", "Lima", "Andrade", "Nunes", "Costa", "Ferreira", "Alves", "Ribeiro", "Teixeira", "Barros", "Mendes", "Dias", "Moreira", "Pires", "Freitas", "Gomes", "Cardoso", "Campos", "Araújo", "Batista", "Correia", "Pinto", "Vieira", "Ramos", "Santana"];
const OPERADORES = ["Carla (Portão 1)", "Rafael (Portão 2)", "Portão VIP"];

/** Quantos ingressos e de onde vêm, por evento: online, PDV, promoters (cortesia)… */
const PERFIL: Record<string, { qtd: number; origens: Plataforma[] }> = {
    "48213": { qtd: 70, origens: ["site", "site", "app"] },
    "48214": { qtd: 40, origens: ["pdv", "pdv", "bilheteria"] },
    "48215": { qtd: 25, origens: ["cortesia"] },
    "51027": { qtd: 45, origens: ["site", "app", "bilheteria"] },
    "47790": { qtd: 30, origens: ["site", "app"] },
    "48230": { qtd: 30, origens: ["site", "app"] },
};

function aleatorio(semente: number) {
    let s = semente;
    return () => {
        s = (s * 9301 + 49297) % 233280;
        return s / 233280;
    };
}
const semAcento = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "");
const cpf = (r: () => number) => {
    const n = Array.from({ length: 11 }, () => Math.floor(r() * 10)).join("");
    return `${n.slice(0, 3)}.${n.slice(3, 6)}.${n.slice(6, 9)}-${n.slice(9)}`;
};
const grupo = (id: string, tipoId: string) => {
    const g = GRUPOS.find((x) => x.id === id)!;
    const t = g.tipos.find((x) => x.id === tipoId)!;
    return { grupoId: g.id, grupo: g.nome, tipoId: t.id, tipo: t.nome };
};

/** Casos para testar a busca (nomes que o gerador não produz). */
const CURADOS: Record<string, Array<Omit<IngressoEntrada, "id" | "sessaoId" | "codigo"> & { sufixo: string }>> = {
    // Mesma pessoa em dois eventos diferentes (online e promoters).
    "48213": [
        { nome: "Mariana Duarte", email: "mariana.duarte@email.com", documento: "318.402.557-21", plataforma: "site", ...grupo("pista", "pista-inteira"), validacao: null, sufixo: "901" },
        // Mesma pessoa em dois eventos com o mesmo nome (48213 e 48214).
        { nome: "Rafael Monteiro", email: "rafael.monteiro@email.com", documento: "227.915.648-03", plataforma: "app", ...grupo("pista-premium", "premium-inteira"), validacao: null, sufixo: "902" },
    ],
    "48214": [{ nome: "Rafael Monteiro", email: "rafael.monteiro@email.com", documento: "227.915.648-03", plataforma: "pdv", ...grupo("pista", "pista-meia"), validacao: null, sufixo: "903" }],
    "48215": [{ nome: "Mariana Duarte", email: "mariana.duarte@email.com", documento: "318.402.557-21", plataforma: "cortesia", ...grupo("camarote", "camarote-open-bar"), validacao: null, sufixo: "904" }],
    // Um resultado só, já validado.
    "51027": [{ nome: "Otávio Lemos", email: "otavio.lemos@email.com", documento: "406.118.392-70", plataforma: "bilheteria", ...grupo("pista", "pista-inteira"), validacao: { em: emHoras(-0.5), canal: "app", por: "Carla (Portão 1)" }, sufixo: "905" }],
    // Só em eventos fora da busca: não aparece.
    "47790": [{ nome: "Beatriz Nogueira", email: "beatriz.nogueira@email.com", documento: "519.730.284-66", plataforma: "site", ...grupo("pista", "pista-inteira"), validacao: { em: emHoras(-25), canal: "app", por: "Portão VIP" }, sufixo: "906" }],
    "48230": [{ nome: "Beatriz Nogueira", email: "beatriz.nogueira@email.com", documento: "519.730.284-66", plataforma: "app", ...grupo("pista-premium", "premium-meia"), validacao: null, sufixo: "907" }],
};

function gerarV2(e: EventoV2): IngressoEntrada[] {
    const r = aleatorio(Number(e.id));
    const perfil = PERFIL[e.id];
    const { abre } = janelaDe(e);
    const ate = Math.min(Date.now(), janelaDe(e).fecha);
    const operou = situacao(e) !== "nao-comecou";
    const lista: IngressoEntrada[] = [];
    for (let i = 0; i < perfil.qtd; i++) {
        const nome = `${PRE[Math.floor(r() * PRE.length)]} ${SOB[Math.floor(r() * SOB.length)]}`;
        const [primeiro, ...resto] = semAcento(nome).toLowerCase().split(" ");
        const plataforma = perfil.origens[Math.floor(r() * perfil.origens.length)];
        const sorteio = r();
        const g = GRUPOS[plataforma === "cortesia" ? (sorteio < 0.6 ? 2 : 3) : sorteio < 0.55 ? 0 : sorteio < 0.85 ? 1 : 2];
        const t = g.tipos[Math.floor(r() * g.tipos.length)];
        const validado = operou && r() < 0.35;
        lista.push({
            id: `${e.id}-${i}`,
            sessaoId: "s1",
            nome,
            email: `${primeiro}.${resto.at(-1)}${Math.floor(r() * 90 + 10)}@email.com`,
            documento: cpf(r),
            plataforma,
            grupoId: g.id,
            grupo: g.nome,
            tipoId: t.id,
            tipo: t.nome,
            codigo: `05${e.id}${String(Math.floor(r() * 9e5 + 1e5))}${String(i).padStart(3, "0")}`,
            validacao: validado ? { em: new Date(abre + r() * (ate - abre)).toISOString(), canal: r() < 0.6 ? "app" : "backstage", por: OPERADORES[Math.floor(r() * 3)] } : null,
        });
    }
    for (const c of CURADOS[e.id] ?? []) {
        const { sufixo, ...resto } = c;
        lista.push({ ...resto, id: `${e.id}-c${sufixo}`, sessaoId: "s1", codigo: `05${e.id}482${sufixo}` });
    }
    return lista.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

/* ------------------------------ Store compartilhado ------------------------------ */

const store = new Map<string, IngressoEntrada[]>();
let versao = 0;
const ouvintes = new Set<() => void>();

/** Sessões do evento: a sessão única dos eventos da V2; nos outros eventos, as da V1. */
export function sessoesV2(evento: Pick<Evento, "id" | "data">): Sessao[] {
    const e = eventoV2(evento.id);
    return e ? [{ id: "s1", inicio: e.inicio }] : sessoesDoEvento(evento.data);
}

export function ingressosDoEvento(evento: Pick<Evento, "id" | "data">): IngressoEntrada[] {
    let lista = store.get(evento.id);
    if (!lista) {
        const e = eventoV2(evento.id);
        lista = e ? gerarV2(e) : gerarIngressos(evento.id, sessoesV2(evento));
        store.set(evento.id, lista);
    }
    return lista;
}

export function atualizarIngressos(eventoId: string, fn: (lista: IngressoEntrada[]) => IngressoEntrada[]) {
    const atual = store.get(eventoId);
    if (!atual) return;
    store.set(eventoId, fn(atual));
    versao++;
    ouvintes.forEach((o) => o());
}

export function useVersaoIngressos(): number {
    return useSyncExternalStore(
        (fn) => {
            ouvintes.add(fn);
            return () => ouvintes.delete(fn);
        },
        () => versao,
        () => 0,
    );
}

/** Os eventos da V2 passam a existir no Backstage (lista de eventos e card do evento), para abrir a V2 no evento. */
export function garantirEventosNoBackstage() {
    const base = eventos[0];
    for (const e of EVENTOS_V2) {
        if (eventos.some((x) => x.id === e.id)) continue;
        eventos.push(comData({ id: e.id, nome: e.nome, produtor: base.produtor, cover: base.cover, status: "publicado" as const, data: e.inicio, local: e.local }));
    }
}

/* ------------------------------ Busca da organização ------------------------------ */

export interface ResultadoBusca {
    ingresso: IngressoEntrada;
    evento: EventoV2;
}

export const MIN_BUSCA = 3;

/** Busca em nome, CPF/documento e código, só nos eventos em operação; um resultado por ingresso. */
export function buscarNaOrganizacao(termo: string): ResultadoBusca[] {
    const q = normalizar(termo.trim());
    if (q.length < MIN_BUSCA) return [];
    return eventosEmOperacao()
        .flatMap((evento) =>
            ingressosDoEvento({ id: evento.id, data: evento.inicio })
                .filter((i) => [i.nome, i.documento, i.codigo].some((c) => normalizar(c).includes(q)))
                .map((ingresso) => ({ ingresso, evento })),
        )
        .sort((a, b) => a.ingresso.nome.localeCompare(b.ingresso.nome, "pt-BR") || a.evento.id.localeCompare(b.evento.id));
}

/* ------------------------------ Formatação ------------------------------ */

const hora = (iso: number | string) => {
    const d = new Date(iso);
    return d.getMinutes() ? `${d.getHours()}h${String(d.getMinutes()).padStart(2, "0")}` : `${d.getHours()}h`;
};
const ehHoje = (t: number | string) => new Date(t).toDateString() === new Date().toDateString();
const diaMes = (t: number | string) => {
    const d = new Date(t);
    return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
};

/** "Sessão de hoje às 20h" ou "Sessão de 12/12 às 20h". */
export const rotuloSessaoV2 = (e: EventoV2) => `Sessão de ${ehHoje(e.inicio) ? "hoje" : diaMes(e.inicio)} às ${hora(e.inicio)}`;

/** "Hoje, das 18h às 2h" (janela de entrada). */
export function rotuloJanela(e: EventoV2) {
    const { abre, fecha } = janelaDe(e);
    return `${ehHoje(abre) ? "Hoje" : diaMes(abre)}, das ${hora(abre)} às ${hora(fecha)}`;
}
