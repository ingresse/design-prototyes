import { useState } from "react";
import { Navigate } from "react-router";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CheckoutMetodos } from "../components/checkout-metodos";
import { CheckoutResumo } from "../components/checkout-resumo";
import { CheckoutTitulo, CheckoutTopo } from "../components/checkout-topo";
import { EscolhaProtecao } from "../components/escolha-protecao";
import { ModalCoberturas } from "../components/modal-coberturas";
import { VistaPrototipo } from "../components/vista-prototipo";
import { usePedido } from "../data/pedido-store";
import { useForceLightTheme } from "../utils/use-force-light-theme";
import { useTemaNeutro } from "../utils/use-tema-neutro";

/**
 * Proteção de compra - Decreto: /payin/protecao-de-compra-decreto/checkout.
 * Quem veio com proteção vê o pagamento liberado e a linha no resumo. Quem veio sem precisa escolher em
 * "Quer proteger seu ingresso?" antes de o pagamento ser liberado.
 */
export function Checkout() {
    useForceLightTheme();
    useTemaNeutro();
    return (
        <VistaPrototipo>
            <Conteudo />
        </VistaPrototipo>
    );
}

function Conteudo() {
    const { protecao, origem, valorProtecao, emCheckout, qtdIngressos, escolherNoCheckout } = usePedido();
    const [verCoberturas, setVerCoberturas] = useState(false);
    const semMovimento = useReducedMotion();

    // A jornada sempre começa na atribuição: checkout aberto direto (URL ou página recarregada) volta para lá
    if (!emCheckout || qtdIngressos === 0) return <Navigate to="/payin/protecao-de-compra-decreto" replace />;

    return (
        <div className="min-h-screen bg-[#f4f4f4] font-['Elza'] text-[#181818]">
            <CheckoutTopo />

            <main className="mx-auto flex max-w-[1156px] flex-col gap-6 px-4 pt-4 pb-16 xl:px-0">
                <CheckoutTitulo />
                <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_448px] lg:items-start">
                    <div className="lg:order-2">
                        <CheckoutResumo />
                    </div>
                    <div className="min-w-0">
                        {/* Quem já aceitou na atribuição não vê a pergunta; para os demais ela fica na tela, antes e depois da escolha */}
                        <AnimatePresence initial={false}>
                            {origem !== "atribuicao" && (
                                <motion.div
                                    key="escolha"
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: "auto", opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={semMovimento ? { duration: 0 } : { duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                                    className="-mx-1 overflow-hidden px-1"
                                >
                                    <div className="pb-6 lg:pb-3.5">
                                        <EscolhaProtecao
                                            escolha={protecao}
                                            valor={valorProtecao}
                                            onEscolher={escolherNoCheckout}
                                            onVerCoberturas={() => setVerCoberturas(true)}
                                        />
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                        <CheckoutMetodos bloqueado={protecao === null} />
                    </div>
                </div>
            </main>

            <ModalCoberturas aberto={verCoberturas} onFechar={() => setVerCoberturas(false)} />
        </div>
    );
}
