#!/usr/bin/env node
/**
 * Copia o banco dos protótipos do Upstash Redis para o Supabase. Roda uma vez, na troca.
 * Pode rodar de novo sem duplicar nada.
 *
 * O Supabase já está em uso quando a cópia roda, então ela não atropela o que mudou lá:
 *   - Documento da plataforma que só existe no Upstash entra.
 *   - Documento que existe nos dois: vence o mais novo pelo campo `atualizadoEm` do próprio documento.
 *     Sem esse campo, o do Upstash vence só se o do Supabase nunca foi editado depois de gravado.
 *     A versão que vence ganha as chaves que só a outra tem (ex.: um campo que a seed nova acrescentou).
 *   - Comentários, respostas, links, testes, sessões e respostas do checkout: entram só os que
 *     ainda não existem no Supabase.
 *   - A versão da seed (plataforma_meta) não é copiada se o Supabase já tiver uma.
 *
 * Precisa destas variáveis (por exemplo num .env que não vai para o git):
 *   UPSTASH_REDIS_REST_URL e UPSTASH_REDIS_REST_TOKEN   (ou KV_REST_API_URL e KV_REST_API_TOKEN)
 *   SUPABASE_URL e SUPABASE_SECRET_KEY                   (ou SUPABASE_SERVICE_ROLE_KEY)
 *
 * Uso:
 *   node --env-file=<arquivo> scripts/migrar-upstash-para-supabase.mjs --seco              só conta o que faria
 *   node --env-file=<arquivo> scripts/migrar-upstash-para-supabase.mjs --backup <arquivo>  guarda o Upstash bruto em JSON e copia
 *
 * As tabelas vêm de supabase/migrations/.
 */

import { writeFileSync } from "node:fs";

const SECO = process.argv.includes("--seco");
const iBackup = process.argv.indexOf("--backup");
const BACKUP = iBackup > 0 ? process.argv[iBackup + 1] : null;

const REDIS_URL = (process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL ?? "").replace(/\/$/, "");
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
const SUPA_URL = (process.env.SUPABASE_URL ?? "").replace(/\/$/, "");
const SUPA_CHAVE = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!REDIS_URL || !REDIS_TOKEN) sair("Faltam UPSTASH_REDIS_REST_URL e UPSTASH_REDIS_REST_TOKEN.");
if (!SUPA_URL || !SUPA_CHAVE) sair("Faltam SUPABASE_URL e SUPABASE_SECRET_KEY.");
if (iBackup > 0 && !BACKUP) sair("--backup precisa do caminho do arquivo.");

const NS = "design-prototyes";
const COLECOES = ["eventos", "pedidos", "ingressos", "usuarios", "historico", "organizacoes", "criacoes", "categorias"];
const TABELAS = ["plataforma_documentos", "plataforma_meta", "comentarios", "comentario_respostas", "links_curtos", "usabilidade_testes", "usabilidade_sessoes", "checkout_feedback_respostas"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LOTE = 500;
const LOTE_REDIS = 100;

function sair(mensagem) {
    console.error(mensagem);
    process.exit(1);
}

/* ---------------- Upstash: comandos em lote (/pipeline) ---------------- */

async function pipeline(comandos) {
    const res = await fetch(`${REDIS_URL}/pipeline`, {
        method: "POST",
        headers: { authorization: `Bearer ${REDIS_TOKEN}`, "content-type": "application/json" },
        body: JSON.stringify(comandos),
    });
    const corpo = await res.json();
    if (!res.ok || !Array.isArray(corpo)) throw new Error(`Upstash: ${corpo?.error ?? res.status}`);
    return corpo.map((r, i) => {
        if (r.error) throw new Error(`Upstash ${comandos[i][0]} ${comandos[i][1]}: ${r.error}`);
        return r.result;
    });
}

async function todasAsChaves() {
    const chaves = [];
    let cursor = "0";
    do {
        const [[proximo, lote]] = await pipeline([["SCAN", cursor, "MATCH", `${NS}:*`, "COUNT", "1000"]]);
        chaves.push(...lote);
        cursor = String(proximo);
    } while (cursor !== "0");
    return [...new Set(chaves)].sort();
}

const LEITURA = {
    string: (k) => ["GET", k],
    hash: (k) => ["HGETALL", k],
    set: (k) => ["SMEMBERS", k],
    list: (k) => ["LRANGE", k, "0", "-1"],
    zset: (k) => ["ZRANGE", k, "0", "-1", "WITHSCORES"],
};

/** Lê cada chave como ela está no Redis: { tipo, valor bruto }. É o que vai para o backup. */
async function lerTudo(chaves) {
    const bruto = {};
    for (let i = 0; i < chaves.length; i += LOTE_REDIS) {
        const lote = chaves.slice(i, i + LOTE_REDIS);
        const tipos = await pipeline(lote.map((k) => ["TYPE", k]));
        const legiveis = lote.filter((_, j) => LEITURA[tipos[j]]);
        const valores = await pipeline(legiveis.map((k) => LEITURA[tipos[lote.indexOf(k)]](k)));
        legiveis.forEach((k, j) => (bruto[k] = { tipo: tipos[lote.indexOf(k)], valor: valores[j] }));
        lote.filter((k) => !bruto[k]).forEach((k) => (bruto[k] = { tipo: tipos[lote.indexOf(k)], valor: null }));
    }
    return bruto;
}

/** O SDK grava objeto como JSON e texto como texto: tenta ler JSON e, se não for, fica o texto. */
function valor(texto) {
    if (typeof texto !== "string") return texto;
    try {
        return JSON.parse(texto);
    } catch {
        return texto;
    }
}

/** HGETALL vem como [campo, valor, campo, valor, ...]. */
const pares = (plano) => Array.from({ length: (plano?.length ?? 0) / 2 }, (_, i) => [plano[2 * i], plano[2 * i + 1]]);

/* ---------------- Supabase: API REST ---------------- */

const cabecalhos = () => ({ apikey: SUPA_CHAVE, ...(SUPA_CHAVE.startsWith("eyJ") ? { authorization: `Bearer ${SUPA_CHAVE}` } : {}) });

async function supaGet(caminho) {
    const todas = [];
    for (let inicio = 0; ; inicio += 1000) {
        const res = await fetch(`${SUPA_URL}/rest/v1/${caminho}&limit=1000&offset=${inicio}`, { headers: cabecalhos() });
        if (!res.ok) throw new Error(`Supabase GET ${caminho}: ${res.status} ${await res.text()}`);
        const pagina = await res.json();
        todas.push(...pagina);
        if (pagina.length < 1000) return todas;
    }
}

/** Grava em lotes. `resolucao`: "merge" substitui pela chave; "ignore" só insere o que não existe. Devolve quantas linhas mudaram. */
async function gravar(tabela, linhas, resolucao, colunaDeRetorno) {
    if (SECO || linhas.length === 0) return 0;
    let mudaram = 0;
    for (let i = 0; i < linhas.length; i += LOTE) {
        const res = await fetch(`${SUPA_URL}/rest/v1/${tabela}?select=${colunaDeRetorno}`, {
            method: "POST",
            headers: { ...cabecalhos(), "content-type": "application/json", prefer: `resolution=${resolucao}-duplicates,return=representation` },
            body: JSON.stringify(linhas.slice(i, i + LOTE)),
        });
        if (!res.ok) throw new Error(`Supabase ${tabela}: ${res.status} ${await res.text()}`);
        mudaram += (await res.json()).length;
    }
    return mudaram;
}

async function conferirSupabase() {
    for (const tabela of TABELAS) {
        const res = await fetch(`${SUPA_URL}/rest/v1/${tabela}?select=*&limit=0`, { headers: cabecalhos() });
        if (!res.ok) sair(`Supabase: a tabela ${tabela} não respondeu (${res.status} ${await res.text()}). Aplique supabase/migrations/ e confira a chave.`);
    }
    console.log("Supabase: as 8 tabelas respondem.");
}

/* ---------------- leitura ---------------- */

await conferirSupabase();
const chaves = await todasAsChaves();
console.log(`Upstash: ${chaves.length} chaves em ${NS}:*`);
const bruto = await lerTudo(chaves);

if (BACKUP) {
    writeFileSync(BACKUP, JSON.stringify({ lidoEm: new Date().toISOString(), origem: REDIS_URL, chaves: bruto }, null, 1));
    console.log(`Backup bruto do Upstash em ${BACKUP}`);
}

/* ---------------- conversão ---------------- */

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

/** Sessão do índice novo vence a do array legado (mesma regra da API antiga). */
function guardarSessao(sessao, origem) {
    if (!sessao || typeof sessao.id !== "string" || typeof sessao.testeId !== "string") {
        avisos.push(`sessão sem id ou testeId (${origem})`);
        return;
    }
    const chave = `${sessao.testeId}:${sessao.id}`;
    if (origem === "legado" && sessoes.has(chave)) return;
    sessoes.set(chave, { teste_id: sessao.testeId, id: sessao.id, sessao, criado_em: quandoFoi(sessao, new Date().toISOString()) });
}

// "sessao:" vem antes de "sessoes:" na ordem alfabética: as sessões novas são lidas antes das legadas.
for (const chave of chaves) {
    const resto = chave.slice(NS.length + 1);
    const { valor: v } = bruto[chave];

    if (resto === "db:v1:meta") {
        meta = valor(v);
    } else if (resto.startsWith("db:v1:")) {
        const colecao = resto.slice("db:v1:".length);
        if (!COLECOES.includes(colecao)) {
            ignoradas.push(chave);
            continue;
        }
        for (const [campo, texto] of pares(v)) {
            const doc = valor(texto);
            if (!doc || doc.id !== campo) avisos.push(`${colecao}/${campo}: documento sem o mesmo id`);
            else if (JSON.stringify(doc).length > 200_000) avisos.push(`${colecao}/${campo}: documento acima de 200 KB`);
            else documentos.set(`${colecao}:${doc.id}`, { colecao, id: doc.id, doc });
        }
    } else if (resto === "comments:v1") {
        for (const c of valor(v) ?? []) {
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
        if (/^[0-9a-f]{12}$/.test(id) && typeof v === "string") links.push({ id, dados: v });
        else avisos.push(`link fora do padrão: ${id}`);
    } else if (resto === "usability:testes:v1") {
        // A ordem do array vira a ordem de criação, antes de qualquer teste criado no Supabase.
        const base = Date.parse("2026-01-01T00:00:00Z");
        (valor(v) ?? []).forEach((teste, i) => {
            if (typeof teste?.id !== "string") return avisos.push("teste sem id");
            testes.push({ id: teste.id, teste, criado_em: new Date(base + i * 1000).toISOString() });
        });
    } else if (resto.startsWith("usability:sessao:v1:")) {
        guardarSessao(valor(v), "nova");
    } else if (resto.startsWith("usability:sessoes:v1:")) {
        for (const s of valor(v) ?? []) guardarSessao(s, "legado");
    } else if (resto.startsWith("checkout-feedback:v1:resposta:")) {
        const resposta = valor(v);
        if (typeof resposta?.id !== "string") avisos.push(`resposta do checkout sem id: ${chave}`);
        else feedback.push({ id: resposta.id, resposta, criado_em: quandoFoi(resposta, new Date().toISOString()) });
    } else if (resto.startsWith("usability:sessao-ids:v1:") || resto === "checkout-feedback:v1:ids") {
        // Índices do Redis: no Supabase a própria tabela é o índice.
    } else {
        ignoradas.push(chave);
    }
}

/* ---------------- plataforma: quem vence quando o documento está nos dois ---------------- */

const ehObjeto = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const ordenado = (v) => (Array.isArray(v) ? v.map(ordenado) : ehObjeto(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, ordenado(v[k])])) : v);
const iguais = (a, b) => JSON.stringify(ordenado(a)) === JSON.stringify(ordenado(b));
/**
 * A versão que vence fica com os valores dela e ganha as chaves que só a outra tem (em objetos,
 * não em listas). Assim uma edição antiga do Upstash não perde um campo que a seed nova acrescentou
 * (ex.: idadeMinima, vitrine.tags), e a versão nova da seed não perde um dado que só o Upstash tinha.
 */
const completar = (vence, outra) =>
    ehObjeto(vence) && ehObjeto(outra)
        ? Object.fromEntries([...Object.entries(outra).filter(([k]) => !(k in vence)), ...Object.entries(vence).map(([k, v]) => [k, completar(v, outra[k])])])
        : vence;

const existentes = new Map(
    (await supaGet("plataforma_documentos?select=colecao,id,doc,criado_em,atualizado_em&order=colecao,id")).map((l) => [`${l.colecao}:${l.id}`, l]),
);
const plataforma = { novos: [], upstashVence: [], supabaseVenceECompleta: [], semMudanca: 0 };
for (const [chave, linha] of documentos) {
    const atual = existentes.get(chave);
    if (!atual) {
        plataforma.novos.push(linha);
        continue;
    }
    if (iguais(linha.doc, atual.doc)) {
        plataforma.semMudanca++;
        continue;
    }
    const doUpstash = Date.parse(linha.doc.atualizadoEm ?? "");
    const doSupabase = Date.parse(atual.doc.atualizadoEm ?? "");
    const upstashVence =
        !Number.isNaN(doUpstash) && !Number.isNaN(doSupabase)
            ? doUpstash > doSupabase
            : Date.parse(atual.atualizado_em) === Date.parse(atual.criado_em); // sem data: só se nunca foi editado no Supabase
    const doc = upstashVence ? completar(linha.doc, atual.doc) : completar(atual.doc, linha.doc);
    if (iguais(doc, atual.doc)) plataforma.semMudanca++;
    else (upstashVence ? plataforma.upstashVence : plataforma.supabaseVenceECompleta).push({ ...linha, doc });
}
const metaExistente = (await supaGet("plataforma_meta?select=versao&unica=eq.true"))[0] ?? null;

/* ---------------- resumo e gravação ---------------- */

const linhasSessoes = [...sessoes.values()];
console.table({
    "plataforma: só no Upstash (entram)": plataforma.novos.length,
    "plataforma: Upstash mais novo (entra, completado)": plataforma.upstashVence.length,
    "plataforma: Supabase fica, completado com o Upstash": plataforma.supabaseVenceECompleta.length,
    "plataforma: sem mudança": plataforma.semMudanca,
    "plataforma_meta": meta ? (metaExistente ? `fica a do Supabase (${metaExistente.versao})` : `copia ${meta.versao}`) : "sem meta",
    comentarios: comentarios.length,
    comentario_respostas: respostas.length,
    links_curtos: links.length,
    usabilidade_testes: testes.length,
    usabilidade_sessoes: linhasSessoes.length,
    checkout_feedback_respostas: feedback.length,
});
const porColecao = {};
for (const l of documentos.values()) porColecao[l.colecao] = (porColecao[l.colecao] ?? 0) + 1;
console.log("Documentos da plataforma no Upstash por coleção:", porColecao);
if (ignoradas.length) console.log(`Chaves sem destino (só no backup):\n  ${ignoradas.join("\n  ")}`);
if (avisos.length) console.log(`Avisos (${avisos.length}):\n  ${avisos.slice(0, 30).join("\n  ")}${avisos.length > 30 ? "\n  ..." : ""}`);

if (SECO) {
    console.log("Modo --seco: nada foi gravado no Supabase.");
    process.exit(0);
}

const gravados = {
    "plataforma: novos": await gravar("plataforma_documentos", plataforma.novos, "ignore", "id"),
    "plataforma: atualizados": await gravar("plataforma_documentos", [...plataforma.upstashVence, ...plataforma.supabaseVenceECompleta], "merge", "id"),
    plataforma_meta: meta?.versao && !metaExistente ? await gravar("plataforma_meta", [{ unica: true, versao: meta.versao, em: meta.em ?? new Date().toISOString() }], "ignore", "versao") : 0,
    comentarios: await gravar("comentarios", comentarios, "ignore", "id"),
    comentario_respostas: await gravar("comentario_respostas", respostas, "ignore", "id"),
    links_curtos: await gravar("links_curtos", links, "ignore", "id"),
    usabilidade_testes: await gravar("usabilidade_testes", testes, "ignore", "id"),
    usabilidade_sessoes: await gravar("usabilidade_sessoes", linhasSessoes, "ignore", "id"),
    checkout_feedback_respostas: await gravar("checkout_feedback_respostas", feedback, "ignore", "id"),
};
console.log("Gravado no Supabase:");
console.table(gravados);
