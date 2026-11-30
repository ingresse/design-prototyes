#!/usr/bin/env node
/**
 * Copia o banco dos protótipos do Upstash Redis para o Supabase. Roda uma vez, na troca.
 * Pode rodar de novo sem duplicar nada: cada linha é gravada pela chave (upsert).
 *
 * Precisa destas variáveis (por exemplo num .env que não vai para o git):
 *   UPSTASH_REDIS_REST_URL e UPSTASH_REDIS_REST_TOKEN   (ou KV_REST_API_URL e KV_REST_API_TOKEN)
 *   SUPABASE_URL e SUPABASE_SECRET_KEY                   (ou SUPABASE_SERVICE_ROLE_KEY)
 *
 * Uso:
 *   node --env-file=<arquivo> scripts/migrar-upstash-para-supabase.mjs --seco   só conta o que acharia
 *   node --env-file=<arquivo> scripts/migrar-upstash-para-supabase.mjs          copia
 *
 * As tabelas vêm de supabase/migrations/20261130120000_banco_dos_prototipos.sql.
 */

const SECO = process.argv.includes("--seco");

const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
const SUPA_URL = (process.env.SUPABASE_URL ?? "").replace(/\/$/, "");
const SUPA_CHAVE = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!REDIS_URL || !REDIS_TOKEN) sair("Faltam UPSTASH_REDIS_REST_URL e UPSTASH_REDIS_REST_TOKEN.");
if (!SECO && (!SUPA_URL || !SUPA_CHAVE)) sair("Faltam SUPABASE_URL e SUPABASE_SECRET_KEY.");

const NS = "design-prototyes";
const COLECOES = ["eventos", "pedidos", "ingressos", "usuarios", "historico", "organizacoes", "criacoes", "categorias"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LOTE = 500;

function sair(mensagem) {
    console.error(mensagem);
    process.exit(1);
}

/* ---------------- Upstash (API REST, comando como array JSON) ---------------- */

async function redis(...comando) {
    const res = await fetch(REDIS_URL, {
        method: "POST",
        headers: { authorization: `Bearer ${REDIS_TOKEN}`, "content-type": "application/json" },
        body: JSON.stringify(comando),
    });
    const corpo = await res.json();
    if (!res.ok || corpo.error) throw new Error(`Upstash ${comando[0]}: ${corpo.error ?? res.status}`);
    return corpo.result;
}

/** O SDK grava objeto como JSON e texto como texto: tenta ler JSON e, se não for, fica o texto. */
function valor(bruto) {
    if (typeof bruto !== "string") return bruto;
    try {
        return JSON.parse(bruto);
    } catch {
        return bruto;
    }
}

async function todasAsChaves() {
    const chaves = [];
    let cursor = "0";
    do {
        const [proximo, lote] = await redis("SCAN", cursor, "MATCH", `${NS}:*`, "COUNT", "1000");
        chaves.push(...lote);
        cursor = String(proximo);
    } while (cursor !== "0");
    return chaves.sort();
}

/* ---------------- Supabase (API REST, upsert em lotes) ---------------- */

async function gravar(tabela, linhas) {
    if (SECO || linhas.length === 0) return;
    for (let i = 0; i < linhas.length; i += LOTE) {
        const res = await fetch(`${SUPA_URL}/rest/v1/${tabela}`, {
            method: "POST",
            headers: {
                apikey: SUPA_CHAVE,
                ...(SUPA_CHAVE.startsWith("eyJ") ? { authorization: `Bearer ${SUPA_CHAVE}` } : {}),
                "content-type": "application/json",
                prefer: "resolution=merge-duplicates,return=minimal",
            },
            body: JSON.stringify(linhas.slice(i, i + LOTE)),
        });
        if (!res.ok) throw new Error(`Supabase ${tabela}: ${res.status} ${await res.text()}`);
    }
}

const TABELAS = ["plataforma_documentos", "plataforma_meta", "comentarios", "comentario_respostas", "links_curtos", "usabilidade_testes", "usabilidade_sessoes", "checkout_feedback_respostas"];

/** Antes de ler o Upstash: as tabelas da migration existem e a chave secreta passa. */
async function conferirSupabase() {
    for (const tabela of TABELAS) {
        const res = await fetch(`${SUPA_URL}/rest/v1/${tabela}?select=*&limit=0`, {
            headers: { apikey: SUPA_CHAVE, ...(SUPA_CHAVE.startsWith("eyJ") ? { authorization: `Bearer ${SUPA_CHAVE}` } : {}) },
        });
        if (!res.ok) sair(`Supabase: a tabela ${tabela} não respondeu (${res.status} ${await res.text()}). Aplique supabase/migrations/ e confira a chave.`);
    }
    console.log("Supabase: as 8 tabelas respondem.");
}

/* ---------------- leitura e conversão ---------------- */

if (SUPA_URL && SUPA_CHAVE) await conferirSupabase();
const chaves = await todasAsChaves();
console.log(`${chaves.length} chaves em ${NS}:*`);

const documentos = new Map(); // "colecao:id" → linha
let meta = null;
const comentarios = [];
const respostas = [];
const links = [];
const testes = [];
const sessoes = new Map(); // "testeId:id" → linha
const feedback = [];
const ignoradas = [];
const avisos = [];

const quandoFoi = (obj, reserva) => {
    for (const campo of ["criadoEm", "createdAt", "concluidaEm", "iniciadaEm", "data", "em"]) {
        const v = obj?.[campo];
        if (typeof v === "string" && !Number.isNaN(Date.parse(v))) return new Date(v).toISOString();
    }
    return reserva;
};

/** Sessão vinda do índice novo vence a do array legado (mesma regra da API antiga). */
function guardarSessao(sessao, origem) {
    if (!sessao || typeof sessao.id !== "string" || typeof sessao.testeId !== "string") {
        avisos.push(`sessão sem id ou testeId (${origem})`);
        return;
    }
    const chave = `${sessao.testeId}:${sessao.id}`;
    if (origem === "legado" && sessoes.has(chave)) return;
    sessoes.set(chave, { teste_id: sessao.testeId, id: sessao.id, sessao, criado_em: quandoFoi(sessao, new Date().toISOString()) });
}

for (const chave of chaves) {
    const resto = chave.slice(NS.length + 1);

    if (resto === "db:v1:meta") {
        meta = valor(await redis("GET", chave));
    } else if (resto.startsWith("db:v1:")) {
        const colecao = resto.slice("db:v1:".length);
        if (!COLECOES.includes(colecao)) {
            ignoradas.push(chave);
            continue;
        }
        const plano = await redis("HGETALL", chave); // [campo, valor, campo, valor, ...]
        for (let i = 0; i < plano.length; i += 2) {
            const doc = valor(plano[i + 1]);
            if (!doc || doc.id !== plano[i]) {
                avisos.push(`${colecao}/${plano[i]}: documento sem o mesmo id`);
                continue;
            }
            documentos.set(`${colecao}:${doc.id}`, { colecao, id: doc.id, doc });
        }
    } else if (resto === "comments:v1") {
        for (const c of valor(await redis("GET", chave)) ?? []) {
            if (!UUID.test(c.id)) {
                avisos.push(`comentário com id fora do padrão: ${c.id}`);
                continue;
            }
            comentarios.push({
                id: c.id,
                pathname: c.pathname ?? null,
                anchor_selector: c.anchorSelector ?? "body",
                offset_x: Number(c.offsetX) || 0,
                offset_y: Number(c.offsetY) || 0,
                texto: String(c.text ?? "").slice(0, 2000),
                autor: String(c.author ?? "").slice(0, 60) || "Anônimo",
                criado_em: c.createdAt ?? new Date().toISOString(),
            });
            for (const r of c.replies ?? []) {
                if (!UUID.test(r.id)) {
                    avisos.push(`resposta com id fora do padrão: ${r.id}`);
                    continue;
                }
                respostas.push({
                    id: r.id,
                    comentario_id: c.id,
                    texto: String(r.text ?? "").slice(0, 2000),
                    autor: String(r.author ?? "").slice(0, 60) || "Anônimo",
                    criado_em: r.createdAt ?? new Date().toISOString(),
                });
            }
        }
    } else if (resto.startsWith("mkt:link:v1:")) {
        const id = resto.slice("mkt:link:v1:".length);
        const dados = await redis("GET", chave);
        if (/^[0-9a-f]{12}$/.test(id) && typeof dados === "string") links.push({ id, dados });
        else avisos.push(`link fora do padrão: ${id}`);
    } else if (resto === "usability:testes:v1") {
        // A ordem do array vira a ordem de criação.
        const base = Date.now() - 1000 * 60 * 60 * 24 * 365;
        (valor(await redis("GET", chave)) ?? []).forEach((teste, i) => {
            if (typeof teste?.id !== "string") return avisos.push("teste sem id");
            testes.push({ id: teste.id, teste, criado_em: new Date(base + i * 1000).toISOString() });
        });
    } else if (resto.startsWith("usability:sessao:v1:")) {
        guardarSessao(valor(await redis("GET", chave)), "nova");
    } else if (resto.startsWith("usability:sessoes:v1:")) {
        // Lidas depois das novas: o laço segue a ordem alfabética, e "sessao:" vem antes de "sessoes:".
        for (const s of valor(await redis("GET", chave)) ?? []) guardarSessao(s, "legado");
    } else if (resto.startsWith("checkout-feedback:v1:resposta:")) {
        const resposta = valor(await redis("GET", chave));
        if (typeof resposta?.id !== "string") avisos.push(`resposta do checkout sem id: ${chave}`);
        else feedback.push({ id: resposta.id, resposta, criado_em: quandoFoi(resposta, new Date().toISOString()) });
    } else if (resto.startsWith("usability:sessao-ids:v1:") || resto === "checkout-feedback:v1:ids") {
        // Índices do Redis: no Supabase a própria tabela é o índice.
    } else {
        ignoradas.push(chave);
    }
}

/* ---------------- gravação ---------------- */

const resumo = {
    plataforma_documentos: documentos.size,
    plataforma_meta: meta ? 1 : 0,
    comentarios: comentarios.length,
    comentario_respostas: respostas.length,
    links_curtos: links.length,
    usabilidade_testes: testes.length,
    usabilidade_sessoes: sessoes.size,
    checkout_feedback_respostas: feedback.length,
};
console.table(resumo);
if (ignoradas.length) console.log(`Chaves sem destino (não copiadas):\n  ${ignoradas.join("\n  ")}`);
if (avisos.length) console.log(`Avisos:\n  ${avisos.join("\n  ")}`);

if (SECO) {
    console.log("Modo --seco: nada foi gravado.");
    process.exit(0);
}

await gravar("plataforma_documentos", [...documentos.values()]);
if (meta?.versao) await gravar("plataforma_meta", [{ unica: true, versao: meta.versao, em: meta.em ?? new Date().toISOString() }]);
await gravar("comentarios", comentarios);
await gravar("comentario_respostas", respostas);
await gravar("links_curtos", links);
await gravar("usabilidade_testes", testes);
await gravar("usabilidade_sessoes", [...sessoes.values()]);
await gravar("checkout_feedback_respostas", feedback);
console.log("Cópia concluída.");
