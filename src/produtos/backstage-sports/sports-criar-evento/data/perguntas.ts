import type { Modalidade, OpcaoDePergunta, Pergunta, Presenca, Rascunho, TipoDeResposta } from "./tipos";

/* ------------------------------------------------------------------ */
/*  Perguntas do formulário de inscrição (SCE-100 a SCE-115)           */
/*  Biblioteca de perguntas prontas, herança das perguntas "todas" e   */
/*  a presença de cada pergunta em cada categoria.                     */
/* ------------------------------------------------------------------ */

let seq = 0;
const id = (p: string) => `${p}-${Date.now().toString(36)}${(seq++).toString(36)}`;

export const TIPOS_COM_OPCOES: TipoDeResposta[] = ["selecao-unica", "lista-suspensa", "multipla"];
export const temOpcoes = (t: TipoDeResposta) => TIPOS_COM_OPCOES.includes(t);

export const novaOpcao = (nome = "", quantidade: number | null = null): OpcaoDePergunta => ({ id: id("opc"), nome, quantidade });

/** Ids das categorias que existem hoje no rascunho. */
export const idsDasCategorias = (modalidades: Modalidade[]) => modalidades.flatMap((m) => m.categorias.map((c) => c.id));

/** Pergunta nova: por padrão vale para todas as categorias, opcional (SCE-104). */
export const novaPergunta = (r: Pick<Rascunho, "modalidades">, parcial: Partial<Pergunta> = {}): Pergunta => {
    const base: Pergunta = { id: id("perg"), titulo: "", tipo: "texto-curto", opcoes: [], todas: true, padrao: "opcional", vinculos: {}, ...parcial };
    return base.todas ? { ...base, vinculos: Object.fromEntries(idsDasCategorias(r.modalidades).map((c) => [c, base.padrao])) } : base;
};

/** Presença da pergunta numa categoria. */
export const presencaNa = (p: Pergunta, categoriaId: string): Presenca | "nao" => p.vinculos[categoriaId] ?? "nao";

/** Muda a presença numa categoria. Tirar de uma categoria desfaz o "todas". */
export const comPresenca = (p: Pergunta, categoriaIds: string[], estado: Presenca | "nao"): Pergunta => {
    const vinculos = { ...p.vinculos };
    for (const c of categoriaIds) {
        if (estado === "nao") delete vinculos[c];
        else vinculos[c] = estado;
    }
    return { ...p, vinculos, todas: estado === "nao" ? false : p.todas };
};

/** Herança (SCE-105): categorias novas recebem as perguntas marcadas como "todas". */
export const herdarPerguntas = (perguntas: Pergunta[], novasCategorias: string[]): Pergunta[] =>
    perguntas.map((p) => (p.todas ? { ...p, vinculos: { ...p.vinculos, ...Object.fromEntries(novasCategorias.map((c) => [c, p.padrao])) } } : p));

/** Duplicar categoria ou modalidade copia os vínculos da original para a cópia (SCE-105). */
export const copiarVinculos = (perguntas: Pergunta[], deParaCategoria: Record<string, string>): Pergunta[] =>
    perguntas.map((p) => {
        const extra: Record<string, Presenca> = {};
        for (const [de, para] of Object.entries(deParaCategoria)) if (p.vinculos[de]) extra[para] = p.vinculos[de];
        return Object.keys(extra).length ? { ...p, vinculos: { ...p.vinculos, ...extra } } : p;
    });

/** Perguntas que aparecem para o atleta de uma categoria, na ordem do formulário. */
export const perguntasDaCategoria = (perguntas: Pergunta[], categoriaId: string) => perguntas.filter((p) => !!p.vinculos[categoriaId]);

/** A pergunta tem opção com quantidade disponível (estoque) definida. */
export const temEstoque = (p: Pergunta) => temOpcoes(p.tipo) && p.opcoes.some((o) => o.quantidade != null);

/**
 * Pergunta com estoque vinda de outro evento (SCE-172, v0.12 SCE-208): as quantidades não vêm (o estoque é de
 * cada evento); cada opção fica "a definir" até receber um número ou "Sem limite".
 */
export const zerarEstoqueCopiado = (p: Pergunta): Pergunta =>
    temEstoque(p) ? { ...p, opcoes: p.opcoes.map((o) => ({ ...o, quantidade: null, aDefinir: true, copiada: true })) } : p;
export const marcarEstoqueParaRevisar = (ps: Pergunta[]): Pergunta[] => ps.map(zerarEstoqueCopiado);

/** Opções ainda sem quantidade definida (a pergunta pede revisão enquanto houver alguma). */
export const opcoesADefinir = (p: Pergunta) => (temOpcoes(p.tipo) ? p.opcoes.filter((o) => o.aDefinir) : []);
export const precisaDefinirEstoque = (p: Pergunta) => opcoesADefinir(p).length > 0;

/**
 * Traz perguntas de outro evento para as categorias copiadas (SCE-171). `dePara` liga a categoria de origem à
 * nova. Pergunta com o mesmo título e tipo de uma que já existe aqui só ganha os vínculos (não duplica, e o
 * estoque continua o deste evento); as outras entram como cópia, só nas categorias novas, e as com estoque
 * pedem revisão.
 */
export function trazerPerguntas(atuais: Pergunta[], deOutroEvento: Pergunta[], dePara: Record<string, string>): Pergunta[] {
    let resultado = [...atuais];
    for (const fonte of deOutroEvento) {
        const vinculos: Record<string, Presenca> = {};
        for (const [de, para] of Object.entries(dePara)) if (fonte.vinculos[de]) vinculos[para] = fonte.vinculos[de];
        if (!Object.keys(vinculos).length) continue;
        const igual = resultado.find((p) => p.tipo === fonte.tipo && p.titulo.trim().toLowerCase() === fonte.titulo.trim().toLowerCase());
        if (igual) {
            resultado = resultado.map((p) => (p.id === igual.id ? { ...p, vinculos: { ...p.vinculos, ...vinculos } } : p));
            continue;
        }
        const nova: Pergunta = {
            id: id("perg"),
            titulo: fonte.titulo,
            tipo: fonte.tipo,
            padrao: fonte.padrao,
            todas: false,
            opcoes: fonte.opcoes.map((o) => novaOpcao(o.nome, o.quantidade)),
            vinculos,
        };
        resultado.push(zerarEstoqueCopiado(nova));
    }
    return resultado;
}

/* ---------------- biblioteca ---------------- */

const TAMANHOS = ["PP", "P", "M", "G", "GG", "XG"];

export interface PerguntaPronta {
    id: string;
    titulo: string;
    descricao: string;
    criar: (r: Pick<Rascunho, "modalidades">) => Pergunta;
}

export const BIBLIOTECA: PerguntaPronta[] = [
    {
        id: "camiseta",
        titulo: "Tamanho da camiseta",
        descricao: "Masculina e feminina, do PP ao XG",
        criar: (r) =>
            novaPergunta(r, {
                titulo: "Tamanho da camiseta",
                tipo: "lista-suspensa",
                padrao: "obrigatoria",
                opcoes: [...TAMANHOS.map((t) => novaOpcao(`Masculina ${t}`)), ...TAMANHOS.map((t) => novaOpcao(`Feminina ${t}`))],
            }),
    },
    {
        id: "emergencia",
        titulo: "Contato de emergência",
        descricao: "Nome e telefone",
        criar: (r) => novaPergunta(r, { titulo: "Contato de emergência (nome e telefone)", tipo: "texto-curto", padrao: "obrigatoria" }),
    },
    {
        id: "sangue",
        titulo: "Tipo sanguíneo",
        descricao: "A+, A−, B+, B−, AB+, AB−, O+, O−",
        criar: (r) =>
            novaPergunta(r, {
                titulo: "Tipo sanguíneo",
                tipo: "lista-suspensa",
                opcoes: ["A+", "A−", "B+", "B−", "AB+", "AB−", "O+", "O−", "Não sei"].map((t) => novaOpcao(t)),
            }),
    },
    {
        id: "equipe",
        titulo: "Equipe ou assessoria",
        descricao: "Texto curto, opcional",
        criar: (r) => novaPergunta(r, { titulo: "Equipe ou assessoria", tipo: "texto-curto" }),
    },
    {
        id: "retirada",
        titulo: "Data de retirada do kit",
        descricao: "Dias e horários com quantidade",
        criar: (r) =>
            novaPergunta(r, {
                titulo: "Quando você vai retirar o kit?",
                tipo: "selecao-unica",
                padrao: "obrigatoria",
                opcoes: [novaOpcao("Sexta, das 10h às 20h", 800), novaOpcao("Sábado, das 9h às 18h", 800)],
            }),
    },
    {
        id: "aceite",
        titulo: "Aceite do regulamento",
        descricao: "Caixa de marcar obrigatória",
        criar: (r) =>
            novaPergunta(r, { titulo: "Aceite do regulamento", tipo: "multipla", padrao: "obrigatoria", opcoes: [novaOpcao("Li e aceito o regulamento do evento")] }),
    },
];

export const daBiblioteca = (idPronta: string, r: Pick<Rascunho, "modalidades">) => BIBLIOTECA.find((b) => b.id === idPronta)!.criar(r);

/** Cópia de uma pergunta de outro evento: vale para todas as categorias deste evento, com a presença da original. */
export const copiarPergunta = (p: Pergunta, r: Pick<Rascunho, "modalidades">): Pergunta =>
    novaPergunta(r, { titulo: p.titulo, tipo: p.tipo, padrao: p.padrao, opcoes: p.opcoes.map((o) => novaOpcao(o.nome, o.quantidade)) });

/* ------------------------------------------------------------------ */
/*  v0.72 (SCE-351): consumo do estoque das opções com o evento à      */
/*  venda. Só exibe; as regras de estoque seguem as mesmas. No         */
/*  produto, "selecionadas" vem do BFF; aqui é simulado.               */
/* ------------------------------------------------------------------ */

/** Item de protótipo: fração do limite já escolhida, pela posição da opção (inclui uma perto do limite e uma esgotada). */
const CONSUMO_SIMULADO = [0.79, 0.79, 0.81, 0.77, 0.71, 0.65, 0.92, 0.85, 1, 0.74, 0.6, 0.55];

/** A partir de quanto do limite a opção está "perto do limite". */
export const PERTO_DO_LIMITE = 0.9;

export type EstadoDoConsumo = "normal" | "perto" | "esgotada" | "sem-limite";

export interface ConsumoDaOpcao {
    selecionadas: number;
    limite: number | null;
    restam: number | null;
    estado: EstadoDoConsumo;
}

/** Quantas vezes a opção já foi escolhida (simulado). Opção sem nome é nova: ninguém escolheu ainda. */
export const selecionadasNaSimulacao = (o: OpcaoDePergunta, indice: number) => {
    if (!o.nome.trim()) return 0;
    if (o.quantidade != null) return Math.min(o.quantidade, Math.round(o.quantidade * CONSUMO_SIMULADO[indice % CONSUMO_SIMULADO.length]));
    return 30 + ((indice * 37) % 120);
};

export function consumoDaOpcao(o: OpcaoDePergunta, indice: number): ConsumoDaOpcao {
    const selecionadas = selecionadasNaSimulacao(o, indice);
    const limite = o.quantidade;
    if (limite == null) return { selecionadas, limite: null, restam: null, estado: "sem-limite" };
    const restam = Math.max(0, limite - selecionadas);
    const estado: EstadoDoConsumo = restam === 0 ? "esgotada" : selecionadas >= limite * PERTO_DO_LIMITE ? "perto" : "normal";
    return { selecionadas, limite, restam, estado };
}

/** Totais da pergunta: estoque das opções com limite, selecionadas nelas e no total. */
export function consumoDaPergunta(p: Pergunta) {
    // O índice é o da opção na pergunta, o mesmo usado na linha de cada opção.
    const cs = p.opcoes.map((o, i) => (o.aDefinir ? null : consumoDaOpcao(o, i))).filter((c): c is ConsumoDaOpcao => c != null);
    const comLimite = cs.filter((c) => c.limite != null);
    const estoque = comLimite.reduce((s, c) => s + (c.limite ?? 0), 0);
    const selecionadasComLimite = comLimite.reduce((s, c) => s + c.selecionadas, 0);
    return {
        estoque,
        selecionadasComLimite,
        restam: Math.max(0, estoque - selecionadasComLimite),
        selecionadas: cs.reduce((s, c) => s + c.selecionadas, 0),
        todasComLimite: comLimite.length === cs.length && cs.length > 0,
        algumaComLimite: comLimite.length > 0,
    };
}
