import { Badge } from "@/components/base/badges/badges";
import type { TipoDeTarefa } from "@/plataforma";
import type { EstadoDaSessao } from "../data/recorrencia";

/* Um nome e uma cor por estado da sessão, sempre os mesmos na lista, no calendário e no painel (UI-TXT-004). */

type Cor = "success" | "error" | "blue" | "gray" | "warning";

export const ESTADOS_DA_SESSAO: { id: EstadoDaSessao; rotulo: string; cor: Cor }[] = [
    { id: "a-venda", rotulo: "À venda", cor: "success" },
    { id: "agendada", rotulo: "Agendada", cor: "blue" },
    { id: "esgotada", rotulo: "Esgotada", cor: "error" },
    { id: "pausada", rotulo: "Pausada", cor: "gray" },
    { id: "fora-da-venda", rotulo: "Sem venda programada", cor: "warning" },
    { id: "sem-ingressos", rotulo: "Sem ingressos", cor: "warning" },
    { id: "realizada", rotulo: "Realizada", cor: "gray" },
    { id: "gerando", rotulo: "Gerando", cor: "gray" },
];

const POR_ID = new Map(ESTADOS_DA_SESSAO.map((e) => [e.id, e]));
export const rotuloDoEstado = (estado: EstadoDaSessao) => POR_ID.get(estado)!.rotulo;
export const corDoEstado = (estado: EstadoDaSessao) => POR_ID.get(estado)!.cor;

/** As mesmas cores do Badge do DS, para o que é botão (o dia no calendário): Badge não abre nada (badge-nao-e-trigger). */
export const CLASSES_DA_COR: Record<Cor, string> = {
    success: "bg-utility-green-50 text-utility-green-700 ring-utility-green-200",
    error: "bg-utility-red-50 text-utility-red-700 ring-utility-red-200",
    blue: "bg-utility-blue-50 text-utility-blue-700 ring-utility-blue-200",
    gray: "bg-utility-neutral-50 text-utility-neutral-700 ring-utility-neutral-200",
    warning: "bg-utility-yellow-50 text-utility-yellow-700 ring-utility-yellow-200",
};

export function EstadoDaSessaoBadge({ estado }: { estado: EstadoDaSessao }) {
    return (
        <Badge size="sm" type="pill-color" color={corDoEstado(estado)}>
            {rotuloDoEstado(estado)}
        </Badge>
    );
}

/** O que a sessão espera na fila de uma tarefa em segundo plano (REC-40). */
export const TEXTO_DA_FILA: Record<TipoDeTarefa, string> = {
    "gerar-sessoes": "Gerando a sessão",
    "aplicar-modelo": "Recebendo o modelo novo",
    "editar-em-massa": "Aplicando a edição",
    "abrir-vendas": "Programando a venda",
};
