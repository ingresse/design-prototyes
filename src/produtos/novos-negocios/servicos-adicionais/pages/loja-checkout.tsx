import { useRef } from "react";
import { Navigate, useNavigate } from "react-router";
import { useForceLightTheme } from "../../utils/use-force-light-theme";
import { BASE_LOJA, ItensResumoLoja, MarcaLoja, RetiradaResumo } from "../components/loja/pecas-loja";
import { IconeCartao, IconeClickToPay, IconeGoogle, IconePix, MetodoPagamento } from "../components/metodos-pagamento";
import { MolduraCheckout } from "../components/moldura-checkout";
import { VistaPrototipo } from "../components/vista-prototipo";
import { EVENTO_LOJA, LOJA } from "../data/loja";
import { fecharPedido, totalSacola, useSacola } from "../utils/sacola";

/**
 * Pagamento da loja, no mesmo padrão do Checkout de Adicionais (SAD-10, SAD-13): "Finalizar pedido" com
 * tempo restante, métodos em lista e resumo com todos os itens e onde retirar. Simulado: escolher um
 * método fecha o pedido (a sacola esvazia) e leva à confirmação.
 */
export function LojaCheckout() {
    useForceLightTheme();
    const navigate = useNavigate();
    const linhas = useSacola();
    const evento = EVENTO_LOJA;
    // Pagar esvazia a sacola: sem esta marca, a página voltaria para a loja antes de abrir a confirmação
    const pago = useRef(false);

    if (!linhas.length && !pago.current) return <Navigate to={BASE_LOJA} replace />;

    const pagar = (forma: "pix" | "cartao") => {
        pago.current = true;
        fecharPedido(forma);
        navigate(`${BASE_LOJA}/confirmacao`);
    };

    return (
        <VistaPrototipo>
            <MolduraCheckout
                titulo="Finalizar pedido"
                onVoltar={() => navigate(`${BASE_LOJA}/sacola`)}
                rotuloVoltar={LOJA.checkout.voltar}
                resumo={{
                    nome: LOJA.marca,
                    marca: <MarcaLoja evento={evento} />,
                    itens: <ItensResumoLoja linhas={linhas} />,
                    total: totalSacola(linhas),
                    extra: <RetiradaResumo evento={evento} />,
                }}
            >
                <h2 className="text-md font-bold text-primary">Escolha como pagar</h2>
                <div className="mt-4 flex flex-col gap-3">
                    <MetodoPagamento icone={<IconePix />} rotulo="PIX" destaque onPress={() => pagar("pix")} />
                    <MetodoPagamento icone={<IconeCartao />} rotulo="Crédito" onPress={() => pagar("cartao")} />
                    <MetodoPagamento icone={<IconeGoogle />} rotulo="Google Pay" onPress={() => pagar("cartao")} />
                    <MetodoPagamento icone={<IconeClickToPay />} rotulo="Click to Pay" onPress={() => pagar("cartao")} />
                </div>
            </MolduraCheckout>
        </VistaPrototipo>
    );
}
