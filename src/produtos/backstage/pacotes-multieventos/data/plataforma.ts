import { useParams } from "react-router";
import { usePacotesMultieventos, type EstadoDosPacotes, type PacoteMultieventos } from "@/plataforma";

/*
 * Adaptador da feature: lê o pacote multieventos da rota (`/backstage/pacotes/:multieventosId/...`)
 * no estado compartilhado da plataforma (`@/plataforma`, pacotes-multieventos.ts).
 */

export const rotaDoMultieventos = (id: string, secao: "informacoes" | "pacotes" | "aberturas" | "relatorios" | "marketing" = "informacoes") => `/backstage/pacotes/${id}/${secao}`;
export const rotaDoPacote = (multieventosId: string, pacoteId: string) => `/backstage/pacotes/${multieventosId}/pacotes/${pacoteId}`;
export const rotaDaCompra = (multieventosId: string) => `/futebol/pacotes/${multieventosId}`;

export function useMultieventosDaRota(): { E: EstadoDosPacotes; multieventos?: PacoteMultieventos } {
    const { multieventosId } = useParams();
    const E = usePacotesMultieventos();
    return { E, multieventos: E.multieventos.find((m) => m.id === multieventosId) };
}
