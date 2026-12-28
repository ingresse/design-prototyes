import { useEffect, useLayoutEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { ChevronRight } from "@untitledui/icons";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/base/buttons/button";
import { cx } from "@/utils/cx";
import { useForceLightTheme } from "../../utils/use-force-light-theme";
import { TopoEvento } from "../components/contexto-evento";
import { FundoPagina } from "../components/fundo-pagina";
import { CartaoProdutoGrade, ItensResumoEditaveis } from "../components/loja/cartao-produto";
import { BASE_LOJA, MarcaLoja } from "../components/loja/pecas-loja";
import { ResumoCelular } from "../components/moldura-checkout";
import { SeloServico } from "../components/selo-servico";
import { Topo, TopoComImagem } from "../components/topo";
import { EVENTO_LOJA, LOJA, PRODUTOS_VITRINE } from "../data/loja";
import { SERVICOS, brl, textoDoEvento } from "../data/servicos";
import { totalSacola, useSacola } from "../utils/sacola";

/**
 * Loja oficial do evento numa página só: vitrine em grade com descrição e − 0 + embaixo de cada
 * produto (como a lista de ingressos). O resumo só aparece depois do primeiro item: no desktop, entra
 * à direita e a grade passa de 4 para 3 colunas; a página rola junto para o card que a pessoa tocou
 * ficar na mesma altura da tela (nunca sai da vista). No celular, é a barra fixa do rodapé, que abre
 * como gaveta. A recarga fecha a grade e leva à oferta dela, com checkout próprio.
 */
/** Entrada e saída do resumo. */
const MOVIMENTO = { duration: 0.45, ease: [0.2, 0, 0, 1] } as const;

export function Loja() {
    useForceLightTheme();
    const navigate = useNavigate();
    const linhas = useSacola();
    const evento = EVENTO_LOJA;
    const total = totalSacola(linhas);
    const temItens = linhas.length > 0;
    const pagar = () => navigate(`${BASE_LOJA}/checkout`);

    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    // Âncora de rolagem: quando o resumo entra ou sai, a grade muda de 4 para 3 colunas (e volta).
    // Guarda onde estava o card que a pessoa tocou (ou o primeiro visível) e, depois da troca,
    // rola a diferença para ele continuar na mesma altura da tela. Os cards deslizam da posição antiga
    // para a nova (FLIP), em vez de pular.
    const ultimoCard = useRef<HTMLElement | null>(null);
    const ancora = useRef<{ el: HTMLElement; topo: number; antes: Map<HTMLElement, DOMRect> } | null>(null);
    const tinhaItens = useRef(temItens);
    useEffect(() => {
        const marcar = (e: Event) => {
            const card = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-card-loja]");
            if (card) ultimoCard.current = card;
        };
        document.addEventListener("pointerdown", marcar, true);
        document.addEventListener("focusin", marcar, true);
        return () => {
            document.removeEventListener("pointerdown", marcar, true);
            document.removeEventListener("focusin", marcar, true);
        };
    }, []);
    if (tinhaItens.current !== temItens) {
        // Ainda com a grade antiga na tela: mede antes da troca
        tinhaItens.current = temItens;
        const cards = [...document.querySelectorAll<HTMLElement>("[data-card-loja]")];
        const visivel = cards.find((c) => c.getBoundingClientRect().bottom > 80);
        const el = ultimoCard.current?.isConnected ? ultimoCard.current : visivel;
        ancora.current = el ? { el, topo: el.getBoundingClientRect().top, antes: new Map(cards.map((c) => [c, c.getBoundingClientRect()])) } : null;
    }
    useLayoutEffect(() => {
        const a = ancora.current;
        ancora.current = null;
        if (!a || !window.matchMedia("(min-width: 1024px)").matches) return;
        const diferenca = a.el.getBoundingClientRect().top - a.topo;
        if (diferenca) window.scrollBy({ top: diferenca, behavior: "instant" as ScrollBehavior });
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        // Cada card sai de onde estava e desliza até o novo lugar (posição e largura)
        a.antes.forEach((antes, card) => {
            if (!card.isConnected) return;
            const agora = card.getBoundingClientRect();
            const dx = antes.left - agora.left;
            const dy = antes.top - agora.top;
            const escala = antes.width / agora.width;
            if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(escala - 1) < 0.01) return;
            card.animate(
                [
                    { transform: `translate(${dx}px, ${dy}px) scale(${escala})`, transformOrigin: "0 0" },
                    { transform: "none", transformOrigin: "0 0" },
                ],
                { duration: 500, easing: "cubic-bezier(0.2, 0, 0, 1)" },
            );
        });
        // Quando chega, o card tocado ganha um fundo um pouco mais escuro que a página (bg-tertiary),
        // estendido em volta dele com a sombra da mesma cor, que acende e apaga devagar
        const destaque = "var(--color-bg-tertiary)";
        a.el.animate(
            [
                { backgroundColor: "transparent", boxShadow: "0 0 0 12px transparent" },
                { backgroundColor: destaque, boxShadow: `0 0 0 12px ${destaque}`, offset: 0.3 },
                { backgroundColor: "transparent", boxShadow: "0 0 0 12px transparent" },
            ],
            { duration: 1600, delay: 250, easing: "ease-in-out" },
        );
    }, [temItens]);

    return (
        <FundoPagina className="lg:bg-secondary lg:pb-16">
            {/* Mobile: imagem do evento no topo, card da loja desliza por cima (como as ofertas de evento) */}
            <TopoComImagem>
                <TopoEvento evento={evento} />
            </TopoComImagem>
            <div className="hidden lg:block">
                <Topo comEvento={false} />
            </div>

            <main className="relative z-10 mx-auto -mt-[208px] w-full max-w-[1264px] lg:mt-0 lg:px-6 lg:pt-10">
                <div className="flex min-h-[calc(100dvh-72px)] flex-col gap-8 rounded-t-3xl bg-primary px-4 pt-8 pb-8 lg:min-h-0 lg:rounded-none lg:bg-transparent lg:p-0">
                    <header className="flex flex-col gap-6">
                        <MarcaLoja evento={evento} />
                        <div className="flex flex-col gap-2">
                            <h1 className="text-xl font-bold text-primary sm:text-display-xs lg:text-display-sm">{textoDoEvento(LOJA.titulo, evento)}</h1>
                            <p className="text-md text-tertiary lg:text-lg">{LOJA.legenda}</p>
                        </div>
                    </header>

                    {/* Desktop: 4 colunas; com o resumo, 3 (a âncora de rolagem mantém o card tocado na vista) */}
                    <div className="flex flex-col items-start lg:flex-row">
                        <ul className={cx("grid w-full min-w-0 flex-1 grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 lg:gap-x-6 lg:gap-y-10", temItens ? "lg:grid-cols-3" : "lg:grid-cols-4")}>
                            {PRODUTOS_VITRINE.filter((p) => !p.esgotado).map((p) => (
                                <li key={p.id} data-card-loja className="rounded-2xl">
                                    <CartaoProdutoGrade produto={p} linhas={linhas} />
                                </li>
                            ))}
                            <li data-card-loja className="rounded-2xl">
                                <CartaoRecarga />
                            </li>
                            {/* Esgotados sempre no fim, depois até da recarga */}
                            {PRODUTOS_VITRINE.filter((p) => p.esgotado).map((p) => (
                                <li key={p.id} data-card-loja className="rounded-2xl">
                                    <CartaoProdutoGrade produto={p} linhas={linhas} />
                                </li>
                            ))}
                        </ul>

                        <div className={cx("hidden shrink-0 self-stretch", temItens && "lg:block lg:w-[352px]")}>
                            <AnimatePresence initial={false}>
                                {temItens && (
                                    <motion.aside
                                        aria-label="Resumo da compra"
                                        key="resumo"
                                        initial={{ opacity: 0, x: 24 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: 24 }}
                                        transition={{ ...MOVIMENTO, delay: 0.12 }}
                                        className="sticky top-6 ml-8 flex w-80 flex-col gap-1 rounded-2xl bg-primary p-5 shadow-xs ring-1 ring-secondary"
                                    >
                                        <ItensResumoEditaveis linhas={linhas} comDivisor />
                                        <div className="-mx-5 flex flex-col gap-4 border-t border-secondary px-5 pt-4">
                                            <div className="flex items-baseline justify-between gap-3">
                                                <span className="text-md font-semibold text-primary">Total a pagar</span>
                                                <span className="text-lg font-bold text-primary tabular-nums">{brl(total)}</span>
                                            </div>
                                            <Button size="lg" color="primary" className="w-full" onClick={pagar}>
                                                {LOJA.sacola.cta}
                                            </Button>
                                        </div>
                                    </motion.aside>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>
                </div>
            </main>

            {/* Celular: resumo no rodapé, como no checkout de ingressos (só depois do primeiro item) */}
            {temItens && (
                <div className="lg:hidden">
                    <ResumoCelular
                        marca={<p className="text-md font-bold text-primary">Resumo da compra</p>}
                        itens={<ItensResumoEditaveis linhas={linhas} />}
                        total={total}
                        acao={
                            <Button size="xl" color="primary" className="w-full" onClick={pagar}>
                                {LOJA.sacola.cta}
                            </Button>
                        }
                    />
                </div>
            )}
        </FundoPagina>
    );
}

/** Recarga no fim da grade: mesmo formato dos produtos, com o selo da recarga; abre a oferta dela (checkout próprio). */
function CartaoRecarga() {
    const navigate = useNavigate();
    return (
        <button
            type="button"
            onClick={() => navigate("/novos-negocios/servicos-adicionais/meep")}
            className="group flex w-full flex-col gap-3 rounded-2xl text-left outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-4"
        >
            <span className="flex aspect-square w-full flex-col items-center justify-center gap-3 rounded-2xl bg-secondary p-4 text-center ring-1 ring-secondary">
                <SeloServico servico={SERVICOS.meep} tamanho="lg" className="transition duration-150 ease-out lg:group-hover:scale-105" />
                <span className="text-sm font-semibold text-primary sm:text-md">{LOJA.recarga.titulo}</span>
                <span className="text-xs text-tertiary sm:text-sm">{textoDoEvento(LOJA.recarga.apoio, EVENTO_LOJA)}</span>
            </span>
            <span className="flex items-center gap-1 px-0.5 text-sm font-semibold text-brand-secondary sm:text-md">
                {LOJA.recarga.acao}
                <ChevronRight className="size-4 transition duration-150 ease-out group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
        </button>
    );
}
