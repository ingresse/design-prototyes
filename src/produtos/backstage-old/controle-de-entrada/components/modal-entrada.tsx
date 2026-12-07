import { XClose } from "@untitledui/icons";
import { Dialog, Modal, ModalOverlay } from "@/components/application/modals/modal";
import { Button } from "@/components/base/buttons/button";
import { quemValidou, rotuloValidacao, type IngressoEntrada } from "../data/ingressos-entrada";

export type AcaoEntrada = "validar" | "desfazer";

interface Props {
    /** Ingresso e ação em confirmação; null fecha o modal. */
    pedido: { ingresso: IngressoEntrada; acao: AcaoEntrada } | null;
    onCancelar: () => void;
    onConfirmar: () => void;
}

/**
 * Confirmação de validar ou desfazer a entrada, no mesmo desenho da confirmação de desativar grupo
 * do Gerenciamento de cotas (tema escuro sobre o fundo desfocado). Copy do agente de Writing (ux-copy).
 * Validar mostra o resumo do ingresso para a portaria conferir com a pessoa; o foco vai para a ação (Enter confirma, Esc cancela).
 */
export function ModalEntrada({ pedido, onCancelar, onConfirmar }: Props) {
    const ingresso = pedido?.ingresso;
    const validar = pedido?.acao === "validar";
    const titulo = validar ? "Validar entrada?" : "Desfazer validação?";

    return (
        <ModalOverlay isOpen={!!pedido} onOpenChange={(abrir) => !abrir && onCancelar()} isDismissable className="bg-black/40 backdrop-blur-[16px]">
            <Modal className="max-w-[480px]">
                <Dialog aria-label={titulo}>
                    {ingresso && (
                        <div className="tema-entrada relative w-full overflow-hidden rounded-2xl bg-primary shadow-xl ring-1 ring-border-secondary ring-inset">
                            <button
                                type="button"
                                onClick={onCancelar}
                                aria-label="Fechar"
                                className="absolute top-4 right-4 flex size-9 items-center justify-center rounded-lg text-fg-quaternary transition duration-100 ease-linear hover:bg-primary_hover hover:text-fg-quaternary_hover"
                            >
                                <XClose className="size-5" aria-hidden="true" />
                            </button>
                            <div className="flex flex-col gap-0.5 px-6 pt-6 pr-14">
                                <h2 className="text-md font-semibold text-primary">{titulo}</h2>
                                {/* Validar: sem legenda, o resumo basta (dá para desfazer e validar de novo). */}
                                {!validar && (
                                    <p className="text-sm text-tertiary">
                                        O ingresso de {ingresso.nome} volta a valer para a entrada. Faça isso só se a validação foi um engano.
                                    </p>
                                )}
                            </div>
                            <dl className="mx-6 mt-5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 rounded-xl bg-secondary px-4 py-3 text-sm">
                                <dt className="text-tertiary">Nome</dt>
                                <dd className="truncate font-medium text-primary">{ingresso.nome}</dd>
                                <dt className="text-tertiary">CPF</dt>
                                <dd className="text-primary tabular-nums">{ingresso.documento}</dd>
                                <dt className="text-tertiary">Ingresso</dt>
                                <dd className="truncate text-primary">
                                    {ingresso.grupo} · {ingresso.tipo}
                                </dd>
                                <dt className="text-tertiary">Código</dt>
                                <dd className="font-mono text-primary tabular-nums">{ingresso.codigo}</dd>
                                {!validar && ingresso.validacao && (
                                    <>
                                        <dt className="text-tertiary">Validado</dt>
                                        <dd className="text-primary tabular-nums">
                                            {rotuloValidacao(ingresso.validacao.em)}, {ingresso.validacao.canal === "app" ? "no app" : "no Backstage"} ({quemValidou(ingresso.validacao.por)})
                                        </dd>
                                    </>
                                )}
                            </dl>
                            <div className="flex gap-3 px-6 pt-6 pb-6">
                                <Button size="md" color="secondary" className="flex-1" onClick={onCancelar}>
                                    Cancelar
                                </Button>
                                <Button size="md" color="primary" className="flex-1" onClick={onConfirmar} autoFocus>
                                    {validar ? "Validar entrada" : "Desfazer validação"}
                                </Button>
                            </div>
                        </div>
                    )}
                </Dialog>
            </Modal>
        </ModalOverlay>
    );
}
