import { useLayoutEffect, useRef, useState } from "react";
import { Dialog as AriaDialog, DialogTrigger as AriaDialogTrigger, Popover as AriaPopover } from "react-aria-components";
import { Button } from "@/components/base/buttons/button";
import { cx } from "@/utils/cx";
import { LOJA } from "../../data/loja";

/**
 * Descrição do card em no máximo 2 linhas, sem mudar a altura do card (fotos, preços e botões da
 * grade sempre alinhados; pedido da designer, 28/12/2026). Se o texto passar de 2 linhas, o "Ver
 * mais" fica no fim da 2ª linha, no lugar das reticências, e abre o texto inteiro num popover por
 * cima do card (fecha com Esc ou tocando fora).
 */
export function DescricaoProduto({ nome, descricao, falado }: { nome: string; descricao: string; falado: string }) {
    const textoRef = useRef<HTMLParagraphElement>(null);
    const [cortado, setCortado] = useState(false);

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
        <div className="relative">
            <p ref={textoRef} className="line-clamp-2 text-sm text-tertiary">
                {descricao}
            </p>
            {cortado && (
                // O degradê esconde o fim da 2ª linha atrás do link (mesma cor do fundo: branco no celular, cinza no desktop)
                <div className="absolute right-0 bottom-0 flex items-center bg-linear-to-r from-transparent to-primary to-30% pl-8 lg:to-secondary">
                    <AriaDialogTrigger>
                        <Button size="sm" color="link-gray" aria-label={LOJA.produto.verMaisRotulo.replace("{produto}", falado)} className="underline underline-offset-2">
                            {LOJA.produto.verMais}
                        </Button>
                        <AriaPopover
                            placement="bottom end"
                            offset={6}
                            className={(state) =>
                                cx(
                                    "w-72 max-w-[calc(100vw-32px)] origin-(--trigger-anchor-point) rounded-xl bg-primary shadow-lg ring-1 ring-secondary_alt will-change-transform",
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
                </div>
            )}
        </div>
    );
}
