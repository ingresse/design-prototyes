import { ChevronUp, MarkerPin01 } from "@untitledui/icons";
import { cx } from "@/utils/cx";
import { tipoDeEvento } from "./tipo-de-evento";

/*
 * O resumo da abertura (EVT-213, pedido do Victor em 18/12/2026): rolando a tela, os campos da primeira parte
 * (nome, programa de membros, endereço e tipo de evento) encolhem numa faixa grudada no alto, já respondidos;
 * voltando ao topo, eles abrem de novo no lugar. A faixa não ocupa espaço no fluxo (mora dentro de um bloco de
 * altura zero): aparecer e sumir não pode empurrar a página enquanto a pessoa rola.
 */

interface ResumoDaAberturaProps {
    visivel: boolean;
    nome: string;
    tipo: string | null;
    local: string;
    programa: string;
    /** Largura da coluna do pôster (medida CSS), para a faixa parar antes dela e não cobrir a capa. */
    larguraDoPoster: string | null;
    onVoltar: () => void;
}

export function ResumoDaAbertura({ visivel, nome, tipo, local, programa, larguraDoPoster, onVoltar }: ResumoDaAberturaProps) {
    const escolhido = tipo ? tipoDeEvento(tipo) : undefined;
    const Icone = escolhido?.icone;
    return (
        <div className="pointer-events-none sticky top-[var(--bs-header-offset,0px)] z-30 -mb-8 h-0">
            <div
                className={cx(
                    "absolute inset-x-0 top-2 transition duration-200 ease-out motion-reduce:transition-none",
                    visivel ? "translate-y-0 scale-100 opacity-100" : "pointer-events-none -translate-y-3 scale-[0.98] opacity-0",
                )}
                // A faixa mede a coluna do formulário: a do pôster fica livre, e a capa não some atrás dela.
                style={larguraDoPoster ? { maxWidth: `calc(100% - (${larguraDoPoster}) - 2.25rem)` } : undefined}
            >
                <button
                    type="button"
                    onClick={onVoltar}
                    aria-label="Voltar para o começo do formulário"
                    className="flex w-full items-center gap-4 rounded-xl bg-primary/85 px-4 py-3 text-left shadow-xs outline-hidden ring-1 ring-secondary backdrop-blur-md transition duration-100 ease-linear hover:bg-primary focus-visible:ring-2 focus-visible:ring-brand"
                >
                    <span className="min-w-0 shrink truncate text-md font-semibold text-primary">{nome.trim() || "Evento sem nome"}</span>
                    {escolhido && Icone && (
                        <span className="flex shrink-0 items-center gap-1.5 text-sm text-tertiary">
                            <Icone className="size-4 text-fg-quaternary" aria-hidden="true" />
                            {escolhido.titulo}
                        </span>
                    )}
                    {local && (
                        <span className="hidden min-w-0 shrink items-center gap-1.5 truncate text-sm text-tertiary md:flex">
                            <MarkerPin01 className="size-4 shrink-0 text-fg-quaternary" aria-hidden="true" />
                            <span className="truncate">{local}</span>
                        </span>
                    )}
                    {programa && <span className="hidden shrink-0 truncate text-sm text-tertiary lg:block">{programa}</span>}
                    <ChevronUp className="ml-auto size-4 shrink-0 text-fg-quaternary" aria-hidden="true" />
                </button>
            </div>
        </div>
    );
}
