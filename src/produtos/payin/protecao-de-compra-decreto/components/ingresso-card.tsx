import { useId, useState } from "react";
import { ChevronDown, InfoCircle, Trash01 } from "@untitledui/icons";
import { cx } from "@/utils/cx";
import { type IngressoEvento, SESSOES, brl } from "../data/evento";
import type { UsoIngresso } from "../data/pedido-store";

const OPCOES: { valor: UsoIngresso; rotulo: string }[] = [
    { valor: "meu", rotulo: "Meu ingresso" },
    { valor: "outro", rotulo: "Atribuir a outro usuário" },
];

interface Props {
    ingresso: IngressoEvento;
    uso: UsoIngresso;
    onUso: (uso: UsoIngresso) => void;
    onRemover: () => void;
}

/** Card de um ingresso na atribuição: sessões, quem vai usar e os detalhes recolhidos. Figma: 10352:20521. */
export function IngressoCard({ ingresso, uso, onUso, onRemover }: Props) {
    const [detalhes, setDetalhes] = useState(false);
    const grupo = useId();

    return (
        <article className="flex flex-col overflow-hidden rounded-2xl border border-[#d5d5d5] bg-white p-4">
            <header className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-col gap-2">
                    <h3 className="flex items-center gap-1.5 text-lg leading-7 font-bold text-[#181818]">
                        {ingresso.nome}
                        <InfoCircle className="size-4 shrink-0 text-[#ff271a]" aria-hidden="true" />
                    </h3>
                    <ul className="flex flex-wrap gap-1">
                        {SESSOES.map((s) => (
                            <li key={s} className="flex h-[22px] items-center rounded-full bg-[#f8f8f8] px-2 text-xs font-medium text-[#181818]">
                                {s}
                            </li>
                        ))}
                    </ul>
                </div>
                <button
                    type="button"
                    aria-label={`Remover ${ingresso.nome}`}
                    onClick={onRemover}
                    className="-m-2 flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#ff271a] outline-focus-ring transition duration-100 ease-linear hover:bg-[#fff1f0] focus-visible:outline-2"
                >
                    <Trash01 className="size-5" aria-hidden="true" />
                </button>
            </header>

            <div role="radiogroup" aria-label={`Quem usará ${ingresso.nome}`} className="flex flex-col gap-0.5 py-4">
                {OPCOES.map(({ valor, rotulo }) => {
                    const marcado = uso === valor;
                    return (
                        <label
                            key={valor}
                            className={cx(
                                "flex min-h-[54px] cursor-pointer items-center gap-4 rounded-2xl border bg-white p-4 text-sm font-medium transition duration-100 ease-linear has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus-ring",
                                marcado ? "border-black text-[#464646]" : "border-[#d5d5d5] text-[#737373] hover:border-[#a3a3a3]",
                            )}
                        >
                            <input type="radio" name={grupo} checked={marcado} onChange={() => onUso(valor)} className="sr-only" />
                            <span
                                aria-hidden="true"
                                className={cx("size-6 shrink-0 rounded-full bg-white", marcado ? "border-[5px] border-[#181818]" : "border-2 border-[#d5d5d5]")}
                            />
                            {rotulo}
                        </label>
                    );
                })}
            </div>

            <div className="-mx-3 -mb-4 border-t border-[#e6e6e6]">
                <button
                    type="button"
                    aria-expanded={detalhes}
                    onClick={() => setDetalhes((d) => !d)}
                    className="flex h-[50px] w-full cursor-pointer items-center justify-between px-3 text-md text-[#464646] outline-focus-ring focus-visible:outline-2 focus-visible:-outline-offset-2"
                >
                    Detalhes
                    <ChevronDown className={cx("size-5 text-[#ff271a] transition-transform duration-150 ease-linear", detalhes && "rotate-180")} aria-hidden="true" />
                </button>
                {detalhes && (
                    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 border-t border-[#e6e6e6] px-3 py-3 text-sm text-[#464646]">
                        <dt>Lote</dt>
                        <dd className="text-right text-[#181818]">{ingresso.lote}</dd>
                        <dt>Período</dt>
                        <dd className="text-right text-[#181818]">{ingresso.periodo}</dd>
                        <dt>Valor</dt>
                        <dd className="text-right font-semibold text-[#181818] tabular-nums">{brl(ingresso.preco)}</dd>
                    </dl>
                )}
            </div>
        </article>
    );
}
