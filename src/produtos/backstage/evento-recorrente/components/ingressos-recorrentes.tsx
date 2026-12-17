import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { CarregandoTabela } from "../../components/tabela";
import { useEventoRecorrente } from "../data/acoes";
import type { SessaoRecorrente } from "../data/recorrencia";
import { BannerDeTarefas } from "./banner-de-tarefas";
import { EditorDoModelo } from "./editor-do-modelo";
import { ModeloDeIngressos } from "./modelo-de-ingressos";
import { PainelDaSessao } from "./painel-da-sessao";
import { PainelDaVenda } from "./painel-da-venda";
import { ResumoDaRecorrencia } from "./resumo-da-recorrencia";
import { SessoesRecorrentes } from "./sessoes-recorrentes";

/*
 * Aba Ingressos do evento recorrente (POR-383). No lugar da árvore sessão, grupo, ingresso e lote, que
 * com 300 sessões viraria 300 cópias do mesmo catálogo, a tela mostra o modelo uma vez e as sessões como
 * agenda (calendário ou lista). O que muda em muitas sessões roda em segundo plano (REC-40).
 *
 * `?recorrencia=modelo` abre o editor do modelo e `?recorrencia=venda` a venda: são os destinos do guia
 * de configuração para este tipo de evento (GDC, REC-20, REC-25).
 */

const PARAMETRO = "recorrencia";

export function IngressosRecorrentes() {
    const { carregando, evento, recorrencia: r, agora, agoraMs, emAndamento } = useEventoRecorrente();
    const [params, setParams] = useSearchParams();
    const [editandoModelo, setEditandoModelo] = useState(false);
    const [editandoVenda, setEditandoVenda] = useState(false);
    const [sessao, setSessao] = useState<SessaoRecorrente | null>(null);

    const pedido = params.get(PARAMETRO);
    useEffect(() => {
        if (!pedido || carregando) return;
        if (pedido === "modelo") setEditandoModelo(true);
        if (pedido === "venda") setEditandoVenda(true);
        const proximo = new URLSearchParams(params);
        proximo.delete(PARAMETRO);
        setParams(proximo, { replace: true });
    }, [pedido, carregando]);

    if (carregando || !evento || !r) return <CarregandoTabela linhas={4} rotulo="Carregando as sessões..." />;

    return (
        <div className="flex flex-col gap-8">
            {emAndamento.length > 0 && (
                <div className="flex flex-col gap-3">
                    <BannerDeTarefas tarefas={emAndamento} agoraMs={agoraMs} />
                </div>
            )}
            <ResumoDaRecorrencia
                evento={evento}
                recorrencia={r}
                agora={agora}
                agoraMs={agoraMs}
                emAndamento={emAndamento}
                onProgramarVenda={() => setEditandoVenda(true)}
                onAbrirSessao={setSessao}
            />
            <ModeloDeIngressos recorrencia={r} onEditar={() => setEditandoModelo(true)} />
            <SessoesRecorrentes evento={evento} recorrencia={r} agora={agora} agoraMs={agoraMs} emAndamento={emAndamento} onAbrir={setSessao} />

            {editandoModelo && <EditorDoModelo evento={evento} recorrencia={r} agora={agora} onFechar={() => setEditandoModelo(false)} />}
            {editandoVenda && <PainelDaVenda evento={evento} recorrencia={r} agora={agora} onFechar={() => setEditandoVenda(false)} />}
            {sessao && <PainelDaSessao key={sessao.id} evento={evento} recorrencia={r} sessao={sessao} agora={agora} onFechar={() => setSessao(null)} />}
        </div>
    );
}
