import { useEffect, useRef, useState } from "react";
import { Heading as AriaHeading } from "react-aria-components";
import { ShoppingBag02 } from "@untitledui/icons";
import { AnimatePresence, motion } from "motion/react";
import { SlideoutMenu } from "@/components/application/slideout-menus/slideout-menu";
import { Button } from "@/components/base/buttons/button";
import { CloseButton } from "@/components/base/buttons/close-button";
import { Tooltip, TooltipTrigger } from "@/components/base/tooltip/tooltip";
import { LOJA } from "../../data/loja";
import { brl } from "../../data/servicos";
import { rotuloItens, unidades, type LinhaCompleta } from "../../utils/sacola";
import { ItensResumoEditaveis, estaVoando, limparResumo } from "./cartao-produto";

/**
 * Sacola da loja V2 (desktop): bolsa só de ícone, com contador, e o total ao lado, numa barra presa
 * no topo da coluna de produtos. O "Eu quero" faz a foto voar até a bolsa; quando ela pousa, o
 * contador e o total atualizam e a bolsa dá um pulinho. Clicar abre "Seus produtos" num painel
 * lateral (slideout do DS) com a lista editável, o total e o pagamento.
 */
export function SacolaV2({ linhas, onPagar }: { linhas: LinhaCompleta[]; onPagar: () => void }) {
    const [aberta, setAberta] = useState(false);
    const bolsaRef = useRef<HTMLSpanElement>(null);

    // Só conta o que já pousou (a foto ainda voando entra quando chega)
    const [, atualizar] = useState(0);
    useEffect(() => {
        const chegou = () => {
            atualizar((n) => n + 1);
            bolsaRef.current?.animate([{ transform: "scale(1)" }, { transform: "scale(1.18)" }, { transform: "scale(0.96)" }, { transform: "scale(1)" }], {
                duration: 420,
                easing: "ease-out",
            });
        };
        window.addEventListener("loja:chegou", chegou);
        return () => window.removeEventListener("loja:chegou", chegou);
    }, []);
    const pousadas = linhas.filter((l) => !estaVoando(l.produto));
    const quantidade = pousadas.reduce((t, l) => t + l.quantidade, 0);
    const total = pousadas.reduce((t, l) => t + l.subtotal, 0);
    const temItens = linhas.length > 0;

    const rotulo =
        quantidade > 0
            ? LOJA.sacola.rotuloCom.replace("{quantidade}", `${quantidade} ${quantidade === 1 ? "produto" : "produtos"}`).replace("{total}", brl(total))
            : LOJA.sacola.rotuloVazia;

    return (
        <div className="flex items-center gap-3">
            {/* Total ao lado da bolsa (some quando está vazia; o leitor de tela ouve pelo rótulo da bolsa) */}
            <AnimatePresence initial={false}>
                {quantidade > 0 && (
                    <motion.span
                        key="total"
                        aria-hidden="true"
                        initial={{ opacity: 0, x: 8 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 8 }}
                        transition={{ duration: 0.2 }}
                        className="text-md font-bold text-primary tabular-nums"
                    >
                        {brl(total)}
                    </motion.span>
                )}
            </AnimatePresence>
            <Tooltip title={LOJA.sacola.tooltip} placement="bottom">
                <TooltipTrigger
                    aria-label={rotulo}
                    onPress={() => setAberta(true)}
                    className="relative flex size-11 cursor-pointer items-center justify-center rounded-lg bg-primary text-fg-secondary shadow-xs-skeuomorphic ring-1 ring-primary outline-focus-ring ring-inset transition duration-100 ease-linear hover:bg-primary_hover focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                    <span ref={bolsaRef} data-resumo-sacola className="flex">
                        <ShoppingBag02 className="size-5" aria-hidden="true" />
                    </span>
                    <AnimatePresence>
                        {quantidade > 0 && (
                            <motion.span
                                key={quantidade}
                                aria-hidden="true"
                                initial={{ scale: 0.4, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0.4, opacity: 0 }}
                                transition={{ type: "spring", stiffness: 500, damping: 22 }}
                                className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-solid px-1.5 text-xs font-bold text-white tabular-nums ring-2 ring-bg-secondary"
                            >
                                {quantidade}
                            </motion.span>
                        )}
                    </AnimatePresence>
                </TooltipTrigger>
            </Tooltip>

            <SlideoutMenu isOpen={aberta} onOpenChange={setAberta} isDismissable>
                {({ close }) => (
                    <>
                        <header className="flex w-full items-center gap-3 border-b border-secondary px-6 py-5">
                            <AriaHeading slot="title" className="flex-1 text-lg font-bold text-primary">
                                {LOJA.lista.itensTitulo}
                            </AriaHeading>
                            <CloseButton size="sm" onClick={close} />
                        </header>
                        {temItens ? (
                            <>
                                <div className="min-h-0 w-full flex-1 overflow-y-auto overscroll-contain px-6">
                                    {/* "Limpar tudo" junto dos produtos, longe do fechar do cabeçalho (pedido da designer) */}
                                    <div className="flex items-center justify-between gap-3 pt-4 pb-2">
                                        <span className="text-sm text-tertiary">{rotuloItens(unidades(linhas))}</span>
                                        <Button size="sm" color="link-gray" aria-label={LOJA.lista.limparRotulo} onClick={() => limparResumo(linhas)}>
                                            {LOJA.lista.limpar}
                                        </Button>
                                    </div>
                                    <ItensResumoEditaveis linhas={linhas} semCabecalho />
                                </div>
                                <footer className="flex w-full flex-col gap-4 border-t border-secondary px-6 pt-4 pb-6">
                                    <div className="flex items-baseline justify-between gap-3">
                                        <span className="text-md font-semibold text-primary">Total a pagar</span>
                                        <span className="text-lg font-bold text-primary tabular-nums">{brl(total)}</span>
                                    </div>
                                    <Button size="lg" color="primary" className="w-full" onClick={onPagar}>
                                        {LOJA.sacola.cta}
                                    </Button>
                                </footer>
                            </>
                        ) : (
                            // Sacola vazia (abriu sem nada, ou limpou tudo com o painel aberto)
                            <div className="flex w-full flex-1 flex-col items-center justify-center gap-4 px-6 pb-16 text-center">
                                <span className="flex size-12 items-center justify-center rounded-full bg-secondary text-fg-quaternary">
                                    <ShoppingBag02 className="size-6" aria-hidden="true" />
                                </span>
                                <div className="flex flex-col gap-1">
                                    <p className="text-md font-semibold text-primary">{LOJA.sacola.vazioTitulo}</p>
                                    <p className="text-sm text-tertiary">{LOJA.sacola.vazioTexto}</p>
                                </div>
                                <Button size="md" color="secondary" onClick={close}>
                                    {LOJA.sacola.vazioBotao}
                                </Button>
                            </div>
                        )}
                    </>
                )}
            </SlideoutMenu>
        </div>
    );
}
