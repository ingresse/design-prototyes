/**
 * Os mapas de assentos de exemplo da organização, desenhados (21/12/2026, pedido do Victor: "o mapa de assento, permita
 * zoom e algo mais interativo, além de usar mais cores; pense que dentro de um setor posso ter vários assentos e posso
 * clicar no setor ou no assento para bloquear", com a referência de um mapa com plateia em leque, pistas dos lados,
 * mesas e cadeiras ao lado do palco). Cada setor tem a sua cor, a sua área e os seus lugares; o setor sem lugares é
 * de pé (pista) e só se bloqueia inteiro. As coordenadas são as do desenho (o viewBox), não pixels.
 *
 * Até então, cada mapa era uma lista de setores com o total de lugares, desenhada como uma grade de retângulos, e os
 * assentos eram filas de 12 inventadas embaixo do mapa. Ficou comentado abaixo, enquanto o Victor não fecha o desenho.
 */
export type CorDoSetor = "pink" | "purple" | "indigo" | "blue" | "sky" | "emerald" | "amber" | "orange" | "fuchsia";

export interface Lugar {
    id: string;
    x: number;
    y: number;
    /** Vazio nas mesas: a cadeira só tem número. */
    fila: string;
    numero: number;
}

export type FormaDoSetor =
    | { tipo: "area"; d: string }
    | { tipo: "mesa-redonda"; cx: number; cy: number; r: number }
    | { tipo: "mesa-comprida"; x: number; y: number; w: number; h: number };

export interface SetorDoMapa {
    id: string;
    nome: string;
    /** Lugares do setor; no de pé, a capacidade. */
    assentos: number;
    cor: CorDoSetor;
    forma: FormaDoSetor;
    /** Vazio no setor de pé. */
    lugares: Lugar[];
    rotulo: { x: number; y: number };
}

export interface DesenhoDeMapa {
    largura: number;
    altura: number;
    palco: {
        nome: string;
        campo?: boolean;
        forma: { tipo: "circulo"; cx: number; cy: number; r: number } | { tipo: "retangulo"; x: number; y: number; w: number; h: number };
    };
    setores: SetorDoMapa[];
}

export const RAIO_DO_LUGAR = 13;

// Antes de 21/12/2026 (o desenho acima substituiu):
// /**
//  * Setores de exemplo dos mapas de assentos da organização, para o mapa por sessão (21/12/2026, pedido do Victor:
//  * "mapa de assento marcado por sessão, onde posso editar o mapa para bloquear setores em sessões específicas").
//  * Os mapas do protótipo só têm nome e total de assentos; os setores são inventados para a demonstração.
//  */
// export interface SetorDoMapa {
//     id: string;
//     nome: string;
//     assentos: number;
// }
//
// const SETORES: Record<string, SetorDoMapa[]> = {
//     "mapa-arena-exemplo": [
//         { id: "pista", nome: "Pista", assentos: 6000 },
//         { id: "pista-premium", nome: "Pista premium", assentos: 2000 },
//         { id: "camarote-a", nome: "Camarote A", assentos: 900 },
//         { id: "camarote-b", nome: "Camarote B", assentos: 900 },
//         { id: "arquibancada-norte", nome: "Arquibancada norte", assentos: 1300 },
//         { id: "arquibancada-sul", nome: "Arquibancada sul", assentos: 1300 },
//         { id: "pcd", nome: "Área PCD", assentos: 80 },
//     ],
//     "mapa-teatro-exemplo": [
//         { id: "plateia", nome: "Plateia", assentos: 420 },
//         { id: "plateia-superior", nome: "Plateia superior", assentos: 220 },
//         { id: "frisas", nome: "Frisas", assentos: 60 },
//         { id: "camarotes", nome: "Camarotes", assentos: 80 },
//         { id: "balcao", nome: "Balcão", assentos: 80 },
//     ],
//     "mapa-estadio-exemplo": [
//         { id: "norte", nome: "Setor norte", assentos: 10500 },
//         { id: "sul", nome: "Setor sul", assentos: 10500 },
//         { id: "leste", nome: "Setor leste", assentos: 9800 },
//         { id: "oeste", nome: "Setor oeste", assentos: 9800 },
//         { id: "visitante", nome: "Visitante", assentos: 1200 },
//         { id: "camarotes", nome: "Camarotes", assentos: 500 },
//     ],
// };
//
// export const setoresDoMapa = (mapaId: string): SetorDoMapa[] =>
//     SETORES[mapaId] ?? [
//         { id: "setor-a", nome: "Setor A", assentos: 500 },
//         { id: "setor-b", nome: "Setor B", assentos: 500 },
//         { id: "setor-c", nome: "Setor C", assentos: 300 },
//     ];
//
// /*
//  * Assentos de exemplo (21/12/2026, pedido do Victor: "além de bloquear setor, permita bloquear assento também").
//  * Um setor de verdade tem milhares de lugares; o placeholder mostra poucas filas de 12, só para o teste do bloqueio.
//  * O bloqueio de um assento é guardado junto com os dos setores, como "setor:fila+número" (ex.: "pista:A3").
//  */
// export const POR_FILA = 12;
// export const filasDoSetor = (setor: SetorDoMapa): string[] => "ABCDEF".slice(0, setor.assentos < 200 ? 3 : 6).split("");

export const idDoAssento = (setorId: string, fila: string, numero: number) => `${setorId}:${fila}${numero}`;

const rad = (g: number) => (g * Math.PI) / 180;
const r1 = (n: number) => Math.round(n * 10) / 10;
const retangulo = (x: number, y: number, w: number, h: number, r: number) =>
    `M${x + r} ${y} H${x + w - r} A${r} ${r} 0 0 1 ${x + w} ${y + r} V${y + h - r} A${r} ${r} 0 0 1 ${x + w - r} ${y + h} H${x + r} A${r} ${r} 0 0 1 ${x} ${y + h - r} V${y + r} A${r} ${r} 0 0 1 ${x + r} ${y} Z`;

interface Base {
    id: string;
    nome: string;
    cor: CorDoSetor;
}

/** Filas em arco em volta de um centro (o palco), numeradas da esquerda para a direita. Ângulos em graus, y para baixo. */
function leque(
    o: Base & { cx: number; cy: number; raio: number; passo: number; filas: string; de: number; ate: number; espaco: number; rotulo: { x: number; y: number } },
): SetorDoMapa {
    const lugares: Lugar[] = [];
    o.filas.split("").forEach((fila, i) => {
        const r = o.raio + i * o.passo;
        const n = Math.floor((r * rad(o.ate - o.de)) / o.espaco) + 1;
        for (let j = 0; j < n; j++) {
            const g = rad(o.de + ((o.ate - o.de) * j) / (n - 1));
            lugares.push({ id: idDoAssento(o.id, fila, j + 1), x: r1(o.cx + r * Math.cos(g)), y: r1(o.cy + r * Math.sin(g)), fila, numero: j + 1 });
        }
    });
    const folga = 3;
    const [a, b] = [rad(o.de - folga), rad(o.ate + folga)];
    const fora = o.raio + (o.filas.length - 1) * o.passo + o.passo / 2;
    const dentro = o.raio - o.passo / 2;
    const ponto = (r: number, g: number) => `${r1(o.cx + r * Math.cos(g))} ${r1(o.cy + r * Math.sin(g))}`;
    const grande = o.ate - o.de + 2 * folga > 180 ? 1 : 0;
    const d = `M${ponto(fora, a)} A${fora} ${fora} 0 ${grande} 1 ${ponto(fora, b)} L${ponto(dentro, b)} A${dentro} ${dentro} 0 ${grande} 0 ${ponto(dentro, a)} Z`;
    return { id: o.id, nome: o.nome, cor: o.cor, assentos: lugares.length, forma: { tipo: "area", d }, lugares, rotulo: o.rotulo };
}

/** Filas retas. A primeira letra de `filas` é a de cima. */
function fileiras(o: Base & { x: number; y: number; colunas: number; filas: string; espaco: number; rotulo?: { x: number; y: number } }): SetorDoMapa {
    const lugares = o.filas
        .split("")
        .flatMap((fila, i) =>
            Array.from({ length: o.colunas }, (_, j) => ({ id: idDoAssento(o.id, fila, j + 1), x: o.x + j * o.espaco, y: o.y + i * o.espaco, fila, numero: j + 1 })),
        );
    const m = o.espaco / 2 + 4;
    const [x0, y0, w, h] = [o.x - m, o.y - m, (o.colunas - 1) * o.espaco + 2 * m, (o.filas.length - 1) * o.espaco + 2 * m];
    return {
        id: o.id,
        nome: o.nome,
        cor: o.cor,
        assentos: lugares.length,
        forma: { tipo: "area", d: retangulo(x0, y0, w, h, 16) },
        lugares,
        rotulo: o.rotulo ?? { x: x0 + w / 2, y: y0 - 20 },
    };
}

/** Mesa redonda com as cadeiras em volta, numeradas a partir da de cima. */
function mesaRedonda(o: Base & { cx: number; cy: number; cadeiras: number }): SetorDoMapa {
    const r = 34;
    const lugares = Array.from({ length: o.cadeiras }, (_, j) => {
        const g = (2 * Math.PI * j) / o.cadeiras - Math.PI / 2;
        return { id: idDoAssento(o.id, "", j + 1), x: r1(o.cx + (r + 22) * Math.cos(g)), y: r1(o.cy + (r + 22) * Math.sin(g)), fila: "", numero: j + 1 };
    });
    return { id: o.id, nome: o.nome, cor: o.cor, assentos: lugares.length, forma: { tipo: "mesa-redonda", cx: o.cx, cy: o.cy, r }, lugares, rotulo: { x: o.cx, y: o.cy } };
}

/** Mesa comprida com cadeiras dos dois lados: a esquerda de cima para baixo, depois a direita. */
function mesaComprida(o: Base & { x: number; y: number; w: number; h: number; porLado: number }): SetorDoMapa {
    const lado = (x: number, comeco: number) =>
        Array.from({ length: o.porLado }, (_, j) => ({ id: idDoAssento(o.id, "", comeco + j), x, y: r1(o.y + (o.h * (j + 0.5)) / o.porLado), fila: "", numero: comeco + j }));
    const lugares = [...lado(o.x - 22, 1), ...lado(o.x + o.w + 22, o.porLado + 1)];
    return {
        id: o.id,
        nome: o.nome,
        cor: o.cor,
        assentos: lugares.length,
        forma: { tipo: "mesa-comprida", x: o.x, y: o.y, w: o.w, h: o.h },
        lugares,
        rotulo: { x: o.x + o.w / 2, y: o.y + o.h / 2 },
    };
}

/** Área de pé: só a capacidade, sem lugares. */
function dePe(o: Base & { pontos: [number, number][]; capacidade: number; rotulo: { x: number; y: number } }): SetorDoMapa {
    const d = `M${o.pontos.map(([x, y]) => `${x} ${y}`).join(" L")} Z`;
    return { id: o.id, nome: o.nome, cor: o.cor, assentos: o.capacidade, forma: { tipo: "area", d }, lugares: [], rotulo: o.rotulo };
}

const espelhar = (pontos: [number, number][], largura: number) => pontos.map(([x, y]) => [largura - x, y] as [number, number]);

const PISTA_ESQUERDA: [number, number][] = [
    [72, 446],
    [432, 663],
    [40, 663],
    [40, 500],
];

const ARENA: DesenhoDeMapa = {
    largura: 1400,
    altura: 950,
    palco: { nome: "Palco", forma: { tipo: "circulo", cx: 700, cy: 800, r: 125 } },
    setores: [
        leque({ id: "plateia-premium", nome: "Plateia premium", cor: "pink", cx: 700, cy: 800, raio: 270, passo: 42, filas: "ABCD", de: 215, ate: 325, espaco: 34, rotulo: { x: 700, y: 590 } }),
        leque({ id: "plateia", nome: "Plateia", cor: "purple", cx: 700, cy: 800, raio: 438, passo: 42, filas: "EFGHIJ", de: 215, ate: 325, espaco: 34, rotulo: { x: 700, y: 106 } }),
        dePe({ id: "pista-esquerda", nome: "Pista esquerda", cor: "blue", pontos: PISTA_ESQUERDA, capacidade: 600, rotulo: { x: 150, y: 600 } }),
        dePe({ id: "pista-direita", nome: "Pista direita", cor: "blue", pontos: espelhar(PISTA_ESQUERDA, 1400), capacidade: 600, rotulo: { x: 1250, y: 600 } }),
        mesaRedonda({ id: "mesa-1", nome: "Mesa 1", cor: "amber", cx: 130, cy: 790, cadeiras: 6 }),
        mesaRedonda({ id: "mesa-2", nome: "Mesa 2", cor: "amber", cx: 270, cy: 790, cadeiras: 6 }),
        fileiras({ id: "lateral-esquerda", nome: "Lateral esquerda", cor: "emerald", x: 400, y: 730, colunas: 4, filas: "ABCDE", espaco: 36 }),
        fileiras({ id: "lateral-direita", nome: "Lateral direita", cor: "emerald", x: 892, y: 730, colunas: 4, filas: "ABCDE", espaco: 36 }),
        mesaComprida({ id: "mesa-vip", nome: "Mesa VIP", cor: "orange", x: 1170, y: 700, w: 64, h: 200, porLado: 5 }),
    ],
};

const TEATRO: DesenhoDeMapa = {
    largura: 1400,
    altura: 860,
    palco: { nome: "Palco", forma: { tipo: "retangulo", x: 450, y: 40, w: 500, h: 100 } },
    setores: [
        leque({ id: "plateia", nome: "Plateia", cor: "purple", cx: 700, cy: -380, raio: 600, passo: 40, filas: "ABCDEF", de: 66, ate: 114, espaco: 34, rotulo: { x: 700, y: 172 } }),
        leque({ id: "plateia-superior", nome: "Plateia superior", cor: "indigo", cx: 700, cy: -380, raio: 860, passo: 40, filas: "GHIJ", de: 68, ate: 112, espaco: 34, rotulo: { x: 700, y: 648 } }),
        fileiras({ id: "frisas-esquerda", nome: "Frisas esquerda", cor: "pink", x: 150, y: 260, colunas: 2, filas: "ABCDEFG", espaco: 36 }),
        fileiras({ id: "frisas-direita", nome: "Frisas direita", cor: "pink", x: 1214, y: 260, colunas: 2, filas: "ABCDEFG", espaco: 36 }),
        mesaComprida({ id: "camarote-1", nome: "Camarote 1", cor: "amber", x: 130, y: 640, w: 60, h: 120, porLado: 3 }),
        mesaComprida({ id: "camarote-2", nome: "Camarote 2", cor: "amber", x: 1210, y: 640, w: 60, h: 120, porLado: 3 }),
        fileiras({ id: "balcao", nome: "Balcão", cor: "orange", x: 430, y: 730, colunas: 16, filas: "ABC", espaco: 36 }),
    ],
};

const ESTADIO: DesenhoDeMapa = {
    largura: 1400,
    altura: 920,
    palco: { nome: "Campo", campo: true, forma: { tipo: "retangulo", x: 430, y: 300, w: 540, h: 340 } },
    setores: [
        fileiras({ id: "norte", nome: "Setor norte", cor: "blue", x: 445, y: 80, colunas: 16, filas: "FEDCBA", espaco: 34 }),
        fileiras({ id: "sul", nome: "Setor sul", cor: "sky", x: 445, y: 690, colunas: 11, filas: "ABCDEF", espaco: 34, rotulo: { x: 615, y: 892 } }),
        fileiras({ id: "visitante", nome: "Visitante", cor: "orange", x: 853, y: 690, colunas: 4, filas: "ABCDEF", espaco: 34, rotulo: { x: 904, y: 892 } }),
        fileiras({ id: "oeste", nome: "Setor oeste", cor: "purple", x: 170, y: 320, colunas: 6, filas: "ABCDEFGHIJ", espaco: 34 }),
        fileiras({ id: "leste", nome: "Setor leste", cor: "indigo", x: 1060, y: 320, colunas: 6, filas: "ABCDEFGHIJ", espaco: 34 }),
        mesaRedonda({ id: "camarote-1", nome: "Camarote 1", cor: "fuchsia", cx: 220, cy: 170, cadeiras: 8 }),
        mesaRedonda({ id: "camarote-2", nome: "Camarote 2", cor: "fuchsia", cx: 1180, cy: 170, cadeiras: 8 }),
    ],
};

const DESENHOS: Record<string, DesenhoDeMapa> = { "mapa-arena-exemplo": ARENA, "mapa-teatro-exemplo": TEATRO, "mapa-estadio-exemplo": ESTADIO };

export const desenhoDoMapa = (mapaId: string): DesenhoDeMapa => DESENHOS[mapaId] ?? ARENA;
export const setoresDoMapa = (mapaId: string): SetorDoMapa[] => desenhoDoMapa(mapaId).setores;

/** Clique no setor: bloqueia ele inteiro (os assentos marcados um a um dão lugar ao setor) ou libera tudo dele. */
export function alternarSetor(bloqueados: string[], setorId: string): string[] {
    const semEle = bloqueados.filter((id) => id !== setorId && !id.startsWith(`${setorId}:`));
    return bloqueados.includes(setorId) ? semEle : [...semEle, setorId];
}

/**
 * Clique no assento: bloqueia ou libera só ele. Com o setor inteiro bloqueado, libera esse assento e mantém os outros;
 * com todos os assentos bloqueados um a um, vira o setor inteiro.
 */
export function alternarLugar(mapaId: string, bloqueados: string[], setorId: string, lugarId: string): string[] {
    const setor = setoresDoMapa(mapaId).find((s) => s.id === setorId);
    if (!setor) return bloqueados;
    if (bloqueados.includes(setorId)) return [...bloqueados.filter((id) => id !== setorId), ...setor.lugares.map((l) => l.id).filter((id) => id !== lugarId)];
    const nova = bloqueados.includes(lugarId) ? bloqueados.filter((id) => id !== lugarId) : [...bloqueados, lugarId];
    return setor.lugares.every((l) => nova.includes(l.id)) ? alternarSetor(nova, setorId) : nova;
}
export const assentosBloqueadosNoSetor = (setorId: string, bloqueados: string[]) => bloqueados.filter((id) => id.startsWith(`${setorId}:`)).length;

/** "Todos os setores", ou o que está fora de venda: "1 setor e 3 assentos bloqueados". */
export function resumoDosBloqueios(mapaId: string, bloqueados: string[]): string {
    const setores = setoresDoMapa(mapaId);
    const inteiros = setores.filter((s) => bloqueados.includes(s.id));
    const assentos = setores.filter((s) => !bloqueados.includes(s.id)).reduce((n, s) => n + assentosBloqueadosNoSetor(s.id, bloqueados), 0);
    if (!inteiros.length && !assentos) return "Todos os setores";
    const partes = [
        inteiros.length && `${inteiros.length} ${inteiros.length === 1 ? "setor" : "setores"}`,
        assentos && `${assentos} ${assentos === 1 ? "assento" : "assentos"}`,
    ].filter(Boolean);
    return `${partes.join(" e ")} ${inteiros.length + assentos === 1 ? "bloqueado" : "bloqueados"}`;
}

/** "Camarote B inteiro, 3 assentos da Pista". */
export function detalheDosBloqueios(mapaId: string, bloqueados: string[]): string {
    return setoresDoMapa(mapaId)
        .map((s) => {
            if (bloqueados.includes(s.id)) return `${s.nome} inteiro`;
            const n = assentosBloqueadosNoSetor(s.id, bloqueados);
            return n ? `${n} ${n === 1 ? "assento" : "assentos"} de ${s.nome}` : "";
        })
        .filter(Boolean)
        .join(", ");
}
