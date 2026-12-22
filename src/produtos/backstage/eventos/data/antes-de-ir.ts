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
 *
 * Mais curto no mesmo dia (pedido do Victor: "Ficou ruim, parece muito longo de preencher"; "Formato de acesso vem no
 * ingresso, não precisa responder aqui"). De nove perguntas para cinco, seis quando a idade mínima é de 10 a 16:
 * - Saem a forma de acesso e a entrada com acompanhante: as duas dependem do jeito de entrar, que vem do ingresso.
 * - Sai a meia-entrada: a lei vale para todo evento (Lei 12.933/2013) e a Venda já diz quantas meias há; o item vai
 *   para a página sozinho. O ingresso solidário é um tipo de ingresso, não uma resposta daqui.
 * - Os menores só aparecem de 10 a 16, onde o produtor decide: abaixo da classificação, entram com responsável ou não
 *   entram (Portaria MJSP 502/2021). Em Livre e em 18 a lei já responde, e a página diz isso na faixa etária.
 * - O canal para dúvidas é um campo só, que reconhece o @, o e-mail ou o WhatsApp, em vez de escolher o tipo e depois
 *   digitar.
 * - A abertura e o limite de entrada são campos de hora em par, como início e fim; a lista abre perto do início.
 *
 * Opcional desde o critique do mesmo dia, com o Wander. Victor: "deixar em branco e não informar é a mesma coisa";
 * Wander: "sim, pessoal marca que é opcional". Sai a pílula "Não informar" e nada trava o salvar: em branco fica fora
 * da página. Só trava o que foi começado e está errado (um contato que não é @, e-mail nem WhatsApp). E cada pergunta
 * mora onde é natural preencher (`lugar`): a abertura dos portões e a entrada até ficam no Quando (Wander: "abertura de
 * portões é parte dos horários lá em cima"), e os menores logo embaixo da idade mínima ("quando a gente fala de
 * classificação indicativa, a gente tem que trazer perguntas sobre menor de idade"). O documento fica numa opção só,
 * "Com foto do titular": com foto e com foto do titular dão no mesmo, e sem marcar já quer dizer que não precisa
 * (Wander: "se a pessoa não informar é porque ela não escolheu nenhum dos dois, então ele não é obrigatório").
 */

export const NAO_INFORMAR = "nao-informar";

/** O que uma opção pede para completar a resposta. */
// Até 21/12/2026 o contato era escolhido antes ("instagram" | "email" | "whatsapp"); virou um campo só, o "contato".
export type DetalheDaOpcao = "hora" | "contato" | "texto";

/** A resposta que veio do campo principal da pergunta (a hora digitada, o contato), e não de uma pílula. */
export const DO_CAMPO = "campo";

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
    /** A hora do início (`HH:mm`): a lista de horas abre perto dela. */
    inicio?: string;
}

export interface PerguntaAntesDeIr {
    id: string;
    /** O rótulo no formulário e o título do item na página. */
    rotulo: string;
    /** O rótulo no formulário, quando depende do que já foi preenchido (a idade dos menores). */
    rotuloNoFormulario?: (ctx: ContextoAntesDeIr) => string;
    tema: TemaAntesDeIr;
    // Até 21/12/2026: `soHora` (só a hora, com o "Não informar" ao lado) e `semEscape` (a forma de acesso, que saiu).
    /**
     * A resposta é um campo (a hora, o contato), e as `opcoes` viram pílulas ao lado dele, antes do "Não informar".
     * Escrever no campo responde; tocar numa pílula limpa o campo.
     */
    campo?: "hora" | "contato";
    /** Onde a lista de horas abre, sem hora no campo. */
    perto?: (ctx: ContextoAntesDeIr) => string | undefined;
    /** Lado a lado com a vizinha a partir do `md`, como início e fim (a abertura e o limite de entrada). */
    par?: boolean;
    /** Só pergunta quando vale (os menores, abaixo de 18). */
    aplica?: (ctx: ContextoAntesDeIr) => boolean;
    /** Marca várias (os itens proibidos). */
    varias?: boolean;
    /**
     * Uma opção só, que é sim ou não: um checkbox com esta frase, sem o rótulo da pergunta em cima (o documento, 22/12/2026,
     * pedido do Victor: "Documento na entrada, pode ter outra tipo de input/interação para definir se vai pedir ou não
     * documento, porque só tem uma opção"). Era uma pílula sozinha, "Com foto do titular".
     */
    simOuNao?: { rotulo: string | ((ctx: ContextoAntesDeIr) => string); hint?: string };
    /**
     * O que o branco quer dizer: a opção que vale sem marcar, e que a página e a IA escrevem por extenso (os menores,
     * critique de 22/12/2026). Sem ela, em branco fica fora da página.
     */
    padrao?: string;
    /**
     * Onde a pergunta mora no formulário, fora da seção "Antes de ir" (21/12/2026, critique com o Wander): `quando`, no
     * Quando, atrás do "+ Abertura dos portões"; `idade`, logo embaixo da idade mínima. Na página continua no bloco.
     */
    lugar?: "quando" | "idade";
    opcoes: (ctx: ContextoAntesDeIr) => OpcaoAntesDeIr[];
    /** A frase da página. `null`: não aparece. */
    frase: (r: RespostaAntesDeIr, ctx: ContextoAntesDeIr) => string | null;
    /** Na página, a resposta em etiquetas em vez de frase (os itens proibidos, como no esboço do Fran). */
    etiquetas?: (r: RespostaAntesDeIr) => string[];
    /** O valor curto dos destaques do topo do bloco (portões, entrada até, acesso). */
    destaque?: (r: RespostaAntesDeIr) => string | null;
}

// Só as frases antigas dos menores usavam (comentadas embaixo, 21/12/2026).
// const menoresDe = (idade: string) => (idade === "18" ? "menores de 18 anos" : `menores de ${idade} anos`);
const listaEmTexto = (itens: string[]) => (itens.length < 2 ? (itens[0] ?? "") : `${itens.slice(0, -1).join(", ")} e ${itens[itens.length - 1]}`);

/**
 * Os itens que a pessoa cria nos proibidos (22/12/2026, conversa do Victor com a Jana: "esse botão de outros, eu faria
 * como se fosse um botão adicionar ou criar outros itens; conforme a pessoa iria digitando, iria criando balõezinhos").
 * Gravados como antes, na opção "outros" com o texto separado por vírgula, então um evento antigo abre com os dele.
 */
export const itensProprios = (r: RespostaAntesDeIr | undefined) =>
    r?.opcoes.includes("outros") ? (r.detalhe ?? "").split(",").map((x) => x.trim()).filter(Boolean) : [];

/** As opções fixas de quem marca várias, para a frase saber o nome de cada uma. */
const PROIBIDOS: OpcaoAntesDeIr[] = [
    { id: "vidro", label: "Garrafas de vidro" },
    { id: "latas", label: "Latas" },
    { id: "guarda-chuva", label: "Guarda-chuva" },
    { id: "camera", label: "Câmera profissional" },
    { id: "cortantes", label: "Objetos cortantes" },
    { id: "bebidas", label: "Bebidas e alimentos" },
    // Um item por vez desde 22/12/2026 (o "Adicionar item", `itensProprios`). Era `rotuloDoDetalhe: "Outros itens
    // proibidos"` e `placeholder: "Ex.: bastão de selfie, caixa de som"`, num campo só para todos.
    { id: "outros", label: "Outros", detalhe: "texto", rotuloDoDetalhe: "Outro item proibido", placeholder: "Ex.: bastão de selfie" },
];

/** Uma hora antes do início, para a lista dos portões abrir perto do provável. */
const umaHoraAntes = (hora?: string) => {
    if (!hora || !/^\d{2}:\d{2}$/.test(hora)) return undefined;
    const [h, m] = hora.split(":").map(Number);
    return `${String((h + 23) % 24).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};

/** O que o campo do contato reconheceu: o @ do Instagram, o e-mail ou o WhatsApp. */
export function lerContato(texto: string | undefined): { tipo: "instagram" | "email" | "whatsapp"; valor: string } | null {
    const t = (texto ?? "").trim();
    if (!t) return null;
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) return { tipo: "email", valor: t.toLowerCase() };
    const digitos = t.replace(/\D/g, "");
    if (/^[\d\s()+-]+$/.test(t) && digitos.length >= 10 && digitos.length <= 13) {
        const n = digitos.length > 11 ? digitos.slice(-11) : digitos;
        const meio = n.length === 11 ? 5 : 4;
        return { tipo: "whatsapp", valor: `(${n.slice(0, 2)}) ${n.slice(2, 2 + meio)}-${n.slice(2 + meio)}` };
    }
    const perfil = t.match(/^(?:https?:\/\/)?(?:www\.)?instagram\.com\/([^/?#]+)/i)?.[1] ?? t;
    const semArroba = perfil.replace(/^@/, "");
    if ((t.startsWith("@") || perfil !== t) && /^[A-Za-z0-9._]{1,30}$/.test(semArroba) && !/^\.|\.$|\.\./.test(semArroba)) {
        return { tipo: "instagram", valor: `@${semArroba.toLowerCase()}` };
    }
    return null;
}

const NOME_DO_CONTATO = { instagram: "Instagram", email: "E-mail", whatsapp: "WhatsApp" } as const;

/** A dica do campo do contato: o que ele reconheceu. */
export const contatoReconhecido = (texto: string | undefined) => {
    const c = lerContato(texto);
    return c ? `${NOME_DO_CONTATO[c.tipo]} ${c.valor}` : null;
};

export const PERGUNTAS_ANTES_DE_IR: PerguntaAntesDeIr[] = [
    {
        id: "portoes",
        rotulo: "Abertura dos portões",
        tema: "horarios",
        campo: "hora",
        par: true,
        lugar: "quando",
        perto: ({ inicio }) => umaHoraAntes(inicio),
        opcoes: () => [],
        frase: (r) => (r.opcoes[0] === DO_CAMPO && r.detalhe ? r.detalhe : null),
        destaque: (r) => (r.opcoes[0] === DO_CAMPO && r.detalhe) || null,
    },
    {
        id: "limite",
        // "Fechamento dos portões" desde 21/12/2026 (pedido do Victor: as quatro etapas do Quando, "abertura dos portões,
        // início, fim e fechamento dos portões"). Era "Entrada permitida até", com a pílula "O fim" e as frases "Até o fim
        // do evento." e "Até 23:00. Depois disso, a entrada não é mais permitida, mesmo com ingresso válido.".
        rotulo: "Fechamento dos portões",
        tema: "horarios",
        campo: "hora",
        par: true,
        lugar: "quando",
        perto: ({ inicio }) => inicio,
        // Sem pílula desde o mesmo dia (as linhas iguais do Quando): fechar no fim é escrever a hora do fim, ou deixar em
        // branco. Era `[{ id: "fim", label: "No fim" }]`; a frase de "fim" fica para respostas antigas.
        opcoes: () => [],
        frase: (r) =>
            r.opcoes[0] === "fim"
                ? "Os portões ficam abertos até o fim do evento."
                : r.opcoes[0] === DO_CAMPO && r.detalhe
                  ? `Os portões fecham às ${r.detalhe}. Depois disso, a entrada não é mais permitida, mesmo com ingresso válido.`
                  : null,
        destaque: (r) => (r.opcoes[0] === "fim" ? "No fim" : (r.opcoes[0] === DO_CAMPO && r.detalhe) || null),
    },
    {
        id: "documento",
        rotulo: "Documento na entrada",
        tema: "acesso",
        // Uma opção só, que se marca e desmarca (critique de 21/12/2026, Wander). Eram três, de escolha única:
        // `{ id: "foto", label: "Com foto" }`, `{ id: "titular", label: "Com foto, do titular" }` e
        // `{ id: "nao", label: "Não precisa" }`, com as frases "Documento oficial com foto." e "Não precisa de documento.".
        varias: true,
        opcoes: () => [{ id: "titular", label: "Com foto do titular" }],
        // ~~Sem o "na entrada" desde que a seção virou "Regras de entrada" (22/12/2026). Era "Pedir documento com foto na entrada".~~
        // O "na entrada" voltou no mesmo dia, a pedido do Victor. O de antes:
        // simOuNao: { rotulo: "Pedir documento com foto", hint: "No nome de quem está no ingresso." },
        simOuNao: { rotulo: "Pedir documento com foto na entrada", hint: "No nome de quem está no ingresso." },
        frase: (r) => (r.opcoes.includes("titular") ? "Documento oficial com foto, no nome de quem está no ingresso." : null),
    },
    {
        id: "menores",
        rotulo: "Menores de idade",
        // "Entrada de" desde 22/12/2026 (pedido do Victor: "troque o texto 'Menores de X anos' por 'Entrada de menores de
        // X anos'"). Era `Menores de ${idadeMinima} anos`.
        rotuloNoFormulario: ({ idadeMinima }) => `Entrada de menores de ${idadeMinima} anos`,
        tema: "publico",
        // Só entre 10 e 16: abaixo da classificação, a criança pode entrar com os pais (Portaria MJSP 502/2021), e é o
        // produtor quem diz se deixa. Em Livre, menor de 10 só entra acompanhado (ECA, art. 75); em 18, ninguém abaixo
        // entra. Os dois casos vão para a página sem pergunta, na faixa etária.
        // Em 18 também desde 22/12/2026 (pedido do Victor: "Coloque o checkbox para 18 anos também"): em branco, a página
        // diz que não entram, nem acompanhados, o mesmo que o "Proibido" de antes; marcado, que entram com responsável.
        // Era `idadeMinima !== "0" && idadeMinima !== "18"`. Só Livre fica sem a pergunta.
        aplica: ({ idadeMinima }) => idadeMinima !== "0",
        lugar: "idade",
        // Um checkbox desde 22/12/2026 (pedido do Victor: "Esse menores de X anos entram acompanhados pode ser um check box,
        // aí listamos idade mínima, checkbox da idade e checkbox do documento com foto"). Antes eram as duas pílulas,
        // "Entram com responsável" e "Não entram", embaixo do rótulo "Entrada de menores de 14 anos".
        // O checkbox marca a exceção desde o critique do mesmo dia: era "Menores de X anos entram acompanhados", que gravava
        // `responsavel`, e desmarcado a página dizia só "Não recomendado para menores de X anos", que um pai lê como "pode
        // entrar comigo". Quem não deixa entrar nem acompanhado não tinha como dizer. Agora marcado grava `nao`, e o branco
        // é o padrão da lei (`padrao`), escrito por extenso na página. Um `responsavel` antigo aparece desmarcado e dá na mesma.
        // O rótulo voltou no mesmo dia (pedido do Victor: "troque por 'Menores X anos entram acompanhados. com pai, mãe ou
        // responsável legal'"): marcado grava `responsavel` de novo, e o branco agora quer dizer "não entram" (`padrao: "nao"`),
        // escrito por extenso na página. Os dois estados continuam com frases diferentes. No critique eram o rótulo
        // "Menores de X anos não entram, nem acompanhados", o hint "Sem marcar, entram com pai, mãe ou responsável legal.",
        // as opções `[nao, responsavel]` e `padrao: "responsavel"`.
        simOuNao: {
            rotulo: ({ idadeMinima }) => `Menores de ${idadeMinima} anos entram acompanhados`,
            hint: "Com pai, mãe ou responsável legal.",
        },
        // O checkbox marca a primeira opção.
        opcoes: () => [
            { id: "responsavel", label: "Entram com responsável" },
            { id: "nao", label: "Não entram" },
        ],
        padrao: "nao",
        frase: (r, { idadeMinima }) => {
            if (r.opcoes[0] === "responsavel") return `Menores de ${idadeMinima} anos só entram com pai, mãe ou responsável legal.`;
            if (r.opcoes[0] === "nao") return `Menores de ${idadeMinima} anos não entram, nem com pai, mãe ou responsável.`;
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
        // Cada item criado entra na lista como os fixos (22/12/2026). Era o texto inteiro dos "Outros" como um item só:
        // `if (r.opcoes.includes("outros") && r.detalhe?.trim()) nomes.push(r.detalhe.trim());`.
        frase: (r) => {
            const nomes = [...PROIBIDOS.filter((o) => o.id !== "outros" && r.opcoes.includes(o.id)).map((o) => o.label), ...itensProprios(r)];
            return nomes.length ? `${listaEmTexto(nomes)}.` : null;
        },
        etiquetas: (r) => [...PROIBIDOS.filter((o) => o.id !== "outros" && r.opcoes.includes(o.id)).map((o) => o.label), ...itensProprios(r)],
    },
    {
        id: "contato",
        rotulo: "Contato para dúvidas",
        tema: "contato",
        // Na linha toda: em meia coluna o "Não informar" caía embaixo do campo.
        campo: "contato",
        opcoes: () => [],
        frase: (r) => {
            const c = r.opcoes[0] === DO_CAMPO ? lerContato(r.detalhe) : null;
            return c ? (c.tipo === "whatsapp" ? `WhatsApp ${c.valor}` : c.valor) : null;
        },
    },
];

/*
 * As perguntas que saíram em 21/12/2026 (pedido do Victor: "Ficou ruim, parece muito longo de preencher" e "Formato de
 * acesso vem no ingresso, não precisa responder aqui"), e a versão longa das que ficaram. Ficam aqui até a decisão
 * fechar.
 *
 * export const PERGUNTAS_ANTES_DE_IR: PerguntaAntesDeIr[] = [
 *     {
 *         id: "portoes",
 *         rotulo: "Abertura dos portões",
 *         tema: "horarios",
 *         soHora: true,
 *         opcoes: () => [{ id: "horario", label: "Horário", detalhe: "hora" }],
 *         frase: (r) => (r.detalhe ? r.detalhe : null),
 *         destaque: (r) => r.detalhe || null,
 *     },
 *     {
 *         id: "limite",
 *         rotulo: "Entrada permitida até",
 *         tema: "horarios",
 *         opcoes: () => [
 *             { id: "fim", label: "O fim do evento" },
 *             { id: "horario", label: "Um horário", detalhe: "hora", rotuloDoDetalhe: "Entrada até" },
 *         ],
 *         frase: (r) =>
 *             r.opcoes[0] === "fim"
 *                 ? "Até o fim do evento."
 *                 : r.detalhe
 *                   ? `Até ${r.detalhe}. Depois disso, a entrada não é mais permitida, mesmo com ingresso válido.`
 *                   : null,
 *         destaque: (r) => (r.opcoes[0] === "fim" ? "O fim" : r.detalhe || null),
 *     },
 *     {
 *         id: "acesso",
 *         rotulo: "Forma de acesso",
 *         tema: "acesso",
 *         semEscape: true,
 *         opcoes: () => [
 *             { id: "qr", label: "QR Code no app" },
 *             { id: "facial", label: "Reconhecimento facial" },
 *             { id: "pulseira", label: "Pulseira" },
 *         ],
 *         frase: (r) =>
 *             ({
 *                 qr: "QR Code no app da Ingresse.",
 *                 facial: "Reconhecimento facial. Cadastre o rosto no app antes do evento.",
 *                 pulseira: "Pulseira, retirada na entrada com o ingresso.",
 *             })[r.opcoes[0]] ?? null,
 *         destaque: (r) => ({ qr: "QR Code no app", facial: "Facial", pulseira: "Pulseira" })[r.opcoes[0]] ?? null,
 *     },
 *     {
 *         id: "acompanhante",
 *         rotulo: "Entrada com acompanhante",
 *         tema: "acesso",
 *         opcoes: () => [
 *             { id: "juntos", label: "Entram juntos" },
 *             { id: "cada-um", label: "Cada um com o seu" },
 *         ],
 *         frase: (r) =>
 *             ({
 *                 juntos: "Ingressos na mesma carteira entram juntos, com o titular.",
 *                 "cada-um": "Cada pessoa entra com o próprio ingresso. Comprou para alguém? Transfira o ingresso para a carteira da pessoa antes do evento.",
 *             })[r.opcoes[0]] ?? null,
 *     },
 *     {
 *         id: "documento",
 *         rotulo: "Documento na entrada",
 *         tema: "acesso",
 *         opcoes: () => [
 *             { id: "foto", label: "Com foto" },
 *             { id: "titular", label: "Com foto, do titular" },
 *             { id: "nao", label: "Não precisa" },
 *         ],
 *         frase: (r) =>
 *             ({
 *                 foto: "Documento oficial com foto.",
 *                 titular: "Documento oficial com foto, no nome de quem está no ingresso.",
 *                 nao: "Não precisa de documento.",
 *             })[r.opcoes[0]] ?? null,
 *     },
 *     {
 *         id: "menores",
 *         rotulo: "Menores de idade",
 *         tema: "publico",
 *         // Livre não tem de quem barrar: a escolha é se a criança precisa de alguém junto.
 *         opcoes: ({ idadeMinima }) =>
 *             idadeMinima === "0"
 *                 ? [
 *                       { id: "responsavel", label: "Só com responsável" },
 *                       { id: "livre", label: "Sem restrição" },
 *                   ]
 *                 : [
 *                       { id: "nao", label: "Não entram" },
 *                       { id: "responsavel", label: "Só com responsável" },
 *                   ],
 *         frase: (r, { idadeMinima }) => {
 *             const quem = idadeMinima === "0" ? "Crianças e adolescentes" : `Os ${menoresDe(idadeMinima)}`;
 *             if (r.opcoes[0] === "nao") return `Não é permitida a entrada de ${menoresDe(idadeMinima)}, nem acompanhados de responsável.`;
 *             if (r.opcoes[0] === "responsavel") return `${quem} só entram com pai, mãe ou responsável legal.`;
 *             if (r.opcoes[0] === "livre") return "Entrada livre para todas as idades.";
 *             return null;
 *         },
 *     },
 *     {
 *         id: "meia",
 *         rotulo: "Meia-entrada",
 *         tema: "publico",
 *         opcoes: () => [
 *             { id: "lei", label: "Pela lei" },
 *             { id: "solidario", label: "Pela lei e ingresso solidário", detalhe: "texto", rotuloDoDetalhe: "O que doar e onde entregar", placeholder: "Ex.: 1 kg de alimento não perecível, no portão A" },
 *         ],
 *         frase: (r) => {
 *             const lei = "Para quem tem direito por lei. Apresente o comprovante original junto com um documento com foto.";
 *             if (r.opcoes[0] === "lei") return lei;
 *             if (r.opcoes[0] === "solidario" && r.detalhe?.trim()) return `${lei} Ingresso solidário: ${r.detalhe.trim().replace(/\.$/, "")}.`;
 *             return null;
 *         },
 *     },
 *     {
 *         id: "proibidos",
 *         rotulo: "Itens proibidos",
 *         tema: "regras",
 *         varias: true,
 *         opcoes: () => PROIBIDOS,
 *         // Na ordem da lista, não na do toque.
 *         frase: (r) => {
 *             const nomes = PROIBIDOS.filter((o) => o.id !== "outros" && r.opcoes.includes(o.id)).map((o) => o.label);
 *             if (r.opcoes.includes("outros") && r.detalhe?.trim()) nomes.push(r.detalhe.trim());
 *             return nomes.length ? `${listaEmTexto(nomes)}.` : null;
 *         },
 *         etiquetas: (r) => [
 *             ...PROIBIDOS.filter((o) => o.id !== "outros" && r.opcoes.includes(o.id)).map((o) => o.label),
 *             ...(r.opcoes.includes("outros") && r.detalhe?.trim() ? r.detalhe.split(",").map((x) => x.trim()) : []),
 *         ].filter(Boolean),
 *     },
 *     {
 *         id: "contato",
 *         rotulo: "Canal oficial para dúvidas",
 *         tema: "contato",
 *         opcoes: () => [
 *             { id: "instagram", label: "Instagram", detalhe: "instagram", rotuloDoDetalhe: "Perfil", placeholder: "@perfil" },
 *             { id: "email", label: "E-mail", detalhe: "email", rotuloDoDetalhe: "E-mail", placeholder: "contato@produtora.com" },
 *             { id: "whatsapp", label: "WhatsApp", detalhe: "whatsapp", rotuloDoDetalhe: "Número", placeholder: "(11) 90000-0000" },
 *         ],
 *         frase: (r) => {
 *             const d = r.detalhe?.trim();
 *             if (!d) return null;
 *             if (r.opcoes[0] === "instagram") return d.startsWith("@") ? d : `@${d}`;
 *             if (r.opcoes[0] === "whatsapp") return `WhatsApp ${d}`;
 *             return d;
 *         },
 *     },
 * ];
 */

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
    if (tipo === "contato") return !!lerContato(v);
    return v.length > 0;
}

/** Respondida: escolheu uma opção que ainda vale (a idade muda as dos menores) e completou o detalhe que ela pede, ou escolheu não informar. */
export function respondida(p: PerguntaAntesDeIr, r: RespostaAntesDeIr | undefined, ctx: ContextoAntesDeIr): boolean {
    if (!r || r.opcoes.length === 0) return false;
    if (r.opcoes.includes(NAO_INFORMAR)) return true;
    if (p.campo && r.opcoes[0] === DO_CAMPO) return detalheValido(p.campo, r.detalhe);
    const validas = new Set(p.opcoes(ctx).map((o) => o.id));
    if (!r.opcoes.every((id) => validas.has(id))) return false;
    const comDetalhe = opcaoComDetalhe(p, r, ctx);
    return !comDetalhe?.detalhe || detalheValido(comDetalhe.detalhe, r.detalhe);
}

// `respostas` pode faltar num rascunho guardado antes do "Antes de ir": conta como nada respondido.
// Fora do formulário desde 21/12/2026 (as perguntas são opcionais); fica para quem quiser contar o que falta.
export function faltamResponder(respostas: AntesDeIr | undefined, ctx: ContextoAntesDeIr): PerguntaAntesDeIr[] {
    return perguntasQueValem(ctx).filter((p) => !respondida(p, respostas?.[p.id], ctx));
}

/**
 * As respostas começadas e que não valem: uma opção marcada sem o detalhe que ela pede, ou um contato que não é @,
 * e-mail nem WhatsApp. É o único jeito do "Antes de ir" travar o salvar (21/12/2026): em branco é opcional.
 */
export function incompletas(respostas: AntesDeIr | undefined, ctx: ContextoAntesDeIr): PerguntaAntesDeIr[] {
    return perguntasQueValem(ctx).filter((p) => {
        const r = respostas?.[p.id];
        // Uma opção que deixou de existir (o "Com foto" antigo do documento) não trava: a tela nem mostra mais ela.
        const validas = new Set([...p.opcoes(ctx).map((o) => o.id), DO_CAMPO, NAO_INFORMAR]);
        const vivas = r?.opcoes.filter((id) => validas.has(id)) ?? [];
        return vivas.length > 0 && !respondida(p, { ...r, opcoes: vivas }, ctx);
    });
}

/** O rótulo da pergunta no formulário. */
export const rotuloDaPergunta = (p: PerguntaAntesDeIr, ctx: ContextoAntesDeIr) => p.rotuloNoFormulario?.(ctx) ?? p.rotulo;

/** As perguntas deste evento: os menores de 10 a 18 (até 22/12/2026, só de 10 a 16). */
export const perguntasQueValem = (ctx: ContextoAntesDeIr) => PERGUNTAS_ANTES_DE_IR.filter((p) => !p.aplica || p.aplica(ctx));

/** Um item do bloco da página: o título e a frase (ou as etiquetas). */
export interface ItemDaPagina {
    id: string;
    titulo: string;
    frase: string;
    tema: TemaAntesDeIr;
    etiquetas?: string[];
    destaque?: string;
}

/** A resposta, ou o padrão da pergunta quando ficou em branco (os menores). */
export const respostaOuPadrao = (p: PerguntaAntesDeIr, r: RespostaAntesDeIr | undefined): RespostaAntesDeIr | undefined =>
    r?.opcoes.length || !p.padrao ? r : { ...r, opcoes: [p.padrao] };

/** O bloco da página: o respondido e o padrão do branco, sem o "Não informar", na ordem das perguntas. */
export function itensDaPagina(respostas: AntesDeIr | undefined, ctx: ContextoAntesDeIr): ItemDaPagina[] {
    return perguntasQueValem(ctx).flatMap((p) => {
        // Era `respostas?.[p.id]`: o branco ficava fora da página.
        const r = respostaOuPadrao(p, respostas?.[p.id]);
        if (!r || r.opcoes.includes(NAO_INFORMAR) || !respondida(p, r, ctx)) return [];
        const frase = p.frase(r, ctx);
        return frase ? [{ id: p.id, titulo: p.rotulo, frase, tema: p.tema, etiquetas: p.etiquetas?.(r), destaque: p.destaque?.(r) ?? undefined }] : [];
    });
}
