import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { AlertCircle, CheckCircle } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { cx } from "@/utils/cx";
import { ROTULO_CANAL, rotuloValidacao, type IngressoEntrada, type Plataforma } from "../data/ingressos-entrada";

export type EstadoLinha = "validando" | "desfazendo" | "erro-validar" | "erro-desfazer" | null;

/** Origem dita por extenso, para não ser lida como dado da pessoa. */
const ORIGEM: Record<Plataforma, string> = {
    site: "Vendido no site",
    app: "Vendido no app",
    bilheteria: "Vendido na bilheteria",
    pdv: "Vendido no PDV",
    cortesia: "Cortesia",
};

interface Props {
    ingresso: IngressoEntrada;
    estado: EstadoLinha;
    /** Acabou de mudar por outro canal (app de validação): a linha acende por alguns segundos. */
    atualizadoPorOutroCanal: boolean;
    onAlternar: (validar: boolean) => void;
}

const EASE = [0.22, 1, 0.36, 1] as const;

/** Colunas da linha. Celular: dados em cima, status e ação embaixo. Tablet (md): dados compactos, status e ação. A partir de 1280 px: pessoa, ingresso, status e ação. */
export const GRADE_LINHA =
    "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 md:grid-cols-[minmax(0,1fr)_184px_156px] md:gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_184px_156px]";

/** Validar entrada (secundário, com contorno) e Desfazer (terciário, sem contorno) ocupam a mesma largura: a coluna da ação continua uma coluna nos dois estados. */
const LARGURA_ACAO = "w-[156px] shrink-0";

/**
 * Uma linha por ingresso, no desenho da lista de grupos do Gerenciamento de cotas: card com borda,
 * título em 14 medium e linha de apoio em 14 tertiary. Três colunas: pessoa, ingresso e entrada.
 * A coluna da entrada tem largura fixa, para a linha não mudar de tamanho entre os estados.
 */
export function LinhaIngresso({ ingresso, estado, atualizadoPorOutroCanal, onAlternar }: Props) {
    const reduzir = useReducedMotion();
    const erro = estado === "erro-validar" || estado === "erro-desfazer";

    return (
        <div
            className={cx(
                "relative min-h-[72px] rounded-xl bg-primary px-4 py-4 md:px-6 ring-1 ring-border-secondary transition-shadow duration-200 ring-inset",
                GRADE_LINHA,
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

            {/* Tablet e celular: só o que a portaria confere (nome, ingresso, CPF e código), em três linhas. */}
            <div className="relative col-span-2 flex min-w-0 flex-col md:col-span-1 xl:hidden">
                <span className="truncate text-sm font-medium text-primary">{ingresso.nome}</span>
                <span className="truncate text-sm text-secondary">
                    {ingresso.grupo} · {ingresso.tipo}
                </span>
                <span className="flex flex-wrap gap-x-1 text-sm text-tertiary">
                    <span className="whitespace-nowrap tabular-nums">CPF {ingresso.documento} •</span>
                    <span className="font-mono whitespace-nowrap tabular-nums">{ingresso.codigo}</span>
                </span>
            </div>

            {/* A partir de 1280 px: pessoa e ingresso lado a lado, com e-mail e origem. */}
            <div className="relative hidden min-w-0 grid-cols-2 gap-6 xl:col-span-2 xl:grid">
                <div className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-medium text-primary">{ingresso.nome}</span>
                    {/* Quebra em vez de cortar: no tablet o CPF desce para a linha de baixo inteiro. */}
                    <span className="flex flex-wrap gap-x-1 text-sm text-tertiary">
                        <span className="min-w-0 truncate">{ingresso.email} •</span>
                        <span className="whitespace-nowrap tabular-nums">CPF {ingresso.documento}</span>
                    </span>
                </div>
                <div className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-medium text-primary">
                        {ingresso.grupo} · {ingresso.tipo}
                    </span>
                    <span className="flex flex-wrap gap-x-1 text-sm text-tertiary">
                        <span className="whitespace-nowrap">{ORIGEM[ingresso.plataforma]} •</span>
                        <span className="font-mono whitespace-nowrap tabular-nums">{ingresso.codigo}</span>
                    </span>
                </div>
            </div>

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
                {ingresso.validacao ? (
                    <Button
                        size="md"
                        color="tertiary"
                        className={LARGURA_ACAO}
                        isLoading={estado === "desfazendo"}
                        showTextWhileLoading
                        aria-label={`Desfazer a validação de ${ingresso.nome}`}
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
                        aria-label={`Validar a entrada de ${ingresso.nome}`}
                        onClick={() => onAlternar(true)}
                    >
                        {estado === "validando" ? "Validando…" : estado === "erro-validar" ? "Tentar de novo" : "Validar entrada"}
                    </Button>
                )}
            </div>
        </div>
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
                    Não validou
                </span>
            ) : null
        );
    return (
        <>
            <CheckCircle className="size-5 shrink-0 text-fg-success-primary" aria-hidden="true" />
            <div className="flex min-w-0 flex-col">
                {/* Quem validou fica no título (passar o mouse). */}
                <span className="truncate text-sm font-medium text-primary" title={`${ROTULO_CANAL[v.canal]} · ${v.por}`}>
                    {v.canal === "app" ? "Validado no app" : "Validado no Backstage"}
                </span>
                <span className="truncate text-sm text-tertiary tabular-nums">{rotuloValidacao(v.em)}</span>
                {estado === "erro-desfazer" && (
                    <span className="text-sm text-error-primary" role="alert">
                        Não desfez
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
            <div className="col-span-2 grid grid-cols-1 gap-3 md:col-span-1 xl:col-span-2 xl:grid-cols-2 xl:gap-6">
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
