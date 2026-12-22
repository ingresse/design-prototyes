import { useEffect, useRef } from "react";
import { cx } from "@/utils/cx";

/* ------------------------------------------------------------------ */
/*  Brasas da descrição enquanto o rascunho é escrito (EVT-190)        */
/*                                                                     */
/*  Porte do EmberField do Backstage: cada brasa nasce no pé da caixa, */
/*  sobe e se apaga, balançando de lado conforme um desenho que troca  */
/*  devagar (fios de pé e figuras de Chladni). Canvas com 2d e um laço */
/*  de requestAnimationFrame; para quando a aba some ou o canvas sai   */
/*  da tela, e não anima com "reduzir movimento" (pinta um quadro      */
/*  parado). Com `duracao`, forma o desenho uma vez e para nele.       */
/* ------------------------------------------------------------------ */

const PX_POR_BRASA = 26;
const MINIMO = 900;
const MAXIMO = 7000;
const TAMANHO = 1.5;
/** Fração da altura por segundo. */
const VELOCIDADE = 0.17;

type Desenho = { tipo: "fios"; fios: number; onda: number } | { tipo: "figura"; m: number; n: number; a: number; b: number };

const DESENHOS: Desenho[] = [
    { tipo: "fios", fios: 7, onda: 2.2 },
    { tipo: "figura", m: 3, n: 5, a: 1, b: 1 },
    { tipo: "fios", fios: 5, onda: 3.4 },
    { tipo: "figura", m: 4, n: 7, a: 1, b: -1 },
    { tipo: "fios", fios: 9, onda: 1.4 },
    { tipo: "figura", m: 2, n: 5, a: 1, b: 1 },
    { tipo: "fios", fios: 4, onda: 4.2 },
    { tipo: "figura", m: 5, n: 8, a: 1, b: 1 },
];

const CICLO_MS = 9000;
const PARADO = 0.62;
const ESCALA_DA_FIGURA = 2.4;
const PASSO = 0.05;
const PASSO_MINIMO = 0.004;

const suave = (t: number) => t * t * (3 - 2 * t);
const limitar = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const aleatorio = (semente: number) => () => {
    semente = (semente + 0x6d2b79f5) | 0;
    let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/**
 * A cor sólida da marca, lida do token: o canvas recebe cor em string, e o token mora numa variável CSS. A sonda mora
 * ao lado do canvas, e não no `body` (critique de 22/12/2026): assim o token sai do tema de onde o canvas está, como o
 * escuro do cartão da IA. Era `document.body.append(sonda)`, e o cartão pedia um primitivo para escapar disso.
 */
function corDaMarca(token = "var(--color-bg-brand-solid)", onde: Element = document.body) {
    const sonda = document.createElement("span");
    sonda.style.display = "none";
    sonda.style.color = token;
    onde.append(sonda);
    const cor = getComputedStyle(sonda).color;
    sonda.remove();
    return cor.startsWith("rgb") ? cor : "rgba(127,127,127,0.5)";
}

export function CampoDeBrasas({
    className,
    cor: corDoToken,
    duracao,
}: {
    className?: string;
    /**
     * A cor das brasas, como variável CSS de um token (22/12/2026, o cartão da IA da descrição, que é escuro nos dois
     * temas e pede brasa clara). Sem ela, o sólido da marca, como antes.
     */
    cor?: string;
    /**
     * Por quanto tempo o fogo anda, em ms, contado só com o canvas na tela; depois para no quadro em que está (o cartão
     * da IA, critique de 22/12/2026: em repouso, a textura forma o desenho uma vez e não compete com o resto da tela).
     * Sem ela, anda sem parar, como no aviso das etapas, que é quando a IA está escrevendo.
     */
    duracao?: number;
}) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;
        const cor = corDaMarca(corDoToken, canvas.parentElement ?? document.body);
        const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
        const sorteio = aleatorio(0x1f123bb5);
        let largura = 0;
        let altura = 0;
        let quadro = 0;
        let rodando = false;
        let anterior = 0;
        // Quanto o fogo já andou e se o canvas está na tela: fora dela não anda (critique de 22/12/2026).
        let andou = 0;
        let naTela = false;
        const acabou = () => duracao !== undefined && andou >= duracao;
        // Posição em fração da caixa: y é 1 no pé e 0 no topo, para o fogo seguir igual se a caixa crescer.
        let total = 0;
        let xs = new Float32Array(0);
        let ys = new Float32Array(0);
        let velocidades = new Float32Array(0);

        const nascer = (i: number, y: number) => {
            xs[i] = sorteio();
            ys[i] = y;
            velocidades[i] = VELOCIDADE * (0.9 + sorteio() * 0.2);
        };
        const montar = () => {
            total = limitar(Math.round((largura * altura) / PX_POR_BRASA), MINIMO, MAXIMO);
            xs = new Float32Array(total);
            ys = new Float32Array(total);
            velocidades = new Float32Array(total);
            for (let i = 0; i < total; i++) nascer(i, sorteio());
        };
        const medir = () => {
            const r = canvas.getBoundingClientRect();
            if (r.width < 1 || r.height < 1) return false;
            const dpr = Math.min(2, devicePixelRatio || 1);
            largura = Math.floor(r.width);
            altura = Math.floor(r.height);
            canvas.width = largura * dpr;
            canvas.height = altura * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            if (!total) montar();
            return true;
        };
        const campo = (d: Desenho, fluxo: number, u: number, tempo: number) => {
            if (d.tipo === "fios") return Math.sin(Math.PI * d.fios * u + d.onda * Math.sin(Math.PI * 2 * (fluxo * 1.3 - tempo / 9000)));
            const razao = largura / Math.max(1, altura);
            const nx = Math.max(1, Math.round((d.n * razao) / ESCALA_DA_FIGURA));
            const mx = Math.max(1, Math.round((d.m * razao) / ESCALA_DA_FIGURA));
            return d.a * Math.sin(Math.PI * nx * u) * Math.sin(Math.PI * d.m * fluxo) + d.b * Math.sin(Math.PI * mx * u) * Math.sin(Math.PI * d.n * fluxo);
        };
        const avancar = (dt: number, tempo: number) => {
            const ciclo = tempo / CICLO_MS;
            const indice = Math.floor(ciclo);
            const fase = ciclo - indice;
            const de = DESENHOS[indice % DESENHOS.length];
            const para = DESENHOS[(indice + 1) % DESENHOS.length];
            const mistura = fase <= PARADO ? 0 : suave((fase - PARADO) / (1 - PARADO));
            for (let i = 0; i < total; i++) {
                ys[i] -= velocidades[i] * dt;
                if (ys[i] <= 0) {
                    nascer(i, 1 + sorteio() * 0.03);
                    continue;
                }
                // O desenho sobe junto com o fogo: a brasa tem tempo de assentar na linha.
                const fluxo = ys[i] + (VELOCIDADE * tempo) / 1000;
                const inicio = campo(de, fluxo, xs[i], tempo);
                const f = mistura > 0 ? inicio + (campo(para, fluxo, xs[i], tempo) - inicio) * mistura : inicio;
                xs[i] = limitar(xs[i] + (sorteio() * 2 - 1) * Math.max(PASSO_MINIMO, PASSO * Math.abs(f)), 0, 1);
            }
        };
        const pintar = () => {
            ctx.clearRect(0, 0, largura, altura);
            ctx.fillStyle = cor;
            for (let i = 0; i < total; i++) if (ys[i] <= 1) ctx.fillRect(xs[i] * largura, ys[i] * altura, TAMANHO, TAMANHO);
        };
        // Em segundos, não em quadros: num monitor de 120 Hz o fogo não sobe ao dobro.
        const laco = (tempo: number) => {
            const dt = anterior ? Math.min(0.05, (tempo - anterior) / 1000) : 0.016;
            anterior = tempo;
            andou += dt * 1000;
            avancar(dt, tempo);
            pintar();
            if (rodando && !acabou()) quadro = requestAnimationFrame(laco);
            else rodando = false;
        };
        const comecar = () => {
            if (rodando || reduzir || !total || !naTela || document.hidden || acabou()) return;
            rodando = true;
            anterior = 0;
            quadro = requestAnimationFrame(laco);
        };
        const parar = () => {
            rodando = false;
            cancelAnimationFrame(quadro);
        };
        const assentar = () => {
            // Medir de novo apaga o canvas: o desenho já formado é só pintado outra vez.
            if (acabou()) return pintar();
            if (!reduzir) return comecar();
            for (let i = 0; i < 160; i++) avancar(0.016, i * 16);
            pintar();
        };
        const aoMudarVisibilidade = () => (document.hidden ? parar() : comecar());

        if (medir()) assentar();
        const observador = new ResizeObserver(() => (medir() ? assentar() : parar()));
        observador.observe(canvas);
        const naJanela = new IntersectionObserver(([e]) => {
            naTela = e.isIntersecting;
            if (naTela) comecar();
            else parar();
        });
        naJanela.observe(canvas);
        document.addEventListener("visibilitychange", aoMudarVisibilidade);
        return () => {
            parar();
            observador.disconnect();
            naJanela.disconnect();
            document.removeEventListener("visibilitychange", aoMudarVisibilidade);
        };
    }, [corDoToken, duracao]);

    return <canvas ref={canvasRef} aria-hidden="true" className={cx("pointer-events-none block", className)} />;
}
