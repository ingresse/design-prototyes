import { motion, useReducedMotion } from "motion/react";

/** Cores dos papeizinhos sobre o vermelho: branco e tokens utility claros do DS (as cores da aurora). */
const CORES = ["bg-white", "bg-utility-yellow-400", "bg-utility-green-400", "bg-utility-blue-400", "bg-utility-purple-400", "bg-white"];

/** Papeizinhos espalhados para os lados, achatados na altura do botão (o CTA é largo e baixo). */
function sortear(qtd: number) {
    return Array.from({ length: qtd }, (_, i) => {
        const angulo = ((360 * i) / qtd + Math.random() * 20) * (Math.PI / 180);
        return {
            x: Math.cos(angulo) * (50 + Math.random() * 80),
            y: Math.sin(angulo) * (10 + Math.random() * 10),
            giro: (Math.random() > 0.5 ? 1 : -1) * (180 + Math.random() * 360),
            cor: CORES[i % CORES.length],
            redondo: i % 3 === 0,
            atraso: 0.22 + Math.random() * 0.05,
        };
    });
}

/**
 * Comemoração do "Eu quero", dentro do CTA:
 * 1. o fundo se preenche com o vermelho da marca, do centro para as bordas (0,3 s);
 * 2. o 🎉 entra, recua como quem puxa o cordão e dá o tranco pra frente: no tranco, os papeizinhos
 *    estouram para os lados;
 * 3. tudo some e aparece o botão desabilitado ("Já tá levando").
 * Decorativo (aria-hidden), sem bloquear o clique. Com "reduzir movimento", só o preenchimento.
 * Troque a `key` a cada toque. Duração total: DURACAO_FESTA_MS.
 */
export const DURACAO_FESTA_MS = 950;

export function EstouroConfete() {
    const reduzir = useReducedMotion();
    const papeis = reduzir ? [] : sortear(20);
    return (
        <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center overflow-hidden rounded-lg"
            initial={{ opacity: 1 }}
            animate={{ opacity: [1, 1, 0] }}
            transition={{ duration: DURACAO_FESTA_MS / 1000, times: [0, 0.78, 1], ease: "easeOut" }}
        >
            {/* Preenchimento vermelho Ingresse, do centro para as bordas */}
            <motion.span
                className="absolute inset-0 bg-brand-solid"
                initial={{ scaleX: reduzir ? 1 : 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
            />
            {papeis.map((p, i) => (
                <motion.span
                    key={i}
                    className={`absolute ${p.redondo ? "size-1.5 rounded-full" : "h-2.5 w-1 rounded-[1px]"} ${p.cor}`}
                    initial={{ x: 0, y: 0, opacity: 0, rotate: 0, scale: 0.5 }}
                    animate={{ x: p.x, y: [0, p.y, p.y + 8], opacity: [0, 1, 1, 0], rotate: p.giro, scale: 1 }}
                    transition={{ duration: 0.6, delay: p.atraso, ease: [0.2, 0.7, 0.3, 1], times: [0, 0.1, 0.6, 1] }}
                />
            ))}
            {!reduzir && (
                <motion.span
                    className="relative text-xl leading-none select-none"
                    initial={{ opacity: 0, scale: 0.3, rotate: 0, x: 0 }}
                    // entra → recua (puxa o cordão) → tranco pra frente (estouro) → balança e assenta
                    animate={{
                        opacity: [0, 1, 1, 1, 1, 1],
                        scale: [0.3, 1, 0.9, 1.35, 1.1, 1],
                        rotate: [0, 0, -28, 18, -8, 0],
                        x: [0, 0, -3, 4, -1, 0],
                    }}
                    transition={{ duration: 0.65, delay: 0.05, times: [0, 0.18, 0.32, 0.45, 0.7, 1], ease: "easeOut" }}
                >
                    🎉
                </motion.span>
            )}
        </motion.span>
    );
}
