/**
 * Checkout feedback API — Vercel Edge Function + Supabase (tabela checkout_feedback_respostas).
 *
 * Guarda as respostas do teste de usabilidade do checkout Pix: uma linha por resposta,
 * gravada isolada, sem sobrescrever a dos outros.
 *
 * Local: `vercel dev`. Sem a API, o store do cliente cai no fallback localStorage.
 *
 * GET  /api/checkout-feedback                        → resposta[]
 * POST /api/checkout-feedback { action: "save", resposta } → resposta (201)
 * POST /api/checkout-feedback { action: "delete", id }     → { ok }
 */

import { eq, json, listarTudo, rest } from "./_supabase";

export const config = { runtime: "edge" };

async function listRespostas(): Promise<unknown[]> {
    const linhas = await listarTudo<{ resposta: unknown }>("checkout_feedback_respostas?select=resposta&order=criado_em,id");
    return linhas.map((l) => l.resposta);
}

export default async function handler(req: Request): Promise<Response> {
    try {
        if (req.method === "GET") {
            return json(await listRespostas());
        }

        if (req.method !== "POST") {
            return new Response("Method not allowed", { status: 405 });
        }

        const body = (await req.json()) as Record<string, unknown>;
        if (body.action === "save") {
            const resposta = body.resposta as { id?: unknown };
            if (!resposta || typeof resposta.id !== "string") return new Response("resposta.id obrigatório", { status: 400 });
            await rest("checkout_feedback_respostas", {
                method: "POST",
                body: { id: resposta.id, resposta },
                prefer: "resolution=merge-duplicates,return=minimal",
            });
            return json(resposta, 201);
        }

        if (body.action === "delete") {
            const id = String(body.id ?? "");
            await rest(`checkout_feedback_respostas?id=${eq(id)}`, { method: "DELETE" });
            return json({ ok: true });
        }

        return new Response("Unknown action", { status: 400 });
    } catch (err) {
        console.error("Checkout feedback API error:", err);
        return new Response("Internal error", { status: 500 });
    }
}
