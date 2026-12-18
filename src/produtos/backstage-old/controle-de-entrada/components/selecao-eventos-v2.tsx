import { CalendarDate, SearchLg, XClose } from "@untitledui/icons";
import { ButtonGroup, ButtonGroupItem } from "@/components/base/button-group/button-group";
import { Badge } from "@/components/base/badges/badges";
import { CheckboxBase } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import { cx } from "@/utils/cx";
import { chaveSessao, dataEvento, rotuloChipSessao, type EventoV2 } from "../data/entrada-v2";
import { eventosDoPeriodoNova, jaAconteceu, type PeriodoNova } from "../data/entrada-nova";
import { ChipSessao, Vazio } from "./eventos-entrada";

/** Copy do agente de Writing (17/12/2026). */
export const TXT_SELECAO_V2 = {
    titulo: "Quais eventos você vai operar?",
    descricao: "Escolha um ou mais eventos para começar a buscar ingressos.",
    buscaRotulo: "Buscar evento",
    buscaPlaceholder: "Buscar evento pelo nome",
    periodos: [
        { id: "hoje", label: "Hoje" },
        { id: "semana", label: "Próximos 7 dias" },
        { id: "futuros", label: "Futuros" },
    ] as Array<{ id: PeriodoNova; label: string }>,
    contador: (n: number) => (n === 0 ? "Nenhum evento selecionado" : n === 1 ? "1 evento selecionado" : `${n} eventos selecionados`),
    cta: "Iniciar operação",
    limpar: "Limpar seleção",
    jaAconteceu: "Já aconteceu",
    sessoes: (n: number) => (n === 1 ? "1 sessão" : `${n} sessões`),
    todasSessoes: "Todas as sessões",
    vazio: {
        hoje: { titulo: "Nenhum evento hoje", descricao: "Não há sessões marcadas para hoje nesta organização.", acao: { label: "Ver próximos 7 dias", para: "semana" as PeriodoNova } },
        semana: {
            titulo: "Nenhum evento nos próximos 7 dias",
            descricao: "Não há sessões marcadas de amanhã até os próximos 7 dias nesta organização.",
            acao: { label: "Ver eventos futuros", para: "futuros" as PeriodoNova },
        },
        futuros: { titulo: "Nenhum evento futuro", descricao: "Esta organização não tem sessões marcadas a partir de amanhã.", acao: undefined },
        busca: { titulo: "Nenhum evento encontrado", descricao: "Confira o nome ou procure em outro período.", acao: "Limpar busca" },
    },
};

interface Props {
    periodo: PeriodoNova;
    onPeriodo: (p: PeriodoNova) => void;
    busca: string;
    onBusca: (v: string) => void;
    marcados: string[];
    onMarcar: (id: string) => void;
    /** Meia tela "Alterar eventos": nos eventos marcados com mais de uma sessão, os horários viram chips de escolha. */
    sessoes?: string[];
    onSessoes?: (eventoId: string, chaves: string[]) => void;
    /** Eventos marcados que estão fora do período ou da busca continuam à vista, no topo. */
    fixos?: EventoV2[];
}

/**
 * Lista de eventos com caixa de seleção (nada vem marcado). Busca pelo nome ou ID e período por data:
 * Hoje (qualquer horário de hoje), Próximos 7 dias (de amanhã a hoje + 7) e Futuros (todos a partir de amanhã). Cada evento mostra capa, nome, ID, data e sessões.
 */
export function SelecaoEventosV2({ periodo, onPeriodo, busca, onBusca, marcados, onMarcar, sessoes, onSessoes, fixos = [] }: Props) {
    const lista = eventosDoPeriodoNova(periodo, busca);
    const fora = fixos.filter((e) => !lista.some((x) => x.id === e.id));
    const eventos = [...fora, ...lista];
    const vazio = TXT_SELECAO_V2.vazio;
    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center">
                <div className="relative min-w-0 flex-1" onKeyDown={(e) => e.key === "Escape" && busca && (e.preventDefault(), onBusca(""))}>
                    <Input
                        size="md"
                        icon={SearchLg}
                        aria-label={TXT_SELECAO_V2.buscaRotulo}
                        placeholder={TXT_SELECAO_V2.buscaPlaceholder}
                        value={busca}
                        onChange={onBusca}
                        wrapperClassName={cx("dark:bg-secondary", busca && "pr-10")}
                    />
                    {busca && (
                        <button
                            type="button"
                            aria-label="Limpar busca de eventos"
                            onClick={() => onBusca("")}
                            className="absolute top-1/2 right-1 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-fg-quaternary outline-focus-ring hover:bg-primary_hover focus-visible:outline-2"
                        >
                            <XClose className="size-4" aria-hidden="true" />
                        </button>
                    )}
                </div>
                <ButtonGroup
                    aria-label="Período dos eventos"
                    selectedKeys={[periodo]}
                    disallowEmptySelection
                    onSelectionChange={(k) => {
                        const v = [...k][0] as PeriodoNova | undefined;
                        if (v) onPeriodo(v);
                    }}
                    className="w-full shrink-0 md:w-max"
                >
                    {TXT_SELECAO_V2.periodos.map((p) => (
                        <ButtonGroupItem key={p.id} id={p.id} className="flex-1 justify-center md:flex-none">
                            {p.label}
                        </ButtonGroupItem>
                    ))}
                </ButtonGroup>
            </div>

            {eventos.length === 0 ? (
                busca.trim() ? (
                    <Vazio icone={SearchLg} titulo={vazio.busca.titulo} descricao={vazio.busca.descricao} acao={{ label: vazio.busca.acao, onClick: () => onBusca("") }} />
                ) : (
                    <Vazio
                        icone={CalendarDate}
                        titulo={vazio[periodo].titulo}
                        descricao={vazio[periodo].descricao}
                        acao={(() => {
                            const a = vazio[periodo].acao;
                            return a ? { label: a.label, onClick: () => onPeriodo(a.para) } : undefined;
                        })()}
                    />
                )
            ) : (
                <ul className="flex flex-col gap-2" aria-label="Eventos">
                    {eventos.map((e) => (
                        <li key={e.id}>
                            <CardSelecao
                                evento={e}
                                marcado={marcados.includes(e.id)}
                                onMarcar={() => onMarcar(e.id)}
                                sessoes={sessoes}
                                onSessoes={onSessoes}
                            />
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

function CardSelecao({
    evento,
    marcado,
    onMarcar,
    sessoes,
    onSessoes,
}: {
    evento: EventoV2;
    marcado: boolean;
    onMarcar: () => void;
    sessoes?: string[];
    onSessoes?: (eventoId: string, chaves: string[]) => void;
}) {
    const ordenadas = [...evento.sessoes].sort((a, b) => a.inicio.localeCompare(b.inicio));
    const passado = jaAconteceu(evento);
    const escolhidas = (sessoes ?? []).filter((k) => k.startsWith(`${evento.id}:`));
    const comChips = marcado && onSessoes && ordenadas.length > 1;
    const alternarSessao = (chave: string) =>
        onSessoes?.(evento.id, escolhidas.includes(chave) ? escolhidas.filter((k) => k !== chave) : [...escolhidas, chave]);
    return (
        <div
            className={cx(
                "relative flex flex-col gap-3 rounded-xl bg-primary p-3 ring-1 ring-border-secondary ring-inset transition duration-100 ease-linear hover:bg-primary_hover has-[[data-card]:focus-visible]:outline-2 has-[[data-card]:focus-visible]:outline-offset-2 has-[[data-card]:focus-visible]:outline-focus-ring",
                marcado && "bg-secondary ring-2 ring-fg-tertiary hover:bg-secondary",
            )}
        >
            <div className="flex items-center gap-3">
                <CheckboxBase size="md" isSelected={marcado} className="shrink-0" />
                <img src={evento.capa} alt="" className="aspect-[3/4] w-12 shrink-0 rounded-md object-cover" />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <button
                        type="button"
                        data-card
                        role="checkbox"
                        aria-checked={marcado}
                        onClick={onMarcar}
                        aria-label={`${evento.nome}, ID ${evento.id}, ${dataEvento(evento)}${passado ? `, ${TXT_SELECAO_V2.jaAconteceu}` : ""}`}
                        className="cursor-pointer truncate text-left text-sm font-semibold text-primary outline-none after:absolute after:inset-0 after:rounded-xl"
                    >
                        {evento.nome}
                    </button>
                    <span className="truncate text-sm text-tertiary tabular-nums">
                        ID {evento.id} · {dataEvento(evento)}
                    </span>
                </div>
                {passado && (
                    <Badge size="sm" type="pill-color" color="gray" className="shrink-0">
                        {TXT_SELECAO_V2.jaAconteceu}
                    </Badge>
                )}
            </div>
            {/* Alterar eventos: no evento marcado, escolher as sessões (nenhuma escolhida = todas). */}
            {comChips && (
                <div className="relative z-10 flex flex-wrap gap-2 pl-[88px]" role="group" aria-label={`Sessões de ${evento.nome}`}>
                    <ChipSessao ativo={escolhidas.length === 0} onPress={() => onSessoes?.(evento.id, [])}>
                        {TXT_SELECAO_V2.todasSessoes}
                    </ChipSessao>
                    {ordenadas.map((s) => {
                        const chave = chaveSessao(evento.id, s.id);
                        return (
                            <ChipSessao key={s.id} ativo={escolhidas.includes(chave)} onPress={() => alternarSessao(chave)} aria-label={`Sessão de ${rotuloChipSessao(s)}`}>
                                {rotuloChipSessao(s)}
                            </ChipSessao>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
