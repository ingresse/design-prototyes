import { memo, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { animate, useReducedMotion } from "motion/react";
import { Expand01, ZoomIn, ZoomOut } from "@untitledui/icons";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { cx } from "@/utils/cx";
import { RAIO_DO_LUGAR, alternarLugar, alternarSetor, desenhoDoMapa, type CorDoSetor, type DesenhoDeMapa, type SetorDoMapa } from "../data/setores-do-mapa";
import { CURVA, DURACAO, emSegundos } from "./movimento";

/*
 * O mapa de assentos desenhado (21/12/2026, pedido do Victor: "o mapa de assento, permita zoom e algo mais
 * interativo, além de usar mais cores; pense que dentro de um setor posso ter vários assentos e posso clicar no setor
 * ou no assento para bloquear"). Cada setor tem a sua cor da paleta utilitária do DS; os assentos ficam dentro dele.
 * Bloqueado, o setor e os assentos ficam cinza, com um X em cada assento e a pista hachurada.
 */

const CORES: Record<CorDoSetor, { lugar: string; area: string; pe: string; mesa: string; realce: string }> = {
    pink: {
        lugar: "fill-utility-pink-500 stroke-utility-pink-600",
        area: "fill-utility-pink-50 stroke-utility-pink-300",
        pe: "fill-utility-pink-200 stroke-utility-pink-500",
        mesa: "fill-utility-pink-200 stroke-utility-pink-400",
        realce: "stroke-utility-pink-500",
    },
    purple: {
        lugar: "fill-utility-purple-500 stroke-utility-purple-600",
        area: "fill-utility-purple-50 stroke-utility-purple-300",
        pe: "fill-utility-purple-200 stroke-utility-purple-500",
        mesa: "fill-utility-purple-200 stroke-utility-purple-400",
        realce: "stroke-utility-purple-500",
    },
    indigo: {
        lugar: "fill-utility-indigo-500 stroke-utility-indigo-600",
        area: "fill-utility-indigo-50 stroke-utility-indigo-300",
        pe: "fill-utility-indigo-200 stroke-utility-indigo-500",
        mesa: "fill-utility-indigo-200 stroke-utility-indigo-400",
        realce: "stroke-utility-indigo-500",
    },
    blue: {
        lugar: "fill-utility-blue-500 stroke-utility-blue-600",
        area: "fill-utility-blue-50 stroke-utility-blue-300",
        pe: "fill-utility-blue-200 stroke-utility-blue-500",
        mesa: "fill-utility-blue-200 stroke-utility-blue-400",
        realce: "stroke-utility-blue-500",
    },
    sky: {
        lugar: "fill-utility-sky-500 stroke-utility-sky-600",
        area: "fill-utility-sky-50 stroke-utility-sky-300",
        pe: "fill-utility-sky-200 stroke-utility-sky-500",
        mesa: "fill-utility-sky-200 stroke-utility-sky-400",
        realce: "stroke-utility-sky-500",
    },
    emerald: {
        lugar: "fill-utility-emerald-500 stroke-utility-emerald-600",
        area: "fill-utility-emerald-50 stroke-utility-emerald-300",
        pe: "fill-utility-emerald-200 stroke-utility-emerald-500",
        mesa: "fill-utility-emerald-200 stroke-utility-emerald-400",
        realce: "stroke-utility-emerald-500",
    },
    amber: {
        lugar: "fill-utility-amber-500 stroke-utility-amber-600",
        area: "fill-utility-amber-50 stroke-utility-amber-300",
        pe: "fill-utility-amber-200 stroke-utility-amber-500",
        mesa: "fill-utility-amber-200 stroke-utility-amber-400",
        realce: "stroke-utility-amber-500",
    },
    orange: {
        lugar: "fill-utility-orange-500 stroke-utility-orange-600",
        area: "fill-utility-orange-50 stroke-utility-orange-300",
        pe: "fill-utility-orange-200 stroke-utility-orange-500",
        mesa: "fill-utility-orange-200 stroke-utility-orange-400",
        realce: "stroke-utility-orange-500",
    },
    fuchsia: {
        lugar: "fill-utility-fuchsia-500 stroke-utility-fuchsia-600",
        area: "fill-utility-fuchsia-50 stroke-utility-fuchsia-300",
        pe: "fill-utility-fuchsia-200 stroke-utility-fuchsia-500",
        mesa: "fill-utility-fuchsia-200 stroke-utility-fuchsia-400",
        realce: "stroke-utility-fuchsia-500",
    },
};

const TRANSICAO = "transition-colors duration-150 ease-linear";

type Sobre = { setor: string; lugar?: string } | null;

/**
 * O que vai dentro do SVG: o palco, os setores com os assentos e os rótulos. `k` é quantos pixels vale uma unidade do
 * desenho: os rótulos e os números ficam sempre com 14 px, e os números só aparecem quando o assento cabe o número.
 */
const Desenho = memo(function Desenho({
    mapa,
    bloqueados,
    k,
    miniatura,
    sobre = null,
    hachura,
    onTeclaNoSetor,
}: {
    mapa: DesenhoDeMapa;
    bloqueados: string[];
    k: number;
    miniatura?: boolean;
    sobre?: Sobre;
    hachura: string;
    onTeclaNoSetor?: (setorId: string) => void;
}) {
    const fonte = 14 / k;
    const comNumeros = !miniatura && k >= 1.08;
    const { palco } = mapa;
    const corDoPalco = palco.campo ? "fill-utility-green-100 stroke-utility-green-400" : "fill-bg-quaternary stroke-border-primary";
    const centroDoPalco =
        palco.forma.tipo === "circulo" ? { x: palco.forma.cx, y: palco.forma.cy } : { x: palco.forma.x + palco.forma.w / 2, y: palco.forma.y + palco.forma.h / 2 };

    return (
        <>
            <defs>
                <pattern id={hachura} patternUnits="userSpaceOnUse" width={14} height={14} patternTransform="rotate(45)">
                    <rect width={14} height={14} className="fill-bg-tertiary" />
                    <line x1={0} y1={0} x2={0} y2={14} strokeWidth={4} className="stroke-fg-quaternary/40" />
                </pattern>
            </defs>
            {palco.forma.tipo === "circulo" ? (
                <circle cx={palco.forma.cx} cy={palco.forma.cy} r={palco.forma.r} strokeWidth={2} className={corDoPalco} />
            ) : (
                <rect x={palco.forma.x} y={palco.forma.y} width={palco.forma.w} height={palco.forma.h} rx={palco.campo ? 8 : 24} strokeWidth={2} className={corDoPalco} />
            )}
            {!miniatura && (
                <text x={centroDoPalco.x} y={centroDoPalco.y} textAnchor="middle" dominantBaseline="central" fontSize={16 / k} className="pointer-events-none fill-fg-secondary font-semibold">
                    {palco.nome}
                </text>
            )}
            {mapa.setores.map((s) => (
                <Setor key={s.id} setor={s} bloqueados={bloqueados} k={k} miniatura={miniatura} sobre={sobre} hachura={hachura} comNumeros={comNumeros} onTecla={onTeclaNoSetor} />
            ))}
            {!miniatura &&
                mapa.setores.map((s) => {
                    const inteiro = bloqueados.includes(s.id);
                    const soAlguns = inteiro ? 0 : bloqueados.filter((id) => id.startsWith(`${s.id}:`)).length;
                    const estado = inteiro ? "Bloqueado" : soAlguns ? `${soAlguns} ${soAlguns === 1 ? "bloqueado" : "bloqueados"}` : "";
                    return (
                        <text
                            key={s.id}
                            x={s.rotulo.x}
                            y={s.rotulo.y}
                            textAnchor="middle"
                            dominantBaseline="central"
                            fontSize={fonte}
                            paintOrder="stroke"
                            strokeWidth={5 / k}
                            strokeLinejoin="round"
                            className="pointer-events-none fill-fg-primary stroke-bg-secondary font-semibold"
                        >
                            {s.nome}
                            {estado && (
                                <tspan x={s.rotulo.x} dy="1.25em" className="fill-fg-tertiary font-medium">
                                    {estado}
                                </tspan>
                            )}
                        </text>
                    );
                })}
        </>
    );
});

function Setor({
    setor: s,
    bloqueados,
    k,
    miniatura,
    sobre,
    hachura,
    comNumeros,
    onTecla,
}: {
    setor: SetorDoMapa;
    bloqueados: string[];
    k: number;
    miniatura?: boolean;
    sobre: Sobre;
    hachura: string;
    comNumeros: boolean;
    onTecla?: (setorId: string) => void;
}) {
    const inteiro = bloqueados.includes(s.id);
    const realcado = sobre?.setor === s.id;
    const c = CORES[s.cor];
    const dePe = s.lugares.length === 0;
    const foco = "group-focus-visible/setor:stroke-fg-brand-primary";

    let area;
    if (s.forma.tipo === "area") {
        area = (
            <path
                d={s.forma.d}
                strokeWidth={dePe ? (realcado ? 7 : 4) : realcado ? 3.5 : 2}
                strokeLinejoin="round"
                strokeDasharray={inteiro ? "10 8" : undefined}
                fill={inteiro && dePe ? `url(#${hachura})` : undefined}
                className={cx(
                    TRANSICAO,
                    foco,
                    inteiro ? (dePe ? "stroke-fg-quaternary" : "fill-bg-tertiary stroke-fg-quaternary") : dePe ? c.pe : c.area,
                    realcado && !inteiro && c.realce,
                )}
            />
        );
    } else {
        const cor = cx(TRANSICAO, foco, inteiro ? "fill-bg-tertiary stroke-fg-quaternary" : c.mesa, realcado && !inteiro && c.realce);
        area =
            s.forma.tipo === "mesa-redonda" ? (
                <circle cx={s.forma.cx} cy={s.forma.cy} r={s.forma.r} strokeWidth={realcado ? 3.5 : 2} className={cor} />
            ) : (
                <rect x={s.forma.x} y={s.forma.y} width={s.forma.w} height={s.forma.h} rx={10} strokeWidth={realcado ? 3.5 : 2} className={cor} />
            );
    }

    const lugares = s.lugares.map((l) => {
        const fora = inteiro || bloqueados.includes(l.id);
        const emFoco = sobre?.lugar === l.id;
        const m = RAIO_DO_LUGAR * 0.42;
        return (
            <g key={l.id} data-lugar={miniatura ? undefined : l.id}>
                <circle
                    cx={l.x}
                    cy={l.y}
                    r={RAIO_DO_LUGAR}
                    strokeWidth={emFoco ? 3 : 1.5}
                    className={cx(TRANSICAO, fora ? "fill-bg-quaternary stroke-border-primary" : c.lugar, emFoco && "stroke-fg-primary")}
                />
                {fora && !miniatura ? (
                    <path
                        d={`M${l.x - m} ${l.y - m}L${l.x + m} ${l.y + m}M${l.x + m} ${l.y - m}L${l.x - m} ${l.y + m}`}
                        strokeWidth={2.5}
                        strokeLinecap="round"
                        className="pointer-events-none stroke-fg-quaternary"
                    />
                ) : (
                    comNumeros && (
                        <text x={l.x} y={l.y} textAnchor="middle" dominantBaseline="central" fontSize={Math.min(13, 14 / k)} className="pointer-events-none fill-white font-semibold">
                            {l.numero}
                        </text>
                    )
                )}
            </g>
        );
    });

    if (miniatura || !onTecla) {
        return (
            <g>
                {area}
                {lugares}
            </g>
        );
    }
    return (
        <g
            data-setor={s.id}
            role="button"
            tabIndex={0}
            aria-pressed={inteiro}
            aria-label={`${s.nome}, ${s.assentos.toLocaleString("pt-BR")} ${dePe ? "pessoas" : "lugares"}${inteiro ? ", bloqueado" : ""}`}
            className="group/setor cursor-pointer outline-hidden"
            onKeyDown={(e) => {
                if (e.key !== "Enter" && e.key !== " ") return;
                e.preventDefault();
                onTecla(s.id);
            }}
        >
            {area}
            {lugares}
        </g>
    );
}

/** O mapa parado, sem rótulos: a miniatura da lista de mapas e do campo do formulário. */
export function DesenhoDoMapa({ mapaId, bloqueados = [], className }: { mapaId: string; bloqueados?: string[]; miniatura?: boolean; className?: string }) {
    const mapa = desenhoDoMapa(mapaId);
    const hachura = `hachura-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
    return (
        <svg viewBox={`0 0 ${mapa.largura} ${mapa.altura}`} className={cx("h-auto w-full", className)} role="img" aria-label="Mapa de assentos">
            <Desenho mapa={mapa} bloqueados={bloqueados} k={1} miniatura hachura={hachura} />
        </svg>
    );
}

type Vista = { x: number; y: number; w: number; h: number };

/**
 * O mapa interativo do bloqueio. Clicar num setor (na área, fora dos assentos) bloqueia ele inteiro; clicar num
 * assento bloqueia só ele. A roda do mouse ou o pinça do trackpad aproximam no ponto do cursor, arrastar move o mapa
 * e os botões do canto aproximam, afastam e voltam ao mapa inteiro. Passando o mouse, uma etiqueta diz o que é e o
 * que o clique faz. Pelo teclado, Tab passa pelos setores e Enter bloqueia ou libera.
 */
export function MapaDeAssentos({
    mapaId,
    bloqueados,
    onChange,
    encher = false,
    className,
}: {
    mapaId: string;
    bloqueados: string[];
    onChange: (b: string[]) => void;
    /** Ocupa a altura livre de quem o contém, em vez de ter a proporção do desenho. */
    encher?: boolean;
    className?: string;
}) {
    const mapa = useMemo(() => desenhoDoMapa(mapaId), [mapaId]);
    const inteiro = useMemo<Vista>(() => ({ x: 0, y: 0, w: mapa.largura, h: mapa.altura }), [mapa]);
    const menor = mapa.largura / 6;
    const [vista, setVista] = useState<Vista>(inteiro);
    const vistaAtual = useRef(vista);
    vistaAtual.current = vista;
    const [tamanho, setTamanho] = useState({ w: 0, h: 0 });
    const [sobre, setSobre] = useState<Sobre>(null);
    const [arrastando, setArrastando] = useState(false);
    const caixa = useRef<HTMLDivElement>(null);
    const svg = useRef<SVGSVGElement>(null);
    const balao = useRef<HTMLDivElement>(null);
    const arrasto = useRef<{ x: number; y: number; vista: Vista; k: number; id: number; ativo: boolean } | null>(null);
    const arrastou = useRef(false);
    const animacao = useRef<{ stop: () => void } | null>(null);
    const reduzir = useReducedMotion();
    const hachura = `hachura-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

    useEffect(() => setVista(inteiro), [inteiro]);
    useEffect(() => {
        const el = caixa.current;
        if (!el) return;
        const observador = new ResizeObserver(([e]) => setTamanho({ w: e.contentRect.width, h: e.contentRect.height }));
        observador.observe(el);
        return () => observador.disconnect();
    }, []);

    const k = tamanho.w && tamanho.h ? Math.min(tamanho.w / vista.w, tamanho.h / vista.h) : 0.5;

    // O centro da vista não sai do mapa; afastado ao máximo, o mapa inteiro volta ao meio.
    const limitar = useCallback(
        (v: Vista): Vista => {
            if (v.w >= mapa.largura - 0.5) return inteiro;
            const centro = { x: Math.min(mapa.largura, Math.max(0, v.x + v.w / 2)), y: Math.min(mapa.altura, Math.max(0, v.y + v.h / 2)) };
            return { x: centro.x - v.w / 2, y: centro.y - v.h / 2, w: v.w, h: v.h };
        },
        [mapa, inteiro],
    );
    const aproximar = useCallback(
        (v: Vista, fator: number, p: { x: number; y: number }): Vista => {
            const w = Math.min(mapa.largura, Math.max(menor, v.w / fator));
            const f = v.w / w;
            return limitar({ x: p.x - (p.x - v.x) / f, y: p.y - (p.y - v.y) / f, w, h: v.h / f });
        },
        [mapa, menor, limitar],
    );
    const noMapa = (x: number, y: number) => {
        const m = svg.current?.getScreenCTM();
        if (!m) return { x: mapa.largura / 2, y: mapa.altura / 2 };
        const p = new DOMPoint(x, y).matrixTransform(m.inverse());
        return { x: p.x, y: p.y };
    };

    useEffect(() => {
        const el = caixa.current;
        if (!el) return;
        const roda = (e: WheelEvent) => {
            e.preventDefault();
            animacao.current?.stop();
            const p = noMapa(e.clientX, e.clientY);
            const passo = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
            setVista((v) => aproximar(v, Math.exp(-passo * (e.ctrlKey ? 0.01 : 0.002)), p));
        };
        el.addEventListener("wheel", roda, { passive: false });
        return () => el.removeEventListener("wheel", roda);
    }, [aproximar]); // eslint-disable-line react-hooks/exhaustive-deps

    const irPara = (alvo: Vista) => {
        animacao.current?.stop();
        if (reduzir) return setVista(alvo);
        const de = vistaAtual.current;
        animacao.current = animate(0, 1, {
            duration: emSegundos(DURACAO.base),
            ease: CURVA.entrada,
            onUpdate: (t) => setVista({ x: de.x + (alvo.x - de.x) * t, y: de.y + (alvo.y - de.y) * t, w: de.w + (alvo.w - de.w) * t, h: de.h + (alvo.h - de.h) * t }),
        });
    };
    const centro = () => ({ x: vistaAtual.current.x + vistaAtual.current.w / 2, y: vistaAtual.current.y + vistaAtual.current.h / 2 });

    const alvoDo = (el: EventTarget | null): Sobre => {
        const alvo = (el as Element | null)?.closest?.("[data-lugar],[data-setor]");
        const setor = alvo?.closest("[data-setor]")?.getAttribute("data-setor");
        return setor ? { setor, lugar: alvo?.getAttribute("data-lugar") ?? undefined } : null;
    };

    // A etiqueta do que está sob o mouse: o nome, os lugares e o que o clique faz.
    const etiqueta = (() => {
        if (!sobre || arrastando) return null;
        const s = mapa.setores.find((x) => x.id === sobre.setor);
        if (!s) return null;
        const setorFora = bloqueados.includes(s.id);
        if (sobre.lugar) {
            const l = s.lugares.find((x) => x.id === sobre.lugar);
            if (!l) return null;
            const fora = setorFora || bloqueados.includes(l.id);
            return {
                nome: l.fila ? `${s.nome}, fila ${l.fila}, assento ${l.numero}` : `${s.nome}, cadeira ${l.numero}`,
                acao: fora ? "Clique para liberar este assento" : "Clique para bloquear este assento",
            };
        }
        const dePe = s.lugares.length === 0;
        return {
            nome: `${s.nome}, ${s.assentos.toLocaleString("pt-BR")} ${dePe ? "pessoas" : "lugares"}`,
            acao: setorFora ? "Clique para liberar o setor" : dePe ? "Clique para bloquear o setor" : "Clique para bloquear o setor inteiro",
        };
    })();

    const afastado = vista.w >= mapa.largura - 0.5;
    const teclaNoSetor = useCallback((id: string) => onChange(alternarSetor(bloqueados, id)), [bloqueados, onChange]);

    // A etiqueta acompanha o mouse, do lado que couber, sem passar por cima do que está embaixo do cursor.
    const posicionarBalao = (clientX: number, clientY: number) => {
        const el = balao.current;
        const c = caixa.current?.getBoundingClientRect();
        if (!el || !c) return;
        const [x, y] = [clientX - c.left, clientY - c.top];
        let px = x + 16;
        if (px + el.offsetWidth > c.width - 8) px = x - 16 - el.offsetWidth;
        let py = y + 20;
        if (py + el.offsetHeight > c.height - 8) py = y - 14 - el.offsetHeight;
        el.style.transform = `translate(${Math.max(8, px)}px, ${Math.max(8, py)}px)`;
    };

    return (
        <div
            ref={caixa}
            className={cx("relative w-full overflow-hidden rounded-xl bg-secondary ring-1 ring-secondary ring-inset", encher ? "min-h-80 flex-1" : "max-h-[70vh]", className)}
            style={encher ? undefined : { aspectRatio: `${mapa.largura} / ${mapa.altura}` }}
        >
            <svg
                ref={svg}
                viewBox={`${vista.x} ${vista.y} ${vista.w} ${vista.h}`}
                className={cx("size-full touch-none select-none", afastado ? "cursor-default" : "cursor-grab", arrastando && "cursor-grabbing [&_*]:cursor-grabbing")}
                role="group"
                aria-label="Mapa de assentos. Clique num setor ou num assento para bloquear."
                onPointerDown={(e) => {
                    if (e.button !== 0) return;
                    animacao.current?.stop();
                    arrasto.current = { x: e.clientX, y: e.clientY, vista: vistaAtual.current, k, id: e.pointerId, ativo: false };
                    arrastou.current = false;
                }}
                onPointerMove={(e) => {
                    const a = arrasto.current;
                    if (a) {
                        const dx = e.clientX - a.x;
                        const dy = e.clientY - a.y;
                        if (!a.ativo && Math.hypot(dx, dy) > 4) {
                            a.ativo = true;
                            arrastou.current = true;
                            svg.current?.setPointerCapture(a.id);
                            setArrastando(true);
                        }
                        if (a.ativo) {
                            setVista(limitar({ ...a.vista, x: a.vista.x - dx / a.k, y: a.vista.y - dy / a.k }));
                            return;
                        }
                    }
                    const novo = alvoDo(e.target);
                    setSobre((s) => (s?.setor === novo?.setor && s?.lugar === novo?.lugar ? s : novo));
                    posicionarBalao(e.clientX, e.clientY);
                }}
                onPointerUp={() => {
                    arrasto.current = null;
                    setArrastando(false);
                }}
                onPointerCancel={() => {
                    arrasto.current = null;
                    setArrastando(false);
                }}
                onPointerLeave={() => setSobre(null)}
                onClick={(e) => {
                    if (arrastou.current) {
                        arrastou.current = false;
                        return;
                    }
                    const alvo = alvoDo(e.target);
                    if (!alvo) return;
                    onChange(alvo.lugar ? alternarLugar(mapaId, bloqueados, alvo.setor, alvo.lugar) : alternarSetor(bloqueados, alvo.setor));
                }}
            >
                <Desenho mapa={mapa} bloqueados={bloqueados} k={k} sobre={sobre} hachura={hachura} onTeclaNoSetor={teclaNoSetor} />
            </svg>

            <div className="absolute top-3 right-3 flex flex-col gap-0.5 rounded-lg bg-primary p-1 shadow-xs ring-1 ring-secondary">
                <ButtonUtility icon={ZoomIn} color="tertiary" size="sm" tooltip="Aproximar" tooltipPlacement="left" isDisabled={vista.w <= menor + 0.5} onClick={() => irPara(aproximar(vistaAtual.current, 1.8, centro()))} />
                <ButtonUtility icon={ZoomOut} color="tertiary" size="sm" tooltip="Afastar" tooltipPlacement="left" isDisabled={afastado} onClick={() => irPara(aproximar(vistaAtual.current, 1 / 1.8, centro()))} />
                <ButtonUtility icon={Expand01} color="tertiary" size="sm" tooltip="Ver o mapa inteiro" tooltipPlacement="left" isDisabled={afastado} onClick={() => irPara(inteiro)} />
            </div>

            <div
                ref={balao}
                aria-live="polite"
                className={cx(
                    "pointer-events-none absolute top-0 left-0 flex max-w-72 flex-col rounded-lg bg-primary px-3 py-2 shadow-lg ring-1 ring-secondary_alt transition-opacity duration-150 ease-linear",
                    etiqueta ? "opacity-100" : "opacity-0",
                )}
            >
                {etiqueta && (
                    <>
                        <span className="text-sm font-semibold text-primary">{etiqueta.nome}</span>
                        <span className="text-sm text-tertiary">{etiqueta.acao}</span>
                    </>
                )}
            </div>
        </div>
    );
}

// O desenho de antes (placeholder de setores em grade), comentado desde 21/12/2026: o mapa desenhado acima o substituiu.
// A pendência está em "Em aberto" no rules.md de eventos.
// import { cx } from "@/utils/cx";
// import { assentosBloqueadosNoSetor, setoresDoMapa } from "../data/setores-do-mapa";
//
// /**
//  * O desenho de um mapa de assentos, como placeholder do editor de verdade (21/12/2026, pedido do Victor: "pode fazer um
//  * placeholder com setor selecionável para o teste"). O palco em cima e os setores em grade embaixo. Com `onSelecionar`,
//  * cada setor é um botão; bloqueado, fica apagado e tracejado; o escolhido ganha o contorno forte.
//  */
// export function DesenhoDoMapa({
//     mapaId,
//     bloqueados = [],
//     selecionado = null,
//     onSelecionar,
//     miniatura = false,
//     className,
// }: {
//     mapaId: string;
//     bloqueados?: string[];
//     selecionado?: string | null;
//     onSelecionar?: (setorId: string) => void;
//     miniatura?: boolean;
//     className?: string;
// }) {
//     const setores = setoresDoMapa(mapaId);
//     const colunas = setores.length <= 4 ? 2 : 3;
//     const linhas = Math.ceil(setores.length / colunas);
//     const [x0, y0, largura, altura, vao] = [40, 120, 520, 250, 14];
//     const w = (largura - vao * (colunas - 1)) / colunas;
//     const h = (altura - vao * (linhas - 1)) / linhas;
//
//     return (
//         <svg viewBox="0 0 600 400" className={cx("h-auto w-full", className)} role={onSelecionar ? "group" : "img"} aria-label={onSelecionar ? "Setores do mapa" : "Mapa de assentos"}>
//             <rect x={180} y={28} width={240} height={64} rx={32} className="fill-bg-quaternary" />
//             {!miniatura && (
//                 <text x={300} y={66} textAnchor="middle" className="fill-fg-secondary text-sm font-semibold">
//                     Palco
//                 </text>
//             )}
//             {setores.map((s, i) => {
//                 const x = x0 + (i % colunas) * (w + vao);
//                 const y = y0 + Math.floor(i / colunas) * (h + vao);
//                 const bloqueado = bloqueados.includes(s.id);
//                 const escolhido = selecionado === s.id;
//                 const desenho = (
//                     <>
//                         <rect
//                             x={x}
//                             y={y}
//                             width={w}
//                             height={h}
//                             rx={12}
//                             strokeWidth={escolhido ? 3 : 1.5}
//                             strokeDasharray={bloqueado ? "6 5" : undefined}
//                             className={cx(
//                                 "transition-colors duration-100 ease-linear",
//                                 bloqueado ? "fill-bg-tertiary stroke-fg-quaternary" : "fill-bg-brand-secondary stroke-fg-brand-secondary",
//                                 escolhido && "stroke-fg-primary",
//                                 onSelecionar && "group-hover:opacity-80",
//                             )}
//                         />
//                         {!miniatura && (
//                             <>
//                                 <text x={x + w / 2} y={y + h / 2 - 2} textAnchor="middle" className={cx("text-sm font-semibold", bloqueado ? "fill-fg-quaternary" : "fill-fg-primary")}>
//                                     {s.nome}
//                                 </text>
//                                 <text x={x + w / 2} y={y + h / 2 + 18} textAnchor="middle" className="fill-fg-tertiary text-sm">
//                                     {bloqueado
//                                         ? "Bloqueado"
//                                         : assentosBloqueadosNoSetor(s.id, bloqueados)
//                                           ? `${assentosBloqueadosNoSetor(s.id, bloqueados)} ${assentosBloqueadosNoSetor(s.id, bloqueados) === 1 ? "assento bloqueado" : "assentos bloqueados"}`
//                                           : `${s.assentos.toLocaleString("pt-BR")} lugares`}
//                                 </text>
//                             </>
//                         )}
//                     </>
//                 );
//                 return onSelecionar ? (
//                     <g
//                         key={s.id}
//                         role="button"
//                         tabIndex={0}
//                         aria-pressed={escolhido}
//                         aria-label={`${s.nome}${bloqueado ? ", bloqueado nesta sessão" : ""}`}
//                         className="group cursor-pointer outline-hidden focus-visible:[&>rect]:stroke-fg-brand-primary"
//                         onClick={() => onSelecionar(s.id)}
//                         onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onSelecionar(s.id))}
//                     >
//                         {desenho}
//                     </g>
//                 ) : (
//                     <g key={s.id}>{desenho}</g>
//                 );
//             })}
//         </svg>
//     );
// }
