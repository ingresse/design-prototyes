import { type ReactNode, useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { RadioButton, RadioGroup } from "@/components/base/radio-buttons/radio-buttons";
import { Button } from "@/components/base/buttons/button";
import { EVENTO_DEMO, restaurar, type Meio } from "../data/concierge";

/*
 * Moldura das telas de quem compra e de quem paga (celular, fora do Backstage, tema claro).
 * As ferramentas do teste só aparecem com `?ferramentas` no endereço (CNC-70).
 */

export function TelaDoCelular({
    titulo,
    apoio,
    children,
    rodape,
    ferramentas,
}: {
    titulo: string;
    apoio?: ReactNode;
    children: ReactNode;
    rodape?: ReactNode;
    ferramentas?: ReactNode;
}) {
    const [busca] = useSearchParams();
    useEffect(() => {
        document.title = `${titulo} | Ingresse`;
        window.scrollTo(0, 0);
    }, [titulo]);
    return (
        <div className="min-h-dvh bg-primary text-primary">
            <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
                <header className="flex flex-col gap-1 px-4 pt-6 pb-4">
                    <p className="text-sm text-tertiary">
                        {EVENTO_DEMO.nome}, {EVENTO_DEMO.local}
                    </p>
                    <h1 className="text-display-xs font-bold text-balance">{titulo}</h1>
                    {apoio && <p className="text-md text-tertiary">{apoio}</p>}
                </header>
                <main className="flex flex-1 flex-col gap-6 px-4 pb-6">{children}</main>
                {busca.has("ferramentas") && (
                    <aside aria-label="Ferramentas do protótipo" className="flex flex-wrap gap-2 border-t border-dashed border-primary px-4 py-3">
                        {ferramentas}
                        <Button size="xs" color="tertiary" onClick={restaurar}>
                            Restaurar dados
                        </Button>
                    </aside>
                )}
                {rodape && (
                    <footer className="sticky bottom-0 flex flex-col gap-3 border-t border-secondary bg-primary px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
                        {rodape}
                    </footer>
                )}
            </div>
        </div>
    );
}

export function useSemConexao() {
    const [semConexao, setSemConexao] = useState(!navigator.onLine);
    useEffect(() => {
        const muda = () => setSemConexao(!navigator.onLine);
        window.addEventListener("online", muda);
        window.addEventListener("offline", muda);
        return () => {
            window.removeEventListener("online", muda);
            window.removeEventListener("offline", muda);
        };
    }, []);
    return semConexao;
}

/** Forma de pagamento. Simulado: nenhum dado de cartão ou chave é pedido. */
export function FormaDePagamento({ meio, onChange }: { meio: Meio; onChange: (m: Meio) => void }) {
    return (
        <RadioGroup aria-label="Forma de pagamento" value={meio} onChange={(v) => onChange(v as Meio)} className="gap-3">
            <RadioButton value="pix" label="Pix" hint="Você paga no app do seu banco." />
            <RadioButton value="cartao" label="Cartão de crédito" hint="Neste protótipo, nenhum dado do cartão é pedido." />
        </RadioGroup>
    );
}

/** Pagamento simulado: processa por 1,2 s; `recusar` força a recusa para o teste. */
export function usePagamento() {
    const [processando, setProcessando] = useState(false);
    const [erro, setErro] = useState("");
    const [recusar, setRecusar] = useState(false);
    const semConexao = useSemConexao();
    const pagar = (aprovar: () => void) => {
        if (semConexao) return setErro("Conecte-se à internet e tente de novo. Nada foi cobrado.");
        setErro("");
        setProcessando(true);
        window.setTimeout(() => {
            setProcessando(false);
            if (recusar) {
                setRecusar(false);
                return setErro("Tente de novo ou troque a forma de pagamento. O pagamento não foi aprovado e nada foi cobrado.");
            }
            aprovar();
        }, 1200);
    };
    return {
        pagar,
        processando,
        erro,
        forcarRecusa: () => setRecusar(true),
        recusaArmada: recusar,
    };
}
