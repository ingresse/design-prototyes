import { Navigate, useNavigate, useParams, useSearchParams } from "react-router";
import { useForceLightTheme } from "../../utils/use-force-light-theme";
import { IconeCartao, IconeClickToPay, IconeGoogle, IconePix, MetodoPagamento } from "../components/metodos-pagamento";
import { MolduraCheckout } from "../components/moldura-checkout";
import { lerPedido } from "../utils/pedido";

/**
 * Checkout do serviço no formato do checkout em produção: header, barra com voltar, nome do
 * produto e ações, "Finalizar pedido" com tempo restante, métodos de pagamento em lista
 * e resumo à direita. Não fica preso a um evento: no lugar da capa e do nome do evento entram
 * a logo e o nome do serviço. Sem a proteção de compra, que é do ingresso. Simulado: escolher um método
 * leva direto para a confirmação.
 */
export function CheckoutServico() {
    useForceLightTheme();
    const navigate = useNavigate();
    const { servico: id } = useParams();
    const [params] = useSearchParams();
    const pedido = lerPedido(id, params);

    // Pedido inválido (serviço, valor ou pacote) volta para a oferta, ou para a lista
    if (!pedido) return <Navigate to={id ? `/novos-negocios/servicos-adicionais/${id}` : "/novos-negocios/servicos-adicionais"} replace />;

    const { servico } = pedido;
    const deChecklist = params.get("de") === "checklist";
    // Bolso Protegido volta para o endereço (mesmo pedido); os outros, para a oferta, mantendo a marcação de quem veio do hub
    const voltar = () =>
        servico.pedeEndereco
            ? navigate(`/novos-negocios/servicos-adicionais/${servico.id}/endereco?${params.toString()}`)
            : navigate(`/novos-negocios/servicos-adicionais/${servico.id}${deChecklist ? "?de=checklist" : ""}`);
    const pagar = (forma: "pix" | "cartao") =>
        navigate(`/novos-negocios/servicos-adicionais/${servico.id}/confirmacao?valor=${pedido.valor}&forma=${forma}${params.get("ingressos") ? `&ingressos=${params.get("ingressos")}` : ""}${deChecklist ? "&de=checklist" : ""}`);

    return (
        <MolduraCheckout pedido={pedido} titulo="Finalizar pedido" onVoltar={voltar} rotuloVoltar={servico.pedeEndereco ? "Voltar para o endereço" : "Voltar para a oferta"}>
            <h2 className="text-md font-bold text-primary">Escolha como pagar</h2>
            <div className="mt-4 flex flex-col gap-3">
                <MetodoPagamento icone={<IconePix />} rotulo="PIX" destaque onPress={() => pagar("pix")} />
                <MetodoPagamento icone={<IconeCartao />} rotulo="Crédito" onPress={() => pagar("cartao")} />
                <MetodoPagamento icone={<IconeGoogle />} rotulo="Google Pay" onPress={() => pagar("cartao")} />
                <MetodoPagamento icone={<IconeClickToPay />} rotulo="Click to Pay" onPress={() => pagar("cartao")} />
            </div>
        </MolduraCheckout>
    );
}
