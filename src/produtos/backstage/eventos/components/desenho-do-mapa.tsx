import { cx } from "@/utils/cx";
import { assentosBloqueadosNoSetor, setoresDoMapa } from "../data/setores-do-mapa";

/**
 * O desenho de um mapa de assentos, como placeholder do editor de verdade (21/12/2026, pedido do Victor: "pode fazer um
 * placeholder com setor selecionável para o teste"). O palco em cima e os setores em grade embaixo. Com `onSelecionar`,
 * cada setor é um botão; bloqueado, fica apagado e tracejado; o escolhido ganha o contorno forte.
 */
export function DesenhoDoMapa({
    mapaId,
    bloqueados = [],
    selecionado = null,
    onSelecionar,
    miniatura = false,
    className,
}: {
    mapaId: string;
    bloqueados?: string[];
    selecionado?: string | null;
    onSelecionar?: (setorId: string) => void;
    miniatura?: boolean;
    className?: string;
}) {
    const setores = setoresDoMapa(mapaId);
    const colunas = setores.length <= 4 ? 2 : 3;
    const linhas = Math.ceil(setores.length / colunas);
    const [x0, y0, largura, altura, vao] = [40, 120, 520, 250, 14];
    const w = (largura - vao * (colunas - 1)) / colunas;
    const h = (altura - vao * (linhas - 1)) / linhas;

    return (
        <svg viewBox="0 0 600 400" className={cx("h-auto w-full", className)} role={onSelecionar ? "group" : "img"} aria-label={onSelecionar ? "Setores do mapa" : "Mapa de assentos"}>
            <rect x={180} y={28} width={240} height={64} rx={32} className="fill-bg-quaternary" />
            {!miniatura && (
                <text x={300} y={66} textAnchor="middle" className="fill-fg-secondary text-sm font-semibold">
                    Palco
                </text>
            )}
            {setores.map((s, i) => {
                const x = x0 + (i % colunas) * (w + vao);
                const y = y0 + Math.floor(i / colunas) * (h + vao);
                const bloqueado = bloqueados.includes(s.id);
                const escolhido = selecionado === s.id;
                const desenho = (
                    <>
                        <rect
                            x={x}
                            y={y}
                            width={w}
                            height={h}
                            rx={12}
                            strokeWidth={escolhido ? 3 : 1.5}
                            strokeDasharray={bloqueado ? "6 5" : undefined}
                            className={cx(
                                "transition-colors duration-100 ease-linear",
                                bloqueado ? "fill-bg-tertiary stroke-fg-quaternary" : "fill-bg-brand-secondary stroke-fg-brand-secondary",
                                escolhido && "stroke-fg-primary",
                                onSelecionar && "group-hover:opacity-80",
                            )}
                        />
                        {!miniatura && (
                            <>
                                <text x={x + w / 2} y={y + h / 2 - 2} textAnchor="middle" className={cx("text-sm font-semibold", bloqueado ? "fill-fg-quaternary" : "fill-fg-primary")}>
                                    {s.nome}
                                </text>
                                <text x={x + w / 2} y={y + h / 2 + 18} textAnchor="middle" className="fill-fg-tertiary text-sm">
                                    {bloqueado
                                        ? "Bloqueado"
                                        : assentosBloqueadosNoSetor(s.id, bloqueados)
                                          ? `${assentosBloqueadosNoSetor(s.id, bloqueados)} ${assentosBloqueadosNoSetor(s.id, bloqueados) === 1 ? "assento bloqueado" : "assentos bloqueados"}`
                                          : `${s.assentos.toLocaleString("pt-BR")} lugares`}
                                </text>
                            </>
                        )}
                    </>
                );
                return onSelecionar ? (
                    <g
                        key={s.id}
                        role="button"
                        tabIndex={0}
                        aria-pressed={escolhido}
                        aria-label={`${s.nome}${bloqueado ? ", bloqueado nesta sessão" : ""}`}
                        className="group cursor-pointer outline-hidden focus-visible:[&>rect]:stroke-fg-brand-primary"
                        onClick={() => onSelecionar(s.id)}
                        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onSelecionar(s.id))}
                    >
                        {desenho}
                    </g>
                ) : (
                    <g key={s.id}>{desenho}</g>
                );
            })}
        </svg>
    );
}
