import { useEffect, useState, type ReactNode } from "react";
import { ChevronLeft, HelpCircle, Share06 } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { brl, valorFinal } from "../data/servicos";
import { nomeItem, totalPedido, type ItemPedido } from "../utils/pedido";
import { MarcaServico } from "./apresentacao-servico";
import { Topo } from "./topo";

/** Tempo restante do pedido, como em produção (10 min, contando a partir da página). */
function useTempoRestante() {
    const [restante, setRestante] = useState(10 * 60);
    useEffect(() => {
        window.scrollTo(0, 0);
        const t = window.setInterval(() => setRestante((r) => (r > 0 ? r - 1 : 0)), 1000);
        return () => window.clearInterval(t);
    }, []);
    return `${String(Math.floor(restante / 60)).padStart(2, "0")}:${String(restante % 60).padStart(2, "0")}`;
}

/**
 * Moldura das etapas da compra de um serviço (endereço e pagamento), no formato do checkout em
 * produção: header, barra com voltar, nome do produto e ações, título com tempo restante, conteúdo
 * à esquerda e resumo à direita (antes do conteúdo no mobile).
 */
export function MolduraCheckout({
    pedido,
    titulo,
    onVoltar,
    rotuloVoltar,
    rodapeResumo,
    children,
}: {
    pedido: ItemPedido;
    titulo: string;
    onVoltar: () => void;
    rotuloVoltar: string;
    /** Ação no fim do resumo (ex.: "Ir para o pagamento"). */
    rodapeResumo?: ReactNode;
    children: ReactNode;
}) {
    const tempo = useTempoRestante();
    const { servico } = pedido;
    const nome = servico.marca?.nome ?? servico.item;
    const total = totalPedido(pedido);

    return (
        <div className="min-h-screen bg-secondary text-primary">
            <Topo comEvento={false} />

            {/* Barra do produto: voltar, nome e ações */}
            <div className="border-b border-secondary bg-primary">
                <div className="mx-auto flex h-[68px] w-full max-w-[1264px] items-center justify-between gap-4 px-4 lg:px-6">
                    <div className="flex min-w-0 items-center gap-4 lg:gap-8">
                        <button
                            type="button"
                            onClick={onVoltar}
                            aria-label={rotuloVoltar}
                            className="-ml-1 flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-fg-secondary outline-focus-ring transition duration-100 ease-linear hover:bg-primary_hover focus-visible:outline-2"
                        >
                            <ChevronLeft className="size-5" aria-hidden="true" />
                        </button>
                        <p className="truncate text-lg font-semibold text-primary">{nome}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                        <Button size="md" color="secondary" iconTrailing={Share06} className="hidden sm:flex">
                            Compartilhar
                        </Button>
                        <Button size="md" color="secondary" iconTrailing={HelpCircle}>
                            Preciso de ajuda
                        </Button>
                    </div>
                </div>
            </div>

            <main className="mx-auto w-full max-w-[1160px] px-4 pt-6 pb-6 lg:px-6 lg:pb-8">
                {/* No celular o tempo fica embaixo do título: o nome da etapa pode ser longo */}
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                    <h1 className="text-xl font-bold text-primary">{titulo}</h1>
                    <p className="text-xs text-secondary tabular-nums">Tempo restante: {tempo}</p>
                </div>

                <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_448px]">
                    <div className="flex min-w-0 flex-col">
                        {children}
                        {/* No mobile o resumo fica em cima, então a ação da etapa vem depois do conteúdo */}
                        {rodapeResumo && <div className="mt-6 lg:hidden">{rodapeResumo}</div>}
                    </div>

                    {/* Resumo do pedido: à direita no desktop, antes do conteúdo no mobile (todas as etapas) */}
                    <aside aria-label="Resumo do pedido" className="order-first rounded-2xl bg-primary p-4 shadow-xs ring-1 ring-secondary lg:sticky lg:top-6 lg:order-none">
                        {/* Mesma linha da marca da oferta, no lugar da capa do evento. Sem o selo de
                            desconto: o desconto já aparece nos itens */}
                        <MarcaServico servico={servico} semSelo />

                        <div className="my-4 border-t border-secondary" />

                        <p className="text-md font-bold text-primary">Itens</p>
                        <div className="mt-3 flex flex-col gap-2 text-sm">
                            <div className="flex items-start justify-between gap-3">
                                <p className="flex gap-2 text-secondary">
                                    {/* Proteção: a quantidade é a de ingressos protegidos */}
                                    <span className="font-semibold text-primary">{pedido.ingressos ?? 1}</span>
                                    <span>{pedido.ingressos ? servico.item : nomeItem(pedido)}</span>
                                </p>
                                <span className="font-semibold text-primary tabular-nums">{brl(pedido.valor)}</span>
                            </div>
                            {servico.desconto > 0 && (
                                <div className="flex items-baseline justify-between gap-3 pl-4">
                                    <span className="text-secondary">Desconto de {Math.round(servico.desconto * 100)}%</span>
                                    <span className="font-semibold text-success-primary tabular-nums">− {brl(pedido.valor - valorFinal(servico, pedido.valor))}</span>
                                </div>
                            )}
                        </div>

                        <div className="my-4 border-t border-secondary" />

                        <div className="flex items-baseline justify-between gap-3">
                            <span className="text-md font-bold text-primary">Total a pagar</span>
                            <span className="text-lg font-bold text-primary tabular-nums">{brl(total)}</span>
                        </div>

                        {rodapeResumo && <div className="mt-4 hidden lg:block">{rodapeResumo}</div>}
                    </aside>
                </div>
            </main>
        </div>
    );
}
