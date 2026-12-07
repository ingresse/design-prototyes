import { cx } from "@/utils/cx";

/** Número em destaque (pacotes vendidos, receita, jogos disponíveis). `alerta` pinta de erro. */
export function Indicador({ rotulo, valor, dica, alerta = false }: { rotulo: string; valor: string; dica?: string; alerta?: boolean }) {
    return (
        <div className={cx("flex flex-col gap-1 rounded-2xl p-4 ring-1", alerta ? "bg-error-primary ring-error_subtle" : "bg-primary ring-secondary")}>
            <span className="text-sm text-tertiary">{rotulo}</span>
            <span className="text-display-xs font-semibold text-primary tabular-nums">{valor}</span>
            {dica && <span className="text-xs text-tertiary">{dica}</span>}
        </div>
    );
}
