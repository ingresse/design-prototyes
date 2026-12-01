import { toast } from "sonner";
import { cx } from "@/utils/cx";
import chevron from "../assets/ic-chevron-down.svg";
import clickToPay from "../assets/ic-clicktopay.svg";
import credito from "../assets/ic-creditcard.svg";
import debito from "../assets/ic-debit.svg";
import google from "../assets/ic-google.png";
import pix from "../assets/ic-pix.svg";

const METODOS = [
    { id: "pix", nome: "Pix", icone: pix },
    { id: "credito", nome: "Cartão de crédito", icone: credito },
    { id: "debito", nome: "Cartão de débito", icone: debito },
    { id: "google-pay", nome: "Google Pay", icone: google },
    { id: "click-to-pay", nome: "Click To Pay", icone: clickToPay },
];

/**
 * "Escolha como pagar". Enquanto a proteção não foi decidida, os meios ficam bloqueados (50% de opacidade)
 * com o aviso de que é preciso escolher. O pagamento em si não faz parte deste protótipo.
 */
export function CheckoutMetodos({ bloqueado }: { bloqueado: boolean }) {
    return (
        <section aria-labelledby="titulo-pagamento" className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
                <h2 id="titulo-pagamento" className="text-md font-bold text-[#181818]">
                    Escolha como pagar
                </h2>
                {bloqueado && (
                    <p id="aviso-pagamento" className="text-sm leading-[1.4] text-[#404040]">
                        Escolha uma das opções de proteção acima para liberar o pagamento.
                    </p>
                )}
            </div>
            <ul className="flex flex-col gap-4">
                {METODOS.map(({ id, nome, icone }) => (
                    <li key={id}>
                        <button
                            type="button"
                            disabled={bloqueado}
                            aria-describedby={bloqueado ? "aviso-pagamento" : undefined}
                            onClick={() => toast(`${nome} não faz parte deste protótipo`, { description: "A jornada termina na escolha da proteção." })}
                            className={cx(
                                "flex w-full items-center justify-between rounded-2xl border border-[#e5e5e5] bg-white px-4 py-3 text-left shadow-[0_0_2px_rgba(0,0,0,0.05),0_0_5px_rgba(0,0,0,0.07)] transition duration-200 ease-linear",
                                bloqueado ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:bg-[#fafafa]",
                            )}
                        >
                            <span className="flex items-center gap-3">
                                <span className="flex size-8 items-center justify-center rounded-full border border-[#e6e6e6]">
                                    <img src={icone} alt="" className="size-[18px]" />
                                </span>
                                <span className="text-sm font-medium text-[#181818]">{nome}</span>
                            </span>
                            <img src={chevron} alt="" />
                        </button>
                    </li>
                ))}
            </ul>
        </section>
    );
}
