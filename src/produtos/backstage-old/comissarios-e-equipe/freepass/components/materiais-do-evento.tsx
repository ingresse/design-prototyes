import { useEffect, useMemo, useState } from "react";
import { Copy01, Download01, Share04 } from "@untitledui/icons";
import { toast } from "sonner";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { useBanco, useDoc, type ArquivoDeMaterial, type MaterialDeDivulgacao } from "@/plataforma";
import { blobDoArquivo, materiaisDoEvento, materiaisDoGrupo, situacaoDoMaterial } from "@/plataforma/materiais-de-divulgacao";
import { Peca } from "../../equipe-e-comissarios/components/peca";
import type { Participacao } from "../data/minhas-vendas";
import { USUARIO } from "../data/usuario";
import { dia, linkDeVenda } from "../utils/formato";

/* ------------------------------------------------------------------ */
/*  Materiais do evento para quem vende (MAT-10 a MAT-12): o que é     */
/*  novo, a peça para baixar ou compartilhar e o texto já com o link   */
/*  dele. Pensado para o celular.                                      */
/* ------------------------------------------------------------------ */

const CHAVE_VISTOS = `plataforma:materiais-vistos:v1:${USUARIO.email}`;
const lerVistos = (): string[] => {
    try {
        return JSON.parse(localStorage.getItem(CHAVE_VISTOS) ?? "[]");
    } catch {
        return [];
    }
};

const extensao = (a: ArquivoDeMaterial) => a.tipo.split("/")[1]?.replace("svg+xml", "svg").replace("quicktime", "mov") ?? "arquivo";
const slug = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

async function arquivoPara(m: MaterialDeDivulgacao, a: ArquivoDeMaterial, formato: string) {
    const blob = await blobDoArquivo(a);
    return blob && new File([blob], `${slug(m.titulo)}-${formato}.${extensao(a)}`, { type: a.tipo });
}

function baixar(f: File) {
    const url = URL.createObjectURL(f);
    const a = document.createElement("a");
    a.href = url;
    a.download = f.name;
    a.click();
    URL.revokeObjectURL(url);
}

const SEM_ARQUIVO = "O arquivo não está neste navegador. Peça à produtora para enviar de novo.";

/** Leva até a peça nesta página (do relatório de vendas, BAS-75). */
export function abrirPeca(id: string) {
    const el = document.getElementById(`peca-${id}`);
    el?.closest("details")?.setAttribute("open", "");
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
    el?.focus({ preventScroll: true });
}

export function MateriaisDoEvento({ p }: { p: Participacao }) {
    const { modo } = useBanco();
    const evento = useDoc("eventos", p.evento.id);
    const materiais = useMemo(() => materiaisDoGrupo(materiaisDoEvento(evento), p.grupo.id), [evento, p.grupo.id]);
    // "Novo" vale para a visita inteira: o que estava visto ao abrir a tela.
    const [vistos] = useState(lerVistos);
    const ids = materiais.map((m) => m.id).join("|");
    useEffect(() => {
        if (ids) localStorage.setItem(CHAVE_VISTOS, JSON.stringify([...new Set([...lerVistos(), ...ids.split("|")])]));
    }, [ids]);

    if (p.passou || p.pausado) return null;

    const comunicados = materiais.filter((m) => m.comunicado && situacaoDoMaterial(m) === "vigente");
    const vigentes = materiais.filter((m) => !m.comunicado && situacaoDoMaterial(m) === "vigente");
    const antigos = materiais.filter((m) => !m.comunicado && situacaoDoMaterial(m) === "substituido");
    const link = p.vinculo.canais.includes("online") ? linkDeVenda(p.evento.slug, p.codigo) : "";
    const textoCom = (m: MaterialDeDivulgacao) => [m.texto, link].filter(Boolean).join("\n\n");

    const copiar = (m: MaterialDeDivulgacao) => {
        navigator.clipboard?.writeText(textoCom(m)).then(
            () => toast.success(link ? "Texto copiado, com o seu link." : "Texto copiado."),
            () => toast.error("Não foi possível copiar. Selecione o texto e copie."),
        );
    };
    const baixarPeca = async (m: MaterialDeDivulgacao, a: ArquivoDeMaterial, formato: string) => {
        const f = await arquivoPara(m, a, formato).catch(() => undefined);
        if (f) baixar(f);
        else toast.error(SEM_ARQUIVO);
    };
    const compartilhar = async (m: MaterialDeDivulgacao) => {
        const [a, formato] = m.story ? [m.story, "story"] : [m.feed!, "feed"];
        const f = await arquivoPara(m, a, formato).catch(() => undefined);
        if (!f) return toast.error(SEM_ARQUIVO);
        const dados = { files: [f], text: textoCom(m) };
        if (navigator.canShare?.(dados)) {
            // Alguns aplicativos descartam o texto quando vai arquivo junto: o link fica copiado.
            void navigator.clipboard?.writeText(textoCom(m)).catch(() => {});
            await navigator.share(dados).catch(() => {});
        } else {
            baixar(f);
            copiar(m);
        }
    };

    return (
        <>
        {comunicados.length > 0 && (
            <section aria-label="Comunicados" className="flex flex-col gap-4 rounded-2xl bg-primary p-5 ring-1 ring-secondary md:p-6">
                <div className="flex flex-col gap-0.5">
                    <h2 className="text-lg font-semibold text-primary">Comunicados</h2>
                    <p className="text-sm text-tertiary">Recados de {p.organizacao} para quem vende.</p>
                </div>
                <ul className="flex flex-col divide-y divide-secondary">
                    {comunicados.map((m) => (
                        <li key={m.id} id={`peca-${m.id}`} tabIndex={-1} className="flex flex-col gap-1.5 py-4 first:pt-0 last:pb-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-md font-semibold text-primary">{m.titulo}</h3>
                                {!vistos.includes(m.id) && (
                                    <Badge size="sm" type="pill-color" color="brand">
                                        Novo
                                    </Badge>
                                )}
                                <span className="text-sm text-tertiary">{dia(m.liberarEm)}</span>
                            </div>
                            <p className="max-w-[65ch] text-sm break-words whitespace-pre-line text-secondary">{m.texto}</p>
                        </li>
                    ))}
                </ul>
            </section>
        )}
        <section aria-label="Materiais de divulgação" className="flex flex-col gap-4 rounded-2xl bg-primary p-5 ring-1 ring-secondary md:p-6">
            <div className="flex flex-col gap-0.5">
                <h2 className="text-lg font-semibold text-primary">Materiais de divulgação</h2>
                <p className="text-sm text-tertiary">Enviados por {p.organizacao}. {link ? "O texto já vai com o seu link." : "Use com os seus canais de venda."}</p>
            </div>

            {modo === "carregando" ? (
                <span role="status" aria-label="Carregando materiais" className="h-40 animate-pulse rounded-xl bg-secondary motion-reduce:animate-none" />
            ) : !vigentes.length ? (
                <p className="rounded-xl bg-secondary p-4 text-sm text-tertiary">Nenhum material por enquanto. Quando a produtora publicar, aparece aqui.</p>
            ) : (
                <ul className="flex flex-col divide-y divide-secondary">
                    {vigentes.map((m) => (
                        <li key={m.id} id={`peca-${m.id}`} tabIndex={-1} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-md font-semibold text-primary">{m.titulo}</h3>
                                {!vistos.includes(m.id) && (
                                    <Badge size="sm" type="pill-color" color="brand">
                                        Novo
                                    </Badge>
                                )}
                                <span className="text-sm text-tertiary">{dia(m.liberarEm)}</span>
                            </div>
                            <div className="flex gap-3">
                                {m.story && <Peca arquivo={m.story} rotulo={`${m.titulo}, story`} className="h-48 w-[108px] shrink-0" />}
                                {m.feed && <Peca arquivo={m.feed} rotulo={`${m.titulo}, feed`} className="size-48 min-w-0 shrink" />}
                            </div>
                            {m.orientacao && <p className="max-w-[65ch] text-sm text-secondary">{m.orientacao}</p>}
                            {textoCom(m) && <p className="max-w-[65ch] rounded-lg bg-secondary px-3 py-2.5 text-sm break-words whitespace-pre-line text-primary">{textoCom(m)}</p>}
                            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                                {(m.story || m.feed) && (
                                    <Button size="md" iconLeading={Share04} onClick={() => void compartilhar(m)}>
                                        Compartilhar
                                    </Button>
                                )}
                                {textoCom(m) && (
                                    <Button size="md" color="secondary" iconLeading={Copy01} onClick={() => copiar(m)}>
                                        {link ? "Copiar texto e link" : "Copiar texto"}
                                    </Button>
                                )}
                                {m.story && (
                                    <Button size="md" color="secondary" iconLeading={Download01} onClick={() => void baixarPeca(m, m.story!, "story")}>
                                        Baixar story
                                    </Button>
                                )}
                                {m.feed && (
                                    <Button size="md" color="secondary" iconLeading={Download01} onClick={() => void baixarPeca(m, m.feed!, "feed")}>
                                        Baixar feed
                                    </Button>
                                )}
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            {antigos.length > 0 && (
                <details className="rounded-xl bg-secondary p-4">
                    <summary className="cursor-pointer text-sm font-semibold text-secondary">Não poste mais ({antigos.length})</summary>
                    <ul className="mt-3 flex flex-col gap-2">
                        {antigos.map((m) => (
                            <li key={m.id} id={`peca-${m.id}`} tabIndex={-1} className="text-sm text-tertiary">
                                <span className="font-semibold text-secondary">{m.titulo}</span>, substituído em {dia(m.substituidoEm!)}. Se já postou, tire do ar.
                            </li>
                        ))}
                    </ul>
                </details>
            )}
        </section>
        </>
    );
}
