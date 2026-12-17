import type { ReactNode } from "react";
import { Button } from "@/components/base/buttons/button";
import { cx } from "@/utils/cx";

/*
 * Total e avançar, no desenho da barra de total do link de compra real: linhas de rótulo e valor,
 * "Total a pagar" separado por régua, a nota das taxas do meio de pagamento e o botão de largura
 * total. No desktop fica no pé do painel; no celular, fixa no rodapé.
 */

export interface LinhaDoTotal {
    rotulo: string;
    valor: string;
    destaque?: boolean;
}

interface BarraTotalProps {
    variante: "painel" | "rodape";
    /** O que falta ou o que já foi escolhido nesta etapa. */
    apoio?: ReactNode;
    linhas?: LinhaDoTotal[];
    /** Ausente enquanto o valor ainda não é conhecido (antes de escolher os ingressos). */
    total?: string;
    rotulo: string;
    ok: boolean;
    onAvancar: () => void;
}

export function BarraTotal({ variante, apoio, linhas = [], total, rotulo, ok, onAvancar }: BarraTotalProps) {
    return (
        <div
            className={cx(
                "flex flex-col gap-3 bg-primary px-4",
                variante === "rodape" ? "border-t border-secondary pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]" : "border-t border-secondary py-4 md:px-6",
            )}
        >
            {apoio && (
                <div className="text-sm text-tertiary" aria-live="polite">
                    {apoio}
                </div>
            )}
            {(linhas.length > 0 || total) && (
                <div className="flex flex-col gap-1">
                    {linhas.map((l) => (
                        <div key={l.rotulo} className="flex items-baseline justify-between gap-3 text-sm">
                            <span className="text-secondary">{l.rotulo}</span>
                            <span className={cx("shrink-0 tabular-nums", l.destaque ? "font-semibold text-success-primary" : "text-secondary")}>{l.valor}</span>
                        </div>
                    ))}
                    {total && (
                        <div className={cx("flex flex-col gap-0.5", linhas.length > 0 && "mt-1 border-t border-secondary pt-2")}>
                            <div className="flex items-baseline justify-between gap-3">
                                <span className="text-md font-bold text-primary">Total a pagar</span>
                                <span className="shrink-0 text-md font-bold text-primary tabular-nums">{total}</span>
                            </div>
                            <span className="text-right text-sm text-tertiary">+ taxas do meio de pagamento</span>
                        </div>
                    )}
                </div>
            )}
            <Button size="lg" className="w-full" isDisabled={!ok} onClick={onAvancar}>
                {rotulo}
            </Button>
        </div>
    );
}
