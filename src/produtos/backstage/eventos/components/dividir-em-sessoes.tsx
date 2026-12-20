import { type ReactNode, useEffect, useRef } from "react";
import { Plus, XClose } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Surgir } from "./movimento";

interface DividirEmSessoesProps {
    ligado: boolean;
    /** No esportivo as sessões são largadas. */
    esportivo?: boolean;
    onMudar: (ligado: boolean) => void;
    /** O cronograma das sessões, que aparece no lugar do botão. */
    children: ReactNode;
}

/**
 * O "Dividir em sessões" (EVT-217, desde 20/12/2026 sem o interruptor): um botão discreto com o +, como o
 * "Adicionar horário" das agendas, porque é uma ação e não um ajuste. Clicado, o próprio cronograma das sessões
 * abre no lugar dele, embaixo do Início e do Fim (pedido do Victor: "o botão dividir em sessões pode ser o que já
 * mostra as configurações na tela"), em vez de ficar para a segunda parte. O X do título volta para um horário
 * só, sem apagar as sessões. O foco acompanha a peça que aparece: o "+" do primeiro dia, ou o botão de volta.
 */
export function DividirEmSessoes({ ligado, esportivo = false, onMudar, children }: DividirEmSessoesProps) {
    const caixa = useRef<HTMLDivElement>(null);
    // Só a troca feita aqui move o foco, não o formulário que carrega já dividido.
    const focarDepois = useRef(false);
    useEffect(() => {
        if (!focarDepois.current) return;
        focarDepois.current = false;
        let tentativas = 0;
        let pedido = 0;
        const focar = () => {
            const raiz = caixa.current;
            let alvo: HTMLElement | null | undefined;
            if (!ligado) alvo = raiz?.querySelector<HTMLElement>("[data-dividir] button");
            else {
                const botoesDoDia = raiz?.querySelector("[data-cronograma] li")?.querySelectorAll<HTMLElement>("button");
                alvo = botoesDoDia?.length ? botoesDoDia[botoesDoDia.length - 1] : raiz?.querySelector<HTMLElement>("[data-voltar] button");
            }
            // Sem rolar: a peça ainda está abrindo, e o foco rolaria a caixa que recorta a altura.
            if (alvo) alvo.focus({ preventScroll: true });
            else if (tentativas++ < 20) pedido = requestAnimationFrame(focar);
        };
        pedido = requestAnimationFrame(focar);
        return () => cancelAnimationFrame(pedido);
    }, [ligado]);

    const mudar = (v: boolean) => {
        focarDepois.current = true;
        onMudar(v);
    };

    return (
        <div ref={caixa} className="flex flex-col pl-5.5">
            <Surgir visivel={!ligado}>
                <div data-dividir className="flex min-h-8 items-center">
                    <Button size="sm" color="link-gray" iconLeading={Plus} onClick={() => mudar(true)}>
                        {esportivo ? "Dividir em largadas" : "Dividir em sessões"}
                    </Button>
                </div>
            </Surgir>
            <Surgir visivel={ligado}>
                <div data-cronograma className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-secondary">{esportivo ? "Largadas" : "Sessões"}</span>
                        <span data-voltar>
                            <ButtonUtility icon={XClose} size="xs" color="tertiary" tooltip="Voltar para um horário só" onClick={() => mudar(false)} />
                        </span>
                    </div>
                    {children}
                </div>
            </Surgir>
        </div>
    );
}

/*
 * A versão de antes, no mesmo dia: o botão virava a etiqueta "Em sessões" (a Tag do DS) com o X, e o cronograma
 * ficava para a segunda parte. Saiu porque o cronograma passou a abrir aqui. Era, com AnimatePresence em sequência
 * de 150 ms:
 *
 * {ligado ? (
 *     <TagGroup label={`Evento em ${nome}`} size="md" onRemove={() => mudar(false)}>
 *         <TagList>
 *             <Tag id="em-sessoes" textValue={`Em ${nome}`}>{`Em ${nome}`}</Tag>
 *         </TagList>
 *     </TagGroup>
 * ) : (
 *     <Button size="sm" color="link-gray" iconLeading={Plus} onClick={() => mudar(true)}>
 *         {esportivo ? "Dividir em largadas" : "Dividir em sessões"}
 *     </Button>
 * )}
 */
