import { useId } from "react";
import { cx } from "@/utils/cx";
import "./pontos-que-grudam.css";

/**
 * O carregando da IA no Criar evento: três pontos na cor da marca que giram, grudam e soltam (21/12/2026, critique do
 * Wander: "eu faria aquelas três bolinhas meio que conectadas... elas se grudam e elas saem", com a referência do
 * Pinterest que o Victor mandou). O grude é um filtro de SVG: borra os três e corta a borra num limiar, então dois
 * pontos perto viram uma bolha só. A cor vem de `currentColor`.
 */
export function PontosQueGrudam({ className }: { className?: string }) {
    const filtro = `grude-${useId().replace(/:/g, "")}`;
    return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className={cx("pontos-que-grudam shrink-0", className)}>
            <defs>
                <filter id={filtro} x="-25%" y="-25%" width="150%" height="150%">
                    <feGaussianBlur in="SourceGraphic" stdDeviation="1.3" result="borra" />
                    <feColorMatrix in="borra" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="grude" />
                    <feComposite in="SourceGraphic" in2="grude" operator="atop" />
                </filter>
            </defs>
            <g filter={`url(#${filtro})`} fill="currentColor">
                {/* Na mesma volta, cada um um pouco atrás do anterior: parados, ficam encostados, como no símbolo. */}
                <g className="ponto">
                    <circle cx="12" cy="5" r="3.4" />
                </g>
                <g className="ponto">
                    <circle cx="17.3" cy="8.2" r="2.8" />
                </g>
                <g className="ponto">
                    <circle cx="18.6" cy="13.6" r="2.2" />
                </g>
            </g>
        </svg>
    );
}
