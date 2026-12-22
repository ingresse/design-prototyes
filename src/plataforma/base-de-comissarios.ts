/* ------------------------------------------------------------------ */
/*  Base de comissários da organização (BAS) e metas do comissário     */
/*                                                                     */
/*  A base é da organização; o grupo é do evento e nasce da seleção na */
/*  base. O produtor aprova cada comissário como organização (tem      */
/*  membros) ou individual (sem convite a novos membros) e diz se ele  */
/*  emite nota fiscal. Membro entra por convite do admin ou por pedido */
/*  aprovado pelo admin. A base mora em `Organizacao.baseDeComissarios`*/
/*  e, enquanto ninguém mudou nada, é a de exemplo. Só dados fictícios.*/
/* ------------------------------------------------------------------ */

import { CATEGORIAS, GRUPOS_DE_TAG, TAGS } from "./categorias-catalogo";
import { useMemo } from "react";
import { lerDoc, salvar, useColecao } from "./db";
import { useEstadoComissarios, type VendaAtribuida } from "./comissarios";
import type { Condicoes } from "./comissarios";
import type { GrupoEquipe } from "./equipe";

export type TipoDeComissario = "organizacao" | "individual";
export type StatusNaBase = "aprovado" | "pendente" | "reprovado";
export type OrigemNaBase = "cadastro" | "planilha" | "inscricao" | "evento";
export type StatusDoMembro = "ativo" | "convidado" | "pediu-entrada";

export interface MembroDoComissario {
    email: string;
    nome: string;
    status: StatusDoMembro;
    desde: string;
}

export interface ComissarioDaBase {
    id: string;
    organizacaoId: string;
    nome: string;
    tipo: TipoDeComissario;
    status: StatusNaBase;
    origem: OrigemNaBase;
    /** O admin do grupo de comissários. */
    responsavel: { nome: string; email: string; telefone?: string };
    cidade?: string;
    /** Ids das categorias de evento do mapa do Grupo (as mesmas do cadastro de eventos). */
    categorias: string[];
    /** Ids das tags de gênero musical; só com categoria de música. */
    generos: string[];
    /** O que a pessoa quer vender. */
    interesses: Interesse[];
    /** Evento do interesse "evento". */
    eventoDeInteresse?: string;
    canais: string[];
    comoChegou?: string;
    /** Privada do produtor: o comissário nunca vê. */
    anotacao?: string;
    emiteNotaFiscal: boolean;
    /** Condições combinadas com a organização, que vêm preenchidas em cada evento (BAS-63). */
    acordo?: AcordoDoComissario;
    /** Documento de quem emite a nota, informado pelo próprio comissário quando a organização exige. */
    documento?: string;
    /** Consentimento separado e opcional para a Ingresse usar os dados. */
    consentiuIngresse?: boolean;
    motivoDaReprovacao?: string;
    /** Quem não é o admin. */
    membros: MembroDoComissario[];
    criadoEm: string;
}

export type FormaDePagamento = "plataforma" | "pix" | "transferencia";
export const ROTULO_PAGAMENTO: Record<FormaDePagamento, string> = { plataforma: "Pela Ingresse", pix: "Pix por fora", transferencia: "Transferência por fora" };
export interface AcordoDoComissario {
    condicoes?: Condicoes;
    pagamento: FormaDePagamento[];
    /** Nome do arquivo ou referência do contrato. */
    contrato?: string;
    /** Taxas e outras combinações, em texto. */
    taxas?: string;
}

export type Interesse = "evento" | "categoria" | "genero" | "produtora" | "ingresse";

/** O que a pessoa quer vender, em frase curta por item. */
export function textoDosInteresses(c: Pick<ComissarioDaBase, "interesses">, organizacao: string, evento?: string) {
    const rotulo: Record<Interesse, string> = {
        evento: evento ?? "um evento específico",
        categoria: "eventos das categorias marcadas",
        genero: "eventos dos gêneros marcados",
        produtora: `eventos da ${organizacao}`,
        ingresse: "eventos de toda a Ingresse",
    };
    return (Object.keys(rotulo) as Interesse[]).filter((i) => c.interesses.includes(i)).map((i) => rotulo[i]);
}

export const ROTULO_TIPO: Record<TipoDeComissario, string> = { organizacao: "Organização", individual: "Individual" };
export const ROTULO_ORIGEM: Record<OrigemNaBase, string> = { cadastro: "Cadastro", planilha: "Planilha", inscricao: "Inscrição", evento: "Venda em evento" };
export const OPCOES_DE_CATEGORIA = [...CATEGORIAS].sort((a, b) => a.ordem - b.ordem).map((c) => ({ id: c.id, label: c.nome }));
export const OPCOES_DE_GENERO = TAGS.filter((tag) => tag.grupo === "genero").map((tag) => ({ id: tag.id, label: tag.nome }));
const CATEGORIAS_COM_GENERO = GRUPOS_DE_TAG.find((g) => g.id === "genero")?.categorias ?? [];
export const temGenero = (categorias: string[]) => categorias.some((c) => CATEGORIAS_COM_GENERO.includes(c));
const nomes = (opcoes: { id: string; label: string }[], ids: string[]) => opcoes.filter((o) => ids.includes(o.id)).map((o) => o.label);
export const nomesDasCategorias = (ids: string[]) => nomes(OPCOES_DE_CATEGORIA, ids);
export const nomesDosGeneros = (ids: string[]) => nomes(OPCOES_DE_GENERO, ids);
export const CANAIS_DE_DIVULGACAO = ["WhatsApp", "Instagram", "TikTok", "Presencial"];

/* ---------------- metas: mínimo e cortesia ---------------- */

export type ContagemDaMeta = "evento" | "setor" | "dia" | "dia-setor";

export interface RegrasDeMeta {
    /** Ingressos vendidos a partir dos quais a comissão vale. `null`: sem mínimo. */
    minimo: number | null;
    /** A cada `aCada` ingressos, o vendedor ganha 1 cortesia, até `limite`. `null`: sem cortesia por meta. */
    cortesia: {
        aCada: number;
        limite: number;
        /** Ingresso que a cortesia dá. Ausente: o primeiro do evento. */
        ingressoId?: string;
    } | null;
    /** Como a venda é somada para o mínimo e a cortesia. */
    contagem: ContagemDaMeta;
}

/** Sem limite próprio: a transferência segue a regra do evento (BAS-58). */
export const REGRA_DE_TRANSFERENCIA = "passar adiante segue a regra do evento: a partir da segunda vez é cobrado";

export const SEM_META: RegrasDeMeta = { minimo: null, cortesia: null, contagem: "evento" };

export const ROTULO_CONTAGEM: Record<ContagemDaMeta, string> = {
    evento: "No evento todo",
    setor: "Por setor",
    dia: "Por dia",
    "dia-setor": "Por dia e setor",
};

export const temMeta = (m?: RegrasDeMeta): m is RegrasDeMeta => !!m && (m.minimo !== null || m.cortesia !== null);

type VendaContavel = Pick<VendaAtribuida, "itemId" | "setor" | "quantidade" | "canal" | "status">;

const dataDoDia = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" });

/** Em que soma a venda entra: o evento, o setor, o dia da sessão do ingresso ou os dois. */
export function recorteDaVenda(v: VendaContavel, contagem: ContagemDaMeta, diaDoItem: Map<string, string>) {
    if (contagem === "evento") return "Evento todo";
    const inicio = v.itemId ? diaDoItem.get(v.itemId) : undefined;
    const dia = inicio ? dataDoDia.format(new Date(inicio)) : "Sem data";
    if (contagem === "setor") return v.setor || "Sem setor";
    if (contagem === "dia") return dia;
    return `${dia}, ${v.setor || "sem setor"}`;
}

/** Só venda paga conta: cortesia e cancelado ficam de fora. */
export const contaNaMeta = (v: VendaContavel) => v.canal !== "cortesia" && v.status !== "cancelada";

export function somaPorRecorte(vendas: VendaContavel[], contagem: ContagemDaMeta, diaDoItem: Map<string, string>) {
    const soma = new Map<string, number>();
    for (const v of vendas.filter(contaNaMeta)) {
        const k = recorteDaVenda(v, contagem, diaDoItem);
        soma.set(k, (soma.get(k) ?? 0) + v.quantidade);
    }
    return soma;
}

export const cortesiasGanhas = (vendidos: number, m: RegrasDeMeta) => (m.cortesia ? Math.min(m.cortesia.limite, Math.floor(vendidos / m.cortesia.aCada)) : 0);

/**
 * As vendas que bateram meta, na ordem em que aconteceram (linha do tempo). O mínimo soma o grupo
 * todo; a cortesia, as vendas de cada pessoa. Uma venda pode aparecer mais de uma vez.
 */
export function marcosDeMeta<T extends VendaContavel & { data: string; vendedor: string }>(vendas: T[], m: RegrasDeMeta | undefined, diaDoItem: Map<string, string>): T[] {
    if (!temMeta(m)) return [];
    const marcos: T[] = [];
    const doGrupo = new Map<string, number>();
    const daPessoa = new Map<string, number>();
    for (const v of vendas.filter(contaNaMeta).sort((a, b) => a.data.localeCompare(b.data))) {
        const recorte = recorteDaVenda(v, m.contagem, diaDoItem);
        const antesDoGrupo = doGrupo.get(recorte) ?? 0;
        doGrupo.set(recorte, antesDoGrupo + v.quantidade);
        if (m.minimo !== null && antesDoGrupo < m.minimo && antesDoGrupo + v.quantidade >= m.minimo) marcos.push(v);
        const chave = `${v.vendedor}|${recorte}`;
        const antes = daPessoa.get(chave) ?? 0;
        daPessoa.set(chave, antes + v.quantidade);
        for (let i = cortesiasGanhas(antes, m); i < cortesiasGanhas(antes + v.quantidade, m); i++) marcos.push(v);
    }
    return marcos;
}

export function textoDasMetas(m?: RegrasDeMeta) {
    if (!temMeta(m)) return "Sem metas";
    const partes: string[] = [];
    if (m.minimo !== null) partes.push(`comissão a partir de ${m.minimo} ingressos`);
    if (m.cortesia) partes.push(`1 cortesia a cada ${m.cortesia.aCada} vendidos, até ${m.cortesia.limite}`);
    const texto = `${partes.join("; ")}, contando ${ROTULO_CONTAGEM[m.contagem].toLowerCase()}`;
    return texto[0].toUpperCase() + texto.slice(1);
}

/* ---------------- base de exemplo ---------------- */

const DIA = 86_400_000;
const antes = (dias: number) => new Date(Date.now() - dias * DIA).toISOString();

type Exemplo = Partial<ComissarioDaBase> & Pick<ComissarioDaBase, "nome" | "responsavel">;

/** Quem a organização ainda não vendeu com: cadastro, fila de inscrição e a persona do Freepass. */
const EXEMPLOS: Exemplo[] = [
    {
        nome: "Vitor Almeida",
        // A persona do Freepass é admin de uma equipe, com um pedido de entrada à espera.
        tipo: "organizacao",
        membros: [{ email: "lia@exemplo.com", nome: "Lia Exemplo", status: "pediu-entrada", desde: antes(1) }],
        responsavel: { nome: "Vitor Almeida", email: "vitor.almeida@email.com", telefone: "(11) 90000-0001" }, cidade: "São Paulo", categorias: ["shows", "festas-e-baladas"], generos: ["eletronica", "techno"], canais: ["Instagram", "WhatsApp"], comoChegou: "Indicação" },
    {
        nome: "Atlética Exemplo",
        responsavel: { nome: "Bruna Exemplo", email: "bruna@exemplo.com", telefone: "(19) 90000-0002" },
        cidade: "Campinas",
        categorias: ["universitario"],
        generos: ["funk", "sertanejo"],
        canais: ["WhatsApp", "Presencial"],
        emiteNotaFiscal: true,
        membros: [
            { email: "rafa@exemplo.com", nome: "Rafa Exemplo", status: "ativo", desde: antes(40) },
            { email: "duda@exemplo.com", nome: "Duda Exemplo", status: "pediu-entrada", desde: antes(2) },
        ],
    },
    { nome: "Caio Exemplo", tipo: "individual", responsavel: { nome: "Caio Exemplo", email: "caio@exemplo.com" }, cidade: "Santos", categorias: ["festivais"], generos: ["rock", "indie"], canais: ["TikTok"] },
    { nome: "Coletivo Exemplo", status: "pendente", origem: "inscricao", responsavel: { nome: "Nina Exemplo", email: "nina@exemplo.com", telefone: "(11) 90000-0003" }, cidade: "São Paulo", categorias: ["festivais", "festas-e-baladas"], generos: ["house", "techno"], interesses: ["categoria", "produtora"], canais: ["Instagram"], comoChegou: "Link de inscrição" },
    { nome: "Léo Exemplo", tipo: "individual", status: "pendente", origem: "inscricao", responsavel: { nome: "Léo Exemplo", email: "leo@exemplo.com" }, cidade: "Sorocaba", categorias: ["shows"], generos: ["mpb"], interesses: ["produtora", "ingresse"], consentiuIngresse: true, canais: ["WhatsApp"] },
];

export const novoComissario = (organizacaoId: string, dados: Exemplo): ComissarioDaBase => ({
    id: `base-${organizacaoId}-${dados.responsavel.email.toLowerCase()}`,
    organizacaoId,
    tipo: "organizacao",
    status: "aprovado",
    origem: "cadastro",
    categorias: [],
    generos: [],
    interesses: [],
    canais: [],
    emiteNotaFiscal: false,
    membros: [],
    criadoEm: antes(60),
    ...dados,
});

/** Base de exemplo: quem já é comissário em algum evento, mais os de `EXEMPLOS`. */
function baseDeExemplo(organizacaoId: string, grupos: GrupoEquipe[]) {
    const porEmail = new Map<string, ComissarioDaBase>();
    for (const g of grupos) {
        if (g.organizacaoId !== organizacaoId || !g.comissarioId) continue;
        const email = (g.responsavel ?? g.operadores[0] ?? "").toLowerCase();
        if (!email || porEmail.has(email)) continue;
        const nomeDe = (e: string) => g.nomes?.[e] ?? e.split("@")[0];
        porEmail.set(
            email,
            novoComissario(organizacaoId, {
                nome: g.nome,
                tipo: g.operadores.length > 1 ? "organizacao" : "individual",
                origem: "evento",
                responsavel: { nome: nomeDe(email), email },
                membros: g.operadores.filter((e) => e.toLowerCase() !== email).map((e) => ({ email: e, nome: nomeDe(e), status: "ativo", desde: g.criadoEm })),
                criadoEm: g.criadoEm,
            }),
        );
    }
    for (const x of EXEMPLOS) {
        const email = x.responsavel.email.toLowerCase();
        const doEvento = porEmail.get(email);
        porEmail.set(email, doEvento ? { ...doEvento, ...x, nome: doEvento.nome, membros: [...doEvento.membros, ...(x.membros ?? []).filter((m) => !doEvento.membros.some((d) => d.email === m.email))], origem: "evento" } : novoComissario(organizacaoId, x));
    }
    return [...porEmail.values()];
}

/* ---------------- leitura ---------------- */

/** O grupo é deste comissário? Pelo vínculo gravado ou pelo e-mail do admin (grupos anteriores à base). */
export const grupoDoComissario = (g: GrupoEquipe, c: ComissarioDaBase) =>
    g.organizacaoId === c.organizacaoId && !!g.comissarioId && (g.comissarioBaseId === c.id || (!g.comissarioBaseId && (g.responsavel ?? "").toLowerCase() === c.responsavel.email.toLowerCase()));

export function useBaseDeComissarios(organizacaoId: string) {
    const organizacoes = useColecao("organizacoes");
    const estado = useEstadoComissarios();
    const gravada = organizacoes.find((o) => o.id === organizacaoId)?.baseDeComissarios;
    // Bases gravadas antes de categoria e gênero não têm os campos.
    return useMemo(() => gravada?.map((c) => ({ ...c, categorias: c.categorias ?? [], generos: c.generos ?? [], interesses: c.interesses ?? [] })) ?? baseDeExemplo(organizacaoId, estado.grupos), [gravada, organizacaoId, estado.grupos]);
}

/* ---------------- ações ---------------- */

/** Muda a base de uma organização. A primeira mudança grava a base de exemplo junto. */
export function mudarBase(organizacaoId: string, atual: ComissarioDaBase[], fn: (lista: ComissarioDaBase[]) => ComissarioDaBase[]) {
    const org = lerDoc("organizacoes", organizacaoId);
    if (org) void salvar("organizacoes", { ...org, baseDeComissarios: fn(org.baseDeComissarios ?? atual) });
}

export const mudarComissario = (c: ComissarioDaBase, atual: ComissarioDaBase[], dados: Partial<ComissarioDaBase>) =>
    mudarBase(c.organizacaoId, atual, (l) => l.map((x) => (x.id === c.id ? { ...x, ...dados } : x)));
