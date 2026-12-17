import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import type { Evento, Recorrencia, TarefaDaRecorrencia } from "@/plataforma";
import { cx } from "@/utils/cx";
import { DIAS_NA_TELA, hojeISO, resumirLista, sessoesEntre, somarDias, type ResumoDaSessao, type SessaoRecorrente } from "../data/recorrencia";
import { formatarDiaComSemana, formatarHorario, formatarMes, formatarPorcento } from "../data/textos";
import { CLASSES_DA_COR, corDoEstado, ESTADOS_DA_SESSAO, rotuloDoEstado } from "./estado-da-sessao";

/*
 * Calendário das sessões (REC-01): um mês por vez, calculado só para aquele mês. Mesma anatomia do
 * calendário do DS (cabeçalho com setas e grade de 7 colunas), em Text sm, com o estado de cada sessão
 * na cor do Badge. Numa área estreita, a grade vira a lista dos dias do mês (UI-MOB-005).
 */

const primeiroDoMes = (iso: string) => `${iso.slice(0, 7)}-01`;
const somarMeses = (iso: string, n: number) => {
    const [a, m] = iso.split("-").map(Number);
    const d = new Date(a, m - 1 + n, 1, 12);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
};
const ultimoDoMes = (iso: string) => somarDias(somarMeses(iso, 1), -1);
const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Domingo primeiro, como em DIAS_NA_TELA. */
const colunaDoDia = (iso: string) => new Date(`${iso}T12:00`).getDay();

function ChipDaSessao({ resumo, onAbrir }: { resumo: ResumoDaSessao; onAbrir: (s: SessaoRecorrente) => void }) {
    const { sessao, estado } = resumo;
    const detalhe = estado === "a-venda" || estado === "esgotada" || estado === "realizada" ? formatarPorcento(resumo.ocupacao) : null;
    return (
        <button
            type="button"
            onClick={() => onAbrir(sessao)}
            aria-label={`${formatarDiaComSemana(sessao.dia)}, ${formatarHorario(sessao.inicio, sessao.fim)}. ${rotuloDoEstado(estado)}${detalhe ? `, ${detalhe} vendido` : ""}.`}
            className={cx(
                "flex w-full cursor-pointer items-center justify-between gap-1 rounded-md px-1.5 py-0.5 text-left text-sm ring-1 ring-inset outline-focus-ring transition duration-100 ease-linear hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-1",
                CLASSES_DA_COR[corDoEstado(estado)],
                (resumo.personalizada || resumo.modeloAnterior) && "font-semibold",
            )}
        >
            <span className="tabular-nums">{sessao.inicio.slice(11, 16)}</span>
            {detalhe && <span className="tabular-nums">{detalhe}</span>}
        </button>
    );
}

export function CalendarioDeSessoes({
    evento,
    recorrencia: r,
    agora,
    agoraMs,
    emAndamento,
    indice,
    onAbrir,
}: {
    evento: Evento;
    recorrencia: Recorrencia;
    agora: string;
    agoraMs: number;
    emAndamento: TarefaDaRecorrencia[];
    indice: Map<string, number>;
    onAbrir: (s: SessaoRecorrente) => void;
}) {
    const hoje = hojeISO();
    const limiteInicio = primeiroDoMes(r.inicio);
    const limiteFim = primeiroDoMes(r.fim);
    // Abre no mês de hoje, ou na ponta mais perto se o período ainda não começou ou já terminou.
    const [mes, setMes] = useState(() => {
        const atual = primeiroDoMes(hoje);
        return atual < limiteInicio ? limiteInicio : atual > limiteFim ? limiteFim : atual;
    });
    const fimDoMes = ultimoDoMes(mes);
    // Na lista estreita, o mês de hoje começa em hoje; os dias que passaram ficam a um toque.
    const [comPassados, setComPassados] = useState(false);
    const escondePassados = !comPassados && mes === primeiroDoMes(hoje);

    const porDia = useMemo(() => {
        const m = new Map<string, ResumoDaSessao[]>();
        for (const resumo of resumirLista(evento, sessoesEntre(evento.id, r, mes, fimDoMes), agora, emAndamento, indice, agoraMs)) {
            const lista = m.get(resumo.sessao.dia) ?? [];
            lista.push(resumo);
            m.set(resumo.sessao.dia, lista);
        }
        return m;
    }, [evento, r, mes, fimDoMes, agora, emAndamento, indice, agoraMs]);

    const dias = useMemo(() => {
        const out: string[] = [];
        for (let d = mes; d <= fimDoMes; d = somarDias(d, 1)) out.push(d);
        return out;
    }, [mes, fimDoMes]);
    const vaziosAntes = colunaDoDia(mes);
    const presentes = new Set([...porDia.values()].flat().map((x) => x.estado));
    const legenda = ESTADOS_DA_SESSAO.filter((e) => presentes.has(e.id));

    return (
        <div className="@container flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1">
                    <ButtonUtility size="sm" color="tertiary" icon={ChevronLeft} tooltip="Mês anterior" isDisabled={mes <= limiteInicio} onClick={() => setMes(somarMeses(mes, -1))} />
                    <ButtonUtility size="sm" color="tertiary" icon={ChevronRight} tooltip="Próximo mês" isDisabled={mes >= limiteFim} onClick={() => setMes(somarMeses(mes, 1))} />
                </div>
                <h3 aria-live="polite" className="text-md font-semibold text-primary">
                    {maiuscula(formatarMes(mes))}
                </h3>
                {primeiroDoMes(hoje) !== mes && primeiroDoMes(hoje) >= limiteInicio && primeiroDoMes(hoje) <= limiteFim && (
                    <Button color="secondary" size="sm" onClick={() => setMes(primeiroDoMes(hoje))}>
                        Hoje
                    </Button>
                )}
                {/* Legenda só com os estados que aparecem no mês. */}
                <ul aria-label="Legenda" className="flex flex-wrap items-center gap-x-4 gap-y-1 @min-[40rem]:ml-auto">
                    {legenda.map((e) => (
                        <li key={e.id} className="flex items-center gap-1.5 text-sm text-tertiary">
                            <span aria-hidden="true" className={cx("size-2.5 rounded-full ring-1 ring-inset", CLASSES_DA_COR[e.cor])} />
                            {e.rotulo}
                        </li>
                    ))}
                </ul>
            </div>

            {/* Grade do mês, a partir de 40rem de área. */}
            <div className="hidden overflow-hidden rounded-xl ring-1 ring-secondary @min-[40rem]:block">
                <div aria-hidden="true" className="grid grid-cols-7 border-b border-secondary bg-secondary_subtle">
                    {DIAS_NA_TELA.map((d) => (
                        <span key={d.id} className="px-2 py-2 text-sm font-medium text-tertiary">
                            {d.curto}
                        </span>
                    ))}
                </div>
                <div className="grid grid-cols-7 gap-px bg-border-secondary">
                    {Array.from({ length: vaziosAntes }, (_, i) => (
                        <div key={`v${i}`} className="bg-secondary_subtle" />
                    ))}
                    {dias.map((dia) => {
                        const sessoes = porDia.get(dia) ?? [];
                        const foraDoPeriodo = dia < r.inicio || dia > r.fim;
                        return (
                            <div key={dia} className={cx("flex min-h-24 flex-col gap-1 p-1.5", foraDoPeriodo ? "bg-secondary_subtle" : "bg-primary")}>
                                <span
                                    className={cx(
                                        "flex size-6 items-center justify-center self-start rounded-full text-sm tabular-nums",
                                        dia === hoje ? "bg-brand-solid font-semibold text-white" : foraDoPeriodo ? "text-quaternary" : "text-secondary",
                                    )}
                                >
                                    {Number(dia.slice(8))}
                                </span>
                                {sessoes.map((resumo) => (
                                    <ChipDaSessao key={resumo.sessao.id} resumo={resumo} onAbrir={onAbrir} />
                                ))}
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Área estreita: os dias do mês que têm sessão, um por linha. */}
            {escondePassados && dias.some((d) => d < hoje && porDia.has(d)) && (
                <Button color="link-color" size="sm" className="self-start @min-[40rem]:hidden" onClick={() => setComPassados(true)}>
                    Ver os dias que já passaram
                </Button>
            )}
            <ul className="flex flex-col divide-y divide-secondary overflow-hidden rounded-xl ring-1 ring-secondary @min-[40rem]:hidden">
                {dias
                    .filter((d) => porDia.has(d) && (!escondePassados || d >= hoje))
                    .map((dia) => (
                        <li key={dia} className="flex flex-col gap-2 px-4 py-3">
                            <span className={cx("text-sm font-semibold", dia === hoje ? "text-brand-secondary" : "text-primary")}>
                                {dia === hoje ? `Hoje, ${formatarDiaComSemana(dia)}` : formatarDiaComSemana(dia)}
                            </span>
                            <div className="grid grid-cols-2 gap-2 min-[400px]:grid-cols-3">
                                {porDia.get(dia)!.map((resumo) => (
                                    <ChipDaSessao key={resumo.sessao.id} resumo={resumo} onAbrir={onAbrir} />
                                ))}
                            </div>
                        </li>
                    ))}
                {!dias.some((d) => porDia.has(d) && (!escondePassados || d >= hoje)) && (
                    <li className="px-4 py-6 text-center text-sm text-tertiary">{escondePassados && porDia.size ? "Nenhuma sessão por vir neste mês." : "Nenhuma sessão neste mês."}</li>
                )}
            </ul>
        </div>
    );
}
