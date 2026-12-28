import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Dialog, Modal, ModalOverlay } from "@/components/application/modals/modal";
import { Button } from "@/components/base/buttons/button";
import { Select } from "@/components/base/select/select";
import { RadioButton, RadioGroup } from "@/components/base/radio-buttons/radio-buttons";
import { registrarRepasse } from "../data/comissarios";
import { moeda } from "./comuns";

/* ------------------------------------------------------------------ */
/*  Repasse da comissão (COM-40 a COM-45): o produtor aprova o         */
/*  pagamento pela plataforma ou só marca que já pagou por fora. O     */
/*  valor é o saldo inteiro do evento, sem dividir, sem data e sem     */
/*  anexo: a Ingresse não vira a ferramenta financeira do produtor.    */
/* ------------------------------------------------------------------ */

export interface SaldoPorEvento {
    eventoId: string;
    nome: string;
    aRepassar: number;
}

export function RegistrarRepasseModal({
    aberto,
    onFechar,
    comissarioId,
    comissarioNome,
    saldos,
    eventoInicial,
}: {
    aberto: boolean;
    onFechar: () => void;
    comissarioId: string;
    comissarioNome: string;
    saldos: SaldoPorEvento[];
    eventoInicial?: string;
}) {
    const comSaldo = useMemo(() => saldos.filter((s) => s.aRepassar > 0), [saldos]);
    const [eventoId, setEventoId] = useState<string | null>(null);
    const [via, setVia] = useState<"plataforma" | "fora">("plataforma");
    const [salvando, setSalvando] = useState(false);

    useEffect(() => {
        if (!aberto) return;
        const inicial = comSaldo.find((s) => s.eventoId === eventoInicial) ?? comSaldo[0];
        setEventoId(inicial?.eventoId ?? null);
        setVia("plataforma");
    }, [aberto]);

    const saldo = comSaldo.find((s) => s.eventoId === eventoId);
    const confirmar = () => {
        if (!saldo) return;
        setSalvando(true);
        window.setTimeout(() => {
            registrarRepasse({ comissarioId, eventoId: saldo.eventoId, valor: saldo.aRepassar, data: new Date().toISOString(), via });
            setSalvando(false);
            toast.success(via === "plataforma" ? `Pagamento de ${moeda(saldo.aRepassar)} aprovado. O valor fica reservado do seu saldo.` : `${moeda(saldo.aRepassar)} marcado como pago por fora a ${comissarioNome}.`);
            onFechar();
        }, 500);
    };

    return (
        <ModalOverlay isOpen={aberto} onOpenChange={(v) => !v && onFechar()} isDismissable>
            <Modal className="sm:max-w-[480px]">
                <Dialog>
                    <div className="flex w-full flex-col gap-5 rounded-2xl bg-primary p-6 shadow-xl ring-1 ring-border-secondary">
                        <div className="flex flex-col gap-1">
                            <h2 className="text-lg font-semibold text-primary">Pagar comissão</h2>
                            <p className="text-sm text-tertiary">Comissão de {comissarioNome}, pelo valor total do evento.</p>
                        </div>
                        {comSaldo.length === 0 ? (
                            <p className="text-sm text-tertiary">Não há comissão a pagar agora.</p>
                        ) : (
                            <div className="flex flex-col gap-4">
                                <Select
                                    label="Evento"
                                    selectedKey={eventoId}
                                    onSelectionChange={(k) => setEventoId(String(k))}
                                    items={comSaldo.map((s) => ({ id: s.eventoId, label: s.nome, supportingText: `${moeda(s.aRepassar)} a repassar` }))}
                                >
                                    {(item) => (
                                        <Select.Item id={item.id} supportingText={item.supportingText}>
                                            {item.label}
                                        </Select.Item>
                                    )}
                                </Select>
                                <div className="rounded-xl bg-secondary p-4">
                                    <p className="text-sm text-tertiary">Valor total</p>
                                    <p className="text-display-xs font-semibold text-primary tabular-nums">{moeda(saldo?.aRepassar ?? 0)}</p>
                                </div>
                                <RadioGroup aria-label="Como pagar" value={via} onChange={(v) => setVia(v as "plataforma" | "fora")} className="gap-3">
                                    <RadioButton value="plataforma" label="Pagar pela Ingresse" hint="Você aprova e o valor fica reservado do seu saldo." />
                                    <RadioButton value="fora" label="Já paguei por fora" hint="Só marca como pago, para o saldo bater." />
                                </RadioGroup>
                            </div>
                        )}
                        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                            <Button color="secondary" size="md" onClick={onFechar} isDisabled={salvando}>
                                Cancelar
                            </Button>
                            {comSaldo.length > 0 && (
                                <Button color="primary" size="md" onClick={confirmar} isLoading={salvando} showTextWhileLoading>
                                    {via === "plataforma" ? "Aprovar pagamento" : "Marcar como pago"}
                                </Button>
                            )}
                        </div>
                    </div>
                </Dialog>
            </Modal>
        </ModalOverlay>
    );
}
