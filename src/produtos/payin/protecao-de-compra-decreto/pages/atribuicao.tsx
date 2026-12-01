import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { BannerProtecao } from "../components/banner-protecao";
import { CarregandoPagamento } from "../components/carregando-pagamento";
import { IngressoCard } from "../components/ingresso-card";
import { ModalCoberturas } from "../components/modal-coberturas";
import { ResumoAtribuicao } from "../components/resumo-atribuicao";
import { Topo } from "../components/topo";
import { VistaPrototipo } from "../components/vista-prototipo";
import { usePedido } from "../data/pedido-store";
import { useForceLightTheme } from "../utils/use-force-light-theme";
import { useTemaNeutro } from "../utils/use-tema-neutro";

/** Tempo do carregamento entre a atribuição e o checkout (simulado). */
const TEMPO_CARREGAMENTO_MS = 1500;

/**
 * Proteção de compra - Decreto: /payin/protecao-de-compra-decreto.
 * Atribuição dos ingressos com a oferta de proteção no topo. O comprador decide ao continuar:
 * "Continuar com proteção" leva ao checkout com a proteção incluída; "Prefiro correr o risco" leva ao checkout,
 * que pede a escolha antes de liberar o pagamento.
 */
export function Atribuicao() {
    useForceLightTheme();
    useTemaNeutro();
    return (
        <VistaPrototipo>
            <Conteudo />
        </VistaPrototipo>
    );
}

function Conteudo() {
    const navigate = useNavigate();
    const { itens, uso, valorProtecao, subtotal, taxas, definirUso, removerIngresso, removerTodos, restaurarIngressos, voltarParaAtribuicao, irParaCheckout } =
        usePedido();
    const [verCoberturas, setVerCoberturas] = useState(false);
    const [carregando, setCarregando] = useState(false);
    const espera = useRef<ReturnType<typeof setTimeout>>(undefined);

    // Voltar do checkout para cá recomeça a decisão da proteção
    useEffect(() => {
        voltarParaAtribuicao();
        return () => clearTimeout(espera.current);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const continuar = (comProtecao: boolean) => {
        if (carregando) return;
        // Simula a preparação do pagamento antes de abrir o checkout
        setCarregando(true);
        espera.current = setTimeout(() => {
            irParaCheckout(comProtecao);
            navigate("/payin/protecao-de-compra-decreto/checkout");
        }, TEMPO_CARREGAMENTO_MS);
    };

    return (
        <div className="min-h-screen bg-[#f8f8f8] font-['Elza'] text-[#181818]">
            <Topo />

            <main className="mx-auto grid max-w-[1440px] gap-4 px-4 pt-5 pb-8 lg:grid-cols-[minmax(0,1fr)_330px] lg:pt-6 lg:pb-16">
                <section className="flex min-w-0 flex-col gap-3 lg:gap-6">
                    {itens.length > 0 && <BannerProtecao valor={valorProtecao} onVerCoberturas={() => setVerCoberturas(true)} />}

                    <h2 className="text-xl leading-[30px] font-bold text-[#181818] lg:pb-4">Quem usará estes ingressos?</h2>

                    {itens.length === 0 ? (
                        <div className="flex flex-col items-start gap-3 rounded-2xl border border-[#d5d5d5] bg-white p-6">
                            <p className="text-md text-[#464646]">Você removeu todos os ingressos desta compra.</p>
                            <button
                                type="button"
                                onClick={restaurarIngressos}
                                className="cursor-pointer rounded-lg border border-[#d4d4d4] bg-white px-3.5 py-2.5 text-sm font-semibold text-[#181818] transition duration-100 ease-linear hover:bg-[#fafafa]"
                            >
                                Adicionar os ingressos de novo
                            </button>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-4">
                            {itens.map((ingresso) => (
                                <IngressoCard
                                    key={ingresso.id}
                                    ingresso={ingresso}
                                    uso={uso[ingresso.id] ?? "meu"}
                                    onUso={(u) => definirUso(ingresso.id, u)}
                                    onRemover={() => removerIngresso(ingresso.id)}
                                />
                            ))}
                        </div>
                    )}
                </section>

                <div className="lg:sticky lg:top-4 lg:self-start">
                    <ResumoAtribuicao
                        itens={itens}
                        taxas={taxas}
                        total={subtotal + taxas}
                        onRemover={removerIngresso}
                        onRemoverTudo={removerTodos}
                        onComProtecao={() => continuar(true)}
                        onSemProtecao={() => continuar(false)}
                    />
                </div>
            </main>

            <ModalCoberturas aberto={verCoberturas} onFechar={() => setVerCoberturas(false)} />
            {carregando && <CarregandoPagamento />}
        </div>
    );
}
