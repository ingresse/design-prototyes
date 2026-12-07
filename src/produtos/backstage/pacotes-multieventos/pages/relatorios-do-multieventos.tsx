import { useNavigate } from "react-router";
import { BadgeWithDot } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { brl, dataCurtaDoPacote, ingressosEmitidos, jogoJaAconteceu, jogosDoMultieventos, pacotesDaAbertura, pacotesDoMultieventos, receitaDoPacote, situacaoDoPacote } from "@/plataforma";
import { cx } from "@/utils/cx";
import { CabecalhoDaPagina } from "../../components/cabecalho-da-pagina";
import { CabecalhoDaTabela, CartaoDaTabela, Celula, LinhaDaTabela } from "../../components/tabela";
import { ListaDaTabela } from "../../relatorios/components/TabelaLista";
import { Indicador } from "../components/indicador";
import { MolduraDoMultieventos } from "../components/moldura-do-multieventos";
import { rotaDoPacote, useMultieventosDaRota } from "../data/plataforma";

/*
 * Relatórios do pacote multieventos (PMV-60, PMV-61): totais, a tabela por pacote (com as aberturas) e,
 * por jogo, quanto da capacidade foi vendido em pacotes. Borderô e repasse continuam em cada jogo.
 */

const T = {
    titulo: "Relatórios",
    subtitulo: "Vendas dos pacotes. Borderô e repasse ficam em cada jogo de origem.",
    kpis: { vendidos: "Pacotes vendidos", emitidos: "Ingressos emitidos nos jogos", receita: "Receita nos jogos de origem", ticket: "Ticket médio por pacote" },
    porPacote: "Por pacote",
    colunas: { pacote: "Pacote", abertura: "Abertura", situacao: "Situação", vendidos: "Vendidos", emitidos: "Ingressos", receita: "Receita" },
    porJogo: "Capacidade vendida em pacotes, por jogo",
    semAbertura: "Sem abertura",
    lista: "Vendas por pacote",
    apoioDoCelular: (vendidos: string, receita: string) => `${vendidos} vendidos, ${receita}`,
    encerrado: "encerrado",
    capacidade: (pct: number) => `${pct}% da capacidade vendida em pacotes`,
    daCapacidade: "da capacidade",
};

const semCentavos = (v: number) => brl(v).replace(",00", "");

export function RelatoriosDoMultieventos() {
    const { E, multieventos: m } = useMultieventosDaRota();
    const navegar = useNavigate();
    if (!m) return null;
    // Uma linha por pacote (antes, uma por abertura: o pacote em duas aberturas contava duas vezes nos
    // totais, e o pacote fora de abertura, com vendas, ficava de fora).
    const linhas = pacotesDoMultieventos(E, m).map((p) => ({
        p,
        aberturas: m.aberturas.filter((a) => pacotesDaAbertura(a).includes(p.id)).map((a) => a.nome).join(", ") || T.semAbertura,
    }));
    const vendidos = linhas.reduce((s, x) => s + x.p.vendidos, 0);
    const receita = linhas.reduce((s, x) => s + receitaDoPacote(E, x.p), 0);
    const emitidos = linhas.reduce((s, x) => s + ingressosEmitidos(x.p), 0);

    return (
        <MolduraDoMultieventos multieventos={m} atual="relatorios">
            <CabecalhoDaPagina titulo={T.titulo} subtitulo={T.subtitulo} />
            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                <Indicador rotulo={T.kpis.vendidos} valor={vendidos.toLocaleString("pt-BR")} />
                <Indicador rotulo={T.kpis.emitidos} valor={emitidos.toLocaleString("pt-BR")} />
                <Indicador rotulo={T.kpis.receita} valor={semCentavos(receita)} />
                <Indicador rotulo={T.kpis.ticket} valor={semCentavos(vendidos ? receita / vendidos : 0)} />
            </div>

            <section className="flex flex-col gap-3">
                <h2 className="text-lg font-semibold text-primary">{T.porPacote}</h2>
                <CartaoDaTabela>
                    {/* Celular: tabela-lista (UI-MOB-005); o toque abre o pacote, com todos os números. */}
                    <ListaDaTabela
                        rotulo={T.lista}
                        itens={linhas}
                        chave={({ p }) => p.id}
                        titulo={({ p }) => p.nome}
                        apoio={({ p }) => T.apoioDoCelular(p.vendidos.toLocaleString("pt-BR"), semCentavos(receitaDoPacote(E, p)))}
                        destaque={({ p }) => {
                            const s = situacaoDoPacote(E, p);
                            return (
                                <BadgeWithDot size="sm" type="pill-color" color={s.cor}>
                                    {s.rotulo}
                                </BadgeWithDot>
                            );
                        }}
                        onAbrir={({ p }) => navegar(rotaDoPacote(m.id, p.id))}
                    />
                    <div className="max-md:hidden">
                    <CabecalhoDaTabela>
                        <span className="min-w-0 flex-[2]">{T.colunas.pacote}</span>
                        <span className="min-w-0 flex-[1.5]">{T.colunas.abertura}</span>
                        <span className="w-32 shrink-0">{T.colunas.situacao}</span>
                        <span className="w-24 shrink-0 text-right">{T.colunas.vendidos}</span>
                        <span className="w-24 shrink-0 text-right">{T.colunas.emitidos}</span>
                        <span className="w-32 shrink-0 text-right">{T.colunas.receita}</span>
                    </CabecalhoDaTabela>
                    <ul className="divide-y divide-secondary">
                        {linhas.map(({ p, aberturas }) => {
                            const s = situacaoDoPacote(E, p);
                            return (
                                <LinhaDaTabela key={p.id} className="flex-wrap @min-[44rem]:flex-nowrap">
                                    <div className="min-w-0 flex-[2]">
                                        <Button color="link-color" size="sm" onClick={() => navegar(rotaDoPacote(m.id, p.id))}>
                                            {p.nome}
                                        </Button>
                                    </div>
                                    <Celula rotulo={T.colunas.abertura} className="w-full min-w-0 @min-[44rem]:w-auto @min-[44rem]:flex-[1.5]">
                                        {aberturas}
                                    </Celula>
                                    <div className="w-full shrink-0 @min-[44rem]:w-32">
                                        <BadgeWithDot size="sm" type="pill-color" color={s.cor}>
                                            {s.rotulo}
                                        </BadgeWithDot>
                                    </div>
                                    <Celula rotulo={T.colunas.vendidos} numero className="w-24 shrink-0">
                                        {p.vendidos.toLocaleString("pt-BR")}
                                    </Celula>
                                    <Celula rotulo={T.colunas.emitidos} numero className="w-24 shrink-0">
                                        {ingressosEmitidos(p).toLocaleString("pt-BR")}
                                    </Celula>
                                    <Celula rotulo={T.colunas.receita} numero className="w-full shrink-0 @min-[44rem]:w-32">
                                        {semCentavos(receitaDoPacote(E, p))}
                                    </Celula>
                                </LinhaDaTabela>
                            );
                        })}
                    </ul>
                    </div>
                </CartaoDaTabela>
            </section>

            <section className="flex flex-col gap-3">
                <h2 className="text-lg font-semibold text-primary">{T.porJogo}</h2>
                <ul className="flex flex-col divide-y divide-secondary rounded-2xl bg-primary ring-1 ring-secondary">
                    {jogosDoMultieventos(m).map((j, i) => {
                        // Protótipo: ocupação simulada por jogo; jogo encerrado fica em 0.
                        const pct = jogoJaAconteceu(j) ? 0 : Math.min(92, 18 + ((i * 17) % 55));
                        return (
                            <li key={j.id} className="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-4 px-5 py-3">
                                <div className="flex min-w-0 flex-col">
                                    <span className="truncate text-sm font-semibold text-primary">{j.adversario}</span>
                                    <span className="text-xs text-tertiary">
                                        {dataCurtaDoPacote(j.data)}
                                        {jogoJaAconteceu(j) && ` · ${T.encerrado}`}
                                    </span>
                                </div>
                                <div role="img" aria-label={T.capacidade(pct)} className="h-2 overflow-hidden rounded-full bg-quaternary">
                                    <div className={cx("h-full rounded-full", pct > 60 ? "bg-brand-solid" : "bg-brand-secondary")} style={{ width: `${pct}%` }} />
                                </div>
                                <span className="text-sm tabular-nums text-primary">
                                    {pct}% <span className="text-xs text-tertiary">{T.daCapacidade}</span>
                                </span>
                            </li>
                        );
                    })}
                </ul>
            </section>
        </MolduraDoMultieventos>
    );
}
