import type { FC } from "react";
import { Building02, Ticket02, Tv03 } from "@untitledui/icons";
import { cx } from "@/utils/cx";

/*
 * Tipo de evento (EVT-213, pedido do Victor em 18/12/2026, no porte dos modelos do TicketFairy): três cartões que
 * dizem que evento é esse, com exemplos de evento, e não de data. É a escolha do tipo que decide como o campo de
 * data abre: uma data só, um período de dias seguidos ou uma lista de dias e horários. O produto já sabe que é
 * entretenimento; o que falta saber é isto. São três e só três: a lista do TicketFairy (club show, concert,
 * festival, conferência…) mistura tipo de evento com configuração de ingresso, e aqui cada cartão responde uma
 * pergunta só.
 */

/** Os três tipos. Os valores são os mesmos de `Formulario["formato"]`, para o resto da tela não ter outro nome. */
export type TipoDeEvento = "dia" | "continuo" | "sessoes";

export const TIPOS_DE_EVENTO: { id: TipoDeEvento; titulo: string; exemplos: string; icone: FC<{ className?: string }> }[] = [
    { id: "dia", titulo: "Show ou festa", exemplos: "Show, festa, peça ou stand-up", icone: Ticket02 },
    { id: "continuo", titulo: "Festival ou congresso", exemplos: "Festival, feira, congresso ou convenção", icone: Building02 },
    { id: "sessoes", titulo: "Exposição ou temporada", exemplos: "Exposição, visita, tour ou peça em cartaz", icone: Tv03 },
];

export const tipoDeEvento = (id: string) => TIPOS_DE_EVENTO.find((t) => t.id === id);

interface CampoTipoDeEventoProps {
    valor: TipoDeEvento | null;
    onChange: (valor: TipoDeEvento) => void;
    erro?: string;
}

export function CampoTipoDeEvento({ valor, onChange, erro }: CampoTipoDeEventoProps) {
    return (
        <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold text-primary">Tipo de evento</h2>
            <div role="radiogroup" aria-label="Tipo de evento" className="grid gap-3 sm:grid-cols-3">
                {TIPOS_DE_EVENTO.map(({ id, titulo, exemplos, icone: Icone }) => {
                    const ativo = valor === id;
                    return (
                        <button
                            key={id}
                            type="button"
                            role="radio"
                            aria-checked={ativo}
                            onClick={() => onChange(id)}
                            // O anel vai por dentro: a coluna do formulário corta o que passa da borda esquerda.
                            className={cx(
                                "flex items-center gap-3 rounded-xl bg-primary p-3 text-left outline-hidden ring-1 transition duration-100 ease-linear ring-inset focus-visible:ring-2 focus-visible:ring-brand",
                                ativo ? "ring-2 ring-brand" : "ring-secondary hover:ring-primary",
                            )}
                        >
                            <span className={cx("flex size-9 shrink-0 items-center justify-center rounded-lg transition duration-100 ease-linear", ativo ? "bg-brand-solid" : "bg-secondary")}>
                                <Icone className={cx("size-5", ativo ? "text-white" : "text-fg-quaternary")} aria-hidden="true" />
                            </span>
                            <span className="flex min-w-0 flex-col">
                                <span className="text-sm font-semibold text-primary">{titulo}</span>
                                <span className="text-sm text-tertiary">{exemplos}</span>
                            </span>
                        </button>
                    );
                })}
            </div>
            {erro && <p className="text-sm text-error-primary">{erro}</p>}
        </section>
    );
}
