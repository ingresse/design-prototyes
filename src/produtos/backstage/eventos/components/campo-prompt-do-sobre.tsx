/*
 * CAIXA DE PROMPT DO "SOBRE O EVENTO" (EVT-196), COMENTADA DESDE 17/12/2026.
 *
 * A reunião de 16/12 com a Viviane tirou a geração de descrição do nada e deixou só o aprimorar (EVT-204),
 * então nada mais monta esta caixa. Fica aqui comentada, e não apagada, porque o Victor não fechou a escolha
 * entre a direção dele de 14/12 e a reunião: enquanto isso, o código não é compilado nem importado, mas está
 * à mão. Ver "Em aberto" no rules.md da feature. Para voltar a usá-la, tire os `//` daqui para baixo.
 */

// import { useEffect, useRef, type ReactNode } from "react";
// import { TextArea as AriaTextArea, TextField as AriaTextField } from "react-aria-components";
// import { ArrowUp } from "@untitledui/icons";
// import { Button } from "@/components/base/buttons/button";
// import { Label } from "@/components/base/input/label";
// import { cx } from "@/utils/cx";
//
// /* ------------------------------------------------------------------ */
// /*  "Sobre o evento" começa como caixa de prompt (EVT-196)            */
// /*                                                                     */
// /*  A pessoa conta o evento do jeito dela e envia; a descrição é       */
// /*  escrita cruzando esse texto com o resto do formulário e só então  */
// /*  o campo vira o editor rico. Como as caixas de prompt de IA (Google */
// /*  AI Mode, os prompt inputs de chat): texto livre em cima e, no pé   */
// /*  da caixa, a ação secundária à esquerda e o enviar com seta à       */
// /*  direita. Enter envia; Shift+Enter quebra a linha.                  */
// /* ------------------------------------------------------------------ */
//
// interface CampoPromptDoSobreProps {
//     label: string;
//     valor: string;
//     onChange: (texto: string) => void;
//     onEnviar: () => void;
//     /** Sem nome do evento ainda não há o que gerar: o enviar fica desativado e a dica diz por quê. */
//     podeEnviar: boolean;
//     placeholder?: string;
//     /** No pé da caixa, à esquerda: "Usar meu texto" ou "Voltar ao texto". */
//     acaoSecundaria?: { rotulo: string; onClick: () => void; isDisabled?: boolean };
//     erro?: string;
//     hint?: string;
//     /** Enquanto a descrição é escrita: a caixa recua, apagada e fora de foco, e não recebe clique nem foco. */
//     ocupado?: boolean;
//     /** O que fica por cima da caixa, dentro dela: o aviso das etapas. */
//     sobreACaixa?: ReactNode;
//     /** Voltou do texto para pedir outro: o cursor já chega na caixa. */
//     focarAoMontar?: boolean;
// }
//
// export function CampoPromptDoSobre({ label, valor, onChange, onEnviar, podeEnviar, placeholder, acaoSecundaria, erro, hint, ocupado = false, sobreACaixa, focarAoMontar }: CampoPromptDoSobreProps) {
//     // React 18 não tem a prop `inert`: vai por atributo. Bloqueia clique, foco e leitor de tela de uma vez.
//     const caixaRef = useRef<HTMLDivElement>(null);
//     useEffect(() => {
//         caixaRef.current?.toggleAttribute("inert", ocupado);
//     }, [ocupado]);
//     const pronto = podeEnviar && !!valor.trim();
//     const enviar = () => {
//         if (pronto && !ocupado) onEnviar();
//     };
//     return (
//         <AriaTextField value={valor} onChange={onChange} isInvalid={!!erro} autoFocus={focarAoMontar} className="flex min-w-0 flex-1 flex-col gap-1.5">
//             <Label>{label}</Label>
//             <div className="relative isolate">
//                 <div ref={caixaRef} className={cx("transition-[opacity,filter] duration-500 ease-out", ocupado && "opacity-30 blur-[4px]")}>
//                     <div
//                         className={cx(
//                             "flex flex-col rounded-xl bg-primary shadow-xs ring-1 ring-primary transition duration-100 ease-linear ring-inset focus-within:ring-2 focus-within:ring-brand",
//                             erro && "ring-error_subtle focus-within:ring-error",
//                         )}
//                     >
//                         <AriaTextArea
//                             rows={3}
//                             placeholder={placeholder}
//                             onKeyDown={(e) => {
//                                 if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
//                                 e.preventDefault();
//                                 enviar();
//                             }}
//                             // Cresce com o texto (nativo, `field-sizing`) até 15 linhas; dali rola por dentro.
//                             className="block max-h-60 min-h-22 w-full resize-none bg-transparent px-3.5 pt-3 text-md text-primary outline-none [field-sizing:content] placeholder:text-placeholder"
//                         />
//                         <div className="flex items-center justify-between gap-3 pt-1 pr-2.5 pb-2.5 pl-3.5">
//                             {acaoSecundaria ? (
//                                 <Button size="sm" color="link-gray" onClick={acaoSecundaria.onClick} isDisabled={acaoSecundaria.isDisabled}>
//                                     {acaoSecundaria.rotulo}
//                                 </Button>
//                             ) : (
//                                 <span />
//                             )}
//                             <Button size="sm" color="primary" iconLeading={ArrowUp} aria-label="Gerar descrição" isDisabled={!pronto} onClick={enviar} />
//                         </div>
//                     </div>
//                 </div>
//                 {sobreACaixa}
//             </div>
//             {erro ? <p className="text-sm text-error-primary">{erro}</p> : hint ? <p className="text-sm text-tertiary">{hint}</p> : null}
//         </AriaTextField>
//     );
// }
