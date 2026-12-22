import { type ReactNode, useId } from "react";
import { Edit05 } from "@untitledui/icons";
import { AnimatePresence, motion } from "motion/react";
import { Button as AriaButton } from "react-aria-components";
import { Button } from "@/components/base/buttons/button";
import { FeaturedIcon } from "@/components/foundations/featured-icon/featured-icon";
import { cx } from "@/utils/cx";
import { BORDA_METALICA } from "../../components/remix/RemixShell";
import { BotaoDeAprimorar, SimboloIngresse } from "./botao-de-aprimorar";
import { CampoDeBrasas } from "./campo-de-brasas";
import { CURVA, DURACAO, emSegundos } from "./movimento";

/** Quanto as brasas do cartão andam antes de parar no desenho (critique de 22/12/2026). */
const FORMACAO_DAS_BRASAS_MS = 3200;

/**
 * As duas ações por cima do editor vazio, partidas ao meio por um "ou", como o quadro do mapa do lugar (22/12/2026,
 * pedido do Victor: "No card da descrição, queria essa divisão com barra vertical e 'ou', tire o fundo do card de ia e
 * borda, e faça a borda ao redor da logo se movimentar").
 *
 * Sem caixa nem contorno em cada lado: os dois moram direto na caixa do editor, e o "ou" no meio diz que são dois
 * (UI-VIS-019). Cada lado tem o ícone, o que fazer e o que isso dá, centrados, como no mapa. O que chama para a IA é o
 * anel de metal do Remix girando em volta do símbolo da Ingresse, o único movimento em repouso. Lado a lado a partir do
 * `sm`, com a linha em pé; no celular, um embaixo do outro, com a linha deitada. Com movimento reduzido, o anel não gira.
 *
 * Até a mesma noite eram dois cartões (`CartoesDaDescricaoComFundo`, embaixo): o da IA escuro, com borda de metal,
 * halo, feixe de luz e brasas, e o escrever ao lado, quieto.
 */
export function CartoesDaDescricao({
    visivel,
    onGerar,
    onEscrever,
    gerarDesabilitado = false,
    motivoSemGerar,
}: {
    visivel: boolean;
    onGerar: () => void;
    onEscrever: () => void;
    /** Fora de uso desde 22/12/2026: sem nome e local, o toque leva ao campo que falta (`motivoSemGerar` diz o porquê). */
    gerarDesabilitado?: boolean;
    /** Por que ainda não dá para gerar: aparece no lugar do texto do gerar, e o leitor de tela lê junto com o nome. */
    motivoSemGerar?: string;
}) {
    const id = useId();
    const lado = cx(
        // 12 px em cima e embaixo no celular (no mapa são 16): com o título longo do gerar, os dois lados empilhados
        // ficavam a 5 px de passar da caixa.
        "group flex size-full cursor-pointer flex-col items-center justify-center gap-3 rounded-lg px-4 py-3 text-center sm:py-6",
        "outline-hidden transition-colors duration-100 ease-linear",
        "hover:bg-primary_hover focus-visible:ring-2 focus-visible:ring-focus-ring",
        "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent",
    );
    return (
        <AnimatePresence>
            {visivel && (
                <motion.div
                    key="escolha"
                    role="group"
                    aria-label="Como fazer a descrição"
                    // Embaixo da barra do editor, que fica nítida e à vista: a escolha ocupa a área do texto.
                    className="absolute inset-x-0 top-11 bottom-0 z-10 flex flex-col items-center justify-center p-2"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: emSegundos(DURACAO.base), ease: CURVA.entrada }}
                >
                    <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-stretch sm:gap-0">
                        <div className="flex min-w-0 flex-1">
                            <AriaButton
                                onPress={onGerar}
                                isDisabled={gerarDesabilitado}
                                aria-labelledby={`${id}-gerar`}
                                aria-describedby={`${id}-gerar-texto`}
                                className={lado}
                            >
                                {/* O anel de metal girando em volta do símbolo: o único movimento em repouso. */}
                                <span className="relative isolate flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full p-0.5 shadow-xs transition duration-200 ease-out group-hover:scale-105">
                                    <span
                                        aria-hidden="true"
                                        className={cx("absolute inset-[-50%] -z-10 animate-spin [animation-duration:4s] motion-reduce:animate-none", BORDA_METALICA)}
                                    />
                                    <span className="flex size-full items-center justify-center rounded-full bg-primary text-fg-primary">
                                        <SimboloIngresse className="h-3.5 w-auto" />
                                    </span>
                                </span>
                                <span className="flex flex-col gap-1 sm:min-h-16">
                                    {/* "Gerar descrição automática com as melhores práticas" desde 22/12/2026 (pedido do Victor).
                                        Era "Gerar com a IA". */}
                                    <span id={`${id}-gerar`} className="text-sm font-semibold text-balance text-primary">
                                        Gerar descrição automática com as melhores práticas
                                    </span>
                                    <span id={`${id}-gerar-texto`} className="text-sm text-balance text-tertiary">
                                        {motivoSemGerar ?? "Com o que você preencheu e as dúvidas de quem compra já respondidas."}
                                    </span>
                                </span>
                            </AriaButton>
                        </div>
                        {/* Deitado enquanto os dois estão empilhados; em pé quando ficam lado a lado, como no mapa. */}
                        <div aria-hidden="true" className="flex shrink-0 items-center justify-center gap-3 sm:flex-col sm:px-2">
                            <span className="h-px flex-1 bg-border-secondary sm:h-auto sm:w-px" />
                            <span className="text-sm text-tertiary">ou</span>
                            <span className="h-px flex-1 bg-border-secondary sm:h-auto sm:w-px" />
                        </div>
                        <div className="flex min-w-0 flex-1">
                            <AriaButton
                                onPress={onEscrever}
                                aria-labelledby={`${id}-escrever`}
                                aria-describedby={`${id}-escrever-texto`}
                                className={lado}
                            >
                                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary shadow-xs ring-1 ring-secondary ring-inset">
                                    <Edit05 className="size-5 text-fg-secondary" aria-hidden="true" />
                                </span>
                                <span className="flex flex-col gap-1 sm:min-h-16">
                                    <span id={`${id}-escrever`} className="text-sm font-semibold text-balance text-primary">
                                        Escrever eu mesmo
                                    </span>
                                    {/* No celular, só o título: os dois lados empilhados têm de caber embaixo da barra. */}
                                    <span id={`${id}-escrever-texto`} className="hidden text-sm text-balance text-tertiary sm:block">
                                        Do seu jeito, do zero. Depois, se quiser, a IA aprimora.
                                    </span>
                                </span>
                            </AriaButton>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}

/**
 * Fora de uso desde a mesma noite (o "ou" de `CartoesDaDescricao`, acima). Fica até a decisão fechar.
 *
 * As duas ações em cartões por cima do editor vazio (22/12/2026, pedido do Victor: "o botões na descrição quero uma
 * aparência mais de card bem bonito e com efeito, levando as pessoas a clicarem na geração automática", com três
 * referências de cartão de IA: o orbe aceso num cartão escuro, cartões de produto com ilustração em cima e o anel
 * iridescente em vidro).
 *
 * O gerar é o cartão maior e o que chama: escuro nos dois temas (o escopo `dark-mode` só nele, para os tokens do DS
 * darem o escuro também no tema claro), com a borda de metal do Remix girando, o brilho no alto, as brasas do aviso
 * das etapas e o símbolo da Ingresse num orbe de metal. É a mesma língua da IA no Backstage (o Remix e o aprimorar),
 * em monocromático, como a marca do Backstage (BKS-70): as referências usam cor, e aqui o efeito é luz e metal. O
 * escrever é o botão quieto ao lado. A caixa do editor continua atrás, recuada, e escolher só tira os cartões.
 *
 * Critique do mesmo dia: em repouso, um movimento só, a borda de metal. Eram quatro ao mesmo tempo, sem parar: a borda
 * (6 s), o anel do orbe girando (4 s), o halo respirando (4,5 s, opacidade 0,14 a 0,28) e as brasas subindo. As
 * brasas eram a textura do "a IA está escrevendo" (EVT-190) e, paradas no convite, "toque aqui" e "espere" ficavam
 * iguais: agora formam o desenho uma vez e param nele. O resto só responde ao hover. E saíram a seta no canto, que é a
 * convenção de "abre fora", o título em Text lg (o degrau do título da seção) e a borda do escrever, a terceira uma
 * dentro da outra. Com movimento reduzido, nada gira e as brasas aparecem já formadas.
 */
export function CartoesDaDescricaoComFundo({
    visivel,
    onGerar,
    onEscrever,
    gerarDesabilitado = false,
    motivoSemGerar,
}: {
    visivel: boolean;
    onGerar: () => void;
    onEscrever: () => void;
    /** Fora de uso desde 22/12/2026: sem nome e local, o toque leva ao campo que falta (`motivoSemGerar` diz o porquê). */
    gerarDesabilitado?: boolean;
    /**
     * Por que ainda não dá para gerar. Aparece no cartão, no lugar do texto dele, e é o que o leitor de tela lê junto com
     * o nome (critique de 22/12/2026). Antes ficava só embaixo da caixa, longe do cartão.
     */
    motivoSemGerar?: string;
}) {
    const id = useId();
    return (
        <AnimatePresence>
            {visivel && (
                <motion.div
                    key="escolha"
                    role="group"
                    aria-label="Como fazer a descrição"
                    className="absolute inset-0 z-10 grid content-center gap-3 p-3 sm:grid-cols-[3fr_2fr] sm:p-4"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: emSegundos(DURACAO.base), ease: CURVA.entrada }}
                >
                    <div className="dark-mode min-w-0">
                        <AriaButton
                            onPress={onGerar}
                            isDisabled={gerarDesabilitado}
                            // O nome é o título e a descrição é o texto (ou o porquê de ainda não dar): antes o leitor de
                            // tela lia o cartão inteiro como nome, com uns 130 caracteres.
                            aria-labelledby={`${id}-gerar`}
                            aria-describedby={`${id}-gerar-texto`}
                            className={cx(
                                // A borda de 1 px é o próprio padding, com o metal girando por baixo, como no aprimorar.
                                "group relative isolate flex h-full w-full cursor-pointer overflow-hidden rounded-xl p-px text-left shadow-lg",
                                "transition duration-200 ease-out hover:-translate-y-0.5 pressed:translate-y-0 pressed:scale-[0.99]",
                                "outline-hidden focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2",
                                "disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0",
                            )}
                        >
                            {/* O único movimento em repouso. Era `w-[160%]`: `w-3/2` ainda cobre a diagonal do cartão girando. */}
                            <span
                                aria-hidden="true"
                                className={cx(
                                    "absolute top-1/2 left-1/2 -z-10 aspect-square w-3/2 -translate-x-1/2 -translate-y-1/2",
                                    "animate-spin [animation-duration:6s] motion-reduce:animate-none",
                                    BORDA_METALICA,
                                )}
                            />
                            {/* O raio de dentro é o do cartão menos a borda. Era `rounded-[11px]`. */}
                            <span className="relative isolate flex w-full flex-col overflow-hidden rounded-[calc(var(--radius-xl)-1px)] bg-secondary ring-1 ring-fg-white/10 ring-inset">
                                {/* As brasas formam o desenho uma vez e param. A cor sai do token do tema do cartão; era
                                    `cor="var(--color-neutral-100)"`, um primitivo, porque a sonda lia a cor no `body`. */}
                                <CampoDeBrasas
                                    cor="var(--color-fg-primary)"
                                    duracao={FORMACAO_DAS_BRASAS_MS}
                                    className="pointer-events-none absolute inset-0 -z-10 size-full opacity-60 [mask-image:radial-gradient(ellipse_at_50%_35%,black,transparent_70%)]"
                                />
                                {/* O palco: o orbe no meio, com o halo e um feixe de luz caindo de cima. */}
                                <span className="relative flex h-24 items-center justify-center sm:h-36">
                                    {/* Era `right-[18%] rotate-[28deg]`. */}
                                    <span
                                        aria-hidden="true"
                                        className="pointer-events-none absolute -top-16 right-1/5 -z-10 h-56 w-12 rotate-12 bg-linear-to-b from-fg-white/60 to-transparent opacity-50 blur-xl transition-opacity duration-300 ease-out group-hover:opacity-80"
                                    />
                                    {/* O halo parado, mais aceso no hover. Respirava sem parar (`motion.span`, opacidade de 0,14 a
                                        0,28 e escala de 0,95 a 1,1 em 4,5 s); o segundo halo, só de hover, juntou-se a ele. */}
                                    <span
                                        aria-hidden="true"
                                        className="pointer-events-none absolute top-1/2 left-1/2 -z-10 size-48 -translate-x-1/2 -translate-y-1/2 rounded-full bg-fg-white opacity-20 blur-3xl transition-opacity duration-300 ease-out group-hover:opacity-30 group-disabled:group-hover:opacity-20"
                                    />
                                    {/* O orbe: o símbolo da Ingresse num anel de metal, parado. O anel girava em 4 s. */}
                                    <span className="relative isolate flex size-12 items-center justify-center overflow-hidden rounded-full p-0.5 shadow-lg transition duration-300 ease-out group-hover:scale-105 sm:size-16">
                                        <span aria-hidden="true" className={cx("absolute inset-[-50%] -z-10", BORDA_METALICA)} />
                                        <span className="flex size-full items-center justify-center rounded-full bg-primary text-fg-primary">
                                            {/* A largura sai da proporção do desenho. Era `w-[22px] sm:w-[27px]`. */}
                                            <SimboloIngresse className="h-4 w-auto sm:h-5" />
                                        </span>
                                    </span>
                                    {/* A seta no canto saiu (critique de 22/12/2026): é a convenção de "abre fora", e o
                                        cartão gera ali mesmo. Era um `ArrowUpRight` num círculo, no canto de cima à direita. */}
                                </span>
                                {/* Text sm Semibold no título (critique de 22/12/2026): o cartão já é a hierarquia, e o
                                    Text lg empatava com o título da seção. Era `text-lg font-semibold`. */}
                                <span className="flex flex-col gap-1 px-4 pb-4 sm:px-5 sm:pb-5">
                                    <span id={`${id}-gerar`} className="text-sm font-semibold text-primary">
                                        Gerar com a IA
                                    </span>
                                    {/* Mais curto e sem a promessa que a tela não prova. Era "Com o que você preencheu, no
                                        formato que as IAs recomendam e com as dúvidas de quem compra respondidas." */}
                                    <span id={`${id}-gerar-texto`} className="text-sm text-tertiary">
                                        {motivoSemGerar ?? "Com o que você preencheu e as dúvidas de quem compra já respondidas."}
                                    </span>
                                </span>
                            </span>
                        </AriaButton>
                    </div>
                    {/* Um botão quieto, sem borda: o fundo é o da caixa, e o hover acende. Era um cartão com
                        `ring-1 ring-secondary shadow-xs`, a terceira borda uma dentro da outra (a da seção e a do editor). */}
                    <AriaButton
                        onPress={onEscrever}
                        aria-labelledby={`${id}-escrever`}
                        aria-describedby={`${id}-escrever-texto`}
                        className={cx(
                            "group flex h-full min-w-0 cursor-pointer items-center gap-3 rounded-xl bg-primary p-4 text-left",
                            // No computador, o ícone em cima e o texto embaixo, na mesma linha do texto do gerar.
                            "sm:flex-col sm:items-start sm:justify-between sm:gap-4 sm:p-5",
                            "transition duration-100 ease-linear hover:bg-primary_hover",
                            "outline-hidden focus-visible:ring-2 focus-visible:ring-focus-ring",
                        )}
                    >
                        <FeaturedIcon icon={Edit05} color="gray" theme="modern" size="lg" />
                        <span className="flex min-w-0 flex-col gap-1">
                            {/* Text sm Semibold, como o gerar. Era `text-md sm:text-lg`. */}
                            <span id={`${id}-escrever`} className="text-sm font-semibold text-primary">
                                Escrever eu mesmo
                            </span>
                            {/* No celular, só o título: os dois cartões têm de caber na caixa. */}
                            <span id={`${id}-escrever-texto`} className="hidden text-sm text-tertiary sm:block">
                                Do seu jeito, do zero. Depois, se quiser, a IA aprimora.
                            </span>
                        </span>
                    </AriaButton>
                </motion.div>
            )}
        </AnimatePresence>
    );
}

/**
 * Fora de uso desde o mesmo dia (os cartões de `CartoesDaDescricao`, acima). Fica até a decisão fechar.
 *
 * As duas ações por cima do editor vazio (22/12/2026, pedido do Victor: "coloque o campo de descrição como se fosse o
 * 'Escrever eu mesmo', mas com os dois botões por cima, para não ter mudança visual"). A caixa do editor já está ali,
 * recuada como no gerar, e os botões ficam no meio dela: escolher só tira os botões, sem trocar um bloco pelo outro. O
 * gerar segue para o aviso das etapas, no mesmo lugar; o escrever devolve a caixa nítida, com o cursor dentro.
 *
 * Até 22/12/2026 eram os dois cartões lado a lado (`EscolhaDaDescricao`, embaixo), e escolher trocava os cartões pela
 * caixa do editor, com a altura deslizando.
 */
export function BotoesDaDescricao({
    visivel,
    onGerar,
    onEscrever,
    gerarDesabilitado = false,
}: {
    visivel: boolean;
    onGerar: () => void;
    onEscrever: () => void;
    /** Sem nome e local não há o que gerar; a frase do porquê fica embaixo da caixa. */
    gerarDesabilitado?: boolean;
}) {
    return (
        <AnimatePresence>
            {visivel && (
                <motion.div
                    key="escolha"
                    role="group"
                    aria-label="Como fazer a descrição"
                    className="absolute inset-0 z-10 flex flex-wrap content-center items-center justify-center gap-3 p-4"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: emSegundos(DURACAO.base), ease: CURVA.entrada }}
                >
                    <BotaoDeAprimorar onPress={onGerar} isDisabled={gerarDesabilitado}>
                        Gerar com a IA
                    </BotaoDeAprimorar>
                    <Button size="sm" color="secondary" iconLeading={Edit05} onClick={onEscrever}>
                        Escrever eu mesmo
                    </Button>
                </motion.div>
            )}
        </AnimatePresence>
    );
}

/*
 * Fora de uso desde 22/12/2026 (os botões foram para cima do editor, em `BotoesDaDescricao`). Fica até a decisão fechar.
 *
 * A descrição começa por uma escolha (21/12/2026, pedido do Victor: "melhorar a descrição para ter duas ações, uma onde
 * gera automaticamente com as melhores práticas para o evento ser recomendado por IAs e tirar dúvidas dos clientes e
 * outro para o proprio usuário escrever").
 *
 * As duas ações lado a lado, do mesmo tamanho: nenhuma é o caminho "certo", e quem já tem o texto pronto não precisa
 * passar pela IA. O gerar leva a marca da Ingresse no sólido da marca, como o botão de aprimorar, para dizer que ali é
 * IA; o escrever, o lápis. Escolhida uma, a caixa do editor entra no lugar (e o gerar continua no rodapé dela).
 */
export function EscolhaDaDescricao({
    onGerar,
    onEscrever,
    motivoSemGerar,
    erro,
}: {
    onGerar: () => void;
    onEscrever: () => void;
    /** Por que ainda não dá para gerar; com ele, o gerar fica desabilitado e a frase aparece embaixo. */
    motivoSemGerar?: string;
    erro?: string;
}) {
    return (
        <div className="flex flex-col gap-1.5">
            <div role="group" aria-label="Como fazer a descrição" className="grid gap-3 sm:grid-cols-2">
                <Opcao
                    onPress={onGerar}
                    isDisabled={!!motivoSemGerar}
                    erro={!!erro}
                    icone={
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-solid text-white">
                            <SimboloIngresse className="h-4 w-[22px]" />
                        </span>
                    }
                    titulo="Gerar com a IA"
                    texto="Com o que você preencheu, no formato que as IAs recomendam e com as dúvidas de quem compra respondidas."
                />
                <Opcao
                    onPress={onEscrever}
                    erro={!!erro}
                    icone={
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-fg-quaternary ring-1 ring-secondary ring-inset">
                            <Edit05 className="size-5" aria-hidden="true" />
                        </span>
                    }
                    titulo="Escrever eu mesmo"
                    texto="Do seu jeito, do zero. Depois, se quiser, a IA aprimora o seu texto."
                />
            </div>
            {erro ? <p className="text-sm text-error-primary">{erro}</p> : motivoSemGerar ? <p className="text-sm text-tertiary">{motivoSemGerar}</p> : null}
        </div>
    );
}

function Opcao({
    onPress,
    isDisabled,
    erro,
    icone,
    titulo,
    texto,
}: {
    onPress: () => void;
    isDisabled?: boolean;
    erro?: boolean;
    icone: ReactNode;
    titulo: string;
    texto: string;
}) {
    return (
        <AriaButton
            onPress={onPress}
            isDisabled={isDisabled}
            className={cx(
                "flex cursor-pointer items-start gap-3 rounded-xl bg-primary p-4 text-left ring-1 ring-inset transition duration-100 ease-linear",
                erro ? "ring-error" : "ring-secondary",
                "hover:bg-primary_hover outline-hidden focus-visible:ring-2 focus-visible:ring-focus-ring",
                "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-primary",
            )}
        >
            {icone}
            <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-md font-semibold text-primary">{titulo}</span>
                <span className="text-sm text-tertiary">{texto}</span>
            </span>
        </AriaButton>
    );
}
