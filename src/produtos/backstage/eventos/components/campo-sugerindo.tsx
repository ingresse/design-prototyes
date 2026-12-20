import type { ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Label } from "@/components/base/input/label";
import { cx } from "@/utils/cx";
import "./campo-sugerindo.css";
import { CURVA, DURACAO, emSegundos } from "./movimento";

/**
 * Os dois traços que andam no contorno, cada um em quatro camadas que afinam (EVT-189). O traço some
 * nas pontas em vez de acabar seco: a camada mais larga quase transparente, as de cima mais curtas e
 * mais opacas, todas centradas no mesmo ponto. Período de 50 (dois traços na volta, pathLength 100);
 * cada camada é "nada, recuo, traço, resto" para ficar centrada em 11, o meio do traço mais largo.
 */
const CAMADAS = [
    { traco: "[stroke-dasharray:22_28]", opacidade: "[opacity:0.22]" },
    { traco: "[stroke-dasharray:0_3_16_31]", opacidade: "[opacity:0.45]" },
    { traco: "[stroke-dasharray:0_6_10_34]", opacidade: "[opacity:0.7]" },
    { traco: "[stroke-dasharray:0_9_4_37]", opacidade: "[opacity:1]" },
];

/**
 * O campo, com a borda que anda enquanto a leitura automática o preenche (EVT-189), como no Backstage.
 * A moldura fica em volta do campo o tempo todo, sugerindo ou não, e é ela que desenha o rótulo: o que
 * entra e sai é só o traço, e o traço abraça só a caixa, não o rótulo. O campo de dentro vem sem rótulo
 * visível (com `aria-label`), bloqueado e com o que está sendo procurado no lugar do placeholder.
 */
export function CampoSugerindo({
    id,
    rotulo,
    ocultarRotulo = false,
    texto,
    sugerindo,
    children,
}: {
    id?: string;
    rotulo: string;
    /** Na linha da ficha (EVT-222) o rótulo é o da linha, e o campo de dentro tem o seu `aria-label`. */
    ocultarRotulo?: boolean;
    texto: string;
    sugerindo: boolean;
    children: ReactNode;
}) {
    return (
        <div id={id} className="flex min-w-0 flex-col gap-1.5">
            {!ocultarRotulo && <Label>{rotulo}</Label>}
            <div className="relative rounded-lg">
                {children}
                {/* Acende e apaga em fade; o traço já está andando quando aparece. `overflow-hidden` corta a metade
                    de fora do contorno (2 px centrados na linha viram 1 px, a espessura da borda que ele cobre). */}
                <AnimatePresence>
                    {sugerindo && (
                        <motion.svg
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 size-full overflow-hidden rounded-lg"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            // No compasso da criação (EVT-214); antes, 450 ms.
                            transition={{ duration: emSegundos(DURACAO.base), ease: CURVA.entrada }}
                        >
                            {CAMADAS.map((c) => (
                                <rect
                                    key={c.traco}
                                    width="100%"
                                    height="100%"
                                    pathLength={100}
                                    className={cx(
                                        "fill-none stroke-[var(--color-bg-brand-solid)] [stroke-width:2] [stroke-linecap:round] [rx:var(--radius-lg)]",
                                        "animate-[campo-sugerindo_1.8s_linear_infinite] motion-reduce:animate-none",
                                        c.traco,
                                        c.opacidade,
                                    )}
                                />
                            ))}
                        </motion.svg>
                    )}
                </AnimatePresence>
            </div>
            {/* O placeholder de um campo bloqueado não é lido: a mesma frase vai para quem ouve a tela. */}
            <span className="sr-only" role="status">
                {sugerindo ? texto : ""}
            </span>
        </div>
    );
}
