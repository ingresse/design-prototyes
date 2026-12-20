import { useSyncExternalStore } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Input } from "@/components/base/input/input";
import { cx } from "@/utils/cx";
import type { LocalEncontrado } from "../data/opcoes-evento";
import { CURVA, DURACAO, emSegundos as s } from "./movimento";

/*
 * Código SEFAZ (EVT-202, reunião de 16/12 com a Viviane): o formulário antigo perguntava isto e o novo tinha
 * deixado de perguntar. Sem o código, a venda do evento não é associada ao registro do estado — e quem descobre
 * é o produtor, depois.
 *
 * A pergunta só aparece quando o local escolhido é em Salvador, porque só ali ela tem resposta. Perguntar sempre
 * seria um campo em branco em todo evento do país, e um campo em branco que ninguém entende é um campo que
 * ninguém preenche nem onde importa.
 */

/** A largura do campo ao lado do endereço, e o respiro entre os dois. */
const LARGURA = "14rem";
const RESPIRO = "1rem";

/** A partir do `md` o campo cabe ao lado do endereço; abaixo disso ele desce. */
const LADO_A_LADO = "(min-width: 48rem)";

function assinar(aviso: () => void) {
    const consulta = globalThis.matchMedia?.(LADO_A_LADO);
    if (!consulta) return () => {};
    consulta.addEventListener("change", aviso);
    return () => consulta.removeEventListener("change", aviso);
}

/**
 * Se o código cabe ao lado do endereço.
 *
 * É o `md` do Tailwind lido em JavaScript, e existe porque a animação precisa saber disso: ao lado, o campo entra
 * abrindo a largura e empurrando o endereço; embaixo, abrindo a altura. Movimento se escreve em estilo inline,
 * que não tem `md:`, então quem decide é daqui. `useSyncExternalStore`, e não um efeito: o valor certo já vale na
 * primeira renderização, senão um evento que abre em Salvador nasceria com a medida errada e a corrigiria depois
 * de pintar.
 */
export const useLadoALado = () => useSyncExternalStore(assinar, () => globalThis.matchMedia?.(LADO_A_LADO).matches ?? false, () => false);

/** Regra do produto: a cidade do local é Salvador. A reunião falou em "Bahia"; ficou a cidade, como no Backstage. */
export const localEmSalvador = (local: LocalEncontrado | null) => !!local && /(^|[\s,])salvador([\s,]|$)/i.test(local.cidade);

/**
 * O código da SEFAZ, para quem vende em Salvador.
 *
 * Entra em dois tempos: primeiro o endereço encolhe para o lado, abrindo espaço, e só depois o campo aparece
 * nele. Os dois ao mesmo tempo seriam um campo caindo do nada em cima de um layout que ainda está se mexendo;
 * em dois tempos vê-se de onde o espaço veio. Sair é o inverso. Empilhado, o que abre é a altura, porque é para
 * baixo que o espaço existe. Quem pede menos movimento recebe só o aparecer.
 */
export function CampoSefaz({
    valor,
    onChange,
    local,
    isDisabled = false,
    somenteLeitura = false,
    empilhado = false,
    className,
}: {
    valor: string;
    onChange: (valor: string) => void;
    /** O local escolhido, que é quem decide se a pergunta existe. */
    local: LocalEncontrado | null;
    isDisabled?: boolean;
    /**
     * O evento já está registrado na SEFAZ: o código não muda, porque do outro lado existe uma venda registrada
     * no estado. Fica à vista e selecionável — sumir seria esconder o que o produtor pode precisar copiar.
     */
    somenteLeitura?: boolean;
    /**
     * Embaixo do local em qualquer largura: o campo abre pela altura, com a largura do código. Foi o desenho da ficha
     * do evento em EVT-216 e voltou para o lado no mesmo dia, a pedido do Victor; fica sem uso.
     */
    empilhado?: boolean;
    /** Onde o campo mora no layout de quem o usa (a coluna da ficha do evento, EVT-216). */
    className?: string;
}) {
    const reduzir = useReducedMotion();
    // const ladoALado = useLadoALado();
    const naLarguraDoLado = useLadoALado();
    const ladoALado = !empilhado && naLarguraDoLado;

    /* As duas medidas vão nos dois casos: se a tela cruzar o `md` com o campo aberto, a que não vale é zerada
       em vez de ficar presa no estilo inline. */
    const aberto = ladoALado ? { width: LARGURA, marginLeft: RESPIRO, height: "auto", opacity: 1 } : { width: "100%", marginLeft: 0, height: "auto", opacity: 1 };
    const fechado = ladoALado ? { width: 0, marginLeft: 0, height: "auto", opacity: 0 } : { width: "100%", marginLeft: 0, height: 0, opacity: 0 };
    /* Sem movimento, o campo já nasce do tamanho final e só aparece. */
    const de = reduzir ? { ...aberto, opacity: 0 } : fechado;

    // No compasso da criação (EVT-214): o espaço abre em base, ease-out, e o campo aparece depois dele; na saída o
    // campo some primeiro e o espaço fecha em rápida, ease-in. Antes eram 200, 150 e 120 ms com as curvas do motion.
    const entrar =
        reduzir || !ladoALado
            ? { duration: s(DURACAO.base), ease: CURVA.entrada }
            : {
                  width: { duration: s(DURACAO.base), ease: CURVA.entrada },
                  marginLeft: { duration: s(DURACAO.base), ease: CURVA.entrada },
                  /* Só depois de o espaço existir. */
                  opacity: { duration: s(DURACAO.rapida), delay: s(DURACAO.base) },
              };
    const sair =
        reduzir || !ladoALado
            ? { duration: s(DURACAO.rapida), ease: CURVA.saida }
            : {
                  opacity: { duration: s(100) },
                  width: { duration: s(DURACAO.rapida), ease: CURVA.saida, delay: s(100) },
                  marginLeft: { duration: s(DURACAO.rapida), ease: CURVA.saida, delay: s(100) },
              };

    return (
        /* `initial={false}`: um evento que abre já com local em Salvador mostra o campo pronto. A animação é
           para quem acabou de escolher o endereço. */
        <AnimatePresence initial={false}>
            {localEmSalvador(local) && (
                <motion.div
                    /* `overflow-hidden` é o que faz a abertura recortar o campo em vez de deixá-lo vazar. */
                    // className="w-full max-w-xs overflow-hidden"
                    // Empilhado, da largura do código, a mesma do campo ao lado do endereço (EVT-216).
                    className={cx(empilhado ? "w-full max-w-56 overflow-hidden" : "w-full max-w-xs overflow-hidden", className)}
                    initial={de}
                    animate={{ ...aberto, transition: entrar }}
                    exit={{ ...de, transition: sair }}
                >
                    <Input
                        id="codigo-sefaz"
                        /* O rótulo recebe a linha e o respiro do título "Onde" ao lado: é o que põe os dois
                           rótulos na mesma altura e, por consequência, as duas caixas na altura do endereço. */
                        // className="w-full md:w-56 md:gap-3 md:**:data-label:leading-7"
                        // Ao lado, o rótulo fica na linha do "Onde" e a caixa na do endereço: o respiro entre o rótulo e a
                        // caixa é o mesmo da linha da ficha (gap-3). A linha de 28 px do rótulo era a do título "Onde" de
                        // antes da ficha; o "Onde" agora é o rótulo do DS, de 20 px, como este (EVT-216).
                        // className={empilhado ? "w-full" : "w-full md:w-56 md:gap-3 md:**:data-label:leading-7"}
                        className={empilhado ? "w-full" : "w-full md:w-56 md:gap-3"}
                        /* A caixa cresce até a altura do cartão do local, que tem nome e endereço em duas
                           linhas cortadas — por isso essa altura não varia. */
                        // wrapperClassName="md:h-[4.25rem]"
                        wrapperClassName={empilhado ? undefined : "md:h-[4.25rem]"}
                        label="Código SEFAZ"
                        placeholder="Associe o código aqui"
                        value={valor}
                        onChange={onChange}
                        isDisabled={isDisabled}
                        isReadOnly={somenteLeitura}
                        /* O "não dá para alterar" só é dito quando é verdade: na criação o campo está vazio e
                           esperando, e avisar ali seria avisar de uma trava que ainda não existe. Antes disso o
                           balão explica a sigla (EVT-212): quem produz fora de Salvador nunca viu esse código, e
                           um campo que ninguém entende é um campo que ninguém preenche. */
                        tooltip={
                            somenteLeitura
                                ? "O código SEFAZ não pode ser alterado."
                                : "SEFAZ é a Secretaria da Fazenda. Em Salvador ela registra o evento e dá um código, e a venda só é associada a esse registro com ele."
                        }
                        autoComplete="off"
                    />
                </motion.div>
            )}
        </AnimatePresence>
    );
}
