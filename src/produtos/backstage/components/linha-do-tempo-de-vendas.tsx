/*
 * Linha do tempo de vendas (BAS-50 a BAS-56): barras por dia ou semana, empilhadas por quem vendeu,
 * com período, critério, escolha de quem aparece e anotações que explicam os picos. Serve à produtora
 * (Relatórios > Comissários) e ao admin de uma equipe (Freepass, Minhas vendas).
 */
import { useId, useMemo, useState } from "react";
import { ChevronDown, Edit03, Plus, Trash01 } from "@untitledui/icons";
import { Bar, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Dialog, Modal, ModalOverlay } from "@/components/application/modals/modal";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import { Select } from "@/components/base/select/select";
import { TextArea } from "@/components/base/textarea/textarea";
import { apagarAnotacao, MOTIVOS, salvarAnotacao, useAnotacoes, type Anotacao } from "./anotacoes-de-vendas";

/** Material ou comunicado publicado para a rede: marca o dia no gráfico (BAS-75) e uma anotação pode apontá-lo. */
export interface Publicacao {
    id: string;
    /** ISO de quando a rede passou a ver. */
    data: string;
    titulo: string;
    comunicado?: boolean;
    /** Nome do evento, quando o relatório soma vários. */
    evento?: string;
    foraDoAr?: boolean;
    /** Leva até a peça. Ausente: quem vê o relatório não tem mais onde abri-la. */
    abrir?: () => void;
}
const tipoDaPublicacao = (p: Publicacao) => (p.comunicado ? "Comunicado" : "Material");
const letra = (i: number) => String.fromCharCode(65 + (i % 26));

export interface Movimento {
    /** Quem vendeu: o comissário (produtora) ou a pessoa da equipe (admin). */
    serie: string;
    data: string;
    ingressos: number;
    receita: number;
    comissao: number;
    cortesias: number;
    /** Metas batidas nesta venda. */
    metas: number;
}

type Criterio = "receita" | "ingressos" | "comissao" | "cortesias" | "metas";

const moeda = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const numero = (v: number) => v.toLocaleString("pt-BR");

const CRITERIOS: { id: Criterio; label: string }[] = [
    { id: "receita", label: "Receita" },
    { id: "ingressos", label: "Ingressos" },
    { id: "comissao", label: "Comissão" },
    { id: "cortesias", label: "Cortesias" },
    { id: "metas", label: "Metas batidas" },
];
const formatar = (c: Criterio, v: number) => (c === "receita" || c === "comissao" ? moeda(v) : numero(v));

const PERIODOS = [
    { id: "7", label: "Últimos 7 dias" },
    { id: "15", label: "Últimos 15 dias" },
    { id: "30", label: "Últimos 30 dias" },
    { id: "tudo", label: "Todo o período" },
    { id: "datas", label: "Escolher datas" },
];

// Paleta categórica validada (claro e escuro). Até 5 séries com cor; o resto soma em "Demais".
const CORES = ["var(--s1)", "var(--s2)", "var(--s3)", "var(--s4)", "var(--s5)"];
const VARIAVEIS =
    "[--s1:#257de0] [--s2:#f47230] [--s3:#00b894] [--s4:#f2a600] [--s5:#ee7fac] [--s0:#a3a3a3] dark:[--s1:#338ced] dark:[--s2:#e76624] dark:[--s3:#00a888] dark:[--s4:#d28e05] dark:[--s5:#e24d8b] dark:[--s0:#737373]";
const MAXIMO = CORES.length;

/** AAAA-MM-DD no fuso de quem vê. */
const diaDe = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const doDia = (dia: string) => new Date(`${dia}T12:00`);
const somarDias = (dia: string, n: number) => {
    const d = doDia(dia);
    d.setDate(d.getDate() + n);
    return diaDe(d);
};
const curta = (dia: string) => `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;

export function LinhaDoTempoDeVendas({
    movimentos,
    series,
    escopo,
    eventoId,
    rotuloDaSerie, publicacoes = [], periodoDaPagina }: {
    movimentos: Movimento[];
    series: { id: string; nome: string }[];
    escopo: string;
    /** Evento em contexto; sem ele, a visão é de todos os eventos. */
    eventoId?: string;
    rotuloDaSerie: string;
    publicacoes?: Publicacao[];
    /** Período escolhido no topo do relatório (AAAA-MM-DD): o gráfico segue e não mostra o seletor próprio. */
    periodoDaPagina?: { inicio: string; fim: string } | null;
}) {
    const [criterio, setCriterio] = useState<Criterio>("receita");
    // No celular, menos dias por padrão: 30 barras ou linhas não se leem em tela estreita (BAS-50).
    const [periodo, setPeriodo] = useState(() => (window.matchMedia("(max-width: 767px)").matches ? "7" : "30"));
    const [formato, setFormato] = useState<"barras" | "linhas">("barras");
    const [de, setDe] = useState(() => somarDias(diaDe(new Date()), -29));
    const [ate, setAte] = useState(() => diaDe(new Date()));
    const [escolha, setEscolha] = useState<string[] | null>(null);
    const [edicao, setEdicao] = useState<Anotacao | null>(null);
    const anotacoes = useAnotacoes();
    const [listaAberta, setListaAberta] = useState(false);
    const idDaLista = useId();

    const hoje = diaDe(new Date());
    const primeiro = movimentos.reduce((m, x) => (diaDe(new Date(x.data)) < m ? diaDe(new Date(x.data)) : m), hoje);
    const fim = periodoDaPagina?.fim ?? (periodo === "datas" ? ate : hoje);
    const inicio = periodoDaPagina?.inicio ?? (periodo === "datas" ? de : periodo === "tudo" ? primeiro : somarDias(hoje, -(Number(periodo) - 1)));
    const noPeriodo = movimentos.filter((m) => {
        const d = diaDe(new Date(m.data));
        return d >= inicio && d <= fim;
    });

    const totais = new Map<string, Record<Criterio, number>>(series.map((s) => [s.id, { receita: 0, ingressos: 0, comissao: 0, cortesias: 0, metas: 0 }]));
    for (const m of noPeriodo) {
        const t = totais.get(m.serie);
        if (t) for (const c of CRITERIOS) t[c.id] += m[c.id];
    }
    const ranking = [...series].sort((a, b) => totais.get(b.id)![criterio] - totais.get(a.id)![criterio] || a.nome.localeCompare(b.nome, "pt-BR"));
    const marcados = (escolha ?? ranking.filter((s) => totais.get(s.id)![criterio] > 0).map((s) => s.id)).filter((id) => totais.has(id)).slice(0, MAXIMO);

    // A cor acompanha a pessoa, não a posição: mudar período ou critério não repinta quem já estava.
    const [cores, setCores] = useState<Record<string, number>>({});
    const atribuidas: Record<string, number> = {};
    for (const id of marcados) if (id in cores) atribuidas[id] = cores[id];
    for (const id of marcados) if (!(id in atribuidas)) atribuidas[id] = CORES.findIndex((_, i) => !Object.values(atribuidas).includes(i));
    if (marcados.some((id) => cores[id] !== atribuidas[id])) setCores({ ...cores, ...atribuidas });

    const dias: string[] = [];
    for (let d = inicio; d <= fim && dias.length < 400; d = somarDias(d, 1)) dias.push(d);
    const porSemana = dias.length > 45;
    const passo = porSemana ? 7 : 1;
    const grupos: { chave: string; dias: string[] }[] = [];
    for (let i = 0; i < dias.length; i += passo) grupos.push({ chave: dias[i], dias: dias.slice(i, i + passo) });
    const grupoDo = new Map(grupos.flatMap((g) => g.dias.map((d) => [d, g.chave] as const)));

    const dados = grupos.map((g) => ({ chave: g.chave, total: 0, demais: 0, ...Object.fromEntries(marcados.map((id) => [id, 0])) }) as Record<string, number | string>);
    const posicao = new Map(grupos.map((g, i) => [g.chave, i]));
    for (const m of noPeriodo) {
        const linha = dados[posicao.get(grupoDo.get(diaDe(new Date(m.data)))!)!];
        const campo = marcados.includes(m.serie) ? m.serie : "demais";
        linha[campo] = (linha[campo] as number) + m[criterio];
        linha.total = (linha.total as number) + m[criterio];
    }
    const temDemais = dados.some((l) => (l.demais as number) > 0);
    const total = dados.reduce((s, l) => s + (l.total as number), 0);

    const visiveis = useMemo(
        () => anotacoes.filter((a) => a.escopo === escopo && (!eventoId || !a.eventoId || a.eventoId === eventoId)).sort((a, b) => a.data.localeCompare(b.data)),
        [anotacoes, escopo, eventoId],
    );
    const naTela = visiveis.filter((a) => grupoDo.has(a.data));
    // Publicações do período, cada uma com a sua letra (as anotações usam número).
    const publicadas = publicacoes
        .map((p) => ({ ...p, dia: diaDe(new Date(p.data)) }))
        .filter((p) => grupoDo.has(p.dia))
        .sort((a, b) => a.data.localeCompare(b.data))
        .map((p, i) => ({ ...p, letra: letra(i) }));
    const marcasDePublicacao = [...new Set(publicadas.map((p) => grupoDo.get(p.dia)!))].map((chave) => ({ chave, itens: publicadas.filter((p) => grupoDo.get(p.dia) === chave) }));

    const anotar = (data: string) => setEdicao({ id: crypto.randomUUID(), escopo, eventoId, data, motivo: MOTIVOS[0], texto: "" });
    const alternar = (id: string, v: boolean) => setEscolha(v ? [...marcados, id].slice(-MAXIMO) : marcados.filter((x) => x !== id));
    const rotuloDoGrupo = (chave: string) => {
        const g = grupos[posicao.get(chave)!];
        return g.dias.length > 1 ? `${curta(chave)} a ${curta(g.dias[g.dias.length - 1])}` : curta(chave);
    };
    const nomes = new Map(series.map((s) => [s.id, s.nome]));

    return (
        <section aria-label="Linha do tempo de vendas" className={`flex min-w-0 flex-col gap-4 rounded-2xl bg-primary p-4 ring-1 ring-secondary md:p-6 ${VARIAVEIS}`}>
            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div>
                    <h2 className="text-lg font-semibold text-primary">Linha do tempo de vendas</h2>
                    <p className="text-sm text-tertiary">
                        {CRITERIOS.find((c) => c.id === criterio)!.label} por {porSemana ? "semana" : "dia"}: {formatar(criterio, total)} no período. Toque numa barra para anotar o que aconteceu.
                    </p>
                </div>
                <Button size="sm" color="secondary" iconLeading={Plus} onClick={() => anotar(fim)} className="self-start">
                    Anotar
                </Button>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                {!periodoDaPagina && <div className="sm:w-44">
                    <Select size="sm" aria-label="Período" selectedKey={periodo} onSelectionChange={(k) => k && setPeriodo(String(k))} items={PERIODOS}>
                        {(i) => <Select.Item id={i.id}>{i.label}</Select.Item>}
                    </Select>
                </div>}
                {!periodoDaPagina && periodo === "datas" && (
                    <div className="flex items-center gap-2">
                        <Input size="sm" type="date" aria-label="De" value={de} onChange={(v) => v && v <= ate && setDe(v)} />
                        <span className="text-sm text-tertiary">a</span>
                        <Input size="sm" type="date" aria-label="Até" value={ate} onChange={(v) => v && v >= de && setAte(v)} />
                    </div>
                )}
                <div className="sm:w-36">
                    <Select size="sm" aria-label="Formato do gráfico" selectedKey={formato} onSelectionChange={(k) => k && setFormato(String(k) as "barras" | "linhas")} items={[{ id: "barras", label: "Barras" }, { id: "linhas", label: "Linhas" }]}>
                        {(i) => <Select.Item id={i.id}>{i.label}</Select.Item>}
                    </Select>
                </div>
                <div className="sm:w-44">
                    <Select
                        size="sm"
                        aria-label="Critério"
                        selectedKey={criterio}
                        onSelectionChange={(k) => {
                            if (!k) return;
                            setCriterio(String(k) as Criterio);
                            setEscolha(null);
                        }}
                        items={CRITERIOS}
                    >
                        {(i) => <Select.Item id={i.id}>{i.label}</Select.Item>}
                    </Select>
                </div>
            </div>

            {/* Sem vendas no período o gráfico ainda aparece se houve publicação, para o dia dela ficar marcado (BAS-75). */}
            {total === 0 && publicadas.length === 0 ? (
                <p className="rounded-xl bg-secondary px-4 py-10 text-center text-sm text-tertiary">Nada em {CRITERIOS.find((c) => c.id === criterio)!.label.toLowerCase()} neste período. {criterio === "metas" ? "As metas são definidas em cada grupo, em Equipe e Comissários." : "Mude o período ou o critério."}</p>
            ) : (
                <div className="h-72 w-full" aria-hidden="true">
                    <ResponsiveContainer width="100%" height="100%">
                        <ComposedChart
                            data={dados}
                            margin={{ top: 20, right: 4, bottom: 0, left: 0 }}
                            onClick={(e) => {
                                const chave = e?.activeLabel;
                                if (chave === undefined) return;
                                const nota = naTela.find((a) => grupoDo.get(a.data) === chave);
                                if (nota) setEdicao(nota);
                                else anotar(String(chave));
                            }}
                            className="cursor-pointer"
                        >
                            <CartesianGrid vertical={false} stroke="var(--color-border-secondary)" />
                            <XAxis dataKey="chave" tickFormatter={curta} tickLine={false} axisLine={false} minTickGap={16} tick={{ fill: "var(--color-text-tertiary)", fontSize: 12 }} />
                            <YAxis
                                width={criterio === "receita" || criterio === "comissao" ? 56 : 32}
                                allowDecimals={false}
                                // Com tudo zerado o eixo precisa de altura, senão as marcas não são desenhadas.
                                domain={total === 0 ? [0, 1] : undefined}
                                tickLine={false}
                                axisLine={false}
                                tick={{ fill: "var(--color-text-tertiary)", fontSize: 12 }}
                                tickFormatter={(v: number) => v.toLocaleString("pt-BR", { notation: "compact" })}
                            />
                            <Tooltip
                                cursor={{ fill: "var(--color-bg-secondary)" }}
                                content={({ active, label }) => {
                                    if (!active || label === undefined) return null;
                                    const l = dados[posicao.get(String(label))!];
                                    if (!l) return null;
                                    const notas = naTela.filter((a) => grupoDo.get(a.data) === label);
                                    const pecas = publicadas.filter((p) => grupoDo.get(p.dia) === label);
                                    return (
                                        <div className="flex max-w-64 flex-col gap-1 rounded-lg bg-primary px-3 py-2 text-xs shadow-lg ring-1 ring-secondary">
                                            <span className="font-semibold text-primary">
                                                {rotuloDoGrupo(String(label))}: {formatar(criterio, l.total as number)}
                                            </span>
                                            {[...marcados, "demais"]
                                                .filter((id) => (l[id] as number) > 0)
                                                .map((id) => (
                                                    <span key={id} className="flex items-center gap-1.5 text-secondary">
                                                        <span className="size-2 shrink-0 rounded-full" style={{ background: id === "demais" ? "var(--s0)" : CORES[atribuidas[id]] }} />
                                                        <span className="min-w-0 flex-1 truncate">{nomes.get(id) ?? "Demais"}</span>
                                                        <span className="tabular-nums">{formatar(criterio, l[id] as number)}</span>
                                                    </span>
                                                ))}
                                            {pecas.map((p) => (
                                                <span key={p.id} className="border-t border-secondary pt-1 text-primary">
                                                    {p.letra}. {tipoDaPublicacao(p)}: {p.titulo}
                                                </span>
                                            ))}
                                            {notas.map((a) => (
                                                <span key={a.id} className="border-t border-secondary pt-1 text-primary">
                                                    {a.motivo}
                                                    {a.texto && `: ${a.texto}`}
                                                </span>
                                            ))}
                                        </div>
                                    );
                                }}
                            />
                            {[...marcados, ...(temDemais ? ["demais"] : [])].map((id) =>
                                formato === "barras" ? (
                                    <Bar key={id} dataKey={id} stackId="v" fill={id === "demais" ? "var(--s0)" : CORES[atribuidas[id]]} stroke="var(--color-bg-primary)" strokeWidth={1} maxBarSize={28} isAnimationActive={false} />
                                ) : (
                                    <Line key={id} dataKey={id} type="linear" stroke={id === "demais" ? "var(--s0)" : CORES[atribuidas[id]]} strokeWidth={2} dot={dados.length <= 15} isAnimationActive={false} />
                                ),
                            )}
                            {marcados.length === 0 && !temDemais && <Bar dataKey="total" fill="transparent" isAnimationActive={false} />}
                            {naTela.map((a, i) => (
                                <ReferenceLine
                                    key={a.id}
                                    x={grupoDo.get(a.data)}
                                    stroke="var(--color-fg-quaternary)"
                                    strokeDasharray="3 3"
                                    label={({ viewBox }: { viewBox?: unknown }) => {
                                        const { x = 0, y = 0 } = (viewBox ?? {}) as { x?: number; y?: number };
                                        return (
                                            <g>
                                                <circle cx={x} cy={y - 10} r={9} fill="var(--color-fg-primary)" />
                                                <text x={x} y={y - 6} textAnchor="middle" fontSize={11} fontWeight={600} fill="var(--color-bg-primary)">
                                                    {i + 1}
                                                </text>
                                            </g>
                                        );
                                    }}
                                />
                            ))}
                            {marcasDePublicacao.map(({ chave, itens }) => (
                                <ReferenceLine
                                    key={`pub-${chave}`}
                                    x={chave}
                                    stroke="var(--color-fg-primary)"
                                    strokeDasharray="3 3"
                                    label={({ viewBox }: { viewBox?: unknown }) => {
                                        const { x = 0, y = 0 } = (viewBox ?? {}) as { x?: number; y?: number };
                                        // Com anotação no mesmo dia, o selo vai para o lado.
                                        const cx = naTela.some((a) => grupoDo.get(a.data) === chave) ? x + 21 : x;
                                        return (
                                            <g
                                                data-publicacao={itens[0].id}
                                                className={itens[0].abrir ? "cursor-pointer" : undefined}
                                                onClick={(e) => {
                                                    if (!itens[0].abrir) return;
                                                    e.stopPropagation();
                                                    itens[0].abrir();
                                                }}
                                            >
                                                <rect x={cx - 10} y={y - 19} width={20} height={18} rx={4} fill="var(--color-fg-primary)" />
                                                <text x={cx} y={y - 6} textAnchor="middle" fontSize={11} fontWeight={600} fill="var(--color-bg-primary)">
                                                    {itens.length > 1 ? `${itens[0].letra}+` : itens[0].letra}
                                                </text>
                                            </g>
                                        );
                                    }}
                                />
                            ))}
                        </ComposedChart>
                    </ResponsiveContainer>
                </div>
            )}

            <table className="sr-only">
                <caption>
                    {CRITERIOS.find((c) => c.id === criterio)!.label} por {porSemana ? "semana" : "dia"}
                </caption>
                <tbody>
                    {dados
                        .filter((l) => (l.total as number) > 0)
                        .map((l) => (
                            <tr key={String(l.chave)}>
                                <th scope="row">{rotuloDoGrupo(String(l.chave))}</th>
                                <td>{formatar(criterio, l.total as number)}</td>
                            </tr>
                        ))}
                </tbody>
            </table>

            {publicadas.length + naTela.length > 0 && (
                <div className="flex flex-col gap-3">
                    <Button
                        size="sm"
                        color="secondary"
                        aria-expanded={listaAberta}
                        aria-controls={idDaLista}
                        iconTrailing={<ChevronDown data-icon aria-hidden="true" className={listaAberta ? "rotate-180" : undefined} />}
                        onClick={() => setListaAberta((v) => !v)}
                        className="self-start"
                    >
                        Anotações do período ({publicadas.length + naTela.length})
                    </Button>
                    <div id={idDaLista} hidden={!listaAberta} className={listaAberta ? "flex flex-col gap-4" : undefined}>
                    {publicadas.length > 0 && (
                        <ol aria-label="Publicado para a rede no período" className="flex max-h-72 flex-col overflow-y-auto divide-y divide-secondary rounded-xl ring-1 ring-secondary">
                            {publicadas.map((p) => (
                                <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5">
                                    <span className="flex size-5 shrink-0 items-center justify-center rounded bg-primary-solid text-xs font-semibold text-white">{p.letra}</span>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-sm font-medium text-primary">
                                            {curta(p.dia)}, {tipoDaPublicacao(p).toLowerCase()} publicado
                                        </p>
                                        <p className="text-sm break-words text-tertiary">
                                            {p.titulo}
                                            {p.evento && `, ${p.evento}`}
                                            {p.foraDoAr && " (fora do ar)"}
                                        </p>
                                    </div>
                                    {p.abrir && (
                                        <Button size="sm" color="link-color" onClick={p.abrir}>
                                            Ver {tipoDaPublicacao(p).toLowerCase()}
                                        </Button>
                                    )}
                                </li>
                            ))}
                        </ol>
                    )}

                    {naTela.length > 0 && (
                        <ol aria-label="Anotações do período" className="flex flex-col divide-y divide-secondary rounded-xl ring-1 ring-secondary">
                            {naTela.map((a, i) => (
                                <li key={a.id} className="flex items-start gap-3 px-3 py-2.5">
                                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary-solid text-xs font-semibold text-white tabular-nums">{i + 1}</span>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-sm font-medium text-primary">
                                            {curta(a.data)}, {a.motivo.toLowerCase()}
                                        </p>
                                        {a.texto && <p className="text-sm break-words text-tertiary">{a.texto}</p>}
                                        {publicacoes.some((p) => p.id === a.materialId) && <p className="text-sm break-words text-tertiary">Sobre: {publicacoes.find((p) => p.id === a.materialId)!.titulo}</p>}
                                    </div>
                                    <ButtonUtility size="xs" color="tertiary" icon={Edit03} tooltip="Editar anotação" onClick={() => setEdicao(a)} />
                                    <ButtonUtility size="xs" color="tertiary" icon={Trash01} tooltip="Apagar anotação" onClick={() => apagarAnotacao(a.id)} />
                                </li>
                            ))}
                        </ol>
                    )}
                    </div>
                </div>
            )}

            <div className="flex flex-col">
                <p className="pb-2 text-sm text-tertiary">
                    Ranking por {CRITERIOS.find((c) => c.id === criterio)!.label.toLowerCase()}. Marque até {MAXIMO} para ver no gráfico.
                </p>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-secondary text-left text-xs text-tertiary">
                                <th scope="col" className="py-2 pr-3 font-medium">
                                    {rotuloDaSerie}
                                </th>
                                {CRITERIOS.map((c) => (
                                    <th key={c.id} scope="col" className={`py-2 pl-3 text-right font-medium whitespace-nowrap ${c.id === criterio ? "text-primary" : "hidden lg:table-cell"}`}>
                                        {c.label}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-secondary">
                            {ranking.map((s) => {
                                const marcado = marcados.includes(s.id);
                                return (
                                    <tr key={s.id}>
                                        <td className="py-2 pr-3">
                                            <span className="flex items-center gap-2">
                                                <Checkbox aria-label={`Ver ${s.nome} no gráfico`} isSelected={marcado} isDisabled={!marcado && marcados.length >= MAXIMO} onChange={(v) => alternar(s.id, v)} />
                                                <span className="size-2.5 shrink-0 rounded-full" style={{ background: marcado ? CORES[atribuidas[s.id]] : "var(--s0)" }} />
                                                <span className="font-medium text-primary">{s.nome}</span>
                                            </span>
                                        </td>
                                        {CRITERIOS.map((c) => (
                                            <td key={c.id} className={`py-2 pl-3 text-right whitespace-nowrap tabular-nums ${c.id === criterio ? "font-medium text-primary" : "hidden text-tertiary lg:table-cell"}`}>
                                                {formatar(c.id, totais.get(s.id)![c.id])}
                                            </td>
                                        ))}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {edicao && <ModalDeAnotacao publicacoes={publicacoes} inicial={edicao} existe={visiveis.some((a) => a.id === edicao.id)} onFechar={() => setEdicao(null)} />}
        </section>
    );
}

function ModalDeAnotacao({ inicial, existe, onFechar, publicacoes }: { inicial: Anotacao; existe: boolean; onFechar: () => void; publicacoes: Publicacao[] }) {
    const [a, setA] = useState(inicial);
    const [tentou, setTentou] = useState(false);
    const semTexto = a.motivo === "Outro" && !a.texto.trim();
    const salvar = () => {
        if (!a.data || semTexto) return setTentou(true);
        salvarAnotacao({ ...a, texto: a.texto.trim() });
        onFechar();
    };
    return (
        <ModalOverlay isOpen onOpenChange={(v) => !v && onFechar()} isDismissable>
            <Modal className="sm:max-w-[440px]">
                <Dialog aria-label={existe ? "Editar anotação" : "Nova anotação"}>
                    <div className="flex w-full flex-col gap-5 rounded-2xl bg-primary p-6 shadow-xl ring-1 ring-border-secondary">
                        <div className="flex flex-col gap-1">
                            <h2 className="text-lg font-semibold text-primary">{existe ? "Editar anotação" : "O que aconteceu?"}</h2>
                            <p className="text-sm text-tertiary">A anotação marca o dia no gráfico, para explicar um pico ou uma queda.</p>
                        </div>
                        <Input label="Dia" type="date" isRequired value={a.data} onChange={(data) => setA({ ...a, data })} isInvalid={tentou && !a.data} />
                        <Select label="Motivo" selectedKey={a.motivo} onSelectionChange={(k) => k && setA({ ...a, motivo: String(k) })} items={MOTIVOS.map((m) => ({ id: m, label: m }))}>
                            {(i) => <Select.Item id={i.id}>{i.label}</Select.Item>}
                        </Select>
                        {publicacoes.length > 0 && (
                            <Select
                                label="Material ou comunicado (opcional)"
                                selectedKey={a.materialId ?? "nenhum"}
                                onSelectionChange={(k) => k && setA({ ...a, materialId: k === "nenhum" ? undefined : String(k) })}
                                items={[{ id: "nenhum", label: "Nenhum" }, ...publicacoes.map((p) => ({ id: p.id, label: `${p.titulo}, ${curta(diaDe(new Date(p.data)))}` }))]}
                            >
                                {(i) => <Select.Item id={i.id}>{i.label}</Select.Item>}
                            </Select>
                        )}
                        <TextArea
                            label={a.motivo === "Outro" ? "Descrição" : "Detalhe (opcional)"}
                            placeholder="Ex.: 2º lote abriu ao meio-dia"
                            rows={3}
                            value={a.texto}
                            onChange={(texto) => setA({ ...a, texto })}
                            isInvalid={tentou && semTexto}
                            hint={tentou && semTexto ? "Descreva o que aconteceu." : undefined}
                        />
                        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                            <Button size="md" color="secondary" onClick={onFechar}>
                                Cancelar
                            </Button>
                            <Button size="md" onClick={salvar}>
                                Salvar anotação
                            </Button>
                        </div>
                    </div>
                </Dialog>
            </Modal>
        </ModalOverlay>
    );
}
