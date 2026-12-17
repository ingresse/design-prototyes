import { useEffect, useMemo, useState } from "react";
import { atualizarEvento, lerDoc, useBanco, useDoc, type Evento, type Recorrencia, type TarefaDaRecorrencia } from "@/plataforma";
import { useEventoAtual } from "../../eventos/data/eventos";
import { agoraLocal, chaveDaRegra, tarefasEmAndamento, todasAsSessoes } from "./recorrencia";

/** Tarefas guardadas por evento: as últimas bastam para o histórico e para o aviso de conclusão. */
const TAREFAS_GUARDADAS = 12;

/**
 * Grava a recorrência (sempre lendo a versão mais nova do banco, para não apagar uma tarefa que outra
 * tela acabou de gravar) e, se houver, a tarefa em background que a mudança dispara (REC-40).
 */
export async function gravarRecorrencia(eventoId: string, mudar: (r: Recorrencia) => Recorrencia, tarefa?: TarefaDaRecorrencia) {
    const atual = lerDoc("eventos", eventoId)?.recorrencia;
    if (!atual) return;
    const prox = mudar(atual);
    const tarefas = tarefa ? [...prox.tarefas, tarefa].slice(-TAREFAS_GUARDADAS) : prox.tarefas;
    await atualizarEvento(eventoId, { recorrencia: { ...prox, tarefas } });
}

/** O aviso de conclusão já saiu: não repete em outra tela nem em outra aba (REC-41). */
export async function marcarTarefaAvisada(eventoId: string, tarefaId: string) {
    await gravarRecorrencia(eventoId, (r) => ({ ...r, tarefas: r.tarefas.map((t) => (t.id === tarefaId ? { ...t, avisada: true } : t)) }));
}

/** Relógio da tela: anda de `passo` em `passo` ms só enquanto `ativo` (uma tarefa rodando, por exemplo). */
export function useRelogio(ativo: boolean, passo = 400) {
    const [agora, setAgora] = useState(() => Date.now());
    useEffect(() => {
        if (!ativo) return;
        setAgora(Date.now());
        const id = window.setInterval(() => setAgora(Date.now()), passo);
        return () => window.clearInterval(id);
    }, [ativo, passo]);
    return agora;
}

/** O evento recorrente em contexto, o "agora" da tela e as tarefas que estão rodando. */
export function useEventoRecorrente() {
    const { modo } = useBanco();
    const contexto = useEventoAtual();
    const evento = useDoc("eventos", contexto.id) as Evento | undefined;
    const r = evento?.recorrencia;
    // Com tarefa rodando, o relógio anda para o progresso aparecer; parado, a tela não redesenha à toa.
    const [rodando, setRodando] = useState(false);
    const agoraMs = useRelogio(rodando);
    const emAndamento = useMemo(() => tarefasEmAndamento(r, agoraMs), [r, agoraMs]);
    useEffect(() => setRodando(emAndamento.length > 0), [emAndamento.length]);
    return { carregando: modo === "carregando" || !evento, evento, recorrencia: r, agoraMs, agora: agoraLocal(agoraMs), emAndamento };
}

/** Posição de cada sessão na agenda: a fila de uma tarefa que gera ou aplica segue essa ordem (REC-40). */
export function useIndiceDaAgenda(evento: Evento | undefined) {
    const r = evento?.recorrencia;
    const chave = r ? chaveDaRegra(r) : "";
    return useMemo(() => new Map((evento && r ? todasAsSessoes(evento.id, r) : []).map((s, i) => [s.id, i])), [evento?.id, chave]);
}
