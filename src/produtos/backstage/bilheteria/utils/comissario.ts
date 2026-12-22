import { useEstadoComissarios } from "@/plataforma/comissarios";
import { pessoasDoGrupo } from "@/plataforma/equipe";

/**
 * Quem opera a venda é comissário? Sem e-mail (painel do Freepass) vale a pessoa logada lá;
 * com e-mail (Backstage), vale estar em um grupo de comissários do evento (BIL-34).
 */
export function useEhComissario(email?: string): boolean {
    const { grupos, comissarios } = useEstadoComissarios();
    const alvo = email?.trim().toLowerCase();
    if (!alvo) return true;
    const emGrupo = grupos.some((g) => g.comissarioId && pessoasDoGrupo(g).some((p) => p.email?.toLowerCase() === alvo));
    return emGrupo || comissarios.some((c) => c.email?.toLowerCase() === alvo);
}
