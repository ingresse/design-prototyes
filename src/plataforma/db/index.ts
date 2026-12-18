import { useMemo, useSyncExternalStore } from "react";
import { COLECOES, type Colecoes, type NomeColecao } from "../modelo";
import { agora } from "../regras";
import { SEED, SEED_VERSAO } from "./seed";

/* ------------------------------------------------------------------ */
/*  Cliente do banco unificado                                         */
/*                                                                     */
/*  Compartilhado: /api/db (Supabase, pela Vercel). Todo mundo que     */
/*  abre o protótipo vê o mesmo mundo.                                 */
/*  Local: quando a API não responde (ex.: `npm run dev` sem           */
/*  `vercel dev`), o mesmo banco vive no localStorage deste navegador. */
/*                                                                     */
/*  Escrita otimista: a tela muda na hora e a gravação vai em seguida. */
/*  Outras abas e aparelhos recebem a mudança no próximo ciclo         */
/*  (foco na janela ou a cada POLL_MS).                                */
/* ------------------------------------------------------------------ */

export type ModoBanco = "carregando" | "compartilhado" | "local";

type Tabelas = { [C in NomeColecao]: Record<string, Colecoes[C]> };

interface Estado {
    modo: ModoBanco;
    tabelas: Tabelas;
    /** Muda a cada alteração; hooks derivam listas a partir dela. */
    versao: number;
    erro: string | null;
}

const ENDPOINT = "/api/db";
const LOCAL_KEY = "plataforma:db:v1";
const POLL_MS = 8000;

const vazio = (): Tabelas => ({ eventos: {}, pedidos: {}, ingressos: {}, usuarios: {}, historico: {}, organizacoes: {}, criacoes: {}, categorias: {} });

let estado: Estado = { modo: "carregando", tabelas: vazio(), versao: 0, erro: null };
const ouvintes = new Set<() => void>();

function emitir(patch: Partial<Estado>) {
    estado = { ...estado, ...patch, versao: estado.versao + 1 };
    ouvintes.forEach((l) => l());
}

const indexar = (colecoes: Partial<Record<NomeColecao, { id: string }[]>>): Tabelas => {
    const t = vazio();
    for (const c of COLECOES) for (const d of colecoes[c] ?? []) (t[c] as Record<string, unknown>)[d.id] = d;
    return t;
};

/** Fim das sessões da seed, por id da sessão: completa, só na leitura, as sessões gravadas antes de existir `fim`. */
const FIM_DA_SEED = new Map(SEED.eventos.flatMap((e) => e.sessoes.flatMap((x) => (x.fim ? [[x.id, x.fim] as const] : []))));

function completarFimDasSessoes(t: Tabelas): Tabelas {
    for (const [id, ev] of Object.entries(t.eventos)) {
        if (!ev.sessoes?.some((x) => !x.fim && FIM_DA_SEED.has(x.id))) continue;
        t.eventos[id] = { ...ev, sessoes: ev.sessoes.map((x) => (x.fim || !FIM_DA_SEED.has(x.id) ? x : { ...x, fim: FIM_DA_SEED.get(x.id) })) };
    }
    return t;
}

/* ---------------- transporte ---------------- */

async function api<T>(init?: RequestInit, query = ""): Promise<T> {
    const res = await fetch(`${ENDPOINT}${query}`, { cache: "no-store", ...init, headers: { "content-type": "application/json", ...(init?.headers ?? {}) } });
    const tipo = res.headers.get("content-type") ?? "";
    if (!res.ok || !tipo.includes("application/json")) throw new Error(`API ${res.status}`);
    return res.json() as Promise<T>;
}

const post = <T,>(body: unknown) => api<T>({ method: "POST", body: JSON.stringify(body) });

/**
 * Eventos que a seed nova publicou (2026-11-23.1: INCEPTION, 4102, com histórico de vendas). Completar a seed
 * não muda documento que já existe, então quem já tinha o banco gravado ficava com o evento em rascunho:
 * aqui ele passa a publicado, só se ainda estiver em rascunho (um status escolhido depois é respeitado).
 */
const PUBLICADOS_PELA_SEED = ["4102"];
function publicarDaSeed(t: Tabelas) {
    for (const id of PUBLICADOS_PELA_SEED) {
        const ev = t.eventos[id];
        if (ev?.status === "rascunho") t.eventos[id] = { ...ev, status: "publicado" };
    }
}

/**
 * Instagram do evento (EVT-168) vindo da seed para eventos já gravados sem o campo (2026-11-24.2: perfis da D-EDGE).
 * Completar a seed não muda documento que já existe; aqui o campo entra só se ainda não houver um.
 */
const INSTAGRAM_DA_SEED = new Map(SEED.eventos.flatMap((e) => (e.instagram ? [[e.id, e.instagram] as const] : [])));
/** Perfil errado que uma seed anterior gravou (2026-11-24.1: @primaverasound não é o do festival). Sai na leitura. */
const INSTAGRAM_ERRADO = "primaverasound";
function instagramDaSeed(t: Tabelas): Tabelas {
    for (const [id, ev] of Object.entries(t.eventos)) if (ev.instagram === INSTAGRAM_ERRADO) t.eventos[id] = { ...ev, instagram: undefined };
    for (const [id, ig] of INSTAGRAM_DA_SEED) {
        const ev = t.eventos[id];
        if (ev && ev.instagram === undefined) t.eventos[id] = { ...ev, instagram: ig };
    }
    return t;
}

/** Evento recorrente gravado antes de 14/12/2026 tinha um tipo próprio; hoje é show ou festa com a regra (EVT-171). */
function recorrenteComoShow(t: Tabelas): Tabelas {
    for (const [id, ev] of Object.entries(t.eventos)) if ((ev.tipo as string | undefined) === "recorrente") t.eventos[id] = { ...ev, tipo: "show" };
    return t;
}

const normalizar = (t: Tabelas) => recorrenteComoShow(instagramDaSeed(t));

function lerLocal(): Tabelas | null {
    try {
        const raw = localStorage.getItem(LOCAL_KEY);
        if (!raw) return null;
        const p = JSON.parse(raw) as { versao?: string; tabelas?: Tabelas };
        if (!p.tabelas) return null;
        // Coleção criada depois da gravação (ex.: criacoes, categorias): começa vazia.
        for (const c of COLECOES) p.tabelas[c] ??= {} as never;
        // Seed nova: completa com o que falta, sem sobrescrever o que já existe.
        if (p.versao !== SEED_VERSAO) {
            const seed = indexar(SEED);
            for (const c of COLECOES) p.tabelas[c] = { ...seed[c], ...(p.tabelas[c] ?? {}) } as never;
            publicarDaSeed(p.tabelas);
        }
        return normalizar(completarFimDasSessoes(p.tabelas));
    } catch {
        return null;
    }
}

function gravarLocal() {
    try {
        localStorage.setItem(LOCAL_KEY, JSON.stringify({ versao: SEED_VERSAO, tabelas: estado.tabelas }));
    } catch {
        /* storage cheio ou bloqueado: segue só em memória */
    }
}

/* ---------------- ciclo de vida ---------------- */

let iniciado = false;
/** Gravações em voo: enquanto houver, a sincronização não sobrescreve a tela com dado velho. */
let pendentes = 0;
/**
 * Revisão do banco que esta aba já mostra (ETag do /api/db). Vai no If-None-Match, e a API
 * responde 304 sem corpo quando nada mudou, em vez de mandar o banco inteiro a cada POLL_MS.
 */
let revisao: string | null = null;

async function sincronizar() {
    if (estado.modo === "local") return;
    try {
        const res = await fetch(ENDPOINT, { cache: "no-store", headers: revisao ? { "if-none-match": revisao } : {} });
        if (res.status === 304) {
            if (estado.erro) emitir({ erro: null });
            return;
        }
        if (!res.ok || !(res.headers.get("content-type") ?? "").includes("application/json")) throw new Error(`API ${res.status}`);
        const r = (await res.json()) as { meta: { versao?: string } | null; colecoes: Partial<Record<NomeColecao, { id: string }[]>> };
        if (r.meta?.versao !== SEED_VERSAO) {
            await post({ op: "seed", versao: SEED_VERSAO, data: SEED });
            return sincronizar();
        }
        // A revisão só fica guardada quando a tela recebe estes dados; com gravação em voo, a próxima consulta busca de novo.
        if (pendentes === 0) {
            revisao = res.headers.get("etag");
            emitir({ modo: "compartilhado", tabelas: normalizar(completarFimDasSessoes(indexar(r.colecoes))), erro: null });
        }
    } catch (err) {
        if (estado.modo === "carregando") {
            emitir({ modo: "local", tabelas: lerLocal() ?? indexar(SEED), erro: null });
            gravarLocal();
        } else emitir({ erro: `Sem conexão com o banco (${String(err)})` });
    }
}

function iniciar() {
    if (iniciado || typeof window === "undefined") return;
    iniciado = true;
    void sincronizar();
    const tick = () => document.visibilityState === "visible" && sincronizar();
    window.setInterval(tick, POLL_MS);
    window.addEventListener("focus", tick);
    // Outra aba no modo local gravou: recarrega.
    window.addEventListener("storage", (e) => {
        if (e.key === LOCAL_KEY && estado.modo === "local") emitir({ tabelas: lerLocal() ?? estado.tabelas });
    });
}

function assinar(l: () => void) {
    iniciar();
    ouvintes.add(l);
    return () => {
        ouvintes.delete(l);
    };
}

/* ---------------- escrita ---------------- */

/** Grava (cria ou substitui) um documento. Atualiza `atualizadoEm` se o tipo tiver o campo. */
export async function salvar<C extends NomeColecao>(col: C, doc: Colecoes[C]): Promise<Colecoes[C]> {
    iniciar();
    const d = ("atualizadoEm" in doc ? { ...doc, atualizadoEm: agora() } : doc) as Colecoes[C];
    emitir({ tabelas: { ...estado.tabelas, [col]: { ...estado.tabelas[col], [d.id]: d } } });
    if (estado.modo === "local") gravarLocal();
    else {
        pendentes++;
        try {
            await post({ op: "put", col, doc: d });
        } catch (err) {
            // O servidor não mudou: sem revisão, a próxima consulta traz o banco inteiro e desfaz a mudança da tela.
            revisao = null;
            emitir({ erro: `Não salvou no banco compartilhado (${String(err)})` });
        } finally {
            pendentes--;
        }
    }
    return d;
}

/** Grava vários de uma vez (ex.: pedido pago + ingressos emitidos). */
export async function salvarVarios(docs: { [C in NomeColecao]?: Colecoes[C][] }) {
    await Promise.all(COLECOES.flatMap((c) => (docs[c] ?? []).map((d) => salvar(c, d as never))));
}

export async function remover(col: NomeColecao, id: string) {
    iniciar();
    const tabela = { ...estado.tabelas[col] };
    delete tabela[id];
    emitir({ tabelas: { ...estado.tabelas, [col]: tabela } });
    if (estado.modo === "local") gravarLocal();
    else
        await post({ op: "del", col, id }).catch((err) => {
            revisao = null;
            emitir({ erro: String(err) });
        });
}

/** Volta o mundo para a seed. Apaga tudo o que foi criado por todo mundo (no modo compartilhado). */
export async function resetarBanco() {
    if (estado.modo === "local") {
        emitir({ tabelas: indexar(SEED) });
        gravarLocal();
        return;
    }
    await post({ op: "reset", confirmar: "RESETAR", versao: SEED_VERSAO, data: SEED });
    await sincronizar();
}

/* ---------------- leitura ---------------- */

/** Leitura síncrona fora de componente (ex.: dentro de uma ação). */
export const lerBanco = () => estado;
export const lerDoc = <C extends NomeColecao>(col: C, id: string): Colecoes[C] | undefined => estado.tabelas[col][id];
export const lerColecao = <C extends NomeColecao>(col: C): Colecoes[C][] => Object.values(estado.tabelas[col]);

/** Garante que o banco começou a carregar (para quem só lê com lerColecao). */
export const iniciarBanco = iniciar;
/** Assinatura fora de componente (stores de produto que espelham o banco). */
export const assinarBanco = assinar;

export function useBanco(): Estado {
    return useSyncExternalStore(assinar, () => estado, () => estado);
}

export function useColecao<C extends NomeColecao>(col: C): Colecoes[C][] {
    const { tabelas } = useBanco();
    const tabela = tabelas[col];
    return useMemo(() => Object.values(tabela), [tabela]);
}

export function useDoc<C extends NomeColecao>(col: C, id: string | null | undefined): Colecoes[C] | undefined {
    const { tabelas } = useBanco();
    return id ? tabelas[col][id] : undefined;
}

/** Para testes e depuração no console. */
if (typeof window !== "undefined") (window as unknown as { __banco?: unknown }).__banco = { lerBanco, resetarBanco };

