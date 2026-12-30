/* ------------------------------------------------------------------ */
/*  Rascunho da descrição escrito pelo Claude (EVT-194)                */
/*                                                                     */
/*  A página manda os campos preenchidos, o cartaz recortado e as      */
/*  listas de marcações e categorias; o prompt é montado na ponte      */
/*  local (ia-local/descricao-do-evento.ts). Só no `npm run dev`: na   */
/*  Vercel não há ponte, a resposta é `null` e vale o rascunho montado */
/*  na página (EVT-177). Erro e demora também dão `null`.              */
/*                                                                     */
/*  Na IA grátis (EVT-243, 28/12/2026), a ponte usa um modelo grátis   */
/*  do OpenRouter: o pedido vai sem o cartaz e sem as listas, e as     */
/*  categorias e as marcações saem do embedding na página.             */
/* ------------------------------------------------------------------ */

import { LE_IMAGENS } from "@/plataforma/categorias";

export type CamposDoRascunho = Record<string, string | number | string[] | undefined>;

export interface PedidoDoRascunho {
    campos: CamposDoRascunho;
    /** O banner recortado, em data URL. */
    cartaz?: string;
    /** As marcações que o evento pode ter: o modelo escolhe pelo nome, a página guarda o id. */
    marcacoes: { id: string; nome: string }[];
    /** Ids das categorias. */
    categorias: string[];
    /** "gerar" escreve do zero, com as perguntas frequentes (21/12/2026); "aprimorar" melhora o texto do produtor. */
    modo?: "gerar" | "aprimorar";
}

export interface RascunhoDoModelo {
    html: string;
    /** Ids das marcações escolhidas, só das que estavam na lista. */
    tags: string[];
    /** Até duas, a principal primeiro, só das que estavam na lista. */
    categorias: string[];
}

const comparavel = (t: string) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").trim().toLowerCase();

export async function pedirRascunhoAoModelo({ campos, cartaz, marcacoes, categorias, modo = "aprimorar" }: PedidoDoRascunho, sinal: AbortSignal): Promise<RascunhoDoModelo | null> {
    // No site também desde 29/12/2026 (pedido do Victor: "Fazer funcionar na Vercel"): lá responde a função
    // `api/ia-local.ts`, com a IA grátis. Sem resposta dela (sem a chave, ou num deploy antigo), vale o texto montado
    // na página, como antes. Era só no `npm run dev`:
    // if (!import.meta.env.DEV) return null;
    try {
        const res = await fetch("/api/ia-local", {
            method: "POST",
            headers: { "content-type": "application/json" },
            // Na IA grátis, sem o cartaz e sem as listas: o prompt só pede marcações e categorias quando recebe as listas.
            body: JSON.stringify(
                LE_IMAGENS
                    ? { tipo: "descricao", campos, cartaz, marcacoes: marcacoes.map((m) => m.nome), categorias, modo }
                    : { tipo: "descricao", campos, marcacoes: [], categorias: [], modo },
            ),
            signal: sinal,
        });
        if (!(res.headers.get("content-type") ?? "").includes("application/json")) return null;
        const r = (await res.json()) as { ok: boolean; html?: string; tags?: string[]; categories?: string[]; erro?: string; modelo?: string };
        if (r.modelo) console.info(`Descrição escrita por ${r.modelo}.`);
        if (!r.ok || !r.html?.trim()) {
            if (r.erro) console.warn(`Rascunho sem o modelo, vale o montado na página: ${r.erro}`);
            return null;
        }
        const porNome = new Map(marcacoes.map((m) => [comparavel(m.nome), m.id]));
        const tags = [...new Set((r.tags ?? []).map((n) => porNome.get(comparavel(n))).filter((id): id is string => !!id))];
        const escolhidas = [...new Set((r.categories ?? []).filter((id) => categorias.includes(id)))].slice(0, 2);
        return { html: r.html.trim(), tags, categorias: escolhidas };
    } catch {
        return null;
    }
}
