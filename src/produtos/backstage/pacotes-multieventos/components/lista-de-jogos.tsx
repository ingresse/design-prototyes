import type { ReactNode } from "react";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { diaDoJogo, horaDoJogo, jogoJaAconteceu, type JogoDoPacote } from "@/plataforma";
import { cx } from "@/utils/cx";

/*
 * Lista de jogos com marcação (Informações e o passo Jogos do assistente): todos começam marcados
 * (PMV-11, PMV-20). Jogo que já aconteceu não marca; jogo travado (usado em pacote, ou com venda pelo
 * pacote) não desmarca, e diz o porquê.
 */

const T = {
    marcados: (total: number) => `de ${total} jogos marcados`,
    marcarTodos: "Marcar todos",
    desmarcarTodos: "Desmarcar todos",
    jaAconteceu: "Já aconteceu",
    categoria: "Categoria {c}",
};

export function ListaDeJogos({
    jogos,
    marcados,
    travados = {},
    onMudar,
    onTodos,
    resumo,
    invalido,
}: {
    jogos: JogoDoPacote[];
    marcados: string[];
    /** Jogo travado e o motivo (ex.: "Usado em pacote"). */
    travados?: Record<string, string>;
    onMudar: (jogoId: string, marcado: boolean) => void;
    onTodos: (marcar: boolean) => void;
    /** Linha de resumo (ex.: "vigente até ..."). */
    resumo?: ReactNode;
    invalido?: boolean;
}) {
    // O total conta os jogos que dá para marcar e os que já estão no pacote (mesmo que já tenham
    // acontecido): sem isso, editando, aparecia "10 de 9 jogos marcados".
    const total = jogos.filter((j) => !jogoJaAconteceu(j) || marcados.includes(j.id)).length;
    return (
        <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-sm text-tertiary">
                    <span className="font-semibold text-primary">{marcados.length}</span> {T.marcados(total)}
                    {resumo}
                </span>
                <div className="ml-auto flex gap-1">
                    <Button size="sm" color="tertiary" onClick={() => onTodos(true)}>
                        {T.marcarTodos}
                    </Button>
                    <Button size="sm" color="tertiary" onClick={() => onTodos(false)}>
                        {T.desmarcarTodos}
                    </Button>
                </div>
            </div>
            <ul className={cx("divide-y divide-secondary overflow-hidden rounded-xl ring-1", invalido ? "ring-error" : "ring-secondary")}>
                {jogos.map((j) => {
                    const foi = jogoJaAconteceu(j);
                    const motivo = travados[j.id];
                    const desabilitado = foi || !!motivo;
                    return (
                        <li key={j.id} className={cx("flex items-center gap-3 px-4 py-3", desabilitado && "bg-secondary_subtle")}>
                            <Checkbox
                                className="min-w-0 flex-1"
                                isSelected={marcados.includes(j.id)}
                                isDisabled={desabilitado}
                                onChange={(v) => onMudar(j.id, v)}
                                label={j.nome}
                                hint={`${diaDoJogo(j.data)} · ${horaDoJogo(j.data)} · ${T.categoria.replace("{c}", j.categoria)}`}
                            />
                            {foi ? (
                                <Badge size="sm" type="pill-color" color="gray">
                                    {T.jaAconteceu}
                                </Badge>
                            ) : motivo ? (
                                <span className="text-xs text-tertiary">{motivo}</span>
                            ) : null}
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
