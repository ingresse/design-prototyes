import type { ReactNode } from "react";
import { Dialog, Modal, ModalOverlay } from "@/components/application/modals/modal";
import { Button } from "@/components/base/buttons/button";

/** Modal da equipe do comissário: convidar (com campos) ou recusar um pedido (sem campos, destrutivo). */
export function ModalDeDecisaoDeMembro({
    nome,
    titulo,
    acao,
    children,
    onFechar,
    onConfirmar,
}: {
    nome?: string;
    titulo?: string;
    acao?: string;
    children?: ReactNode;
    onFechar: () => void;
    onConfirmar: () => void;
}) {
    return (
        <ModalOverlay isOpen onOpenChange={(v) => !v && onFechar()} isDismissable={!children}>
            <Modal className="sm:max-w-[440px]">
                <Dialog aria-label={titulo ?? "Recusar pedido"}>
                    <form
                        noValidate
                        className="flex w-full flex-col gap-5 rounded-2xl bg-primary p-6 shadow-xl ring-1 ring-secondary"
                        onSubmit={(e) => {
                            e.preventDefault();
                            onConfirmar();
                        }}
                    >
                        <div className="flex flex-col gap-1">
                            <h2 className="text-lg font-semibold text-primary">{titulo ?? `Recusar ${nome}?`}</h2>
                            {!children && <p className="text-sm text-tertiary">A pessoa não entra na equipe. Ela pode pedir de novo depois.</p>}
                        </div>
                        {children}
                        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                            <Button size="md" color="secondary" onClick={onFechar}>
                                Cancelar
                            </Button>
                            <Button size="md" type="submit" color={children ? "primary" : "primary-destructive"}>
                                {acao ?? "Recusar"}
                            </Button>
                        </div>
                    </form>
                </Dialog>
            </Modal>
        </ModalOverlay>
    );
}
