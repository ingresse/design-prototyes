/**
 * Controle de entrada: desde 10/12/2026 a V2 é a única versão (a V1 foi descartada). O item "Entrada" fica
 * sempre no menu da organização e Operação › Controle de entrada do evento abre a V2 do evento. O
 * interruptor continua aqui só para não espalhar a mudança pelo layout.
 */
import { useSyncExternalStore } from "react";

export const ROTA_ENTRADA_V1 = "/backstage-old/controle-de-entrada";
export const ROTA_ENTRADA_V2 = "/backstage-old/controle-de-entrada/v2";
export const ROTA_ENTRADA_V2_EVENTO = "/backstage-old/controle-de-entrada/v2/evento";

const CHAVE = "backstage-old:entrada-v2";
const ouvintes = new Set<() => void>();

let ativo = true;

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
        () => true,
    );
}
