import { motion, useReducedMotion } from "motion/react";

/** Cores dos papeizinhos: tokens utility do DS (as cores da aurora). */
const CORES = ["bg-utility-pink-500", "bg-utility-orange-400", "bg-utility-yellow-400", "bg-utility-green-400", "bg-utility-blue-400", "bg-utility-purple-500"];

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
            atraso: Math.random() * 0.06,
        };
    });
}

/**
 * Estouro de confete dentro do "Eu quero": o 🎉 pula no meio do botão e os papeizinhos se espalham
 * para os lados, presos nos cantos arredondados do CTA. Decorativo (aria-hidden), sem bloquear o
 * clique. Com "reduzir movimento", só o 🎉 aparece e some. Troque a `key` a cada toque.
 */
export function EstouroConfete() {
    const reduzir = useReducedMotion();
    const papeis = reduzir ? [] : sortear(20);
    return (
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center overflow-hidden rounded-lg">
            {papeis.map((p, i) => (
                <motion.span
                    key={i}
                    className={`absolute ${p.redondo ? "size-1.5 rounded-full" : "h-2.5 w-1 rounded-[1px]"} ${p.cor}`}
                    initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.5 }}
                    animate={{ x: p.x, y: [0, p.y, p.y + 8], opacity: [1, 1, 0], rotate: p.giro, scale: 1 }}
                    transition={{ duration: 0.8, delay: p.atraso, ease: [0.2, 0.7, 0.3, 1], times: [0, 0.6, 1] }}
                />
            ))}
            <motion.span
                className="relative text-xl leading-none select-none"
                initial={{ opacity: 0, scale: 0.4, rotate: -20 }}
                animate={reduzir ? { opacity: [0, 1, 0] } : { opacity: [0, 1, 1, 0], scale: [0.4, 1.3, 1.05, 0.9], rotate: [-20, 10, 0, 0] }}
                transition={{ duration: 0.8, times: reduzir ? undefined : [0, 0.25, 0.7, 1], ease: "easeOut" }}
            >
                🎉
            </motion.span>
        </span>
    );
}
