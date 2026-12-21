import type { ReactNode } from "react";
import { Button as AriaButton } from "react-aria-components";
import { MagicWand02 } from "@untitledui/icons";
import { cx } from "@/utils/cx";
import { BORDA_METALICA } from "../../components/remix/RemixShell";

/**
 * O botão de IA da descrição: uma pílula com a borda acesa, no canto de baixo da caixa de texto (20/12/2026, pedido
 * do Victor: "coloque o botão de aprimorar descrição dentro do campo de descrição no canto inferior direito", com
 * duas referências de botão de IA de borda iluminada).
 *
 * A borda é a do Remix, o assistente do Backstage (`BORDA_METALICA`): o mesmo anel de metal diz que ali também é a
 * IA. Gira o tempo todo, no compasso do Remix, 4 s por volta (20/12/2026, pedido do Victor: "a borda do botão para
 * aprimorar pode ficar animada mesmo sem hover"). Por algumas horas girou só com o mouse ou o foco em cima, em 3 s.
 * Desabilitado (sem texto para aprimorar) continua girando, só esmaecido como o botão (20/12/2026, pedido do Victor:
 * "a animação do botão pode continuar no estado bloqueado"). Antes parava, porque o anel girando parecia dizer que
 * dava para clicar; o esmaecido e o cursor proibido já dizem que não. Com movimento reduzido, parada.
 */
export function BotaoDeAprimorar({ onPress, isDisabled, children }: { onPress: () => void; isDisabled?: boolean; children: ReactNode }) {
    // Era `({ isHovered, isFocusVisible, isDisabled: desabilitado })`, com o giro só em `(isHovered || isFocusVisible)`,
    // e depois `({ isDisabled: desabilitado })`, com o giro parado quando bloqueado.
    return (
        <AriaButton
            onPress={onPress}
            isDisabled={isDisabled}
            className={cx(
                // A borda de 1 px é o próprio padding: o gradiente fica por baixo do miolo, como no Remix.
                "group relative isolate inline-flex shrink-0 cursor-pointer overflow-hidden rounded-full p-px shadow-xs",
                "outline-hidden focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary",
                "disabled:cursor-not-allowed disabled:opacity-50",
            )}
        >
            {() => (
                <>
                    <span
                        aria-hidden="true"
                        className={cx(
                            "absolute top-1/2 left-1/2 -z-10 aspect-square w-[220%] -translate-x-1/2 -translate-y-1/2",
                            "[animation-duration:4s] motion-reduce:animate-none",
                            // Era `!desabilitado && "animate-spin"`: parava com o botão bloqueado.
                            "animate-spin",
                            BORDA_METALICA,
                        )}
                    />
                    <span className="flex items-center gap-1.5 rounded-full bg-primary py-1.5 pr-3 pl-2.5 text-sm font-semibold text-secondary transition duration-100 ease-linear group-hover:bg-primary_hover group-hover:text-secondary_hover group-disabled:bg-primary group-disabled:text-secondary">
                        <MagicWand02 aria-hidden="true" className="size-4 text-fg-quaternary transition duration-100 ease-linear group-hover:text-fg-quaternary_hover" />
                        {children}
                    </span>
                </>
            )}
        </AriaButton>
    );
}
