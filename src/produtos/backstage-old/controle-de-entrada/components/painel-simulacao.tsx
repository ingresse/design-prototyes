import { useEffect, useState, type ReactNode } from "react";
import { XClose } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { Toggle } from "@/components/base/toggle/toggle";

export interface Simulacao {
    falharCarregamento: boolean;
    falharValidacao: boolean;
    falharDesfazer: boolean;
    /** Exploração do desenho da linha: colunas (status + Desfazer) ou validado que vira Desfazer no hover. */
    desenho: "colunas" | "hover";
}

interface Props {
    simulacao: Simulacao;
    onChange: (s: Simulacao) => void;
    onValidarPeloApp: () => void;
    onDesfazerPeloApp: () => void;
    onRecarregar: () => void;
    /** V2: rótulos próprios ("Falhar a busca", "Refazer a busca") e atalhos de busca no topo. */
    rotuloFalharCarregar?: string;
    rotuloRecarregar?: string;
    extra?: ReactNode;
}

/**
 * Controles da demonstração. Ficam fora do fluxo da operação: o painel aparece e some com
 * Shift+D (fora de campos de texto), como o seletor de layout do Backstage (Shift+L).
 */
export function PainelSimulacao({ simulacao, onChange, onValidarPeloApp, onDesfazerPeloApp, onRecarregar, rotuloFalharCarregar = "Falhar ao carregar a lista", rotuloRecarregar = "Recarregar a lista", extra }: Props) {
    const [aberto, setAberto] = useState(false);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const alvo = e.target as HTMLElement | null;
            if (alvo?.closest("input, textarea, select, [contenteditable='true']")) return;
            if (e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === "d") setAberto((v) => !v);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, []);

    if (!aberto) return null;

    const set = (k: Exclude<keyof Simulacao, "desenho">) => (v: boolean) => onChange({ ...simulacao, [k]: v });

    return (
        <aside
            aria-label="Simulação da demonstração"
            className="fixed bottom-6 left-6 z-50 flex max-h-[calc(100vh-3rem)] w-80 flex-col gap-4 overflow-y-auto rounded-xl bg-primary_alt p-4 shadow-xl ring-1 ring-border-secondary_alt"
        >
            <div className="flex items-start justify-between gap-2">
                <div className="flex flex-col">
                    <span className="text-sm font-semibold text-primary">Simulação</span>
                    <span className="text-xs text-tertiary">Só para a demonstração. Shift+D esconde.</span>
                </div>
                <button
                    type="button"
                    aria-label="Fechar simulação"
                    onClick={() => setAberto(false)}
                    className="rounded-md p-1 text-fg-quaternary hover:bg-primary_hover"
                >
                    <XClose className="size-4" />
                </button>
            </div>

            {extra}

            <div className="flex flex-col gap-2">
                <span className="text-xs font-medium text-tertiary">Desenho da linha</span>
                <div className="grid grid-cols-2 gap-2">
                    <Button size="sm" color={simulacao.desenho === "hover" ? "primary" : "secondary"} onClick={() => onChange({ ...simulacao, desenho: "hover" })}>
                        Validado vira Desfazer
                    </Button>
                    <Button size="sm" color={simulacao.desenho === "colunas" ? "primary" : "secondary"} onClick={() => onChange({ ...simulacao, desenho: "colunas" })}>
                        Duas colunas
                    </Button>
                </div>
            </div>

            <div className="flex flex-col gap-3">
                <Toggle size="sm" label={rotuloFalharCarregar} isSelected={simulacao.falharCarregamento} onChange={set("falharCarregamento")} />
                <Toggle size="sm" label="Falhar ao validar" isSelected={simulacao.falharValidacao} onChange={set("falharValidacao")} />
                <Toggle size="sm" label="Falhar ao desfazer a validação" isSelected={simulacao.falharDesfazer} onChange={set("falharDesfazer")} />
            </div>

            <div className="flex flex-col gap-2 border-t border-secondary pt-4">
                <span className="text-xs font-medium text-tertiary">Mudança vinda do app de validação</span>
                <Button size="sm" color="secondary" onClick={onValidarPeloApp}>
                    Validar um ingresso pelo app
                </Button>
                <Button size="sm" color="secondary" onClick={onDesfazerPeloApp}>
                    Desfazer uma validação pelo app
                </Button>
            </div>

            <Button size="sm" color="tertiary" onClick={onRecarregar}>
                {rotuloRecarregar}
            </Button>
        </aside>
    );
}
