import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronUp, HelpCircle, Share06 } from "@untitledui/icons";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/base/buttons/button";
import { cx } from "@/utils/cx";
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
/** Resumo montado por fora (loja oficial: vários itens), no lugar do resumo de um serviço. */
export interface ResumoCustom {
    /** Nome na barra do produto. */
    nome: string;
    marca: ReactNode;
    itens: ReactNode;
    total: number;
    /** Bloco extra depois do total (ex.: onde retirar). */
    extra?: ReactNode;
}

export function MolduraCheckout({
    pedido,
    resumo,
    titulo,
    onVoltar,
    rotuloVoltar,
    rodapeResumo,
    children,
}: {
    pedido?: ItemPedido;
    resumo?: ResumoCustom;
    titulo: string;
    onVoltar: () => void;
    rotuloVoltar: string;
    /** Ação no fim do resumo (ex.: "Ir para o pagamento"). */
    rodapeResumo?: ReactNode;
    children: ReactNode;
}) {
    const tempo = useTempoRestante();
    const servico = pedido?.servico;
    const nome = resumo?.nome ?? servico?.marca?.nome ?? servico?.item ?? "";
    const total = resumo?.total ?? (pedido ? totalPedido(pedido) : 0);
    const marca = resumo?.marca ?? (servico && <MarcaServico servico={servico} semSelo />);
    const itens = resumo?.itens ?? (pedido && <ItensResumo pedido={pedido} />);
    // Etapa com ação própria (endereço): no celular, resumo na barra do rodapé, como no checkout de
    // ingressos. O pagamento ("Finalizar pedido") segue como era: resumo em card antes dos métodos.
    const etapaComAcao = !!rodapeResumo;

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
                {/* Endereço: no celular o tempo fica embaixo do título, que é longo */}
                <div className={cx("flex justify-between gap-4", etapaComAcao ? "flex-col gap-1 sm:flex-row sm:items-center sm:gap-4" : "items-center")}>
                    <h1 className="text-xl font-bold text-primary">{titulo}</h1>
                    <p className="text-xs text-secondary tabular-nums">Tempo restante: {tempo}</p>
                </div>

                <div className={cx("mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_448px]", !etapaComAcao && "lg:mt-8")}>
                    <div className="flex min-w-0 flex-col">{children}</div>

                    {/* Resumo do pedido: card à direita no desktop. No celular, no pagamento, vem antes dos
                        métodos; no endereço, vira a barra do rodapé */}
                    <aside
                        aria-label="Resumo do pedido"
                        className={cx("rounded-2xl bg-primary p-4 shadow-xs ring-1 ring-secondary lg:sticky lg:top-6 lg:order-none lg:block", etapaComAcao ? "hidden" : "order-first")}
                    >
                        {marca}
                        <div className="my-4 border-t border-secondary" />
                        {itens}
                        <div className="my-4 border-t border-secondary" />
                        <TotalResumo total={total} />
                        {resumo?.extra && <div className="mt-4">{resumo.extra}</div>}
                        {rodapeResumo && <div className="mt-4">{rodapeResumo}</div>}
                    </aside>
                </div>
            </main>

            {/* Resumo do pedido no celular: barra fixa no rodapé que abre como gaveta, igual ao checkout de ingressos */}
            {etapaComAcao && <ResumoCelular marca={marca} itens={itens} extra={resumo?.extra} total={total} acao={rodapeResumo} />}
        </div>
    );
}

/** Itens do pedido: quantidade, nome, valor e desconto. Mesmo conteúdo no card (desktop) e na gaveta (celular). */
function ItensResumo({ pedido }: { pedido: ItemPedido }) {
    const { servico } = pedido;
    return (
        <>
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
        </>
    );
}

function TotalResumo({ total }: { total: number }) {
    return (
        <div className="flex items-baseline justify-between gap-3">
            <span className="text-md font-bold text-primary">Total a pagar</span>
            <span className="text-lg font-bold text-primary tabular-nums">{brl(total)}</span>
        </div>
    );
}

/**
 * Celular: "Resumo da compra" preso no rodapé, com total e a ação da etapa sempre à vista; a aba abre
 * a gaveta com a marca e os itens (fundo escurecido; toque fora ou na aba fecha). Igual ao checkout
 * de ingressos em produção.
 */
export function ResumoCelular({
    marca,
    titulo = "Resumo da compra",
    itens,
    extra,
    total,
    acao,
    entrar = false,
}: {
    /** Sobe do rodapé ao aparecer (loja: a barra nasce com o primeiro produto, antes da foto pousar). */
    entrar?: boolean;
    /** Marca no topo da gaveta aberta (com divisor); a loja não usa, a gaveta abre direto na lista. */
    marca?: ReactNode;
    /** Rótulo da dobra (padrão "Resumo da compra"; a loja usa a bolsa com "Seus produtos"). */
    titulo?: ReactNode;
    itens: ReactNode;
    extra?: ReactNode;
    total: number;
    acao?: ReactNode;
}) {
    const [aberto, setAberto] = useState(false);
    const barra = useRef<HTMLDivElement>(null);
    const [altura, setAltura] = useState(0);

    // Reserva no fim da página a altura da barra fechada, para ela não cobrir o conteúdo
    useEffect(() => {
        const el = barra.current;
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

            <AnimatePresence>
                {aberto && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        onClick={() => setAberto(false)}
                        className="fixed inset-0 z-40 bg-overlay/70 lg:hidden"
                    />
                )}
            </AnimatePresence>

            <motion.div
                ref={barra}
                initial={entrar ? { y: "100%" } : false}
                animate={{ y: 0 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="fixed inset-x-0 bottom-0 z-50 flex flex-col rounded-t-2xl bg-primary shadow-xl ring-1 ring-secondary lg:hidden"
            >
                <button
                    type="button"
                    onClick={() => setAberto((a) => !a)}
                    aria-expanded={aberto}
                    data-resumo-dobra
                    className="flex items-center justify-between gap-3 border-b border-secondary px-4 py-3 text-sm font-semibold text-primary outline-focus-ring focus-visible:outline-2"
                >
                    {titulo}
                    <ChevronUp className={cx("size-5 text-fg-quaternary transition-transform duration-300", aberto && "rotate-180")} aria-hidden="true" />
                </button>

                <AnimatePresence initial={false}>
                    {aberto && (
                        <motion.div
                            initial={{ height: 0 }}
                            animate={{ height: "auto" }}
                            exit={{ height: 0 }}
                            transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
                            className="overflow-hidden"
                        >
                            <div className="max-h-[50vh] overflow-y-auto border-b border-secondary p-4">
                                {marca && (
                                    <>
                                        {marca}
                                        <div className="my-4 border-t border-secondary" />
                                    </>
                                )}
                                {itens}
                                {extra && <div className="mt-4">{extra}</div>}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                <div className="flex flex-col gap-3 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
                    <TotalResumo total={total} />
                    {acao}
                </div>
            </motion.div>
        </>
    );
}
