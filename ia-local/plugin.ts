import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import type { IncomingMessage, ServerResponse } from "node:http";
import { loadEnv, type Plugin } from "vite";
import { lerRespostaDaDescricao, promptDaDescricao, type PedidoDaDescricao } from "./descricao-do-evento";
import { escreverDescricaoGratis, MODELOS_DA_DESCRICAO, TEMPO_LIMITE_MS } from "./openrouter";

/* ------------------------------------------------------------------ */
/*  IA local: o Claude logado nesta máquina lê o banner do evento      */
/*  e escreve o rascunho da descrição                                  */
/*                                                                     */
/*  Dois papéis. Na classificação, descrever o banner em uma frase,    */
/*  que vai para o embedding (modelo do Hugging Face, no navegador)    */
/*  junto do texto, do nome e da descrição do evento. No rascunho da   */
/*  descrição (EVT-194), escrever o texto com o prompt do Backstage    */
/*  (descricao-do-evento.ts), lendo o cartaz, e devolver junto as      */
/*  marcações e as categorias.                                         */
/*                                                                     */
/*  Só existe no `npm run dev` (apply: "serve"): na Vercel não há      */
/*  ponte, a classificação segue sem o banner e o rascunho é o montado */
/*  na página. Chama o `claude -p` com o login de quem roda, sem API   */
/*  key e sem outra plataforma. O prompt é montado aqui (a página só   */
/*  manda a imagem e os campos) e o Claude roda sem ferramentas: só lê */
/*  e responde.                                                        */
/*                                                                     */
/*  GET  /api/ia-local                       → { ok: true } (a ponte existe)
 *  POST /api/ia-local { imagem: dataUrl }   → { ok: true, descricao }
 *  POST /api/ia-local { tipo: "alt", imagem: dataUrl } → { ok: true, descricao } (texto alternativo)
 *  POST /api/ia-local { tipo: "descricao", campos, cartaz?, marcacoes, categorias, modo?: "gerar" | "aprimorar" }
 *                                           → { ok: true, html, tags, categories } (EVT-194)
 *
 *  IA grátis (28/12/2026, EVT-243 de eventos, pedido do Victor para o teste de usabilidade: "assim levo o custo a 0"):
 *  com `VITE_IA_DO_CADASTRO` diferente de "claude" (o padrão), nada daqui chama o Claude. O banner e o texto
 *  alternativo não são lidos (respondem erro, e a página segue sem eles), e a descrição é escrita por um modelo
 *  grátis do OpenRouter, com a chave `VITE_OPENROUTER_API_KEY` do .env.local, o mesmo prompt e sem o cartaz. As
 *  categorias e as marcações saem do embedding no navegador (src/plataforma/categorias.ts). Para voltar ao Claude:
 *  `VITE_IA_DO_CADASTRO=claude` no .env.local (o Vite reinicia sozinho).
 *
 *  No site (29/12/2026, pedido do Victor: "Fazer funcionar na Vercel"): esta ponte só roda no `npm run dev`; lá quem
 *  responde em /api/ia-local é a função `api/ia-local.ts`, só com a IA grátis e só a descrição, com a chave
 *  `OPENROUTER_API_KEY` das variáveis do projeto na Vercel. As duas usam o mesmo `openrouter.ts`.
 */

/** "gratis" (OpenRouter, padrão desde 28/12/2026) ou "claude" (o `claude -p` logado, como era até então). */
type Provedor = "gratis" | "claude";
let provedor: Provedor = "gratis";
let chaveDoOpenRouter = "";
/** Os modelos grátis da descrição, em ordem (a escolha está em `openrouter.ts`); o .env.local pode trocar a lista. */
let modelosDaDescricao = MODELOS_DA_DESCRICAO;

const MODELO = "sonnet";

/** Uma mensagem para o `claude -p`, com imagem opcional. Devolve o texto da resposta. */
function perguntarAoClaude(sistema: string, texto: string, imagem?: { tipo: string; base64: string }, sinal?: AbortSignal): Promise<string> {
    return new Promise((resolve, reject) => {
        // Sem ANTHROPIC_API_KEY no ambiente, o CLI usa o login da pessoa (assinatura), não uma chave paga à parte.
        const env = { ...process.env };
        delete env.ANTHROPIC_API_KEY;
        const filho = spawn(
            "claude",
            [
                "-p",
                "--input-format", "stream-json",
                "--output-format", "stream-json",
                "--verbose",
                "--model", MODELO,
                // Sem ferramentas, MCP, configurações ou sessão gravada: só a pergunta e a resposta.
                "--tools", "",
                "--strict-mcp-config",
                "--setting-sources", "",
                "--no-session-persistence",
                "--system-prompt", sistema,
            ],
            // Fora do repositório, para não carregar o CLAUDE.md do projeto.
            { cwd: tmpdir(), env, stdio: ["pipe", "pipe", "pipe"] },
        );

        let saida = "";
        let erro = "";
        const relogio = setTimeout(() => {
            filho.kill("SIGTERM");
            reject(new Error("O Claude demorou demais para responder."));
        }, TEMPO_LIMITE_MS);

        // A página desistiu (o formulário mudou e pediu outro rascunho): o processo para junto.
        sinal?.addEventListener(
            "abort",
            () => {
                clearTimeout(relogio);
                filho.kill("SIGTERM");
                reject(new Error("A página cancelou o pedido."));
            },
            { once: true },
        );
        filho.stdout.on("data", (b) => (saida += b));
        filho.stderr.on("data", (b) => (erro += b));
        filho.on("error", (e) => {
            clearTimeout(relogio);
            reject(new Error(`Não deu para abrir o claude (${e.message}). Ele está instalado e logado?`));
        });
        filho.on("close", () => {
            clearTimeout(relogio);
            const linha = saida.split("\n").find((l) => l.includes('"type":"result"'));
            if (!linha) return reject(new Error(erro.trim() || "O claude não devolveu resposta."));
            const r = JSON.parse(linha) as { is_error?: boolean; result?: string };
            if (r.is_error || !r.result) return reject(new Error(r.result || "O claude devolveu erro."));
            resolve(r.result.trim());
        });

        const conteudo: unknown[] = [];
        if (imagem) conteudo.push({ type: "image", source: { type: "base64", media_type: imagem.tipo, data: imagem.base64 } });
        conteudo.push({ type: "text", text: texto });
        filho.stdin.end(`${JSON.stringify({ type: "user", message: { role: "user", content: conteudo } })}\n`);
    });
}

/* ---------------- OpenRouter (IA grátis, EVT-243) ---------------- */

// Desde 29/12/2026 em `openrouter.ts`, que a função da Vercel (`api/ia-local.ts`) também usa. Sem mudança no que faz.

/* ---------------- leitura do banner ---------------- */

async function lerBanner(dataUrl: string) {
    const m = /^data:(image\/(?:png|jpeg));base64,(.+)$/.exec(dataUrl);
    if (!m) throw new Error("Mande o banner como PNG ou JPG.");
    const descricao = await perguntarAoClaude(
        "Você lê banners de eventos de uma plataforma de ingressos brasileira. Responda só com a descrição, em português, sem aspas.",
        "Em uma frase de até 30 palavras, descreva o que este banner mostra e que tipo de evento ele anuncia (gênero musical, festa, espetáculo, público). Cite textos importantes escritos na arte. Não use travessão.",
        { tipo: m[1], base64: m[2] },
    );
    return { descricao };
}

/* ---------------- texto alternativo (21/12/2026) ---------------- */

/**
 * O alt de uma imagem do Criar evento (capa, galeria e imagem no meio da descrição): o que ela mostra, curto, para
 * quem usa leitor de tela. Pedido próprio, e não a leitura do banner, que descreve o evento e vinha com cara de
 * legenda ("Banner de…").
 */
async function descreverParaAlt(dataUrl: string) {
    const m = /^data:(image\/(?:png|jpeg));base64,(.+)$/.exec(dataUrl);
    if (!m) throw new Error("Mande a imagem como PNG ou JPG.");
    const descricao = await perguntarAoClaude(
        "Você escreve o texto alternativo (alt) de imagens para quem usa leitor de tela, numa plataforma de ingressos brasileira. Responda só com o texto, em português, sem aspas.",
        "Escreva o texto alternativo desta imagem: o que ela mostra, numa frase de até 125 caracteres. Comece pelo que importa, sem \"Imagem de\", \"Foto de\" nem \"Banner de\". Cite um texto escrito na arte só se ele for o principal. Não use travessão.",
        { tipo: m[1], base64: m[2] },
    );
    return { descricao };
}

/* ---------------- rascunho da descrição (EVT-194) ---------------- */

async function escreverDescricao(pedido: Omit<PedidoDaDescricao, "temCartaz"> & { cartaz?: string }, sinal: AbortSignal) {
    // Na IA grátis o cartaz não vai (EVT-243): a descrição sai só dos campos, em `openrouter.ts`.
    if (provedor !== "claude") return escreverDescricaoGratis(pedido, { chave: chaveDoOpenRouter, modelos: modelosDaDescricao, sinal });
    const m = pedido.cartaz ? /^data:(image\/(?:png|jpeg));base64,(.+)$/.exec(pedido.cartaz) : null;
    const prompt = promptDaDescricao({
        campos: pedido.campos ?? {},
        temCartaz: !!m,
        marcacoes: pedido.marcacoes ?? [],
        categorias: pedido.categorias ?? [],
        modo: pedido.modo === "gerar" ? "gerar" : "aprimorar",
    });
    const resposta = await perguntarAoClaude("Siga à risca as instruções da mensagem.", prompt, m ? { tipo: m[1], base64: m[2] } : undefined, sinal);
    const lido = lerRespostaDaDescricao(resposta);
    if (!lido.html) throw new Error("O modelo não devolveu a descrição.");
    // Quem escreveu, para o console da página.
    return { ...lido, modelo: MODELO };
}

/* ---------------- HTTP ---------------- */

const lerCorpo = (req: IncomingMessage) =>
    new Promise<string>((resolve, reject) => {
        let corpo = "";
        req.on("data", (b) => (corpo += b));
        req.on("end", () => resolve(corpo));
        req.on("error", reject);
    });

const responder = (res: ServerResponse, status: number, dados: unknown) => {
    res.statusCode = status;
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify(dados));
};

export function iaLocal(): Plugin {
    return {
        name: "ia-local",
        apply: "serve",
        configResolved(config) {
            // O .env.local inteiro, sem filtrar o prefixo: a chave só é lida aqui, no servidor local.
            const env = loadEnv(config.mode, config.envDir || config.root, "");
            provedor = env.VITE_IA_DO_CADASTRO === "claude" ? "claude" : "gratis";
            chaveDoOpenRouter = env.VITE_OPENROUTER_API_KEY ?? "";
            const lista = (env.VITE_OPENROUTER_MODELOS_DA_DESCRICAO ?? "").split(",").map((x) => x.trim()).filter(Boolean);
            if (lista.length) modelosDaDescricao = lista;
        },
        configureServer(server) {
            server.middlewares.use("/api/ia-local", async (req, res) => {
                if (req.method === "GET") return responder(res, 200, { ok: true, provedor });
                if (req.method !== "POST") return responder(res, 405, { ok: false, erro: "Use GET ou POST." });
                // Se a página fechar o pedido antes da resposta, o Claude para.
                const cancelar = new AbortController();
                res.on("close", () => {
                    if (!res.writableEnded) cancelar.abort();
                });
                try {
                    const corpo = JSON.parse(await lerCorpo(req)) as { imagem?: string; tipo?: string } & Omit<PedidoDaDescricao, "temCartaz"> & { cartaz?: string };
                    if (corpo.tipo === "descricao") return responder(res, 200, { ok: true, ...(await escreverDescricao(corpo, cancelar.signal)) });
                    // Na IA grátis, nenhuma imagem é lida (EVT-243): a página segue sem a leitura do banner e sem o alt.
                    if (provedor !== "claude") return responder(res, 200, { ok: false, erro: "Leitura de imagem desligada na IA grátis." });
                    if (corpo.tipo === "alt") {
                        if (!corpo.imagem) return responder(res, 400, { ok: false, erro: "Mande a imagem." });
                        return responder(res, 200, { ok: true, ...(await descreverParaAlt(corpo.imagem)) });
                    }
                    if (!corpo.imagem) return responder(res, 400, { ok: false, erro: "Mande a imagem do banner." });
                    return responder(res, 200, { ok: true, ...(await lerBanner(corpo.imagem)) });
                } catch (e) {
                    return responder(res, 500, { ok: false, erro: e instanceof Error ? e.message : String(e) });
                }
            });
        },
    };
}
