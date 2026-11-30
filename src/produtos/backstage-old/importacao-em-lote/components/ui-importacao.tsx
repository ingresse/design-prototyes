/* ------------------------------------------------------------------ */
/*  Peças comuns da Importação em lote: tema (o mesmo das cotas e do   */
/*  Controle de entrada), a rota-pai que põe o evento do experimento   */
/*  em contexto e o aviso em linha composto do DS.                     */
/* ------------------------------------------------------------------ */

import { useEffect, useLayoutEffect, useState, type FC, type ReactNode } from "react";
import { Outlet } from "react-router";
import { AlertCircle, CheckCircle, InfoCircle } from "@untitledui/icons";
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
