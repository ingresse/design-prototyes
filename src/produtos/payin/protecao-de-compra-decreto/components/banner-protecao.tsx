import { ShieldTick } from "@untitledui/icons";
import { brl } from "../data/evento";

/**
 * Oferta de proteção no topo da atribuição: explica a proteção, mostra o valor e abre as coberturas.
 * A escolha em si acontece nos botões do resumo ("Continuar com proteção" / "Prefiro correr o risco").
 * Figma: 10352:20506 (web) e 10352:20806 (celular, sem o ícone e com o valor embaixo).
 */
export function BannerProtecao({ valor, onVerCoberturas }: { valor: number; onVerCoberturas: () => void }) {
    return (
        <section
            aria-label="Proteção de compra"
            className="flex flex-col gap-2 rounded-xl border border-[#d5d5d5] bg-white p-4 lg:flex-row lg:items-center lg:gap-3 lg:py-3"
        >
            <span className="hidden size-8 shrink-0 items-center justify-center rounded-full bg-[#f0fdf4] lg:flex">
                <ShieldTick className="size-[18px] text-[#16a34a]" aria-hidden="true" />
            </span>

            <div className="flex min-w-0 flex-1 flex-col gap-1 lg:gap-0.5">
                <h2 className="text-[15px] leading-5 font-semibold text-[#181818]">Imprevistos acontecem. Proteja sua compra.</h2>
                <p className="text-[13px] leading-[18px] text-[#464646]">
                    Se uma situação coberta ocorrer e impedir sua ida, você pode solicitar o reembolso.{" "}
                    <button
                        type="button"
                        aria-haspopup="dialog"
                        onClick={onVerCoberturas}
                        className="cursor-pointer rounded-xs text-sm leading-[18px] font-bold text-[#c81f14] underline [text-underline-position:from-font] outline-focus-ring transition duration-100 ease-linear hover:text-[#a31a11] focus-visible:outline-2 focus-visible:outline-offset-2"
                    >
                        Conheça as coberturas!
                    </button>
                </p>
            </div>

            <p className="flex shrink-0 items-baseline gap-2 whitespace-nowrap lg:flex-col lg:items-end lg:gap-0">
                <span className="text-sm leading-5 font-semibold text-[#181818] tabular-nums">{brl(valor)}</span>
                <span className="text-[11px] leading-[14px] text-[#464646]">Valor da proteção</span>
            </p>
        </section>
    );
}
