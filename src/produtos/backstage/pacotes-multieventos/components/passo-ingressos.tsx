import { useMemo, useState, type ReactNode } from "react";
import { ChevronRight, SearchLg, XClose } from "@untitledui/icons";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import {
    brl as brlComCentavos,
    diaDoJogo,
    ingressoDoJogo,
    ingressosDoJogo,
    jogoDoPacote,
    PUBLICOS_DO_PACOTE,
    setorDoEstadio,
    situacaoDoIngresso,
    type EstadoDosPacotes,
    type IngressoDoJogo,
} from "@/plataforma";
import { Surgir } from "@/components/foundations/transicao";
import { cx } from "@/utils/cx";
import { Aviso } from "./aviso";

/*
 * Passo Ingressos do assistente (PMV-21 a PMV-24): uma busca só, por ingresso, setor ou jogo; os
 * resultados aparecem já abertos, com o termo destacado; "Marcar os N resultados" marca tudo o que
 * a busca achou. Árvore jogo › setor › ingresso com marcação parcial. Ao lado, o resumo dos
 * selecionados por setor e tipo ("em todos os N jogos"), com os avisos de jogo sem ingresso (que
 * busca o jogo ao clicar) e de mistura de públicos.
 */

const T = {
    titulo: "Quais ingressos entram?",
    subtitulo: "Marque o setor inteiro ou só alguns ingressos, em cada jogo.",
    buscar: "Buscar",
    buscarPlaceholder: "Ingresso, setor ou jogo. Ex.: Inteira, Gold, Sertão",
    encontrados: (n: number, marcados: number) => `${n} ingressos encontrados, ${marcados} marcados`,
    muitos: "Muitos resultados: abra um jogo para conferir.",
    marcarResultados: (n: number) => `Marcar os ${n} resultados`,
    desmarcarResultados: "Desmarcar resultados",
    limparBusca: "Limpar busca",
    semBusca: (n: number) => `${n} jogos. Abra um jogo ou busque para marcar.`,
    nada: (q: string) => `Nada encontrado para "${q}". Busque pelo nome do ingresso (Inteira, Meia-entrada, Sócio Ouro), do setor ou do adversário.`,
    marcadosNoJogo: (n: number) => (n ? `${n} marcados` : "nenhum marcado"),
    abrirJogo: (nome: string) => `Abrir ${nome}`,
    fecharJogo: (nome: string) => `Fechar ${nome}`,
    marcarJogo: (nome: string, busca: boolean) => `Marcar ${busca ? "resultados" : "todos"} de ${nome}`,
    marcarSetor: (setor: string, jogo: string) => `Marcar setor ${setor} em ${jogo}`,
    cadeira: "cadeira marcada",
    categoria: "Categoria {c}",
    selecionados: "Selecionados",
    contagem: (ingressos: number, comIngresso: number, jogos: number) => `${ingressos} ingressos em ${comIngresso} de ${jogos} jogos`,
    emTodos: (n: number) => `em todos os ${n} jogos`,
    emAlguns: (n: number, total: number) => `em ${n} de ${total} jogos`,
    tirar: (nome: string) => `Tirar ${nome}`,
    nadaMarcado: 'Nada marcado ainda. Busque "Inteira" e clique em "Marcar os resultados".',
    semIngresso: (n: number) => (n === 1 ? "1 jogo sem ingresso" : `${n} jogos sem ingresso`),
    semIngressoDica: "Clique no jogo para buscar os ingressos dele.",
    mistura: "Mistura de públicos",
    misturaDica: (publicos: string) => `${publicos}. Cada abertura de vendas mostra só os ingressos do seu público. O normal é um pacote por público.`,
};

/** Preço sem ",00" (UI-TXT-002). */
const brl = (v: number) => brlComCentavos(v).replace(/,00$/, "");
/**
 * Escala (UI-LST-001): até este número de ingressos encontrados, os resultados aparecem abertos; acima,
 * cada jogo vem fechado com a contagem, e "Marcar os N resultados" continua marcando tudo de uma vez.
 */
const ABRIR_ATE = 200;

const nomeDoSetor = (id: string) => setorDoEstadio(id)?.nome ?? id;

function Destaque({ texto, termo }: { texto: string; termo: string }): ReactNode {
    const q = termo.trim();
    const i = q ? texto.toLowerCase().indexOf(q.toLowerCase()) : -1;
    if (i < 0) return texto;
    return (
        <>
            {texto.slice(0, i)}
            <mark className="rounded-sm bg-warning-secondary px-0.5 text-primary">{texto.slice(i, i + q.length)}</mark>
            {texto.slice(i + q.length)}
        </>
    );
}

export function PassoIngressos({
    E,
    jogos,
    marcados,
    onMarcar,
    erro,
}: {
    E: EstadoDosPacotes;
    jogos: string[];
    marcados: string[];
    onMarcar: (ids: string[], marcar: boolean) => void;
    erro?: ReactNode;
}) {
    const [busca, setBusca] = useState("");
    const [abertos, setAbertos] = useState<Set<string>>(new Set());
    const q = busca.trim().toLowerCase();
    const sel = useMemo(() => new Set(marcados), [marcados]);

    const encontrados = useMemo(() => {
        const todos = jogos.flatMap(ingressosDoJogo);
        if (!q) return todos;
        return todos.filter((x) => `${x.nome} ${nomeDoSetor(x.setorId)} ${jogoDoPacote(x.jogoId)?.nome}`.toLowerCase().includes(q));
    }, [jogos, q]);
    const porJogo = useMemo(() => {
        const m = new Map<string, Map<string, IngressoDoJogo[]>>();
        encontrados.forEach((x) => {
            const setores = m.get(x.jogoId) ?? new Map<string, IngressoDoJogo[]>();
            setores.set(x.setorId, [...(setores.get(x.setorId) ?? []), x]);
            m.set(x.jogoId, setores);
        });
        return m;
    }, [encontrados]);
    const estado = (lista: IngressoDoJogo[]) => {
        const n = lista.filter((x) => sel.has(x.id)).length;
        return { isSelected: n > 0 && n === lista.length, isIndeterminate: n > 0 && n < lista.length };
    };
    const nMarcados = encontrados.filter((x) => sel.has(x.id)).length;
    const muitos = !!q && encontrados.length > ABRIR_ATE;

    // Resumo: por setor e tipo, em quantos jogos.
    const itens = marcados.map(ingressoDoJogo).filter((x): x is IngressoDoJogo => !!x);
    const grupos = new Map<string, { setorId: string; nome: string; ids: string[]; jogos: Set<string> }>();
    itens.forEach((x) => {
        const k = `${x.setorId}|${x.tipo}`;
        const g = grupos.get(k) ?? { setorId: x.setorId, nome: x.nome, ids: [], jogos: new Set<string>() };
        g.ids.push(x.id);
        g.jogos.add(x.jogoId);
        grupos.set(k, g);
    });
    const semIngresso = jogos.filter((jid) => !itens.some((x) => x.jogoId === jid));
    const publicos = [...new Set(itens.map((x) => x.publico))];

    return (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
            <section className="flex min-w-0 flex-col gap-4 rounded-2xl bg-primary p-5 ring-1 ring-secondary md:p-6">
                <div>
                    <h3 className="text-md font-semibold text-primary">{T.titulo}</h3>
                    <p className="text-sm text-tertiary">{T.subtitulo}</p>
                </div>
                {erro}
                <Input label={T.buscar} icon={SearchLg} placeholder={T.buscarPlaceholder} value={busca} onChange={setBusca} autoComplete="off" />
                <div className="flex flex-col gap-2 text-sm text-tertiary">
                    {q ? (
                        <>
                            <span role="status">
                                {T.encontrados(encontrados.length, nMarcados)}
                                {muitos && ` ${T.muitos}`}
                            </span>
                            <div className="flex flex-wrap items-center gap-2">
                            {encontrados.length > 0 && (
                                <>
                                    <Button size="sm" color="secondary" onClick={() => onMarcar(encontrados.map((x) => x.id), true)}>
                                        {T.marcarResultados(encontrados.length)}
                                    </Button>
                                    <Button size="sm" color="tertiary" onClick={() => onMarcar(encontrados.map((x) => x.id), false)}>
                                        {T.desmarcarResultados}
                                    </Button>
                                </>
                            )}
                            <Button size="sm" color="tertiary" onClick={() => setBusca("")}>
                                {T.limparBusca}
                            </Button>
                            </div>
                        </>
                    ) : (
                        <span>{T.semBusca(jogos.length)}</span>
                    )}
                </div>

                {q && !encontrados.length ? (
                    <p role="status" className="rounded-xl bg-secondary_subtle px-4 py-6 text-center text-sm text-tertiary">
                        {T.nada(busca.trim())}
                    </p>
                ) : (
                    <ul className="flex flex-col gap-2">
                        {jogos
                            .filter((jid) => porJogo.has(jid))
                            .map((jid) => {
                                const j = jogoDoPacote(jid)!;
                                const setores = porJogo.get(jid)!;
                                const todos = [...setores.values()].flat();
                                const aberto = (!!q && !muitos) || abertos.has(jid);
                                const n = todos.filter((x) => sel.has(x.id)).length;
                                return (
                                    <li key={jid} className="overflow-hidden rounded-xl ring-1 ring-secondary">
                                        <div className="flex items-center gap-3 bg-secondary_subtle px-3 py-2.5">
                                            <ButtonUtility
                                                size="xs"
                                                color="tertiary"
                                                icon={ChevronRight}
                                                tooltip={aberto ? T.fecharJogo(j.nome) : T.abrirJogo(j.nome)}
                                                isDisabled={!!q && !muitos}
                                                className={cx("transition-transform", aberto && "rotate-90")}
                                                onClick={() =>
                                                    setAbertos((a) => {
                                                        const b = new Set(a);
                                                        if (b.has(jid)) b.delete(jid);
                                                        else b.add(jid);
                                                        return b;
                                                    })
                                                }
                                            />
                                            <Checkbox aria-label={T.marcarJogo(j.nome, !!q)} {...estado(todos)} onChange={(v) => onMarcar(todos.map((x) => x.id), v)} />
                                            <div className="flex min-w-0 flex-1 flex-col">
                                                <span className="truncate text-sm font-semibold text-primary">
                                                    <Destaque texto={j.nome} termo={q} />
                                                </span>
                                                <span className="text-xs text-tertiary">
                                                    {`${diaDoJogo(j.data)}, ${T.categoria.replace("{c}", j.categoria)}`}
                                                </span>
                                            </div>
                                            <span className={cx("text-xs", n ? "font-semibold text-primary" : "text-tertiary")}>{T.marcadosNoJogo(n)}</span>
                                        </div>
                                        <Surgir visivel={aberto}>
                                            <ul className="divide-y divide-secondary">
                                                {[...setores.entries()].map(([setorId, lista]) => (
                                                    <li key={setorId} className="flex flex-col gap-2 px-4 py-3 pl-12">
                                                        <div className="flex items-center gap-2">
                                                            <Checkbox
                                                                aria-label={T.marcarSetor(nomeDoSetor(setorId), j.nome)}
                                                                {...estado(lista)}
                                                                onChange={(v) => onMarcar(lista.map((x) => x.id), v)}
                                                                label={<Destaque texto={nomeDoSetor(setorId)} termo={q} />}
                                                            />
                                                            {setorDoEstadio(setorId)?.comCadeira && (
                                                                <Badge size="sm" type="pill-color" color="gray">
                                                                    {T.cadeira}
                                                                </Badge>
                                                            )}
                                                        </div>
                                                        <ul className="flex flex-col gap-1.5 pl-7">
                                                            {lista.map((x) => {
                                                                const s = situacaoDoIngresso(E, x);
                                                                return (
                                                                    <li key={x.id} className="flex items-center gap-3">
                                                                        <Checkbox className="min-w-0 flex-1" isSelected={sel.has(x.id)} onChange={(v) => onMarcar([x.id], v)} label={<Destaque texto={x.nome} termo={q} />} />
                                                                        {s.ok ? <span className="text-sm tabular-nums text-tertiary">{brl(s.preco)}</span> : <span className="text-xs text-warning-primary">{s.motivo}</span>}
                                                                    </li>
                                                                );
                                                            })}
                                                        </ul>
                                                    </li>
                                                ))}
                                            </ul>
                                        </Surgir>
                                    </li>
                                );
                            })}
                    </ul>
                )}
            </section>

            <aside aria-label={T.selecionados} className="flex flex-col gap-4 self-start rounded-2xl bg-primary p-5 ring-1 ring-secondary xl:sticky xl:top-6">
                <div>
                    <h3 className="text-md font-semibold text-primary">{T.selecionados}</h3>
                    <p className="text-sm text-tertiary">{T.contagem(itens.length, jogos.length - semIngresso.length, jogos.length)}</p>
                </div>
                {itens.length ? (
                    <ul className="flex flex-col divide-y divide-secondary">
                        {[...grupos.values()]
                            .sort((a, b) => b.ids.length - a.ids.length)
                            .map((g) => {
                                const nome = `${nomeDoSetor(g.setorId)} · ${g.nome}`;
                                return (
                                    <li key={`${g.setorId}${g.nome}`} className="flex items-center gap-2 py-2">
                                        <div className="flex min-w-0 flex-1 flex-col">
                                            <span className="truncate text-sm font-medium text-primary">{nome}</span>
                                            <span className="text-xs text-tertiary">{g.jogos.size === jogos.length ? T.emTodos(g.jogos.size) : T.emAlguns(g.jogos.size, jogos.length)}</span>
                                        </div>
                                        <ButtonUtility size="xs" color="tertiary" icon={XClose} tooltip={T.tirar(nome)} onClick={() => onMarcar(g.ids, false)} />
                                    </li>
                                );
                            })}
                    </ul>
                ) : (
                    <p className="text-sm text-tertiary">{T.nadaMarcado}</p>
                )}
                {itens.length > 0 && semIngresso.length > 0 && (
                    <Aviso tom="alerta" titulo={T.semIngresso(semIngresso.length)}>
                        <p className="mb-1">{T.semIngressoDica}</p>
                        <div className="flex flex-wrap gap-x-2">
                            {semIngresso.map((jid) => (
                                <Button key={jid} color="link-color" size="sm" onClick={() => setBusca(jogoDoPacote(jid)!.adversario)}>
                                    {jogoDoPacote(jid)!.adversario}
                                </Button>
                            ))}
                        </div>
                    </Aviso>
                )}
                {publicos.length > 1 && (
                    <Aviso tom="alerta" titulo={T.mistura}>
                        {T.misturaDica(publicos.map((p) => PUBLICOS_DO_PACOTE[p]).join(" e "))}
                    </Aviso>
                )}
            </aside>
        </div>
    );
}
