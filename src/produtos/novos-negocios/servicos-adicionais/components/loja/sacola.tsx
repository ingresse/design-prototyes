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
import { type LinhaCompleta } from "../../utils/sacola";
import { ItensResumoEditaveis, estaVoando } from "./cartao-produto";

/**
 * Sacola da loja (desktop): botão da bolsa com contador e o total dentro (só o ícone quando vazia), numa barra presa
 * no topo da coluna de produtos. O "Eu quero" faz a foto voar até a bolsa; quando ela pousa, o
 * contador e o total atualizam e a bolsa dá um pulinho. Clicar abre "Seus produtos" num painel
 * lateral (slideout do DS) com a lista editável, o total e o pagamento.
 */
/** Já mostrou o painel aberto sozinho nesta sessão (o reload de teste da loja limpa). */
export const CHAVE_APRESENTADA = "servicos-adicionais:sacola-apresentada";

export function Sacola({ linhas, onPagar }: { linhas: LinhaCompleta[]; onPagar: () => void }) {
    const [aberta, setAberta] = useState(false);
    const bolsaRef = useRef<HTMLSpanElement>(null);
    // Primeira vez que algo pousa na sacola: o painel abre sozinho por 1 s, pra mostrar que a quantidade
    // se ajusta ali, e fecha. Se a pessoa mexer nele nesse tempo, fica aberto (fecha só quando ela quiser).
    const fecharSozinho = useRef<number | null>(null);
    const cancelarFechamento = () => {
        if (fecharSozinho.current) window.clearTimeout(fecharSozinho.current);
        fecharSozinho.current = null;
    };
    useEffect(() => cancelarFechamento, []);

    // Só conta o que já pousou (a foto ainda voando entra quando chega)
    const [, atualizar] = useState(0);
    useEffect(() => {
        const chegou = () => {
            atualizar((n) => n + 1);
            // Só no desktop: no celular, o resumo já fica à vista no rodapé (pedido da designer)
            if (window.matchMedia("(min-width: 1024px)").matches && !sessionStorage.getItem(CHAVE_APRESENTADA)) {
                sessionStorage.setItem(CHAVE_APRESENTADA, "1");
                // Espera a bolsa dar o pulinho e abre; 1 s depois de terminar de abrir (0,3 s), fecha (pedido da designer)
                window.setTimeout(() => {
                    setAberta(true);
                    fecharSozinho.current = window.setTimeout(() => {
                        fecharSozinho.current = null;
                        setAberta(false);
                    }, 1300);
                }, 350);
            }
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
            <Tooltip title={LOJA.sacola.tooltip} placement="bottom">
                <TooltipTrigger
                    aria-label={rotulo}
                    onPress={() => setAberta(true)}
                    className={`relative flex h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg ${quantidade > 0 ? "px-4" : "px-3"} bg-primary text-fg-secondary shadow-xs-skeuomorphic ring-1 ring-primary outline-focus-ring ring-inset transition duration-100 ease-linear hover:bg-primary_hover focus-visible:outline-2 focus-visible:outline-offset-2`}
                >
                    <span ref={bolsaRef} data-resumo-sacola className="flex">
                        <ShoppingBag02 className="size-5" aria-hidden="true" />
                    </span>
                    {/* Total dentro do botão (pedido da designer): com itens, o botão fica mais largo; vazio, só o ícone.
                        O leitor de tela ouve o total pelo rótulo */}
                    <AnimatePresence initial={false}>
                        {quantidade > 0 && (
                            <motion.span
                                key="total"
                                aria-hidden="true"
                                initial={{ width: 0, opacity: 0 }}
                                animate={{ width: "auto", opacity: 1 }}
                                exit={{ width: 0, opacity: 0 }}
                                transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
                                className="overflow-hidden whitespace-nowrap"
                            >
                                <span className="block pl-1.5 text-md font-semibold text-secondary tabular-nums">{brl(total)}</span>
                            </motion.span>
                        )}
                    </AnimatePresence>
                    <AnimatePresence>
                        {quantidade > 0 && (
                            <motion.span
                                key={quantidade}
                                aria-hidden="true"
                                initial={{ scale: 0.4, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0.4, opacity: 0 }}
                                transition={{ type: "spring", stiffness: 500, damping: 22 }}
                                className="absolute -top-2 -right-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-brand-solid px-2 text-xs font-bold text-white tabular-nums ring-2 ring-bg-secondary"
                            >
                                {quantidade}
                            </motion.span>
                        )}
                    </AnimatePresence>
                </TooltipTrigger>
            </Tooltip>

            <SlideoutMenu
                isOpen={aberta}
                onOpenChange={(v) => {
                    cancelarFechamento();
                    setAberta(v);
                }}
                isDismissable
            >
                {({ close }) => (
                    // Mexeu no painel (mouse, toque ou teclado) durante a apresentação: ele não fecha sozinho
                    <div className="flex size-full flex-col" onPointerEnter={cancelarFechamento} onPointerDown={cancelarFechamento} onKeyDown={cancelarFechamento}>
                        <header className="flex w-full items-center gap-3 border-b border-secondary px-6 py-5">
                            <AriaHeading slot="title" className="flex-1 text-lg font-bold text-primary">
                                {LOJA.lista.itensTitulo}
                            </AriaHeading>
                            <CloseButton size="sm" onClick={close} />
                        </header>
                        {temItens ? (
                            <>
                                <div className="min-h-0 w-full flex-1 overflow-y-auto overscroll-contain px-6">
                                    {/* Só os itens: sem contagem nem "Limpar tudo" (pedido da designer) */}
                                    <div className="pt-4">
                                        <ItensResumoEditaveis linhas={linhas} semCabecalho />
                                    </div>
                                </div>
                                <footer className="flex w-full flex-col gap-4 border-t border-secondary px-6 pt-4 pb-6">
                                    <div className="flex items-baseline justify-between gap-3">
                                        <span className="text-md font-semibold text-primary">Total a pagar</span>
                                        <span className="text-lg font-bold text-primary tabular-nums">{brl(total)}</span>
                                    </div>
                                    <Button size="lg" color="primary" className="w-full" onClick={onPagar} data-acao="pagar">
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
                    </div>
                )}
            </SlideoutMenu>
        </div>
    );
}

/**
 * Dobra do resumo no celular: a bolsa com o contador e "Seus produtos". A foto do "Eu quero" voa até a
 * bolsa (data-resumo-celular-alvo) e, quando pousa, o contador atualiza e a bolsa dá um pulinho.
 */
export function TituloResumoCelular({ linhas }: { linhas: LinhaCompleta[] }) {
    const bolsaRef = useRef<HTMLSpanElement>(null);
    const [, atualizar] = useState(0);
    useEffect(() => {
        const chegou = () => {
            atualizar((n) => n + 1);
            bolsaRef.current?.animate([{ transform: "scale(1)" }, { transform: "scale(1.3)" }, { transform: "scale(0.94)" }, { transform: "scale(1)" }], {
                duration: 420,
                easing: "ease-out",
            });
        };
        window.addEventListener("loja:chegou", chegou);
        return () => window.removeEventListener("loja:chegou", chegou);
    }, []);
    const quantidade = linhas.filter((l) => !estaVoando(l.produto)).reduce((t, l) => t + l.quantidade, 0);
    return (
        <span className="flex items-center gap-3">
            <span ref={bolsaRef} data-resumo-celular-alvo className="relative flex text-fg-secondary">
                <ShoppingBag02 className="size-5" aria-hidden="true" />
                {quantidade > 0 && (
                    <span className="absolute -top-2 -right-2.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-solid px-1.5 text-[11px] leading-none font-semibold text-white tabular-nums">
                        {quantidade}
                    </span>
                )}
            </span>
            {LOJA.lista.itensTitulo}
        </span>
    );
}
