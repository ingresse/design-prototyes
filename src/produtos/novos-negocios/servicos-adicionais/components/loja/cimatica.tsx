import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cx } from "@/utils/cx";

/**
 * Cimática da marca (UI-VIS-012, marca.md) aplicada ao "Eu quero": partículas que assentam nas linhas
 * nodais de f(x,y) = a·sin(πn·x)·sin(πm·y) + b·sin(πm·x)·sin(πn·y), com os parâmetros da referência
 * (`cymatics-loader.tsx`: a = b = 1, v = 0,025, passo mínimo 0,0015, ~600 passos para assentar).
 * Aqui é sempre o modo "forma": a figura nasce do ruído, assenta e para (sem loop). Com "reduzir
 * movimento", aparece pronta.
 *
 * TESTE (28/12/2026): três jeitos de usar, um em cada um dos 3 primeiros cards da vitrine.
 */
export type VarianteCimatica = "botao" | "foto" | "chegada";

/** Duração da comemoração no botão; o voo sai aos INICIO_VOO_MS (cartao-produto). */
export const DURACAO_FESTA_MS = 950;

const chladni = (x: number, y: number, m: number, n: number) =>
    Math.sin(Math.PI * n * x) * Math.sin(Math.PI * m * y) + Math.sin(Math.PI * m * x) * Math.sin(Math.PI * n * y);

interface FiguraProps {
    /** Par (m, n) da figura. Show = (4,5) no Backstage. */
    par: [number, number];
    /** Partículas por px² da área. */
    densidade?: number;
    /** Ponto em px (grão fino, 1 a 1,25). */
    ponto?: number;
    /** Quadros até parar; com `passos` por quadro, ~600 passos no total para assentar. */
    quadros?: number;
    passos?: number;
    /**
     * Área larga e baixa (botão, linha do resumo): a figura se repete em células quadradas do tamanho
     * da altura, como uma faixa de som. Sem isso, a figura ocupa a área inteira (foto quadrada).
     */
    faixa?: boolean;
    alfa?: number;
    className?: string;
}

/** Figura cimática que se forma uma vez e para. Cor = `currentColor` (use um token do DS no className). */
export function FiguraCimatica({ par, densidade = 0.08, ponto = 1, quadros = 28, passos = 22, faixa = false, alfa = 0.9, className }: FiguraProps) {
    const ref = useRef<HTMLCanvasElement>(null);
    useEffect(() => {
        const canvas = ref.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;
        const cor = getComputedStyle(canvas).color;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = canvas.clientWidth || 1;
        const h = canvas.clientHeight || 1;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        // Coordenadas da figura: na faixa, x vai de 0 a (largura/altura) e cada unidade é uma célula
        const lx = faixa ? w / h : 1;
        const total = Math.round(w * h * densidade);
        const xs = new Float32Array(total);
        const ys = new Float32Array(total);
        for (let i = 0; i < total; i++) {
            xs[i] = Math.random() * lx;
            ys[i] = Math.random();
        }
        const [m, n] = par;
        const passo = () => {
            for (let i = 0; i < total; i++) {
                const amp = Math.max(0.025 * Math.abs(chladni(xs[i], ys[i], m, n)), 0.0015);
                xs[i] = Math.min(lx, Math.max(0, xs[i] + (Math.random() * 2 - 1) * amp));
                ys[i] = Math.min(1, Math.max(0, ys[i] + (Math.random() * 2 - 1) * amp));
            }
        };
        const desenhar = () => {
            ctx.clearRect(0, 0, w, h);
            ctx.fillStyle = cor;
            ctx.globalAlpha = alfa;
            for (let i = 0; i < total; i++) ctx.fillRect((xs[i] / lx) * w, ys[i] * h, ponto, ponto);
        };

        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            for (let s = 0; s < 600; s++) passo();
            desenhar();
            return;
        }
        let quadro = 0;
        let raf = 0;
        const formar = () => {
            for (let k = 0; k < passos; k++) passo();
            desenhar();
            if (++quadro < quadros) raf = requestAnimationFrame(formar);
        };
        desenhar();
        raf = requestAnimationFrame(formar);
        return () => cancelAnimationFrame(raf);
    }, [par, densidade, ponto, quadros, passos, faixa, alfa]);
    return <canvas ref={ref} aria-hidden="true" className={cx("pointer-events-none", className)} />;
}

/**
 * Comemoração dentro do CTA: o fundo se preenche com o vermelho da marca, do centro para as bordas
 * (0,3 s). Na variante "botao", partículas brancas assentam numa faixa cimática por cima. Tudo some
 * no fim e aparece o desabilitado "Já tá levando". Troque a `key` a cada toque.
 */
export function FestaCimatica({ variante }: { variante: VarianteCimatica }) {
    const reduzir = useReducedMotion();
    return (
        <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-lg"
            initial={{ opacity: 1 }}
            animate={{ opacity: [1, 1, 0] }}
            transition={{ duration: DURACAO_FESTA_MS / 1000, times: [0, 0.78, 1], ease: "easeOut" }}
        >
            <motion.span
                className="absolute inset-0 bg-brand-solid"
                initial={{ scaleX: reduzir ? 1 : 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
            />
            {variante === "botao" && (
                <motion.span className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.15, delay: reduzir ? 0 : 0.08 }}>
                    <FiguraCimatica par={[2, 3]} faixa densidade={0.11} ponto={1.1} className="size-full text-white" />
                </motion.span>
            )}
        </motion.span>
    );
}

/** Variante "foto": a figura vermelha se forma sobre a foto e se apaga quando a foto sai voando. */
export function FiguraNaFoto() {
    return (
        <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 mix-blend-multiply"
            initial={{ opacity: 1 }}
            animate={{ opacity: [1, 1, 0] }}
            transition={{ duration: 1.3, times: [0, 0.7, 1], ease: "easeOut" }}
        >
            <FiguraCimatica par={[4, 5]} densidade={0.07} ponto={1.25} className="size-full text-fg-brand-primary" />
        </motion.div>
    );
}

/** Variante "chegada": a figura se forma atrás do item em "Seus produtos" quando a foto pousa. */
export function FiguraNaChegada() {
    return (
        <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-lg"
            initial={{ opacity: 1 }}
            animate={{ opacity: [1, 1, 0] }}
            transition={{ duration: 1.4, times: [0, 0.55, 1], ease: "easeOut" }}
        >
            <FiguraCimatica par={[2, 3]} faixa densidade={0.08} ponto={1.1} alfa={0.35} className="size-full text-fg-brand-primary" />
        </motion.div>
    );
}

/**
 * Variante "chegada", durante o voo: a cópia da foto deixa um rastro de partículas vermelhas que caem
 * e somem (o som viajando até a lista). Para sozinho quando o voo acaba.
 */
export function rastroDoVoo(copia: HTMLElement, voo: Animation) {
    let raf = 0;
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
                background: "var(--color-fg-brand-primary)",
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
        if (voo.playState === "running") raf = requestAnimationFrame(soltar);
    };
    raf = requestAnimationFrame(soltar);
    voo.addEventListener("finish", () => cancelAnimationFrame(raf));
}
