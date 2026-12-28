import { Trash01 } from "@untitledui/icons";
import { AnimatePresence, motion } from "motion/react";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { cx } from "@/utils/cx";
import { LIMITE_POR_PEDIDO, LOJA, type Produto } from "../../data/loja";
import { brl } from "../../data/servicos";
import { definirQuantidade, naSacola, nomeLinha, type LinhaCompleta } from "../../utils/sacola";
import { SeletorQuantidade, SeloEstado } from "./pecas-loja";

/**
 * Card da vitrine em grade, com a compra embaixo (como a lista de ingressos do checkout): foto, nome,
 * preço, descrição e − 0 +. O número é o que está no resumo: o + adiciona, o − tira.
 * - Cada item é um produto só, já com cor e tamanho no nome (a plataforma ainda não tem variações).
 * - No limite por pedido, o + desabilita e "Até 4 por pedido" fica em destaque.
 * - Esgotado: foto apagada e selo, sem seletor (fica sempre no fim da vitrine).
 */
export function CartaoProdutoGrade({ produto, linhas }: { produto: Produto; linhas: LinhaCompleta[] }) {
    const quantidade = naSacola(linhas, produto.id);
    const esgotado = !!produto.esgotado;
    const noLimite = quantidade >= LIMITE_POR_PEDIDO;
    const idBase = `produto-${produto.id}`;

    return (
        <article aria-labelledby={`${idBase}-nome`} className="flex h-full flex-col gap-3">
            <div className="relative overflow-hidden rounded-2xl bg-secondary ring-1 ring-secondary">
                <img src={produto.foto} alt="" className={cx("aspect-square w-full object-cover", esgotado && "opacity-50 grayscale")} />
                <SeloEstado produto={produto} className="absolute top-3 left-3" />
            </div>
            {/* Título e descrição juntos; o preço, maior, um pouco mais afastado */}
            <div className="flex flex-1 flex-col gap-3 px-0.5">
                <div className="flex flex-col gap-1">
                    <h2 id={`${idBase}-nome`} className={cx("text-sm font-semibold sm:text-md", esgotado ? "text-tertiary" : "text-primary")}>
                        {produto.nome}
                    </h2>
                    <p className="line-clamp-3 text-sm text-tertiary">{produto.descricao}</p>
                </div>
                <p className={cx("text-lg font-bold tabular-nums", esgotado ? "text-tertiary" : "mt-auto text-primary")}>{brl(produto.preco)}</p>
            </div>
            {/* Esgotado: só o selo e a foto apagada, sem seletor */}
            {!esgotado && (
                <div className="flex flex-col gap-1.5">
                    <SeletorQuantidade nome={produto.nome} valor={quantidade} onChange={(q) => definirQuantidade(produto.id, q)} maximo={LIMITE_POR_PEDIDO} minimo={0} comApoio={false} larguraTotal />
                    <p className={cx("px-0.5 text-xs", noLimite ? "font-medium text-warning-primary" : "text-tertiary")}>{LOJA.produto.limite}</p>
                </div>
            )}
        </article>
    );
}

/**
 * Itens do resumo da loja, editáveis e enxutos: título, foto pequena, nome em até duas
 * linhas, subtotal e, na mesma linha, − + compacto e remover.
 */
export function ItensResumoEditaveis({ linhas, comDivisor = false }: { linhas: LinhaCompleta[]; /** Linha de ponta a ponta sob o título (card do desktop, padding 20). */ comDivisor?: boolean }) {
    return (
        <div className="flex flex-col gap-4">
            <p className={cx("text-lg font-bold text-primary", comDivisor && "-mx-5 border-b border-secondary px-5 pb-4")}>
                {LOJA.lista.itensTitulo}
            </p>
            {/* 24px entre um produto e outro */}
            <ul className="flex flex-col pb-4">
                <AnimatePresence initial={false}>
                    {linhas.map((l, i) => {
                        const nome = nomeLinha(l);
                        return (
                            <motion.li
                                key={l.produto}
                                layout="position"
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
                                className="overflow-hidden"
                            >
                                <div className={cx("flex gap-3", i > 0 && "pt-6")}>
                                    <img src={l.foto} alt="" className="size-12 shrink-0 rounded-lg bg-secondary object-cover ring-1 ring-secondary" />
                                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                                        <div className="flex items-start justify-between gap-3 text-sm">
                                            <span className="line-clamp-2 font-medium text-secondary">{nome}</span>
                                            <span className="shrink-0 font-semibold text-primary tabular-nums">{brl(l.subtotal)}</span>
                                        </div>
                                        <div className="flex items-center justify-between gap-2">
                                            <SeletorQuantidade nome={nome} valor={l.quantidade} onChange={(q) => definirQuantidade(l.produto, q)} maximo={LIMITE_POR_PEDIDO} comApoio={false} tamanho="sm" />
                                            {/* Button utility do DS, com 36px de altura, como o seletor ao lado */}
                                            <ButtonUtility
                                                color="secondary"
                                                size="sm"
                                                icon={Trash01}
                                                tooltip="Remover"
                                                aria-label={`Remover ${nome.replace(/ · /g, ", ")}`}
                                                onClick={() => definirQuantidade(l.produto, 0)}
                                                className="size-9 rounded-lg"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </motion.li>
                        );
                    })}
                </AnimatePresence>
            </ul>
        </div>
    );
}
