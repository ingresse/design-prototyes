/**
 * IA grátis da descrição no site (29/12/2026, EVT-243 de eventos, pedido do Victor: "Fazer funcionar na Vercel", para o
 * teste de usabilidade). No `npm run dev` quem responde em /api/ia-local é a ponte do Vite (`ia-local/plugin.ts`);
 * no site, esta função. Só a descrição, pelos modelos grátis do OpenRouter, com o mesmo código da ponte
 * (`ia-local/openrouter.ts`). O banner e o texto alternativo não são lidos, como na IA grátis local.
 *
 * A chave, em ordem:
 * - `OPENROUTER_API_KEY` nas variáveis do projeto na Vercel. Sem o prefixo VITE_ de propósito: com ele, o relatório
 *   de IA (`backstage/relatorios/data/relatorio-ia.ts`) lê a chave no navegador e o build a põe no JavaScript público.
 * - Guardada no banco (30/12/2026: ninguém do time por perto tem acesso às variáveis da Vercel; Wander: "num tenho
 *   acesso"). Fica numa linha de `links_curtos`, a tabela de links do Marketplace, que só se lê pelo id: um id que sai
 *   da chave secreta do Supabase (já nas variáveis do projeto), então só o servidor sabe qual é. Grava pelo
 *   `guardar-chave` abaixo, que só aceita chave que o OpenRouter reconhece; outra chave válida substitui a anterior
 *   (para trocar a chave se ela for revogada no meio do teste). A chave nunca volta na resposta, nem vai para o código
 *   ou para a página: o repositório é público.
 * `OPENROUTER_MODELOS_DA_DESCRICAO` (opcional) troca a lista de modelos, separados por vírgula.
 * Sem chave, responde erro e a página monta o texto com os campos, como antes.
 *
 * GET  /api/ia-local                          → { ok: true, provedor: "gratis", comChave }
 * POST /api/ia-local { tipo: "descricao", campos, marcacoes, categorias, modo } → { ok: true, html, tags, categories, modelo }
 * POST /api/ia-local { tipo: "guardar-chave", chave } → { ok: true } (a chave passa a valer) | { ok: false, erro }
 *
 * Os modelos levam de 6 a 50 s. A função do tipo edge precisa começar a responder em 25 s, então a resposta sai na
 * hora, com espaços a cada 10 s enquanto o modelo escreve, e o JSON no fim (espaço antes do JSON não atrapalha a
 * leitura na página).
 */

import { escreverDescricaoGratis, MODELOS_DA_DESCRICAO } from "../ia-local/openrouter";
import type { PedidoDaDescricao } from "../ia-local/descricao-do-evento";
import { eq, rest } from "./_supabase";

export const config = { runtime: "edge" };

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
/** O pedido da descrição tem os campos do formulário em texto; mais que isso não é da página. */
const CORPO_MAXIMO = 200_000;

const responder = (dados: unknown, status = 200) => new Response(JSON.stringify(dados), { status, headers: JSON_HEADERS });

/** O formato das chaves do OpenRouter. */
const FORMATO_DA_CHAVE = /^sk-or-v1-[0-9a-f]{64}$/;

/** A chave existe e está ativa? Pergunta ao próprio OpenRouter, sem gastar pedido de modelo. */
async function chaveReconhecida(chave: string): Promise<boolean> {
    try {
        const res = await fetch("https://openrouter.ai/api/v1/key", { headers: { authorization: `Bearer ${chave}` } });
        return res.ok;
    } catch {
        return false;
    }
}

/** O id da linha da chave em `links_curtos` (12 hex, como os links): derivado da chave secreta do Supabase. */
async function idDaChave(): Promise<string | null> {
    const segredo = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
    if (!segredo) return null;
    const resumo = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`openrouter-da-descricao:${segredo}`));
    return Array.from(new Uint8Array(resumo).slice(0, 6), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function chaveGuardada(): Promise<string> {
    const id = await idDaChave();
    if (!id) return "";
    try {
        const [linha] = await rest<{ dados: string }[]>(`links_curtos?select=dados&id=${eq(id)}`);
        return linha?.dados ?? "";
    } catch {
        return "";
    }
}

const chaveDoOpenRouter = async () => process.env.OPENROUTER_API_KEY || (await chaveGuardada());

export default async function handler(req: Request): Promise<Response> {
    if (req.method === "GET") return responder({ ok: true, provedor: "gratis", comChave: !!(await chaveDoOpenRouter()) });
    if (req.method !== "POST") return responder({ ok: false, erro: "Use GET ou POST." }, 405);

    // Só a própria página: um pedido de outro site, pelo navegador, não gasta o limite diário da chave.
    const origem = req.headers.get("origin");
    if (origem && new URL(origem).host !== new URL(req.url).host) return responder({ ok: false, erro: "Pedido de outro site." }, 403);

    const texto = await req.text();
    if (texto.length > CORPO_MAXIMO) return responder({ ok: false, erro: "Pedido grande demais." }, 413);
    let corpo: { tipo?: string; chave?: string } & Omit<PedidoDaDescricao, "temCartaz">;
    try {
        corpo = JSON.parse(texto);
    } catch {
        return responder({ ok: false, erro: "Corpo não é JSON." }, 400);
    }
    if (corpo.tipo === "guardar-chave") {
        const nova = String(corpo.chave ?? "").trim();
        if (!FORMATO_DA_CHAVE.test(nova)) return responder({ ok: false, erro: "Isso não é uma chave do OpenRouter." }, 400);
        if (!(await chaveReconhecida(nova))) return responder({ ok: false, erro: "O OpenRouter não reconheceu esta chave." }, 400);
        const id = await idDaChave();
        if (!id) return responder({ ok: false, erro: "O banco não está configurado neste deploy." }, 500);
        try {
            await rest("links_curtos", { method: "POST", body: { id, dados: nova }, prefer: "resolution=merge-duplicates,return=minimal" });
        } catch (e) {
            return responder({ ok: false, erro: `O banco recusou: ${(e as Error).message}` }, 500);
        }
        return responder({ ok: true });
    }
    // Como na IA grátis local: nenhuma imagem é lida, e a página segue sem a leitura do banner e sem o alt.
    if (corpo.tipo !== "descricao") return responder({ ok: false, erro: "Leitura de imagem desligada na IA grátis." });

    const chave = await chaveDoOpenRouter();
    if (!chave) return responder({ ok: false, erro: "Sem a chave do OpenRouter: nem OPENROUTER_API_KEY na Vercel, nem guardada no banco." });
    const lista = (process.env.OPENROUTER_MODELOS_DA_DESCRICAO ?? "")
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean);
    const modelos = lista.length ? lista : MODELOS_DA_DESCRICAO;

    const codificar = new TextEncoder();
    const corpoDaResposta = new ReadableStream<Uint8Array>({
        async start(controle) {
            const espera = setInterval(() => controle.enqueue(codificar.encode(" ")), 10_000);
            let dados: unknown;
            try {
                dados = { ok: true, ...(await escreverDescricaoGratis(corpo, { chave, modelos, sinal: req.signal })) };
            } catch (e) {
                dados = { ok: false, erro: e instanceof Error ? e.message : String(e) };
            } finally {
                clearInterval(espera);
            }
            try {
                controle.enqueue(codificar.encode(JSON.stringify(dados)));
                controle.close();
            } catch {
                // A página já fechou o pedido.
            }
        },
    });
    return new Response(corpoDaResposta, { status: 200, headers: JSON_HEADERS });
}
