import { useRef, useState } from "react";
import { Navigate, useNavigate, useParams, useSearchParams } from "react-router";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { useForceLightTheme } from "../../utils/use-force-light-theme";
import { MolduraCheckout } from "../components/moldura-checkout";
import { enderecoCompleto, lerEndereco, salvarEndereco } from "../utils/endereco";
import { lerPedido } from "../utils/pedido";

/** Copy do agente de Writing (ux-copy), 17/12/2026. */
const TXT = {
    titulo: "Dados para o Bolso Protegido",
    secao: "Onde você mora?",
    apoio: "Usamos para emitir o seguro no seu nome. Vale para todos os celulares.",
    rotulo: "Endereço completo",
    placeholder: "Ex.: Rua Aurora, 120, ap 31, Centro, São Paulo - SP, 01000-000",
    cta: "Ir para o pagamento",
    voltar: "Voltar para escolher os celulares",
    erroVazio: "Digite seu endereço completo.",
    erroIncompleto: "Faltou alguma parte. Inclua número, cidade e CEP.",
};

/**
 * Etapa do endereço do Bolso Protegido (exigência do seguro), entre a oferta e o pagamento, no
 * molde do formulário de inscrição: uma pergunta com resposta de texto curto. Um endereço por
 * pedido, de quem compra (no fluxo de adicionais não há atribuição de ingresso). Mesma moldura do
 * checkout; o "Ir para o pagamento" fica no fim do resumo.
 */
export function EnderecoServico() {
    useForceLightTheme();
    const navigate = useNavigate();
    const { servico: id } = useParams();
    const [params] = useSearchParams();
    const pedido = lerPedido(id, params);

    const [endereco, setEndereco] = useState(lerEndereco);
    const [erro, setErro] = useState<string>();
    const campo = useRef<HTMLInputElement>(null);

    if (!pedido || !pedido.servico.pedeEndereco) return <Navigate to={id ? `/novos-negocios/servicos-adicionais/${id}` : "/novos-negocios/servicos-adicionais"} replace />;
    const { servico } = pedido;

    const continuar = () => {
        const valor = endereco.trim();
        const problema = !valor ? TXT.erroVazio : !enderecoCompleto(valor) ? TXT.erroIncompleto : undefined;
        setErro(problema);
        if (problema) {
            campo.current?.focus();
            return;
        }
        salvarEndereco(valor);
        navigate(`/novos-negocios/servicos-adicionais/${servico.id}/checkout?${params.toString()}`);
    };

    const voltar = () => navigate(`/novos-negocios/servicos-adicionais/${servico.id}${params.get("de") === "checklist" ? "?de=checklist" : ""}`);

    return (
        <MolduraCheckout
            pedido={pedido}
            titulo={TXT.titulo}
            onVoltar={voltar}
            rotuloVoltar={TXT.voltar}
            rodapeResumo={
                <Button size="lg" className="w-full" onClick={continuar}>
                    {TXT.cta}
                </Button>
            }
        >
            <form
                noValidate
                onSubmit={(ev) => {
                    ev.preventDefault();
                    continuar();
                }}
                className="flex flex-col gap-5 rounded-2xl bg-primary p-5 shadow-xs ring-1 ring-secondary md:p-6"
            >
                <div className="flex flex-col gap-0.5">
                    <h2 className="text-lg font-semibold text-primary">{TXT.secao}</h2>
                    {TXT.apoio && <p className="text-sm text-tertiary">{TXT.apoio}</p>}
                </div>

                <Input
                    ref={campo}
                    label={TXT.rotulo}
                    placeholder={TXT.placeholder}
                    autoComplete="street-address"
                    isRequired
                    hideRequiredIndicator
                    value={endereco}
                    onChange={(v) => {
                        setEndereco(v);
                        if (erro) setErro(undefined);
                    }}
                    isInvalid={!!erro}
                    hint={erro}
                />
            </form>
        </MolduraCheckout>
    );
}
