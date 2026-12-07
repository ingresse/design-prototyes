import { primeiroJogo, ultimoJogo, type PacoteMultieventos } from "@/plataforma";
import { cx } from "@/utils/cx";

/*
 * Capa gerada do pacote multieventos (até haver banner na plataforma): "Pacotes", o nome, quantos
 * jogos, do primeiro ao último jogo e o local, sobre um degradê de marca. Encerrado fica em cinza.
 */

const FUNDOS = ["from-brand-600 to-brand-900", "from-blue-600 to-indigo-900", "from-sky-600 to-blue-900"];
const ddmm = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

export function PosterDoMultieventos({ multieventos, indice = 0, encerrado = false, className }: { multieventos?: PacoteMultieventos; indice?: number; encerrado?: boolean; className?: string }) {
    const primeiro = multieventos && primeiroJogo(multieventos);
    const ultimo = multieventos && ultimoJogo(multieventos);
    return (
        <div
            aria-hidden="true"
            className={cx(
                "flex size-full flex-col justify-between bg-linear-to-br p-4 text-white",
                encerrado ? "from-gray-500 to-gray-800" : FUNDOS[indice % FUNDOS.length],
                className,
            )}
        >
            <span className="text-xs font-semibold tracking-widest opacity-80">PACOTES</span>
            <div className="flex flex-col gap-1">
                <span className="line-clamp-3 text-xl leading-tight font-bold">{multieventos?.nome || "Novo pacote multieventos"}</span>
                {multieventos && <span className="text-sm opacity-85">{multieventos.jogos.length} jogos</span>}
                {primeiro && ultimo && (
                    <span className="text-sm font-semibold tabular-nums">
                        {ddmm(primeiro.data)} a {ddmm(ultimo.data)}
                    </span>
                )}
            </div>
            <span className="text-xs opacity-80">{multieventos?.local ?? ""}</span>
        </div>
    );
}
