import { termoPadrao } from "./termos";
import type { Categoria, Lote, Modalidade, Rascunho, RegrasDaInscricao } from "./tipos";

/* Fábricas: cada item nasce com o padrão que reduz digitação (RN-01, RN-03). */

let seq = 0;
export const novoId = (prefixo: string) => `${prefixo}-${Date.now().toString(36)}${(seq++).toString(36)}`;

export const novoLote = (n = 1, parcial: Partial<Lote> = {}): Lote => ({
    id: novoId("lote"),
    nome: `${n}º lote`,
    valor: null,
    vagas: null,
    dataLimite: "",
    ...parcial,
});

/** Categoria nova já vem com um lote (RN-01) e com a idade calculada no final do ano do evento (RN-03). */
export const novaCategoria = (parcial: Partial<Categoria> = {}): Categoria => ({
    id: novoId("cat"),
    nome: "",
    descricao: "",
    sexo: "todos",
    idadeMin: null,
    idadeMax: null,
    idadeEm: "fim-do-ano",
    desconto: "nenhum",
    semLimite: true,
    vagas: null,
    transferencia: "sempre",
    atleta: "qualquer",
    maxPorPedido: 1,
    limiteComprador: null,
    lotes: [novoLote(1)],
    ...parcial,
});

/**
 * Modalidade nova nasce sem categorias (v0.4: a "Geral" automática da RN-10 saiu). Enquanto é rascunho, pode ficar
 * vazia; para publicar, precisa de ao menos uma categoria com lote (pendência, SCE-13).
 */
export const novaModalidade = (parcial: Partial<Modalidade> = {}): Modalidade => ({
    id: novoId("mod"),
    nome: "",
    tipo: "",
    vagas: null,
    descricao: "",
    categorias: [],
    ...parcial,
});

/** Cópia profunda de uma categoria com ids novos (duplicar). */
export const duplicarCategoria = (c: Categoria, nome?: string): Categoria => ({
    ...c,
    id: novoId("cat"),
    nome: nome ?? c.nome,
    lotes: c.lotes.map((l) => ({ ...l, id: novoId("lote") })),
    // Chaves de acesso e cupons são vínculos externos: não vão para a cópia (como no AWA).
    chavesDeAcesso: undefined,
    cupons: undefined,
});

export const duplicarModalidade = (m: Modalidade, nome?: string): Modalidade => ({
    ...m,
    id: novoId("mod"),
    nome: nome ?? m.nome,
    categorias: m.categorias.map((c) => duplicarCategoria(c)),
});

/** v0.8 (SCE-191): lotes copiados ou duplicados começam "a revisar". */
export const marcarLotesParaRevisar = (ms: Modalidade[]): Modalidade[] =>
    ms.map((m) => ({ ...m, categorias: m.categorias.map((c) => ({ ...c, lotes: c.lotes.map((l) => ({ ...l, revisar: true })) })) }));

/** "10 km" → "10 km (cópia)", "10 km (cópia 2)"… sem repetir um nome que já existe. */
export const nomeDeCopia = (nome: string, existentes: string[]) => {
    const base = nome.trim() || "Sem nome";
    const usados = new Set(existentes.map((n) => n.trim().toLowerCase()));
    let candidato = `${base} (cópia)`;
    for (let i = 2; usados.has(candidato.toLowerCase()); i++) candidato = `${base} (cópia ${i})`;
    return candidato;
};

/** v0.19 (SCE-238): padrões das regras da inscrição, os mais comuns no esporte. */
export const REGRAS_PADRAO: RegrasDaInscricao = { variasPorCpf: false, atribuicao: "qualquer", limitePorComprador: 3, trocaDeTitularidade: false, trocaInicio: "", trocaFim: "", trocaDeInscricao: false, trocaInscricaoInicio: "", trocaInscricaoFim: "" };
export const regrasDe = (r: Pick<Rascunho, "regras">): RegrasDaInscricao => ({ ...REGRAS_PADRAO, ...r.regras });

/**
 * v0.21 (SCE-243) e v0.70 (SCE-341): as vagas da categoria são a soma das quantidades dos lotes, com as vagas da
 * modalidade como teto. Se algum lote está sem quantidade, a categoria vende enquanto houver vaga na modalidade
 * (divide as vagas com as outras categorias). Sem a modalidade, só a soma dos lotes.
 */
export const vagasDaCategoria = (c: Pick<Categoria, "lotes">, vagasDaModalidade?: number | null) => {
    const teto = vagasDaModalidade && vagasDaModalidade > 0 ? vagasDaModalidade : null;
    if (usaVagasDaModalidade(c)) return teto ?? 0;
    const soma = c.lotes.reduce((s, l) => s + (l.vagas ?? 0), 0);
    return teto != null ? Math.min(soma, teto) : soma;
};

/** v0.70 (SCE-341): algum lote sem quantidade própria: a categoria usa as vagas da modalidade. */
export const usaVagasDaModalidade = (c: Pick<Categoria, "lotes">) => c.lotes.some((l) => l.vagas == null);

export const rascunhoVazio = (): Rascunho => ({
    origem: "zero",
    nome: "",
    esporte: "",
    largada: "",
    local: null,
    imagem: null,
    termino: "",
    idadeMinima: "0",
    moeda: "BRL",
    percurso: null,
    emailInfo: "",
    emailBanner: null,
    // v0.11: o termo padrão da organização entra sozinho no evento novo (SCE-207).
    termoId: termoPadrao()?.id ?? null,
    regras: { ...REGRAS_PADRAO },
    descricao: "",
    modalidades: [],
    // Do zero o formulário começa vazio (v0.3): perguntas só na etapa Formulário de inscrição.
    perguntas: [],
    datasARevisar: [],
    salvoEm: null,
    publicado: false,
});

/** v0.77 (SCE-354): marca todos os lotes copiados como revisados (rodapé de Modalidades e aviso da publicação). */
export const marcarTodosRevisados = (r: Rascunho): Rascunho => ({
    ...r,
    modalidades: r.modalidades.map((mo) => ({ ...mo, categorias: mo.categorias.map((c) => ({ ...c, lotes: c.lotes.map((l) => (l.revisar ? { ...l, revisar: false } : l)) })) })),
});
export const lotesPorRevisar = (r: Pick<Rascunho, "modalidades">) => r.modalidades.flatMap((mo) => mo.categorias.flatMap((c) => c.lotes.filter((l) => l.revisar)));
