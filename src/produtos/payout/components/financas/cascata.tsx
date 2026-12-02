import type { ReactNode } from "react";
import { TableCard } from "@/components/application/table/table";
import { cx } from "@/utils/cx";

/*
 * Peças comuns das telas de Finanças: os nomes das partes, as cores e o cartão de seção.
 * A conta que a tela mostra está em `saldo.tsx` (Visão geral e evento); o Extrato tem o resumo do período.
 * Os nomes internos (ajustes, seuDinheiro, aLiberar, recebido) vêm da v2; o que o produtor lê está
 * em ROTULO_DA_PARTE.
 */

export type ParteDaCascata = "vendido" | "taxas" | "creditos" | "ajustes" | "seuDinheiro";
export type ParteDaDistribuicao = "processamento" | "retido" | "aLiberar" | "disponivel" | "agendado" | "recebido";
export type Parte = ParteDaCascata | ParteDaDistribuicao;
/** Partes da cascata que abrem o painel com a composição. */
export type ParteComDetalhe = "vendido" | "taxas" | "creditos" | "ajustes";
export const PARTES_COM_DETALHE: ParteComDetalhe[] = ["vendido", "taxas", "creditos", "ajustes"];

export const ROTULO_DA_PARTE: Record<Parte, string> = {
    vendido: "Total vendido",
    taxas: "Taxas financeiras",
    creditos: "Bonificações",
    ajustes: "Devoluções",
    seuDinheiro: "Líquido",
    processamento: "Em processamento",
    retido: "A liberar",
    aLiberar: "Antecipável",
    disponivel: "Disponível para saque",
    agendado: "Saque agendado",
    recebido: "Já sacado",
};

/**
 * Padrão único para valor negativo, em todo o protótipo: sinal de menos (o `reais` já escreve "− R$")
 * e este token de cor. Vale para o que sai (taxas, devoluções, saídas do Extrato) e para saldo
 * negativo. Valor zerado fica neutro.
 */
export const COR_DO_NEGATIVO = "text-error-primary";

/**
 * Cartão de seção: `TableCard` do DS (título, selo ao lado do título e ações à direita).
 * É um contêiner (`@container`): o que está dentro se ajusta à largura do cartão, não à da janela.
 */
export const Secao = ({ titulo, selo, lateral, children, className, id }: { titulo: string; selo?: ReactNode; lateral?: ReactNode; children: ReactNode; className?: string; id?: string }) => (
    <TableCard.Root id={id} role="region" aria-label={titulo} className={cx("@container scroll-mt-16", className)}>
        <TableCard.Header title={titulo} badge={selo} contentTrailing={lateral} className="md:items-center" />
        {children}
    </TableCard.Root>
);

/* ---------------- cores das partes ---------------- */

/* Uma cor por parte, sempre a mesma na barra e na legenda. Vermelho fica só para valor negativo. */
export const COR_DA_PARTE: Record<ParteDaDistribuicao, string> = {
    processamento: "bg-utility-neutral-500",
    retido: "bg-utility-amber-500",
    aLiberar: "bg-utility-blue-500",
    disponivel: "bg-utility-green-500",
    agendado: "bg-utility-purple-500",
    recebido: "bg-utility-neutral-600",
};
