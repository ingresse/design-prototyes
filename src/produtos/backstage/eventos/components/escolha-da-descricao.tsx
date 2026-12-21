import type { ReactNode } from "react";
import { Edit05 } from "@untitledui/icons";
import { Button as AriaButton } from "react-aria-components";
import { cx } from "@/utils/cx";
import { SimboloIngresse } from "./botao-de-aprimorar";

/*
 * A descrição começa por uma escolha (21/12/2026, pedido do Victor: "melhorar a descrição para ter duas ações, uma onde
 * gera automaticamente com as melhores práticas para o evento ser recomendado por IAs e tirar dúvidas dos clientes e
 * outro para o proprio usuário escrever").
 *
 * As duas ações lado a lado, do mesmo tamanho: nenhuma é o caminho "certo", e quem já tem o texto pronto não precisa
 * passar pela IA. O gerar leva a marca da Ingresse no sólido da marca, como o botão de aprimorar, para dizer que ali é
 * IA; o escrever, o lápis. Escolhida uma, a caixa do editor entra no lugar (e o gerar continua no rodapé dela).
 */
export function EscolhaDaDescricao({
    onGerar,
    onEscrever,
    motivoSemGerar,
    erro,
}: {
    onGerar: () => void;
    onEscrever: () => void;
    /** Por que ainda não dá para gerar; com ele, o gerar fica desabilitado e a frase aparece embaixo. */
    motivoSemGerar?: string;
    erro?: string;
}) {
    return (
        <div className="flex flex-col gap-1.5">
            <div role="group" aria-label="Como fazer a descrição" className="grid gap-3 sm:grid-cols-2">
                <Opcao
                    onPress={onGerar}
                    isDisabled={!!motivoSemGerar}
                    erro={!!erro}
                    icone={
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-solid text-white">
                            <SimboloIngresse className="h-4 w-[22px]" />
                        </span>
                    }
                    titulo="Gerar com a IA"
                    texto="Com o que você preencheu, no formato que as IAs recomendam e com as dúvidas de quem compra respondidas."
                />
                <Opcao
                    onPress={onEscrever}
                    erro={!!erro}
                    icone={
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-fg-quaternary ring-1 ring-secondary ring-inset">
                            <Edit05 className="size-5" aria-hidden="true" />
                        </span>
                    }
                    titulo="Escrever eu mesmo"
                    texto="Do seu jeito, do zero. Depois, se quiser, a IA aprimora o seu texto."
                />
            </div>
            {erro ? <p className="text-sm text-error-primary">{erro}</p> : motivoSemGerar ? <p className="text-sm text-tertiary">{motivoSemGerar}</p> : null}
        </div>
    );
}

function Opcao({
    onPress,
    isDisabled,
    erro,
    icone,
    titulo,
    texto,
}: {
    onPress: () => void;
    isDisabled?: boolean;
    erro?: boolean;
    icone: ReactNode;
    titulo: string;
    texto: string;
}) {
    return (
        <AriaButton
            onPress={onPress}
            isDisabled={isDisabled}
            className={cx(
                "flex cursor-pointer items-start gap-3 rounded-xl bg-primary p-4 text-left ring-1 ring-inset transition duration-100 ease-linear",
                erro ? "ring-error" : "ring-secondary",
                "hover:bg-primary_hover outline-hidden focus-visible:ring-2 focus-visible:ring-focus-ring",
                "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-primary",
            )}
        >
            {icone}
            <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-md font-semibold text-primary">{titulo}</span>
                <span className="text-sm text-tertiary">{texto}</span>
            </span>
        </AriaButton>
    );
}
