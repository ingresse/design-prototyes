import { useEffect, useRef, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router";
import { ArrowLeft, CheckCircle, ShoppingBag02 } from "@untitledui/icons";
import { AnimatePresence, motion } from "motion/react";
import { Label as AriaLabel, Radio as AriaRadio, RadioGroup as AriaRadioGroup } from "react-aria-components";
import { Button } from "@/components/base/buttons/button";
import { cx } from "@/utils/cx";
import { useForceLightTheme } from "../../utils/use-force-light-theme";
import { FundoPagina } from "../components/fundo-pagina";
import { BASE_LOJA, BotaoSacola, SeletorQuantidade, SeloEstado } from "../components/loja/pecas-loja";
import { Topo } from "../components/topo";
import { LIMITE_POR_PEDIDO, LOJA, corEsgotada, produtoPorId, varianteEsgotada, type Produto } from "../data/loja";
import { brl } from "../data/servicos";
import { adicionar, naSacola, useSacola } from "../utils/sacola";

/**
 * Página do produto: fotos, nome, preço, retirada, descrição, cor, tamanho e quantidade.
 * - Tamanho não vem escolhido; tocar em "Adicionar à sacola" sem tamanho mostra o erro no seletor e leva o foco até ele.
 * - Tamanho esgotado aparece riscado e desabilitado (a pessoa vê que existe, mas acabou).
 * - Quantidade até o limite por pedido, somando o que já está na sacola.
 * - Produto esgotado: sem seletores, CTA "Produto esgotado" desabilitado.
 * Desktop: fotos à esquerda e informações à direita. Celular: fotos em carrossel no topo e CTA fixo no rodapé.
 */
export function LojaProduto() {
    useForceLightTheme();
    const { produto: id } = useParams();
    const produto = produtoPorId(id);

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [id]);

    if (!produto) return <Navigate to={BASE_LOJA} replace />;
    return <Conteudo key={produto.id} produto={produto} />;
}

function Conteudo({ produto }: { produto: Produto }) {
    const navigate = useNavigate();
    const linhas = useSacola();
    const primeiraCor = produto.cores.find((c) => !corEsgotada(produto, c.id)) ?? produto.cores[0];
    const [cor, setCor] = useState(primeiraCor.id);
    const [tamanho, setTamanho] = useState<string | null>(null);
    const [quantidade, setQuantidade] = useState(1);
    const [erroTamanho, setErroTamanho] = useState(false);
    const [adicionado, setAdicionado] = useState(false);
    const grupoTamanho = useRef<HTMLDivElement>(null);

    const corAtual = produto.cores.find((c) => c.id === cor) ?? produto.cores[0];
    const temTamanho = !!produto.tamanhos?.length;
    const jaNaSacola = naSacola(linhas, produto.id);
    const livre = Math.max(0, LIMITE_POR_PEDIDO - jaNaSacola);
    const esgotado = !!produto.esgotado;
    const semEspaco = !esgotado && livre === 0;

    // A quantidade nunca passa do que ainda cabe no pedido
    useEffect(() => {
        if (livre > 0 && quantidade > livre) setQuantidade(livre);
    }, [livre, quantidade]);

    // Trocar de cor: se o tamanho escolhido acabou nessa cor, desmarca
    const escolherCor = (c: string) => {
        setCor(c);
        if (tamanho && varianteEsgotada(produto, c, tamanho)) setTamanho(null);
    };

    const adicionarNaSacola = () => {
        if (temTamanho && !tamanho) {
            setErroTamanho(true);
            grupoTamanho.current?.querySelector<HTMLInputElement>("input:not(:disabled)")?.focus();
            return;
        }
        if (adicionar({ produto: produto.id, cor, tamanho: tamanho ?? undefined, quantidade }) > 0) {
            setAdicionado(true);
            setQuantidade(1);
            window.setTimeout(() => setAdicionado(false), 4000);
        }
    };

    const rotuloCta = esgotado ? LOJA.produto.ctaEsgotado : LOJA.produto.cta;
    const ctaDesabilitado = esgotado || semEspaco;
    const feedback = adicionado && (
        <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            role="status"
            className="flex items-center justify-between gap-3 rounded-xl bg-success-primary px-3 py-2"
        >
            <span className="flex items-center gap-2 text-sm font-semibold text-success-primary">
                <CheckCircle className="size-5 shrink-0" aria-hidden="true" />
                {LOJA.produto.naSacola.replace("{produto}", produto.nome)}
            </span>
            <Button size="sm" color="link-color" onClick={() => navigate(`${BASE_LOJA}/sacola`)}>
                {LOJA.barra.verSacola}
            </Button>
        </motion.div>
    );

    return (
        <FundoPagina className="bg-primary lg:bg-primary lg:pb-16">
            <Topo comEvento={false} />

            <div className="mx-auto flex w-full max-w-[1264px] items-center justify-between gap-4 px-4 pt-4 lg:px-6 lg:pt-6">
                <Button size="sm" color="link-gray" iconLeading={ArrowLeft} onClick={() => navigate(BASE_LOJA)}>
                    {LOJA.produto.voltar}
                </Button>
                <div className="hidden lg:block">
                    <BotaoSacola linhas={linhas} />
                </div>
            </div>

            <main className="mx-auto grid w-full max-w-[1264px] grid-cols-1 gap-6 px-0 pt-4 pb-40 lg:grid-cols-2 lg:gap-16 lg:px-6 lg:pt-6 lg:pb-0">
                <Galeria key={cor} fotos={corAtual.fotos} nome={`${produto.nome}, ${corAtual.nome}`} produto={produto} />

                <section className="flex flex-col gap-6 px-4 lg:px-0">
                    <div className="flex flex-col gap-2">
                        <h1 className="text-display-xs font-bold text-primary lg:text-display-sm">{produto.nome}</h1>
                        <p className="text-xl font-semibold text-primary tabular-nums">{brl(produto.preco)}</p>
                        <p className="flex items-center gap-2 text-sm text-tertiary">
                            <ShoppingBag02 className="size-4 shrink-0 text-fg-quaternary" aria-hidden="true" />
                            {LOJA.produto.retirada}
                        </p>
                    </div>

                    <div className="flex flex-col gap-2">
                        <p className="text-md text-secondary">{produto.descricao}</p>
                        <ul className="flex flex-col gap-1 text-sm text-tertiary">
                            {produto.detalhes.map((d) => (
                                <li key={d} className="flex items-center gap-2">
                                    <span className="size-1 shrink-0 rounded-full bg-fg-quaternary" aria-hidden="true" />
                                    {d}
                                </li>
                            ))}
                        </ul>
                    </div>

                    {!esgotado && (
                        <div className="flex flex-col gap-6 border-t border-secondary pt-6">
                            {produto.cores.length > 1 && (
                                <AriaRadioGroup value={cor} onChange={escolherCor} className="flex flex-col gap-3">
                                    <AriaLabel className="text-md font-semibold text-primary">
                                        {LOJA.produto.cor}: <span className="font-normal text-tertiary">{corAtual.nome}</span>
                                    </AriaLabel>
                                    <div className="flex flex-wrap gap-3">
                                        {produto.cores.map((c) => (
                                            <AriaRadio
                                                key={c.id}
                                                value={c.id}
                                                aria-label={c.nome}
                                                className={({ isSelected, isFocusVisible }) =>
                                                    cx(
                                                        "flex size-11 cursor-pointer items-center justify-center rounded-full outline-focus-ring transition duration-100 ease-linear",
                                                        isSelected ? "ring-2 ring-fg-brand-primary ring-offset-2" : "ring-1 ring-secondary hover:ring-primary",
                                                        isFocusVisible && "outline-2 outline-offset-4",
                                                    )
                                                }
                                            >
                                                <span className="size-9 rounded-full ring-1 ring-black/10 ring-inset" style={{ background: c.amostra }} />
                                            </AriaRadio>
                                        ))}
                                    </div>
                                </AriaRadioGroup>
                            )}

                            {temTamanho && (
                                <AriaRadioGroup
                                    ref={grupoTamanho}
                                    value={tamanho}
                                    onChange={(t) => {
                                        setTamanho(t);
                                        setErroTamanho(false);
                                    }}
                                    isInvalid={erroTamanho}
                                    aria-describedby={erroTamanho ? "erro-tamanho" : undefined}
                                    className="flex flex-col gap-3"
                                >
                                    <AriaLabel className="text-md font-semibold text-primary">{LOJA.produto.tamanho}</AriaLabel>
                                    <div className="grid grid-cols-4 gap-2 sm:flex sm:flex-wrap">
                                        {produto.tamanhos!.map((t) => {
                                            const acabou = varianteEsgotada(produto, cor, t);
                                            return (
                                                <AriaRadio
                                                    key={t}
                                                    value={t}
                                                    isDisabled={acabou}
                                                    aria-label={acabou ? `${LOJA.produto.tamanho} ${t}, ${LOJA.esgotado.toLowerCase()}` : `${LOJA.produto.tamanho} ${t}`}
                                                    className={({ isSelected, isFocusVisible, isDisabled }) =>
                                                        cx(
                                                            "relative flex h-12 min-w-16 items-center justify-center rounded-xl bg-primary px-4 text-md font-semibold outline-focus-ring transition duration-100 ease-linear ring-inset",
                                                            isDisabled
                                                                ? "cursor-not-allowed bg-secondary text-quaternary ring-1 ring-secondary line-through"
                                                                : isSelected
                                                                  ? "cursor-pointer text-primary ring-2 ring-fg-brand-primary"
                                                                  : cx("cursor-pointer text-secondary ring-1 hover:bg-primary_hover", erroTamanho ? "ring-error" : "ring-primary"),
                                                            isFocusVisible && "outline-2 outline-offset-2",
                                                        )
                                                    }
                                                >
                                                    {t}
                                                </AriaRadio>
                                            );
                                        })}
                                    </div>
                                    {erroTamanho && (
                                        <p id="erro-tamanho" className="text-sm text-error-primary">
                                            {LOJA.produto.escolhaTamanho}
                                        </p>
                                    )}
                                </AriaRadioGroup>
                            )}

                            <div className="flex flex-col gap-3">
                                <p className="text-md font-semibold text-primary">{LOJA.produto.quantidade}</p>
                                {semEspaco ? (
                                    <p className="text-sm font-medium text-warning-primary">{LOJA.produto.limiteAtingido}</p>
                                ) : (
                                    <SeletorQuantidade nome={produto.nome} valor={quantidade} onChange={setQuantidade} maximo={livre} />
                                )}
                            </div>
                        </div>
                    )}

                    {/* Desktop: CTA no fim das informações */}
                    <div className="hidden flex-col gap-3 lg:flex">
                        <Button size="xl" color="primary" className="w-full" isDisabled={ctaDesabilitado} onClick={adicionarNaSacola}>
                            {rotuloCta}
                        </Button>
                        <AnimatePresence>{feedback}</AnimatePresence>
                    </div>
                </section>
            </main>

            {/* Celular: CTA fixo no rodapé; ao adicionar, o aviso com "Ver sacola" aparece logo acima */}
            <div className="fixed inset-x-0 bottom-0 z-20 flex flex-col gap-3 border-t border-secondary bg-primary px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] lg:hidden">
                <AnimatePresence>{feedback}</AnimatePresence>
                <Button size="xl" color="primary" className="w-full" isDisabled={ctaDesabilitado} onClick={adicionarNaSacola}>
                    {rotuloCta}
                </Button>
            </div>
        </FundoPagina>
    );
}

/**
 * Fotos do produto. Desktop: foto grande e miniaturas embaixo. Celular: carrossel de largura total com
 * pontos (rolagem com encaixe).
 */
function Galeria({ fotos, nome, produto }: { fotos: string[]; nome: string; produto: Produto }) {
    const [atual, setAtual] = useState(0);
    const trilho = useRef<HTMLDivElement>(null);

    const aoRolar = () => {
        const el = trilho.current;
        if (el) setAtual(Math.round(el.scrollLeft / el.clientWidth));
    };

    return (
        <div className="flex flex-col gap-3">
            {/* Celular */}
            <div className="relative lg:hidden">
                <div ref={trilho} onScroll={aoRolar} className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]">
                    {fotos.map((f, i) => (
                        <img key={f} src={f} alt={`${nome}, foto ${i + 1} de ${fotos.length}`} className={cx("aspect-square w-full shrink-0 snap-center object-cover", produto.esgotado && "opacity-50 grayscale")} />
                    ))}
                </div>
                <SeloEstado produto={produto} className="absolute top-4 left-4" />
                {fotos.length > 1 && (
                    <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5" aria-hidden="true">
                        {fotos.map((f, i) => (
                            <span key={f} className={cx("h-1.5 rounded-full transition-all duration-200", i === atual ? "w-4 bg-fg-primary" : "w-1.5 bg-fg-quaternary/60")} />
                        ))}
                    </div>
                )}
            </div>

            {/* Desktop */}
            <div className="relative hidden overflow-hidden rounded-2xl bg-secondary ring-1 ring-secondary lg:block">
                <AnimatePresence mode="wait" initial={false}>
                    <motion.img
                        key={fotos[atual]}
                        src={fotos[atual]}
                        alt={`${nome}, foto ${atual + 1} de ${fotos.length}`}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.15 }}
                        className={cx("aspect-square w-full object-cover", produto.esgotado && "opacity-50 grayscale")}
                    />
                </AnimatePresence>
                <SeloEstado produto={produto} className="absolute top-4 left-4" />
            </div>
            {fotos.length > 1 && (
                <div className="hidden gap-3 lg:flex">
                    {fotos.map((f, i) => (
                        <button
                            key={f}
                            type="button"
                            onClick={() => setAtual(i)}
                            aria-label={`Ver foto ${i + 1} de ${fotos.length}`}
                            aria-current={i === atual}
                            className={cx(
                                "size-20 cursor-pointer overflow-hidden rounded-xl bg-secondary outline-focus-ring transition duration-100 ease-linear focus-visible:outline-2 focus-visible:outline-offset-2",
                                i === atual ? "ring-2 ring-fg-brand-primary" : "ring-1 ring-secondary hover:ring-primary",
                            )}
                        >
                            <img src={f} alt="" className="size-full object-cover" />
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
