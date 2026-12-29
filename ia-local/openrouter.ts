/* ------------------------------------------------------------------ */
/*  IA grátis da descrição (EVT-243): os modelos grátis do OpenRouter  */
/*                                                                     */
/*  Sem dependência do Vite nem do Node: quem usa é a ponte local      */
/*  (`plugin.ts`, no `npm run dev`) e a função da Vercel               */
/*  (`api/ia-local.ts`, no site), desde 29/12/2026 (pedido do Victor:  */
/*  "Fazer funcionar na Vercel", para o teste de usabilidade). Antes   */
/*  o código ficava dentro do `plugin.ts`, sem mudança no que faz.     */
/* ------------------------------------------------------------------ */

import { lerRespostaDaDescricao, promptDaDescricao, type PedidoDaDescricao } from "./descricao-do-evento";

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
 * 90 s), LFM3 1.7B e `openrouter/free` (gastam a resposta inteira pensando). Trocar: `VITE_OPENROUTER_MODELOS_DA_DESCRICAO`
 * no .env.local, `OPENROUTER_MODELOS_DA_DESCRICAO` na Vercel, separados por vírgula.
 */
export const MODELOS_DA_DESCRICAO = ["particle-ai/particle-1:free", "nvidia/nemotron-3.5-super-vl:free", "google/gemma-4-31b-it:free"];

/** O pedido inteiro, como a página espera (2 min). */
export const TEMPO_LIMITE_MS = 120_000;
const URL_DO_OPENROUTER = "https://openrouter.ai/api/v1/chat/completions";
/** Cada modelo tem até 50 s; somados, o pedido inteiro cabe nos 2 min que a página espera. */
const TEMPO_POR_MODELO_MS = 50_000;

/** Um sinal que dispara com qualquer um dos dois (o `AbortSignal.any` nem sempre existe no servidor da Vercel). */
function qualquerUm(a: AbortSignal | undefined, b: AbortSignal): AbortSignal {
    if (!a) return b;
    const juntos = new AbortController();
    const parar = () => juntos.abort();
    if (a.aborted || b.aborted) parar();
    a.addEventListener("abort", parar, { once: true });
    b.addEventListener("abort", parar, { once: true });
    return juntos.signal;
}

/** Um relógio que dispara depois de `ms` (o `AbortSignal.timeout` também nem sempre existe), e o jeito de desligá-lo. */
function relogioDe(ms: number): { sinal: AbortSignal; desligar: () => void } {
    const c = new AbortController();
    const t = setTimeout(() => c.abort(), ms);
    return { sinal: c.signal, desligar: () => clearTimeout(t) };
}

interface Acesso {
    chave: string;
    modelos?: string[];
    sinal?: AbortSignal;
}

/** A mensagem para o primeiro modelo grátis que responder. Devolve o texto da resposta e o modelo que respondeu. */
export async function perguntarAoOpenRouter(
    sistema: string,
    texto: string,
    { chave, modelos = MODELOS_DA_DESCRICAO, sinal }: Acesso,
): Promise<{ texto: string; modelo: string }> {
    if (!chave) throw new Error("Falta a chave do OpenRouter.");
    const inicio = Date.now();
    const erros: string[] = [];
    // Duas voltas pela lista: o limite de uso dos grátis costuma passar em segundos.
    for (let volta = 0; volta < 2; volta++) {
        if (volta) await new Promise((r) => setTimeout(r, 3000));
        for (const model of modelos) {
            if (sinal?.aborted) throw new Error("A página cancelou o pedido.");
            const resto = TEMPO_LIMITE_MS - 5000 - (Date.now() - inicio);
            if (resto < 10_000) break;
            const relogio = relogioDe(Math.min(TEMPO_POR_MODELO_MS, resto));
            try {
                const res = await fetch(URL_DO_OPENROUTER, {
                    method: "POST",
                    headers: { Authorization: `Bearer ${chave}`, "content-type": "application/json", "X-Title": "Ingresse - Criar evento" },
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
                    signal: qualquerUm(sinal, relogio.sinal),
                });
                const dados = (await res.json().catch(() => null)) as {
                    choices?: { message?: { content?: string } }[];
                    error?: { code?: number; message?: string };
                } | null;
                const resposta = dados?.choices?.[0]?.message?.content?.trim();
                if (res.ok && resposta) return { texto: resposta, modelo: model };
                erros.push(`${model}: ${dados?.error?.code ?? res.status} ${dados?.error?.message ?? "sem texto"}`);
            } catch (e) {
                if (sinal?.aborted) throw new Error("A página cancelou o pedido.");
                erros.push(`${model}: ${e instanceof Error ? e.message : String(e)}`);
            } finally {
                relogio.desligar();
            }
        }
    }
    throw new Error(`Nenhum modelo grátis respondeu (${erros.slice(-4).join("; ")}).`);
}

/** O rascunho da descrição pelos grátis: o mesmo prompt do Claude, sem o cartaz e sem as listas. */
export async function escreverDescricaoGratis(pedido: Omit<PedidoDaDescricao, "temCartaz">, acesso: Acesso) {
    const prompt = promptDaDescricao({
        campos: pedido.campos ?? {},
        temCartaz: false,
        marcacoes: pedido.marcacoes ?? [],
        categorias: pedido.categorias ?? [],
        modo: pedido.modo === "gerar" ? "gerar" : "aprimorar",
    });
    const { texto, modelo } = await perguntarAoOpenRouter("Siga à risca as instruções da mensagem.", prompt, acesso);
    const lido = lerRespostaDaDescricao(texto);
    if (!lido.html) throw new Error("O modelo não devolveu a descrição.");
    // Quem escreveu, para o console da página: no teste dá para saber se foi o principal ou a reserva.
    return { ...lido, modelo };
}
