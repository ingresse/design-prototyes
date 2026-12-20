import { type ReactNode, useState } from "react";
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
    children,
}: {
    id?: string;
    rotulo: string;
    /** Na linha da ficha (EVT-222) o rótulo é o da linha, e o campo de dentro tem o seu `aria-label`. */
    ocultarRotulo?: boolean;
    texto: string;
    sugerindo: boolean;
    children: ReactNode;
}) {
    return (
        <div id={id} className="flex min-w-0 flex-col gap-1.5">
            {!ocultarRotulo && <Label>{rotulo}</Label>}
            <div className="relative rounded-lg">
                {children}
                <AnimatePresence>
                    {sugerindo && (
                        <motion.div
                            aria-hidden="true"
                            className="campo-sugerindo-esqueleto pointer-events-none absolute inset-0 overflow-hidden rounded-lg"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: emSegundos(DURACAO.base), ease: CURVA.entrada }}
                        >
                            <BrilhoNoCompasso />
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
function BrilhoNoCompasso() {
    const [atraso] = useState(() => -(Number(document.timeline?.currentTime ?? performance.now()) % VOLTA_DO_BRILHO_MS));
    return <span className="campo-sugerindo-brilho absolute inset-0 motion-reduce:hidden" style={{ animationDelay: `${atraso}ms` }} />;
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
