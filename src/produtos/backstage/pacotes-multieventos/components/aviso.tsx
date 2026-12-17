import type { FC, ReactNode } from "react";
import { AlertCircle, AlertTriangle, CheckCircle, InfoCircle } from "@untitledui/icons";
import { cx } from "@/utils/cx";

/*
 * Aviso dentro da tela (status, alerta, orientação): ícone, título e texto, nas cores semânticas do DS.
 * Erro e alerta são `role="alert"`; os outros, `role="status"`, para o leitor de tela anunciar.
 */

type Tom = "info" | "sucesso" | "alerta" | "erro";

const TONS: Record<Tom, { caixa: string; texto: string; icone: FC<{ className?: string }> }> = {
    info: { caixa: "bg-secondary ring-1 ring-secondary", texto: "text-secondary", icone: InfoCircle },
    sucesso: { caixa: "bg-success-primary", texto: "text-success-primary", icone: CheckCircle },
    alerta: { caixa: "bg-warning-primary", texto: "text-warning-primary", icone: AlertTriangle },
    erro: { caixa: "bg-error-primary", texto: "text-error-primary", icone: AlertCircle },
};

export function Aviso({ tom = "info", titulo, children, acao, className }: { tom?: Tom; titulo?: ReactNode; children?: ReactNode; acao?: ReactNode; className?: string }) {
    const { caixa, texto, icone: Icone } = TONS[tom];
    return (
        <div role={tom === "erro" || tom === "alerta" ? "alert" : "status"} className={cx("flex gap-3 rounded-xl px-4 py-3", caixa, className)}>
            <Icone className={cx("mt-0.5 size-5 shrink-0", texto)} aria-hidden="true" />
            <div className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
                {titulo && <p className={cx("font-semibold", texto)}>{titulo}</p>}
                {children && <div className="text-secondary">{children}</div>}
                {acao && <div className="mt-1 flex flex-wrap gap-2">{acao}</div>}
            </div>
        </div>
    );
}
