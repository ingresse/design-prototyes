import { useEffect, useState } from "react";
import { Monitor01, Phone01, XClose } from "@untitledui/icons";
import { LoadingIndicator } from "@/components/application/loading-indicator/loading-indicator";
import { Dialog, Modal, ModalOverlay } from "@/components/application/modals/modal";
import { ButtonGroup, ButtonGroupItem } from "@/components/base/button-group/button-group";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { cx } from "@/utils/cx";
import { ID_DA_PREVIA } from "../data/eventos";

/*
 * Prévia da página do evento (21/12/2026, pedido do Victor: "o cadastro tem que ter um botão de preview, um olho ao
 * lado do link, para o usuário ver como fica a página do evento dele no site").
 *
 * É a página de verdade do novo site (public/novo-site/Evento.dc.html), num quadro, e não um desenho dela aqui: o que
 * a pessoa vê é o que o comprador vai ver, e a prévia não envelhece quando o site muda. O formulário vai para o
 * navegador como um evento em rascunho (`gravarPreviaDoEvento`), e a ponte do site o lê como lê os eventos criados.
 *
 * Computador ou celular: quase todo comprador chega pelo celular, então dá para ver as duas larguras sem sair daqui.
 * No celular do produtor o quadro já tem a largura do celular, e a troca não aparece.
 */

type Tela = "computador" | "celular";

export function PreviaDaPagina({ aberta, versao, onFechar }: { aberta: boolean; versao: number; onFechar: () => void }) {
    const [tela, setTela] = useState<Tela>("computador");
    const [carregou, setCarregou] = useState(false);
    // Cada prévia aberta é um retrato novo do formulário: o quadro recarrega.
    useEffect(() => setCarregou(false), [versao]);

    return (
        <ModalOverlay isOpen={aberta} onOpenChange={(v) => !v && onFechar()} isDismissable>
            <Modal className="h-full sm:max-w-7xl">
                <Dialog aria-labelledby="titulo-da-previa" className="h-full flex-col items-stretch justify-start overflow-hidden rounded-2xl bg-primary shadow-xl ring-1 ring-secondary_alt">
                    <div className="flex items-start gap-3 px-4 pt-4 pb-3 sm:items-center sm:px-5">
                        <div className="min-w-0 flex-1">
                            <h2 id="titulo-da-previa" className="text-md font-semibold text-primary">
                                Prévia da página
                            </h2>
                            <p className="text-sm text-tertiary">Assim o evento aparece no site, com o que você preencheu até agora.</p>
                        </div>
                        <ButtonGroup
                            size="sm"
                            aria-label="Ver a página no"
                            className="max-sm:hidden"
                            selectedKeys={new Set([tela])}
                            onSelectionChange={(k) => k.size && setTela([...k][0] as Tela)}
                        >
                            <ButtonGroupItem id="computador" iconLeading={Monitor01}>
                                Computador
                            </ButtonGroupItem>
                            <ButtonGroupItem id="celular" iconLeading={Phone01}>
                                Celular
                            </ButtonGroupItem>
                        </ButtonGroup>
                        <ButtonUtility icon={XClose} color="tertiary" size="sm" tooltip="Fechar" onClick={onFechar} />
                    </div>
                    <div className="relative flex min-h-0 flex-1 justify-center bg-secondary sm:p-4">
                        {!carregou && (
                            <div className="absolute inset-0 flex items-center justify-center">
                                <LoadingIndicator type="line-simple" size="md" label="Montando a página…" />
                            </div>
                        )}
                        <iframe
                            key={versao}
                            title="Página do evento no site"
                            src={`/novo-site/Evento.dc.html?ev=${ID_DA_PREVIA}&v=${versao}`}
                            onLoad={() => setCarregou(true)}
                            className={cx(
                                "h-full max-w-full bg-primary transition-[width,opacity] duration-300 ease-out motion-reduce:transition-none sm:rounded-xl sm:ring-1 sm:ring-secondary",
                                tela === "celular" ? "w-full sm:w-97.5" : "w-full",
                                carregou ? "opacity-100" : "opacity-0",
                            )}
                        />
                    </div>
                </Dialog>
            </Modal>
        </ModalOverlay>
    );
}
