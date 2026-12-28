import { motion, useReducedMotion } from "motion/react";

/** Cores dos papeizinhos: tokens utility do DS (as cores da aurora). */
const CORES = ["bg-utility-pink-500", "bg-utility-orange-400", "bg-utility-yellow-400", "bg-utility-green-400", "bg-utility-blue-400", "bg-utility-purple-500"];

/** Papeizinhos com ângulo, distância, giro e formato sorteados uma vez por estouro. */
function sortear(qtd: number) {
    return Array.from({ length: qtd }, (_, i) => {
        // Leque para cima (de -160° a -20°), com alguns para os lados
        const angulo = ((-160 + (140 * i) / (qtd - 1) + (Math.random() * 16 - 8)) * Math.PI) / 180;
        const distancia = 64 + Math.random() * 56;
        return {
            x: Math.cos(angulo) * distancia,
            y: Math.sin(angulo) * distancia,
            giro: (Math.random() > 0.5 ? 1 : -1) * (180 + Math.random() * 360),
            cor: CORES[i % CORES.length],
            redondo: i % 3 === 0,
            atraso: Math.random() * 0.06,
        };
    });
}

/**
 * Estouro de confete do "Eu quero": o 🎉 salta do botão e os papeizinhos voam em leque e caem um pouco.
 * Decorativo (aria-hidden), sem bloquear o clique. Com "reduzir movimento", só o 🎉 aparece e some.
 * Troque a `key` a cada toque para estourar de novo.
 */
export function EstouroConfete() {
    const reduzir = useReducedMotion();
    const papeis = reduzir ? [] : sortear(22);
    return (
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center overflow-visible">
            <motion.span
                className="absolute text-3xl leading-none select-none"
                initial={{ opacity: 0, scale: 0.4, y: 0, rotate: -20 }}
                animate={reduzir ? { opacity: [0, 1, 0] } : { opacity: [0, 1, 1, 0], scale: [0.4, 1.35, 1.1, 0.9], y: [0, -34, -40, -44], rotate: [-20, 8, 0, 0] }}
                transition={{ duration: 0.9, times: reduzir ? undefined : [0, 0.25, 0.7, 1], ease: "easeOut" }}
            >
                🎉
            </motion.span>
            {papeis.map((p, i) => (
                <motion.span
                    key={i}
                    className={`absolute ${p.redondo ? "size-2 rounded-full" : "h-3 w-1.5 rounded-[1px]"} ${p.cor}`}
                    initial={{ x: 0, y: -6, opacity: 1, rotate: 0, scale: 0.6 }}
                    animate={{ x: p.x, y: [-6, p.y, p.y + 26], opacity: [1, 1, 0], rotate: p.giro, scale: 1 }}
                    transition={{ duration: 0.85, delay: p.atraso, ease: [0.2, 0.7, 0.3, 1], times: [0, 0.55, 1] }}
                />
            ))}
        </span>
    );
}
