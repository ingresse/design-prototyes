import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "@untitledui/icons";
import { AnimatePresence, animate, motion, useReducedMotion } from "motion/react";
import { cx } from "@/utils/cx";
import capa from "../assets/capa-evento.png";
import chevronUp from "../assets/ic-chevron-up.svg";
import info from "../assets/ic-info.svg";
import { EVENTO, brl } from "../data/evento";
import { usePedido } from "../data/pedido-store";

const Divisor = () => <hr className="border-t border-secondary" />;

/** Pequena espera antes de animar o resumo, para o comprador ver o efeito depois de escolher. */
const ATRASO_MODAL = 0.1;
const SAIDA_SUAVE = [0.22, 1, 0.36, 1] as const;
/** Tempo que o checkout fica parado antes de a proteção aceita na atribuição entrar no resumo. */
const ATRASO_ENTRADA_MS = 500;

/** Valor em reais que "conta" até o novo número quando muda (ex.: total ao aceitar ou recusar a proteção). */
function ValorAnimado({ valor }: { valor: number }) {
    const semMovimento = useReducedMotion();
    const [exibido, setExibido] = useState(valor);
    const anterior = useRef(valor);

    useEffect(() => {
        const de = anterior.current;
        anterior.current = valor;
        if (de === valor) return;
        if (semMovimento) {
            setExibido(valor);
            return;
        }
        const controle = animate(de, valor, { duration: 0.7, delay: ATRASO_MODAL, ease: SAIDA_SUAVE, onUpdate: setExibido });
        return () => controle.stop();
    }, [valor, semMovimento]);

    return (
        <>
            <span aria-hidden="true" className="tabular-nums">
                {brl(exibido)}
            </span>
            <span className="sr-only">{brl(valor)}</span>
        </>
    );
}

/**
 * Resumo do pedido no checkout. A linha "Proteção de compra" aparece quando a proteção está no pedido;
 * quem aceitou no próprio checkout ganha o "Remover" ao lado do nome, que devolve a escolha.
 * No celular o resumo abre recolhido (itens em uma linha + total) e o chevron expande.
 * Figma: 10355:27095 / 10363:33873 (web) e 10355:27201 / 10363:34405 (celular).
 */
export function CheckoutResumo() {
    const { qtdIngressos, subtotal, protecao, origem, valorProtecao, taxas, taxaServico, taxaProcessamento, total, removerProtecao } = usePedido();
    const [detalhes, setDetalhes] = useState(true);
    const [expandido, setExpandido] = useState(false);
    const semMovimento = useReducedMotion();
    // Quem aceitou na atribuição chega com a proteção no pedido: a linha espera um instante e entra com a mesma
    // confirmação de quem aceita no checkout (abre, pisca em verde e o total conta até o novo valor)
    const [entrou, setEntrou] = useState(origem !== "atribuicao");
    useEffect(() => {
        if (entrou) return;
        const id = setTimeout(() => setEntrou(true), ATRASO_ENTRADA_MS);
        return () => clearTimeout(id);
    }, [entrou]);
    const comProtecao = protecao === "com" && entrou;
    const totalExibido = protecao === "com" && !entrou ? total - valorProtecao : total;
    // Fora do celular o resumo está sempre inteiro; no celular, só quando expandido
    const soExpandido = !expandido && "max-lg:hidden";

    return (
        <aside className="flex flex-col gap-4 rounded-2xl bg-white px-4 py-4 shadow-[0_0_4px_rgba(0,0,0,0.05),0_0_10px_rgba(0,0,0,0.07)] lg:py-5">
            <div className="flex items-center gap-4">
                <img src={capa} alt="" className="size-20 rounded-lg object-cover" />
                <p className="flex-1 text-md font-bold text-[#171717]">{EVENTO.nome}</p>
            </div>

            <Divisor />

            {!expandido && (
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#181818] lg:hidden">
                    <span className="font-semibold">
                        {qtdIngressos} {EVENTO.ingressoResumo}
                    </span>
                    {comProtecao && (
                        <>
                            <Ponto />
                            <span className="tracking-[0.28px]">Proteção de compra</span>
                        </>
                    )}
                    {!comProtecao && <Ponto />}
                    <span className={cx("tracking-[0.28px]", comProtecao && "basis-full")}>Taxas</span>
                </p>
            )}

            <section className={cx("flex flex-col gap-2", soExpandido)}>
                <h2 className="text-md font-bold text-[#171717]">Itens</h2>
                <p className="flex items-start justify-between gap-2 text-sm text-[#404040]">
                    <span className="tracking-[0.28px]">
                        <span className="font-semibold tracking-normal text-[#171717]">{qtdIngressos}</span>&nbsp;&nbsp;{EVENTO.ingressoResumo}
                        <br />
                        {EVENTO.dataResumo}
                    </span>
                    <span className="shrink-0 tabular-nums">{brl(subtotal)}</span>
                </p>
            </section>

            {/* Ao aceitar a proteção: a linha abre no resumo, pisca em verde e o total conta até o novo valor */}
            <AnimatePresence initial={false}>
                {comProtecao && (
                    <motion.div
                        key="protecao"
                        className={cx("flex flex-col gap-4 overflow-hidden", soExpandido)}
                        initial={{ height: 0, opacity: 0, marginTop: -16 }}
                        animate={{ height: "auto", opacity: 1, marginTop: 0 }}
                        exit={{ height: 0, opacity: 0, marginTop: -16 }}
                        transition={semMovimento ? { duration: 0 } : { duration: 0.4, delay: ATRASO_MODAL, ease: SAIDA_SUAVE }}
                    >
                        <Divisor />
                        <p className="relative flex items-center justify-between text-sm text-[#404040]">
                            {!semMovimento && (
                                <motion.span
                                    aria-hidden="true"
                                    className="pointer-events-none absolute -inset-x-2 -inset-y-1.5 rounded-md bg-utility-green-50"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: [0, 1, 1, 0] }}
                                    transition={{ duration: 1.6, delay: ATRASO_MODAL + 0.15, times: [0, 0.15, 0.6, 1], ease: "easeOut" }}
                                />
                            )}
                            <span className="relative flex items-center gap-1.5 tracking-[0.28px]">
                                Proteção de compra
                                {origem === "checkout" && (
                                    <>
                                        <span aria-hidden="true" className="size-1 rounded-full bg-[#d4d4d4]" />
                                        <button
                                            type="button"
                                            onClick={removerProtecao}
                                            aria-label="Remover proteção de compra"
                                            className="cursor-pointer rounded-xs font-semibold tracking-normal text-[#525252] outline-focus-ring transition duration-100 ease-linear hover:text-[#171717] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                                        >
                                            Remover
                                        </button>
                                    </>
                                )}
                            </span>
                            <span className="relative tabular-nums">{brl(valorProtecao)}</span>
                        </p>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className={cx("flex flex-col gap-4", soExpandido)}>
                <Divisor />

                <section className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                        <h2 className="flex items-center gap-2 text-md font-bold text-[#171717]">
                            Taxas
                            <img src={info} alt="" />
                        </h2>
                        <span className="text-sm text-[#404040] tabular-nums">{brl(taxas)}</span>
                    </div>
                    <button
                        type="button"
                        aria-expanded={detalhes}
                        onClick={() => setDetalhes((d) => !d)}
                        className="flex cursor-pointer items-start gap-2 self-start text-sm leading-4 tracking-[0.28px] text-[#404040]"
                    >
                        {detalhes ? "Ocultar detalhes" : "Ver detalhes"}
                        <img src={chevronUp} alt="" className={cx("transition-transform duration-150 ease-out", !detalhes && "rotate-180")} />
                    </button>
                    {detalhes && (
                        <dl className="ml-2 flex flex-col border-l border-[#e6e6e6] pl-1.5 text-sm text-[#464646]">
                            <div className="flex justify-between gap-1">
                                <dt>Taxa de serviço</dt>
                                <dd className="tabular-nums">{brl(taxaServico)}</dd>
                            </div>
                            <div className="flex justify-between gap-1">
                                <dt>Taxa de processamento</dt>
                                <dd className="tabular-nums">{brl(taxaProcessamento)}</dd>
                            </div>
                        </dl>
                    )}
                </section>
            </div>

            <Divisor />

            <p className="flex items-center justify-between text-md font-bold text-[#181818]">
                Total do pedido
                <span>
                    <ValorAnimado valor={totalExibido} />
                </span>
            </p>

            <button
                type="button"
                aria-expanded={expandido}
                aria-label={expandido ? "Recolher resumo do pedido" : "Ver resumo completo do pedido"}
                onClick={() => setExpandido((e) => !e)}
                className="-my-1 flex cursor-pointer items-center justify-center self-center rounded-lg p-1 text-[#181818] outline-focus-ring focus-visible:outline-2 lg:hidden"
            >
                <ChevronDown className={cx("size-6 transition-transform duration-200 ease-out", expandido && "rotate-180")} aria-hidden="true" />
            </button>
        </aside>
    );
}

const Ponto = () => <span aria-hidden="true" className="size-1 rounded-full bg-[#181818]" />;
