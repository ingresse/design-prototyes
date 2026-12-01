import { useEffect, useRef, useState } from "react";
import { ChevronUp, InfoCircle, Ticket01 } from "@untitledui/icons";
import { cx } from "@/utils/cx";
import { type IngressoEvento, brl } from "../data/evento";

interface Props {
    itens: IngressoEvento[];
    taxas: number;
    total: number;
    onRemover: (id: string) => void;
    onRemoverTudo: () => void;
    onComProtecao: () => void;
    onSemProtecao: () => void;
}

/**
 * "Resumo da compra" da atribuição, onde o comprador decide a proteção ao continuar.
 * Desktop: um card só, como o resumo em produção: itens em cima; no rodapé, taxas, total e os dois botões.
 * Celular: folha fixa no rodapé com taxas (recolhidas ao abrir), total e botões; o cabeçalho abre a lista de itens.
 */
export function ResumoAtribuicao(props: Props) {
    return (
        <>
            <aside className="hidden min-h-[440px] flex-col overflow-hidden rounded-2xl border border-[#d5d5d5] bg-white lg:flex">
                <h2 className="border-b border-[#e6e6e6] bg-[#fafafa] px-4 pt-3.5 pb-2.5 text-sm font-medium text-[#181818]">Resumo da compra</h2>
                <div className="flex-1 px-4 pb-4">
                    <ListaItens {...props} />
                </div>
                <footer className="border-t border-[#e6e6e6] p-4">
                    <TaxasTotalAcoes {...props} />
                </footer>
            </aside>

            <ResumoMobile {...props} />
        </>
    );
}

function ResumoMobile(props: Props) {
    const [aberto, setAberto] = useState(false);
    const folha = useRef<HTMLDivElement>(null);
    const [altura, setAltura] = useState(0);

    // Reserva no fim da página a altura da folha fechada, para ela não cobrir o último ingresso
    useEffect(() => {
        const el = folha.current;
        if (!el) return;
        const ro = new ResizeObserver(() => {
            if (!aberto) setAltura(el.offsetHeight);
        });
        ro.observe(el);
        return () => ro.disconnect();
    }, [aberto]);

    return (
        <>
            <div className="lg:hidden" style={{ height: altura }} aria-hidden="true" />
            {aberto && <div onClick={() => setAberto(false)} className="fixed inset-0 z-30 bg-overlay/60 lg:hidden" />}

            <div
                ref={folha}
                className="fixed inset-x-0 bottom-0 z-40 flex max-h-[85dvh] flex-col rounded-t-2xl border border-b-0 border-[#d5d5d5] bg-white shadow-[0_-4px_24px_rgba(0,0,0,0.08)] lg:hidden"
            >
                <button
                    type="button"
                    aria-expanded={aberto}
                    onClick={() => setAberto((a) => !a)}
                    className="flex shrink-0 cursor-pointer items-center justify-between gap-3 rounded-t-2xl border-b border-[#e6e6e6] px-4 py-3 text-sm font-medium text-[#181818] outline-hidden focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus-ring"
                >
                    Resumo da compra
                    <ChevronUp className={cx("size-5 transition-transform duration-200 ease-out", aberto && "rotate-180")} aria-hidden="true" />
                </button>

                {aberto && (
                    <div className="min-h-0 overflow-y-auto border-b border-[#e6e6e6] px-4 pb-4">
                        <ListaItens {...props} />
                    </div>
                )}

                <div className="shrink-0 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                    <TaxasTotalAcoes {...props} compacto />
                </div>
            </div>
        </>
    );
}

function ListaItens({ itens, onRemover, onRemoverTudo }: Props) {
    return (
        <>
            <div className="flex items-center gap-2 pt-3 pb-4">
                <span className="text-xs font-bold tracking-[0.24px] text-[#464646]">Itens</span>
                <span className="h-px flex-1 border-t border-dashed border-[#d5d5d5]" />
                <button type="button" onClick={onRemoverTudo} className="cursor-pointer text-xs tracking-[0.24px] text-[#181818] underline underline-offset-2">
                    Remover itens
                </button>
            </div>

            <ul className="flex flex-col gap-4">
                {itens.map(({ id, nome, lote, periodo, preco }) => (
                    <li key={id} className="flex items-start gap-2">
                        <span className="flex h-6 w-10 shrink-0 items-center justify-center gap-0.5 rounded-xl bg-[#f8f8f8] text-sm font-bold text-[#181818] tabular-nums">
                            1
                            <Ticket01 className="size-[15px]" aria-hidden="true" />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col gap-1">
                            <span className="flex items-start justify-between gap-2">
                                <span className="truncate text-sm leading-6 font-bold text-[#181818]">{nome}</span>
                                <span className="shrink-0 text-sm leading-6 font-semibold text-[#181818] tabular-nums">{brl(preco)}</span>
                            </span>
                            <span className="flex items-start justify-between gap-2">
                                <span className="text-sm text-[#181818]">{lote}</span>
                                <button type="button" onClick={() => onRemover(id)} className="cursor-pointer text-xs text-[#181818] underline underline-offset-2">
                                    Remover
                                </button>
                            </span>
                            <span className="text-xs text-[#464646]">{periodo}</span>
                        </span>
                    </li>
                ))}
            </ul>
        </>
    );
}

/** `compacto` é a folha do celular: taxas recolhidas ao abrir e espaços menores, para sobrar tela para os ingressos. */
function TaxasTotalAcoes({ itens, taxas, total, onComProtecao, onSemProtecao, compacto = false }: Props & { compacto?: boolean }) {
    const [detalhes, setDetalhes] = useState(!compacto);
    const qtd = itens.length;

    return (
        <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-md font-bold text-[#181818]">
                    Taxas
                    <InfoCircle className="size-4 text-[#464646]" aria-hidden="true" />
                </h3>
                <span className="text-sm text-[#464646] tabular-nums">{brl(taxas)}</span>
            </div>
            <button
                type="button"
                aria-expanded={detalhes}
                onClick={() => setDetalhes((d) => !d)}
                className="flex cursor-pointer items-center gap-2 self-start text-sm text-[#464646]"
            >
                {detalhes ? "Ocultar detalhes" : "Ver detalhes"}
                <ChevronUp className={cx("size-[18px] transition-transform duration-150 ease-out", !detalhes && "rotate-180")} aria-hidden="true" />
            </button>
            {detalhes && (
                <div className="ml-2 flex flex-col border-l border-[#d5d5d5] pl-1.5 text-sm text-[#464646]">
                    <p className="flex justify-between gap-1">
                        Taxa de serviço <span className="tabular-nums">{brl(taxas)}</span>
                    </p>
                    <p>+ taxas conforme o meio de pagamento</p>
                </div>
            )}

            <div className={cx("flex flex-col", !compacto && "mt-2")}>
                <p className="flex items-baseline justify-between">
                    <span className="text-md font-medium text-[#181818]">Total</span>
                    <span className="text-md font-bold text-[#181818] tabular-nums">{brl(total)}</span>
                </p>
                <p className="text-sm text-[#8c8c8c]">
                    {qtd} {qtd === 1 ? "item" : "itens"}
                </p>
            </div>

            <div className={cx("flex flex-col", compacto ? "mt-1" : "mt-2 gap-1")}>
                <button
                    type="button"
                    onClick={onComProtecao}
                    disabled={qtd === 0}
                    className="h-11 w-full cursor-pointer rounded-lg bg-brand-solid px-4 text-md font-bold text-white shadow-xs-skeuomorphic outline-focus-ring transition duration-100 ease-linear hover:bg-brand-solid_hover focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    Continuar com proteção
                </button>
                <button
                    type="button"
                    onClick={onSemProtecao}
                    disabled={qtd === 0}
                    className="h-10 w-full cursor-pointer rounded-lg px-4 text-md font-semibold text-[#464646] outline-focus-ring transition duration-100 ease-linear hover:bg-[#fafafa] focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-50 max-lg:text-sm"
                >
                    Prefiro correr o risco
                </button>
            </div>
        </div>
    );
}
