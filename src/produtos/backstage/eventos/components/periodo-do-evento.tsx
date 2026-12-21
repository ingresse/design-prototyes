import { useEffect, useRef, useState, type ReactNode } from "react";
import { getLocalTimeZone, parseDate, today, type CalendarDate } from "@internationalized/date";
import type { DateValue, RangeValue } from "react-aria-components";
import { DatePicker as AriaDatePicker, DateRangePicker as AriaDateRangePicker, Dialog as AriaDialog, Group as AriaGroup, Popover as AriaPopover } from "react-aria-components";
import { Calendar as IconeCalendario } from "@untitledui/icons";
import { Calendar } from "@/components/application/date-picker/calendar";
import { RangeCalendar } from "@/components/application/date-picker/range-calendar";
import { Button } from "@/components/base/buttons/button";
// import { Surgir } from "@/components/foundations/transicao";
import { Surgir } from "./movimento";
import { cx } from "@/utils/cx";
import { CampoData, SeletorDeHora } from "../../components/campos-de-data-e-hora";

/*
 * Quando o evento acontece, no jeito de passagem de ida e volta (EVT-88): primeiro o intervalo de
 * dias num calendário de dois meses (o RangeCalendar do DS), depois os horários de início e de fim.
 * Valores em ISO local `AAAA-MM-DDTHH:mm`; com o dia escolhido e o horário ainda não, só `AAAA-MM-DD`
 * (desde 14/12/2026 o início não nasce com 20:00: a pessoa diz o horário, EVT-174).
 * No futebol é um dia só (`umDia`): um calendário de um mês e "Confirmar dia".
 */

/** Distância mínima entre o fim do calendário (com o Aplicar) e a borda de baixo da tela, ou o topo da barra de ações fixa. */
const MARGEM_DA_BORDA = 24;

/** Altura ocupada embaixo por elementos fixos (a barra "Cancelar / Criar evento"): o calendário precisa ficar acima dela. */
function ocupadoEmbaixo() {
    let topo = window.innerHeight;
    for (const el of document.querySelectorAll<HTMLElement>("body *")) {
        const estilo = getComputedStyle(el);
        if (estilo.position !== "fixed" && estilo.position !== "sticky") continue;
        const r = el.getBoundingClientRect();
        // Só faixas que encostam na borda de baixo e ocupam boa parte da largura.
        if (r.height > 0 && r.bottom >= window.innerHeight - 1 && r.width > window.innerWidth / 2 && r.top > window.innerHeight / 2) topo = Math.min(topo, r.top);
    }
    return window.innerHeight - topo;
}
/** Altura do calendário de dois meses com o rodapé, até a primeira abertura medir a real. */
const ALTURA_ESTIMADA = 460;

const dia = (iso: string) => iso.slice(0, 10);
const hora = (iso: string) => iso.slice(11, 16);
const juntar = (d: string, h: string) => (d ? (h ? `${d}T${h}` : d) : "");

/**
 * Fim sugerido: `horas` depois do início (4 h; 2 h no futebol), virando a meia-noite quando precisa
 * (22:00 vira 02:00). Num dia só, fim antes do início termina no dia seguinte (EVT-129, EVT-174).
 */
export function horaFimSugerida(horaInicio: string, horas: number) {
    const [h, m] = horaInicio.split(":").map(Number);
    const minutos = (h * 60 + m + horas * 60) % (24 * 60);
    return `${String(Math.floor(minutos / 60)).padStart(2, "0")}:${String(minutos % 60).padStart(2, "0")}`;
}

const diaSeguinte = (d: string) => {
    const data = new Date(`${d}T12:00`);
    data.setDate(data.getDate() + 1);
    return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}-${String(data.getDate()).padStart(2, "0")}`;
};

/** Um dia só e o fim antes do início: termina no dia seguinte, como nas sessões (EVT-129). */
export const terminaNoDiaSeguinte = (inicio: string, fim: string) => !!inicio && !!fim && dia(inicio) === dia(fim) && !!hora(fim) && hora(fim) < hora(inicio);

/** Fim de verdade do evento: no dia seguinte quando termina depois da meia-noite (EVT-129). */
/**
 * Dica do fim que passa da meia-noite num dia só: diz em que parte do dia seguinte o evento termina
 * (madrugada até 6 h, manhã até 12 h, tarde até 18 h, noite depois).
 */
export const dicaDaVirada = (fim: string) => {
    const h = Number(hora(fim).slice(0, 2));
    const parte = h < 6 ? "na madrugada" : h < 12 ? "na manhã" : h < 18 ? "na tarde" : "na noite";
    return `Termina ${parte} do dia seguinte.`;
};

export const fimEfetivo = (inicio: string, fim: string) => (terminaNoDiaSeguinte(inicio, fim) ? `${diaSeguinte(dia(fim))}T${hora(fim)}` : fim);

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** Data de um dia do calendário: o número vem da célula e o mês e o ano, do rótulo da grade ("novembro de 2026"). */
function dataDaCelula(celula: Element): CalendarDate | null {
    const [mes, , ano] = (celula.closest('[role="grid"]')?.getAttribute("aria-label") ?? "").toLowerCase().split(" ");
    const m = MESES.indexOf(mes) + 1;
    const d = Number(celula.textContent?.trim());
    if (!m || !d || !Number(ano)) return null;
    return parseDate(`${ano}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
}

/**
 * Primeiro dia que o calendário deixa escolher: hoje. Dia passado não se escolhe, porque evento que já aconteceu
 * nasce "realizado" e some do guia (EVT-208). A exceção é o evento que já começa antes de hoje: na edição ele
 * mantém os próprios dias escolhíveis, senão não dá para mexer no fim sem perder o início (é a regra do Backstage,
 * `firstSelectableDay`).
 */
const primeiroDiaEscolhivel = (inicio: string) => {
    const hoje = today(getLocalTimeZone());
    const gravado = inicio ? parseDate(inicio.slice(0, 10)) : null;
    return gravado && gravado.compare(hoje) < 0 ? gravado : hoje;
};

const formatarDia = (d: CalendarDate | string) => {
    const data = typeof d === "string" ? new Date(`${d}T12:00`) : d.toDate(getLocalTimeZone());
    return new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "numeric", month: "short" }).format(data).replace(/\./g, "");
};

interface PeriodoDoEventoProps {
    inicio: string;
    fim: string;
    onChange: (inicio: string, fim: string) => void;
    erroInicio?: string;
    erroFim?: string;
    /** Evento em sessões: sem horário geral, só os das sessões (EVT-98). */
    semHorarios?: boolean;
    /** Depois dos horários: as sessões, no evento em sessões (EVT-98). */
    complemento?: ReactNode;
    /** Aviso antes de aplicar outros dias: o que fica fora deles e sai (ex.: sessões). */
    avisoAoAplicar?: (primeiroDia: string, ultimoDia: string) => string | null;
    /** Um dia só (futebol): calendário de um mês e "Confirmar dia" (EVT-174). */
    umDia?: boolean;
    /** Horas da sugestão de fim: 4, ou 2 no futebol (EVT-174). */
    horasSugeridas?: number;
    /** O fim ainda é a sugestão e acompanha o início. A primeira vez que a pessoa escreve o fim, deixa de ser (EVT-174). */
    fimSegueInicio?: boolean;
    /** A pessoa escreveu o fim: a sugestão para de acontecer neste formulário. */
    onFimAjustado?: () => void;
    /** A abertura dos portões, uma linha antes do Início (21/12/2026, pedido do Victor: "4 etapas"). */
    abertura?: LinhaDosPortoes;
    /** O fechamento dos portões, uma linha depois do Fim. */
    fechamento?: LinhaDosPortoes;
}

/** Uma linha dos portões: o rótulo, o id dele (o campo se rotula por ele) e o campo de hora com o que mais vier. */
export interface LinhaDosPortoes {
    rotulo: string;
    idDoRotulo: string;
    campo: ReactNode;
}

export function PeriodoDoEvento(props: PeriodoDoEventoProps) {
    // Desde 18/12/2026 o campo é sempre início e fim, cada um com a data e a hora lado a lado. O calendário
    // de ida e volta (IntervaloDoEvento) e o de um dia (DiaDoEvento) continuam no arquivo enquanto a decisão
    // não fecha: era `props.umDia ? <DiaDoEvento {...props} /> : <IntervaloDoEvento {...props} />`.
    // Desde 20/12/2026 (EVT-216) as duplas viram linhas Início e Fim ligadas por um traço, com a frase que relê o
    // período embaixo. Era `return <InicioEFim {...props} />;`.
    return <LinhasDoPeriodo {...props} />;
}

/** "sábado, 20 de março", com o ano quando pedido. */
const porExtenso = (d: string, comAno: boolean) =>
    new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", ...(comAno ? { year: "numeric" } : {}) }).format(new Date(`${d}T12:00`));

/**
 * O período relido numa frase, com o dia da semana (EVT-216): é o que confirma que o 20 de março escolhido é mesmo
 * o sábado do show, sem abrir o calendário. O ano só aparece quando não é o corrente, e uma vez só.
 * "Sábado, 20 de março de 2027, das 20:00 às 23:30." ou "De sábado, 20 de março, às 20:00, a domingo, 21 de março,
 * às 04:00." Sem o dia de início, não há o que reler. Com a data de fim escrita e igual à de início, a frase diz a
 * data uma vez só, como na Data única (EVT-217).
 */
export function fraseDoPeriodo(inicio: string, fim: string, umDia: boolean): string | null {
    const [d1, h1, d2, h2] = [dia(inicio), hora(inicio), dia(fim), hora(fim)];
    if (!d1) return null;
    const anoAtual = String(new Date().getFullYear());
    const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
    if (umDia) {
        const base = maiuscula(porExtenso(d1, d1.slice(0, 4) !== anoAtual));
        if (h1 && h2) return `${base}, das ${h1} às ${h2}${terminaNoDiaSeguinte(inicio, fim) ? " do dia seguinte" : ""}.`;
        return h1 ? `${base}, às ${h1}.` : `${base}.`;
    }
    const anoNoFim = !!d2 && d2.slice(0, 4) !== anoAtual;
    const anoNoInicio = d1.slice(0, 4) !== anoAtual && (!d2 || d2.slice(0, 4) !== d1.slice(0, 4));
    const comeco = `${porExtenso(d1, anoNoInicio)}${h1 ? `, às ${h1}` : ""}`;
    // Com o fim antes do início a frase não relê o fim: o erro do Continuar diz o que fazer (EVT-217).
    // Sem o fim na frase, o ano do início não pode ir para ele.
    if (!d2 || (h1 && h2 && `${d2}T${h2}` <= `${d1}T${h1}`) || d2 < d1) return `Começa ${porExtenso(d1, d1.slice(0, 4) !== anoAtual)}${h1 ? `, às ${h1}` : ""}.`;
    // Começo e fim no mesmo dia, uma data só (EVT-217): "Quarta-feira, 23 de dezembro, das 20:00 às 23:00."
    if (d1 === d2) {
        const base = maiuscula(porExtenso(d1, d1.slice(0, 4) !== anoAtual));
        if (h1 && h2) return `${base}, das ${h1} às ${h2}.`;
        return h1 ? `${base}, às ${h1}.` : `${base}.`;
    }
    return `De ${comeco}, a ${porExtenso(d2, anoNoFim)}${h2 ? `, às ${h2}` : ""}.`;
}

/**
 * Início e fim em duas linhas, como no Luma (EVT-216): o rótulo da linha à esquerda, a data e a hora em campos
 * separados, cada um da largura do que cabe nele, e um traço com dois pontos ligando o começo ao fim. Num dia só, o
 * fim tem só a hora, e no lugar da data a linha diz se é no mesmo dia ou no seguinte. No celular o rótulo vai para
 * cima dos campos. Embaixo, a frase que relê o período.
 */
function LinhasDoPeriodo(props: PeriodoDoEventoProps) {
    const { inicio, fim, onChange, erroInicio, erroFim, semHorarios = false, complemento, onFimAjustado, umDia = false, abertura, fechamento } = props;
    const minimo = primeiroDiaEscolhivel(inicio).toString();
    const virada = terminaNoDiaSeguinte(inicio, fim);
    const comPortoes = !!abertura || !!fechamento;
    // const frase = fraseDoPeriodo(inicio, fim, umDia);

    // O dia de início só mexe no fim para não deixá-lo para trás, ou quando o evento é de um dia.
    const mudarDiaDeInicio = (d: string) => {
        const diaDoFim = dia(fim);
        const fimVaiJunto = umDia || (!!diaDoFim && diaDoFim < d);
        onChange(juntar(d, hora(inicio)), fimVaiJunto ? juntar(d, hora(fim)) : fim);
    };
    const mudarHoraDeFim = (h: string) => {
        onFimAjustado?.();
        onChange(inicio, juntar(umDia ? dia(inicio) : dia(fim) || dia(inicio), h));
    };

    return (
        <div className="flex flex-col gap-3">
            {/* 8 px entre o Início e o Fim, dentro do bloco do Quando (20/12/2026, com o Luma de referência); o bloco
                voltou atrás no mesmo dia (pedido do Victor: "volte os campos ao que eram, a faixa etária tá cortada"). Era:
            <div className="flex flex-col gap-2"> */}
            {/* Quatro etapas, quando há portões (21/12/2026, pedido do Victor: "consegue fazer 4 etapas com abertura dos
                portões, início, fim e fechamento dos portões"): os portões entram deslizando antes do Início e depois do
                Fim, ligados pelo mesmo traço. O vão entre as linhas virou espaço de cada linha (era `gap-4` aqui), para o
                traço não sair da linha que desliza, que corta o que passa da borda. */}
            <div className="flex flex-col">
                {/* As quatro no mesmo molde (pedido do Victor no mesmo dia, "ficou horrível", escolhendo "linhas iguais"):
                    rótulo curto, o mesmo ponto e a hora colada no rótulo. Com os portões, a coluna do rótulo cresce até o
                    "Fechamento", deslizando. Antes os portões tinham o rótulo longo no lugar da data, a hora na coluna da
                    hora e um ponto menor (`ponto="portao" larga`). */}
                <Surgir visivel={!!abertura}>
                    {abertura && (
                        <LinhaDoPeriodo rotulo={abertura.rotulo} idDoRotulo={abertura.idDoRotulo} ponto="vazado" abaixo espaco="abaixo" rotuloLargo>
                            {abertura.campo}
                        </LinhaDoPeriodo>
                    )}
                </Surgir>
                <LinhaDoPeriodo rotulo="Início" ponto="cheio" erro={erroInicio} acima={!!abertura} abaixo rotuloLargo={comPortoes}>
                    <CampoData
                        label="Data de início"
                        rotuloOculto
                        valor={dia(inicio)}
                        onChange={mudarDiaDeInicio}
                        minimo={minimo}
                        isInvalid={!!erroInicio && !dia(inicio)}
                        className={LARGURA_DA_DATA}
                    />
                    {!semHorarios && (
                        <SeletorDeHora
                            label="Hora de início"
                            rotuloOculto
                            valor={hora(inicio)}
                            onChange={(h) => onChange(juntar(dia(inicio), h), fim)}
                            isInvalid={!!erroInicio && !!dia(inicio)}
                            className={LARGURA_DA_HORA}
                        />
                    )}
                </LinhaDoPeriodo>
                <LinhaDoPeriodo rotulo="Fim" ponto="vazado" erro={erroFim} espaco="acima" acima abaixo={!!fechamento} rotuloLargo={comPortoes}>
                    {umDia ? (
                        // Num dia só a data do fim é a do início, ou a do dia seguinte quando passa da meia-noite (EVT-129).
                        <span className={cx(LARGURA_DA_DATA, "flex h-10 items-center text-sm text-tertiary")}>{virada ? "No dia seguinte" : "No mesmo dia"}</span>
                    ) : (
                        <CampoData
                            label="Data de fim"
                            rotuloOculto
                            valor={dia(fim)}
                            onChange={(d) => {
                                onFimAjustado?.();
                                onChange(inicio, juntar(d, hora(fim)));
                            }}
                            minimo={dia(inicio) || minimo}
                            isInvalid={!!erroFim && !dia(fim)}
                            className={LARGURA_DA_DATA}
                        />
                    )}
                    {!semHorarios && <SeletorDeHora label="Hora de fim" rotuloOculto valor={hora(fim)} onChange={mudarHoraDeFim} isInvalid={!!erroFim} className={LARGURA_DA_HORA} />}
                </LinhaDoPeriodo>
                <Surgir visivel={!!fechamento}>
                    {fechamento && (
                        <LinhaDoPeriodo rotulo={fechamento.rotulo} idDoRotulo={fechamento.idDoRotulo} ponto="vazado" espaco="acima" acima rotuloLargo>
                            {fechamento.campo}
                        </LinhaDoPeriodo>
                    )}
                </Surgir>
            </div>
            {/* A frase que relia o período saiu em 20/12/2026 (pedido do Victor: "o texto 'Quarta-feira, 23 de dezembro,
                das 00:00 às 01:15.' não precisa"); `fraseDoPeriodo` continua no arquivo. Era, alinhada aos rótulos:
            {frase && <p className="pl-5.5 text-sm text-tertiary">{frase}</p>} */}
            {complemento}
        </div>
    );
}

/** A data cresce no celular e tem a largura do "20 / 03 / 2027" com o calendário a partir do sm; a hora, a do "20:00". */
const LARGURA_DA_DATA = "min-w-0 flex-1 sm:w-48 sm:flex-none";
const LARGURA_DA_HORA = "w-28 shrink-0";

/**
 * Uma linha do período: o ponto, o rótulo e os campos. Desde 21/12/2026 (os portões na linha do tempo) cada linha
 * desenha o seu pedaço do traço: de cima até o ponto (`acima`) e do ponto até embaixo (`abaixo`), e o vão entre as
 * linhas é espaço da linha (`espaco`), não `gap` de quem as junta. Assim o traço nunca sai da linha, e a linha dos
 * portões pode deslizar com a borda cortada sem perder o pedaço dela. O ponto fica na altura do campo (no celular, na
 * do rótulo, que sobe), com 3 px de folga do traço.
 */
function LinhaDoPeriodo({
    rotulo,
    idDoRotulo,
    ponto,
    erro,
    acima = false,
    abaixo = false,
    espaco,
    rotuloLargo = false,
    children,
}: {
    rotulo: string;
    idDoRotulo?: string;
    /** Cheio no Início e vazado no resto. Os portões tiveram um ponto menor ("portao") por algumas horas de 21/12/2026. */
    ponto: "cheio" | "vazado";
    erro?: string;
    /** O traço vem da linha de cima até o ponto. */
    acima?: boolean;
    /** O traço sai do ponto e vai até o pé da linha. */
    abaixo?: boolean;
    /** De que lado da linha fica o vão de 16 px até a vizinha. */
    espaco?: "acima" | "abaixo";
    /** A coluna do rótulo na largura do "Horário de fechamento", quando os portões estão na linha do tempo. */
    rotuloLargo?: boolean;
    children: ReactNode;
}) {
    const comVaoAcima = espaco === "acima";
    return (
        <div className={cx("relative grid grid-cols-[0.625rem_minmax(0,1fr)] gap-x-3", comVaoAcima && "pt-4", espaco === "abaixo" && "pb-4")}>
            {/* O ponto fica no meio da primeira linha da coluna: a do rótulo no celular (20 px), a do campo a partir do sm (40 px). */}
            <span aria-hidden="true" className="flex justify-center pt-1.25 sm:pt-3.75">
                <span className="flex size-2.5 items-center justify-center">
                    <span
                        className={cx(
                            "rounded-full",
                            ponto === "cheio" && "size-2.5 bg-fg-quaternary",
                            ponto === "vazado" && "size-2.5 ring-2 ring-fg-quaternary ring-inset",
                        )}
                    />
                </span>
            </span>
            {acima && (
                <span aria-hidden="true" className={cx("absolute top-0 left-1.25 w-0 border-l border-dashed border-primary", comVaoAcima ? "h-4.5 sm:h-7" : "h-0.5 sm:h-3")} />
            )}
            {abaixo && (
                <span aria-hidden="true" className={cx("absolute bottom-0 left-1.25 w-0 border-l border-dashed border-primary", comVaoAcima ? "top-8.5 sm:top-11" : "top-4.5 sm:top-7")} />
            )}
            <div className="flex min-w-0 flex-col gap-1.5">
                {/* No bloco do Quando (20/12/2026, desfeito no mesmo dia), o rótulo à esquerda e os campos à direita, como no
                    Luma, com `sm:justify-between`. */}
                <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
                    {/* A coluna cresce de 40 para 156 px com os portões, o "Horário de fechamento" e um respiro, deslizando.
                        Era `sm:w-21` (84 px), com os rótulos "Abertura" e "Fechamento", até o mesmo dia. */}
                    <span
                        id={idDoRotulo}
                        className={cx(
                            "text-sm font-medium text-secondary sm:shrink-0 sm:transition-[width] sm:duration-200 sm:ease-out motion-reduce:transition-none",
                            rotuloLargo ? "sm:w-39" : "sm:w-10",
                        )}
                    >
                        {rotulo}
                    </span>
                    <div className="flex min-w-0 items-end gap-2">{children}</div>
                </div>
                {erro && <p className="text-sm text-error-primary">{erro}</p>}
            </div>
        </div>
    );
}

/*
 * A linha do período até 21/12/2026, quando o traço era desenhado só pelo ponto cheio, do pé dele à cabeça do
 * próximo, atravessando o `gap-4` de quem juntava as linhas:
 *
 * function LinhaDoPeriodo({ rotulo, ponto, erro, children }: { rotulo: string; ponto: "cheio" | "vazado"; erro?: string; children: ReactNode }) {
 *     return (
 *         <div className="relative grid grid-cols-[0.625rem_minmax(0,1fr)] gap-x-3">
 *             {/* O ponto fica no meio da primeira linha da coluna: a do rótulo no celular (20 px), a do campo a partir do sm (40 px). * /}
 *             <span aria-hidden="true" className="flex justify-center pt-1.25 sm:pt-3.75">
 *                 <span className={cx("size-2.5 rounded-full", ponto === "cheio" ? "bg-fg-quaternary" : "ring-2 ring-fg-quaternary ring-inset")} />
 *             </span>
 *             {ponto === "cheio" && (
 *                 // Do pé deste ponto à cabeça do próximo, com 3 px de folga em cada um: atravessa o resto desta linha e o
 *                 // espaço entre as duas (gap-4). Com o gap-2 do bloco do Quando (20/12/2026, desfeito no mesmo dia) era
 *                 // `-bottom-2.5 … sm:-bottom-5`.
 *                 <span aria-hidden="true" className="absolute top-4.5 -bottom-4.5 left-1.25 w-0 border-l border-dashed border-primary sm:top-7 sm:-bottom-7" />
 *             )}
 *             <div className="flex min-w-0 flex-col gap-1.5">
 *                 {/* No bloco do Quando (20/12/2026, desfeito no mesmo dia), o rótulo à esquerda e os campos à direita, como no
 *                     Luma, com `sm:justify-between`. * /}
 *                 <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
 *                     <span className="text-sm font-medium text-secondary sm:w-10 sm:shrink-0">{rotulo}</span>
 *                     <div className="flex min-w-0 items-end gap-2">{children}</div>
 *                 </div>
 *                 {erro && <p className="text-sm text-error-primary">{erro}</p>}
 *             </div>
 *         </div>
 *     );
 * }
 */

/**
 * Início e fim sempre à vista (18/12/2026, pedido do Victor): duas duplas de data e hora, como o resto do
 * Backstage escreve data e hora. O calendário de ida e volta mostrava um botão só, da largura do cartão, e
 * escondia o fim até a pessoa confirmar os dias.
 */
function InicioEFim(props: PeriodoDoEventoProps) {
    const { inicio, fim, onChange, erroInicio, erroFim, semHorarios = false, complemento, horasSugeridas = 4, fimSegueInicio = true, onFimAjustado, umDia = false } = props;
    // O fim não se sugere mais a partir do início (18/12/2026, pedido do Victor: "quando eu digito a data de
    // início, não deve sugerir a de fim automaticamente"). Era `const sugerido = fimSegueInicio && !!hora(fim)`,
    // com a dica "Fim sugerido N h depois do início. Ajuste se precisar." (EVT-67, EVT-174). Fica só o aviso da
    // virada, que fala do que está escrito.
    const virada = terminaNoDiaSeguinte(inicio, fim) ? dicaDaVirada(fim) : null;
    const minimo = primeiroDiaEscolhivel(inicio).toString();
    const dicaDoFim = erroFim ?? virada ?? "";

    // O dia de início só mexe no fim para não deixá-lo para trás, ou quando o evento é de um dia (futebol).
    // Fim vazio continua vazio: antes ele nascia no mesmo dia, com a hora sugerida
    // (`const horaDoFim = hora(fim) || (h && fimSegueInicio ? horaFimSugerida(h, horasSugeridas) : "")`).
    const mudarDiaDeInicio = (d: string) => {
        const diaDoFim = dia(fim);
        const h = hora(inicio);
        const fimVaiJunto = umDia || (!!diaDoFim && diaDoFim < d);
        onChange(juntar(d, h), fimVaiJunto ? juntar(d, hora(fim)) : fim);
    };

    // Evento de um dia (EVT-213, e o futebol de EVT-174): uma data e dois horários, sem repetir a data no fim.
    if (umDia) {
        return (
            <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                    <Dupla
                        data={<CampoData label="Data" valor={dia(inicio)} onChange={mudarDiaDeInicio} minimo={minimo} isInvalid={!!erroInicio && !dia(inicio)} />}
                        hora={
                            semHorarios ? null : (
                                <SeletorDeHora label="Começa às" valor={hora(inicio)} onChange={(h) => onChange(juntar(dia(inicio), h), fim)} isInvalid={!!erroInicio && !!dia(inicio)} />
                            )
                        }
                    />
                    {erroInicio && <p className="text-sm text-error-primary">{erroInicio}</p>}
                </div>

                {!semHorarios && (
                    <div className="flex flex-col gap-1.5">
                        <Dupla
                            data={
                                <SeletorDeHora
                                    label="Termina às"
                                    valor={hora(fim)}
                                    onChange={(h) => {
                                        onFimAjustado?.();
                                        onChange(inicio, juntar(dia(inicio), h));
                                    }}
                                    isInvalid={!!erroFim}
                                />
                            }
                            hora={null}
                        />
                        {dicaDoFim && <p className={cx("text-sm", erroFim ? "text-error-primary" : "text-tertiary")}>{dicaDoFim}</p>}
                    </div>
                )}

                {complemento}
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
                <Dupla
                    data={<CampoData label="Início" valor={dia(inicio)} onChange={mudarDiaDeInicio} minimo={minimo} isInvalid={!!erroInicio && !dia(inicio)} />}
                    hora={
                        semHorarios ? null : (
                            <SeletorDeHora
                                label="Hora de início"
                                rotuloOculto
                                valor={hora(inicio)}
                                // A hora de início não sugere mais a de fim (18/12/2026). Era
                                // `fimSegueInicio && h ? juntar(dia(fim) || dia(inicio), horaFimSugerida(h, horasSugeridas)) : fim`.
                                onChange={(h) => onChange(juntar(dia(inicio), h), fim)}
                                isInvalid={!!erroInicio && !!dia(inicio)}
                            />
                        )
                    }
                />
                {erroInicio && <p className="text-sm text-error-primary">{erroInicio}</p>}
            </div>

            <div className="flex flex-col gap-1.5">
                <Dupla
                    data={
                        <CampoData
                            label="Fim"
                            valor={dia(fim)}
                            onChange={(d) => {
                                onFimAjustado?.();
                                onChange(inicio, juntar(d, hora(fim)));
                            }}
                            minimo={dia(inicio) || minimo}
                            isInvalid={!!erroFim && !dia(fim)}
                        />
                    }
                    hora={
                        semHorarios ? null : (
                            <SeletorDeHora
                                label="Hora de fim"
                                rotuloOculto
                                valor={hora(fim)}
                                onChange={(h) => {
                                    onFimAjustado?.();
                                    onChange(inicio, juntar(dia(fim) || dia(inicio), h));
                                }}
                                isInvalid={!!erroFim}
                            />
                        )
                    }
                />
                {dicaDoFim && <p className={cx("text-sm", erroFim ? "text-error-primary" : "text-tertiary")}>{dicaDoFim}</p>}
            </div>

            {complemento}
        </div>
    );
}

/**
 * A dupla data e hora, lado a lado, metade da largura para cada uma (18/12/2026, pedido do Victor), alinhada
 * por baixo: a hora não tem rótulo visível, a data diz de quem é a dupla.
 */
function Dupla({ data, hora: campoDeHora }: { data: ReactNode; hora: ReactNode }) {
    return (
        <div className="grid items-end gap-4 sm:grid-cols-2">
            {data}
            {campoDeHora}
        </div>
    );
}

/**
 * Abre o calendário sempre abaixo do campo e inteiro na tela: se não cabe o calendário mais a margem,
 * a página rola suave antes de abrir (com ele aberto, a rolagem fica travada) e o campo sobe.
 */
function useAberturaInteira() {
    const [aberto, setAberto] = useState(false);
    const campoRef = useRef<HTMLDivElement>(null);
    const popoverRef = useRef<HTMLElement>(null);
    const alturaDoCalendario = useRef(ALTURA_ESTIMADA);
    // Aberto, mede a altura real do calendário para as próximas aberturas.
    useEffect(() => {
        if (!aberto) return;
        const id = requestAnimationFrame(() => {
            const h = popoverRef.current?.getBoundingClientRect().height;
            if (h) alturaDoCalendario.current = h;
        });
        return () => cancelAnimationFrame(id);
    }, [aberto]);
    const abrir = () => {
        const campo = campoRef.current;
        if (!campo) return setAberto(true);
        const falta = campo.getBoundingClientRect().bottom + 8 + alturaDoCalendario.current + MARGEM_DA_BORDA + ocupadoEmbaixo() - window.innerHeight;
        if (falta <= 0) return setAberto(true);
        // Rola o contêiner que de fato rola (a página ou a área de conteúdo do Backstage).
        let alvo: HTMLElement | null = campo.parentElement;
        while (alvo && !(alvo.scrollHeight > alvo.clientHeight && /(auto|scroll)/.test(getComputedStyle(alvo).overflowY))) alvo = alvo.parentElement;
        const rolavel = (alvo ?? document.scrollingElement ?? document.documentElement) as HTMLElement;
        // Rolagem suave (sem movimento para quem pediu menos animação); o calendário abre quando ela termina.
        const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let aberta = false;
        const abrirUmaVez = () => {
            if (aberta) return;
            aberta = true;
            requestAnimationFrame(() => setAberto(true));
        };
        (rolavel === document.documentElement ? window : rolavel).addEventListener("scrollend", abrirUmaVez, { once: true });
        // Sem o evento "scrollend" (navegador antigo) ou sem ter o que rolar, abre mesmo assim.
        setTimeout(abrirUmaVez, reduzir ? 0 : 600);
        rolavel.scrollBy({ top: falta, behavior: reduzir ? "auto" : "smooth" });
    };
    return { aberto, setAberto, abrir, campoRef, popoverRef };
}

/** Fim depois de escolher os dias: o que a pessoa já escreveu continua; senão, a sugestão a partir do início. */
function fimAoAplicar(p: PeriodoDoEventoProps, d1: string, d2: string) {
    const h1 = hora(p.inicio);
    const mesmosDias = d1 === dia(p.inicio) && d2 === dia(p.fim);
    const h2 = hora(p.fim) && (mesmosDias || p.fimSegueInicio === false) ? hora(p.fim) : h1 && p.fimSegueInicio !== false ? horaFimSugerida(h1, p.horasSugeridas ?? 4) : hora(p.fim);
    return juntar(d2, h2);
}

/** Os horários, depois dos dias: o seletor de hora padrão, e o fim sugerido enquanto a pessoa não o escreve (EVT-174). */
function Horarios({ inicio, fim, onChange, erroInicio, erroFim, horasSugeridas = 4, fimSegueInicio = true, onFimAjustado }: PeriodoDoEventoProps) {
    const sugerido = fimSegueInicio && !!hora(fim);
    const virada = terminaNoDiaSeguinte(inicio, fim) ? dicaDaVirada(fim) : null;
    return (
        <div className="grid gap-4 sm:grid-cols-2">
            <SeletorDeHora
                label="Começa às"
                valor={hora(inicio)}
                onChange={(h) => onChange(juntar(dia(inicio), h), fimSegueInicio && h ? juntar(dia(fim) || dia(inicio), horaFimSugerida(h, horasSugeridas)) : fim)}
                isInvalid={!!erroInicio && !!inicio}
                hint={inicio ? erroInicio : undefined}
            />
            <SeletorDeHora
                label="Termina às"
                valor={hora(fim)}
                onChange={(h) => {
                    onFimAjustado?.();
                    onChange(inicio, juntar(dia(fim) || dia(inicio), h));
                }}
                isInvalid={!!erroFim}
                // Sugestão dita como sugestão; passando da meia-noite num dia só, em que parte do dia seguinte termina (EVT-129).
                hint={erroFim ?? (sugerido ? [`Sugerida ${horasSugeridas} h depois do início. Ajuste se precisar.`, virada].filter(Boolean).join(" ") : (virada ?? undefined))}
            />
        </div>
    );
}

function IntervaloDoEvento(props: PeriodoDoEventoProps) {
    const { inicio, fim, onChange, erroInicio, semHorarios = false, avisoAoAplicar, complemento } = props;
    const valor: RangeValue<DateValue> | null = inicio && fim ? { start: parseDate(dia(inicio)), end: parseDate(dia(fim)) } : null;
    // Rascunho do calendário: só vale ao aplicar, como na escolha de ida e volta.
    const [rascunho, setRascunho] = useState<RangeValue<DateValue> | null>(valor);
    // Primeiro clique sem o segundo: o calendário de intervalo não confirma nada sozinho, então guardamos
    // o dia clicado. Aplicar só com ele vale como evento de um dia (EVT-88).
    const [diaUnico, setDiaUnico] = useState<DateValue | null>(null);
    // Já houve o primeiro clique e falta o segundo.
    const ancorado = useRef(false);
    // O último toque foi num dia do calendário. Com o primeiro dia marcado, o calendário fecha o
    // intervalo até o dia sob o cursor quando se toca fora dele (no Aplicar, por exemplo): esse
    // fechamento não é escolha da pessoa e é ignorado, e Aplicar vale como um dia só.
    const tocouNoDia = useRef(false);

    /** Toque (ou Enter/Espaço) num dia: o primeiro marca o dia único; o segundo fecha o intervalo. */
    const marcarDia = (alvo: EventTarget) => {
        const celula = (alvo as HTMLElement).closest?.('[role="gridcell"]');
        tocouNoDia.current = !!celula;
        if (!celula || celula.getAttribute("aria-disabled") === "true") return;
        if (ancorado.current) {
            ancorado.current = false;
            return;
        }
        const data = dataDaCelula(celula);
        if (!data) return;
        ancorado.current = true;
        setDiaUnico(data);
    };
    // Campo e calendário, para garantir que o Confirmar nunca fique fora da tela.
    const { aberto, setAberto, abrir, campoRef, popoverRef } = useAberturaInteira();

    const aplicar = () => {
        const intervalo = diaUnico ? { start: diaUnico, end: diaUnico } : rascunho;
        if (!intervalo) return;
        const d1 = intervalo.start.toString();
        const d2 = intervalo.end.toString();
        // O horário de início é da pessoa (não nasce com 20:00); o de fim continua ou vira a sugestão.
        onChange(juntar(d1, hora(inicio)), fimAoAplicar(props, d1, d2));
        setAberto(false);
    };

    // Os dias que o Aplicar vai gravar, para avisar antes o que fica fora deles.
    const intervaloAplicavel = diaUnico ? { start: diaUnico, end: diaUnico } : rascunho;
    const aviso = intervaloAplicavel && avisoAoAplicar ? avisoAoAplicar(intervaloAplicavel.start.toString(), intervaloAplicavel.end.toString()) : null;

    const resumo = valor ? (dia(inicio) === dia(fim) ? formatarDia(dia(inicio)) : `${formatarDia(dia(inicio))} até ${formatarDia(dia(fim))}`) : null;
    const instrucao = diaUnico
        ? `${formatarDia(diaUnico as CalendarDate)}, um dia só. Para um período, clique no último dia.`
        : !rascunho
        ? "Clique no primeiro e depois no último dia do evento"
        : rascunho.start.compare(rascunho.end) === 0
          ? `${formatarDia(rascunho.start as CalendarDate)}, evento de um dia só`
          : `${formatarDia(rascunho.start as CalendarDate)} até ${formatarDia(rascunho.end as CalendarDate)}`;

    return (
        <div className="flex flex-col gap-4">
            <AriaDateRangePicker
                aria-label="Dias do evento"
                shouldCloseOnSelect={false}
                minValue={primeiroDiaEscolhivel(inicio)}
                value={rascunho}
                onChange={(v) => {
                    // Fechado por um toque fora dos dias: não é o segundo dia, fica o dia único.
                    if (!tocouNoDia.current) {
                        // O calendário soltou o primeiro dia: o próximo toque num dia recomeça.
                        ancorado.current = false;
                        return;
                    }
                    // Segundo clique num dia: o intervalo está completo.
                    setRascunho(v);
                    setDiaUnico(null);
                }}
                isOpen={aberto}
                onOpenChange={(a) => {
                    if (a) abrir();
                    else setAberto(false);
                    if (a) {
                        setRascunho(valor);
                        setDiaUnico(null);
                        ancorado.current = false;
                    }
                }}
                isInvalid={!!erroInicio && !inicio}
                className="flex flex-col gap-1.5"
            >
                <AriaGroup ref={campoRef}>
                    <Button
                        size="md"
                        color="secondary"
                        iconLeading={IconeCalendario}
                        className={cx("w-full justify-start", !!erroInicio && !inicio && "ring-error_subtle")}
                    >
                        {resumo ? <span className="inline-block first-letter:uppercase">{resumo}</span> : <span className="text-placeholder">Escolha o primeiro e o último dia</span>}
                    </Button>
                </AriaGroup>
                {erroInicio && !inicio && <p className="text-sm text-error-primary">{erroInicio}</p>}
                <AriaPopover
                    ref={popoverRef}
                    placement="bottom start"
                    // Sempre abaixo do campo: quem garante o espaço é a rolagem antes de abrir.
                    shouldFlip={false}
                    offset={8}
                    className={({ isEntering, isExiting }) =>
                        cx("z-50 will-change-transform", isEntering && "duration-150 ease-out animate-in fade-in", isExiting && "duration-100 ease-in animate-out fade-out")
                    }
                >
                    <AriaDialog
                        aria-label="Escolher os dias do evento"
                        onPointerDownCapture={(e) => marcarDia(e.target)}
                        onKeyDownCapture={(e) => (e.key === "Enter" || e.key === " " ? marcarDia(e.target) : undefined)} className="flex max-w-[calc(100vw-1rem)] flex-col overflow-auto rounded-2xl bg-primary shadow-xl ring ring-secondary_alt focus:outline-hidden">
                        {/* Primeiro clique marca a ida; o segundo, a volta. Valor e mínimo vêm do picker. */}
                        {/* Toques capturados no diálogo: o dia do calendário para a propagação (usePress). */}
                        <RangeCalendar />
                        {/* Sem quebra de linha: o texto muda a cada clique e não pode empurrar os botões (o clique em Aplicar se perdia). */}
                        <div className="flex items-center gap-3 border-t border-secondary p-4">
                            <p className={cx("min-w-0 flex-1 text-sm first-letter:uppercase", aviso ? "text-warning-primary" : "text-secondary")} aria-live="polite">
                                {aviso ?? instrucao}
                            </p>
                            <div className="flex shrink-0 gap-3">
                                <Button size="sm" color="secondary" onClick={() => setAberto(false)}>
                                    Cancelar
                                </Button>
                                <Button size="sm" color="primary" isDisabled={!rascunho && !diaUnico} onClick={aplicar}>
                                    Confirmar dias
                                </Button>
                            </div>
                        </div>
                    </AriaDialog>
                </AriaPopover>
            </AriaDateRangePicker>

            {/* Os horários vêm depois dos dias; em sessões, saem deslizando (UI-VIS-008). Sem fundo próprio:
                o cartão "Quando" já é o contêiner (um nível só). */}
            <Surgir visivel={!!valor && !semHorarios} gap={16}>
                <Horarios {...props} />
            </Surgir>
            {complemento}
        </div>
    );
}

/**
 * Um dia só (futebol, EVT-174): o mesmo campo, um calendário de um mês e o rodapé "Escolha o dia do evento"
 * com "Confirmar dia". O dia só vale ao confirmar, como no intervalo.
 */
function DiaDoEvento(props: PeriodoDoEventoProps) {
    const { inicio, onChange, erroInicio, complemento } = props;
    const valor = inicio ? parseDate(dia(inicio)) : null;
    const [rascunho, setRascunho] = useState<DateValue | null>(valor);
    const { aberto, setAberto, abrir, campoRef, popoverRef } = useAberturaInteira();
    const aplicar = () => {
        if (!rascunho) return;
        const d = rascunho.toString();
        onChange(juntar(d, hora(inicio)), fimAoAplicar(props, d, d));
        setAberto(false);
    };
    return (
        <div className="flex flex-col gap-4">
            <AriaDatePicker
                aria-label="Dia do evento"
                shouldCloseOnSelect={false}
                minValue={primeiroDiaEscolhivel(inicio)}
                value={rascunho}
                onChange={setRascunho}
                isOpen={aberto}
                onOpenChange={(a) => {
                    if (a) {
                        setRascunho(valor);
                        abrir();
                    } else setAberto(false);
                }}
                isInvalid={!!erroInicio && !inicio}
                className="flex flex-col gap-1.5"
            >
                <AriaGroup ref={campoRef}>
                    <Button size="md" color="secondary" iconLeading={IconeCalendario} className={cx("w-full justify-start", !!erroInicio && !inicio && "ring-error_subtle")}>
                        {valor ? <span className="inline-block first-letter:uppercase">{formatarDia(dia(inicio))}</span> : <span className="text-placeholder">Escolha o dia</span>}
                    </Button>
                </AriaGroup>
                {erroInicio && !inicio && <p className="text-sm text-error-primary">{erroInicio}</p>}
                <AriaPopover
                    ref={popoverRef}
                    placement="bottom start"
                    shouldFlip={false}
                    offset={8}
                    className={({ isEntering, isExiting }) =>
                        cx("z-50 will-change-transform", isEntering && "duration-150 ease-out animate-in fade-in", isExiting && "duration-100 ease-in animate-out fade-out")
                    }
                >
                    <AriaDialog aria-label="Escolher o dia do evento" className="flex max-w-[calc(100vw-1rem)] flex-col overflow-auto rounded-2xl bg-primary shadow-xl ring ring-secondary_alt focus:outline-hidden">
                        <div className="px-6 py-5">
                            {/* Sem o campo de data e o "Hoje" do DS: o dia se escolhe na grade e vale ao confirmar. */}
                            <Calendar>
                                <></>
                            </Calendar>
                        </div>
                        <div className="flex items-center gap-3 border-t border-secondary p-4">
                            <p className="min-w-0 flex-1 text-sm text-secondary first-letter:uppercase" aria-live="polite">
                                {rascunho ? formatarDia(rascunho as CalendarDate) : "Escolha o dia do evento"}
                            </p>
                            <div className="flex shrink-0 gap-3">
                                <Button size="sm" color="secondary" onClick={() => setAberto(false)}>
                                    Cancelar
                                </Button>
                                <Button size="sm" color="primary" isDisabled={!rascunho} onClick={aplicar}>
                                    Confirmar dia
                                </Button>
                            </div>
                        </div>
                    </AriaDialog>
                </AriaPopover>
            </AriaDatePicker>
            <Surgir visivel={!!valor} gap={16}>
                <Horarios {...props} />
            </Surgir>
            {complemento}
        </div>
    );
}
