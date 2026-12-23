import { useEffect, useState } from "react";
import { atualizarEvento } from "./acoes";
import type { ArquivoDeMaterial, Evento, MaterialDeDivulgacao } from "./modelo";

/* ------------------------------------------------------------------ */
/*  Materiais de divulgação da produtora para a rede (MAT-01 a MAT-12).*/
/*  A lista fica no evento; o conteúdo dos arquivos, no IndexedDB, para*/
/*  a arte chegar ao vendedor sem ser alterada.                        */
/* ------------------------------------------------------------------ */

export type SituacaoDoMaterial = "agendado" | "vigente" | "substituido";

export const situacaoDoMaterial = (m: MaterialDeDivulgacao, agora = Date.now()): SituacaoDoMaterial =>
    m.substituidoEm ? "substituido" : new Date(m.liberarEm).getTime() > agora ? "agendado" : "vigente";

export const paraOGrupo = (m: MaterialDeDivulgacao, grupoId: string) => !m.grupos || m.grupos.includes(grupoId);

/** O que um grupo pode ver: o que já foi liberado para ele. Agendado não aparece. */
export const materiaisDoGrupo = (materiais: MaterialDeDivulgacao[], grupoId: string) =>
    materiais.filter((m) => paraOGrupo(m, grupoId) && situacaoDoMaterial(m) !== "agendado").sort((a, b) => b.liberarEm.localeCompare(a.liberarEm));

export const materiaisDoEvento = (ev: Evento | undefined): MaterialDeDivulgacao[] =>
    ev ? (ev.materiais ?? (ev.equipe?.grupos.some((g) => g.comissarioId) ? materiaisDeExemplo(ev) : [])) : [];

export const salvarMateriais = (eventoId: string, materiais: MaterialDeDivulgacao[]) => atualizarEvento(eventoId, { materiais });

/* ---------------- arquivos ---------------- */

export const TAMANHO_MAXIMO = 50 * 1024 * 1024;

/** O que impede o envio do arquivo, ou `null`. */
export const problemaDoArquivo = (f: File) =>
    !/^(image|video)\//.test(f.type) ? "Envie uma imagem ou um vídeo." : f.size > TAMANHO_MAXIMO ? "O arquivo passa de 50 MB. Envie uma versão menor." : null;

const abrirBanco = () =>
    new Promise<IDBDatabase>((ok, erro) => {
        const pedido = indexedDB.open("plataforma-materiais", 1);
        pedido.onupgradeneeded = () => pedido.result.createObjectStore("arquivos");
        pedido.onsuccess = () => ok(pedido.result);
        pedido.onerror = () => erro(pedido.error);
    });

export async function guardarArquivo(f: File): Promise<ArquivoDeMaterial> {
    const id = `arq_${crypto.randomUUID()}`;
    const banco = await abrirBanco();
    await new Promise<void>((ok, erro) => {
        const t = banco.transaction("arquivos", "readwrite");
        t.objectStore("arquivos").put(f, id);
        t.oncomplete = () => ok();
        t.onerror = () => erro(t.error);
        t.onabort = () => erro(t.error);
    });
    return { id, nome: f.name, tipo: f.type, tamanho: f.size };
}

async function lerArquivo(id: string) {
    const banco = await abrirBanco();
    return new Promise<Blob | undefined>((ok, erro) => {
        const pedido = banco.transaction("arquivos").objectStore("arquivos").get(id);
        pedido.onsuccess = () => ok(pedido.result as Blob | undefined);
        pedido.onerror = () => erro(pedido.error);
    });
}

export const blobDoArquivo = async (a: ArquivoDeMaterial) => (a.url ? (await fetch(a.url)).blob() : lerArquivo(a.id));

/** Endereço para mostrar o arquivo. `undefined`: carregando; `null`: não está neste navegador. */
export function useArquivo(a: ArquivoDeMaterial | undefined) {
    const [url, setUrl] = useState<string | null | undefined>(a?.url);
    useEffect(() => {
        if (!a || a.url) return setUrl(a?.url ?? null);
        let criado: string | undefined;
        let vivo = true;
        setUrl(undefined);
        lerArquivo(a.id)
            .then((blob) => {
                if (!vivo) return;
                criado = blob && URL.createObjectURL(blob);
                setUrl(criado ?? null);
            })
            .catch(() => vivo && setUrl(null));
        return () => {
            vivo = false;
            if (criado) URL.revokeObjectURL(criado);
        };
    }, [a?.id, a?.url]);
    return url;
}

/* ---------------- exemplos ---------------- */

const arte = (id: string, altura: number, fundo: string, titulo: string, apoio: string): ArquivoDeMaterial => {
    const limpo = (t: string) => t.replace(/&/g, "e").replace(/[<>]/g, "");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="${altura}" viewBox="0 0 1080 ${altura}"><rect width="1080" height="${altura}" fill="${fundo}"/><g fill="#fff" font-family="Elza, Arial, sans-serif" text-anchor="middle"><text x="540" y="${altura / 2 - 40}" font-size="92" font-weight="700">${limpo(titulo)}</text><text x="540" y="${altura / 2 + 60}" font-size="44">${limpo(apoio)}</text><text x="540" y="${altura - 80}" font-size="30" opacity=".7">Arte de exemplo</text></g></svg>`;
    const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    return { id, nome: `${id}.svg`, tipo: "image/svg+xml", tamanho: svg.length, url };
};

const DIA = 86_400_000;
const emDias = (n: number) => new Date(Date.now() + n * DIA).toISOString();

function materiaisDeExemplo(ev: Evento): MaterialDeDivulgacao[] {
    const par = (chave: string, fundo: string, titulo: string, apoio: string) => ({
        story: arte(`${ev.id}-${chave}-story`, 1920, fundo, titulo, apoio),
        feed: arte(`${ev.id}-${chave}-feed`, 1080, fundo, titulo, apoio),
    });
    const curto = ev.nome.split(":")[0].split(" ").slice(0, 2).join(" ");
    return [
        {
            id: `mat-${ev.id}-portoes`,
            comunicado: true,
            titulo: "Portões abrem mais cedo",
            texto: "Os portões passam a abrir uma hora antes. Se alguém que comprou com você perguntar, já pode avisar.",
            orientacao: "",
            grupos: null,
            liberarEm: emDias(-0.2),
            criadoEm: emDias(-0.2),
        },
        {
            id: `mat-${ev.id}-virada`,
            titulo: "Virada de lote",
            texto: `O primeiro lote de ${ev.nome} está acabando. Garanta o seu antes de virar.`,
            orientacao: "Poste no story até a virada. Marque o perfil do evento. Não poste em grupo de menores de idade.",
            ...par("virada", "#b42318", curto, "Último dia do 1º lote"),
            grupos: null,
            liberarEm: emDias(-1),
            criadoEm: emDias(-2),
        },
        {
            id: `mat-${ev.id}-lineup`,
            titulo: "Line-up anterior",
            texto: `Saiu o line-up de ${ev.nome}.`,
            orientacao: "A atração mudou: não poste mais esta arte.",
            ...par("lineup", "#475467", curto, "Line-up"),
            grupos: null,
            liberarEm: emDias(-12),
            substituidoEm: emDias(-3),
            criadoEm: emDias(-12),
        },
        {
            id: `mat-${ev.id}-semana`,
            titulo: "Semana do evento",
            texto: `É esta semana: ${ev.nome}.`,
            orientacao: "Use a sua própria foto junto. A programação está na arte.",
            ...par("semana", "#175cd3", curto, "É esta semana"),
            grupos: null,
            liberarEm: emDias(3),
            criadoEm: emDias(-1),
        },
    ];
}
