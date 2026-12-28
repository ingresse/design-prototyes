import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Dialog as AriaDialog, DialogTrigger as AriaDialogTrigger, Popover as AriaPopover } from "react-aria-components";
import { Button } from "@/components/base/buttons/button";
import { cx } from "@/utils/cx";
import { LOJA } from "../../data/loja";

/**
 * Descrição do card em no máximo 2 linhas: se o texto passar disso, a 2ª linha termina com
 * reticências e o "Ver mais" fica na 3ª linha. O toque abre o texto inteiro num popover por cima do
 * card (fecha com Esc ou tocando fora), com o resto da tela escurecido pra dar foco nele. Preço e botão ficam presos ao pé do card, então a grade segue
 * alinhada com ou sem o "Ver mais" (pedido da designer, 28/12/2026).
 */
export function DescricaoProduto({ nome, descricao, falado }: { nome: string; descricao: string; falado: string }) {
    const textoRef = useRef<HTMLParagraphElement>(null);
    const [cortado, setCortado] = useState(false);
    const [aberto, setAberto] = useState(false);

    // Confere se o texto passou de 2 linhas (muda com a largura do card: 4 ↔ 3 colunas, celular)
    useLayoutEffect(() => {
        const el = textoRef.current;
        if (!el) return;
        const medir = () => setCortado(el.scrollHeight > el.clientHeight + 1);
        medir();
        const ro = new ResizeObserver(medir);
        ro.observe(el);
        return () => ro.disconnect();
    }, [descricao]);

    return (
        <div className="flex flex-col items-start gap-1">
            <p ref={textoRef} className="line-clamp-2 text-sm text-tertiary">
                {descricao}
            </p>
            {cortado && (
                <AriaDialogTrigger isOpen={aberto} onOpenChange={setAberto}>
                    <Button size="sm" color="link-gray" aria-label={LOJA.produto.verMaisRotulo.replace("{produto}", falado)} className="underline underline-offset-2">
                        {LOJA.produto.verMais}
                    </Button>
                    <AriaPopover
                        placement="bottom start"
                        offset={6}
                        className={(state) =>
                            cx(
                                "z-50 w-72 max-w-[calc(100vw-32px)] origin-(--trigger-anchor-point) rounded-xl bg-primary shadow-lg ring-1 ring-secondary_alt will-change-transform",
                                state.isEntering && "duration-150 ease-out animate-in fade-in placement-bottom:slide-in-from-top-0.5 placement-top:slide-in-from-bottom-0.5 motion-reduce:animate-none",
                                state.isExiting && "duration-100 ease-in animate-out fade-out motion-reduce:animate-none",
                            )
                        }
                    >
                        <AriaDialog aria-label={nome} className="flex flex-col gap-1 p-4 outline-hidden">
                            <p className="text-sm font-semibold text-primary">{nome}</p>
                            <p className="text-sm text-tertiary">{descricao}</p>
                        </AriaDialog>
                    </AriaPopover>
                </AriaDialogTrigger>
            )}
            {/* Fundo escurecido atrás do popover (decorativo; tocar fora quem fecha é o próprio popover) */}
            {createPortal(
                <AnimatePresence>
                    {aberto && (
                        <motion.div
                            aria-hidden="true"
                            className="pointer-events-none fixed inset-0 z-40 bg-overlay/50"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2, ease: "easeOut" }}
                        />
                    )}
                </AnimatePresence>,
                document.body,
            )}
        </div>
    );
}
