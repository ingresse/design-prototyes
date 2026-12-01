import { useEffect, useId, useRef, useState } from "react";
import { cx } from "@/utils/cx";
import { brl } from "../data/evento";
import type { EscolhaProtecao as Escolha } from "../data/pedido-store";
import "./protecao.css";

/** Tempo em que a opção "com proteção" fica marcada antes de o bloco dar lugar à linha no resumo. */
const ESPERA_CONFIRMACAO_MS = 350;

interface Props {
    escolha: Escolha;
    valor: number;
    onEscolher: (escolha: "com" | "sem") => void;
    onVerCoberturas: () => void;
}

/**
 * "Quer proteger seu ingresso?": escolha obrigatória no checkout de quem chegou sem proteção.
 * Nenhuma opção vem marcada; enquanto não há escolha, o pagamento fica bloqueado.
 * Figma: 10784:42727 (web, lado a lado) e 10360:31802 (celular, empilhado).
 */
export function EscolhaProtecao({ escolha, valor, onEscolher, onVerCoberturas }: Props) {
    const titulo = useId();
    // "Com proteção" marca o rádio e só depois confirma, para o comprador ver a seleção antes de o bloco sair
    const [confirmando, setConfirmando] = useState(false);
    const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
    useEffect(() => () => clearTimeout(espera.current), []);

    const marcada: Escolha = confirmando ? "com" : escolha;

    const escolherCom = () => {
        if (confirmando) return;
        setConfirmando(true);
        espera.current = setTimeout(() => onEscolher("com"), ESPERA_CONFIRMACAO_MS);
    };

    return (
        <section aria-labelledby={titulo} className="flex flex-col gap-4 lg:gap-3">
            <h2 id={titulo} className="text-md font-bold text-[#171717]">
                Quer proteger seu ingresso?
            </h2>

            <div role="radiogroup" aria-labelledby={titulo} className="flex flex-col gap-4 pt-[9px] sm:flex-row sm:items-stretch">
                <Opcao
                    marcada={marcada === "com"}
                    destaque={marcada === null}
                    onMarcar={escolherCom}
                    titulo={`Compra protegida por ${brl(valor)}!`}
                    classeTitulo="text-md"
                    selo="Mais de 200 compradores ativaram"
                >
                    <p className="text-[13px] leading-[19px] text-[#171717]">Quero meu dinheiro de volta nos casos previstos:</p>
                    <button
                        type="button"
                        aria-haspopup="dialog"
                        onClick={onVerCoberturas}
                        className="pointer-events-auto relative z-10 cursor-pointer self-start rounded-xs text-sm font-semibold text-[#525252] underline [text-underline-position:from-font] outline-focus-ring transition duration-100 ease-linear hover:text-[#171717] focus-visible:outline-2 focus-visible:outline-offset-2"
                    >
                        Ver as coberturas
                    </button>
                </Opcao>

                <Opcao
                    marcada={marcada === "sem"}
                    destaque={false}
                    onMarcar={() => !confirmando && onEscolher("sem")}
                    titulo="Seguir sem proteção adicional"
                    classeTitulo="text-md sm:text-sm"
                >
                    <p className="text-[13px] leading-[19px] text-[#525252] sm:text-xs sm:leading-[19px]">
                        Tenho certeza que vou ao evento, imprevistos acontecem.
                    </p>
                </Opcao>
            </div>
        </section>
    );
}

interface PropsOpcao {
    marcada: boolean;
    /** Borda vermelha na opção recomendada enquanto o comprador não escolheu. */
    destaque: boolean;
    onMarcar: () => void;
    titulo: string;
    classeTitulo: string;
    selo?: string;
    children: React.ReactNode;
}

function Opcao({ marcada, destaque, onMarcar, titulo, classeTitulo, selo, children }: PropsOpcao) {
    const idTitulo = useId();

    return (
        <div
            className={cx(
                "relative flex flex-1 flex-col rounded-xl border-2 bg-white px-[18px] py-4 transition duration-100 ease-linear has-[[role=radio]:focus-visible]:outline-2 has-[[role=radio]:focus-visible]:outline-offset-2 has-[[role=radio]:focus-visible]:outline-focus-ring",
                destaque ? "pcd-chamada border-[#ff271a]" : "border-[#e5e5e5] hover:border-[#d4d4d4]",
            )}
        >
            {/* O cartão inteiro marca a opção; o link de coberturas fica por cima e não marca */}
            <button type="button" role="radio" aria-checked={marcada} aria-labelledby={idTitulo} onClick={onMarcar} className="absolute inset-0 cursor-pointer rounded-[10px] outline-hidden" />

            <div className="pointer-events-none relative flex flex-col gap-2">
                <p className="flex items-center gap-2">
                    <span
                        aria-hidden="true"
                        className={cx(
                            "relative flex size-4 shrink-0 items-center justify-center rounded-full border",
                            marcada ? "border-[#ff271a] bg-[#ff271a]" : "border-[#d4d4d4] bg-white",
                        )}
                    >
                        {marcada && <span className="pcd-marca size-1.5 rounded-full bg-white" />}
                        {/* Sem escolha ainda: o rádio da opção recomendada pisca como selecionado, em loop */}
                        {destaque && !marcada && (
                            <span className="pcd-pisca absolute -inset-px flex items-center justify-center rounded-full bg-[#ff271a]">
                                <span className="size-1.5 rounded-full bg-white" />
                            </span>
                        )}
                    </span>
                    <span id={idTitulo} className={cx("leading-6 font-semibold text-[#171717]", classeTitulo)}>
                        {titulo}
                    </span>
                </p>
                {children}
            </div>

            {selo && (
                <span className="pointer-events-none absolute -top-[10px] right-3 overflow-hidden rounded-full border border-[#bbf7d0] bg-[#f0fdf4] px-2 py-0.5 text-xs leading-[18px] font-medium whitespace-nowrap text-[#15803d] min-[400px]:right-auto min-[400px]:left-[114px]">
                    {selo}
                    {destaque && (
                        <span aria-hidden="true" className="pcd-brilho absolute top-0 -left-10 h-full w-[30px] bg-linear-to-r from-white/0 via-white/50 to-white/0" />
                    )}
                </span>
            )}
        </div>
    );
}
