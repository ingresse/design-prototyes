/**
 * Links curtos do Marketplace e do Totem — Vercel Edge Function + Supabase (tabela links_curtos).
 *
 * Guarda o `cfg` (base64) do evento sob um id derivado do HASH do conteúdo.
 * Idempotente: o mesmo config gera sempre o mesmo id, então:
 *   - links iguais não criam entradas novas;
 *   - mudar o config gera um id novo (link novo), sem sobrescrever o antigo.
 *
 * GET  /api/links?id=<id>  → { data: <base64> } | 404
 * POST /api/links { data } → { id }
 */

import { eq, json, rest } from "./_supabase";

export const config = { runtime: "edge" };

const ID_VALIDO = /^[0-9a-f]{12}$/;

/** id curto = primeiros 12 hex do SHA-256 do conteúdo. */
async function hashId(data: string): Promise<string> {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(data));
    return Array.from(new Uint8Array(buf).slice(0, 6))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
}

export default async function handler(req: Request): Promise<Response> {
    try {
        const url = new URL(req.url);

        if (req.method === "GET") {
            const id = url.searchParams.get("id");
            if (!id) return json({ error: "id obrigatório" }, 400);
            if (!ID_VALIDO.test(id)) return json(null, 404);
            const [linha] = await rest<{ dados: string }[]>(`links_curtos?select=dados&id=${eq(id)}`);
            return linha ? json({ data: linha.dados }) : json(null, 404);
        }

        if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });

        const body = (await req.json()) as { data?: unknown };
        const data = typeof body.data === "string" ? body.data : "";
        if (!data) return json({ error: "data obrigatório" }, 400);

        const id = await hashId(data);
        // Se o id já existe, nada muda (on conflict do nothing).
        await rest("links_curtos", { method: "POST", body: { id, dados: data }, prefer: "resolution=ignore-duplicates,return=minimal" });
        return json({ id }, 201);
    } catch (e) {
        return json({ error: (e as Error).message }, 500);
    }
}
