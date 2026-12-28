import { motion, useReducedMotion } from "motion/react";

/**
 * "Eu quero" com a cimática da marca (UI-VIS-012): escolhido no teste de 28/12/2026 ("O som chega"),
 * só com o rastro de partículas atrás da foto que voa (sem figura no resumo, pedido da designer).
 */

/**
 * Comemoração dentro do CTA, que acompanha o voo da foto: o fundo se preenche com o vermelho da marca
 * (0,3 s), "Já tá levando" aparece em branco e fica enquanto a foto voa; no fim, tudo some e fica o
 * botão desabilitado com o mesmo texto.
 */
export const DURACAO_FESTA_MS = 1500;

export function FestaBotao({ rotulo }: { rotulo: string }) {
    const reduzir = useReducedMotion();
    return (
        <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center overflow-hidden rounded-lg"
            initial={{ opacity: 1 }}
            animate={{ opacity: [1, 1, 0] }}
            transition={{ duration: DURACAO_FESTA_MS / 1000, times: [0, 0.85, 1], ease: "easeOut" }}
        >
            <motion.span
                className="absolute inset-0 bg-brand-solid"
                initial={{ scaleX: reduzir ? 1 : 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
            />
            <motion.span
                className="relative text-md font-semibold text-white"
                initial={{ opacity: 0, y: reduzir ? 0 : 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: reduzir ? 0 : 0.22, ease: "easeOut" }}
            >
                {rotulo}
            </motion.span>
        </motion.span>
    );
}

/**
 * Durante o voo, a cópia da foto deixa um rastro de partículas que caem e somem (o som viajando até a
 * lista). Cada partícula sorteia um dos tons do banner do evento (teste da designer, 28/12/2026; sem
 * tons, o vermelho da marca). Para sozinho quando o voo acaba.
 */
export function rastroDoVoo(copia: HTMLElement, voando: () => boolean, cores: string[] = ["var(--color-fg-brand-primary)"]) {
    const soltar = () => {
        const r = copia.getBoundingClientRect();
        for (let k = 0; k < 4; k++) {
            const p = document.createElement("span");
            const t = 2 + Math.random() * 2;
            Object.assign(p.style, {
                position: "fixed",
                left: `${r.left + r.width / 2 + (Math.random() - 0.5) * r.width * 0.7}px`,
                top: `${r.top + r.height / 2 + (Math.random() - 0.5) * r.height * 0.7}px`,
                width: `${t}px`,
                height: `${t}px`,
                borderRadius: "1px",
                background: cores[Math.floor(Math.random() * cores.length)],
                zIndex: "59",
                pointerEvents: "none",
            });
            p.setAttribute("aria-hidden", "true");
            document.body.append(p);
            p.animate([{ opacity: 0.9, transform: "translateY(0)" }, { opacity: 0, transform: `translate(${(Math.random() - 0.5) * 16}px, ${10 + Math.random() * 14}px)` }], {
                duration: 450 + Math.random() * 250,
                easing: "ease-out",
            }).onfinish = () => p.remove();
        }
        if (voando()) requestAnimationFrame(soltar);
    };
    requestAnimationFrame(soltar);
}
