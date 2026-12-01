/**
 * Acesso ao Supabase pelas APIs da Vercel, sem biblioteca: a API REST do banco (PostgREST) por fetch.
 * O arquivo começa com "_" para a Vercel não publicá-lo como rota.
 *
 * Variáveis na Vercel (Production e Preview):
 *   SUPABASE_URL         https://<ref>.supabase.co
 *   SUPABASE_SECRET_KEY  chave secreta do projeto (sb_secret_...). Aceita também
 *                        SUPABASE_SERVICE_ROLE_KEY, o nome que a integração da Vercel usa.
 *
 * A chave secreta fica só no servidor. As tabelas têm RLS sem policy, então a chave
 * publicável não acessa nada (supabase/migrations/20261130120000_banco_dos_prototipos.sql).
 */

const BASE = (process.env.SUPABASE_URL ?? "").replace(/\/$/, "");
const CHAVE = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

/** Limite de linhas por resposta do Supabase; listas maiores vêm em páginas. */
const PAGINA = 1000;

export class ErroDoBanco extends Error {
    constructor(
        readonly status: number,
        /** Código do Postgres (ex.: 23514 para check, 23503 para chave estrangeira). */
        readonly codigo: string | undefined,
        mensagem: string,
    ) {
        super(mensagem);
    }
}

interface Opcoes {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    body?: unknown;
    /** Cabeçalho Prefer do PostgREST (ex.: "resolution=merge-duplicates,return=minimal"). */
    prefer?: string;
}

/** Chama /rest/v1/<caminho>. `caminho` já vem com a query (filtros com valores codificados). */
export async function rest<T = unknown>(caminho: string, opcoes: Opcoes = {}): Promise<T> {
    if (!BASE || !CHAVE) throw new ErroDoBanco(500, undefined, "SUPABASE_URL e SUPABASE_SECRET_KEY não estão configuradas");

    const headers: Record<string, string> = { apikey: CHAVE, "content-type": "application/json" };
    // Chave legada (JWT) também vai no Authorization; as chaves novas (sb_...) só no apikey.
    if (CHAVE.startsWith("eyJ")) headers.authorization = `Bearer ${CHAVE}`;
    if (opcoes.prefer) headers.prefer = opcoes.prefer;

    const res = await fetch(`${BASE}/rest/v1/${caminho}`, {
        method: opcoes.method ?? "GET",
        headers,
        body: opcoes.body === undefined ? undefined : JSON.stringify(opcoes.body),
        cache: "no-store",
    });
    const texto = await res.text();
    let dados: unknown = null;
    try {
        dados = texto ? JSON.parse(texto) : null;
    } catch {
        dados = texto;
    }
    if (!res.ok) {
        const erro = (dados ?? {}) as { code?: string; message?: string };
        throw new ErroDoBanco(res.status, erro.code, erro.message ?? texto);
    }
    return dados as T;
}

/** Lê todas as linhas de uma consulta GET, página por página. A consulta precisa ter `order`. */
export async function listarTudo<T>(caminho: string): Promise<T[]> {
    const todas: T[] = [];
    for (let inicio = 0; ; inicio += PAGINA) {
        const pagina = await rest<T[]>(`${caminho}&limit=${PAGINA}&offset=${inicio}`);
        todas.push(...pagina);
        if (pagina.length < PAGINA) return todas;
    }
}

/** Valor de filtro do PostgREST, codificado para a URL (eq.<valor>). */
export const eq = (valor: string) => `eq.${encodeURIComponent(valor)}`;

export function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
    return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", ...headers } });
}
