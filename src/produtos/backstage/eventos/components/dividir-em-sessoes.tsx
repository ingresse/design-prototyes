import { type ReactNode, useEffect, useRef } from "react";
import { Plus, XClose } from "@untitledui/icons";
import { Checkbox as AriaCheckbox } from "react-aria-components";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { CheckboxBase } from "@/components/base/checkbox/checkbox";
import { Surgir } from "./movimento";

interface DividirEmSessoesProps {
    ligado: boolean;
    /** No esportivo as sessões são largadas. */
    esportivo?: boolean;
    onMudar: (ligado: boolean) => void;
    /** O cronograma das sessões, que aparece no lugar do botão. */
    children: ReactNode;
    /** Uma opção logo abaixo da caixa, sem recuo (o compartilhar reservas, 21/12/2026). */
    opcao?: ReactNode;
}

/**
 * O "Dividir em sessões" como checkbox (20/12/2026, EVT-219, pedido do Victor: "use um checkbox onde a caixa fica
 * alinhada com as bolinhas de início e fim"). É uma escolha que só vale no Continuar, e para isso o NN/g indica
 * checkbox, não interruptor. A linha usa a mesma grade do Início e do Fim: a caixa no eixo dos pontos, o texto na
 * coluna dos rótulos. Marcado, o cronograma desliza para baixo dela; desmarcado, fecha, e as sessões ficam
 * guardadas. O foco fica na caixa, que não sai do lugar. Composto do DS: o `CheckboxBase` dentro do Checkbox do
 * React Aria, porque o `Checkbox` pronto põe a caixa e o texto lado a lado, com o espaço dele.
 */
export function DividirEmSessoes({ ligado, esportivo = false, onMudar, children, opcao }: DividirEmSessoesProps) {
    return (
        <div className="flex flex-col">
            <AriaCheckbox
                isSelected={ligado}
                onChange={onMudar}
                className="grid w-max max-w-full cursor-pointer grid-cols-[0.625rem_minmax(0,1fr)] items-center gap-x-3 py-1 outline-hidden"
            >
                {({ isSelected, isFocusVisible, isDisabled }) => (
                    <>
                        {/* A caixa (16 px) centrada na coluna dos pontos (10 px), passando um pouco para os dois lados. */}
                        <span className="flex justify-center">
                            <CheckboxBase size="sm" isSelected={isSelected} isFocusVisible={isFocusVisible} isDisabled={isDisabled} />
                        </span>
                        <span className="text-sm font-medium text-secondary select-none">{esportivo ? "Dividir em largadas" : "Dividir em sessões"}</span>
                    </>
                )}
            </AriaCheckbox>
            {/* Com a opção sem recuo antes do cronograma desde 21/12/2026. Era só `<div className="pt-1 pl-5.5">{children}</div>`.
                A caixa da opção passa 3 px do eixo dos pontos para a esquerda, e o anel de foco mais 4: o `-ml-2 pl-2` dá essa
                folga ao `overflow-hidden` do Surgir sem mover o conteúdo (pedido do Victor no mesmo dia: "tá cortando"). */}
            <Surgir visivel={ligado} className="-ml-2 pl-2">
                {opcao && <div className="pt-1 pb-3">{opcao}</div>}
                <div className="pt-1 pl-5.5">{children}</div>
            </Surgir>
        </div>
    );
}

/**
 * Uma opção das sessões na mesma grade do "Dividir em sessões": a caixa no eixo dos pontos e o texto na coluna dos
 * rótulos, sem recuo (21/12/2026, pedido do Victor: "não precisa de indentação, pode ficar alinhado com o de cima"). O
 * `Checkbox` pronto do DS põe a caixa na borda e o texto mais perto, e não alinharia. Composto do DS como o de cima.
 */
export function OpcaoDasSessoes({ rotulo, apoio, marcada, onMudar }: { rotulo: string; apoio?: string; marcada: boolean; onMudar: (v: boolean) => void }) {
    return (
        <AriaCheckbox
            isSelected={marcada}
            onChange={onMudar}
            className="grid w-max max-w-full cursor-pointer grid-cols-[0.625rem_minmax(0,1fr)] items-center gap-x-3 py-1 outline-hidden"
        >
            {({ isSelected, isFocusVisible, isDisabled }) => (
                <>
                    <span className="flex justify-center">
                        <CheckboxBase size="sm" isSelected={isSelected} isFocusVisible={isFocusVisible} isDisabled={isDisabled} />
                    </span>
                    <span className="text-sm font-medium text-secondary select-none">{rotulo}</span>
                    {apoio && <span className="col-start-2 text-sm text-tertiary select-none">{apoio}</span>}
                </>
            )}
        </AriaCheckbox>
    );
}

/**
 * O "Dividir em sessões" (EVT-217, desde 20/12/2026 sem o interruptor): um botão discreto com o +, como o
 * "Adicionar horário" das agendas, porque é uma ação e não um ajuste. Clicado, o próprio cronograma das sessões
 * abre no lugar dele, embaixo do Início e do Fim (pedido do Victor: "o botão dividir em sessões pode ser o que já
 * mostra as configurações na tela"), em vez de ficar para a segunda parte. O X do título volta para um horário
 * só, sem apagar as sessões. O foco acompanha a peça que aparece: o "+" do primeiro dia, ou o botão de volta.
 */
// Trocado pelo checkbox de cima no mesmo dia (EVT-219).
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function DividirEmSessoesComBotao({ ligado, esportivo = false, onMudar, children }: DividirEmSessoesProps) {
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
