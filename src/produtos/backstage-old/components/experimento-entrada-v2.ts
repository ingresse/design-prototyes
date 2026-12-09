/**
 * Experimento Controle de entrada V2: liga o item "Entrada" no menu da organização e faz o
 * Operação › Controle de entrada do evento abrir a V2. Fica ligado na aba (sessionStorage) a partir
 * do link da V2 e desliga ao abrir a V1, para a V1 continuar exatamente como era.
 */
import { useSyncExternalStore } from "react";

export const ROTA_ENTRADA_V1 = "/backstage-old/controle-de-entrada";
export const ROTA_ENTRADA_V2 = "/backstage-old/controle-de-entrada/v2";
export const ROTA_ENTRADA_V2_EVENTO = "/backstage-old/controle-de-entrada/v2/evento";

const CHAVE = "backstage-old:entrada-v2";
const ouvintes = new Set<() => void>();

let ativo = (() => {
    try {
        return window.sessionStorage.getItem(CHAVE) === "1";
    } catch {
        return false;
    }
})();

export function ativarEntradaV2(ligar: boolean) {
    if (ativo === ligar) return;
    ativo = ligar;
    try {
        if (ligar) window.sessionStorage.setItem(CHAVE, "1");
        else window.sessionStorage.removeItem(CHAVE);
    } catch {
        /* sem storage: fica só em memória */
    }
    ouvintes.forEach((o) => o());
}

export function useEntradaV2(): boolean {
    return useSyncExternalStore(
        (fn) => {
            ouvintes.add(fn);
            return () => ouvintes.delete(fn);
        },
        () => ativo,
        () => false,
    );
}
