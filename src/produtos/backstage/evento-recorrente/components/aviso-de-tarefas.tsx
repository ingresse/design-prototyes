import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { useColecao } from "@/plataforma";
import { setEventoAtual } from "../../eventos/data/eventos";
import { marcarTarefaAvisada } from "../data/acoes";
import { progressoDaTarefa } from "../data/recorrencia";

/*
 * Aviso de tarefa concluída (REC-41): montado no layout do Backstage, avisa em qualquer tela quando
 * gerar sessões, aplicar o modelo, editar em massa ou programar a venda termina, com o atalho para as
 * sessões. Cada tarefa avisa uma vez só (marcada no evento, vale para outras abas). Tarefa que terminou
 * há muito tempo (a pessoa fechou o Backstage no meio) é marcada sem aviso, para não chover toast.
 */

const AVISA_ATE_MS = 10 * 60_000;
const avisadasNestaAba = new Set<string>();

export function AvisoDeTarefas() {
    const navigate = useNavigate();
    const eventos = useColecao("eventos");
    const [agora, setAgora] = useState(() => Date.now());

    const pendentes = eventos.flatMap((e) => (e.recorrencia?.tarefas ?? []).filter((t) => !t.avisada && !avisadasNestaAba.has(t.id)).map((t) => ({ evento: e, tarefa: t })));

    // Acorda quando a próxima tarefa termina; sem pendente, nada roda.
    const proxima = pendentes.reduce((min, { tarefa }) => Math.min(min, Date.parse(tarefa.iniciadaEm) + tarefa.duracaoMs), Infinity);
    useEffect(() => {
        if (!Number.isFinite(proxima)) return;
        const id = window.setTimeout(() => setAgora(Date.now()), Math.max(0, proxima - Date.now()) + 50);
        return () => window.clearTimeout(id);
    }, [proxima]);

    useEffect(() => {
        for (const { evento, tarefa } of pendentes) {
            if (progressoDaTarefa(tarefa, agora) < 1) continue;
            avisadasNestaAba.add(tarefa.id);
            const terminou = Date.parse(tarefa.iniciadaEm) + tarefa.duracaoMs;
            if (agora - terminou < AVISA_ATE_MS) {
                toast.success(tarefa.resumo, {
                    description: evento.nome,
                    action: {
                        label: "Ver sessões",
                        onClick: () => {
                            setEventoAtual(evento.id);
                            navigate("/backstage/catalogo/ingressos");
                        },
                    },
                });
            }
            void marcarTarefaAvisada(evento.id, tarefa.id);
        }
    }, [agora, pendentes.map((p) => p.tarefa.id).join(",")]);

    return null;
}
