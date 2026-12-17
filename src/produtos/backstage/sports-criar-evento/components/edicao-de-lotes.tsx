import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ChevronDown, SearchLg, XClose } from "@untitledui/icons";
import { Input } from "@/components/base/input/input";
import { Dialog, Modal, ModalOverlay } from "@/components/application/modals/modal";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { cx } from "@/utils/cx";
import { FORMATO_REAIS, formatarReais } from "../data/campos";
import type { Lote, Rascunho } from "../data/tipos";
import { useVocabulario } from "../data/vocabulario";
import { CampoDataEHora } from "./campo-data-e-hora";
import { CampoNumero, CampoSelect } from "./campos";
import { useFormulario } from "./contexto";

/* ------------------------------------------------------------------ */
/*  v0.84: Editar lotes (edição em massa)                              */
/*  Todos os lotes do evento numa tabela só: modalidade, categoria,    */
/*  lote, preço, quantidade e data limite. Filtros (modalidade,        */
/*  categoria, posição do lote na categoria e "Só os a revisar"),      */
/*  seleção em massa e uma barra que aplica data, preço (definir ou    */
/*  reajustar %) e quantidade aos selecionados. Cada célula também é   */
/*  editável, para as exceções. Salvar mostra o antes → depois.        */
/*  Substitui a revisão lote a lote na tabela (SCE-353 a SCE-358).     */
/* ------------------------------------------------------------------ */

/** Evento para abrir o painel de fora da etapa (ex.: aviso da Revisão). */
export const ABRIR_EDICAO_DE_LOTES = "sports:abrir-edicao-de-lotes";

type Campos = Pick<Lote, "valor" | "vagas" | "dataLimite">;
interface Linha {
    id: string;
    modalidadeId: string;
    categoriaId: string;
    modalidade: string;
    categoria: string;
    lote: string;
    posicao: number;
    revisar: boolean;
    original: Campos;
}

const TODOS = "todos";
const nomeDoLote = (l: Lote, i: number) => l.nome.trim() || `${i + 1}º lote`;
const dataCurta = (iso: string) => {
    if (!iso) return "Sem data";
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? "" : new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(d);
};
const quantidadeTexto = (v: number | null) => (v == null ? "Sem limite" : v.toLocaleString("pt-BR"));

function linhasDe(r: Rascunho, t: ReturnType<typeof useVocabulario>["t"]): Linha[] {
    return r.modalidades.flatMap((m, im) =>
        m.categorias.flatMap((c, ic) =>
            c.lotes.map((l, i) => ({
                id: l.id,
                modalidadeId: m.id,
                categoriaId: c.id,
                modalidade: m.nome.trim() || t.nivel1N(im + 1),
                categoria: c.nome.trim() || `${t.nivel2.um} ${ic + 1}`,
                lote: nomeDoLote(l, i),
                posicao: i + 1,
                revisar: !!l.revisar,
                original: { valor: l.valor, vagas: l.vagas, dataLimite: l.dataLimite },
            })),
        ),
    );
}

export function EdicaoDeLotes({ soRevisarAoAbrir, onFechar }: { soRevisarAoAbrir: boolean; onFechar: () => void }) {
    const { rascunho: r, atualizar } = useFormulario();
    const { t } = useVocabulario();
    const linhas = useMemo(() => linhasDe(r, t), [r, t]);
    const totalARevisar = linhas.filter((l) => l.revisar).length;

    // Cópia de trabalho: só o que mudou, por lote.
    const [mudancas, setMudancas] = useState<Record<string, Partial<Campos>>>({});
    const valorDe = (l: Linha): Campos => ({ ...l.original, ...mudancas[l.id] });
    const mudar = (id: string, m: Partial<Campos>) => setMudancas((x) => ({ ...x, [id]: { ...x[id], ...m } }));

    // Filtros.
    // v0.96 (UI-DS-003): uma busca só, que acha modalidade ou categoria, como em "Categorias vinculadas".
    const [busca, setBusca] = useState("");
    const termo = busca.trim().toLowerCase();
    const [posicao, setPosicao] = useState(TODOS);
    const [soRevisar, setSoRevisar] = useState(soRevisarAoAbrir && totalARevisar > 0);
    const maxPosicao = Math.max(0, ...linhas.map((l) => l.posicao));
    const opcoesPosicao = [{ id: TODOS, label: "Todos os lotes" }, ...Array.from({ length: maxPosicao }, (_, i) => ({ id: String(i + 1), label: `${i + 1}º lote de cada ${t.nivel2.um}` }))];
    const visiveis = linhas.filter(
        (l) =>
            (!termo || l.modalidade.toLowerCase().includes(termo) || l.categoria.toLowerCase().includes(termo)) &&
            (posicao === TODOS || l.posicao === Number(posicao)) &&
            (!soRevisar || l.revisar),
    );

    // Seleção (só conta o que está visível).
    const [selecionados, setSelecionados] = useState<Set<string>>(new Set());
    const [abertoNoCelular, setAbertoNoCelular] = useState<string | null>(null);
    const sel = visiveis.filter((l) => selecionados.has(l.id));
    const todosMarcados = visiveis.length > 0 && sel.length === visiveis.length;
    const alternarTodos = () => setSelecionados(todosMarcados ? new Set() : new Set(visiveis.map((l) => l.id)));
    const alternar = (id: string) => setSelecionados((s) => (s.has(id) ? (s.delete(id), new Set(s)) : new Set(s).add(id)));

    // Barra de ação em massa.
    const [dataEmMassa, setDataEmMassa] = useState("");
    const [modoPreco, setModoPreco] = useState<"definir" | "reajustar">("definir");
    const [precoEmMassa, setPrecoEmMassa] = useState<number | null>(null);
    const [quantidadeEmMassa, setQuantidadeEmMassa] = useState<number | null>(null);
    const [erroEmMassa, setErroEmMassa] = useState<string>();
    // O campo de data guarda a metade preenchida; trocar a chave limpa o campo depois de aplicar.
    const [chaveDaData, setChaveDaData] = useState(0);
    const aplicar = () => {
        if (!dataEmMassa && precoEmMassa == null && quantidadeEmMassa == null) return setErroEmMassa("Preencha a data, o preço ou a quantidade para aplicar");
        if (quantidadeEmMassa != null && quantidadeEmMassa < 1) return setErroEmMassa("A quantidade precisa ser 1 ou mais");
        if (modoPreco === "definir" && precoEmMassa != null && precoEmMassa < 0) return setErroEmMassa(`O preço precisa ser ${formatarReais(0)} ou mais`);
        if (modoPreco === "reajustar" && precoEmMassa != null && precoEmMassa <= -100) return setErroEmMassa("O reajuste precisa ser maior que -100%");
        setErroEmMassa(undefined);
        setMudancas((x) => {
            const n = { ...x };
            for (const l of sel) {
                const atual = { ...l.original, ...n[l.id] };
                const m: Partial<Campos> = {};
                if (dataEmMassa) m.dataLimite = dataEmMassa;
                if (quantidadeEmMassa != null) m.vagas = quantidadeEmMassa;
                if (precoEmMassa != null)
                    m.valor = modoPreco === "definir" ? precoEmMassa : atual.valor == null ? null : Math.round(atual.valor * (1 + precoEmMassa / 100) * 100) / 100;
                n[l.id] = { ...n[l.id], ...m };
            }
            return n;
        });
        toast.success(sel.length === 1 ? "Aplicado a 1 lote. Confira e salve." : `Aplicado a ${sel.length} lotes. Confira e salve.`);
        setDataEmMassa("");
        setChaveDaData((k) => k + 1);
        setPrecoEmMassa(null);
        setQuantidadeEmMassa(null);
    };

    // Erros por linha (no momento da edição).
    const erroDaLinha = (l: Linha) => {
        const v = valorDe(l);
        return {
            valor: v.valor == null || v.valor < 0 ? "Informe o preço" : undefined,
            vagas: v.vagas != null && v.vagas < 1 ? "Use 1 ou mais, ou deixe em branco" : undefined,
        };
    };

    // Antes → depois.
    const alteradas = linhas
        .map((l) => {
            const v = valorDe(l);
            const itens = [
                v.valor !== l.original.valor && { rotulo: "Preço", antes: formatarReais(l.original.valor) || "Vazio", depois: formatarReais(v.valor) || "Vazio" },
                v.vagas !== l.original.vagas && { rotulo: "Quantidade", antes: quantidadeTexto(l.original.vagas), depois: quantidadeTexto(v.vagas) },
                v.dataLimite !== l.original.dataLimite && { rotulo: "Data limite", antes: dataCurta(l.original.dataLimite), depois: dataCurta(v.dataLimite) },
            ].filter((x): x is { rotulo: string; antes: string; depois: string } => !!x);
            return { linha: l, itens };
        })
        .filter((x) => x.itens.length > 0);
    const [confirmando, setConfirmando] = useState(false);
    const [marcarRevisados, setMarcarRevisados] = useState(true);
    const salvar = () => {
        const comErro = linhas.find((l) => Object.values(erroDaLinha(l)).some(Boolean));
        if (comErro) {
            toast.error(`Corrija o ${comErro.lote} de ${comErro.modalidade}, ${comErro.categoria} para salvar`);
            return;
        }
        if (alteradas.length === 0 && totalARevisar === 0) return onFechar();
        setConfirmando(true);
    };
    const confirmar = () => {
        const n = alteradas.length;
        atualizar((a) => ({
            ...a,
            modalidades: a.modalidades.map((m) => ({
                ...m,
                categorias: m.categorias.map((c) => ({
                    ...c,
                    lotes: c.lotes.map((l) => {
                        const mud = mudancas[l.id];
                        const revisado = marcarRevisados && l.revisar;
                        if (!mud && !revisado) return l;
                        return { ...l, ...mud, ...(revisado || (mud && l.revisar) ? { revisar: false, revisado: true } : {}) };
                    }),
                })),
            })),
        }));
        toast.success(n === 0 ? "Lotes marcados como revisados" : n === 1 ? "1 lote salvo" : `${n} lotes salvos`);
        onFechar();
    };

    const cabecalho = "px-3 py-2.5 text-left text-xs font-medium text-tertiary whitespace-nowrap";
    return (
        <>
        {/* v0.96 (UI-NAV-003): no celular, o painel ocupa a tela toda. */}
        <ModalOverlay isOpen isDismissable={false} onOpenChange={(v) => !v && onFechar()} className="max-sm:p-0">
            <Modal className="max-sm:h-dvh max-sm:rounded-none sm:max-w-[min(1200px,calc(100vw-4rem))]">
                <Dialog aria-label="Editar lotes">
                    <div className="flex max-h-[calc(100dvh-4rem)] w-full flex-col overflow-hidden rounded-2xl bg-primary shadow-xl ring-1 ring-secondary max-sm:h-dvh max-sm:max-h-dvh max-sm:rounded-none max-sm:ring-0">
                        {/* Topo */}
                        <div className="flex items-start justify-between gap-4 border-b border-secondary px-6 pt-5 pb-4">
                            <div className="flex flex-col gap-0.5">
                                <h2 className="text-lg font-semibold text-primary">Editar lotes</h2>
                                <p className="text-sm text-tertiary">
                                    Marque os lotes e altere vários de uma vez.
                                </p>
                            </div>
                            <ButtonUtility icon={XClose} color="tertiary" size="sm" tooltip="Fechar sem salvar" onClick={onFechar} />
                        </div>

                        {/* Filtros */}
                        <div className="flex flex-wrap items-end gap-3 border-b border-secondary px-6 py-3">
                            <Input
                                className="w-full sm:w-72"
                                aria-label={`Buscar ${t.nivel1.um} ou ${t.nivel2.um}`}
                                icon={SearchLg}
                                placeholder={`Buscar ${t.nivel1.um} ou ${t.nivel2.um}`}
                                value={busca}
                                onChange={setBusca}
                            />
                            <CampoSelect
                                id="lotes-filtro-posicao"
                                className="w-full sm:w-60"
                                label="Lote"
                                tooltip={`Posição do lote na ${t.nivel2.um}.`}
                                opcoes={opcoesPosicao}
                                valor={posicao}
                                onChange={setPosicao}
                            />
                            {totalARevisar > 0 && (
                                <div className="flex h-10 items-center">
                                    <Checkbox label={`Só os a revisar (${totalARevisar})`} isSelected={soRevisar} onChange={setSoRevisar} />
                                </div>
                            )}
                            <span className="ml-auto flex h-10 items-center text-sm text-tertiary">
                                {visiveis.length === linhas.length ? `${linhas.length} lotes` : `${visiveis.length} de ${linhas.length} lotes`}
                            </span>
                        </div>

                        {/* Tabela */}
                        <div className="min-h-0 flex-1 overflow-y-auto">
                            {visiveis.length === 0 ? (
                                <p className="px-6 py-10 text-center text-sm text-tertiary">Nenhum lote encontrado.</p>
                            ) : (
                                <>
                                {/* v0.96 (UI-MOB-005): no celular, cada lote é uma linha de lista; o toque abre os campos. */}
                                <ul className="flex flex-col divide-y divide-secondary md:hidden">
                                    <li className="flex items-center gap-3 bg-secondary px-4 py-2.5">
                                        <Checkbox
                                            aria-label="Selecionar todos os lotes filtrados"
                                            isSelected={todosMarcados}
                                            isIndeterminate={sel.length > 0 && !todosMarcados}
                                            onChange={alternarTodos}
                                        />
                                        <span className="text-xs font-medium text-tertiary">Selecionar todos</span>
                                    </li>
                                    {visiveis.map((l) => {
                                        const v = valorDe(l);
                                        const e = erroDaLinha(l);
                                        const mudou = !!alteradas.find((a) => a.linha.id === l.id);
                                        const aberto = abertoNoCelular === l.id || !!e.valor || !!e.vagas;
                                        return (
                                            <li key={l.id} className={cx("flex flex-col", selecionados.has(l.id) && "bg-brand-primary/40")}>
                                                <div className="flex items-center gap-3 px-4 py-3">
                                                    <Checkbox aria-label={`Selecionar ${l.lote} de ${l.modalidade}, ${l.categoria}`} isSelected={selecionados.has(l.id)} onChange={() => alternar(l.id)} />
                                                    <button
                                                        type="button"
                                                        aria-expanded={aberto}
                                                        onClick={() => setAbertoNoCelular(aberto ? null : l.id)}
                                                        className="flex min-w-0 flex-1 items-center gap-3 text-left outline-focus-ring focus-visible:outline-2"
                                                    >
                                                        <span className="flex min-w-0 flex-1 flex-col">
                                                            <span className="truncate text-sm font-semibold text-primary">
                                                                {l.modalidade}, {l.categoria}
                                                            </span>
                                                            <span className="flex flex-wrap items-center gap-1.5 text-sm text-tertiary">
                                                                {l.lote}
                                                                {l.revisar && (
                                                                    <Badge type="pill-color" color="warning" size="sm">
                                                                        Revisar
                                                                    </Badge>
                                                                )}
                                                                {mudou && (
                                                                    <Badge type="pill-color" color="brand" size="sm">
                                                                        Alterado
                                                                    </Badge>
                                                                )}
                                                            </span>
                                                        </span>
                                                        <span className="shrink-0 text-sm text-secondary">{v.valor != null ? formatarReais(v.valor) : "a definir"}</span>
                                                        <ChevronDown className={cx("size-4 shrink-0 text-fg-quaternary transition-transform duration-150", aberto && "rotate-180")} aria-hidden="true" />
                                                    </button>
                                                </div>
                                                {aberto && (
                                                    <div className="flex flex-col gap-3 px-4 pb-4 pl-12">
                                                        <CampoNumero
                                                            id={`lotes-m-${l.id}-valor`}
                                                            label="Preço"
                                                            tamanho="sm"
                                                            semSetas
                                                            formato={FORMATO_REAIS}
                                                            placeholder={formatarReais(0)}
                                                            valor={v.valor}
                                                            onChange={(x) => mudar(l.id, { valor: x == null || Number.isNaN(x) ? null : x })}
                                                            erro={e.valor}
                                                        />
                                                        <CampoNumero
                                                            id={`lotes-m-${l.id}-vagas`}
                                                            label="Quantidade"
                                                            tamanho="sm"
                                                            semSetas
                                                            placeholder="Sem limite"
                                                            valor={v.vagas}
                                                            onChange={(x) => mudar(l.id, { vagas: x == null || Number.isNaN(x) ? null : x })}
                                                            erro={e.vagas}
                                                        />
                                                        <CampoDataEHora
                                                            id={`lotes-m-${l.id}-data`}
                                                            label="Data limite"
                                                            compacto
                                                            horaPadrao="23:59"
                                                            valor={v.dataLimite}
                                                            onChange={(x) => mudar(l.id, { dataLimite: x })}
                                                        />
                                                    </div>
                                                )}
                                            </li>
                                        );
                                    })}
                                </ul>
                                <table className="hidden w-full border-collapse text-sm md:table">
                                    <thead className="sticky top-0 z-10 bg-secondary">
                                        <tr>
                                            <th className="w-12 py-2.5 pr-1 pl-6">
                                                <Checkbox
                                                    aria-label="Selecionar todos os lotes filtrados"
                                                    isSelected={todosMarcados}
                                                    isIndeterminate={sel.length > 0 && !todosMarcados}
                                                    onChange={alternarTodos}
                                                />
                                            </th>
                                            <th className={cabecalho}>{t.nivel1.um.charAt(0).toUpperCase() + t.nivel1.um.slice(1)}</th>
                                            <th className={cabecalho}>{t.nivel2.um.charAt(0).toUpperCase() + t.nivel2.um.slice(1)}</th>
                                            <th className={cabecalho}>Lote</th>
                                            <th className={cx(cabecalho, "w-36")}>Preço</th>
                                            <th className={cx(cabecalho, "w-32")}>Quantidade</th>
                                            <th className={cx(cabecalho, "w-72 pr-6")}>Data limite</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {visiveis.map((l) => {
                                            const v = valorDe(l);
                                            const e = erroDaLinha(l);
                                            const mudou = !!alteradas.find((a) => a.linha.id === l.id);
                                            return (
                                                <tr
                                                    key={l.id}
                                                    className={cx("border-b border-secondary align-top", selecionados.has(l.id) && "bg-brand-primary/40", mudou && !selecionados.has(l.id) && "bg-secondary/40")}
                                                >
                                                    <td className="py-3 pr-1 pl-6">
                                                        <div className="flex h-8 items-center">
                                                            <Checkbox aria-label={`Selecionar ${l.lote} de ${l.modalidade}, ${l.categoria}`} isSelected={selecionados.has(l.id)} onChange={() => alternar(l.id)} />
                                                        </div>
                                                    </td>
                                                    <td className="px-3 py-3">
                                                        <span className="flex h-8 items-center text-primary">{l.modalidade}</span>
                                                    </td>
                                                    <td className="px-3 py-3">
                                                        <span className="flex h-8 items-center text-secondary">{l.categoria}</span>
                                                    </td>
                                                    <td className="px-3 py-3">
                                                        <span className="flex h-8 items-center gap-2 text-secondary">
                                                            {l.lote}
                                                            {l.revisar && (
                                                                <Badge type="pill-color" color="warning" size="sm">
                                                                    Revisar
                                                                </Badge>
                                                            )}
                                                            {mudou && (
                                                                <Badge type="pill-color" color="brand" size="sm">
                                                                    Alterado
                                                                </Badge>
                                                            )}
                                                        </span>
                                                    </td>
                                                    <td className="px-3 py-3">
                                                        <CampoNumero
                                                            id={`lotes-${l.id}-valor`}
                                                            label={`Preço do ${l.lote}`}
                                                            ocultarLabel
                                                            tamanho="sm"
                                                            semSetas
                                                            formato={FORMATO_REAIS}
                                                            placeholder={formatarReais(0)}
                                                            valor={v.valor}
                                                            onChange={(x) => mudar(l.id, { valor: x == null || Number.isNaN(x) ? null : x })}
                                                            erro={e.valor}
                                                        />
                                                    </td>
                                                    <td className="px-3 py-3">
                                                        <CampoNumero
                                                            id={`lotes-${l.id}-vagas`}
                                                            label={`Quantidade do ${l.lote}`}
                                                            ocultarLabel
                                                            tamanho="sm"
                                                            semSetas
                                                            placeholder="Sem limite"
                                                            valor={v.vagas}
                                                            onChange={(x) => mudar(l.id, { vagas: x == null || Number.isNaN(x) ? null : x })}
                                                            erro={e.vagas}
                                                        />
                                                    </td>
                                                    <td className="px-3 py-3 pr-6">
                                                        <CampoDataEHora
                                                            id={`lotes-${l.id}-data`}
                                                            label={`Data limite do ${l.lote}`}
                                                            ocultarLabel
                                                            compacto
                                                            horaPadrao="23:59"
                                                            valor={v.dataLimite}
                                                            onChange={(x) => mudar(l.id, { dataLimite: x })}
                                                        />
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                                </>
                            )}
                        </div>

                        {/* Barra de ação em massa: só com lote marcado. */}
                        {sel.length > 0 && (
                            <div className="flex max-h-[55dvh] flex-col gap-2 overflow-y-auto border-t border-brand bg-brand-primary/30 px-4 py-3 sm:max-h-none sm:px-6">
                                <div className="flex flex-wrap items-end gap-3">
                                    <span className="flex h-9 items-center text-sm font-semibold text-primary">
                                        {sel.length === 1 ? "1 lote marcado" : `${sel.length} lotes marcados`}
                                    </span>
                                    <div className="w-full sm:w-72">
                                        <CampoDataEHora key={chaveDaData} id="lotes-massa-data" label="Data limite" compacto horaPadrao="23:59" valor={dataEmMassa} onChange={(x) => (setDataEmMassa(x), setErroEmMassa(undefined))} />
                                    </div>
                                    <CampoSelect
                                        id="lotes-massa-modo-preco"
                                        className="w-44"
                                        label="Preço"
                                        opcoes={[
                                            { id: "definir", label: "Definir valor" },
                                            { id: "reajustar", label: "Reajustar em %" },
                                        ]}
                                        valor={modoPreco}
                                        onChange={(x) => (setModoPreco(x as "definir" | "reajustar"), setPrecoEmMassa(null))}
                                    />
                                    <div className="w-32">
                                        <CampoNumero
                                            id="lotes-massa-preco"
                                            label={modoPreco === "definir" ? "Novo preço" : "Reajuste (%)"}
                                            tooltip={modoPreco === "reajustar" ? "10 aumenta 10%. -5 diminui 5%." : undefined}
                                            tamanho="sm"
                                            semSetas
                                            formato={modoPreco === "definir" ? FORMATO_REAIS : undefined}
                                            placeholder={modoPreco === "definir" ? formatarReais(0) : "Ex.: 10"}
                                            valor={precoEmMassa}
                                            onChange={(x) => (setPrecoEmMassa(x == null || Number.isNaN(x) ? null : x), setErroEmMassa(undefined))}
                                        />
                                    </div>
                                    <div className="w-32">
                                        <CampoNumero
                                            id="lotes-massa-quantidade"
                                            label="Quantidade"
                                            tamanho="sm"
                                            semSetas
                                            placeholder="Não mudar"
                                            valor={quantidadeEmMassa}
                                            onChange={(x) => (setQuantidadeEmMassa(x == null || Number.isNaN(x) ? null : x), setErroEmMassa(undefined))}
                                        />
                                    </div>
                                    <Button size="sm" color="primary" onClick={aplicar} className="mb-0.5">
                                        {sel.length === 1 ? "Aplicar ao lote" : `Aplicar aos ${sel.length}`}
                                    </Button>
                                    <Button size="sm" color="link-gray" onClick={() => setSelecionados(new Set())} className="mb-2">
                                        Desmarcar
                                    </Button>
                                </div>
                                <p className={cx("text-sm", erroEmMassa ? "text-error-primary" : "text-tertiary")}>
                                    {erroEmMassa ?? "Em branco não muda."}
                                </p>
                            </div>
                        )}

                        {/* Rodapé */}
                        <div className="flex items-center justify-end gap-3 border-t border-secondary px-6 py-4">
                            <span className="mr-auto text-sm text-tertiary">
                                {alteradas.length === 0 ? "Nenhuma alteração ainda" : alteradas.length === 1 ? "1 lote alterado" : `${alteradas.length} lotes alterados`}
                            </span>
                            <Button size="md" color="secondary" onClick={onFechar}>
                                Cancelar
                            </Button>
                            <Button size="md" color="primary" onClick={salvar}>
                                Salvar
                            </Button>
                        </div>
                    </div>
                </Dialog>
            </Modal>
        </ModalOverlay>

            {/* Confirmação com antes → depois. */}
            <ModalOverlay isOpen={confirmando} onOpenChange={(v) => !v && setConfirmando(false)} isDismissable>
                <Modal className="sm:max-w-xl">
                    <Dialog aria-label="Confirmar alterações dos lotes">
                        <div className="flex max-h-[80dvh] w-full flex-col gap-5 rounded-2xl bg-primary p-6 shadow-xl ring-1 ring-secondary">
                            <div className="flex flex-col gap-1">
                                <h2 className="text-lg font-semibold text-primary">
                                    {alteradas.length === 0 ? "Marcar lotes como revisados?" : alteradas.length === 1 ? "Salvar 1 lote alterado?" : `Salvar ${alteradas.length} lotes alterados?`}
                                </h2>
                                {alteradas.length > 0 && <p className="text-sm text-tertiary">Confira o que muda antes de salvar.</p>}
                            </div>
                            {alteradas.length > 0 && (
                                <dl className="flex min-h-0 flex-col divide-y divide-secondary overflow-y-auto rounded-xl ring-1 ring-secondary">
                                    {alteradas.map(({ linha, itens }) => (
                                        <div key={linha.id} className="flex flex-col gap-1 px-4 py-3">
                                            <dt className="text-sm font-semibold text-primary">
                                                {linha.modalidade}, {linha.categoria}, {linha.lote}
                                            </dt>
                                            {itens.map((i) => (
                                                <dd key={i.rotulo} className="text-sm text-secondary">
                                                    {i.rotulo}: <span className="text-tertiary line-through">{i.antes}</span> → <span className="font-medium text-primary">{i.depois}</span>
                                                </dd>
                                            ))}
                                        </div>
                                    ))}
                                </dl>
                            )}
                            {totalARevisar > 0 && (
                                <Checkbox
                                    label={totalARevisar === 1 ? "Marcar o lote copiado como revisado" : `Marcar os ${totalARevisar} lotes copiados como revisados`}
                                    
                                    isSelected={marcarRevisados}
                                    onChange={setMarcarRevisados}
                                />
                            )}
                            <div className="grid grid-cols-2 gap-3">
                                <Button size="md" color="secondary" onClick={() => setConfirmando(false)}>
                                    Voltar e editar
                                </Button>
                                <Button size="md" color="primary" onClick={confirmar}>
                                    {alteradas.length === 0 ? "Marcar como revisados" : "Salvar"}
                                </Button>
                            </div>
                        </div>
                    </Dialog>
                </Modal>
            </ModalOverlay>
        </>
    );
}
