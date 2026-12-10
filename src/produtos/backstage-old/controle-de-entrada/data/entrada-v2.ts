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

export interface SessaoV2 {
    id: string;
    /** Início da sessão, em ISO. */
    inicio: string;
}

export interface EventoV2 {
    id: string;
    nome: string;
    local: string;
    capa: string;
    /** Sessões do dia (ou de outro dia, nos eventos fora da busca). Um evento pode ter várias. */
    sessoes: SessaoV2[];
}

const HORA = 3600_000;
const agoraHora = (() => {
    const d = new Date();
    d.setMinutes(0, 0, 0);
    return d.getTime();
})();
const emHoras = (h: number) => new Date(agoraHora + h * HORA).toISOString();
const sessoes = (...horas: number[]): SessaoV2[] => horas.map((h, i) => ({ id: `s${i + 1}`, inicio: emHoras(h) }));

// Capas: os mesmos pôsteres dos eventos fictícios do Backstage antigo; eventos do mesmo evento físico usam a mesma.
const CAPA_SUNSET = "https://kraken.ingresse.com/event/posters/103691/large/1787000382.8580675.jpg";
const CAPA_BAILE = "https://kraken.ingresse.com/event/posters/104600/large/1786025742.4637246.jpg";
const CAPA_VERAO = "https://kraken.ingresse.com/event/posters/108467/large/1790120499.9730182.jpg";
const CAPA_ROCK = "https://kraken.ingresse.com/event/posters/108847/large/1790802263.758427.jpg";
const CAPA_CLASSICA = "https://kraken.ingresse.com/event/posters/108445/large/1790030930.3048496.jpg";
const CAPA_STANDUP = "https://kraken.ingresse.com/event/posters/94311/large/1779136499.7231941.jpg";
const CAPA_JAZZ = "https://kraken.ingresse.com/event/posters/88741/large/1777059599.2681417.jpg";
const CAPA_PLANETARIO = "https://kraken.ingresse.com/event/posters/97574/large/1780073864.711198.jpg";

/** Cada evento é diferente (nome e capa); variam o número de sessões e a situação de cada uma. */
export const EVENTOS_V2: EventoV2[] = [
    // Seis sessões no dia: cinco com a entrada aberta e a última ainda por abrir.
    { id: "52500", nome: "Planetário: Viagem ao Sistema Solar", local: "Planetário do Ibirapuera, São Paulo", capa: CAPA_PLANETARIO, sessoes: sessoes(-2, -1, 0, 1, 2, 4) },
    // Duas sessões: a segunda ainda não abriu a entrada (aparece no card, fora da busca).
    { id: "52344", nome: "Rock na Praça", local: "Praça da Apoteose, Rio de Janeiro", capa: CAPA_ROCK, sessoes: sessoes(-1, 5) },
    // Uma sessão só: sem escolha de sessão.
    { id: "51027", nome: "Baile da Ilha", local: "Clube Atlético Paulistano, São Paulo", capa: CAPA_BAILE, sessoes: sessoes(1) },
    // Três sessões no mesmo dia, todas com a entrada aberta.
    { id: "52110", nome: "Festival de Verão", local: "Parque Villa-Lobos, São Paulo", capa: CAPA_VERAO, sessoes: sessoes(-2, 0, 2) },
    { id: "48213", nome: "Sunset Festival", local: "Allianz Parque, São Paulo", capa: CAPA_SUNSET, sessoes: sessoes(-1) },
    // Nome longo, para testar o corte no card e na linha.
    { id: "48215", nome: "Noite de Stand-up: Lista de convidados e imprensa", local: "Teatro Gazeta, São Paulo", capa: CAPA_STANDUP, sessoes: sessoes(-1) },
    // Fora da busca: encerrado ontem e outro que só começa amanhã.
    { id: "47790", nome: "Noite Clássica", local: "Sala São Paulo, São Paulo", capa: CAPA_CLASSICA, sessoes: sessoes(-26) },
    { id: "48230", nome: "Jazz no Parque", local: "Parque Ibirapuera, São Paulo", capa: CAPA_JAZZ, sessoes: sessoes(23) },
];

export const janelaDe = (s: SessaoV2) => {
    const ini = new Date(s.inicio).getTime();
    return { abre: ini - JANELA_ABRE_ANTES_H * HORA, fecha: ini + JANELA_FECHA_DEPOIS_H * HORA };
};

export type SituacaoOperacao = "em-operacao" | "encerrado" | "nao-comecou";
export function situacaoSessao(s: SessaoV2, agora = Date.now()): SituacaoOperacao {
    const { abre, fecha } = janelaDe(s);
    if (agora < abre) return "nao-comecou";
    if (agora > fecha) return "encerrado";
    return "em-operacao";
}
/** Evento em operação = pelo menos uma sessão com a entrada aberta. */
export function situacao(e: EventoV2): SituacaoOperacao {
    const ss = e.sessoes.map((s) => situacaoSessao(s));
    if (ss.includes("em-operacao")) return "em-operacao";
    return ss.every((x) => x === "encerrado") ? "encerrado" : "nao-comecou";
}

export const sessoesEmOperacao = (e: EventoV2) => e.sessoes.filter((s) => situacaoSessao(s) === "em-operacao");
/** Sessões que o card mostra: as abertas e as que ainda vão abrir (as encerradas saem). */
export const sessoesDoCard = (e: EventoV2) => e.sessoes.filter((s) => situacaoSessao(s) !== "encerrado");
export const eventosEmOperacao = () => EVENTOS_V2.filter((e) => situacao(e) === "em-operacao");
export const eventosForaDaBusca = () => EVENTOS_V2.filter((e) => situacao(e) !== "em-operacao");
export const eventoV2 = (id: string) => EVENTOS_V2.find((e) => e.id === id);

/* ------------------------------ Ingressos ------------------------------ */

const PRE = ["Ana", "Bruno", "Camila", "Diego", "Eduarda", "Felipe", "Gabriela", "Henrique", "Isabela", "João Pedro", "Karina", "Lucas", "Letícia", "Nicolas", "Olívia", "Pedro", "Rafaela", "Samuel", "Tatiane", "Vinícius", "Yasmin", "André", "Bianca", "Caio", "Débora", "Enzo", "Fernanda", "Gustavo", "Helena", "Igor", "Juliana", "Leonardo", "Manuela", "Murilo", "Paula", "Renan", "Sofia", "Thiago", "Valéria", "Wesley"];
const SOB = ["Souza", "Carvalho", "Rocha", "Martins", "Lima", "Andrade", "Nunes", "Costa", "Ferreira", "Alves", "Ribeiro", "Teixeira", "Barros", "Mendes", "Dias", "Moreira", "Pires", "Freitas", "Gomes", "Cardoso", "Campos", "Araújo", "Batista", "Correia", "Pinto", "Vieira", "Ramos", "Santana"];
const OPERADORES = ["Carla (Portão 1)", "Rafael (Portão 2)", "Portão VIP"];

/** Quantos ingressos por sessão e de onde vêm, por evento: online, PDV, promoters (cortesia)… */
const PERFIL: Record<string, { qtd: number; origens: Plataforma[] }> = {
    "48213": { qtd: 70, origens: ["site", "site", "app"] },
    "48215": { qtd: 25, origens: ["cortesia"] },
    "51027": { qtd: 45, origens: ["site", "app", "bilheteria"] },
    "52500": { qtd: 20, origens: ["site", "app", "bilheteria"] },
    "52110": { qtd: 40, origens: ["site", "app", "pdv"] },
    "52344": { qtd: 30, origens: ["site", "app", "bilheteria"] },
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

/** Casos para testar a busca (nomes que o gerador não produz). Sem `sessao`, o ingresso é da sessão 1. */
const CURADOS: Record<string, Array<Omit<IngressoEntrada, "id" | "sessaoId" | "codigo"> & { sufixo: string; sessao?: string }>> = {
    // Mesma pessoa em duas sessões do mesmo evento (14h e 18h, por exemplo).
    "52110": [
        { nome: "Lucas Prado", email: "lucas.prado@email.com", documento: "614.205.873-18", plataforma: "site", ...grupo("pista", "pista-inteira"), validacao: null, sufixo: "908" },
        { nome: "Lucas Prado", email: "lucas.prado@email.com", documento: "614.205.873-18", plataforma: "app", ...grupo("pista-premium", "premium-inteira"), validacao: null, sufixo: "909", sessao: "s3" },
    ],
    // Mesma pessoa em dois eventos diferentes (online e promoters).
    "48213": [
        { nome: "Mariana Duarte", email: "mariana.duarte@email.com", documento: "318.402.557-21", plataforma: "site", ...grupo("pista", "pista-inteira"), validacao: null, sufixo: "901" },
        // Mesma pessoa em dois eventos (online num, PDV no outro).
        { nome: "Rafael Monteiro", email: "rafael.monteiro@email.com", documento: "227.915.648-03", plataforma: "app", ...grupo("pista-premium", "premium-inteira"), validacao: null, sufixo: "902" },
    ],
    "48215": [{ nome: "Mariana Duarte", email: "mariana.duarte@email.com", documento: "318.402.557-21", plataforma: "cortesia", ...grupo("camarote", "camarote-open-bar"), validacao: null, sufixo: "904" }],
    // Um resultado só, já validado.
    "51027": [
        { nome: "Rafael Monteiro", email: "rafael.monteiro@email.com", documento: "227.915.648-03", plataforma: "pdv", ...grupo("pista", "pista-meia"), validacao: null, sufixo: "903" },
        { nome: "Otávio Lemos", email: "otavio.lemos@email.com", documento: "406.118.392-70", plataforma: "bilheteria", ...grupo("pista", "pista-inteira"), validacao: { em: emHoras(-0.5), canal: "app", por: "Carla (Portão 1)" }, sufixo: "905" },
    ],
    // Só em eventos fora da busca: não aparece.
    "47790": [{ nome: "Beatriz Nogueira", email: "beatriz.nogueira@email.com", documento: "519.730.284-66", plataforma: "site", ...grupo("pista", "pista-inteira"), validacao: { em: emHoras(-25), canal: "app", por: "Portão VIP" }, sufixo: "906" }],
    "48230": [{ nome: "Beatriz Nogueira", email: "beatriz.nogueira@email.com", documento: "519.730.284-66", plataforma: "app", ...grupo("pista-premium", "premium-meia"), validacao: null, sufixo: "907" }],
};

function gerarV2(e: EventoV2): IngressoEntrada[] {
    const r = aleatorio(Number(e.id));
    const perfil = PERFIL[e.id];
    const lista: IngressoEntrada[] = [];
    for (const [si, sessao] of e.sessoes.entries()) {
    const { abre } = janelaDe(sessao);
    const ate = Math.min(Date.now(), janelaDe(sessao).fecha);
    const operou = situacaoSessao(sessao) !== "nao-comecou";
    for (let n = 0; n < perfil.qtd; n++) {
        const i = si * 100 + n;
        const nome = `${PRE[Math.floor(r() * PRE.length)]} ${SOB[Math.floor(r() * SOB.length)]}`;
        const [primeiro, ...resto] = semAcento(nome).toLowerCase().split(" ");
        const plataforma = perfil.origens[Math.floor(r() * perfil.origens.length)];
        const sorteio = r();
        const g = GRUPOS[plataforma === "cortesia" ? (sorteio < 0.6 ? 2 : 3) : sorteio < 0.55 ? 0 : sorteio < 0.85 ? 1 : 2];
        const t = g.tipos[Math.floor(r() * g.tipos.length)];
        const validado = operou && r() < 0.35;
        lista.push({
            id: `${e.id}-${i}`,
            sessaoId: sessao.id,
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
    }
    for (const c of CURADOS[e.id] ?? []) {
        const { sufixo, sessao, ...resto } = c;
        lista.push({ ...resto, id: `${e.id}-c${sufixo}`, sessaoId: sessao ?? "s1", codigo: `05${e.id}482${sufixo}` });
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
    return e ? e.sessoes : sessoesDoEvento(evento.data);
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
        eventos.push(comData({ id: e.id, nome: e.nome, produtor: base.produtor, cover: e.capa, status: "publicado" as const, data: e.sessoes[0].inicio, local: e.local }));
    }
}

/* ------------------------------ Busca da organização ------------------------------ */

export interface ResultadoBusca {
    ingresso: IngressoEntrada;
    evento: EventoV2;
    sessao: SessaoV2;
}

export const MIN_BUSCA = 3;

/** Filtro de sessão: "eventoId:sessaoId" (funciona com "Todos os eventos", em que a sessão identifica o evento). */
export const chaveSessao = (eventoId: string, sessaoId: string) => `${eventoId}:${sessaoId}`;

/**
 * Busca em nome, CPF/documento e código, só nas sessões em operação; um resultado por ingresso.
 * Com evento ou sessão escolhidos, o termo pode ficar vazio: devolve o recorte inteiro (hipótese da V2).
 */
export function buscarNaOrganizacao(termo: string, filtro: { eventoId?: string | null; sessao?: string | null } = {}): ResultadoBusca[] {
    const q = normalizar(termo.trim());
    if (q.length < MIN_BUSCA && !filtro.eventoId && !filtro.sessao) return [];
    return eventosEmOperacao()
        .filter((e) => !filtro.eventoId || e.id === filtro.eventoId)
        .flatMap((evento) => {
            const abertas = sessoesEmOperacao(evento).filter((s) => !filtro.sessao || chaveSessao(evento.id, s.id) === filtro.sessao);
            return ingressosDoEvento({ id: evento.id, data: evento.sessoes[0].inicio })
                .filter((i) => abertas.some((s) => s.id === i.sessaoId))
                .filter((i) => q.length < MIN_BUSCA || [i.nome, i.documento, i.codigo].some((c) => normalizar(c).includes(q)))
                .map((ingresso) => ({ ingresso, evento, sessao: abertas.find((s) => s.id === ingresso.sessaoId)! }));
        })
        .sort(
            (a, b) =>
                a.ingresso.nome.localeCompare(b.ingresso.nome, "pt-BR") ||
                a.evento.id.localeCompare(b.evento.id) ||
                a.sessao.inicio.localeCompare(b.sessao.inicio),
        );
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
export const rotuloSessaoV2 = (s: SessaoV2) => `Sessão de ${ehHoje(s.inicio) ? "hoje" : diaMes(s.inicio)} às ${hora(s.inicio)}`;

/** "20h". */
export const horaSessao = (s: SessaoV2) => hora(s.inicio);

/** "Qua, 09 dez". */
export function dataEvento(e: EventoV2) {
    const d = new Date(e.sessoes[0].inicio);
    const p = new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "2-digit", month: "short" }).formatToParts(d);
    const v = (t: string) => p.find((x) => x.type === t)?.value.replace(".", "") ?? "";
    const dia = v("weekday");
    return `${dia.charAt(0).toUpperCase()}${dia.slice(1)}, ${v("day")} ${v("month")}`;
}

/** Hora em que a entrada da sessão abre, ex.: "19h". */
export const aberturaSessao = (s: SessaoV2) => hora(janelaDe(s).abre);
