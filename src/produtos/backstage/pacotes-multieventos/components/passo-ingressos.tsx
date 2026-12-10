import { useMemo, useState, type ReactNode } from "react";
import { ChevronRight, XClose } from "@untitledui/icons";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Checkbox } from "@/components/base/checkbox/checkbox";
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
import { CheckboxSelect } from "../../components/CheckboxSelect";
import { Aviso } from "./aviso";

/*
 * Passo Ingressos do assistente (PMV-21 a PMV-24): três filtros lado a lado, Setor, Ingresso e Jogo,
 * que se combinam (ex.: Arquibancada Norte + Inteira traz esse ingresso em todos os jogos); os
 * resultados aparecem já abertos; "Marcar os N resultados" marca tudo o que os filtros acharam. Árvore jogo › setor › ingresso com marcação parcial. Ao lado, o resumo dos
 * selecionados por setor e tipo ("em todos os N jogos"), com os avisos de jogo sem ingresso (que
 * filtra o jogo ao clicar) e de mistura de públicos.
 */

const T = {
    titulo: "Quais ingressos entram?",
    subtitulo: "Marque o setor inteiro ou só alguns ingressos, em cada jogo.",
    filtrar: "Filtrar ingressos",
    filtrarDica: "Os filtros se combinam: Arquibancada Norte + Inteira traz esse ingresso em todos os jogos.",
    setor: "Setor",
    setorTodos: "Todos os setores",
    setoresVarios: (n: number) => `${n} setores`,
    ingresso: "Ingresso",
    ingressoTodos: "Todos os ingressos",
    ingressosVarios: (n: number) => `${n} ingressos`,
    jogo: "Jogo",
    jogoTodos: "Todos os jogos",
    jogosVarios: (n: number) => `${n} jogos`,
    encontrados: (n: number, jogos: number, marcados: number) => `${n} ingressos encontrados em ${jogos} ${jogos === 1 ? "jogo" : "jogos"}, ${marcados} marcados`,
    muitos: "Muitos resultados: abra um jogo para conferir.",
    marcarResultados: (n: number) => `Marcar os ${n} resultados`,
    desmarcarResultados: "Desmarcar resultados",
    limparFiltros: "Limpar filtros",
    semFiltro: (n: number) => `${n} jogos`,
    nada: "Nenhum ingresso com essa combinação. Tire um dos filtros ou escolha outro setor ou ingresso.",
    marcadosNoJogo: (n: number) => (n ? `${n} marcados` : "Nenhum marcado"),
    abrirJogo: (nome: string) => `Abrir ${nome}`,
    fecharJogo: (nome: string) => `Fechar ${nome}`,
    marcarJogo: (nome: string, filtrando: boolean) => `Marcar ${filtrando ? "resultados" : "todos"} de ${nome}`,
    marcarSetor: (setor: string, jogo: string) => `Marcar setor ${setor} em ${jogo}`,
    cadeira: "cadeira marcada",
    selecionados: "Selecionados",
    contagem: (ingressos: number, comIngresso: number, jogos: number) => `${ingressos} ingressos em ${comIngresso} de ${jogos} jogos`,
    emTodos: (n: number) => `em todos os ${n} jogos`,
    emAlguns: (n: number, total: number) => `em ${n} de ${total} jogos`,
    tirar: (nome: string) => `Tirar ${nome}`,
    nadaMarcado: "Nada marcado ainda. Use os filtros ou abra um jogo.",
    semIngresso: (n: number) => (n === 1 ? "1 jogo sem ingresso" : `${n} jogos sem ingresso`),
    semIngressoDica: "Clique no jogo para ver os ingressos dele.",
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
    // Filtros (PMV-21): dentro de um filtro vale qualquer um dos marcados; entre filtros, todos juntos.
    const [setores, setSetores] = useState<Set<string>>(new Set());
    const [tipos, setTipos] = useState<Set<string>>(new Set());
    const [jogosFiltro, setJogosFiltro] = useState<Set<string>>(new Set());
    const [abertos, setAbertos] = useState<Set<string>>(new Set());
    const q = setores.size + tipos.size + jogosFiltro.size > 0;
    const sel = useMemo(() => new Set(marcados), [marcados]);
    const limpar = () => {
        setSetores(new Set());
        setTipos(new Set());
        setJogosFiltro(new Set());
    };

    const todosDosJogos = useMemo(() => jogos.flatMap(ingressosDoJogo), [jogos]);
    const opcoesDeSetor = useMemo(() => [...new Set(todosDosJogos.map((x) => x.setorId))].map((id) => ({ id, label: nomeDoSetor(id) })), [todosDosJogos]);
    const opcoesDeIngresso = useMemo(() => [...new Set(todosDosJogos.map((x) => x.nome))].map((n) => ({ id: n, label: n })), [todosDosJogos]);
    const opcoesDeJogo = useMemo(
        () =>
            jogos.map((id) => {
                const j = jogoDoPacote(id)!;
                return { id, label: j.nome, sub: diaDoJogo(j.data) };
            }),
        [jogos],
    );

    const encontrados = useMemo(
        () =>
            todosDosJogos.filter(
                (x) => (!setores.size || setores.has(x.setorId)) && (!tipos.size || tipos.has(x.nome)) && (!jogosFiltro.size || jogosFiltro.has(x.jogoId)),
            ),
        [todosDosJogos, setores, tipos, jogosFiltro],
    );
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
    const muitos = q && encontrados.length > ABRIR_ATE;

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
                <div className="flex flex-col gap-3 border-t border-secondary pt-4">
                    <div>
                        <p className="text-sm font-semibold text-primary">{T.filtrar}</p>
                        <p className="text-sm text-tertiary">{T.filtrarDica}</p>
                    </div>
                    <div className="grid gap-3 md:grid-cols-3">
                        <CheckboxSelect label={T.setor} placeholder={T.setorTodos} options={opcoesDeSetor} selected={setores} onChange={setSetores} resumoDeVarios={T.setoresVarios} />
                        <CheckboxSelect label={T.ingresso} placeholder={T.ingressoTodos} options={opcoesDeIngresso} selected={tipos} onChange={setTipos} resumoDeVarios={T.ingressosVarios} />
                        <CheckboxSelect label={T.jogo} placeholder={T.jogoTodos} options={opcoesDeJogo} selected={jogosFiltro} onChange={setJogosFiltro} resumoDeVarios={T.jogosVarios} />
                    </div>
                </div>
                <div className="flex flex-col gap-2 text-sm text-tertiary">
                    {q ? (
                        <>
                            <span role="status">
                                {T.encontrados(encontrados.length, porJogo.size, nMarcados)}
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
                            <Button size="sm" color="tertiary" onClick={limpar}>
                                {T.limparFiltros}
                            </Button>
                            </div>
                        </>
                    ) : (
                        <span>{T.semFiltro(jogos.length)}</span>
                    )}
                </div>

                {q && !encontrados.length ? (
                    <p role="status" className="rounded-xl bg-secondary_subtle px-4 py-6 text-center text-sm text-tertiary">
                        {T.nada}
                    </p>
                ) : (
                    <ul className="flex flex-col divide-y divide-secondary overflow-hidden rounded-xl ring-1 ring-secondary">
                        {jogos
                            .filter((jid) => porJogo.has(jid))
                            .map((jid) => {
                                const j = jogoDoPacote(jid)!;
                                const setores = porJogo.get(jid)!;
                                const todos = [...setores.values()].flat();
                                const aberto = (q && !muitos) || abertos.has(jid);
                                const n = todos.filter((x) => sel.has(x.id)).length;
                                return (
                                    <li key={jid}>
                                        <div className="flex items-center gap-3 px-3 py-2.5">
                                            <ButtonUtility
                                                size="xs"
                                                color="tertiary"
                                                icon={ChevronRight}
                                                tooltip={aberto ? T.fecharJogo(j.nome) : T.abrirJogo(j.nome)}
                                                isDisabled={q && !muitos}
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
                                            <Checkbox aria-label={T.marcarJogo(j.nome, q)} {...estado(todos)} onChange={(v) => onMarcar(todos.map((x) => x.id), v)} />
                                            <div className="flex min-w-0 flex-1 flex-col">
                                                <span className="truncate text-sm font-semibold text-primary">
                                                    {j.nome}
                                                </span>
                                                <span className="text-xs text-tertiary">
                                                    {diaDoJogo(j.data)}
                                                </span>
                                            </div>
                                            <span className={cx("text-xs", n ? "font-semibold text-primary" : "text-tertiary")}>{T.marcadosNoJogo(n)}</span>
                                        </div>
                                        <Surgir visivel={aberto}>
                                            <ul className="divide-y divide-secondary border-t border-secondary bg-secondary_subtle">
                                                {[...setores.entries()].map(([setorId, lista]) => (
                                                    <li key={setorId} className="flex flex-col gap-2 px-4 py-3 pl-12">
                                                        <div className="flex items-center gap-2">
                                                            <Checkbox
                                                                aria-label={T.marcarSetor(nomeDoSetor(setorId), j.nome)}
                                                                {...estado(lista)}
                                                                onChange={(v) => onMarcar(lista.map((x) => x.id), v)}
                                                                label={nomeDoSetor(setorId)}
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
                                                                        <Checkbox className="min-w-0 flex-1" isSelected={sel.has(x.id)} onChange={(v) => onMarcar([x.id], v)} label={x.nome} />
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
                                <Button key={jid} color="link-color" size="sm" onClick={() => {
                                        limpar();
                                        setJogosFiltro(new Set([jid]));
                                    }}>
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
