import { useState } from "react";
import { CalendarDate, Rows01 } from "@untitledui/icons";
import { ButtonGroup, ButtonGroupItem } from "@/components/base/button-group/button-group";
import type { Evento, Recorrencia, TarefaDaRecorrencia } from "@/plataforma";
import { useIndiceDaAgenda } from "../data/acoes";
import type { SessaoRecorrente } from "../data/recorrencia";
import { CalendarioDeSessoes } from "./calendario-de-sessoes";
import { ListaDeSessoes } from "./lista-de-sessoes";

/*
 * Sessões do evento recorrente (REC-01): o calendário para ver o mês de relance e a lista para filtrar,
 * paginar e editar em massa. As duas leem a mesma agenda calculada; nenhuma sessão fica no documento.
 */

type Vista = "calendario" | "lista";
const CHAVE_DA_VISTA = "backstage-recorrente-vista";

export function SessoesRecorrentes(props: {
    evento: Evento;
    recorrencia: Recorrencia;
    agora: string;
    agoraMs: number;
    emAndamento: TarefaDaRecorrencia[];
    onAbrir: (s: SessaoRecorrente) => void;
}) {
    // A vista escolhida fica guardada: quem prefere a lista não volta para o calendário a cada visita.
    const [vista, setVista] = useState<Vista>(() => {
        try {
            return window.localStorage.getItem(CHAVE_DA_VISTA) === "lista" ? "lista" : "calendario";
        } catch {
            return "calendario";
        }
    });
    const trocar = (v: Vista) => {
        setVista(v);
        try {
            window.localStorage.setItem(CHAVE_DA_VISTA, v);
        } catch {
            /* sem storage, só não fica guardada */
        }
    };
    const indice = useIndiceDaAgenda(props.evento);
    const semModelo = props.recorrencia.modelo.length === 0;

    return (
        <section aria-labelledby="titulo-sessoes" className="flex flex-col gap-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div className="flex flex-col gap-1">
                    <h2 id="titulo-sessoes" className="text-lg font-semibold text-primary">
                        Sessões
                    </h2>
                    <p className="text-sm text-tertiary">
                        {semModelo ? "Cada dia e horário da agenda. Sem o modelo de ingressos, nenhuma sessão vende ainda." : "Abra uma sessão para ver o que vendeu e ajustar só ela."}
                    </p>
                </div>
                <ButtonGroup size="sm" aria-label="Ver as sessões em" selectedKeys={new Set([vista])} onSelectionChange={(k) => k.size && trocar([...k][0] as Vista)}>
                    <ButtonGroupItem id="calendario" iconLeading={CalendarDate}>
                        Calendário
                    </ButtonGroupItem>
                    <ButtonGroupItem id="lista" iconLeading={Rows01}>
                        Lista
                    </ButtonGroupItem>
                </ButtonGroup>
            </div>
            {vista === "calendario" ? <CalendarioDeSessoes {...props} indice={indice} /> : <ListaDeSessoes {...props} indice={indice} />}
        </section>
    );
}
