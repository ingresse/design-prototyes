/* ------------------------------------------------------------------ */
/*  Peças comuns da Importação em lote: tema (o mesmo das cotas e do   */
/*  Controle de entrada), a rota-pai que põe o evento do experimento   */
/*  em contexto e o aviso em linha composto do DS.                     */
/* ------------------------------------------------------------------ */

import { useEffect, useLayoutEffect, useState, type FC, type ReactNode } from "react";
import { Outlet } from "react-router";
import { AlertCircle, Check, CheckCircle, ChevronLeft, InfoCircle } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { FeaturedIcon } from "@/components/foundations/featured-icon/featured-icon";
import { useTheme } from "@/providers/theme-provider";
import { cx } from "@/utils/cx";
import { HrefsDoMenuProvider } from "../../components/Backstage";
import { setEventoAtual, useEventoAtual } from "../../components/eventos/eventos";
import { EVENTO_ID, garantirEvento } from "../data/estrutura";
import { PainelSimulacao } from "./painel-simulacao";
import "../tema-importacao.css";

export const ROTA_INGRESSOS = "/backstage-old/importacao-em-lote";
export const ROTA_IMPORTAR = "/backstage-old/importacao-em-lote/importar";

garantirEvento();

/** Rota-pai do experimento: "Seleção Feminina em Campo" em contexto e o item Ingressos do menu apontando para cá.
 *  Ao sair, o evento que estava aberto volta. */
export function ExperimentoImportacao() {
    const atual = useEventoAtual();
    const [anterior] = useState(atual.id);
    useLayoutEffect(() => {
        if (anterior !== EVENTO_ID) setEventoAtual(EVENTO_ID);
        return () => {
            if (anterior !== EVENTO_ID) setEventoAtual(anterior);
        };
    }, [anterior]);

    return (
        <HrefsDoMenuProvider value={{ "catalogo-ingressos": ROTA_INGRESSOS }}>
            <Outlet />
            <PainelSimulacao />
        </HrefsDoMenuProvider>
    );
}

export const TemaImportacao = ({ children, className }: { children: ReactNode; className?: string }) => {
    useEffect(() => {
        document.body.classList.add("importacao-aberto");
        return () => document.body.classList.remove("importacao-aberto");
    }, []);

    // Como as telas de cotas: o Backstage de hoje é escuro.
    const { theme, setTheme } = useTheme();
    useEffect(() => {
        const anterior = theme;
        setTheme("dark");
        return () => setTheme(anterior);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return <div className={cx("tema-importacao flex min-w-0 flex-1 flex-col", className)}>{children}</div>;
};

type CorAviso = "gray" | "success" | "error" | "warning";
const ICONE: Record<CorAviso, FC<{ className?: string }>> = { gray: InfoCircle, success: CheckCircle, error: AlertCircle, warning: AlertCircle };

/** Aviso em linha: ícone do DS + título + texto + ações. Fica dentro do conteúdo, não no topo da página. */
export function Aviso({
    cor = "gray",
    titulo,
    children,
    acoes,
    className,
    papel,
}: {
    cor?: CorAviso;
    titulo: ReactNode;
    children?: ReactNode;
    acoes?: ReactNode;
    className?: string;
    papel?: "status" | "alert";
}) {
    return (
        <div
            role={papel}
            className={cx(
                "flex flex-col gap-4 rounded-xl p-4 ring-1 ring-inset sm:flex-row sm:items-start",
                cor === "error"
                    ? "bg-error-primary/40 ring-border-error_subtle"
                    : cor === "success"
                      ? "bg-primary ring-border-secondary"
                      : "bg-primary ring-border-secondary",
                className,
            )}
        >
            <FeaturedIcon icon={ICONE[cor]} color={cor} theme={cor === "gray" ? "modern" : "outline"} size="sm" className="shrink-0" />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="text-sm font-semibold text-primary">{titulo}</p>
                {children && <div className="text-sm text-tertiary">{children}</div>}
            </div>
            {acoes && <div className="flex shrink-0 flex-wrap items-center gap-3">{acoes}</div>}
        </div>
    );
}

/** Cartão de seção da página (um nível de contêiner). */
export function Cartao({
    titulo,
    apoio,
    acoes,
    children,
    className,
}: {
    titulo?: ReactNode;
    apoio?: ReactNode;
    acoes?: ReactNode;
    children: ReactNode;
    className?: string;
}) {
    return (
        <section className={cx("rounded-2xl bg-primary p-5 ring-1 ring-border-secondary md:p-6", className)}>
            {(titulo || acoes) && (
                <header className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 flex-col gap-1">
                        {titulo && <h2 className="text-md font-semibold text-primary">{titulo}</h2>}
                        {apoio && <p className="text-sm text-tertiary">{apoio}</p>}
                    </div>
                    {acoes && <div className="flex shrink-0 items-center gap-3">{acoes}</div>}
                </header>
            )}
            {children}
        </section>
    );
}

/** Indicador de andamento em linha (do tamanho de um ícone de 16 px), com as cores do tema. */
export function Girando() {
    return (
        <span
            aria-hidden="true"
            className="inline-block size-4 shrink-0 animate-spin rounded-full border-2 border-secondary border-t-fg-brand-primary motion-reduce:animate-none"
        />
    );
}

/* ------------------------- Wizard (o mesmo das cotas) ------------------------- */

/** Cabeçalho fixo do fluxo, igual ao "Gerenciar cotas": voltar, título centralizado e a ação da etapa à direita. */
export function CabecalhoWizard({
    titulo,
    onVoltar,
    acao,
}: {
    titulo: string;
    onVoltar: () => void;
    acao?: { label: string; onClick: () => void; desabilitada?: boolean };
}) {
    const [rolou, setRolou] = useState(false);
    useEffect(() => {
        const onScroll = () => setRolou(window.scrollY > 8);
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    return (
        <header
            className={cx(
                "sticky top-0 z-30 flex items-center gap-3 border-b bg-[var(--importacao-fundo-pagina)] p-6 transition-colors duration-200 ease-out",
                rolou ? "border-secondary" : "border-transparent",
            )}
        >
            <ButtonUtility size="sm" color="secondary" icon={ChevronLeft} tooltip="Voltar" onClick={onVoltar} />
            <h1 className="pointer-events-none absolute inset-x-0 text-center text-display-xs font-bold text-primary">{titulo}</h1>
            {acao && (
                <Button size="lg" color="primary" className="ml-auto" isDisabled={acao.desabilitada} onClick={acao.onClick}>
                    {acao.label}
                </Button>
            )}
        </header>
    );
}

/** Passos com círculo ligados por linha pontilhada, como no wizard das cotas. Volta só para etapas já feitas. */
export function Stepper({ etapas, atual, onIr }: { etapas: readonly string[]; atual: number; onIr: (i: number) => void }) {
    const margem = `${50 / etapas.length}%`;
    return (
        <ol className="relative grid w-full max-w-[764px]" style={{ gridTemplateColumns: `repeat(${etapas.length}, minmax(0, 1fr))` }}>
            <span aria-hidden="true" className="absolute top-3.5 border-t-2 border-dotted border-primary" style={{ left: margem, right: margem }} />
            {etapas.map((titulo, i) => {
                const status = i < atual ? "completo" : i === atual ? "atual" : "pendente";
                return (
                    <li key={titulo} className="relative flex justify-center">
                        <button
                            type="button"
                            disabled={status !== "completo"}
                            onClick={() => onIr(i)}
                            aria-current={status === "atual" ? "step" : undefined}
                            className="flex flex-col items-center gap-3 outline-none disabled:cursor-default"
                        >
                            <span
                                className={cx(
                                    "flex size-7 items-center justify-center rounded-full text-xs font-medium tabular-nums",
                                    status === "completo" && "bg-[var(--color-fg-quaternary)]",
                                    status === "atual" && "bg-primary text-secondary ring-2 ring-fg-brand-primary ring-inset",
                                    status === "pendente" && "bg-primary text-tertiary ring-1 ring-border-secondary ring-inset",
                                )}
                            >
                                {status === "completo" ? <Check className="size-3 text-white" strokeWidth={3} aria-hidden="true" /> : i + 1}
                            </span>
                            <span className={cx("text-sm font-semibold", status === "pendente" ? "text-tertiary" : "text-secondary")}>{titulo}</span>
                        </button>
                    </li>
                );
            })}
        </ol>
    );
}
