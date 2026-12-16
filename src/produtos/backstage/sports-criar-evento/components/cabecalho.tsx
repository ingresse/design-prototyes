import { useEffect, type ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { ArrowLeft, CheckCircle, Copy06, HelpCircle, PlayCircle, RefreshCw01 } from "@untitledui/icons";
import { Dropdown } from "@/components/base/dropdown/dropdown";
import { Button } from "@/components/base/buttons/button";
import { FeaturedIcon } from "@/components/foundations/featured-icon/featured-icon";
import { TITULO_PAGINA } from "../../components/titulo-pagina";
import { ehPerfil, escolherPerfil } from "../data/perfil";
import { atualizarRascunho, useRascunho } from "../data/rascunho";
import { ehVariante, escolherVariante, type VarianteDeNomes } from "../data/vocabulario";

/* Cabeçalho das telas: ferramentas de protótipo (perfil e nomes dos níveis), título, salvamento automático e ajuda. v0.13: a Versão B saiu; a criação é o assistente. */

export const ROTAS = {
    eventos: "/backstage/sports",
    inicio: "/backstage/sports/criar-evento",
    a: "/backstage/sports/criar-evento/assistente",
};

/**
 * Itens de protótipo (não vão para produção): o perfil e os nomes dos níveis do catálogo,
 * para o teste de nomenclatura (SCE-80). Os nomes também vêm da URL (`?nomes=`) e ficam no navegador.
 */
export function FerramentasDoPrototipo() {
    const [params] = useSearchParams();
    const daUrl = params.get("nomes");
    // Ao abrir pela URL com ?nomes=, essa variante passa a valer (e fica salva no navegador).
    useEffect(() => {
        if (ehVariante(daUrl)) escolherVariante(daUrl);
    }, [daUrl]);
    const perfilDaUrl = params.get("perfil");
    // ?perfil= escolhe o perfil ao abrir (RN-09) e fica salvo no navegador.
    useEffect(() => {
        if (ehPerfil(perfilDaUrl)) escolherPerfil(perfilDaUrl);
    }, [perfilDaUrl]);
    // v0.85: ferramentas do protótipo fora da tela, para a experiência ficar igual à real. Continuam pela URL:
    // ?perfil=, ?nomes= e ?publicado=1 (simula evento publicado).
    const publicadoDaUrl = params.get("publicado");
    useEffect(() => {
        if (publicadoDaUrl != null) atualizarRascunho((x) => ({ ...x, simularPublicado: publicadoDaUrl === "1" }));
    }, [publicadoDaUrl]);
    return null;
}


/** Caminho com a variante de nomes na URL, para trocar de tela sem perder a escolha. */
export const comNomes = (caminho: string, variante: VarianteDeNomes) => `${caminho}${caminho.includes("?") ? "&" : "?"}nomes=${variante}`;

/** "Salvo automaticamente às HH:MM" (SCE-04). */
export function IndicadorDeSalvamento() {
    const { rascunho, salvando } = useRascunho();
    return (
        <div className="flex flex-col gap-0.5 text-sm md:items-end md:text-right" aria-live="polite">
            <span className="inline-flex items-center gap-1.5 text-secondary">
                {salvando ? (
                    <>
                        <RefreshCw01 className="size-4 animate-spin text-fg-quaternary motion-reduce:animate-none" aria-hidden="true" />
                        Salvando…
                    </>
                ) : rascunho.salvoEm ? (
                    <>
                        <CheckCircle className="size-4 text-fg-success-primary" aria-hidden="true" />
                        Salvo às {rascunho.salvoEm}
                    </>
                ) : null}
            </span>
        </div>
    );
}

export function CabecalhoDaPagina({
    titulo,
    subtitulo,
    comSalvamento = true,
    onReverTour,
    children,
}: {
    onReverTour?: () => void;
    titulo: string;
    subtitulo?: string;
    comSalvamento?: boolean;
    children?: ReactNode;
}) {
    const navigate = useNavigate();
    return (
        <header className="flex flex-col gap-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                {/* Sem confirmação ao sair: o rascunho já está salvo. */}
                <Button color="tertiary" size="md" iconLeading={ArrowLeft} className="-ml-3" onClick={() => navigate(ROTAS.eventos)}>
                    Seus eventos
                </Button>
                <FerramentasDoPrototipo />
            </div>
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                <div className="flex min-w-0 flex-col gap-1">
                    <h1 className={TITULO_PAGINA}>{titulo}</h1>
                    {subtitulo && <p className="max-w-[60ch] text-md text-tertiary">{subtitulo}</p>}
                </div>
                <div className="flex flex-col gap-2 md:items-end">
                    {comSalvamento && <IndicadorDeSalvamento />}
                    {onReverTour && (
                        // Ajuda: reabre o tour (RN-11).
                        <Dropdown.Root>
                            <Button color="link-gray" size="sm" iconLeading={HelpCircle}>
                                Ajuda
                            </Button>
                            <Dropdown.Popover className="w-48" placement="bottom end">
                                <Dropdown.Menu aria-label="Ajuda" onAction={() => onReverTour()}>
                                    <Dropdown.Item id="tour" icon={PlayCircle} label="Rever tour" />
                                </Dropdown.Menu>
                            </Dropdown.Popover>
                        </Dropdown.Root>
                    )}
                </div>
            </div>
            {children}
        </header>
    );
}

/** Aviso da cópia: de onde veio e o que revisar (RN-07). Composto com FeaturedIcon e tokens do DS. */
export function AvisoDeCopia() {
    const { rascunho } = useRascunho();
    if (rascunho.origem !== "copia" || !rascunho.copiadoDe) return null;
    // v0.85: só a origem e o que não vem. Lotes a revisar têm aviso na etapa; datas, o "Insira a data" no campo.
    return (
        <div className="flex items-start gap-3 rounded-xl bg-primary p-4 ring-1 ring-secondary ring-inset" role="note">
            <FeaturedIcon icon={Copy06} color="brand" theme="modern" size="md" />
            <div className="flex min-w-0 flex-col gap-0.5">
                <p className="text-sm font-semibold text-primary">Copiado de {rascunho.copiadoDe}</p>
                <p className="max-w-[65ch] text-sm text-tertiary">
                    Inscritos, cupons e datas de venda não vêm na cópia.
                </p>
            </div>
        </div>
    );
}
