/**
 * IA grátis da descrição no site (29/12/2026, EVT-243 de eventos, pedido do Victor: "Fazer funcionar na Vercel", para o
 * teste de usabilidade). No `npm run dev` quem responde em /api/ia-local é a ponte do Vite (`ia-local/plugin.ts`);
 * no site, esta função. Só a descrição, pelos modelos grátis do OpenRouter, com o mesmo código da ponte
 * (`ia-local/openrouter.ts`). O banner e o texto alternativo não são lidos, como na IA grátis local.
 *
 * Variáveis do projeto na Vercel:
 * - `OPENROUTER_API_KEY` (obrigatória). Sem o prefixo VITE_ de propósito: com ele, o relatório de IA
 *   (`backstage/relatorios/data/relatorio-ia.ts`) lê a chave no navegador e o build a põe no JavaScript público.
 * - `OPENROUTER_MODELOS_DA_DESCRICAO` (opcional): troca a lista de modelos, separados por vírgula.
 * Sem a chave, responde erro e a página monta o texto com os campos, como antes.
 *
 * GET  /api/ia-local                          → { ok: true, provedor: "gratis" }
 * POST /api/ia-local { tipo: "descricao", campos, marcacoes, categorias, modo } → { ok: true, html, tags, categories, modelo }
 *
 * Os modelos levam de 6 a 50 s. A função do tipo edge precisa começar a responder em 25 s, então a resposta sai na
 * hora, com espaços a cada 10 s enquanto o modelo escreve, e o JSON no fim (espaço antes do JSON não atrapalha a
 * leitura na página).
 */

import { escreverDescricaoGratis, MODELOS_DA_DESCRICAO } from "../ia-local/openrouter";
import type { PedidoDaDescricao } from "../ia-local/descricao-do-evento";

export const config = { runtime: "edge" };

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
/** O pedido da descrição tem os campos do formulário em texto; mais que isso não é da página. */
const CORPO_MAXIMO = 200_000;

const responder = (dados: unknown, status = 200) => new Response(JSON.stringify(dados), { status, headers: JSON_HEADERS });

export default async function handler(req: Request): Promise<Response> {
    if (req.method === "GET") return responder({ ok: true, provedor: "gratis" });
    if (req.method !== "POST") return responder({ ok: false, erro: "Use GET ou POST." }, 405);

    // Só a própria página: um pedido de outro site, pelo navegador, não gasta o limite diário da chave.
    const origem = req.headers.get("origin");
    if (origem && new URL(origem).host !== new URL(req.url).host) return responder({ ok: false, erro: "Pedido de outro site." }, 403);

    const texto = await req.text();
    if (texto.length > CORPO_MAXIMO) return responder({ ok: false, erro: "Pedido grande demais." }, 413);
    let corpo: { tipo?: string } & Omit<PedidoDaDescricao, "temCartaz">;
    try {
        corpo = JSON.parse(texto);
    } catch {
        return responder({ ok: false, erro: "Corpo não é JSON." }, 400);
    }
    // Como na IA grátis local: nenhuma imagem é lida, e a página segue sem a leitura do banner e sem o alt.
    if (corpo.tipo !== "descricao") return responder({ ok: false, erro: "Leitura de imagem desligada na IA grátis." });

    const chave = process.env.OPENROUTER_API_KEY ?? "";
    if (!chave) return responder({ ok: false, erro: "Falta OPENROUTER_API_KEY nas variáveis do projeto na Vercel." });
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
