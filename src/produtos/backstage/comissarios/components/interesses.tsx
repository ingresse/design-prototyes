import { Checkbox } from "@/components/base/checkbox/checkbox";
import type { Interesse } from "../data/base";

/* ------------------------------------------------------------------ */
/*  O que a pessoa quer vender (BAS-26, BAS-27)                        */
/* ------------------------------------------------------------------ */

export interface OpcaoDeInteresse {
    id: Interesse;
    label: string;
    hint?: string;
    travada?: boolean;
}

export function EscolhaDeInteresses({ opcoes, valor, onChange }: { opcoes: OpcaoDeInteresse[]; valor: Interesse[]; onChange: (v: Interesse[]) => void }) {
    return (
        <fieldset className="flex flex-col gap-3">
            <legend className="mb-2 text-sm font-medium text-secondary">O que você quer vender</legend>
            {opcoes.map((o) => (
                <Checkbox
                    key={o.id}
                    label={o.label}
                    hint={o.hint}
                    isDisabled={o.travada}
                    isSelected={valor.includes(o.id)}
                    onChange={(v) => onChange(v ? [...valor, o.id] : valor.filter((x) => x !== o.id))}
                />
            ))}
        </fieldset>
    );
}
