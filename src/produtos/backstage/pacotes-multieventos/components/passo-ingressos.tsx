import { useMemo, useState, type ReactNode } from "react";
import { diaDoJogo, ingressoDoJogo, ingressosDoJogo, jogoDoPacote, setorDoEstadio, type IngressoDoJogo } from "@/plataforma";
import { CheckboxSelect } from "../../components/CheckboxSelect";

/*
 * Passo Ingressos do assistente (PMV-20 a PMV-24): só o título e três filtros lado a lado, Setor,
 * Ingresso e Jogo. O pacote leva exatamente os ingressos que os filtros encontram, sem marcar nem
 * desmarcar à mão (ex.: Arquibancada Norte + Inteira = esse ingresso em todos os jogos). Filtro vazio
 * vale "todos". O filtro Jogo também define os jogos do pacote (o passo Jogos saiu). Dentro de um filtro vale qualquer um dos escolhidos; entre filtros, todos juntos.
 */

const T = {
    titulo: "Quais ingressos entram?",
    setor: "Setor",
    setorTodos: "Todos os setores",
    setoresVarios: (n: number) => `${n} setores`,
    ingresso: "Ingresso",
    ingressoTodos: "Todos os ingressos",
    ingressosVarios: (n: number) => `${n} ingressos`,
    jogo: "Jogo",
    jogoTodos: "Todos os jogos",
    jogosVarios: (n: number) => `${n} jogos`,
};

const nomeDoSetor = (id: string) => setorDoEstadio(id)?.nome ?? id;

/** Filtro que reproduz uma seleção: os valores usados, ou vazio ("todos") quando usa todas as opções. */
const filtroDe = (usados: string[], todas: string[]) => {
    const s = new Set(usados);
    return s.size === 0 || todas.every((x) => s.has(x)) ? new Set<string>() : s;
};

export function PassoIngressos({
    jogos,
    marcados,
    onDefinir,
    erro,
}: {
    jogos: string[];
    marcados: string[];
    /** Ingressos do pacote (os que os filtros encontram) e os jogos escolhidos no filtro Jogo (vazio = todos). */
    onDefinir: (ids: string[], jogosEscolhidos: string[]) => void;
    erro?: ReactNode;
}) {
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

    // Ao abrir (ou editar), os filtros partem dos ingressos que o pacote já tem.
    const [inicial] = useState(() => {
        const itens = marcados.map(ingressoDoJogo).filter((x): x is IngressoDoJogo => !!x);
        return {
            setores: filtroDe(
                itens.map((x) => x.setorId),
                opcoesDeSetor.map((o) => o.id),
            ),
            tipos: filtroDe(
                itens.map((x) => x.nome),
                opcoesDeIngresso.map((o) => o.id),
            ),
            jogos: filtroDe(
                itens.map((x) => x.jogoId),
                jogos,
            ),
        };
    });
    const [setores, setSetores] = useState<Set<string>>(inicial.setores);
    const [tipos, setTipos] = useState<Set<string>>(inicial.tipos);
    const [jogosFiltro, setJogosFiltro] = useState<Set<string>>(inicial.jogos);

    const encontrar = (s: Set<string>, t: Set<string>, j: Set<string>) =>
        todosDosJogos.filter((x) => (!s.size || s.has(x.setorId)) && (!t.size || t.has(x.nome)) && (!j.size || j.has(x.jogoId))).map((x) => x.id);


    return (
        <section className="flex min-w-0 flex-col gap-4 rounded-2xl bg-primary p-5 ring-1 ring-secondary md:p-6">
            <h3 className="text-md font-semibold text-primary">{T.titulo}</h3>
            <div className="grid gap-3 md:grid-cols-3">
                <CheckboxSelect
                    label={T.setor}
                    placeholder={T.setorTodos}
                    options={opcoesDeSetor}
                    selected={setores}
                    onChange={(s) => {
                        setSetores(s);
                        onDefinir(encontrar(s, tipos, jogosFiltro), [...jogosFiltro]);
                    }}
                    resumoDeVarios={T.setoresVarios}
                />
                <CheckboxSelect
                    label={T.ingresso}
                    placeholder={T.ingressoTodos}
                    options={opcoesDeIngresso}
                    selected={tipos}
                    onChange={(t) => {
                        setTipos(t);
                        onDefinir(encontrar(setores, t, jogosFiltro), [...jogosFiltro]);
                    }}
                    resumoDeVarios={T.ingressosVarios}
                />
                <CheckboxSelect
                    label={T.jogo}
                    placeholder={T.jogoTodos}
                    options={opcoesDeJogo}
                    selected={jogosFiltro}
                    onChange={(j) => {
                        setJogosFiltro(j);
                        onDefinir(encontrar(setores, tipos, j), [...j]);
                    }}
                    resumoDeVarios={T.jogosVarios}
                />
            </div>
            {erro}
        </section>
    );
}
