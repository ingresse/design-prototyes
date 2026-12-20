import { type ReactNode, type RefObject, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Label } from "@/components/base/input/label";
import { cx } from "@/utils/cx";
import "./campo-sugerindo.css";
import { CURVA, DURACAO, emSegundos } from "./movimento";

/**
 * Fora de uso desde 20/12/2026: o skeleton por cima do campo tomou o lugar da borda que anda (`BordaQueAnda`,
 * logo abaixo). Os dois traços que andam no contorno, cada um em quatro camadas que afinam (EVT-189). O traço some
 * nas pontas em vez de acabar seco: a camada mais larga quase transparente, as de cima mais curtas e
 * mais opacas, todas centradas no mesmo ponto. Período de 50 (dois traços na volta, pathLength 100);
 * cada camada é "nada, recuo, traço, resto" para ficar centrada em 11, o meio do traço mais largo.
 */
const CAMADAS = [
    { traco: "[stroke-dasharray:22_28]", opacidade: "[opacity:0.22]" },
    { traco: "[stroke-dasharray:0_3_16_31]", opacidade: "[opacity:0.45]" },
    { traco: "[stroke-dasharray:0_6_10_34]", opacidade: "[opacity:0.7]" },
    { traco: "[stroke-dasharray:0_9_4_37]", opacidade: "[opacity:1]" },
];

/**
 * O campo, coberto por um skeleton enquanto a leitura automática o preenche (20/12/2026, pedido do Victor: "no
 * lugar da borda, conseguimos fazer um efeito semelhante a um skeleton por cima do campo?"). Antes era a borda que
 * anda (EVT-189), como no Backstage, e ela fica no arquivo como `BordaQueAnda`.
 *
 * O skeleton tem o formato do campo (a caixa, sem o rótulo) e o cobre inteiro: quem olha vê que ali vem conteúdo,
 * não um campo vazio para preencher. Um brilho atravessa da esquerda para a direita; com "reduzir movimento" o
 * bloco fica parado. Entra e sai em fade, e ao sair revela o campo já preenchido. O texto do que está sendo
 * procurado segue para quem ouve a tela (o `status`), e o campo de baixo vem bloqueado e com `aria-label`.
 */
export function CampoSugerindo({
    id,
    rotulo,
    ocultarRotulo = false,
    texto,
    sugerindo,
    linhasDe,
    children,
}: {
    id?: string;
    rotulo: string;
    /** Na linha da ficha (EVT-222) o rótulo é o da linha, e o campo de dentro tem o seu `aria-label`. */
    ocultarRotulo?: boolean;
    texto: string;
    sugerindo: boolean;
    /**
     * Seletor dos itens de um campo que quebra em linhas (as pílulas da categoria). Com ele, o skeleton cobre cada
     * linha de itens, do primeiro ao último, e não a caixa inteira: a sobra à direita da última pílula fica de fora
     * (20/12/2026, pedido do Victor: "no caso da categoria o efeito pegue linha por linha para não cobrir partes sem
     * categorias").
     */
    linhasDe?: string;
    children: ReactNode;
}) {
    const caixa = useRef<HTMLDivElement>(null);
    const { linhas, largura } = useLinhas(caixa, linhasDe, sugerindo);
    return (
        <div id={id} className="flex min-w-0 flex-col gap-1.5">
            {!ocultarRotulo && <Label>{rotulo}</Label>}
            <div ref={caixa} className="relative rounded-lg">
                {children}
                <AnimatePresence>
                    {sugerindo && (
                        <motion.div
                            aria-hidden="true"
                            className={cx(
                                "pointer-events-none absolute inset-0",
                                !linhasDe && "campo-sugerindo-esqueleto overflow-hidden rounded-lg",
                            )}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: emSegundos(DURACAO.base), ease: CURVA.entrada }}
                        >
                            {linhasDe ? (
                                linhas.map((l) => (
                                    <div
                                        key={l.y}
                                        className="campo-sugerindo-esqueleto absolute overflow-hidden rounded-lg"
                                        style={{ left: l.x, top: l.y, width: l.largura, height: l.altura }}
                                    >
                                        {/* O brilho anda na largura do campo inteiro, não na da linha: assim ele passa
                                            pelas linhas e pelos outros campos no mesmo lugar. */}
                                        <BrilhoNoCompasso inicio={-l.x} largura={largura} />
                                    </div>
                                ))
                            ) : (
                                <BrilhoNoCompasso />
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
                {/* A borda que anda, até 20/12/2026: <BordaQueAnda visivel={sugerindo} /> */}
            </div>
            {/* O placeholder de um campo bloqueado não é lido: a mesma frase vai para quem ouve a tela. */}
            <span className="sr-only" role="status">
                {sugerindo ? texto : ""}
            </span>
        </div>
    );
}

/** A volta do brilho, a mesma do `campo-sugerindo.css`. */
const VOLTA_DO_BRILHO_MS = 1600;

/**
 * A faixa de brilho do skeleton, no compasso das outras: cada campo nasce num quadro diferente, e cada brilho
 * andava na sua hora. Com o atraso negativo contado do relógio da página, todos passam juntos, como uma luz só
 * atravessando o formulário.
 */
function BrilhoNoCompasso({ inicio, largura }: { inicio?: number; largura?: number }) {
    const [atraso] = useState(() => -(Number(document.timeline?.currentTime ?? performance.now()) % VOLTA_DO_BRILHO_MS));
    const naLinha = largura !== undefined;
    return (
        <span
            className={cx("campo-sugerindo-brilho absolute motion-reduce:hidden", naLinha ? "inset-y-0" : "inset-0")}
            style={{ animationDelay: `${atraso}ms`, ...(naLinha ? { left: inicio, width: largura } : {}) }}
        />
    );
}

interface Linha {
    x: number;
    y: number;
    largura: number;
    altura: number;
}

/**
 * As linhas dos itens dentro da caixa, medidas enquanto o skeleton está à vista: os itens com o mesmo topo são uma
 * linha, do primeiro ao último. Mede de novo quando a caixa muda de largura (as pílulas quebram em outro lugar).
 */
function useLinhas(caixa: RefObject<HTMLDivElement | null>, seletor: string | undefined, ativo: boolean) {
    const [medida, setMedida] = useState<{ linhas: Linha[]; largura: number }>({ linhas: [], largura: 0 });
    useLayoutEffect(() => {
        const raiz = caixa.current;
        if (!seletor || !ativo || !raiz) return;
        const medir = () => {
            const base = raiz.getBoundingClientRect();
            const porTopo = new Map<number, Linha>();
            for (const item of raiz.querySelectorAll<HTMLElement>(seletor)) {
                const r = item.getBoundingClientRect();
                const y = Math.round(r.top - base.top);
                const x = r.left - base.left;
                const fim = r.right - base.left;
                const linha = porTopo.get(y);
                if (!linha) {
                    porTopo.set(y, { x, y, largura: fim - x, altura: r.height });
                    continue;
                }
                const comeco = Math.min(linha.x, x);
                linha.largura = Math.max(linha.x + linha.largura, fim) - comeco;
                linha.x = comeco;
                linha.altura = Math.max(linha.altura, r.height);
            }
            setMedida({ linhas: [...porTopo.values()], largura: base.width });
        };
        medir();
        const observador = new ResizeObserver(medir);
        observador.observe(raiz);
        return () => observador.disconnect();
    }, [caixa, seletor, ativo]);
    return medida;
}

/** A borda que anda no contorno do campo (EVT-189), trocada pelo skeleton em 20/12/2026. Sem uso. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function BordaQueAnda({ visivel }: { visivel: boolean }) {
    return (
        <>
            {/* Acende e apaga em fade; o traço já está andando quando aparece. `overflow-hidden` corta a metade
                de fora do contorno (2 px centrados na linha viram 1 px, a espessura da borda que ele cobre). */}
            <AnimatePresence>
                {visivel && (
                    <motion.svg
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 size-full overflow-hidden rounded-lg"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        // No compasso da criação (EVT-214); antes, 450 ms.
                        transition={{ duration: emSegundos(DURACAO.base), ease: CURVA.entrada }}
                    >
                        {CAMADAS.map((c) => (
                            <rect
                                key={c.traco}
                                width="100%"
                                height="100%"
                                pathLength={100}
                                className={cx(
                                    "fill-none stroke-[var(--color-bg-brand-solid)] [stroke-width:2] [stroke-linecap:round] [rx:var(--radius-lg)]",
                                    "animate-[campo-sugerindo_1.8s_linear_infinite] motion-reduce:animate-none",
                                    c.traco,
                                    c.opacidade,
                                )}
                            />
                        ))}
                    </motion.svg>
                )}
            </AnimatePresence>
        </>
    );
}
