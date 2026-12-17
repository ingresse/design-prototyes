/**
 * Controle de entrada V2: eventos da organização e os ingressos de cada um, compartilhados entre a busca
 * da organização e a tela do evento (validar num lugar aparece no outro). Tudo fictício e em memória;
 * os horários são relativos à hora em que o protótipo abre, para sempre haver eventos em operação.
 */
import { useSyncExternalStore } from "react";
import { comData, eventos, type Evento } from "../../eventos/data/eventos";
import { GRUPOS, gerarIngressos, normalizar, sessoesDoEvento, type IngressoEntrada, type Plataforma, type Sessao } from "./ingressos-entrada";
import { reiniciarHistorico } from "./historico-entrada";

/* ------------------------------ Janela de operação ------------------------------ */

/** HIPÓTESE da V2 (a validar com produto e engenharia): a entrada de uma sessão abre 2 h antes do início e fecha 8 h depois. */
export const JANELA_ABRE_ANTES_H = 2;
export const JANELA_FECHA_DEPOIS_H = 8;

export interface SessaoV2 {
    id: string;
    /** Início da sessão, em ISO. */
    inicio: string;
    /** Abertura da entrada, quando não segue a regra das 2 h antes (ex.: sessões do mesmo dia que abrem juntas). */
    abre?: string;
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
export const emHoras = (h: number) => new Date(agoraHora + h * HORA).toISOString();
export const sessoesEmHoras = (...horas: number[]) => sessoes(...horas);
const sessoes = (...horas: number[]): SessaoV2[] => horas.map((h, i) => ({ id: `s${i + 1}`, inicio: emHoras(h) }));
/** Réveillon: datas fixas (31/12 e 01/01 do ano corrente), para testar a virada do ano. */
const anoReveillon = new Date().getMonth() === 0 && new Date().getDate() <= 2 ? new Date().getFullYear() - 1 : new Date().getFullYear();
const dataFixa = (ano: number, mes: number, dia: number, h: number) => new Date(ano, mes, dia, h).toISOString();

/** Capa simples (SVG) para os eventos sem pôster no protótipo. */
export const capaSvg = (titulo: string, de: string, ate: string) =>
    `data:image/svg+xml;utf8,${encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400" viewBox="0 0 300 400"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${de}"/><stop offset="1" stop-color="${ate}"/></linearGradient></defs><rect width="300" height="400" fill="url(#g)"/><circle cx="220" cy="90" r="46" fill="#fff" opacity=".18"/><circle cx="70" cy="150" r="22" fill="#fff" opacity=".12"/><text x="24" y="330" fill="#fff" font-family="Arial, sans-serif" font-weight="700" font-size="40">${titulo}</text></svg>`,
    )}`;

// Capas: os mesmos pôsteres dos eventos fictícios do Backstage antigo; eventos do mesmo evento físico usam a mesma.
export const CAPA_SUNSET = "https://kraken.ingresse.com/event/posters/103691/large/1787000382.8580675.jpg";
const CAPA_BAILE = "https://kraken.ingresse.com/event/posters/104600/large/1786025742.4637246.jpg";
const CAPA_VERAO = "https://kraken.ingresse.com/event/posters/108467/large/1790120499.9730182.jpg";
const CAPA_ROCK = "https://kraken.ingresse.com/event/posters/108847/large/1790802263.758427.jpg";
const CAPA_CLASSICA = "https://kraken.ingresse.com/event/posters/108445/large/1790030930.3048496.jpg";
const CAPA_STANDUP = "https://kraken.ingresse.com/event/posters/94311/large/1779136499.7231941.jpg";
const CAPA_JAZZ = "https://kraken.ingresse.com/event/posters/88741/large/1777059599.2681417.jpg";
const CAPA_PLANETARIO = "https://kraken.ingresse.com/event/posters/97574/large/1780073864.711198.jpg";
const CAPA_REVEILLON = capaSvg("Réveillon", "#0b1d4d", "#c7922b");
const CAPA_CANTATA = capaSvg("Cantata", "#0f3d2e", "#b3261e");

/** Eventos futuros a mais (nomes fictícios), espalhados pelas próximas semanas. */
function EXTRAS(): EventoV2[] {
    const lista: Array<[string, string, string, string, number[]]> = [
        ["Samba de Domingo", "Casa de Bamba, São Paulo", "#7a1f2b", "#f2a93b", [44]],
        ["Feira de Vinhos", "Jockey Club, São Paulo", "#3b0d2e", "#9b2d5a", [52, 56]],
        ["Corrida Noturna 10K", "Marginal Pinheiros, São Paulo", "#0b2a3a", "#1f9bb5", [70]],
        ["Orquestra de Câmara", "Theatro Municipal, Rio de Janeiro", "#1b1b2f", "#6b5b95", [78]],
        ["Festa Junina Fora de Época", "Arena Anhembi, São Paulo", "#5a2d0c", "#e3a018", [122]],
        ["Stand-up: Segunda Rodada", "Teatro Gazeta, São Paulo", "#202020", "#d6452a", [140, 143]],
        ["Encontro de Food Trucks", "Parque da Juventude, São Paulo", "#164a2b", "#8bc34a", [150]],
        ["Show Acústico ao Pôr do Sol", "Mirante 9 de Julho, São Paulo", "#4a1942", "#ff8a5b", [166]],
        ["Balé: O Quebra-Nozes", "Teatro Alfa, São Paulo", "#0d1b4c", "#c9a227", [190, 194, 214]],
        ["Festival Eletrônico", "Autódromo de Interlagos, São Paulo", "#0a0a23", "#7b2ff7", [212]],
        ["Natal Iluminado", "Parque Ibirapuera, São Paulo", "#0f3d2e", "#d4af37", [260]],
        ["Pagode na Laje", "Clube Homs, São Paulo", "#3a1c0f", "#e86f2c", [284]],
        ["Cinema ao Ar Livre", "Praça Roosevelt, São Paulo", "#101820", "#f2aa4c", [300]],
        ["Show de Mágica Infantil", "Teatro Folha, São Paulo", "#26115a", "#ff5fa2", [330, 334]],
        ["Pré-Réveillon na Praia", "Praia do Forte, Bahia", "#002b49", "#25a7a1", [430]],
        ["Ressaca de Ano-Novo", "Clube Atlético Paulistano, São Paulo", "#2e2e2e", "#f05454", [520]],
    ];
    return lista.map(([nome, local, de, ate, horas], i) => ({ id: String(53200 + i * 7), nome, local, capa: capaSvg(nome.split(" ")[0], de, ate), sessoes: sessoes(...horas) }));
}

/** Cada evento é diferente (nome e capa); variam o número de sessões e a situação de cada uma. */
export const EVENTOS_V2: EventoV2[] = [
    // Doze sessões no dia, uma por hora, todas com a entrada aberta: a entrada do dia abre junto para todas (testa o card com muitas sessões).
    { id: "52500", nome: "Planetário: Viagem ao Sistema Solar", local: "Planetário do Ibirapuera, São Paulo", capa: CAPA_PLANETARIO, sessoes: sessoes(-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6).map((s) => ({ ...s, abre: emHoras(-7) })) },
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
    // Futuros (feedback da operação): dentro da semana e o Réveillon, com uma sessão no dia 31 e outra no dia 01.
    { id: "53020", nome: "Cantata de Natal", local: "Catedral da Sé, São Paulo", capa: CAPA_CANTATA, sessoes: sessoes(98, 101) },
    {
        id: "53100",
        nome: "Réveillon na Orla",
        local: "Praia de Copacabana, Rio de Janeiro",
        capa: CAPA_REVEILLON,
        sessoes: [
            { id: "s1", inicio: dataFixa(anoReveillon, 11, 31, 22) },
            { id: "s2", inicio: dataFixa(anoReveillon + 1, 0, 1, 16) },
        ],
    },
    // Volume (PROPOSTA de período): mais eventos futuros, para testar a lista com 25 eventos.
    ...EXTRAS(),
];

export const janelaDe = (s: SessaoV2) => {
    const ini = new Date(s.inicio).getTime();
    return { abre: s.abre ? new Date(s.abre).getTime() : ini - JANELA_ABRE_ANTES_H * HORA, fecha: ini + JANELA_FECHA_DEPOIS_H * HORA };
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

/* ------------------------------ Período (proposta) ------------------------------ */

/**
 * PROPOSTA (feedback da operação, 11/12/2026): além de "agora", mostrar eventos atuais e futuros. Passados ficam de
 * fora. "Hoje" é o dia de operação: vai até as 6h do dia seguinte, para a madrugada contar como a mesma noite.
 */
export type Periodo = "agora" | "hoje" | "semana" | "todos";
export const FIM_DIA_OPERACAO_H = 6;
const fimDoDiaDeOperacao = (agora = new Date()) => {
    const d = new Date(agora);
    if (d.getHours() >= FIM_DIA_OPERACAO_H) d.setDate(d.getDate() + 1);
    d.setHours(FIM_DIA_OPERACAO_H, 0, 0, 0);
    return d.getTime();
};
/** Próxima sessão que ainda não acabou (aberta ou por abrir). */
export const proximaSessao = (e: EventoV2) => sessoesDoCard(e).sort((a, b) => a.inicio.localeCompare(b.inicio))[0];
/** Eventos atuais e futuros: pelo menos uma sessão que ainda não encerrou. É onde a busca procura. */
export const eventosAtivos = () =>
    EVENTOS_V2.filter((e) => sessoesDoCard(e).length > 0).sort(
        (a, b) => Number(situacao(b) === "em-operacao") - Number(situacao(a) === "em-operacao") || proximaSessao(a).inicio.localeCompare(proximaSessao(b).inicio),
    );
export function eventosDoPeriodo(p: Periodo): EventoV2[] {
    const limite = p === "hoje" ? fimDoDiaDeOperacao() : p === "semana" ? Date.now() + 7 * 24 * HORA : Infinity;
    return eventosAtivos().filter((e) =>
        p === "agora" ? situacao(e) === "em-operacao" : sessoesDoCard(e).some((s) => situacaoSessao(s) === "em-operacao" || new Date(s.inicio).getTime() < limite),
    );
}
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
    "53020": { qtd: 15, origens: ["site", "bilheteria"] },
    "53100": { qtd: 25, origens: ["site", "app", "pdv"] },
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
    // Um ingresso só, na última sessão do Festival de Verão (ninguém tem dois ingressos no mesmo dia).
    "52110": [
        { nome: "Lucas Prado", email: "lucas.prado@email.com", documento: "614.205.873-18", plataforma: "app", ...grupo("pista-premium", "premium-inteira"), validacao: null, sufixo: "909", sessao: "s3" },
        // Histórico (16/12/2026): validado na catraca, desfeito pelo suporte; volta a poder validar.
        { nome: "Camila Brandão", email: "camila.brandao@email.com", documento: "391.076.215-88", plataforma: "site", ...grupo("pista", "pista-meia"), validacao: null, sufixo: "921" },
        // Titular com três ingressos, em dias diferentes (CEV3-11): hoje aqui, amanhã no Jazz e na Cantata.
        { nome: "Paulo Rezende", email: "paulo.rezende@email.com", documento: "684.209.531-76", plataforma: "site", ...grupo("pista-premium", "premium-inteira"), validacao: null, sufixo: "923", sessao: "s2" },
    ],
    // Mesma pessoa em dois eventos diferentes, em dias diferentes (online hoje; lista de promoter no dia 20).
    "48213": [
        { nome: "Mariana Duarte", email: "mariana.duarte@email.com", documento: "318.402.557-21", plataforma: "site", ...grupo("pista", "pista-inteira"), validacao: null, sufixo: "901" },
        // Mesma pessoa em dois eventos, em dias diferentes (online hoje; PDV no dia 16).
        { nome: "Rafael Monteiro", email: "rafael.monteiro@email.com", documento: "227.915.648-03", plataforma: "app", ...grupo("pista-premium", "premium-inteira"), validacao: null, sufixo: "902" },
        // Histórico (16/12/2026): validado manualmente no Backstage pelo suporte.
        { nome: "Gabriel Fontes", email: "gabriel.fontes@email.com", documento: "248.551.930-17", plataforma: "site", ...grupo("pista", "pista-inteira"), validacao: { em: emHoras(-40 / 60), canal: "backstage", por: "Júlia (Suporte)" }, sufixo: "920" },
        // Transferência pendente: enviada pelo titular há pouco mais de 3 h, ainda não aceita. Não valida.
        { nome: "Thiago Moura", email: "thiago.moura@email.com", documento: "507.623.418-09", plataforma: "app", ...grupo("pista-premium", "premium-meia"), validacao: null, sufixo: "922", transferencia: { paraNome: "Bruna Távora", paraEmail: "bruna.tavora@email.com", enviadaEm: emHoras(-190 / 60) } },
    ],
    "53235": [{ nome: "Mariana Duarte", email: "mariana.duarte@email.com", documento: "318.402.557-21", plataforma: "cortesia", ...grupo("camarote", "camarote-open-bar"), validacao: null, sufixo: "904" }],
    "53200": [{ nome: "Rafael Monteiro", email: "rafael.monteiro@email.com", documento: "227.915.648-03", plataforma: "pdv", ...grupo("pista", "pista-meia"), validacao: null, sufixo: "903" }],
    // Um resultado só, já validado.
    "51027": [
        // Disponível para validar, sem nenhum registro no histórico (estado vazio).
        { nome: "Renata Siqueira", email: "renata.siqueira@email.com", documento: "135.884.207-42", plataforma: "bilheteria", ...grupo("pista", "pista-inteira"), validacao: null, sufixo: "926" },
        { nome: "Otávio Lemos", email: "otavio.lemos@email.com", documento: "406.118.392-70", plataforma: "bilheteria", ...grupo("pista", "pista-inteira"), validacao: { em: emHoras(-0.5), canal: "app", por: "Carla (Portão 1)" }, sufixo: "905" },
    ],
    // Só em eventos fora da busca: não aparece.
    "47790": [{ nome: "Beatriz Nogueira", email: "beatriz.nogueira@email.com", documento: "519.730.284-66", plataforma: "site", ...grupo("pista", "pista-inteira"), validacao: { em: emHoras(-25), canal: "app", por: "Portão VIP" }, sufixo: "906" }],
    // Réveillon: a mesma pessoa no dia 31 e no dia 01.
    "53100": [
        { nome: "Marcelo Tavares", email: "marcelo.tavares@email.com", documento: "702.448.193-55", plataforma: "site", ...grupo("camarote", "camarote-open-bar"), validacao: null, sufixo: "910" },
        { nome: "Marcelo Tavares", email: "marcelo.tavares@email.com", documento: "702.448.193-55", plataforma: "site", ...grupo("pista", "pista-inteira"), validacao: null, sufixo: "911", sessao: "s2" },
    ],
    "48230": [
        { nome: "Beatriz Nogueira", email: "beatriz.nogueira@email.com", documento: "519.730.284-66", plataforma: "app", ...grupo("pista-premium", "premium-meia"), validacao: null, sufixo: "907" },
        { nome: "Paulo Rezende", email: "paulo.rezende@email.com", documento: "684.209.531-76", plataforma: "app", ...grupo("pista", "pista-inteira"), validacao: null, sufixo: "924" },
    ],
    "53020": [{ nome: "Paulo Rezende", email: "paulo.rezende@email.com", documento: "684.209.531-76", plataforma: "bilheteria", ...grupo("pista", "pista-meia"), validacao: null, sufixo: "925" }],
};

/**
 * Nomes sem repetição na organização inteira: uma pessoa não pode estar em dois eventos ao mesmo tempo, e homônimos
 * com CPFs diferentes confundem quem testa. Todas as combinações nome + sobrenome são embaralhadas uma vez (semente
 * fixa) e cada evento recebe uma fatia própria, na ordem de EVENTOS_V2, independente da ordem em que é aberto.
 * A mesma pessoa em mais de um ingresso só existe nos casos curados (CURADOS), conferidos à mão.
 */
let proximoInicioExtra = 0;
const qtdPorSessao = (id: string) => (PERFIL[id] ?? { qtd: 12 }).qtd;
const NOMES_UNICOS = (() => {
    const todos = PRE.flatMap((p) => SOB.map((s) => `${p} ${s}`));
    const r = aleatorio(20261214);
    for (let i = todos.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        [todos[i], todos[j]] = [todos[j], todos[i]];
    }
    return todos;
})();
const INICIO_DOS_NOMES: Record<string, number> = (() => {
    const inicio: Record<string, number> = {};
    let n = 0;
    for (const e of EVENTOS_V2) {
        inicio[e.id] = n;
        n += qtdPorSessao(e.id) * e.sessoes.length;
    }
    if (n > NOMES_UNICOS.length) throw new Error(`Faltam nomes: ${n} ingressos para ${NOMES_UNICOS.length} nomes`);
    proximoInicioExtra = n;
    return inicio;
})();

/**
 * Eventos que só a nova V2 (17/12/2026) usa: duplicado de um evento de hoje e eventos anteriores. Ficam fora de
 * EVENTOS_V2, para a versão em uso não mudar; os nomes continuam únicos (cada um recebe a fatia seguinte).
 */
const EXTRAS_REGISTRADOS = new Map<string, EventoV2>();
export function registrarEventosExtras(lista: EventoV2[]) {
    for (const e of lista) {
        if (EXTRAS_REGISTRADOS.has(e.id)) continue;
        EXTRAS_REGISTRADOS.set(e.id, e);
        INICIO_DOS_NOMES[e.id] = proximoInicioExtra;
        proximoInicioExtra += qtdPorSessao(e.id) * e.sessoes.length;
    }
}

function gerarV2(e: EventoV2): IngressoEntrada[] {
    const r = aleatorio(Number(e.id));
    const perfil = PERFIL[e.id] ?? { qtd: 12, origens: ["site", "app"] as Plataforma[] };
    const lista: IngressoEntrada[] = [];
    let proximoNome = INICIO_DOS_NOMES[e.id];
    for (const [si, sessao] of e.sessoes.entries()) {
    const { abre } = janelaDe(sessao);
    const ate = Math.min(Date.now(), janelaDe(sessao).fecha);
    const operou = situacaoSessao(sessao) !== "nao-comecou";
    for (let n = 0; n < perfil.qtd; n++) {
        const i = si * 100 + n;
        const nome = NOMES_UNICOS[proximoNome++];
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
    const e = eventoV2(evento.id) ?? EXTRAS_REGISTRADOS.get(evento.id);
    return e ? e.sessoes : sessoesDoEvento(evento.data);
}

export function ingressosDoEvento(evento: Pick<Evento, "id" | "data">): IngressoEntrada[] {
    let lista = store.get(evento.id);
    if (!lista) {
        const e = eventoV2(evento.id) ?? EXTRAS_REGISTRADOS.get(evento.id);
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

/** Reinicia a experiência: descarta validações e desfazimentos feitos e volta aos ingressos iniciais. */
export function reiniciarIngressos() {
    store.clear();
    reiniciarHistorico();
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
 * Busca em nome, CPF/documento e código, nos eventos atuais e futuros (sessões que ainda não encerraram; PROPOSTA de
 * 11/12/2026, antes só as em operação); um resultado por ingresso. Ingresso de sessão por abrir aparece, mas só valida
 * quando a entrada abrir.
 * Com evento ou sessão escolhidos, o termo pode ficar vazio: devolve o recorte inteiro (hipótese da V2).
 */
export function buscarNaOrganizacao(
    termo: string,
    filtro: { eventoId?: string | null; sessao?: string | null; /** Seleção de vários eventos (16/12/2026). */ eventoIds?: string[] } = {},
): ResultadoBusca[] {
    const q = normalizar(termo.trim());
    const varios = filtro.eventoIds?.length ? filtro.eventoIds : null;
    if (q.length < MIN_BUSCA && !filtro.eventoId && !filtro.sessao && !varios) return [];
    return eventosAtivos()
        .filter((e) => !filtro.eventoId || e.id === filtro.eventoId)
        .filter((e) => !varios || varios.includes(e.id))
        .flatMap((evento) => {
            const abertas = sessoesDoCard(evento).filter((s) => !filtro.sessao || chaveSessao(evento.id, s.id) === filtro.sessao);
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
export const diaMes = (t: number | string) => {
    const d = new Date(t);
    return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
};

/** "Sessão de hoje às 20h" ou "Sessão de 12/12 às 20h". */
export const rotuloSessaoV2 = (s: SessaoV2) => `Sessão de ${diaRelativo(s.inicio)} às ${hora(s.inicio)}`;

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

const ehAmanha = (t: number | string) => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return new Date(t).toDateString() === d.toDateString();
};
/** Dia relativo: "hoje", "amanhã" ou "31/12". */
export const diaRelativo = (t: number | string) => (ehHoje(t) ? "hoje" : ehAmanha(t) ? "amanhã" : diaMes(t));
/** Abertura da entrada com o dia: "hoje às 20h" / "amanhã às 20h" / "31/12 às 20h". */
export const aberturaComDia = (s: SessaoV2) => {
    const abre = janelaDe(s).abre;
    return `${diaRelativo(abre)} às ${hora(abre)}`;
};
/** Para frases: "hoje às 20h" / "amanhã às 20h" / "em 31/12 às 20h". */
export const aberturaNaFrase = (s: SessaoV2) => {
    const abre = janelaDe(s).abre;
    return ehHoje(abre) || ehAmanha(abre) ? aberturaComDia(s) : `em ${aberturaComDia(s)}`;
};
/** A sessão é de hoje. */
export const sessaoDeHoje = (s: SessaoV2) => ehHoje(s.inicio);
/** Rótulo do chip de sessão: "22h" hoje; "31/12 · 22h" em outro dia. */
export const rotuloChipSessao = (s: SessaoV2) => (ehHoje(s.inicio) ? hora(s.inicio) : `${diaMes(s.inicio)} · ${hora(s.inicio)}`);
/** A entrada da sessão já abriu (dá para validar). */
export const entradaAberta = (s: SessaoV2) => situacaoSessao(s) === "em-operacao";
