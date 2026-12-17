import { BadgeWithDot } from "@/components/base/badges/badges";
import type { SituacaoDoPacote } from "@/plataforma";
import { cx } from "@/utils/cx";

/** Situação do pacote com o motivo embaixo (PMV-40): parado em vermelho; sem abertura, agendado e "vendendo com os restantes" em cinza. */
export function SeloDeSituacao({ situacao, comMotivo = true }: { situacao: SituacaoDoPacote; comMotivo?: boolean }) {
    const mostrarMotivo = comMotivo && situacao.motivo && ["parado", "sem-abertura", "agendado", "a-venda"].includes(situacao.id);
    return (
        <div className="flex min-w-0 flex-col items-start gap-1">
            <BadgeWithDot size="sm" type="pill-color" color={situacao.cor}>
                {situacao.rotulo}
            </BadgeWithDot>
            {mostrarMotivo && <span className={cx("text-xs", situacao.id === "parado" ? "text-error-primary" : "text-tertiary")}>{situacao.motivo}</span>}
        </div>
    );
}
