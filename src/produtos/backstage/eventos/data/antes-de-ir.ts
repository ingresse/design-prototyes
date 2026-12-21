import type { AntesDeIr, RespostaAntesDeIr } from "@/plataforma";

/**
 * O "Antes de ir" (EVT-223, 21/12/2026, pedido do Victor a partir da conversa com o Fran): o núcleo do documento
 * "Descrição eventos" vira perguntas de resposta pronta na criação, e as respostas montam um bloco da página do evento
 * (o esboço "Página de evento Ingresse, descrição padronizada", do Fran).
 *
 * Fran: "O importante é que ele tenha que passar por todos os campos. Mesmo que marque 'Não consta', ele precisa
 * responder." Toda pergunta pede uma resposta; a de escape é "Não informar", que deixa o item fora da página.
 *
 * Fica de fora o que o formulário já pergunta: o endereço (Onde), o término (Quando) e a faixa etária (Idade mínima).
 * Eles entram no bloco direto do que foi preenchido.
 */

export const NAO_INFORMAR = "nao-informar";

/** O que uma opção pede para completar a resposta. */
export type DetalheDaOpcao = "hora" | "instagram" | "email" | "whatsapp" | "texto";

export interface OpcaoAntesDeIr {
    id: string;
    label: string;
    detalhe?: DetalheDaOpcao;
    /** O rótulo do campo do detalhe. */
    rotuloDoDetalhe?: string;
    placeholder?: string;
}

/** Os temas do esboço do Fran, na ordem da página. */
export type TemaAntesDeIr = "horarios" | "acesso" | "publico" | "regras" | "contato";

export const TEMAS: Record<TemaAntesDeIr, string> = {
    horarios: "Horários",
    acesso: "Acesso e entrada",
    publico: "Público e meia-entrada",
    regras: "Regras do local",
    contato: "Políticas e contato",
};

/** O que o formulário já sabe e as frases usam. */
export interface ContextoAntesDeIr {
    /** `"0"` é Livre. */
    idadeMinima: string;
}

export interface PerguntaAntesDeIr {
    id: string;
    /** O rótulo no formulário e o título do item na página. */
    rotulo: string;
    tema: TemaAntesDeIr;
    /** Só a hora, com o "Não informar" ao lado (a abertura dos portões). */
    soHora?: boolean;
    /** Marca várias (os itens proibidos). */
    varias?: boolean;
    /** Sem o "Não informar": toda entrada tem um jeito de entrar. */
    semEscape?: boolean;
    opcoes: (ctx: ContextoAntesDeIr) => OpcaoAntesDeIr[];
    /** A frase da página. `null`: não aparece. */
    frase: (r: RespostaAntesDeIr, ctx: ContextoAntesDeIr) => string | null;
    /** Na página, a resposta em etiquetas em vez de frase (os itens proibidos, como no esboço do Fran). */
    etiquetas?: (r: RespostaAntesDeIr) => string[];
    /** O valor curto dos destaques do topo do bloco (portões, entrada até, acesso). */
    destaque?: (r: RespostaAntesDeIr) => string | null;
}

const menoresDe = (idade: string) => (idade === "18" ? "menores de 18 anos" : `menores de ${idade} anos`);
const listaEmTexto = (itens: string[]) => (itens.length < 2 ? (itens[0] ?? "") : `${itens.slice(0, -1).join(", ")} e ${itens[itens.length - 1]}`);

/** As opções fixas de quem marca várias, para a frase saber o nome de cada uma. */
const PROIBIDOS: OpcaoAntesDeIr[] = [
    { id: "vidro", label: "Garrafas de vidro" },
    { id: "latas", label: "Latas" },
    { id: "guarda-chuva", label: "Guarda-chuva" },
    { id: "camera", label: "Câmera profissional" },
    { id: "cortantes", label: "Objetos cortantes" },
    { id: "bebidas", label: "Bebidas e alimentos" },
    { id: "outros", label: "Outros", detalhe: "texto", rotuloDoDetalhe: "Outros itens proibidos", placeholder: "Ex.: bastão de selfie, caixa de som" },
];

export const PERGUNTAS_ANTES_DE_IR: PerguntaAntesDeIr[] = [
    {
        id: "portoes",
        rotulo: "Abertura dos portões",
        tema: "horarios",
        soHora: true,
        opcoes: () => [{ id: "horario", label: "Horário", detalhe: "hora" }],
        frase: (r) => (r.detalhe ? r.detalhe : null),
        destaque: (r) => r.detalhe || null,
    },
    {
        id: "limite",
        rotulo: "Entrada permitida até",
        tema: "horarios",
        opcoes: () => [
            { id: "fim", label: "O fim do evento" },
            { id: "horario", label: "Um horário", detalhe: "hora", rotuloDoDetalhe: "Entrada até" },
        ],
        frase: (r) =>
            r.opcoes[0] === "fim"
                ? "Até o fim do evento."
                : r.detalhe
                  ? `Até ${r.detalhe}. Depois disso, a entrada não é mais permitida, mesmo com ingresso válido.`
                  : null,
        destaque: (r) => (r.opcoes[0] === "fim" ? "O fim" : r.detalhe || null),
    },
    {
        id: "acesso",
        rotulo: "Forma de acesso",
        tema: "acesso",
        semEscape: true,
        opcoes: () => [
            { id: "qr", label: "QR Code no app" },
            { id: "facial", label: "Reconhecimento facial" },
            { id: "pulseira", label: "Pulseira" },
        ],
        frase: (r) =>
            ({
                qr: "QR Code no app da Ingresse.",
                facial: "Reconhecimento facial. Cadastre o rosto no app antes do evento.",
                pulseira: "Pulseira, retirada na entrada com o ingresso.",
            })[r.opcoes[0]] ?? null,
        destaque: (r) => ({ qr: "QR Code no app", facial: "Facial", pulseira: "Pulseira" })[r.opcoes[0]] ?? null,
    },
    {
        id: "acompanhante",
        rotulo: "Entrada com acompanhante",
        tema: "acesso",
        opcoes: () => [
            { id: "juntos", label: "Entram juntos" },
            { id: "cada-um", label: "Cada um com o seu" },
        ],
        frase: (r) =>
            ({
                juntos: "Ingressos na mesma carteira entram juntos, com o titular.",
                "cada-um": "Cada pessoa entra com o próprio ingresso. Comprou para alguém? Transfira o ingresso para a carteira da pessoa antes do evento.",
            })[r.opcoes[0]] ?? null,
    },
    {
        id: "documento",
        rotulo: "Documento na entrada",
        tema: "acesso",
        opcoes: () => [
            { id: "foto", label: "Com foto" },
            { id: "titular", label: "Com foto, do titular" },
            { id: "nao", label: "Não precisa" },
        ],
        frase: (r) =>
            ({
                foto: "Documento oficial com foto.",
                titular: "Documento oficial com foto, no nome de quem está no ingresso.",
                nao: "Não precisa de documento.",
            })[r.opcoes[0]] ?? null,
    },
    {
        id: "menores",
        rotulo: "Menores de idade",
        tema: "publico",
        // Livre não tem de quem barrar: a escolha é se a criança precisa de alguém junto.
        opcoes: ({ idadeMinima }) =>
            idadeMinima === "0"
                ? [
                      { id: "responsavel", label: "Só com responsável" },
                      { id: "livre", label: "Sem restrição" },
                  ]
                : [
                      { id: "nao", label: "Não entram" },
                      { id: "responsavel", label: "Só com responsável" },
                  ],
        frase: (r, { idadeMinima }) => {
            const quem = idadeMinima === "0" ? "Crianças e adolescentes" : `Os ${menoresDe(idadeMinima)}`;
            if (r.opcoes[0] === "nao") return `Não é permitida a entrada de ${menoresDe(idadeMinima)}, nem acompanhados de responsável.`;
            if (r.opcoes[0] === "responsavel") return `${quem} só entram com pai, mãe ou responsável legal.`;
            if (r.opcoes[0] === "livre") return "Entrada livre para todas as idades.";
            return null;
        },
    },
    {
        id: "meia",
        rotulo: "Meia-entrada",
        tema: "publico",
        opcoes: () => [
            { id: "lei", label: "Pela lei" },
            { id: "solidario", label: "Pela lei e ingresso solidário", detalhe: "texto", rotuloDoDetalhe: "O que doar e onde entregar", placeholder: "Ex.: 1 kg de alimento não perecível, no portão A" },
        ],
        frase: (r) => {
            const lei = "Para quem tem direito por lei. Apresente o comprovante original junto com um documento com foto.";
            if (r.opcoes[0] === "lei") return lei;
            if (r.opcoes[0] === "solidario" && r.detalhe?.trim()) return `${lei} Ingresso solidário: ${r.detalhe.trim().replace(/\.$/, "")}.`;
            return null;
        },
    },
    {
        id: "proibidos",
        rotulo: "Itens proibidos",
        tema: "regras",
        varias: true,
        opcoes: () => PROIBIDOS,
        // Na ordem da lista, não na do toque.
        frase: (r) => {
            const nomes = PROIBIDOS.filter((o) => o.id !== "outros" && r.opcoes.includes(o.id)).map((o) => o.label);
            if (r.opcoes.includes("outros") && r.detalhe?.trim()) nomes.push(r.detalhe.trim());
            return nomes.length ? `${listaEmTexto(nomes)}.` : null;
        },
        etiquetas: (r) => [
            ...PROIBIDOS.filter((o) => o.id !== "outros" && r.opcoes.includes(o.id)).map((o) => o.label),
            ...(r.opcoes.includes("outros") && r.detalhe?.trim() ? r.detalhe.split(",").map((x) => x.trim()) : []),
        ].filter(Boolean),
    },
    {
        id: "contato",
        rotulo: "Canal oficial para dúvidas",
        tema: "contato",
        opcoes: () => [
            { id: "instagram", label: "Instagram", detalhe: "instagram", rotuloDoDetalhe: "Perfil", placeholder: "@perfil" },
            { id: "email", label: "E-mail", detalhe: "email", rotuloDoDetalhe: "E-mail", placeholder: "contato@produtora.com" },
            { id: "whatsapp", label: "WhatsApp", detalhe: "whatsapp", rotuloDoDetalhe: "Número", placeholder: "(11) 90000-0000" },
        ],
        frase: (r) => {
            const d = r.detalhe?.trim();
            if (!d) return null;
            if (r.opcoes[0] === "instagram") return d.startsWith("@") ? d : `@${d}`;
            if (r.opcoes[0] === "whatsapp") return `WhatsApp ${d}`;
            return d;
        },
    },
];

/** A opção marcada que pede detalhe, se houver. */
export function opcaoComDetalhe(p: PerguntaAntesDeIr, r: RespostaAntesDeIr | undefined, ctx: ContextoAntesDeIr): OpcaoAntesDeIr | undefined {
    if (!r) return undefined;
    return p.opcoes(ctx).find((o) => o.detalhe && r.opcoes.includes(o.id));
}

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

/** O detalhe está bom para a opção que o pede. */
export function detalheValido(tipo: DetalheDaOpcao, valor: string | undefined): boolean {
    const v = (valor ?? "").trim();
    if (tipo === "hora") return HORA.test(v);
    if (tipo === "email") return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
    if (tipo === "whatsapp") return v.replace(/\D/g, "").length >= 10;
    if (tipo === "instagram") return /^@?[\w.]{1,30}$/.test(v);
    return v.length > 0;
}

/** Respondida: escolheu uma opção que ainda vale (a idade muda as dos menores) e completou o detalhe que ela pede, ou escolheu não informar. */
export function respondida(p: PerguntaAntesDeIr, r: RespostaAntesDeIr | undefined, ctx: ContextoAntesDeIr): boolean {
    if (!r || r.opcoes.length === 0) return false;
    if (r.opcoes.includes(NAO_INFORMAR)) return !p.semEscape;
    const validas = new Set(p.opcoes(ctx).map((o) => o.id));
    if (!r.opcoes.every((id) => validas.has(id))) return false;
    const comDetalhe = opcaoComDetalhe(p, r, ctx);
    return !comDetalhe?.detalhe || detalheValido(comDetalhe.detalhe, r.detalhe);
}

// `respostas` pode faltar num rascunho guardado antes do "Antes de ir": conta como nada respondido.
export function faltamResponder(respostas: AntesDeIr | undefined, ctx: ContextoAntesDeIr): PerguntaAntesDeIr[] {
    return PERGUNTAS_ANTES_DE_IR.filter((p) => !respondida(p, respostas?.[p.id], ctx));
}

/** Um item do bloco da página: o título e a frase (ou as etiquetas). */
export interface ItemDaPagina {
    id: string;
    titulo: string;
    frase: string;
    tema: TemaAntesDeIr;
    etiquetas?: string[];
    destaque?: string;
}

/** O bloco da página: só o respondido, sem o "Não informar", na ordem das perguntas. */
export function itensDaPagina(respostas: AntesDeIr | undefined, ctx: ContextoAntesDeIr): ItemDaPagina[] {
    return PERGUNTAS_ANTES_DE_IR.flatMap((p) => {
        const r = respostas?.[p.id];
        if (!r || r.opcoes.includes(NAO_INFORMAR) || !respondida(p, r, ctx)) return [];
        const frase = p.frase(r, ctx);
        return frase ? [{ id: p.id, titulo: p.rotulo, frase, tema: p.tema, etiquetas: p.etiquetas?.(r), destaque: p.destaque?.(r) ?? undefined }] : [];
    });
}
