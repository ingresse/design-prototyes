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

/** Colunas da linha. No tablet, pessoa e ingresso dividem a primeira coluna; a partir de 1280 px, três colunas. */
export const GRADE_LINHA = "grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_272px] md:items-center md:gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_272px]";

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
                "relative min-h-[72px] rounded-xl bg-primary px-6 py-4 ring-1 ring-border-secondary transition-shadow duration-200 ring-inset",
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

            {/* Pessoa e ingresso: um embaixo do outro no tablet, lado a lado a partir de 1280 px. */}
            <div className="relative grid min-w-0 grid-cols-1 gap-3 xl:col-span-2 xl:grid-cols-2 xl:gap-6">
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

            <div className="relative flex min-h-10 items-center md:justify-end">
                <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                        key={ingresso.validacao ? "validado" : "pendente"}
                        className="flex w-full items-center md:justify-end"
                        initial={reduzir ? false : { opacity: 0, y: 4, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={reduzir ? undefined : { opacity: 0, y: -4, scale: 0.98 }}
                        transition={{ duration: 0.18, ease: EASE }}
                    >
                        {ingresso.validacao ? (
                            <Validado ingresso={ingresso} estado={estado} onDesfazer={() => onAlternar(false)} />
                        ) : (
                            <NaoValidado ingresso={ingresso} estado={estado} onValidar={() => onAlternar(true)} />
                        )}
                    </motion.div>
                </AnimatePresence>
            </div>
        </div>
    );
}

/** Ainda não entrou: o botão é a ação principal da linha. Na falha, o aviso fica ao lado, sem mudar a altura. */
function NaoValidado({ ingresso, estado, onValidar }: { ingresso: IngressoEntrada; estado: EstadoLinha; onValidar: () => void }) {
    return (
        <div className="flex w-full items-center gap-3 md:justify-end">
            {estado === "erro-validar" && (
                <span className="flex min-w-0 items-center gap-1.5 text-sm text-error-primary" role="alert">
                    <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                    Não validou
                </span>
            )}
            <Button
                size="md"
                color="secondary"
                className="w-[148px] shrink-0"
                isLoading={estado === "validando"}
                showTextWhileLoading
                aria-label={`Validar a entrada de ${ingresso.nome}`}
                onClick={onValidar}
            >
                {estado === "validando" ? "Validando…" : estado === "erro-validar" ? "Tentar de novo" : "Validar entrada"}
            </Button>
        </div>
    );
}

/** Já entrou (por aqui ou pelo app): selo com data, hora e onde foi validado; "Desfazer" discreto ao lado. */
function Validado({ ingresso, estado, onDesfazer }: { ingresso: IngressoEntrada; estado: EstadoLinha; onDesfazer: () => void }) {
    const v = ingresso.validacao!;
    const desfazendo = estado === "desfazendo";
    return (
        <div className="flex w-full items-center justify-between gap-3">
            <div className="flex min-w-0 items-start gap-2">
                <CheckCircle className="mt-0.5 size-5 shrink-0 text-fg-success-primary" aria-hidden="true" />
                <div className="flex min-w-0 flex-col">
                    {/* Diz onde a entrada foi validada: aqui ou no app da portaria. Quem validou fica no título (passar o mouse). */}
                    <span className="truncate text-sm font-medium text-primary" title={`${ROTULO_CANAL[v.canal]} · ${v.por}`}>
                        {v.canal === "app" ? "Validado pelo app" : "Validado no Backstage"}
                    </span>
                    <span className="truncate text-sm text-tertiary tabular-nums">{rotuloValidacao(v.em)}</span>
                    {estado === "erro-desfazer" && (
                        <span className="text-sm text-error-primary" role="alert">
                            Não desfez. Tente de novo.
                        </span>
                    )}
                </div>
            </div>
            <Button
                size="sm"
                color="link-gray"
                className="shrink-0"
                isLoading={desfazendo}
                showTextWhileLoading
                aria-label={`Desfazer a validação de ${ingresso.nome}`}
                onClick={onDesfazer}
            >
                {desfazendo ? "Desfazendo…" : "Desfazer"}
            </Button>
        </div>
    );
}

/** Linha de carregamento, com a mesma grade e altura da linha real. */
export function LinhaCarregando() {
    return (
        <div className={cx("min-h-[72px] rounded-xl bg-primary px-6 py-4 ring-1 ring-border-secondary ring-inset", GRADE_LINHA)} aria-hidden="true">
            <div className="grid grid-cols-1 gap-3 xl:col-span-2 xl:grid-cols-2 xl:gap-6">
                <div className="flex flex-col gap-2">
                    <span className="h-3.5 w-40 animate-pulse rounded bg-tertiary" />
                    <span className="h-3 w-64 animate-pulse rounded bg-secondary" />
                </div>
                <div className="flex flex-col gap-2">
                    <span className="h-3.5 w-36 animate-pulse rounded bg-tertiary" />
                    <span className="h-3 w-56 animate-pulse rounded bg-secondary" />
                </div>
            </div>
            <span className="h-10 w-[148px] animate-pulse justify-self-end rounded-lg bg-secondary" />
        </div>
    );
}
