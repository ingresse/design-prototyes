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
import { DURACAO_FESTA_MS, FestaBotao, rastroDoVoo } from "./cimatica";
import { DescricaoProduto } from "./descricao-produto";
import { SeletorQuantidade, SeloEstado } from "./pecas-loja";

/**
 * Itens que acabaram de entrar e esperam a foto chegar: no resumo, o item fica fechado (altura 0)
 * enquanto a foto voa; o espaço abre na reta final do voo ("loja:abrir") e as informações aparecem
 * quando a foto pousa ("loja:chegou").
 */
const aguardandoVoo = new Set<string>();
const aguardandoAbrir = new Set<string>();

/** O item ainda está voando até o resumo (o total também espera ele pousar). */
export const estaVoando = (id: string) => aguardandoVoo.has(id);

/**
 * Sequência do "Eu quero", uma micro-interação depois da outra: 1) o botão fica vermelho e mostra
 * "Já tá levando" em branco (fica assim durante o voo); 2) a foto sai do card e voa até "Seus
 * produtos" (0,7 s); 3) na reta final, o espaço do item abre (0,28 s) e termina junto com o pouso;
 * 4) ao pousar, as informações do item aparecem e ele pisca.
 */
const INICIO_VOO_MS = 650;
const DURACAO_VOO_MS = 700;
const ABRIR_ESPACO_MS = 280;

const suave = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * Voo do produto até "Seus produtos": uma cópia da foto sai do card em arco e encolhe até a miniatura
 * do item no resumo (desktop) ou até a barra do rodapé (celular). O item novo entra no fim da lista,
 * que rola até o fim (quem quiser ver os primeiros, sobe). Como o espaço abre durante o voo, o destino
 * é medido a cada quadro. Sai depois da comemoração no botão (INICIO_VOO_MS).
 */
function voarParaResumo(origem: HTMLImageElement | null, id: string, atraso = INICIO_VOO_MS) {
    const abrir = () => {
        if (aguardandoAbrir.delete(id)) window.dispatchEvent(new CustomEvent("loja:abrir", { detail: id }));
    };
    const chegou = () => {
        abrir();
        aguardandoVoo.delete(id);
        window.dispatchEvent(new CustomEvent("loja:chegou", { detail: id }));
    };
    const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(() => {
        const lista = [...document.querySelectorAll<HTMLElement>("[data-resumo-lista]")].find((e) => e.offsetParent);
        if (!origem || reduzir) return chegou();
        // Destino: o item na lista à vista (V1 desktop); se não houver, a bolsa da V2 ou a barra do celular
        const visivel = (seletor: string) => [...document.querySelectorAll<HTMLElement>(seletor)].find((e) => e.getBoundingClientRect().width > 0);
        const alvo = lista?.querySelector<HTMLElement>(`[data-resumo-item="${id}"] img`) ?? visivel("[data-resumo-sacola]") ?? visivel("[data-resumo-celular]");
        if (!alvo) return chegou();
        const a = origem.getBoundingClientRect();
        const copia = origem.cloneNode() as HTMLImageElement;
        Object.assign(copia.style, {
            position: "fixed",
            left: `${a.left}px`,
            top: `${a.top}px`,
            width: `${a.width}px`,
            height: `${a.height}px`,
            borderRadius: "16px",
            objectFit: "cover",
            zIndex: "60",
            pointerEvents: "none",
            boxShadow: "0 12px 24px -6px rgb(0 0 0 / 0.25)",
        });
        copia.setAttribute("aria-hidden", "true");
        document.body.append(copia);
        let voando = true;
        rastroDoVoo(copia, () => voando);
        const inicio = performance.now();
        const quadro = (agora: number) => {
            const t = Math.min(1, (agora - inicio) / DURACAO_VOO_MS);
            if (t >= 1 - ABRIR_ESPACO_MS / DURACAO_VOO_MS) abrir();
            // A lista acompanha o espaço abrindo (o item novo fica sempre à vista, no fim)
            if (lista) lista.scrollTop = lista.scrollHeight;
            const b = alvo.getBoundingClientRect();
            const escala = Math.min(b.width, 48) / a.width;
            const e = suave(t);
            const dx = (b.left + b.width / 2 - (a.left + a.width / 2)) * e;
            const dy = (b.top + b.height / 2 - (a.top + a.height / 2)) * e - 80 * Math.sin(Math.PI * e);
            copia.style.transform = `translate(${dx}px, ${dy}px) scale(${1 + (escala - 1) * e})`;
            copia.style.opacity = String(e < 0.45 ? 1 : 1 - 0.4 * ((e - 0.45) / 0.55));
            if (t < 1) return void requestAnimationFrame(quadro);
            voando = false;
            copia.remove();
            chegou();
        };
        requestAnimationFrame(quadro);
    }, atraso);
}

/**
 * Card da vitrine em grade: foto, nome, descrição, preço e um botão só, na largura do card. A
 * quantidade se ajusta no resumo ("Seus produtos"), então a grade não repete o − +.
 * - "Eu quero" põe uma unidade no resumo; aí o botão fica desabilitado como "Já tá levando" (a
 *   quantidade e o remover ficam em "Seus produtos"). Tirar do resumo libera o botão de novo.
 * - Cada item é um produto só, já com cor e tamanho no nome (a plataforma ainda não tem variações).
 * - Esgotado: foto apagada e selo, sem botão (fica sempre no fim da vitrine).
 */
export function CartaoProdutoGrade({
    produto,
    linhas,
    reorganizaNoPrimeiro = true,
}: {
    produto: Produto;
    linhas: LinhaCompleta[];
    /** V1: no primeiro item, a grade passa de 4 para 3 colunas e a comemoração espera. V2 não reorganiza. */
    reorganizaNoPrimeiro?: boolean;
}) {
    const noResumo = naSacola(linhas, produto.id) > 0;
    const esgotado = !!produto.esgotado;
    const idBase = `produto-${produto.id}`;
    const [anuncio, setAnuncio] = useState("");
    const [estouro, setEstouro] = useState(0);
    // Fases do toque: "espera" (a grade está se reorganizando: o botão segue "Eu quero" enquanto o card
    // desliza) → "festa" (comemoração dentro do CTA) → fim (desabilitado "Já tá levando")
    const [fase, setFase] = useState<"espera" | "festa" | null>(null);
    const timers = useRef<number[]>([]);
    const fotoRef = useRef<HTMLImageElement>(null);
    useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

    // Para leitor de tela: "Camiseta Aurora Preta · M" vira "Camiseta Aurora Preta, tamanho M"
    const falado = produto.nome.replace(/ · /g, ", tamanho ");
    const comNome = (t: string) => t.replace("{produto}", falado);

    // Botão vermelho com "Já tá levando" e, logo depois, a foto voa com o rastro
    const festejar = () => {
        setEstouro((n) => n + 1);
        voarParaResumo(fotoRef.current, produto.id);
    };

    const quero = () => {
        if (noResumo) return;
        aguardandoVoo.add(produto.id);
        aguardandoAbrir.add(produto.id);
        definirQuantidade(produto.id, 1);
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) voarParaResumo(null, produto.id, 280);
        else {
            // Primeiro item no desktop: a grade passa de 4 para 3 colunas e o card desliza (500 ms).
            // A comemoração espera o card chegar, pra uma coisa acontecer de cada vez.
            const reorganiza = reorganizaNoPrimeiro && linhas.length === 0 && window.matchMedia("(min-width: 1024px)").matches;
            const espera = reorganiza ? 550 : 0;
            timers.current.forEach((t) => window.clearTimeout(t));
            setFase(reorganiza ? "espera" : "festa");
            if (!reorganiza) festejar();
            timers.current = [
                ...(reorganiza
                    ? [
                          window.setTimeout(() => {
                              setFase("festa");
                              festejar();
                          }, espera),
                      ]
                    : []),
                window.setTimeout(() => setFase(null), espera + DURACAO_FESTA_MS - 100),
            ];
        }
        const total = brl(linhas.reduce((t, l) => t + l.subtotal, 0) + produto.preco);
        setAnuncio(comNome(LOJA.botao.anuncio).replace("{total}", total));
    };

    // Na festa, o "Já tá levando" branco fica por cima (FestaBotao); embaixo já está o mesmo texto
    const rotulo = fase === "espera" || !noResumo ? LOJA.botao.adicionar : LOJA.botao.noResumo;
    // Desabilitado só depois da comemoração (na espera e na festa o botão mantém o visual ativo)
    const desabilitado = noResumo && fase === null;

    return (
        <article aria-labelledby={`${idBase}-nome`} className="flex h-full flex-col gap-3">
            <div className="relative overflow-hidden rounded-2xl bg-secondary ring-1 ring-secondary">
                <img ref={fotoRef} src={produto.foto} alt="" className={cx("aspect-square w-full object-cover", esgotado && "opacity-50 grayscale")} />
                <SeloEstado produto={produto} className="absolute top-3 left-3" />
            </div>
            {/* Título e descrição juntos; o preço, maior, um pouco mais afastado */}
            <div className="flex flex-1 flex-col gap-3 px-0.5">
                <div className="flex flex-col gap-1">
                    <h2 id={`${idBase}-nome`} className={cx("text-sm font-semibold sm:text-md", esgotado ? "text-tertiary" : "text-primary")}>
                        {produto.nome}
                    </h2>
                    <DescricaoProduto nome={produto.nome} descricao={produto.descricao} falado={falado} />
                </div>
                <p className={cx("text-lg font-bold tabular-nums", esgotado ? "text-tertiary" : "mt-auto text-primary")}>{brl(produto.preco)}</p>
            </div>
            {/* Esgotado: só o selo e a foto apagada, sem botão */}
            {!esgotado && (
                <>
                    {/* Comemoração dentro do botão no "Eu quero" */}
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
                        {estouro > 0 && <FestaBotao key={estouro} rotulo={LOJA.botao.noResumo} />}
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
export function limparResumo(linhas: LinhaCompleta[]) {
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
    semCabecalho = false,
}: {
    linhas: LinhaCompleta[];
    /** Sacola da V2: o título e o "Limpar tudo" ficam no cabeçalho do painel. */
    semCabecalho?: boolean;
    /** Card do desktop (padding 20): linha de ponta a ponta sob o título e lista com rolagem própria. */
    comDivisor?: boolean;
}) {
    // Quando a foto que voou do card pousa, as informações do item aparecem e ele pisca em vermelho
    // bem clarinho (até lá, o item fica só com o espaço reservado)
    const listaRef = useRef<HTMLUListElement>(null);
    const [, atualizar] = useState(0);
    useEffect(() => {
        const chegou = (e: Event) => {
            const id = (e as CustomEvent<string>).detail;
            atualizar((n) => n + 1);
            const linha = listaRef.current?.querySelector<HTMLElement>(`[data-resumo-item="${id}"] [data-resumo-linha]`);
            if (!linha || !linha.offsetParent) return;
            linha.animate([{ backgroundColor: "var(--color-bg-brand-primary)" }, { backgroundColor: "transparent" }], { duration: 1200, easing: "ease-out" });
            linha.querySelector("img")?.animate([{ transform: "scale(1)" }, { transform: "scale(1.12)" }, { transform: "scale(1)" }], { duration: 350, easing: "ease-out" });
        };
        // A foto está chegando: abre o espaço do item
        const abrir = () => atualizar((n) => n + 1);
        window.addEventListener("loja:chegou", chegou);
        window.addEventListener("loja:abrir", abrir);
        return () => {
            window.removeEventListener("loja:chegou", chegou);
            window.removeEventListener("loja:abrir", abrir);
        };
    }, []);

    return (
        <div className={cx("flex flex-col gap-4", comDivisor && "min-h-0 flex-1")}>
            {!semCabecalho && (
            <div className={cx("flex items-center justify-between gap-3", comDivisor && "-mx-5 border-b border-secondary px-5 pb-4")}>
                <p className="text-lg font-bold text-primary">{LOJA.lista.itensTitulo}</p>
                {/* Limpa tudo de uma vez; o aviso deixa desfazer */}
                <Button size="sm" color="link-gray" aria-label={LOJA.lista.limparRotulo} onClick={() => limparResumo(linhas)}>
                    {LOJA.lista.limpar}
                </Button>
            </div>
            )}
            {/* 28px entre um produto e outro (8 + 12 + 8); o mais novo entra no fim e a lista rola até ele; no desktop, só a lista rola (título e total ficam sempre à vista) */}
            <ul ref={listaRef} data-resumo-lista className={cx("flex flex-col pb-2", comDivisor && "-mx-5 min-h-0 flex-1 overflow-y-auto overscroll-contain px-5")}>
                <AnimatePresence initial={false}>
                    {linhas.map((l, i) => {
                        const nome = nomeLinha(l);
                        return (
                            <motion.li
                                key={l.produto}
                                data-resumo-item={l.produto}
                                layout="position"
                                initial={{ height: 0 }}
                                // Fechado enquanto a foto voa; abre quando ela está chegando
                                animate={{ height: aguardandoAbrir.has(l.produto) ? 0 : "auto" }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: ABRIR_ESPACO_MS / 1000, ease: [0.4, 0, 0.2, 1] }}
                                className="shrink-0 overflow-hidden"
                            >
                                <motion.div
                                    data-resumo-linha
                                    className={cx("flex gap-3 rounded-lg py-2", i > 0 && "mt-3")}
                                    initial={false}
                                    animate={{ opacity: aguardandoVoo.has(l.produto) ? 0 : 1 }}
                                    transition={{ duration: 0.2 }}
                                >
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
                                </motion.div>
                            </motion.li>
                        );
                    })}
                </AnimatePresence>
            </ul>
        </div>
    );
}
