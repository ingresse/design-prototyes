import { useEffect, useRef, useState } from "react";
import { Trash01 } from "@untitledui/icons";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { cx } from "@/utils/cx";
import { LIMITE_POR_PEDIDO, LOJA, type Produto } from "../../data/loja";
import { brl } from "../../data/servicos";
import { definirQuantidade, esvaziar, naSacola, nomeLinha, restaurar, type LinhaCompleta } from "../../utils/sacola";
import { DURACAO_FESTA_MS, EstouroConfete } from "./confete";
import { SeletorQuantidade, SeloEstado } from "./pecas-loja";

/**
 * Card da vitrine em grade: foto, nome, descrição, preço e um botão só, na largura do card. A
 * quantidade se ajusta no resumo ("Seus produtos"), então a grade não repete o − +.
 * - "Eu quero" põe uma unidade no resumo; aí o botão fica desabilitado como "Já tá levando" (a
 *   quantidade e o remover ficam em "Seus produtos"). Tirar do resumo libera o botão de novo.
 * - Cada item é um produto só, já com cor e tamanho no nome (a plataforma ainda não tem variações).
 * - Esgotado: foto apagada e selo, sem botão (fica sempre no fim da vitrine).
 */
export function CartaoProdutoGrade({ produto, linhas }: { produto: Produto; linhas: LinhaCompleta[] }) {
    const noResumo = naSacola(linhas, produto.id) > 0;
    const esgotado = !!produto.esgotado;
    const idBase = `produto-${produto.id}`;
    const [anuncio, setAnuncio] = useState("");
    const [estouro, setEstouro] = useState(0);
    // Fases do toque: "espera" (a grade está se reorganizando: o botão segue "Eu quero" enquanto o card
    // desliza) → "festa" (comemoração dentro do CTA) → fim (desabilitado "Já tá levando")
    const [fase, setFase] = useState<"espera" | "festa" | null>(null);
    const timers = useRef<number[]>([]);
    useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

    // Para leitor de tela: "Camiseta Aurora Preta · M" vira "Camiseta Aurora Preta, tamanho M"
    const falado = produto.nome.replace(/ · /g, ", tamanho ");
    const comNome = (t: string) => t.replace("{produto}", falado);

    const quero = () => {
        if (noResumo) return;
        definirQuantidade(produto.id, 1);
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            // Primeiro item no desktop: a grade passa de 4 para 3 colunas e o card desliza (500 ms).
            // A comemoração espera o card chegar, pra uma coisa acontecer de cada vez.
            const reorganiza = linhas.length === 0 && window.matchMedia("(min-width: 1024px)").matches;
            const espera = reorganiza ? 550 : 0;
            timers.current.forEach((t) => window.clearTimeout(t));
            setFase(reorganiza ? "espera" : "festa");
            if (!reorganiza) setEstouro((n) => n + 1);
            timers.current = [
                ...(reorganiza
                    ? [
                          window.setTimeout(() => {
                              setFase("festa");
                              setEstouro((n) => n + 1);
                          }, espera),
                      ]
                    : []),
                window.setTimeout(() => setFase(null), espera + DURACAO_FESTA_MS - 100),
            ];
        }
        const total = brl(linhas.reduce((t, l) => t + l.subtotal, 0) + produto.preco);
        setAnuncio(comNome(LOJA.botao.anuncio).replace("{total}", total));
    };

    const rotulo = fase === "festa" ? "\u00a0" : fase === "espera" || !noResumo ? LOJA.botao.adicionar : LOJA.botao.noResumo;
    // Desabilitado só depois da comemoração (na espera e na festa o botão mantém o visual ativo)
    const desabilitado = noResumo && fase === null;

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
            {/* Esgotado: só o selo e a foto apagada, sem botão */}
            {!esgotado && (
                <>
                    {/* Confete estoura do botão no "Eu quero" */}
                    <div className="relative">
                    {/* No resumo: desabilitado de verdade (DS: sem hover, sem cursor de clique); o anúncio do toque já disse onde ajustar */}
                    <Button
                        size="lg"
                        color="secondary"
                        className={cx("w-full", noResumo && "pointer-events-none")}
                        isDisabled={desabilitado}
                        aria-label={noResumo ? undefined : comNome(LOJA.botao.rotuloAdicionar)}
                        onClick={quero}
                    >
                        <AnimatePresence mode="wait" initial={false}>
                            <motion.span key={rotulo} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }}>
                                {rotulo}
                            </motion.span>
                        </AnimatePresence>
                    </Button>
                        {estouro > 0 && <EstouroConfete key={estouro} />}
                    </div>
                    <span className="sr-only" aria-live="polite">
                        {anuncio}
                    </span>
                </>
            )}
        </article>
    );
}

/** Tira tudo do resumo e mostra o aviso com "Desfazer" (devolve o resumo como estava). */
function limparResumo(linhas: LinhaCompleta[]) {
    const antes = linhas.map(({ produto, quantidade }) => ({ produto, quantidade }));
    esvaziar();
    // O resumo some: o foco vai para o título da loja, pra não se perder
    document.getElementById("loja-titulo")?.focus();
    toast(LOJA.lista.limpo, { action: { label: LOJA.lista.desfazer, onClick: () => restaurar(antes) }, duration: 8000 });
}

/**
 * Itens do resumo da loja, editáveis e enxutos: título, foto pequena, nome em até duas
 * linhas, subtotal e, na mesma linha, − + compacto e remover.
 */
export function ItensResumoEditaveis({
    linhas,
    comDivisor = false,
}: {
    linhas: LinhaCompleta[];
    /** Card do desktop (padding 20): linha de ponta a ponta sob o título e lista com rolagem própria. */
    comDivisor?: boolean;
}) {
    return (
        <div className={cx("flex flex-col gap-4", comDivisor && "min-h-0 flex-1")}>
            <div className={cx("flex items-center justify-between gap-3", comDivisor && "-mx-5 border-b border-secondary px-5 pb-4")}>
                <p className="text-lg font-bold text-primary">{LOJA.lista.itensTitulo}</p>
                {/* Limpa tudo de uma vez; o aviso deixa desfazer */}
                <Button size="sm" color="link-gray" aria-label={LOJA.lista.limparRotulo} onClick={() => limparResumo(linhas)}>
                    {LOJA.lista.limpar}
                </Button>
            </div>
            {/* 28px entre um produto e outro; no desktop, só a lista rola (título e total ficam sempre à vista) */}
            <ul className={cx("flex flex-col pb-4", comDivisor && "-mx-5 min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-1")}>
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
                                className="shrink-0 overflow-hidden"
                            >
                                <div className={cx("flex gap-3", i > 0 && "pt-7")}>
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
