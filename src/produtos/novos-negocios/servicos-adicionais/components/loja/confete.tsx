import { motion, useReducedMotion } from "motion/react";

/** Poucos pontinhos brancos, espalhados para os lados (o CTA é largo e baixo). */
function sortear(qtd: number) {
    return Array.from({ length: qtd }, (_, i) => {
        const angulo = ((360 * i) / qtd + Math.random() * 24) * (Math.PI / 180);
        return {
            x: Math.cos(angulo) * (34 + Math.random() * 30),
            y: Math.sin(angulo) * (8 + Math.random() * 6),
            atraso: 0.12 + Math.random() * 0.05,
        };
    });
}

/**
 * Estouro minimalista dentro do "Eu quero": o fundo se preenche com o vermelho da marca a partir do
 * centro, um 🎉 pequeno pula com poucos pontinhos brancos e tudo some, revelando o botão já
 * desabilitado ("Já tá levando"). Decorativo (aria-hidden), sem bloquear o clique. Com "reduzir
 * movimento", só o preenchimento aparece e some. Troque a `key` a cada toque.
 */
export function EstouroConfete() {
    const reduzir = useReducedMotion();
    const pontos = reduzir ? [] : sortear(8);
    return (
        <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center overflow-hidden rounded-lg"
            initial={{ opacity: 1 }}
            animate={{ opacity: [1, 1, 0] }}
            transition={{ duration: 0.9, times: [0, 0.7, 1], ease: "easeOut" }}
        >
            {/* Preenchimento vermelho Ingresse, do centro para as bordas */}
            <motion.span
                className="absolute inset-0 bg-brand-solid"
                initial={{ scaleX: reduzir ? 1 : 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
            />
            {pontos.map((p, i) => (
                <motion.span
                    key={i}
                    className="absolute size-1 rounded-full bg-white"
                    initial={{ x: 0, y: 0, opacity: 0 }}
                    animate={{ x: p.x, y: p.y, opacity: [0, 1, 0] }}
                    transition={{ duration: 0.5, delay: p.atraso, ease: [0.2, 0.7, 0.3, 1] }}
                />
            ))}
            {!reduzir && (
                <motion.span
                    className="relative text-base leading-none select-none"
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: [0, 1, 1], scale: [0.5, 1.15, 1] }}
                    transition={{ duration: 0.35, delay: 0.1, ease: "easeOut" }}
                >
                    🎉
                </motion.span>
            )}
        </motion.span>
    );
}
