import type { FC } from "react";
import musicTicket from "@/assets/iconly/music-ticket.json";
import sportTicket from "@/assets/iconly/sport-ticket.json";
import starMedal from "@/assets/iconly/star-medal.json";
import { iconeAnimado } from "@/components/foundations/icone-animado";
import type { TipoEvento } from "@/plataforma";

/* Ícones animados do Iconly Pro, estilo Light (UI-DS-008): Sport ticket (4370), Music ticket (4366) e
   Star medal (2985). O Iconly não tem bola de futebol nem corrida animadas. */

/** Tipos de evento oferecidos no "Criar evento" (EVT-50) e no campo "Tipo de evento" da criação (EVT-163). A ordem é a do menu.
    O id `show` continua. O rótulo voltou a ser "Show ou festa" em 14/12/2026, como no Backstage real (EVT-167), e o evento
    recorrente deixou de ser tipo: é a terceira opção de "Como o evento acontece" do show ou festa (EVT-171).
    Em 20/12/2026 o rótulo voltou a ser "Entretenimento", a pedido do Victor (EVT-167). */
export const TIPOS_DE_EVENTO: { id: TipoEvento; label: string; titulo: string; icon: FC<{ className?: string }> }[] = [
    { id: "futebol", label: "Futebol", titulo: "Criar evento de futebol", icon: iconeAnimado(sportTicket) },
    // { id: "show", label: "Show ou festa", titulo: "Criar show ou festa", icon: iconeAnimado(musicTicket) },
    { id: "show", label: "Entretenimento", titulo: "Criar evento de entretenimento", icon: iconeAnimado(musicTicket) },
    { id: "esportivo", label: "Evento esportivo", titulo: "Criar evento esportivo", icon: iconeAnimado(starMedal) },
];

export const tipoDeEvento = (id: string | null) => TIPOS_DE_EVENTO.find((t) => t.id === id);
