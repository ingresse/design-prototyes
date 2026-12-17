/**
 * Banco unificado da plataforma (gêmeo da Ingresse para protótipo).
 * Vercel Edge Function + Supabase (tabelas plataforma_documentos e plataforma_meta).
 *
 * Cada coleção guarda documentos JSON por id.
 * Coleções: eventos, pedidos, ingressos, usuarios, historico, organizacoes, criacoes, categorias (ver src/plataforma/modelo.ts).
 *
 * GET  /api/db                       → { meta, colecoes: { eventos: [...], ... } }, com ETag da revisão
 *      com If-None-Match = ETag      → 304 sem corpo quando nada mudou (só lê plataforma_meta)
 * GET  /api/db?col=eventos           → [...]
 * POST /api/db { op: "put",  col, doc }          → doc
 * POST /api/db { op: "del",  col, id }           → { ok }
 * POST /api/db { op: "seed", versao, data }      → grava só documentos que ainda não existem
 * POST /api/db { op: "reset", confirmar: "RESETAR", versao, data } → apaga tudo e grava a seed
 *
 * Sem autenticação: é dado fictício de protótipo. Nunca grave dado real de cliente.
 */

import { ErroDoBanco, eq, json as resposta, listarTudo, rest } from "./_supabase";

export const config = { runtime: "edge" };

const COLECOES = ["eventos", "pedidos", "ingressos", "usuarios", "historico", "organizacoes", "criacoes", "categorias"] as const;
type Colecao = (typeof COLECOES)[number];
/** Mesmo limite da constraint doc_ate_200kb. A seed pula documento maior para não derrubar o lote inteiro. */
const MAX_DOC = 200_000;
const LOTE = 500;

type Doc = { id: string } & Record<string, unknown>;
/** `revisao` sobe a cada gravação em plataforma_documentos (supabase/migrations/20261130150000_revisao_da_plataforma.sql). */
type Meta = { versao: string; em: string; revisao?: number };

const json = (data: unknown, status = 200, headers: Record<string, string> = {}) => resposta(data, status, { "cache-control": "no-store", ...headers });

/** ETag do banco: muda quando muda a seed ou qualquer documento. Sem a coluna revisao, não há ETag e a resposta vem sempre inteira. */
const etagDe = (meta: Meta | null) => (meta && typeof meta.revisao === "number" ? `"${meta.versao}:${meta.revisao}"` : null);

const ehColecao = (c: unknown): c is Colecao => typeof c === "string" && (COLECOES as readonly string[]).includes(c);
const ehDoc = (d: unknown): d is Doc => !!d && typeof d === "object" && typeof (d as Doc).id === "string" && (d as Doc).id.length > 0;

async function lerMeta(): Promise<Meta | null> {
    // select=* funciona com e sem a coluna revisao.
    const [linha] = await rest<Meta[]>("plataforma_meta?select=*&unica=eq.true");
    if (!linha) return null;
    return { versao: linha.versao, em: linha.em, ...(typeof linha.revisao === "number" ? { revisao: linha.revisao } : {}) };
}

async function listar(col: Colecao): Promise<Doc[]> {
    const linhas = await listarTudo<{ doc: Doc }>(`plataforma_documentos?select=doc&colecao=${eq(col)}&order=id`);
    return linhas.map((l) => l.doc);
}

async function listarTodas(): Promise<Record<Colecao, Doc[]>> {
    const colecoes = Object.fromEntries(COLECOES.map((c) => [c, [] as Doc[]])) as Record<Colecao, Doc[]>;
    const linhas = await listarTudo<{ colecao: Colecao; doc: Doc }>("plataforma_documentos?select=colecao,doc&order=colecao,id");
    for (const l of linhas) colecoes[l.colecao]?.push(l.doc);
    return colecoes;
}

/** Grava a seed em lotes. Sem sobrescrever, só entram documentos novos; com, todos substituem. */
async function gravarSeed(data: Record<string, unknown>, sobrescrever: boolean): Promise<number> {
    // Um id repetido na mesma coleção fica com o último, como acontecia no banco anterior.
    const porChave = new Map<string, { colecao: Colecao; id: string; doc: Doc }>();
    for (const colecao of COLECOES) {
        const docs = Array.isArray(data[colecao]) ? (data[colecao] as unknown[]).filter(ehDoc) : [];
        for (const doc of docs) if (JSON.stringify(doc).length <= MAX_DOC) porChave.set(`${colecao}:${doc.id}`, { colecao, id: doc.id, doc });
    }
    const linhas = [...porChave.values()];
    let gravados = 0;
    for (let i = 0; i < linhas.length; i += LOTE) {
        const novos = await rest<{ id: string }[]>("plataforma_documentos?select=id", {
            method: "POST",
            body: linhas.slice(i, i + LOTE),
            prefer: `resolution=${sobrescrever ? "merge" : "ignore"}-duplicates,return=representation`,
        });
        gravados += novos.length;
    }
    return gravados;
}

export default async function handler(req: Request): Promise<Response> {
    try {
        if (req.method === "GET") {
            const col = new URL(req.url).searchParams.get("col");
            if (col) {
                if (!ehColecao(col)) return json({ error: "coleção inválida" }, 400);
                return json(await listar(col));
            }
            // A revisão é lida antes dos documentos: se alguém gravar no meio, a próxima consulta vê revisão nova e busca de novo.
            const meta = await lerMeta();
            const etag = etagDe(meta);
            if (etag && req.headers.get("if-none-match") === etag) {
                return new Response(null, { status: 304, headers: { etag, "cache-control": "no-store" } });
            }
            return json({ meta, colecoes: await listarTodas() }, 200, etag ? { etag } : {});
        }

        if (req.method === "POST") {
            const body = (await req.json()) as Record<string, unknown>;
            const op = body.op;

            if (op === "put") {
                if (!ehColecao(body.col) || !ehDoc(body.doc)) return json({ error: "col e doc.id são obrigatórios" }, 400);
                try {
                    await rest("plataforma_documentos", {
                        method: "POST",
                        body: { colecao: body.col, id: body.doc.id, doc: body.doc },
                        prefer: "resolution=merge-duplicates,return=minimal",
                    });
                } catch (err) {
                    if (err instanceof ErroDoBanco && err.message.includes("doc_ate_200kb")) return json({ error: "documento grande demais" }, 413);
                    throw err;
                }
                return json(body.doc);
            }

            if (op === "del") {
                if (!ehColecao(body.col) || typeof body.id !== "string") return json({ error: "col e id são obrigatórios" }, 400);
                await rest(`plataforma_documentos?colecao=${eq(body.col)}&id=${eq(body.id)}`, { method: "DELETE" });
                return json({ ok: true });
            }

            if (op === "seed" || op === "reset") {
                if (typeof body.versao !== "string" || !body.data || typeof body.data !== "object") return json({ error: "versao e data são obrigatórios" }, 400);
                if (op === "reset") {
                    if (body.confirmar !== "RESETAR") return json({ error: "confirmação ausente" }, 400);
                    await rest("plataforma_documentos?colecao=not.is.null", { method: "DELETE" });
                } else {
                    const meta = await lerMeta();
                    if (meta?.versao === body.versao) return json({ gravados: 0, meta });
                }
                const gravados = await gravarSeed(body.data as Record<string, unknown>, op === "reset");
                const meta: Meta = { versao: body.versao, em: new Date().toISOString() };
                await rest("plataforma_meta", { method: "POST", body: { unica: true, ...meta }, prefer: "resolution=merge-duplicates,return=minimal" });
                return json({ gravados, meta });
            }

            return json({ error: "op inválida" }, 400);
        }

        return json({ error: "método não permitido" }, 405);
    } catch (err) {
        return json({ error: String(err) }, 500);
    }
}
