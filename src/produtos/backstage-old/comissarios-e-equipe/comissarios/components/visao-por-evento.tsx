import { useState } from "react";
import { toast } from "sonner";
import { useNavigate } from "react-router";
import { ChevronDown } from "@untitledui/icons";
import { cx } from "@/utils/cx";
import { Toggle } from "@/components/base/toggle/toggle";
import { Button } from "@/components/base/buttons/button";
import { salvar, useColecao } from "@/plataforma";
import { totaisDosPedidos, type Estado } from "@/plataforma/comissarios";
import { CabecalhoDaTabela, CartaoDaTabela, Celula, LinhaDaTabela, TituloDaLinha, VazioDaTabela } from "../../components/tabela";
import { setEventoAtual } from "../../eventos/data/eventos";
import { moeda, numero, plural } from "./comuns";

/* ------------------------------------------------------------------ */
/*  Todos os eventos da organização (BAS-65 e BAS-66): vendas,         */
/*  comissários e estoque num lugar só, e se o evento aceita novos.    */
/* ------------------------------------------------------------------ */

export function VisaoPorEvento({ eventos, estado }: { eventos: { id: string; nome: string }[]; estado: Estado }) {
    const navigate = useNavigate();
    const documentos = useColecao("eventos");
    const ingressos = useColecao("ingressos");
    const [aberto, setAberto] = useState<string | null>(null);

    const linhas = eventos.flatMap((e) => {
        const doc = documentos.find((d) => d.id === e.id);
        if (!doc || doc.status === "encerrado") return [];
        const grupos = estado.grupos.filter((g) => g.eventoId === e.id && g.comissarioId && g.ativo);
        const ids = new Set(grupos.map((g) => g.id));
        const t = totaisDosPedidos(
            estado.pedidos.filter((p) => p.grupoId && ids.has(p.grupoId)),
            estado.repasses.filter((r) => ids.has(r.comissarioId)),
        );
        const ofertados = (doc.sessoes ?? []).flatMap((s) => s.grupos.flatMap((g) => g.ingressos.flatMap((i) => i.lotes))).reduce((s, l) => s + l.quantidade, 0);
        const emitidos = ingressos.filter((i) => i.eventoId === e.id && i.status !== "transferido" && i.status !== "cancelado").length;
        const porComissario = grupos
            .map((g) => ({ id: g.id, nome: g.nome, t: totaisDosPedidos(estado.pedidos.filter((p) => p.grupoId === g.id), []) }))
            .sort((a, b) => b.t.receita - a.t.receita);
        return [{ doc, porComissario, comissarios: grupos.length, pendentes: grupos.filter((g) => g.comissarioBaseId && !g.conviteAceitoEm).length, t, estoque: Math.max(0, ofertados - emitidos) }];
    });
    linhas.sort((a, b) => b.t.receita - a.t.receita);

    if (linhas.length === 0) return <VazioDaTabela titulo="Nenhum evento à venda" texto="Quando houver evento à venda, ele aparece aqui com vendas, comissários e estoque." />;

    return (
        <CartaoDaTabela>
            <CabecalhoDaTabela>
                <span className="min-w-0 flex-1">Evento</span>
                <span className="w-28 text-right">Comissários</span>
                <span className="w-32 text-right">Vendido por eles</span>
                <span className="w-28 text-right">Estoque</span>
                <span className="w-32">Aceita novos</span>
            </CabecalhoDaTabela>
            <ul className="flex flex-col divide-y divide-secondary">
                {linhas.map(({ doc, porComissario, comissarios, pendentes, t, estoque }) => (
                    <LinhaDaTabela key={doc.id} className="flex-wrap @min-[44rem]:flex-row">
                        <TituloDaLinha
                            className="w-full"
                            titulo={
                                <Button
                                    size="sm"
                                    color="link-color"
                                    onClick={() => {
                                        setEventoAtual(doc.id);
                                        navigate("/backstage-old/evento/equipe/selecionar");
                                    }}
                                >
                                    {doc.nome}
                                </Button>
                            }
                            apoio={pendentes > 0 ? plural(pendentes, "convite sem resposta", "convites sem resposta") : undefined}
                        />
                        <Celula rotulo="Comissários" numero className="@min-[44rem]:w-28">
                            {numero(comissarios)}
                        </Celula>
                        <Celula rotulo="Vendido por eles" numero className="@min-[44rem]:w-32">
                            {moeda(t.receita)}
                        </Celula>
                        <Celula rotulo="Estoque" numero className="@min-[44rem]:w-28">
                            {numero(estoque)}
                        </Celula>
                        <div className="w-full @min-[44rem]:w-32">
                            <Toggle
                                label={<span className="@min-[44rem]:sr-only">Aceita novos comissários</span>}
                                aria-label={`${doc.nome} aceita novos comissários`}
                                isSelected={!doc.fechadoANovosComissarios}
                                onChange={(v) => {
                                    void salvar("eventos", { ...doc, fechadoANovosComissarios: !v });
                                    toast.success(v ? `${doc.nome} aparece para novos comissários.` : `${doc.nome} não aparece mais para novos comissários.`);
                                }}
                            />
                        </div>
                        {porComissario.length > 0 && (
                            <div className="w-full basis-full">
                                <Button
                                    size="sm"
                                    color="link-gray"
                                    aria-expanded={aberto === doc.id}
                                    iconTrailing={<ChevronDown data-icon className={cx("size-4 transition-transform duration-100", aberto === doc.id && "rotate-180")} />}
                                    onClick={() => setAberto(aberto === doc.id ? null : doc.id)}
                                >
                                    Vendas por comissário
                                </Button>
                                {aberto === doc.id && (
                                    <ul aria-label={`Vendas por comissário em ${doc.nome}`} className="mt-2 flex flex-col divide-y divide-secondary rounded-xl bg-secondary px-4">
                                        {porComissario.map((c) => (
                                            <li key={c.id} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                                                <span className="min-w-0 truncate font-medium text-primary">{c.nome}</span>
                                                <span className="shrink-0 text-tertiary tabular-nums">
                                                    {plural(c.t.vendidos, "ingresso", "ingressos")}, <span className="font-semibold text-primary">{moeda(c.t.receita)}</span>
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        )}
                    </LinhaDaTabela>
                ))}
            </ul>
        </CartaoDaTabela>
    );
}
