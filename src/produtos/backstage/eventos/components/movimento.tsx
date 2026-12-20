import type { ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion, type Transition } from "motion/react";
import { cx } from "@/utils/cx";

/*
 * O movimento da criação de evento (EVT-214, pedido do Victor em 20/12/2026: "as animações e transições muito
 * suaves"). Uma linguagem só para a tela inteira, em vez das doze durações e seis curvas que ela juntou com o
 * tempo (UI-VIS-008 e a regra da marca: não misturar linguagens de animação na mesma peça).
 *
 * - Três durações: rápida (o que sai, o que só muda de cor), base (o que entra) e troca (a única mudança de cena,
 *   a abertura virando cartão).
 * - Duas curvas: a entrada começa rápida e assenta devagar (ease-out); a saída começa devagar e some rápido
 *   (ease-in), para o que vai embora não disputar o olhar com o que chega.
 * - A troca anda numa mola escrita em CSS (`linear()`, nativo do navegador, sem biblioteca), com amortecimento
 *   0,9: ela chega e assenta sem quique visível (a passada máxima é de 0,15%).
 *
 * Referências do Pinterest: a troca de tela do Family (uma peça viaja entre os estados enquanto o resto se
 * coordena), o cartão que vira tela do Trackables e as primitivas em câmera lenta com mola.
 *
 * O Surgir daqui é o da fundação (`@/components/foundations/transicao`), que o protótipo não pode mexer, com a
 * coreografia separada: a altura abre e o conteúdo entra depois, subindo 8 px; na saída o conteúdo some primeiro
 * e a altura fecha depois, mais rápido do que abriu. Com "reduzir movimento", nada se move: a altura muda na hora
 * e o conteúdo só aparece ou some num fade curto.
 */

/** Durações, em ms. A troca era de 500 ms; desde a critique de 20/12/2026 é 400, mais perto da faixa de 150 a 250
 * das transições de interface sem perder a viagem das peças. Antes:
 * export const DURACAO = { rapida: 150, base: 240, troca: 500 } as const; */
export const DURACAO = { rapida: 150, base: 240, troca: 400 } as const;

/** Curvas de cubic-bezier, no formato do motion/react. */
export const CURVA = {
    entrada: [0.22, 1, 0.36, 1] as [number, number, number, number],
    saida: [0.55, 0, 1, 0.45] as [number, number, number, number],
};

/** As mesmas curvas em CSS, para classes e para o CSS da troca de tela. */
export const CURVA_CSS = {
    entrada: "cubic-bezier(0.22, 1, 0.36, 1)",
    saida: "cubic-bezier(0.55, 0, 1, 0.45)",
    /** Mola com amortecimento 0,9, assentada no fim da duração. */
    mola: "linear(0, 0.0165, 0.0589, 0.1182, 0.1877, 0.2623, 0.338, 0.4122, 0.483, 0.5493, 0.6102, 0.6654, 0.7149, 0.7588, 0.7974, 0.831, 0.8601, 0.885, 0.9062, 0.9241, 0.9392, 0.9517, 0.9621, 0.9706, 0.9775, 0.9831, 0.9876, 0.9912, 0.994, 0.9962, 0.9978, 0.999, 1, 1.0006, 1.001, 1.0013, 1.0015, 1.0015, 1.0015, 1.0015, 1)",
};

/** Milissegundos em segundos, para o motion/react. */
export const emSegundos = (ms: number) => ms / 1000;
const s = emSegundos;

/** O que entra: base, ease-out. Para `motion.*` soltos na tela. */
export function useTransicao(): Transition {
    const reduzir = useReducedMotion();
    return reduzir
        ? { height: { duration: 0 }, marginTop: { duration: 0 }, opacity: { duration: 0.12 } }
        : { duration: s(DURACAO.base), ease: CURVA.entrada };
}

interface SurgirProps {
    /** Mostra ou esconde o conteúdo. */
    visivel: boolean;
    children: ReactNode;
    /**
     * Espaço do `gap` do pai (em px) que este bloco ocupa quando visível. Some junto com o bloco,
     * senão o gap fica e a tela pula alguns pixels.
     */
    gap?: number;
    /**
     * Um de dois `Surgir` que trocam de lugar (o "+" e o campo que ele abre): o que sai fecha no tempo e na curva de
     * quem entra, sem a espera. Assim a soma das duas alturas anda numa direção só; com a saída atrasada e em outra
     * curva, o que vem embaixo passava do ponto e voltava (cerca de 35 px, EVT-222).
     */
    troca?: boolean;
    className?: string;
}

/** Quanto o conteúdo espera a altura começar a abrir antes de entrar, e quanto a altura espera ele sumir. */
const ESPERA = 60;

/**
 * Aparece e some deslizando a altura, com o conteúdo entrando depois dela e saindo antes. Para trocar um conteúdo
 * por outro, dois `Surgir` com condições opostas: um fecha enquanto o outro abre.
 */
export function Surgir({ visivel, children, gap = 0, troca = false, className }: SurgirProps) {
    const reduzir = useReducedMotion();
    const altura: { entra: Transition; sai: Transition } = reduzir
        ? { entra: { duration: 0 }, sai: { duration: 0, delay: s(100) } }
        : {
              entra: { duration: s(DURACAO.base), ease: CURVA.entrada },
              sai: { duration: s(DURACAO.rapida), ease: CURVA.saida, delay: s(ESPERA) },
          };
    const deslocamento = reduzir ? 0 : 8;
    return (
        <AnimatePresence initial={false}>
            {visivel && (
                <motion.div
                    initial={{ height: 0, marginTop: -gap }}
                    animate={{ height: "auto", marginTop: 0, transition: altura.entra }}
                    exit={{ height: 0, marginTop: -gap, transition: troca ? altura.entra : altura.sai }}
                    className={cx("overflow-hidden", className)}
                >
                    <motion.div
                        initial={{ opacity: 0, y: deslocamento }}
                        animate={{ opacity: 1, y: 0, transition: { duration: s(DURACAO.base), ease: CURVA.entrada, delay: reduzir ? 0 : s(ESPERA) } }}
                        exit={{ opacity: 0, y: deslocamento / 2, transition: { duration: s(100), ease: CURVA.saida } }}
                    >
                        {children}
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}

/**
 * Um texto curto que troca no lugar (a instrução do rodapé): o de antes sai subindo um pouco e o novo entra
 * por baixo, em vez de trocar de uma vez. A chave é o próprio texto.
 */
export function TextoQueTroca({ chave, children, className }: { chave: string; children: ReactNode; className?: string }) {
    const reduzir = useReducedMotion();
    const y = reduzir ? 0 : 6;
    return (
        <AnimatePresence initial={false} mode="popLayout">
            <motion.span
                key={chave}
                className={cx("flex min-w-0", className)}
                initial={{ opacity: 0, y }}
                animate={{ opacity: 1, y: 0, transition: { duration: s(DURACAO.base), ease: CURVA.entrada } }}
                exit={{ opacity: 0, y: -y, transition: { duration: s(DURACAO.rapida), ease: CURVA.saida } }}
            >
                {children}
            </motion.span>
        </AnimatePresence>
    );
}
