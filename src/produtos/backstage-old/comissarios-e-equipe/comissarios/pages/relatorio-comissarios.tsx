import { useMemo, useState } from "react";
import type { SortDescriptor } from "react-aria-components";
import { useNavigate, useSearchParams } from "react-router";
import type { DateValue } from "react-aria-components";
import { parseDate } from "@internationalized/date";
import { SearchLg, Users01 } from "@untitledui/icons";
import { DateRangePicker } from "@/components/application/date-picker/date-range-picker";
import { Tabs, TabList } from "@/components/application/tabs/tabs";
import { ButtonGroup, ButtonGroupItem } from "@/components/base/button-group/button-group";
import { EmptyState } from "@/components/application/empty-state/empty-state";
import { Table } from "@/components/application/table/table";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { cx } from "@/utils/cx";
import { useColecao, useDoc } from "@/plataforma";
import { materiaisDoEvento, situacaoDoMaterial } from "@/plataforma/materiais-de-divulgacao";
import { BackstageLayout } from "../../components/Backstage";
import { CarregandoTabela, SemResultados } from "../../components/tabela";
import { setTodosOsEventos, useTodosOsEventos } from "../../components/escopo-dos-relatorios";
import { LinhaDoTempoDeVendas, type Movimento } from "../../components/linha-do-tempo-de-vendas";
import { setEventoAtual, useEventoAtual } from "../../eventos/data/eventos";
import { BotaoMostrarMais, paraBusca, useMostrarMais } from "../../itens/components/escala";
import { RelatorioPageHeader } from "../../relatorios/components/RelatorioPageHeader";
import { ListaDaTabela } from "../../relatorios/components/TabelaLista";
import { abaDoGrupo } from "../../equipe-e-comissarios/data/abas";
import { ComparativosDeVendas } from "../components/relatorio-comparativos";
import { CartoesDeVendas, MixDeReceita, VendasPorIngresso, type VendaDoRelatorio } from "../components/relatorio-vendas";
import { comissaoDaVenda, diasDosIngressos } from "@/plataforma/comissarios";
import { marcosDeMeta, useBaseDeComissarios } from "@/plataforma/base-de-comissarios";
import { moeda, plural, textoComissao } from "../components/comuns";
import { totaisDosPedidos, useComissariosDaOrganizacao, type Comissario, type PedidoDoGrupo, type Repasse, type Totais } from "../data/comissarios";

/* ------------------------------------------------------------------ */
/*  Relatório de Comissários (COM-110 a COM-115, ECO-26)               */
/*                                                                     */
/*  O antigo painel de Comissários da organização, sem cadastro: o     */
/*  comissário é um grupo de Equipe e Comissários com o canal          */
/*  Comissário. Soma os grupos-comissário dos eventos do escopo        */
/*  ("Todos os eventos" ou o evento escolhido no topo dos Relatórios). */
/*  Cada linha soma os mesmos pedidos que o grupo lista (banco +       */
/*  exemplos), e as métricas somam as linhas (COM-116).                */
/* ------------------------------------------------------------------ */

type ColunaOrdenavel = "nome" | "evento" | "receita" | "comissao" | "aRepassar";

interface Linha {
    /** Comissário num evento: a mesma pessoa aparece uma vez por evento em "Todos os eventos". */
    chave: string;
    c: Comissario;
    eventoId: string;
    evento: string;
    pedidos: PedidoDoGrupo[];
    repasses: Repasse[];
    t: Totais;
}

const valorDaColuna = (l: Linha, col: ColunaOrdenavel): string | number =>
    col === "nome" ? l.c.nome : col === "evento" ? l.evento : col === "receita" ? l.t.receita : col === "comissao" ? l.t.comissao : l.t.aRepassar;

export function RelatorioComissarios() {
    const navigate = useNavigate();
    const todos = useTodosOsEventos();
    const eventoAtual = useEventoAtual();
    const documento = useDoc("eventos", eventoAtual.id);
    const documentos = useColecao("eventos");
    const { carregando, organizacao, comissarios, estado } = useComissariosDaOrganizacao();
    const [busca, setBusca] = useState("");
    const base = useBaseDeComissarios(organizacao?.id ?? "");
    const [params, setParams] = useSearchParams();
    const visao = params.get("aba") === "comparativos" ? "comparativos" : "resumo";
    // Sem escolha, vale da primeira venda até hoje.
    const [intervalo, setIntervalo] = useState<{ start: DateValue; end: DateValue } | null>(null);
    // Um jeito só de ordenar, o dos relatórios: clique no cabeçalho da coluna (REL-237, COM-120). Padrão: mais vendas.
    const [ordem, setOrdem] = useState<SortDescriptor>({ column: "receita", direction: "descending" });

    // Todas as vendas pagas da organização: o resumo recorta o evento, os comparativos olham para fora dele.
    const { vendas, nomes } = useMemo(() => {
        const nomes = new Map<string, string>();
        const vendas: VendaDoRelatorio[] = [];
        for (const v of estado.vinculos) {
            const c = comissarios.find((x) => x.id === v.comissarioId);
            const grupo = estado.grupos.find((g) => g.id === v.grupoId);
            if (!c || !grupo) continue;
            const serie = (c.email || c.nome).toLowerCase();
            nomes.set(serie, c.nome);
            const tipo = abaDoGrupo(grupo, true, base) === "grupos" ? "grupos" : "comissarios";
            for (const p of estado.pedidos) {
                if (p.grupoId !== v.grupoId || p.status === "cancelado" || p.canal === "cortesia") continue;
                vendas.push({
                    serie,
                    tipo,
                    eventoId: v.eventoId,
                    data: p.data,
                    ingresso: p.item,
                    ingressos: p.quantidade,
                    bruto: p.valor + (p.venda?.desconto ?? 0) * p.quantidade,
                    receita: p.valor,
                    comissao: p.venda ? comissaoDaVenda(p.venda) : 0,
                });
            }
        }
        return { vendas, nomes };
    }, [estado, comissarios, base]);

    const dia = (iso: string) => new Date(iso).toLocaleDateString("sv-SE");
    const hoje = dia(new Date().toISOString());
    const primeira = vendas.reduce((m, v) => (dia(v.data) < m ? dia(v.data) : m), hoje);
    const periodo = intervalo ? { inicio: intervalo.start.toString(), fim: intervalo.end.toString() } : { inicio: primeira, fim: hoje };
    const noPeriodo = (iso: string) => dia(iso) >= periodo.inicio && dia(iso) <= periodo.fim;
    const vendasNoPeriodo = vendas.filter((v) => noPeriodo(v.data));
    const vendasDoEscopo = vendasNoPeriodo.filter((v) => todos || v.eventoId === eventoAtual.id);

    const linhas = useMemo<Linha[]>(() => {
        const nomeDoEvento = (id: string) => organizacao?.eventos?.find((e) => e.id === id)?.nome ?? "Evento";
        return estado.vinculos
            .filter((v) => (todos || v.eventoId === eventoAtual.id) && comissarios.some((c) => c.id === v.comissarioId))
            .map((v) => {
                const c = comissarios.find((x) => x.id === v.comissarioId)!;
                // Cada linha é o comissário NAQUELE evento: os pedidos do grupo (os mesmos da aba Pedidos) e os repasses dele.
                const pedidos = estado.pedidos.filter((x) => x.grupoId === v.grupoId && noPeriodo(x.data));
                const repasses = estado.repasses.filter((x) => x.comissarioId === c.id && x.eventoId === v.eventoId);
                return { chave: `${c.id}:${v.eventoId}`, c, eventoId: v.eventoId, evento: nomeDoEvento(v.eventoId), pedidos, repasses, t: totaisDosPedidos(pedidos, repasses) };
            });
    }, [estado, comissarios, organizacao, todos, eventoAtual.id, intervalo]);

    // Linha do tempo (BAS-50): os mesmos pedidos da tabela. A série é a pessoa, somada entre os eventos.
    const tempo = useMemo(() => {
        const nomes = new Map<string, string>();
        const movimentos: Movimento[] = [];
        for (const l of linhas) {
            const serie = (l.c.email || l.c.nome).toLowerCase();
            nomes.set(serie, l.c.nome);
            for (const p of l.pedidos) {
                if (p.status === "cancelado") continue;
                const cortesia = p.canal === "cortesia";
                movimentos.push({ serie, data: p.data, ingressos: cortesia ? 0 : p.quantidade, receita: cortesia ? 0 : p.valor, comissao: p.venda ? comissaoDaVenda(p.venda) : 0, cortesias: cortesia ? p.quantidade : 0, metas: 0 });
            }
            const evento = organizacao?.eventos?.find((e) => e.id === l.eventoId);
            const grupo = estado.grupos.find((g) => g.id === l.c.id);
            if (evento)
                for (const v of marcosDeMeta(l.pedidos.flatMap((p) => p.venda ?? []), grupo?.metas, diasDosIngressos(evento)))
                    movimentos.push({ serie, data: v.data, ingressos: 0, receita: 0, comissao: 0, cortesias: 0, metas: 1 });
        }
        return { movimentos, series: [...nomes].map(([id, nome]) => ({ id, nome })) };
    }, [linhas, organizacao, estado.grupos]);

    // O que foi publicado para a rede entra no dia, com o link da peça (BAS-75).
    const eventosDoEscopo = todos ? (organizacao?.eventos ?? []) : documento ? [documento] : [];
    const publicacoes = eventosDoEscopo.flatMap((ev) =>
        materiaisDoEvento(ev)
            .filter((m) => situacaoDoMaterial(m) !== "agendado")
            .map((m) => ({
                id: m.id,
                data: m.liberarEm,
                titulo: m.titulo,
                comunicado: m.comunicado,
                evento: todos ? ev.nome : undefined,
                foraDoAr: situacaoDoMaterial(m) === "substituido",
                abrir: () => {
                    setEventoAtual(ev.id);
                    navigate(`/backstage-old/evento/equipe/materiais?peca=${m.id}`);
                },
            })),
    );

    const termo = paraBusca(busca.trim());
    const ordenadas = useMemo(() => {
        const filtradas = termo ? linhas.filter((l) => paraBusca(`${l.c.nome} ${l.c.codigo} ${l.c.email} ${l.evento}`).includes(termo)) : linhas;
        const col = ordem.column as ColunaOrdenavel;
        const dir = ordem.direction === "ascending" ? 1 : -1;
        const porOrdem = [...filtradas].sort((a, b) => {
            const va = valorDaColuna(a, col);
            const vb = valorDaColuna(b, col);
            return (typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb), "pt-BR")) * dir;
        });
        // Desativados no fim (o grupo desativado é o comissário pausado).
        return [...porOrdem.filter((l) => l.c.ativo), ...porOrdem.filter((l) => !l.c.ativo)];
    }, [linhas, termo, ordem]);
    const { visiveis, restantes, mostrarMais } = useMostrarMais(ordenadas);
    // Posição por vendas, por linha (comissário num evento). Antes a chave era só a pessoa: em "Todos os eventos", quem vende em
    // mais de um evento ficava com a mesma posição em todas as linhas. Lá, a posição sai: a mesma pessoa aparece uma vez por evento.
    const ranking = useMemo(() => new Map([...linhas].sort((a, b) => b.t.receita - a.t.receita).map((l, i) => [l.chave, i + 1])), [linhas]);
    const mostraPosicao = !todos && ordem.column === "receita" && ordem.direction === "descending";

    const abrir = (l: Linha) => {
        setEventoAtual(l.eventoId);
        navigate(`/backstage-old/evento/equipe/${l.c.id}?aba=pedidos`);
    };
    const abrirPorChave = (chave: string) => {
        const l = linhas.find((x) => x.chave === chave);
        if (l) abrir(l);
    };

    return (
        <BackstageLayout activeSection="relatorios" activeItem="relatorio-comissarios">
            <div className="flex min-w-0 flex-1 flex-col gap-6">
                {/* Como em Vendas: o período no topo vale para o relatório todo (BAS-84). */}
                <RelatorioPageHeader
                    title="Comissários"
                    withFilters={false}
                    actions={
                        <>
                            <ButtonGroup
                                size="md"
                                aria-label="Nível do relatório"
                                disallowEmptySelection
                                selectedKeys={[todos ? "organizacao" : "evento"]}
                                onSelectionChange={(k) => setTodosOsEventos([...k][0] === "organizacao")}
                            >
                                <ButtonGroupItem id="organizacao">Organização</ButtonGroupItem>
                                <ButtonGroupItem id="evento">Este evento</ButtonGroupItem>
                            </ButtonGroup>
                            <DateRangePicker size="md" value={{ start: parseDate(periodo.inicio), end: parseDate(periodo.fim) }} onChange={(r) => setIntervalo(r)} />
                        </>
                    }
                />
                <Tabs selectedKey={visao} onSelectionChange={(k) => {
                    // Só a aba muda: o resto do endereço fica (`?de=evento`, BKS-90).
                    const p = new URLSearchParams(params);
                    if (k === "comparativos") p.set("aba", "comparativos");
                    else p.delete("aba");
                    setParams(p, { replace: true });
                }}>
                    <TabList
                        type="underline"
                        size="sm"
                        aria-label="Visão do relatório"
                        items={[
                            { id: "resumo", label: "Resumo" },
                            { id: "comparativos", label: "Comparativos" },
                        ]}
                    />
                </Tabs>
                {carregando ? (
                    <CarregandoTabela linhas={5} rotulo="Carregando comissários" />
                ) : visao === "comparativos" ? (
                    <ComparativosDeVendas
                        key={todos ? "organizacao" : eventoAtual.id}
                        vendas={vendasNoPeriodo}
                        eventos={(organizacao?.eventos ?? []).map((e) => ({ id: e.id, nome: e.nome, data: documentos.find((d) => d.id === e.id)?.data }))}
                        nomes={nomes}
                        eventoAtualId={todos ? undefined : eventoAtual.id}
                    />
                ) : linhas.length === 0 ? (
                    // Vazio do DS (BKS-117): num evento, a ação leva à Equipe e Comissários dele (COM-115, COM-119).
                    <div className="rounded-2xl bg-primary px-6 py-12 ring-1 ring-secondary">
                        <EmptyState size="sm">
                            <EmptyState.Header>
                                <EmptyState.FeaturedIcon icon={Users01} color="gray" theme="modern" />
                            </EmptyState.Header>
                            <EmptyState.Content>
                                <EmptyState.Title>{todos ? "Nenhum comissário na organização" : "Nenhum comissário neste evento"}</EmptyState.Title>
                                <EmptyState.Description>Um grupo vira comissário quando o canal Comissário é configurado em Equipe e Comissários, no menu do evento.</EmptyState.Description>
                            </EmptyState.Content>
                            {!todos && (
                                <EmptyState.Footer>
                                    <Button size="md" onClick={() => navigate("/backstage-old/evento/equipe")}>
                                        Abrir Equipe e Comissários
                                    </Button>
                                </EmptyState.Footer>
                            )}
                        </EmptyState>
                    </div>
                ) : (
                    <>
                        <CartoesDeVendas vendas={vendasDoEscopo} />

                        <LinhaDoTempoDeVendas
                            {...tempo}
                            escopo={`org:${organizacao?.id ?? ""}`}
                            eventoId={todos ? undefined : eventoAtual.id}
                            rotuloDaSerie="Comissário"
                            publicacoes={publicacoes}
                            periodoDaPagina={periodo}
                        />

                        <MixDeReceita vendas={vendasDoEscopo} />
                        <VendasPorIngresso vendas={vendasDoEscopo} />

                        <section className="flex flex-col overflow-hidden rounded-2xl bg-primary ring-1 ring-secondary">
                            <div className="flex flex-col gap-3 border-b border-secondary px-4 py-4 md:flex-row md:items-center md:justify-between md:px-5">
                                <div className="w-full md:max-w-xs">
                                    <Input icon={SearchLg} aria-label="Buscar comissário" placeholder="Nome, código, e-mail ou evento" value={busca} onChange={setBusca} />
                                </div>
                            </div>
                            {ordenadas.length === 0 ? (
                                <SemResultados texto="Nenhum comissário encontrado com esse nome, código, e-mail ou evento." onLimpar={() => setBusca("")} />
                            ) : (
                                <>
                                    {/* Tabela do DS (REL-237): ordena pelo cabeçalho; a linha abre o grupo do comissário. */}
                                    <div className="hidden md:block">
                                        <Table aria-label="Comissários" size="sm" sortDescriptor={ordem} onSortChange={setOrdem} onRowAction={(key) => abrirPorChave(String(key))}>
                                            <Table.Header>
                                                <Table.Head id="nome" label="Comissário" isRowHeader allowsSorting className="w-full" />
                                                {todos ? <Table.Head id="evento" label="Evento" allowsSorting /> : null}
                                                <Table.Head id="receita" label="Vendido" allowsSorting className="[&>div]:justify-end" />
                                                <Table.Head id="comissao" label="Comissão" allowsSorting className="[&>div]:justify-end" />
                                                <Table.Head id="aRepassar" label="Comissão a pagar" allowsSorting className="[&>div]:justify-end" />
                                            </Table.Header>
                                            <Table.Body items={visiveis.map((l) => ({ ...l, id: l.chave }))}>
                                                {(l) => (
                                                    <Table.Row id={l.chave} className="cursor-pointer">
                                                        <Table.Cell>
                                                            <div className="flex items-start gap-2">
                                                                {mostraPosicao && l.c.ativo && <span className="w-6 shrink-0 font-medium text-quaternary tabular-nums">{ranking.get(l.chave)}º</span>}
                                                                <div className="flex min-w-0 flex-col">
                                                                    <span className="truncate font-medium text-primary">{l.c.nome}</span>
                                                                    <span>
                                                                        {l.c.codigo}, {textoComissao(l.c.padrao)}
                                                                    </span>
                                                                </div>
                                                                {!l.c.ativo && (
                                                                    <Badge size="sm" type="pill-color" color="gray">
                                                                        Grupo inativo
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                        </Table.Cell>
                                                        {todos ? <Table.Cell className="min-w-48">{l.evento}</Table.Cell> : null}
                                                        <Table.Cell className="text-right whitespace-nowrap tabular-nums">
                                                            <span className="block font-medium text-primary">{moeda(l.t.receita)}</span>
                                                            <span>{plural(l.t.vendidos, "ingresso", "ingressos")}</span>
                                                        </Table.Cell>
                                                        <Table.Cell className="text-right whitespace-nowrap tabular-nums">{moeda(l.t.comissao)}</Table.Cell>
                                                        <Table.Cell className={cx("text-right font-medium whitespace-nowrap tabular-nums", l.t.aRepassar > 0 ? "text-primary" : "text-tertiary")}>{moeda(l.t.aRepassar)}</Table.Cell>
                                                    </Table.Row>
                                                )}
                                            </Table.Body>
                                        </Table>
                                    </div>
                                    <ListaDaTabela
                                        rotulo="Comissários"
                                        itens={visiveis}
                                        chave={(l) => l.chave}
                                        titulo={(l) => l.c.nome}
                                        apoio={(l) => (todos ? l.evento : l.c.codigo)}
                                        destaque={(l) => (
                                            <>
                                                <span className="font-medium">{moeda(l.t.receita)}</span>
                                                <span className="text-tertiary">{moeda(l.t.aRepassar)} a repassar</span>
                                            </>
                                        )}
                                        onAbrir={abrir}
                                    />
                                    {restantes > 0 && (
                                        <div className="border-t border-secondary p-4">
                                            <BotaoMostrarMais restantes={restantes} onClick={mostrarMais} />
                                        </div>
                                    )}
                                </>
                            )}
                        </section>
                    </>
                )}
            </div>
        </BackstageLayout>
    );
}
