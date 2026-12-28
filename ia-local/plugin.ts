import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import type { IncomingMessage, ServerResponse } from "node:http";
import { loadEnv, type Plugin } from "vite";
import { lerRespostaDaDescricao, promptDaDescricao, type PedidoDaDescricao } from "./descricao-do-evento";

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
 */

/** "gratis" (OpenRouter, padrão desde 28/12/2026) ou "claude" (o `claude -p` logado, como era até então). */
type Provedor = "gratis" | "claude";
let provedor: Provedor = "gratis";
let chaveDoOpenRouter = "";
/**
 * Modelos grátis do OpenRouter, tentados em ordem: o que falha (limite de uso do provedor, 429, ou demora) passa a vez
 * ao próximo. Escolhidos em 28/12/2026 na lista de grátis do OpenRouter (pedido do Victor: "escolha o melhor modelo"),
 * com o prompt do gerar:
 * - Particle-1 (DeepSeek V4.1 Flash): 16 a 20 s e o único que seguiu todas as regras do prompt (sem a hora de início,
 *   sem bloco de regras de entrada, perguntas frequentes certas). O principal.
 * - Nemotron 3.5 Super VL, sem raciocínio: 6 s e sempre disponível, mas quebrou regras (fez o bloco de regras de
 *   entrada, pôs a hora de início no line-up, inventou "pagode"). A reserva.
 * - Gemma 4 31B: multilíngue, mas no limite de uso em todas as tentativas do dia. Por último.
 * Fora: GLM 5.3 e INTELLECT-4 (no limite e com raciocínio sempre ligado, lentos), Flint e Nemotron Lightning (mais de
 * 90 s), LFM3 1.7B e `openrouter/free` (gastam a resposta inteira pensando). Trocar:
 * `VITE_OPENROUTER_MODELOS_DA_DESCRICAO`, separados por vírgula.
 */
let modelosDaDescricao = ["particle-ai/particle-1:free", "nvidia/nemotron-3.5-super-vl:free", "google/gemma-4-31b-it:free"];

const MODELO = "sonnet";
const TEMPO_LIMITE_MS = 120_000;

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

const URL_DO_OPENROUTER = "https://openrouter.ai/api/v1/chat/completions";
/** Cada modelo tem até 50 s; somados, o pedido inteiro cabe nos 2 min que a página espera. */
const TEMPO_POR_MODELO_MS = 50_000;

/** A mensagem para o primeiro modelo grátis que responder. Devolve o texto da resposta e o modelo que respondeu. */
async function perguntarAoOpenRouter(sistema: string, texto: string, sinal?: AbortSignal): Promise<{ texto: string; modelo: string }> {
    if (!chaveDoOpenRouter) throw new Error("Falta VITE_OPENROUTER_API_KEY no .env.local.");
    const inicio = Date.now();
    const erros: string[] = [];
    // Duas voltas pela lista: o limite de uso dos grátis costuma passar em segundos.
    for (let volta = 0; volta < 2; volta++) {
        if (volta) await new Promise((r) => setTimeout(r, 3000));
        for (const model of modelosDaDescricao) {
            if (sinal?.aborted) throw new Error("A página cancelou o pedido.");
            const resto = TEMPO_LIMITE_MS - 5000 - (Date.now() - inicio);
            if (resto < 10_000) break;
            const relogio = AbortSignal.timeout(Math.min(TEMPO_POR_MODELO_MS, resto));
            try {
                const res = await fetch(URL_DO_OPENROUTER, {
                    method: "POST",
                    headers: { Authorization: `Bearer ${chaveDoOpenRouter}`, "content-type": "application/json", "X-Title": "Ingresse - Criar evento" },
                    body: JSON.stringify({
                        model,
                        messages: [
                            { role: "system", content: sistema },
                            { role: "user", content: texto },
                        ],
                        temperature: 0.4,
                        // Sem raciocínio longo: um modelo que pensa demais estoura o limite e não escreve nada. O Nemotron
                        // desliga de vez (com raciocínio, passou de 90 s).
                        reasoning: model.includes("nemotron") ? { enabled: false } : { effort: "low", exclude: true },
                        max_tokens: 6000,
                    }),
                    signal: sinal ? AbortSignal.any([sinal, relogio]) : relogio,
                });
                const dados = (await res.json().catch(() => null)) as { choices?: { message?: { content?: string } }[]; error?: { code?: number; message?: string } } | null;
                const resposta = dados?.choices?.[0]?.message?.content?.trim();
                if (res.ok && resposta) return { texto: resposta, modelo: model };
                erros.push(`${model}: ${dados?.error?.code ?? res.status} ${dados?.error?.message ?? "sem texto"}`);
            } catch (e) {
                if (sinal?.aborted) throw new Error("A página cancelou o pedido.");
                erros.push(`${model}: ${e instanceof Error ? e.message : String(e)}`);
            }
        }
    }
    throw new Error(`Nenhum modelo grátis respondeu (${erros.slice(-4).join("; ")}).`);
}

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
    // Na IA grátis o cartaz não vai (EVT-243): a descrição sai só dos campos.
    const m = pedido.cartaz && provedor === "claude" ? /^data:(image\/(?:png|jpeg));base64,(.+)$/.exec(pedido.cartaz) : null;
    const prompt = promptDaDescricao({
        campos: pedido.campos ?? {},
        temCartaz: !!m,
        marcacoes: pedido.marcacoes ?? [],
        categorias: pedido.categorias ?? [],
        modo: pedido.modo === "gerar" ? "gerar" : "aprimorar",
    });
    const { texto: resposta, modelo } =
        provedor === "claude"
            ? { texto: await perguntarAoClaude("Siga à risca as instruções da mensagem.", prompt, m ? { tipo: m[1], base64: m[2] } : undefined, sinal), modelo: MODELO }
            : await perguntarAoOpenRouter("Siga à risca as instruções da mensagem.", prompt, sinal);
    const lido = lerRespostaDaDescricao(resposta);
    if (!lido.html) throw new Error("O modelo não devolveu a descrição.");
    // Quem escreveu, para o console da página: no teste dá para saber se foi o principal ou a reserva.
    return { ...lido, modelo };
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
