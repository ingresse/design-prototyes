/**
 * Usability API — Vercel Edge Function + Supabase (tabelas usabilidade_testes e usabilidade_sessoes).
 *
 * Cada participante grava a própria linha em usabilidade_sessoes: nenhuma resposta
 * sobrescreve a de outro.
 *
 * Local: `vercel dev` serve esta API junto do Vite. Sem isso, o store cai no fallback localStorage.
 *
 * GET  /api/usability                         → teste[]
 * GET  /api/usability?testeId=<id>            → teste | 404
 * GET  /api/usability?testeId=<id>&sessoes=1  → sessao[]
 * POST /api/usability { action: "saveTeste", teste }    → teste (201)
 * POST /api/usability { action: "removeTeste", id }     → { ok }
 * POST /api/usability { action: "saveSessao", sessao }  → sessao (201)
 */

import { eq, json, listarTudo, rest } from "./_supabase";

export const config = { runtime: "edge" };

async function listTestes(): Promise<unknown[]> {
    const linhas = await listarTudo<{ teste: unknown }>("usabilidade_testes?select=teste&order=criado_em,id");
    return linhas.map((l) => l.teste);
}

async function listSessoes(testeId: string): Promise<unknown[]> {
    const linhas = await listarTudo<{ sessao: unknown }>(`usabilidade_sessoes?select=sessao&teste_id=${eq(testeId)}&order=criado_em,id`);
    return linhas.map((l) => l.sessao);
}

export default async function handler(req: Request): Promise<Response> {
    try {
        const url = new URL(req.url);

        if (req.method === "GET") {
            const testeId = url.searchParams.get("testeId");
            const sessoes = url.searchParams.get("sessoes");
            if (sessoes && testeId) return json(await listSessoes(testeId));
            if (testeId) {
                const [linha] = await rest<{ teste: unknown }[]>(`usabilidade_testes?select=teste&id=${eq(testeId)}`);
                return linha ? json(linha.teste) : json(null, 404);
            }
            return json(await listTestes());
        }

        if (req.method !== "POST") {
            return new Response("Method not allowed", { status: 405 });
        }

        const body = (await req.json()) as Record<string, unknown>;
        const action = body.action as string | undefined;

        if (action === "saveTeste") {
            const teste = body.teste as { id?: unknown };
            if (!teste || typeof teste.id !== "string") return new Response("teste.id obrigatório", { status: 400 });
            // Atualizar mantém o lugar do teste na lista (criado_em não muda).
            await rest("usabilidade_testes", { method: "POST", body: { id: teste.id, teste }, prefer: "resolution=merge-duplicates,return=minimal" });
            return json(teste, 201);
        }

        if (action === "removeTeste") {
            const id = String(body.id ?? "");
            await rest(`usabilidade_sessoes?teste_id=${eq(id)}`, { method: "DELETE" });
            await rest(`usabilidade_testes?id=${eq(id)}`, { method: "DELETE" });
            return json({ ok: true });
        }

        if (action === "saveSessao") {
            const sessao = body.sessao as { id?: unknown; testeId?: unknown };
            if (!sessao || typeof sessao.id !== "string" || typeof sessao.testeId !== "string") {
                return new Response("sessao.id e sessao.testeId obrigatórios", { status: 400 });
            }
            await rest("usabilidade_sessoes", {
                method: "POST",
                body: { teste_id: sessao.testeId, id: sessao.id, sessao },
                prefer: "resolution=merge-duplicates,return=minimal",
            });
            return json(sessao, 201);
        }

        return new Response("Unknown action", { status: 400 });
    } catch (err) {
        console.error("Usability API error:", err);
        return new Response("Internal error", { status: 500 });
    }
}
