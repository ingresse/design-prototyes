import { useNavigate } from "react-router";
import { CheckCircle, ChevronRight, Minus, Plus, ShoppingBag02 } from "@untitledui/icons";
import { AnimatePresence, motion } from "motion/react";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { cx } from "@/utils/cx";
import { LIMITE_POR_PEDIDO, LOJA, type Produto } from "../../data/loja";
import { brl, textoDoEvento, type Evento } from "../../data/servicos";
import { lerPedidoLoja, nomeLinha, rotuloItens, totalSacola, unidades, type LinhaCompleta } from "../../utils/sacola";

export const BASE_LOJA = "/novos-negocios/servicos-adicionais/loja";

/** Selo da loja oficial (sacola em fundo rosa), no lugar do selo do parceiro dos serviços. */
export function SeloLoja({ tamanho = "md", className }: { tamanho?: "sm" | "md"; className?: string }) {
    return (
        <span className={cx("flex shrink-0 items-center justify-center bg-utility-pink-600 text-white", tamanho === "md" ? "size-12 rounded-xl" : "size-10 rounded-lg", className)}>
            <ShoppingBag02 className={tamanho === "md" ? "size-6" : "size-5"} aria-hidden="true" />
        </span>
    );
}

/** Linha da marca: selo + "Loja oficial" + nome do evento (como a linha da marca das ofertas). */
export function MarcaLoja({ evento }: { evento: Evento }) {
    return (
        <div className="flex items-center gap-3">
            <SeloLoja />
            <div className="flex min-w-0 flex-col">
                <span className="text-lg font-semibold text-primary">{LOJA.marca}</span>
                <span className="truncate text-sm text-tertiary">{evento.nome}</span>
            </div>
        </div>
    );
}

/** Selo de estado do produto, sobre a foto (vitrine e produto). */
export function SeloEstado({ produto, className }: { produto: Produto; className?: string }) {
    if (produto.esgotado)
        return (
            <Badge color="gray" type="pill-color" size="md" className={className}>
                {LOJA.esgotado}
            </Badge>
        );
    if (produto.ultimas)
        return (
            <Badge color="warning" type="pill-color" size="md" className={className}>
                {LOJA.ultimas}
            </Badge>
        );
    return null;
}

/** Card da vitrine: foto 1:1, nome e preço. Esgotado continua clicável (a página explica), com a foto apagada. */
export function CartaoProduto({ produto }: { produto: Produto }) {
    const navigate = useNavigate();
    return (
        <button
            type="button"
            onClick={() => navigate(`${BASE_LOJA}/${produto.id}`)}
            aria-label={`${produto.nome}, ${brl(produto.preco)}${produto.esgotado ? `, ${LOJA.esgotado.toLowerCase()}` : produto.ultimas ? `, ${LOJA.ultimas.toLowerCase()}` : ""}`}
            className="group flex flex-col gap-3 rounded-2xl text-left outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-4"
        >
            <span className="relative block overflow-hidden rounded-2xl bg-secondary ring-1 ring-secondary">
                <img
                    src={produto.cores[0].fotos[0]}
                    alt=""
                    className={cx("aspect-square w-full object-cover transition duration-300 ease-out lg:group-hover:scale-105", produto.esgotado && "opacity-50 grayscale")}
                />
                <SeloEstado produto={produto} className="absolute top-3 left-3" />
            </span>
            <span className="flex flex-col gap-0.5 px-0.5">
                <span className={cx("text-sm font-medium sm:text-md", produto.esgotado ? "text-tertiary" : "text-primary")}>{produto.nome}</span>
                <span className={cx("text-md font-semibold tabular-nums", produto.esgotado ? "text-tertiary" : "text-primary")}>{brl(produto.preco)}</span>
            </span>
        </button>
    );
}

/**
 * Quantidade com − e +: o + desabilita no limite por pedido (somando o que já está na sacola) e o apoio
 * muda para avisar. Uma região viva anuncia o número a cada mudança.
 */
export function SeletorQuantidade({
    nome,
    valor,
    onChange,
    maximo,
    comApoio = true,
    tamanho = "md",
}: {
    nome: string;
    valor: number;
    onChange: (v: number) => void;
    /** Quanto ainda cabe no pedido (limite menos o que já está na sacola, sem contar esta linha). */
    maximo: number;
    comApoio?: boolean;
    tamanho?: "sm" | "md";
}) {
    const noLimite = valor >= maximo;
    const id = `limite-${nome.replace(/\W+/g, "-").toLowerCase()}`;
    const botao = cx(
        "flex cursor-pointer items-center justify-center rounded-lg text-fg-secondary outline-focus-ring transition duration-100 ease-linear hover:bg-primary_hover focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent",
        tamanho === "md" ? "size-10" : "size-8",
    );
    return (
        <div className="flex flex-col gap-1.5">
            <div className={cx("inline-flex w-fit items-center gap-1 rounded-xl bg-primary p-1 ring-1 ring-primary ring-inset", tamanho === "sm" && "rounded-lg p-0.5")}>
                <button type="button" className={botao} onClick={() => onChange(valor - 1)} disabled={valor <= 1} aria-label={`Diminuir quantidade de ${nome}`}>
                    <Minus className="size-5" aria-hidden="true" />
                </button>
                <span className={cx("min-w-8 text-center font-semibold text-primary tabular-nums", tamanho === "md" ? "text-md" : "text-sm")} aria-hidden="true">
                    {valor}
                </span>
                <button
                    type="button"
                    className={botao}
                    onClick={() => onChange(valor + 1)}
                    disabled={noLimite}
                    aria-label={`Aumentar quantidade de ${nome}${noLimite ? `, limite de ${LIMITE_POR_PEDIDO} atingido` : ""}`}
                    aria-describedby={comApoio ? id : undefined}
                >
                    <Plus className="size-5" aria-hidden="true" />
                </button>
            </div>
            <span className="sr-only" aria-live="polite">
                Quantidade: {valor}
            </span>
            {comApoio && (
                <p id={id} className={cx("text-sm", noLimite ? "font-medium text-warning-primary" : "text-tertiary")}>
                    {noLimite ? LOJA.produto.limiteAtingido : LOJA.produto.limite}
                </p>
            )}
        </div>
    );
}

/**
 * Barra da sacola no celular (fixa no rodapé): quantidade de itens, total e "Ver sacola". Entra com um
 * deslize quando o primeiro item é adicionado.
 */
export function BarraSacola({ linhas }: { linhas: LinhaCompleta[] }) {
    const navigate = useNavigate();
    const n = unidades(linhas);
    return (
        <AnimatePresence>
            {n > 0 && (
                <motion.div
                    initial={{ y: "100%" }}
                    animate={{ y: 0 }}
                    exit={{ y: "100%" }}
                    transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
                    className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-3 border-t border-secondary bg-primary px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] lg:hidden"
                >
                    <p className="text-md font-semibold text-primary tabular-nums">
                        {rotuloItens(n)} · {brl(totalSacola(linhas))}
                    </p>
                    <Button size="lg" color="primary" iconLeading={ShoppingBag02} onClick={() => navigate(`${BASE_LOJA}/sacola`)}>
                        {LOJA.barra.verSacola}
                    </Button>
                </motion.div>
            )}
        </AnimatePresence>
    );
}

/** Botão da sacola no desktop (topo da vitrine e do produto), com a contagem. */
export function BotaoSacola({ linhas }: { linhas: LinhaCompleta[] }) {
    const navigate = useNavigate();
    const n = unidades(linhas);
    return (
        <Button size="md" color="secondary" iconLeading={ShoppingBag02} onClick={() => navigate(`${BASE_LOJA}/sacola`)} aria-label={`${LOJA.barra.verSacola}, ${rotuloItens(n)}`}>
            {n > 0 ? `${LOJA.barra.verSacola} · ${rotuloItens(n)}` : LOJA.barra.verSacola}
        </Button>
    );
}

/** Itens no resumo do checkout: "2× Camiseta Aurora · Preta · M" e o valor da linha. */
export function ItensResumoLoja({ linhas }: { linhas: LinhaCompleta[] }) {
    return (
        <>
            <p className="text-md font-bold text-primary">Itens</p>
            <ul className="mt-3 flex flex-col gap-2 text-sm">
                {linhas.map((l) => (
                    <li key={`${l.produto}-${l.cor}-${l.tamanho ?? ""}`} className="flex items-start justify-between gap-3">
                        <p className="flex gap-2 text-secondary">
                            <span className="font-semibold text-primary tabular-nums">{l.quantidade}×</span>
                            <span>{nomeLinha(l)}</span>
                        </p>
                        <span className="shrink-0 font-semibold text-primary tabular-nums">{brl(l.subtotal)}</span>
                    </li>
                ))}
            </ul>
        </>
    );
}

/** Onde retirar, no fim do resumo (sacola e pagamento). */
export function RetiradaResumo({ evento }: { evento: Evento }) {
    return (
        <div className="flex flex-col gap-0.5 rounded-xl bg-secondary p-3 text-sm">
            <span className="text-tertiary">{LOJA.checkout.retiradaRotulo}</span>
            <span className="font-semibold text-primary">{textoDoEvento(LOJA.checkout.retiradaValor, evento)}</span>
            <span className="text-tertiary">{LOJA.checkout.retiradaApoio}</span>
        </div>
    );
}

/**
 * Card da loja no Prepare seu rolê (mesmo desenho dos cards de serviço). Depois da compra, vira status
 * ("Seus produtos estão garantidos") e abre a confirmação com o QR code.
 */
export function CartaoLojaHub() {
    const navigate = useNavigate();
    const pedido = lerPedidoLoja();
    const comprado = !!pedido?.linhas.length;
    const titulo = comprado ? LOJA.hub.status.titulo : LOJA.hub.titulo;
    const apoio = comprado ? LOJA.hub.status.apoio.replace("{itens}", rotuloItens(unidades(pedido!.linhas))) : LOJA.hub.apoio;
    return (
        <button
            type="button"
            onClick={() => navigate(comprado ? `${BASE_LOJA}/confirmacao` : BASE_LOJA)}
            aria-label={comprado ? LOJA.hub.status.rotulo : LOJA.hub.rotulo}
            className={cx(
                "group flex w-full items-center gap-3 rounded-2xl p-4 text-left ring-1 outline-focus-ring transition duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-[0.98] sm:gap-4",
                comprado ? "bg-secondary ring-secondary" : "bg-primary shadow-xs ring-secondary lg:hover:-translate-y-0.5 lg:hover:shadow-md lg:hover:ring-primary",
            )}
        >
            <span className="relative shrink-0">
                <SeloLoja className="transition duration-150 ease-out lg:group-hover:scale-105" />
                {comprado && (
                    <span className="absolute -right-1.5 -bottom-1.5 flex size-5 items-center justify-center rounded-full bg-primary">
                        <CheckCircle className="size-5 text-fg-success-primary" aria-hidden="true" />
                    </span>
                )}
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-md font-semibold text-primary">{titulo}</span>
                <span className="text-sm text-tertiary">{apoio}</span>
            </span>
            {comprado ? (
                <span className="flex shrink-0 items-center gap-0.5 text-sm font-semibold text-secondary">
                    <span className="hidden sm:inline">{LOJA.hub.status.acao}</span>
                    <ChevronRight className="size-5 text-fg-quaternary" aria-hidden="true" />
                </span>
            ) : (
                <ChevronRight className="size-5 shrink-0 text-fg-quaternary transition duration-150 ease-out group-hover:translate-x-1 group-hover:text-fg-secondary" aria-hidden="true" />
            )}
        </button>
    );
}
