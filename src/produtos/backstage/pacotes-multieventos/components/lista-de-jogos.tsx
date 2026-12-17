import { useMemo, useState, type ReactNode } from "react";
import { SearchLg } from "@untitledui/icons";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import { Select } from "@/components/base/select/select";
import {
  diaDoJogo,
  horaDoJogo,
  jogoJaAconteceu,
  type JogoDoPacote,
} from "@/plataforma";
import { cx } from "@/utils/cx";

/*
 * Lista de jogos com marcação (Informações e o passo Jogos do assistente): todos começam marcados
 * (PMV-11, PMV-20). Jogo que já aconteceu não marca; jogo travado (usado em pacote, ou com venda pelo
 * pacote) não desmarca, e diz o porquê.
 * Busca por nome e filtro por campeonato: com filtro ativo, "Marcar/Desmarcar" age só nos jogos
 * encontrados; o contador continua mostrando o total do pacote.
 */

const TODOS = "todos";

const T = {
  marcados: (total: number) => `de ${total} jogos marcados`,
  marcarTodos: "Marcar todos",
  desmarcarTodos: "Desmarcar todos",
  marcarEncontrados: "Marcar encontrados",
  desmarcarEncontrados: "Desmarcar encontrados",
  jaAconteceu: "Já aconteceu",
  busca: "Buscar jogo pelo nome",
  buscaPlaceholder: "Buscar jogo pelo nome, ex.: Real Planalto",
  campeonato: "Campeonato",
  todosCampeonatos: "Todos os campeonatos",
  encontrados: (n: number) =>
    n === 1 ? "1 jogo encontrado" : `${n} jogos encontrados`,
  nenhum: "Nenhum jogo encontrado com esse nome ou campeonato.",
  limpar: "Limpar filtros",
};

const normalizar = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

export function ListaDeJogos({
  jogos,
  marcados,
  travados = {},
  onMudar,
  onTodos,
  resumo,
  invalido,
  comFiltros = true,
}: {
  jogos: JogoDoPacote[];
  marcados: string[];
  /** Jogo travado e o motivo (ex.: "Usado em pacote"). */
  travados?: Record<string, string>;
  onMudar: (jogoId: string, marcado: boolean) => void;
  /** Marca ou desmarca de uma vez; `proximos` é a lista final de jogos marcados. */
  onTodos: (marcar: boolean, proximos: string[]) => void;
  /** Linha de resumo (ex.: "vigente até ..."). */
  resumo?: ReactNode;
  invalido?: boolean;
  /** Busca por nome e filtro por campeonato. Fora no assistente do pacote, que já parte dos jogos do pacote multieventos. */
  comFiltros?: boolean;
}) {
  const [busca, setBusca] = useState("");
  const [campeonato, setCampeonato] = useState<string>(TODOS);

  const campeonatos = useMemo(
    () => [...new Set(jogos.map((j) => j.campeonato))].sort(),
    [jogos],
  );
  const termo = normalizar(busca);
  const filtrando = !!termo || campeonato !== TODOS;
  const visiveis = jogos.filter(
    (j) =>
      (campeonato === TODOS || j.campeonato === campeonato) &&
      (!termo || normalizar(j.nome).includes(termo)),
  );

  // O total conta os jogos que dá para marcar e os que já estão no pacote (mesmo que já tenham
  // acontecido): sem isso, editando, aparecia "10 de 9 jogos marcados".
  const total = jogos.filter(
    (j) => !jogoJaAconteceu(j) || marcados.includes(j.id),
  ).length;

  // "Marcar/Desmarcar" age nos jogos visíveis que dá para mudar (nem passados, nem travados).
  const mudaveis = visiveis
    .filter((j) => !jogoJaAconteceu(j) && !travados[j.id])
    .map((j) => j.id);
  const marcar = mudaveis.some((id) => !marcados.includes(id));
  const aplicarTodos = () => {
    const proximos = marcar
      ? [...new Set([...marcados, ...mudaveis])]
      : marcados.filter((id) => !mudaveis.includes(id));
    onTodos(marcar, proximos);
  };
  const rotuloTodos = filtrando
    ? marcar
      ? T.marcarEncontrados
      : T.desmarcarEncontrados
    : marcar
      ? T.marcarTodos
      : T.desmarcarTodos;

  return (
    <div className="flex flex-col gap-3">
      {comFiltros && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <Input
            aria-label={T.busca}
            placeholder={T.buscaPlaceholder}
            icon={SearchLg}
            size="sm"
            value={busca}
            onChange={setBusca}
            className="sm:flex-1"
          />
          {campeonatos.length > 1 && (
            <Select
              aria-label={T.campeonato}
              size="sm"
              className="sm:w-64"
              selectedKey={campeonato}
              onSelectionChange={(k) => setCampeonato(String(k))}
              items={[
                { id: TODOS, label: T.todosCampeonatos },
                ...campeonatos.map((c) => ({ id: c, label: c })),
              ]}
            >
              {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
            </Select>
          )}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="text-sm text-tertiary">
          <span className="font-semibold text-primary">{marcados.length}</span>{" "}
          {T.marcados(total)}
          {resumo}
          {filtrando && <span> · {T.encontrados(visiveis.length)}</span>}
        </span>
        {/* Uma ação por vez (UI-VIS-016): com tudo marcado, só "Desmarcar". */}
        {mudaveis.length > 0 && (
          <Button
            size="sm"
            color="tertiary"
            className="ml-auto"
            onClick={aplicarTodos}
          >
            {rotuloTodos}
          </Button>
        )}
      </div>
      {visiveis.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl px-4 py-8 text-center ring-1 ring-secondary">
          <p className="text-sm text-tertiary">{T.nenhum}</p>
          <Button
            size="sm"
            color="link-color"
            onClick={() => {
              setBusca("");
              setCampeonato(TODOS);
            }}
          >
            {T.limpar}
          </Button>
        </div>
      ) : (
        <ul
          className={cx(
            "divide-y divide-secondary overflow-hidden rounded-xl ring-1",
            invalido ? "ring-error" : "ring-secondary",
          )}
        >
          {visiveis.map((j) => {
            const foi = jogoJaAconteceu(j);
            const motivo = travados[j.id];
            const desabilitado = foi || !!motivo;
            return (
              <li
                key={j.id}
                className={cx(
                  "flex items-center gap-3 px-4 py-3",
                  desabilitado && "bg-secondary_subtle",
                )}
              >
                <Checkbox
                  className="min-w-0 flex-1"
                  isSelected={marcados.includes(j.id)}
                  isDisabled={desabilitado}
                  onChange={(v) => onMudar(j.id, v)}
                  label={j.nome}
                  hint={`${j.campeonato} · ${diaDoJogo(j.data)} às ${horaDoJogo(j.data)}`}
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
      )}
    </div>
  );
}
