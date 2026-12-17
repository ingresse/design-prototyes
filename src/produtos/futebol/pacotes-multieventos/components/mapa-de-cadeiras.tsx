import { CADEIRAS_POR_FILEIRA, estadoDaCadeiraNoJogo, FILEIRAS_DO_MAPA, type EstadoDosPacotes } from "@/plataforma";
import { cx } from "@/utils/cx";

/*
 * Mapa de cadeiras de um setor para vários jogos (PMC-30): a cadeira só está livre se estiver livre
 * em todos os jogos escolhidos; A1 a A4 são cadeiras fixas de sócio. A escolhida vale para todos.
 */

const T = {
    campo: "CAMPO",
    arraste: "Arraste o mapa para o lado para ver todas as cadeiras.",
    cadeira: (c: string) => `Cadeira ${c}`,
    ocupada: ", ocupada em algum dos seus jogos",
    socio: ", cadeira fixa de sócio",
    selecionada: ", selecionada",
    legenda: { livre: "Livre em todos", ocupada: "Ocupada em algum jogo", socio: "Cadeira fixa de sócio" },
};

export type EstadoDaCadeira = "livre" | "ocupada" | "socio";

export function estadoDaCadeira(E: EstadoDosPacotes, jogos: string[], setorId: string, cadeira: string): EstadoDaCadeira {
    const estados = jogos.map((j) => estadoDaCadeiraNoJogo(E, j, setorId, cadeira));
    if (estados.includes("socio")) return "socio";
    if (estados.includes("vendida")) return "ocupada";
    return "livre";
}

export const todasAsCadeiras = () => FILEIRAS_DO_MAPA.flatMap((f) => Array.from({ length: CADEIRAS_POR_FILEIRA }, (_, i) => `${f}${i + 1}`));

export function MapaDeCadeiras({ E, jogos, setorId, escolhida, onEscolher }: { E: EstadoDosPacotes; jogos: string[]; setorId: string; escolhida?: string; onEscolher: (c: string) => void }) {
    return (
        <div className="flex flex-col gap-3">
            <div className="overflow-x-auto py-2">
                <div className="mx-auto flex w-max flex-col gap-1">
                    <div className="mb-2 rounded-md border border-dashed border-primary py-1 text-center text-xs tracking-widest text-quaternary">{T.campo}</div>
                    {FILEIRAS_DO_MAPA.map((f) => (
                        <div key={f} className="flex items-center gap-1">
                            <span className="w-4 text-center text-xs text-quaternary">{f}</span>
                            {Array.from({ length: CADEIRAS_POR_FILEIRA }, (_, i) => {
                                const c = `${f}${i + 1}`;
                                const estado = estadoDaCadeira(E, jogos, setorId, c);
                                const sel = escolhida === c;
                                return (
                                    <button
                                        key={c}
                                        type="button"
                                        disabled={estado !== "livre"}
                                        aria-pressed={sel}
                                        aria-label={T.cadeira(c) + (estado === "ocupada" ? T.ocupada : estado === "socio" ? T.socio : "") + (sel ? T.selecionada : "")}
                                        onClick={() => onEscolher(c)}
                                        className={cx(
                                            "size-7 rounded-t-md rounded-b-sm text-[10px] tabular-nums outline-focus-ring transition duration-100 ease-linear focus-visible:outline-2",
                                            estado === "livre" && !sel && "cursor-pointer bg-primary text-tertiary ring-1 ring-brand hover:bg-secondary",
                                            estado === "ocupada" && "cursor-not-allowed bg-quaternary text-transparent",
                                            estado === "socio" && "cursor-not-allowed bg-[repeating-linear-gradient(45deg,var(--color-bg-tertiary),var(--color-bg-tertiary)_3px,var(--color-bg-secondary)_3px,var(--color-bg-secondary)_6px)] text-transparent ring-1 ring-secondary",
                                            sel && "bg-brand-solid font-bold text-white",
                                        )}
                                    >
                                        {i + 1}
                                    </button>
                                );
                            })}
                            <span className="w-4 text-center text-xs text-quaternary">{f}</span>
                        </div>
                    ))}
                </div>
            </div>
            <p className="text-xs text-tertiary sm:hidden">{T.arraste}</p>
            <ul className="flex flex-wrap gap-4 text-xs text-tertiary">
                <li className="flex items-center gap-1.5">
                    <span className="size-3.5 rounded-sm bg-primary ring-1 ring-brand" aria-hidden="true" />
                    {T.legenda.livre}
                </li>
                <li className="flex items-center gap-1.5">
                    <span className="size-3.5 rounded-sm bg-quaternary" aria-hidden="true" />
                    {T.legenda.ocupada}
                </li>
                <li className="flex items-center gap-1.5">
                    <span className="size-3.5 rounded-sm bg-[repeating-linear-gradient(45deg,var(--color-bg-tertiary),var(--color-bg-tertiary)_3px,var(--color-bg-secondary)_3px,var(--color-bg-secondary)_6px)] ring-1 ring-secondary" aria-hidden="true" />
                    {T.legenda.socio}
                </li>
            </ul>
        </div>
    );
}
