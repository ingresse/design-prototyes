/**
 * Comments API — Vercel Edge Function + Supabase (tabelas comentarios e comentario_respostas).
 *
 * Setup: SUPABASE_URL e SUPABASE_SECRET_KEY na Vercel (ver api/_supabase.ts).
 * Local: `vercel dev` serve esta API junto do Vite. Sem ela, os comentários
 * ficam no localStorage (src/lib/comments).
 *
 * GET  /api/comments → Comment[]
 * POST /api/comments { action: "add", input }                       → Comment (201)
 * POST /api/comments { action: "remove", id }                       → { ok }
 * POST /api/comments { action: "addReply", commentId, input }       → CommentReply (201)
 * POST /api/comments { action: "removeReply", commentId, replyId }  → { ok }
 */

import { ErroDoBanco, eq, json, listarTudo, rest } from "./_supabase";

export const config = { runtime: "edge" };

interface CommentReply {
    id: string;
    text: string;
    author: string;
    createdAt: string;
}

interface Comment {
    id: string;
    pathname: string | null;
    anchorSelector: string;
    offsetX: number;
    offsetY: number;
    text: string;
    author: string;
    createdAt: string;
    replies: CommentReply[];
}

interface LinhaResposta {
    id: string;
    texto: string;
    autor: string;
    criado_em: string;
}

interface LinhaComentario {
    id: string;
    pathname: string | null;
    anchor_selector: string;
    offset_x: number;
    offset_y: number;
    texto: string;
    autor: string;
    criado_em: string;
    comentario_respostas?: LinhaResposta[];
}

const COLUNAS_RESPOSTA = "id,texto,autor,criado_em";
const COLUNAS = `id,pathname,anchor_selector,offset_x,offset_y,texto,autor,criado_em,comentario_respostas(${COLUNAS_RESPOSTA})`;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const iso = (data: string) => new Date(data).toISOString();

const paraResposta = (r: LinhaResposta): CommentReply => ({ id: r.id, text: r.texto, author: r.autor, createdAt: iso(r.criado_em) });

const paraComentario = (c: LinhaComentario): Comment => ({
    id: c.id,
    pathname: c.pathname,
    anchorSelector: c.anchor_selector,
    offsetX: c.offset_x,
    offsetY: c.offset_y,
    text: c.texto,
    author: c.autor,
    createdAt: iso(c.criado_em),
    replies: (c.comentario_respostas ?? []).map(paraResposta),
});

function clamp(value: unknown, max: number): string {
    return String(value ?? "").slice(0, max);
}

async function listAll(): Promise<Comment[]> {
    const linhas = await listarTudo<LinhaComentario>(`comentarios?select=${COLUNAS}&order=criado_em,id&comentario_respostas.order=criado_em`);
    return linhas.map(paraComentario);
}

export default async function handler(req: Request): Promise<Response> {
    try {
        if (req.method === "GET") {
            return json(await listAll());
        }
        if (req.method !== "POST") {
            return new Response("Method not allowed", { status: 405 });
        }

        const body = (await req.json()) as Record<string, unknown>;
        const action = body.action as string | undefined;

        if (action === "add") {
            const input = (body.input ?? {}) as Record<string, unknown>;
            const [linha] = await rest<LinhaComentario[]>(`comentarios?select=${COLUNAS}`, {
                method: "POST",
                body: {
                    pathname: input.pathname == null ? null : String(input.pathname),
                    anchor_selector: String(input.anchorSelector ?? "body"),
                    offset_x: Number(input.offsetX ?? 0) || 0,
                    offset_y: Number(input.offsetY ?? 0) || 0,
                    texto: clamp(input.text, 2000),
                    autor: clamp(input.author, 60) || "Anônimo",
                },
                prefer: "return=representation",
            });
            return json(paraComentario(linha), 201);
        }

        if (action === "remove") {
            const id = String(body.id ?? "");
            // As respostas saem junto (on delete cascade).
            if (UUID.test(id)) await rest(`comentarios?id=${eq(id)}`, { method: "DELETE" });
            return json({ ok: true });
        }

        if (action === "addReply") {
            const commentId = String(body.commentId ?? "");
            const input = (body.input ?? {}) as Record<string, unknown>;
            if (!UUID.test(commentId)) return new Response("Comment not found", { status: 404 });
            try {
                const [linha] = await rest<LinhaResposta[]>(`comentario_respostas?select=${COLUNAS_RESPOSTA}`, {
                    method: "POST",
                    body: { comentario_id: commentId, texto: clamp(input.text, 2000), autor: clamp(input.author, 60) || "Anônimo" },
                    prefer: "return=representation",
                });
                return json(paraResposta(linha), 201);
            } catch (err) {
                // 23503: o comentário não existe (chave estrangeira).
                if (err instanceof ErroDoBanco && err.codigo === "23503") return new Response("Comment not found", { status: 404 });
                throw err;
            }
        }

        if (action === "removeReply") {
            const commentId = String(body.commentId ?? "");
            const replyId = String(body.replyId ?? "");
            if (UUID.test(commentId) && UUID.test(replyId)) {
                await rest(`comentario_respostas?id=${eq(replyId)}&comentario_id=${eq(commentId)}`, { method: "DELETE" });
            }
            return json({ ok: true });
        }

        return new Response("Unknown action", { status: 400 });
    } catch (err) {
        console.error("Comments API error:", err);
        return new Response("Internal error", { status: 500 });
    }
}
