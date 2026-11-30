import { Checkbox as AriaCheckbox } from "react-aria-components";
import { motion, useReducedMotion } from "motion/react";
import { Building02, Gift01, Globe01, Monitor01, Phone01 } from "@untitledui/icons";
import { CheckboxBase } from "@/components/base/checkbox/checkbox";
import { cx } from "@/utils/cx";
import { ROTULO_CANAL, ROTULO_PLATAFORMA, rotuloValidacao, type IngressoEntrada, type Plataforma } from "../data/ingressos-entrada";

export type EstadoLinha = "validando" | "desfazendo" | "erro-validar" | "erro-desfazer" | null;

const ICONE_PLATAFORMA: Record<Plataforma, typeof Globe01> = {
    site: Globe01,
    app: Phone01,
    bilheteria: Building02,
    pdv: Monitor01,
    cortesia: Gift01,
};

interface Props {
    ingresso: IngressoEntrada;
    estado: EstadoLinha;
    /** Acabou de mudar por outro canal (app de validação): a linha acende por alguns segundos. */
    atualizadoPorOutroCanal: boolean;
    onAlternar: (validar: boolean) => void;
}

/**
 * Uma linha por ingresso, em três blocos: quem é a pessoa, qual é o ingresso e a validação.
 * A coluna da validação tem largura fixa e o mesmo desenho em todos os estados, para a linha
 * não pular enquanto valida ou desfaz.
 */
export function LinhaIngresso({ ingresso, estado, atualizadoPorOutroCanal, onAlternar }: Props) {
    const reduzir = useReducedMotion();
    const validado = Boolean(ingresso.validacao);
    const processando = estado === "validando" || estado === "desfazendo";
    const IconePlataforma = ICONE_PLATAFORMA[ingresso.plataforma];

    return (
        <div
            className={cx(
                "relative grid grid-cols-1 gap-4 rounded-xl bg-primary px-5 py-4 ring-1 ring-border-secondary transition-shadow duration-200 ring-inset md:grid-cols-[minmax(0,1fr)_212px] md:items-center md:gap-6",
                processando && "ring-2 ring-border-primary",
                (estado === "erro-validar" || estado === "erro-desfazer") && "ring-2 ring-border-error",
            )}
            aria-busy={processando || undefined}
        >
            {atualizadoPorOutroCanal && (
                <motion.span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-xl"
                    style={{
                        boxShadow: "inset 0 0 0 2px var(--color-border-brand), 0 0 0 4px rgb(115 115 115 / 0.2)",
                    }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: reduzir ? 1 : [0, 1, 1, 0] }}
                    transition={{ duration: 3.2, times: [0, 0.1, 0.8, 1] }}
                />
            )}

            {/* Pessoa e ingresso: um embaixo do outro no tablet, lado a lado a partir de 1280 px. */}
            <div className="grid min-w-0 grid-cols-1 gap-3 xl:grid-cols-2 xl:items-center xl:gap-6">
                {/* Pessoa */}
                <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate text-md font-semibold text-primary">{ingresso.nome}</span>
                    <span className="truncate text-sm text-secondary">{ingresso.email}</span>
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-tertiary">
                        <span className="tabular-nums">CPF {ingresso.documento}</span>
                        <span className="flex items-center gap-1.5">
                            <IconePlataforma className="size-4 text-fg-quaternary" aria-hidden="true" />
                            {ROTULO_PLATAFORMA[ingresso.plataforma]}
                        </span>
                    </span>
                </div>

                {/* Ingresso */}
                <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate text-md font-semibold text-primary">
                        {ingresso.grupo} · {ingresso.tipo}
                    </span>
                    <span className="truncate font-mono text-sm text-tertiary tabular-nums">{ingresso.codigo}</span>
                </div>
            </div>

            {/* Validação: o checkbox altera a validação deste ingresso (não é seleção para ação em lote). */}
            <div className="flex flex-col gap-1">
                <AriaCheckbox
                    isSelected={validado}
                    isDisabled={processando}
                    onChange={(v) => onAlternar(v)}
                    aria-label={validado ? `Desfazer a validação do ingresso de ${ingresso.nome}` : `Validar o ingresso de ${ingresso.nome}`}
                    className={({ isFocusVisible, isHovered }) =>
                        cx(
                            "flex min-h-12 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 ring-1 ring-inset transition duration-100 ease-linear",
                            validado ? "bg-secondary ring-border-secondary" : "ring-border-primary",
                            isHovered && !processando && "bg-primary_hover",
                            processando && "cursor-progress",
                            isFocusVisible && "outline-2 outline-offset-2 outline-focus-ring",
                        )
                    }
                >
                    {({ isSelected }) => (
                        <>
                            <span className="flex size-5 shrink-0 items-center justify-center">
                                {processando ? (
                                    <span
                                        className="size-5 animate-spin rounded-full border-2 border-fg-quaternary border-t-fg-brand-primary motion-reduce:animate-none"
                                        aria-hidden="true"
                                    />
                                ) : (
                                    <CheckboxBase size="md" isSelected={isSelected} />
                                )}
                            </span>
                            <span className="flex min-w-0 flex-col">
                                <span className="text-sm font-semibold text-primary">
                                    {estado === "validando"
                                        ? "Validando…"
                                        : estado === "desfazendo"
                                          ? "Desfazendo…"
                                          : isSelected
                                            ? "Validado"
                                            : "Validar entrada"}
                                </span>
                                {ingresso.validacao && !processando && (
                                    <span className="truncate text-xs text-tertiary tabular-nums">{rotuloValidacao(ingresso.validacao.em)}</span>
                                )}
                                {processando && <span className="truncate text-xs text-tertiary">Aguarde um instante</span>}
                            </span>
                        </>
                    )}
                </AriaCheckbox>

                <span className="min-h-4 px-1 text-xs">
                    {estado === "erro-validar" ? (
                        <span className="text-error-primary">Não foi possível validar. Tente de novo.</span>
                    ) : estado === "erro-desfazer" ? (
                        <span className="text-error-primary">Não foi possível desfazer. Tente de novo.</span>
                    ) : ingresso.validacao && !processando ? (
                        <span className="text-tertiary">
                            {ROTULO_CANAL[ingresso.validacao.canal]} · {ingresso.validacao.por}
                        </span>
                    ) : null}
                </span>
            </div>
        </div>
    );
}

/** Linha de carregamento, com a mesma altura e os mesmos blocos da linha real. */
export function LinhaCarregando() {
    return (
        <div
            className="grid grid-cols-1 gap-4 rounded-xl bg-primary px-5 py-4 ring-1 ring-border-secondary ring-inset md:grid-cols-[minmax(0,1fr)_212px] md:items-center md:gap-6"
            aria-hidden="true"
        >
            <div className="flex flex-col gap-2">
                <span className="h-4 w-44 animate-pulse rounded bg-tertiary" />
                <span className="h-3 w-56 animate-pulse rounded bg-secondary" />
                <span className="h-3 w-36 animate-pulse rounded bg-secondary" />
            </div>
            <div className="flex flex-col gap-2">
                <span className="h-4 w-40 animate-pulse rounded bg-tertiary" />
                <span className="h-3 w-48 animate-pulse rounded bg-secondary" />
            </div>
            <span className="h-12 w-full animate-pulse rounded-lg bg-secondary" />
        </div>
    );
}
