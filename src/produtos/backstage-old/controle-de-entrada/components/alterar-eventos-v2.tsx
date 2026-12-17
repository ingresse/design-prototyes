import { useEffect, useState } from "react";
import { XClose } from "@untitledui/icons";
import { Dialog as AriaDialog, Modal as AriaModal, ModalOverlay as AriaModalOverlay } from "react-aria-components";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { cx } from "@/utils/cx";
import { eventoNova, type PeriodoNova } from "../data/entrada-nova";
import type { EventoV2 } from "../data/entrada-v2";
import { SelecaoEventosV2, TXT_SELECAO_V2 } from "./selecao-eventos-v2";

/** Copy do agente de Writing (17/12/2026). */
export const TXT_ALTERAR = {
    titulo: "Alterar eventos",
    descricao: "A busca considera só os eventos e sessões que você escolher.",
    cancelar: "Cancelar",
    aplicar: "Aplicar alterações",
    avisoVazio: "Selecione pelo menos um evento para continuar.",
    toast: "Eventos atualizados",
};

interface Props {
    aberto: boolean;
    eventoIds: string[];
    sessoes: string[];
    onFechar: () => void;
    onAplicar: (eventoIds: string[], sessoes: string[]) => void;
}

/**
 * Meia tela à direita para mudar o que está em operação sem voltar à primeira etapa: a mesma lista da seleção,
 * com os eventos atuais marcados (adicionar, remover, trocar tudo) e, nos marcados com várias sessões, os horários.
 * Nada muda até "Aplicar alterações"; fechar ou cancelar descarta o rascunho.
 */
export function AlterarEventosV2({ aberto, eventoIds, sessoes, onFechar, onAplicar }: Props) {
    const [ids, setIds] = useState(eventoIds);
    const [ss, setSs] = useState(sessoes);
    const [periodo, setPeriodo] = useState<PeriodoNova>("hoje");
    const [busca, setBusca] = useState("");
    // Cada abertura começa do que está em operação.
    useEffect(() => {
        if (!aberto) return;
        setIds(eventoIds);
        setSs(sessoes);
        setBusca("");
        setPeriodo("hoje");
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [aberto]);

    const marcar = (id: string) => {
        setIds((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
        // Tirar um evento tira as sessões escolhidas dele.
        setSs((l) => l.filter((k) => !k.startsWith(`${id}:`)));
    };
    const mudou = ids.join(",") !== eventoIds.join(",") || [...ss].sort().join(",") !== [...sessoes].sort().join(",");
    const fixos = ids.map(eventoNova).filter((e): e is EventoV2 => Boolean(e));

    return (
        <AriaModalOverlay
            isOpen={aberto}
            onOpenChange={(v) => !v && onFechar()}
            isDismissable
            className={({ isEntering, isExiting }) =>
                cx(
                    "fixed inset-0 z-50 flex justify-end bg-black/40 outline-hidden backdrop-blur-[2px]",
                    isEntering && "duration-300 ease-out animate-in fade-in",
                    isExiting && "duration-200 ease-in animate-out fade-out",
                )
            }
        >
            <AriaModal
                className={({ isEntering, isExiting }) =>
                    cx(
                        "tema-entrada h-full w-full bg-primary shadow-xl outline-hidden ring-1 ring-border-secondary md:max-w-[640px]",
                        isEntering && "duration-300 ease-out animate-in slide-in-from-right motion-reduce:animate-none",
                        isExiting && "duration-200 ease-in animate-out slide-out-to-right motion-reduce:animate-none",
                    )
                }
            >
                <AriaDialog aria-label={TXT_ALTERAR.titulo} className="flex h-full flex-col outline-hidden">
                    <header className="flex items-start justify-between gap-4 border-b border-secondary px-4 py-5 md:px-6">
                        <div className="flex min-w-0 flex-col gap-1">
                            <h2 className="text-lg font-semibold text-primary">{TXT_ALTERAR.titulo}</h2>
                            <p className="text-sm text-tertiary">{TXT_ALTERAR.descricao}</p>
                        </div>
                        <ButtonUtility size="sm" color="tertiary" icon={XClose} tooltip="Fechar" aria-label="Fechar sem aplicar" onClick={onFechar} />
                    </header>
                    <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 md:px-6">
                        <SelecaoEventosV2
                            periodo={periodo}
                            onPeriodo={setPeriodo}
                            busca={busca}
                            onBusca={setBusca}
                            marcados={ids}
                            onMarcar={marcar}
                            sessoes={ss}
                            onSessoes={(eid, chaves) => setSs((l) => [...l.filter((k) => !k.startsWith(`${eid}:`)), ...chaves])}
                            fixos={fixos}
                        />
                    </div>
                    <footer className="flex flex-col gap-3 border-t border-secondary px-4 py-4 md:flex-row md:items-center md:justify-between md:px-6">
                        <div className="flex min-w-0 items-center gap-3 text-sm">
                            {ids.length === 0 ? (
                                <span className="text-tertiary" role="status">
                                    {TXT_ALTERAR.avisoVazio}
                                </span>
                            ) : (
                                <>
                                    <span className="font-medium text-secondary tabular-nums" role="status">
                                        {TXT_SELECAO_V2.contador(ids.length)}
                                    </span>
                                    <Button size="sm" color="link-gray" onClick={() => (setIds([]), setSs([]))}>
                                        {TXT_SELECAO_V2.limpar}
                                    </Button>
                                </>
                            )}
                        </div>
                        <div className="flex gap-3">
                            <Button size="md" color="secondary" className="flex-1 md:flex-none" onClick={onFechar}>
                                {TXT_ALTERAR.cancelar}
                            </Button>
                            <Button size="md" color="primary" className="flex-1 md:flex-none" isDisabled={ids.length === 0 || !mudou} onClick={() => onAplicar(ids, ss)}>
                                {TXT_ALTERAR.aplicar}
                            </Button>
                        </div>
                    </footer>
                </AriaDialog>
            </AriaModal>
        </AriaModalOverlay>
    );
}
