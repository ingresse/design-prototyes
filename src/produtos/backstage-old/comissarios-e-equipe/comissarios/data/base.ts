import { useMemo } from "react";
import { grupoDoComissario, useBaseDeComissarios, type ComissarioDaBase } from "@/plataforma/base-de-comissarios";
import type { GrupoEquipe } from "@/plataforma/equipe";
import { totaisDosPedidos, useComissariosDaOrganizacao, type Estado, type Totais } from "./comissarios";

export * from "@/plataforma/base-de-comissarios";

export interface EventoNoHistorico {
    grupo: GrupoEquipe;
    eventoId: string;
    evento: string;
    t: Totais;
}

export interface ComissarioComHistorico extends ComissarioDaBase {
    historico: EventoNoHistorico[];
    vendidos: number;
    receita: number;
    cancelados: number;
}

export function historicoDo(c: ComissarioDaBase, estado: Estado, nomeDoEvento: (id: string) => string): ComissarioComHistorico {
    const historico = estado.grupos
        .filter((g) => grupoDoComissario(g, c))
        .map((grupo) => ({
            grupo,
            eventoId: grupo.eventoId,
            evento: nomeDoEvento(grupo.eventoId),
            t: totaisDosPedidos(
                estado.pedidos.filter((p) => p.grupoId === grupo.id),
                estado.repasses.filter((r) => r.comissarioId === grupo.id),
            ),
        }));
    const soma = (f: (t: Totais) => number) => historico.reduce((s, h) => s + f(h.t), 0);
    return { ...c, historico, vendidos: soma((t) => t.vendidos), receita: soma((t) => t.receita), cancelados: soma((t) => t.cancelados) };
}

/** A base da organização em contexto, cada comissário com o histórico de eventos e vendas. */
export function useBaseComHistorico() {
    const { carregando, organizacao, estado } = useComissariosDaOrganizacao();
    const orgId = organizacao?.id ?? "";
    const base = useBaseDeComissarios(orgId);
    const lista = useMemo(() => {
        const nome = (id: string) => organizacao?.eventos?.find((e) => e.id === id)?.nome ?? "Evento";
        return base.map((c) => historicoDo(c, estado, nome));
    }, [base, estado, organizacao]);
    return { carregando, organizacao, orgId, base, lista, estado };
}

export const linkDeInscricao = (orgId: string, eventoId?: string) => `${window.location.origin}/backstage-old/comissarios/inscricao/${orgId}${eventoId ? `?evento=${eventoId}` : ""}`;
export const linkDoConvite = (grupoId: string) => `${window.location.origin}/backstage-old/comissarios/convite/${grupoId}`;

export const BASE_DE_COMISSARIOS = "/backstage-old/comissarios";
