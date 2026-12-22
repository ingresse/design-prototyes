import { cx } from "@/utils/cx";
import { situacaoDoEspaco, useConcierge, type Espaco, type SituacaoDoEspaco } from "../data/concierge";

/*
 * Desenho do mapa de uma noite. Imita o vocabulário do mapa de assentos próprio (mesa redonda com
 * cadeiras, camarote retangular), mas é um desenho do protótipo, não o renderizador (CNC-03).
 * Situação nunca só por cor: cada estado tem também um traço próprio (UI-A11Y).
 */

export const ROTULO_DA_SITUACAO: Record<SituacaoDoEspaco, string> = {
    livre: "Livre",
    reservado: "Reservado",
    vendido: "Vendido",
    fora: "Fora de venda",
};

/** Para quem compra, reservado, vendido e fora de venda são a mesma coisa (CNC-21). */
export const rotuloParaComprador = (s: SituacaoDoEspaco) => (s === "livre" ? "Disponível" : "Indisponível");

const ESTILO: Record<SituacaoDoEspaco | "indisponivel", string> = {
    livre: "fill-bg-primary stroke-fg-brand-primary",
    reservado: "fill-bg-warning-secondary stroke-fg-warning-primary [stroke-dasharray:4_2]",
    vendido: "fill-bg-success-secondary stroke-fg-success-primary",
    fora: "fill-bg-quaternary stroke-fg-quaternary [stroke-dasharray:2_3]",
    indisponivel: "fill-bg-quaternary stroke-transparent",
};

export function MapaDaNoite({
    noiteId,
    selecionado,
    aoEscolher,
    publico = "equipe",
    meuHold,
    className,
}: {
    noiteId: string;
    selecionado?: string | null;
    aoEscolher: (espaco: Espaco) => void;
    publico?: "equipe" | "comprador";
    meuHold?: string;
    className?: string;
}) {
    const estado = useConcierge();
    const comprador = publico === "comprador";
    return (
        <svg viewBox="0 0 360 340" className={cx("h-auto w-full select-none", className)} role="group" aria-label="Mapa de mesas e camarotes">
            <rect x="90" y="12" width="180" height="40" rx="8" className="fill-bg-tertiary" />
            <text x="180" y="37" textAnchor="middle" className="fill-fg-primary text-xs font-semibold">
                Palco
            </text>
            {estado.espacos.map((espaco) => {
                const situacao = situacaoDoEspaco(estado, noiteId, espaco, meuHold);
                const marcado = selecionado === espaco.id;
                const bloqueado = comprador && situacao !== "livre";
                const rotulo = comprador ? rotuloParaComprador(situacao) : ROTULO_DA_SITUACAO[situacao];
                const estilo = cx(
                    "stroke-[1.5]",
                    bloqueado ? ESTILO.indisponivel : ESTILO[situacao],
                    marcado && "fill-bg-brand-solid stroke-fg-brand-primary [stroke-dasharray:none]",
                );
                const corDoTexto = marcado ? "fill-fg-white" : bloqueado ? "fill-fg-quaternary" : "fill-fg-primary";
                const mesa = espaco.tipo === "mesa";
                const cx0 = mesa ? espaco.x : espaco.x + 25;
                const cy0 = mesa ? espaco.y : espaco.y + 33;
                return (
                    <g
                        key={espaco.id}
                        role="button"
                        tabIndex={bloqueado ? -1 : 0}
                        aria-disabled={bloqueado || undefined}
                        aria-pressed={marcado}
                        aria-label={`${espaco.nome}, até ${espaco.capacidade} pessoas, ${rotulo}`}
                        className={cx("outline-none [&:focus-visible>.forma]:stroke-[3]", bloqueado ? "cursor-not-allowed" : "cursor-pointer")}
                        onClick={() => !bloqueado && aoEscolher(espaco)}
                        onKeyDown={(e) => {
                            if (bloqueado || (e.key !== "Enter" && e.key !== " ")) return;
                            e.preventDefault();
                            aoEscolher(espaco);
                        }}
                    >
                        {mesa ? (
                            <>
                                {Array.from({ length: espaco.capacidade }, (_, i) => {
                                    const a = (i / espaco.capacidade) * Math.PI * 2;
                                    return (
                                        <circle
                                            key={i}
                                            cx={espaco.x + Math.cos(a) * 20}
                                            cy={espaco.y + Math.sin(a) * 20}
                                            r="3.5"
                                            className={bloqueado ? "fill-bg-quaternary" : "fill-fg-quaternary"}
                                        />
                                    );
                                })}
                                <circle cx={espaco.x} cy={espaco.y} r="15" className={cx("forma", estilo)} />
                            </>
                        ) : (
                            <rect x={espaco.x} y={espaco.y} width="50" height="66" rx="8" className={cx("forma", estilo)} />
                        )}
                        <text x={cx0} y={cy0 + 4} textAnchor="middle" className={cx("text-[11px] font-semibold", corDoTexto)}>
                            {mesa ? espaco.id.slice(1) : `C${espaco.id.slice(1)}`}
                        </text>
                    </g>
                );
            })}
        </svg>
    );
}

export function Legenda({ publico = "equipe" }: { publico?: "equipe" | "comprador" }) {
    const itens =
        publico === "comprador"
            ? [
                  { estilo: ESTILO.livre, texto: "Disponível" },
                  { estilo: ESTILO.indisponivel, texto: "Indisponível" },
              ]
            : (Object.keys(ROTULO_DA_SITUACAO) as SituacaoDoEspaco[]).map((s) => ({
                  estilo: ESTILO[s],
                  texto: ROTULO_DA_SITUACAO[s],
              }));
    return (
        <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-tertiary">
            {itens.map((i) => (
                <li key={i.texto} className="flex items-center gap-2">
                    <svg viewBox="0 0 14 14" className="size-3.5" aria-hidden="true">
                        <circle cx="7" cy="7" r="6" className={cx("stroke-[1.5]", i.estilo)} />
                    </svg>
                    {i.texto}
                </li>
            ))}
        </ul>
    );
}
