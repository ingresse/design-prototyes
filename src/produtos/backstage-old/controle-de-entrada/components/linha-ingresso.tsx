import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { AlertCircle, Calendar, CheckCircle, Clock, FlipBackward, InfoCircle } from "@untitledui/icons";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { cx } from "@/utils/cx";
import { ROTULO_PLATAFORMA, ROTULO_VALIDADO, quemValidou, rotuloValidacao, type IngressoEntrada } from "../data/ingressos-entrada";

export type EstadoLinha = "validando" | "desfazendo" | "erro-validar" | "erro-desfazer" | null;


interface Props {
    ingresso: IngressoEntrada;
    estado: EstadoLinha;
    /** Acabou de mudar por outro canal (app de validação): a linha acende por alguns segundos. */
    atualizadoPorOutroCanal: boolean;
    onAlternar: (validar: boolean) => void;
    /** "colunas": status e ação em colunas separadas. "hover": o status fica no lugar do botão e, ao passar o mouse, vira "Desfazer". */
    desenho?: DesenhoLinha;
    /** V2 (busca da organização): o evento do ingresso, com o ID para separar eventos de mesmo nome. Sem isto, a linha é a da V1. */
    evento?: EventoDaLinha;
    /** Ingresso de sessão cuja entrada ainda não abriu (PROPOSTA): no lugar de validar, quando abre; tocar explica. */
    entradaFechada?: { rotulo: string; onInfo: () => void };
    /** Abre a meia tela "Detalhes do ingresso" (16/12/2026). Com `foco`, ela abre direto num bloco (ex.: a transferência). */
    onDetalhes?: (foco?: "transferencia") => void;
    /**
     * Nova V2 (17/12/2026): ingresso que não pode ser validado (revenda, antifraude). No lugar de "Validar entrada",
     * a badge e uma legenda curta com o que fazer; o mesmo desenho do impedimento da transferência pendente.
     */
    impedimento?: { badge: string; legenda: string; leitor: string; cor: "warning" | "error" };
    /** Nova V2: detalhes num botão com texto (o ícone sozinho era pouco claro). */
    detalhesComTexto?: boolean;
}

export interface EventoDaLinha {
    nome: string;
    id: string;
    /** "Sessão de hoje às 20h". */
    sessao: string;
    /** Capa do evento (3x4), para reconhecer o evento de relance. */
    capa?: string;
}

export type DesenhoLinha = "colunas" | "hover";

/** Grade do desenho "hover": sem coluna de status; a coluna da ação (200 px) mostra o botão ou o validado. */
export const GRADE_LINHA_HOVER =
    "grid grid-cols-1 items-center gap-y-3 md:grid-cols-[minmax(0,1fr)_auto] md:gap-6";

/** Copy do agente de Writing (16/12/2026). */
export const TXT_TRANSFERENCIA = {
    badge: "Transferência pendente",
    leitor: (nome: string) => `Validar entrada de ${nome} indisponível. Transferência pendente: precisa ser aceita ou cancelada no app.`,
};

const EASE = [0.22, 1, 0.36, 1] as const;

/** Colunas da linha. Celular: dados em cima, status e ação embaixo. Tablet (md): dados compactos, status e ação. A partir de 1280 px: pessoa, ingresso, status e ação. */
export const GRADE_LINHA =
    "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 md:grid-cols-[minmax(0,1fr)_184px_156px] md:gap-6 xl:grid-cols-[minmax(0,1fr)_184px_156px]";

/** Validar entrada (secundário, com contorno) e Desfazer (terciário, sem contorno) ocupam a mesma largura: a coluna da ação continua uma coluna nos dois estados. */
const LARGURA_ACAO = "w-[156px] shrink-0";

/**
 * Uma linha por ingresso, no desenho da lista de grupos do Gerenciamento de cotas: card com borda,
 * título em 14 medium e linha de apoio em 14 tertiary. Três colunas: pessoa, ingresso e entrada.
 * A coluna da entrada tem largura fixa, para a linha não mudar de tamanho entre os estados.
 */
export function LinhaIngresso({ ingresso, estado, atualizadoPorOutroCanal, onAlternar, desenho = "colunas", evento, entradaFechada, onDetalhes, impedimento, detalhesComTexto }: Props) {
    const reduzir = useReducedMotion();
    const erro = estado === "erro-validar" || estado === "erro-desfazer";
    /** Transferência pendente: não valida; tocar no botão bloqueado abre a meia tela no bloco da transferência. */
    const emTransferencia = (Boolean(ingresso.transferencia) || Boolean(impedimento)) && !ingresso.validacao;
    /**
     * Transferência pendente: no lugar de "Validar entrada", só a badge, do lado direito (16/12/2026, pedido da designer:
     * nada nos dados da pessoa e sem legenda, a operação já sabe o que significa). Os detalhes ficam no ícone de detalhes.
     */
    const bloqueado = impedimento ? (
        <div className="flex w-full flex-col items-start gap-1.5 md:w-[200px] md:items-end" role="group" aria-label={`${impedimento.leitor} Ingresso de ${ingresso.nome}.`}>
            <Badge size="md" type="pill-color" color={impedimento.cor} aria-hidden="true">
                {impedimento.badge}
            </Badge>
            <span className="text-sm text-tertiary md:text-right" aria-hidden="true">
                {impedimento.legenda}
            </span>
        </div>
    ) : emTransferencia && (
        <div className="flex w-full items-center md:w-[200px] md:justify-end" role="group" aria-label={TXT_TRANSFERENCIA.leitor(ingresso.nome)}>
            <Badge size="md" type="pill-color" color="warning" aria-hidden="true">
                {TXT_TRANSFERENCIA.badge}
            </Badge>
        </div>
    );

    /** Detalhes: botão só com ícone (ButtonUtility, como a lupa da busca de eventos), depois da ação principal. mesma altura dos botões da linha: 44 px no celular, 40 px no tablet e 44 px no desktop (onde o validado que vira "Desfazer" tem 44 px; o "Validar entrada" acompanha). */
    const detalhes = onDetalhes && detalhesComTexto ? (
        <Button
            size="md"
            color="tertiary"
            className="min-h-11 shrink-0 md:min-h-10 xl:min-h-11"
            aria-label={`Ver detalhes do ingresso de ${ingresso.nome}`}
            onClick={() => onDetalhes()}
        >
            Detalhes
        </Button>
    ) : onDetalhes && (
        <ButtonUtility
            size="sm"
            color="secondary"
            icon={InfoCircle}
            tooltip="Detalhes do ingresso"
            aria-label={`Ver detalhes do ingresso de ${ingresso.nome}`}
            className="size-11 shrink-0 justify-center md:size-10 xl:size-11"
            onClick={() => onDetalhes()}
        />
    );

    return (
        <div
            className={cx(
                "relative min-h-[72px] rounded-xl bg-primary px-4 py-4 md:px-6 ring-1 ring-border-secondary transition-shadow duration-200 ring-inset",
                desenho === "hover" ? GRADE_LINHA_HOVER : GRADE_LINHA,
                (estado === "validando" || estado === "desfazendo") && "ring-2 ring-border-primary",
                erro && "ring-2 ring-border-error",
            )}
        >
            {atualizadoPorOutroCanal && (
                <motion.span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-xl"
                    style={{ boxShadow: "inset 0 0 0 2px var(--color-border-brand), 0 0 0 4px rgb(115 115 115 / 0.2), 0 0 28px rgb(115 115 115 / 0.32)" }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: reduzir ? 1 : [0, 1, 1, 0] }}
                    transition={{ duration: 3.2, times: [0, 0.1, 0.8, 1] }}
                />
            )}

            {/* Celular: as três colunas do desktop viram três blocos (pessoa, ingresso, evento), separados por linhas de ponta a ponta. */}
            {evento && (
                <div className="relative -mx-4 flex min-w-0 flex-col divide-y divide-secondary md:hidden">
                    <div className="flex min-w-0 flex-col gap-1 px-4 pb-3">
                        <span className="flex min-w-0 items-center gap-2">
                            <span className="truncate text-sm font-medium text-primary">{ingresso.nome}</span>
                        </span>
                        <span className="truncate text-sm text-tertiary">{ingresso.email}</span>
                        <span className="truncate text-sm text-tertiary tabular-nums">CPF {ingresso.documento}</span>
                    </div>
                    <div className="flex min-w-0 flex-col gap-1 px-4 py-3">
                        <span className="truncate text-sm font-medium text-primary">
                            {ingresso.grupo} · {ingresso.tipo}
                        </span>
                        <span className="truncate text-sm text-tertiary">{ROTULO_PLATAFORMA[ingresso.plataforma]}</span>
                        <span className="truncate font-mono text-sm text-tertiary tabular-nums">{ingresso.codigo}</span>
                    </div>
                    <div className="flex min-w-0 items-center gap-3 px-4 pt-3">
                        {evento.capa && <img src={evento.capa} alt="" className="aspect-[3/4] w-10 shrink-0 rounded-md object-cover" />}
                        <div className="flex min-w-0 flex-col gap-1">
                            <span className="line-clamp-2 text-sm font-medium text-primary">{evento.nome}</span>
                            <span className="truncate text-sm text-tertiary tabular-nums">
                                ID {evento.id} · {evento.sessao}
                            </span>
                        </div>
                    </div>
                </div>
            )}

            {/* Tablet (e celular da V1): só o que a portaria confere (nome, ingresso, CPF e código), em três linhas. */}
            <div className={cx("relative min-w-0 flex-col xl:hidden", evento ? "hidden md:flex" : "flex")}>
                <span className="flex min-w-0 items-center gap-2">
                    <span className="truncate text-sm font-medium text-primary">{ingresso.nome}</span>
                </span>
                <span className="truncate text-sm text-secondary">
                    {ingresso.grupo} · {ingresso.tipo}
                </span>
                <span className="flex flex-wrap gap-x-1 text-sm text-tertiary">
                    <span className="whitespace-nowrap tabular-nums">CPF {ingresso.documento} •</span>
                    <span className="font-mono whitespace-nowrap tabular-nums">{ingresso.codigo}</span>
                </span>
                {evento && <EventoCompacto evento={evento} />}
            </div>

            {/* A partir de 1280 px: pessoa e ingresso lado a lado, cada um em três linhas (nome, e-mail, CPF · ingresso, origem, código), 4 px entre as linhas e 60 px entre as colunas. */}
            <div className={cx("relative hidden min-w-0 xl:grid", evento ? "grid-cols-[minmax(0,240px)_minmax(0,220px)_minmax(0,1fr)] gap-x-6" : "grid-cols-[260px_minmax(0,1fr)] gap-x-[60px]")}>
                <div className="flex min-w-0 flex-col gap-1">
                    <span className="flex min-w-0 items-center gap-2">
                        <span className="truncate text-sm font-medium text-primary">{ingresso.nome}</span>
                    </span>
                    <span className="truncate text-sm text-tertiary">{ingresso.email}</span>
                    <span className="truncate text-sm text-tertiary tabular-nums">CPF {ingresso.documento}</span>
                </div>
                <div className="flex min-w-0 flex-col gap-1">
                    <span className="truncate text-sm font-medium text-primary">
                        {ingresso.grupo} · {ingresso.tipo}
                    </span>
                    <span className="truncate text-sm text-tertiary">{ROTULO_PLATAFORMA[ingresso.plataforma]}</span>
                    <span className="truncate font-mono text-sm text-tertiary tabular-nums">{ingresso.codigo}</span>
                </div>
                {evento && (
                    <div className="flex min-w-0 items-center gap-3">
                        {evento.capa && <img src={evento.capa} alt="" className="aspect-[3/4] w-12 shrink-0 rounded-md object-cover" />}
                        <div className="flex min-w-0 flex-col gap-1">
                            <span className="truncate text-sm font-medium text-primary" title={evento.nome}>
                                {evento.nome}
                            </span>
                            <span className="truncate text-sm text-tertiary tabular-nums">
                                ID {evento.id} · {evento.sessao}
                            </span>
                        </div>
                    </div>
                )}
            </div>

            {desenho === "hover" ? (
                <div
                    className={cx(
                        // Mais respiro entre a badge da transferência e o ícone de detalhes (16/12/2026).
                        "relative flex md:justify-end md:border-0 md:pt-0",
                        emTransferencia ? "gap-4" : "gap-2",
                        // O ícone acompanha o botão: embaixo do validado no toque (onde fica "Desfazer validação"); centrado com a badge da transferência.
                        ingresso.validacao ? "items-end xl:items-center" : emTransferencia ? "items-center" : "items-start",
                        evento && ingresso.validacao ? "-mx-4 border-t border-secondary px-4 pt-3 md:mx-0 md:px-0" : "pt-1",
                    )}
                >
                    <AnimatePresence mode="wait" initial={false}>
                        <motion.div
                            key={ingresso.validacao ? "validado" : emTransferencia ? "transferencia" : "pendente"}
                            className="flex min-w-0 flex-1 flex-col items-stretch gap-1 md:w-[200px] md:flex-none md:items-end"
                            initial={reduzir ? false : { opacity: 0, scale: 0.97 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={reduzir ? undefined : { opacity: 0, scale: 0.97 }}
                            transition={{ duration: 0.18, ease: EASE }}
                        >
                            {emTransferencia ? (
                                bloqueado
                            ) : entradaFechada && !ingresso.validacao ? (
                                <button
                                    type="button"
                                    aria-disabled="true"
                                    onClick={entradaFechada.onInfo}
                                    aria-label={`${entradaFechada.rotulo.replace("Abre", "Entrada abre")}. Ingresso de ${ingresso.nome}`}
                                    className="inline-flex min-h-11 w-full shrink-0 cursor-not-allowed items-center justify-center gap-1.5 rounded-lg px-3.5 text-sm font-semibold whitespace-nowrap text-tertiary ring-1 ring-border-secondary ring-inset outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2 md:min-h-10 md:w-[200px] xl:min-h-11"
                                >
                                    <Clock className="size-4 shrink-0 text-fg-quaternary" aria-hidden="true" />
                                    {entradaFechada.rotulo}
                                </button>
                            ) : ingresso.validacao ? (
                                <>
                                    {/* Toque (até 1280 px): sem hover, o status e o "Desfazer" ficam sempre à vista. */}
                                    <ValidadoComDesfazer ingresso={ingresso} estado={estado} onDesfazer={() => onAlternar(false)} />
                                    <div className="hidden xl:flex">
                                        <ValidadoQueDesfaz ingresso={ingresso} estado={estado} onDesfazer={() => onAlternar(false)} />
                                    </div>
                                </>
                            ) : (
                                <Button
                                    size="md"
                                    color="secondary"
                                    className="min-h-11 w-full shrink-0 md:min-h-0 md:w-[200px] xl:min-h-11"
                                    isLoading={estado === "validando"}
                                    showTextWhileLoading
                                    aria-label={estado === "erro-validar" ? `Tentar validar de novo a entrada de ${ingresso.nome}` : `Validar entrada de ${ingresso.nome}`}
                                    onClick={() => onAlternar(true)}
                                >
                                    {estado === "validando" ? (
                                        "Validando…"
                                    ) : estado === "erro-validar" ? (
                                        "Tentar de novo"
                                    ) : (
                                        "Validar entrada"
                                    )}
                                </Button>
                            )}
                            {(estado === "erro-validar" || estado === "erro-desfazer") && (
                                <span className="flex items-center gap-1 text-sm text-error-primary md:w-[200px]" role="alert">
                                    <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                                    {estado === "erro-validar" ? "Erro ao validar" : "Erro ao desfazer"}
                                </span>
                            )}
                        </motion.div>
                    </AnimatePresence>
                    {/* Detalhes: ícone depois da ação principal, em todos os tamanhos. */}
                    {detalhes}
                </div>
            ) : (
            <>
            {/* Status: onde e quando a entrada foi validada (ou "Não validado"). Coluna própria, separada da ação. */}
            <div className="relative flex min-h-10 min-w-0 items-center">
                <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                        key={ingresso.validacao ? "validado" : "pendente"}
                        className="flex min-w-0 items-center gap-2"
                        initial={reduzir ? false : { opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduzir ? undefined : { opacity: 0, y: -4 }}
                        transition={{ duration: 0.18, ease: EASE }}
                    >
                        <Status ingresso={ingresso} estado={estado} />
                    </motion.div>
                </AnimatePresence>
            </div>

            {/* Ação: Validar entrada ou Desfazer, com a mesma largura, para a coluna não mudar entre os estados. */}
            <div className="relative flex items-center justify-end">
                {emTransferencia ? (
                    bloqueado
                ) : ingresso.validacao ? (
                    <Button
                        size="md"
                        color="tertiary"
                        className={LARGURA_ACAO}
                        isLoading={estado === "desfazendo"}
                        showTextWhileLoading
                        aria-label={estado === "erro-desfazer" ? `Tentar desfazer de novo a validação de ${ingresso.nome}` : `Desfazer a validação de ${ingresso.nome}`}
                        onClick={() => onAlternar(false)}
                    >
                        {estado === "desfazendo" ? "Desfazendo…" : estado === "erro-desfazer" ? "Tentar de novo" : "Desfazer"}
                    </Button>
                ) : (
                    <Button
                        size="md"
                        color="secondary"
                        className={LARGURA_ACAO}
                        isLoading={estado === "validando"}
                        showTextWhileLoading
                        aria-label={estado === "erro-validar" ? `Tentar validar de novo a entrada de ${ingresso.nome}` : `Validar a entrada de ${ingresso.nome}`}
                        onClick={() => onAlternar(true)}
                    >
                        {estado === "validando" ? "Validando…" : estado === "erro-validar" ? "Tentar de novo" : "Validar entrada"}
                    </Button>
                )}
            </div>
            </>
            )}
        </div>
    );
}

/**
 * Toque (até 1280 px): o validado igual ao do desktop (ícone, onde e quando) e, embaixo, o botão "Desfazer
 * validação" de largura total, como o "Validar entrada", sempre à vista (sem hover). 44 px de área de toque.
 */
function ValidadoComDesfazer({ ingresso, estado, onDesfazer }: { ingresso: IngressoEntrada; estado: EstadoLinha; onDesfazer: () => void }) {
    const v = ingresso.validacao!;
    const desfazendo = estado === "desfazendo";
    const erro = estado === "erro-desfazer";
    return (
        <div className="flex w-full flex-col items-stretch gap-3 xl:hidden">
            <span className="flex min-w-0 items-center gap-2 self-start" title={`Validado por ${quemValidou(v.por)}`}>
                <CheckCircle className="size-5 shrink-0 text-fg-success-primary" aria-hidden="true" />
                <span className="flex min-w-0 flex-col leading-tight">
                    <span className="truncate text-sm font-medium text-primary">{ROTULO_VALIDADO[v.canal]}</span>
                    <span className="truncate text-sm text-tertiary tabular-nums">{rotuloValidacao(v.em)}</span>
                </span>
            </span>
            <Button
                size="md"
                color="secondary"
                iconLeading={desfazendo ? undefined : FlipBackward}
                isLoading={desfazendo}
                showTextWhileLoading
                className="min-h-11 w-full md:min-h-0"
                aria-label={erro ? `Tentar desfazer de novo a validação de ${ingresso.nome}` : `Desfazer validação de ${ingresso.nome}`}
                onClick={onDesfazer}
            >
                {desfazendo ? "Desfazendo…" : erro ? "Tentar de novo" : "Desfazer validação"}
            </Button>
        </div>
    );
}

/**
 * Desenho "hover": o validado fica no lugar do botão, com a mesma largura. Ao passar o mouse (ou com o foco
 * do teclado), o conteúdo troca para "Desfazer" e ganha o contorno de botão. No toque (tablet, sem hover),
 * tocar abre direto a confirmação de desfazer, que é a proteção contra o toque sem querer.
 */
function ValidadoQueDesfaz({ ingresso, estado, onDesfazer }: { ingresso: IngressoEntrada; estado: EstadoLinha; onDesfazer: () => void }) {
    const v = ingresso.validacao!;
    const onde = ROTULO_VALIDADO[v.canal];
    const quando = rotuloValidacao(v.em);
    const desfazendo = estado === "desfazendo";
    const erro = estado === "erro-desfazer";
    const trocado = desfazendo || erro;
    const camada = "absolute inset-0 flex items-center transition duration-150 ease-out motion-reduce:transition-none";
    return (
        <button
            type="button"
            onClick={onDesfazer}
            disabled={desfazendo}
            title={`Validado por ${quemValidou(v.por)}`}
            aria-label={erro ? `Tentar desfazer de novo a validação de ${ingresso.nome}` : `${onde}, ${quando}. Desfazer a validação de ${ingresso.nome}`}
            className={cx(
                "group/val relative h-11 w-[200px] shrink-0 cursor-pointer overflow-hidden rounded-lg text-left ring-1 ring-transparent ring-inset transition duration-150 ease-out outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2",
                "hover:bg-primary_hover hover:ring-border-primary focus-visible:ring-border-primary",
                trocado && "ring-border-primary",
                erro && "ring-border-error",
            )}
        >
            {/* Validado: ícone e as duas linhas, alinhados como o texto de um botão. */}
            <span
                aria-hidden="true"
                className={cx(
                    camada,
                    "gap-2 px-3.5",
                    trocado ? "-translate-y-2 opacity-0" : "group-hover/val:-translate-y-2 group-hover/val:opacity-0 group-focus-visible/val:-translate-y-2 group-focus-visible/val:opacity-0",
                )}
            >
                <CheckCircle className="size-5 shrink-0 text-fg-success-primary" />
                <span className="flex min-w-0 flex-col leading-tight">
                    <span className="truncate text-sm font-medium text-primary">{onde}</span>
                    <span className="truncate text-sm text-tertiary tabular-nums">{quando}</span>
                </span>
            </span>
            {/* Desfazer: aparece no lugar, de baixo para cima. */}
            <span
                aria-hidden="true"
                className={cx(
                    camada,
                    "justify-center gap-1.5 text-sm font-semibold",
                    erro ? "text-error-primary" : "text-secondary",
                    trocado ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0 group-hover/val:translate-y-0 group-hover/val:opacity-100 group-focus-visible/val:translate-y-0 group-focus-visible/val:opacity-100",
                )}
            >
                {desfazendo ? (
                    <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                ) : (
                    <FlipBackward className="size-4" />
                )}
                {desfazendo ? "Desfazendo…" : erro ? "Tentar de novo" : "Desfazer"}
            </span>
        </button>
    );
}

/** Coluna de status: validado (ícone centralizado com onde e quando); não validado fica vazio. A falha aparece aqui. */
function Status({ ingresso, estado }: { ingresso: IngressoEntrada; estado: EstadoLinha }) {
    const v = ingresso.validacao;
    if (!v)
        return (
            // Sem status escrito: o botão "Validar entrada" já diz que falta validar. Só a falha aparece aqui.
            estado === "erro-validar" ? (
                <span className="flex items-center gap-1 text-sm text-error-primary" role="alert">
                    <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                    Erro ao validar
                </span>
            ) : null
        );
    return (
        <>
            <CheckCircle className="size-5 shrink-0 text-fg-success-primary" aria-hidden="true" />
            <div className="flex min-w-0 flex-col">
                {/* Quem validou fica no título (passar o mouse). */}
                <span className="truncate text-sm font-medium text-primary" title={`Validado por ${quemValidou(v.por)}`}>
                    {ROTULO_VALIDADO[v.canal]}
                </span>
                <span className="truncate text-sm text-tertiary tabular-nums">{rotuloValidacao(v.em)}</span>
                {estado === "erro-desfazer" && (
                    <span className="text-sm text-error-primary" role="alert">
                        Erro ao desfazer
                    </span>
                )}
            </div>
        </>
    );
}

/** Linha de carregamento, com a mesma grade e altura da linha real. */
export function LinhaCarregando() {
    return (
        <div className={cx("min-h-[72px] rounded-xl bg-primary px-4 py-4 md:px-6 ring-1 ring-border-secondary ring-inset", GRADE_LINHA)} aria-hidden="true">
            <div className="col-span-2 grid grid-cols-1 gap-3 md:col-span-1 xl:grid-cols-[260px_minmax(0,1fr)] xl:gap-x-[60px]">
                <div className="flex flex-col gap-2">
                    <span className="h-3.5 w-40 animate-pulse rounded bg-tertiary" />
                    <span className="h-3 w-64 animate-pulse rounded bg-secondary" />
                </div>
                <div className="flex flex-col gap-2">
                    <span className="h-3.5 w-36 animate-pulse rounded bg-tertiary" />
                    <span className="h-3 w-56 animate-pulse rounded bg-secondary" />
                </div>
            </div>
            <span className="h-4 w-28 animate-pulse rounded bg-secondary" />
            <span className="h-10 w-[156px] animate-pulse justify-self-end rounded-lg bg-secondary" />
        </div>
    );
}

/** "Abrir no evento": leva o ingresso para a tela do evento (V2), com a busca preenchida. */
/** Tablet: o evento numa linha própria, depois dos dados da pessoa e do ingresso. */
function EventoCompacto({ evento }: { evento: EventoDaLinha }) {
    return (
        <span className="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
            {evento.capa ? (
                <img src={evento.capa} alt="" className="aspect-[3/4] w-6 shrink-0 rounded-sm object-cover" />
            ) : (
                <Calendar className="size-4 shrink-0 text-fg-quaternary" aria-hidden="true" />
            )}
            <span className="min-w-0 truncate font-medium text-primary">{evento.nome}</span>
            <span className="whitespace-nowrap text-tertiary tabular-nums">
                <span className="hidden md:inline">ID {evento.id} · </span>
                {evento.sessao}
            </span>
        </span>
    );
}
