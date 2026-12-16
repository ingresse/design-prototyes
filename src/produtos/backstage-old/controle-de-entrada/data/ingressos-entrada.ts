/**
 * Dados fictícios do Controle de entrada: sessões do evento e os ingressos de cada uma,
 * com o status de validação. Tudo em memória; nada aqui vem de serviço real.
 */

export type Plataforma = "site" | "app" | "bilheteria" | "pdv" | "cortesia";
export type CanalValidacao = "backstage" | "app" | "catraca";

export interface Validacao {
    /** Data e hora em ISO. */
    em: string;
    canal: CanalValidacao;
    /** Quem validou: operador do Backstage ou o ponto do app. */
    por: string;
}

export interface IngressoEntrada {
    id: string;
    sessaoId: string;
    nome: string;
    email: string;
    documento: string;
    plataforma: Plataforma;
    grupoId: string;
    grupo: string;
    tipoId: string;
    tipo: string;
    codigo: string;
    validacao: Validacao | null;
    /**
     * Transferência iniciada pelo titular e ainda não aceita (PROPOSTA, 16/12/2026; a confirmar com engenharia).
     * Enquanto pendente, o ingresso continua no nome de quem enviou, aparece na busca por essa pessoa e não valida.
     */
    transferencia?: Transferencia | null;
}

export interface Transferencia {
    /** Destinatário: ainda não é titular, por isso não entra na busca. */
    paraNome: string;
    paraEmail: string;
    /** Data e hora do envio, em ISO. */
    enviadaEm: string;
}

export interface Sessao {
    id: string;
    /** Data e hora em ISO. */
    inicio: string;
}

export const ROTULO_PLATAFORMA: Record<Plataforma, string> = {
    site: "Site",
    app: "App",
    bilheteria: "Bilheteria",
    pdv: "PDV",
    cortesia: "Cortesia",
};

export const ROTULO_CANAL: Record<CanalValidacao, string> = {
    backstage: "Backstage",
    app: "App de validação",
    catraca: "Catraca",
};

/** Status curto na linha e no resumo: "Validado no app", "Validado no Backstage", "Validado na catraca". */
export const ROTULO_VALIDADO: Record<CanalValidacao, string> = {
    backstage: "Validado no Backstage",
    app: "Validado no app",
    catraca: "Validado na catraca",
};
/** Para frases: "no app", "no Backstage", "na catraca". */
export const NO_CANAL: Record<CanalValidacao, string> = { backstage: "no Backstage", app: "no app", catraca: "na catraca" };

/** Grupos (setores) e os tipos de ingresso de cada um. */
export const GRUPOS: Array<{
    id: string;
    nome: string;
    tipos: Array<{ id: string; nome: string }>;
}> = [
    {
        id: "pista",
        nome: "Pista",
        tipos: [
            { id: "pista-inteira", nome: "Inteira" },
            { id: "pista-meia", nome: "Meia-entrada" },
        ],
    },
    {
        id: "pista-premium",
        nome: "Pista Premium",
        tipos: [
            { id: "premium-inteira", nome: "Inteira" },
            { id: "premium-meia", nome: "Meia-entrada" },
        ],
    },
    {
        id: "camarote",
        nome: "Camarote",
        tipos: [{ id: "camarote-open-bar", nome: "Open bar" }],
    },
    {
        id: "backstage",
        nome: "Backstage",
        tipos: [{ id: "backstage-convidado", nome: "Convidado" }],
    },
];

/** Três sessões a partir da data do evento; a última ainda não tem ingressos. */
export function sessoesDoEvento(dataEvento: string): Sessao[] {
    const base = new Date(dataEvento);
    return [0, 1, 2].map((dias) => {
        const d = new Date(base);
        d.setDate(d.getDate() + dias);
        return { id: `s${dias + 1}`, inicio: d.toISOString() };
    });
}

const PRENOMES = [
    "Ana",
    "Bruno",
    "Camila",
    "Diego",
    "Eduarda",
    "Felipe",
    "Gabriela",
    "Henrique",
    "Isabela",
    "João Pedro",
    "Karina",
    "Lucas",
    "Mariana",
    "Nicolas",
    "Olívia",
    "Pedro",
    "Rafaela",
    "Samuel",
    "Tatiane",
    "Vinícius",
    "Yasmin",
    "André",
    "Beatriz",
    "Caio",
    "Débora",
    "Enzo",
    "Fernanda",
    "Gustavo",
    "Helena",
    "Igor",
    "Juliana",
    "Leonardo",
    "Manuela",
    "Otávio",
    "Paula",
    "Renan",
];
const SOBRENOMES = [
    "Souza",
    "Carvalho",
    "Rocha",
    "Martins",
    "Lima",
    "Andrade",
    "Nunes",
    "Costa",
    "Ferreira",
    "Alves",
    "Duarte",
    "Ribeiro",
    "Teixeira",
    "Barros",
    "Mendes",
    "Dias",
    "Moreira",
    "Pires",
    "Freitas",
    "Gomes",
    "Cardoso",
    "Rousselet",
    "Campos",
    "Monteiro",
];

const OPERADORES = ["Carla (Portão 1)", "Rafael (Portão 2)", "Portão VIP"];

/** Gerador determinístico, para a lista ser a mesma a cada carregamento. */
function aleatorio(semente: number) {
    let s = semente;
    return () => {
        s = (s * 9301 + 49297) % 233280;
        return s / 233280;
    };
}

const semAcento = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "");

function cpf(r: () => number) {
    const n = Array.from({ length: 11 }, () => Math.floor(r() * 10)).join("");
    return `${n.slice(0, 3)}.${n.slice(3, 6)}.${n.slice(6, 9)}-${n.slice(9)}`;
}

/** Ingressos das duas primeiras sessões (82 e 37); a terceira fica vazia. */
export function gerarIngressos(eventoId: string, sessoes: Sessao[]): IngressoEntrada[] {
    const r = aleatorio(Number(eventoId) || 7);
    const plataformas: Plataforma[] = ["site", "site", "site", "app", "app", "bilheteria", "pdv", "cortesia"];
    const lista: IngressoEntrada[] = [];
    const quantidades = [82, 37, 0];

    sessoes.forEach((sessao, si) => {
        for (let i = 0; i < quantidades[si]; i++) {
            const n = si * 100 + i;
            const nome = `${PRENOMES[(n * 7) % PRENOMES.length]} ${SOBRENOMES[(n * 5 + Math.floor(n / PRENOMES.length)) % SOBRENOMES.length]}`;
            const [primeiro, ...resto] = semAcento(nome).toLowerCase().split(" ");
            const sorteio = r();
            const grupo = GRUPOS[sorteio < 0.5 ? 0 : sorteio < 0.78 ? 1 : sorteio < 0.93 ? 2 : 3];
            const tipo = grupo.tipos[Math.floor(r() * grupo.tipos.length)];
            const plataforma = grupo.id === "backstage" ? "cortesia" : plataformas[Math.floor(r() * plataformas.length)];
            const validado = si === 0 && r() < 0.35;
            const inicio = new Date(sessao.inicio).getTime();
            lista.push({
                id: `${sessao.id}-${i}`,
                sessaoId: sessao.id,
                nome,
                email: `${primeiro}.${resto.at(-1) ?? "silva"}${Math.floor(r() * 90 + 10)}@email.com`,
                documento: cpf(r),
                plataforma,
                grupoId: grupo.id,
                grupo: grupo.nome,
                tipoId: tipo.id,
                tipo: tipo.nome,
                codigo: `05${eventoId}${String(Math.floor(r() * 9e6 + 1e6))}${String(i).padStart(3, "0")}`,
                validacao: validado
                    ? r() < 0.6
                        ? {
                              em: new Date(inicio + Math.floor(r() * 90) * 60000).toISOString(),
                              canal: "app",
                              por: OPERADORES[Math.floor(r() * OPERADORES.length)],
                          }
                        : {
                              em: new Date(inicio + Math.floor(r() * 90) * 60000).toISOString(),
                              canal: "backstage",
                              por: "Você",
                          }
                    : null,
            });
        }
    });
    return lista.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

export const OPERADOR_APP_SIMULADO = "Rafael (Portão 2)";

/* ------------------------------ Formatação ------------------------------ */

const fmtSessao = new Intl.DateTimeFormat("pt-BR", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
});
const fmtValidacao = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
});

/** "sáb., 03 de out., 22:00" → "Sáb, 03 out · 22h00" */
export function rotuloSessao(iso: string) {
    const p = fmtSessao.formatToParts(new Date(iso));
    const v = (t: string) => p.find((x) => x.type === t)?.value.replace(".", "") ?? "";
    const dia = v("weekday");
    return `${dia.charAt(0).toUpperCase()}${dia.slice(1)}, ${v("day")} ${v("month")} · ${v("hour")}h${v("minute")}`;
}

/** "Hoje às 22h41" no dia; "03/10 às 22h41" em outro dia. Hora no mesmo formato da sessão (22h00). */
export function rotuloValidacao(iso: string) {
    const d = new Date(iso);
    const p = fmtValidacao.formatToParts(d);
    const v = (t: string) => p.find((x) => x.type === t)?.value ?? "";
    const hora = `${v("hour")}h${v("minute")}`;
    return d.toDateString() === new Date().toDateString() ? `Hoje às ${hora}` : `${v("day")}/${v("month")} às ${hora}`;
}

/** Para planilha: "03/10/2026 22:41". */
export function dataHoraCompleta(iso: string) {
    const d = new Date(iso);
    const dd = (n: number) => String(n).padStart(2, "0");
    return `${dd(d.getDate())}/${dd(d.getMonth() + 1)}/${d.getFullYear()} ${dd(d.getHours())}:${dd(d.getMinutes())}`;
}

/** Quem validou, para "Validado por …": "você" ou o operador do app ("Rafael (Portão 2)"). */
export const quemValidou = (por: string) => (por === "Você" ? "você" : por);

export const plural = (n: number, um: string, varios: string) => `${n.toLocaleString("pt-BR")} ${n === 1 ? um : varios}`;

export const normalizar = (t: string) =>
    semAcento(t)
        .toLowerCase()
        .replace(/[.\-\s]/g, "");
