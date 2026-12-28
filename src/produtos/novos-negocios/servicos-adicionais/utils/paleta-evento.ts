/**
 * Tons do banner do evento para a cimática do "Eu quero" (o rastro de partículas atrás da foto que voa):
 * lê o pôster num canvas pequeno, fica só com os pixels vivos (saturados e nem muito escuros nem muito
 * claros), agrupa por matiz e devolve a cor média dos grupos mais presentes. Assim cada evento ganha o
 * rastro nas cores dele, sem cadastro. Sem pôster (ou se a leitura falhar), o rastro segue no vermelho da marca.
 */
const cache = new Map<string, string[]>();
const VERMELHO = ["var(--color-fg-brand-primary)"];

export function coresDoEvento(src: string | undefined): string[] {
    return (src && cache.get(src)) || VERMELHO;
}

export function carregarCoresDoEvento(src: string | undefined) {
    if (!src || cache.has(src)) return;
    const img = new Image();
    img.onload = () => {
        try {
            const L = 48;
            const A = Math.round((L * img.height) / img.width) || 64;
            const canvas = document.createElement("canvas");
            canvas.width = L;
            canvas.height = A;
            const ctx = canvas.getContext("2d", { willReadFrequently: true });
            if (!ctx) return;
            ctx.drawImage(img, 0, 0, L, A);
            const dados = ctx.getImageData(0, 0, L, A).data;
            // 12 grupos de matiz (30° cada): soma das cores e contagem
            const grupos = Array.from({ length: 12 }, () => ({ r: 0, g: 0, b: 0, n: 0 }));
            for (let i = 0; i < dados.length; i += 4) {
                const [r, g, b] = [dados[i], dados[i + 1], dados[i + 2]];
                const max = Math.max(r, g, b) / 255;
                const min = Math.min(r, g, b) / 255;
                const l = (max + min) / 2;
                const s = max === min ? 0 : (max - min) / (1 - Math.abs(2 * l - 1));
                if (s < 0.45 || l < 0.3 || l > 0.85) continue;
                let h = 0;
                const d = max - min;
                if (max === r / 255) h = ((g / 255 - b / 255) / d) % 6;
                else if (max === g / 255) h = (b / 255 - r / 255) / d + 2;
                else h = (r / 255 - g / 255) / d + 4;
                const grupo = grupos[Math.floor((((h * 60) % 360) + 360) % 360 / 30)];
                grupo.r += r;
                grupo.g += g;
                grupo.b += b;
                grupo.n++;
            }
            const minimo = (L * A) / 400;
            const cores = grupos
                .filter((g) => g.n > minimo)
                .sort((a, b) => b.n - a.n)
                .slice(0, 4)
                .map((g) => `rgb(${Math.round(g.r / g.n)} ${Math.round(g.g / g.n)} ${Math.round(g.b / g.n)})`);
            if (cores.length) cache.set(src, cores);
        } catch {
            /* leitura bloqueada: fica o vermelho da marca */
        }
    };
    img.src = src;
}
