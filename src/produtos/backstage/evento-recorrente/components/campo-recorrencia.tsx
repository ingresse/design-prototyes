import { type FC, type ReactNode, useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { CalendarDate, CalendarPlus01, Clock, Copy01, Map01, Plus, SlashCircle01, Trash01, XClose } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Input } from "@/components/base/input/input";
import { Select } from "@/components/base/select/select";
import { Toggle } from "@/components/base/toggle/toggle";
import { Surgir, useTransicao } from "@/components/foundations/transicao";
import { novoId, type DiaDaSemana, type HorarioDaRecorrencia, type Recorrencia } from "@/plataforma";
import { cx } from "@/utils/cx";
import { CampoData, SeletorDeHora } from "../../components/campos-de-data-e-hora";
import { formatarDiaLongo } from "../data/textos";
import {
    contarSessoes,
    DIAS_DA_SEMANA,
    DIAS_NA_TELA,
    erroDaRegra,
    formatarDuracao,
    hojeISO,
    horarioCompleto,
    LIMITES,
    semanaDaRegra,
    sessoesDoHorario,
    textoDaDuracao,
    textoDasDatas,
    textoDaSemana,
    type ErroDaRegra,
    type RegraDaAgenda,
    type SemanaDaAgenda,
} from "../data/recorrencia";

/* ------------------------------------------------------------------ */
/*  Quando, no evento recorrente (REC-10 a REC-13)                     */
/*                                                                     */
/*  O modelo do Google Agenda (página de agendamento): uma linha por   */
/*  dia da semana com os horários dele, fechar, adicionar outro        */
/*  horário e copiar para os outros dias; a duração de cada sessão     */
/*  corta os horários em sessões sozinha; datas com horário diferente  */
/*  (feriado, dia fechado, horário especial) ficam na própria regra.   */
/*  Ninguém digita sessão por sessão.                                  */
/* ------------------------------------------------------------------ */

export interface DataEspecial {
    id: string;
    /** `AAAA-MM-DD` ou vazio enquanto a pessoa não escolheu. */
    dia: string;
    /** Vazio = fechado no dia. */
    horarios: HorarioDaRecorrencia[];
    /** Duração própria das sessões nesta data, em minutos (0 = o horário inteiro). Sem valor, igual à semana. */
    duracao?: number;
}

export interface RegraNoFormulario {
    periodoInicio: string;
    periodoFim: string;
    semana: SemanaDaAgenda;
    /** Minutos de cada sessão; 0 = o horário inteiro é uma sessão. */
    duracao: number;
    /** Minutos entre uma sessão e a próxima, só com duração (21/12/2026). Sem valor, 0. */
    intervalo?: number;
    datasEspeciais: DataEspecial[];
}

export const HORARIO_PADRAO = { inicio: "10:00", fim: "18:00" };
// Exportada desde 21/12/2026: o Criar evento abre a semana com o horário de cima ao dividir em sessões (critique do Wander).
export const semanaCom = (horario: { inicio: string; fim: string }): SemanaDaAgenda =>
    Object.fromEntries(DIAS_DA_SEMANA.map((d) => [d.id, [{ id: `hor_inicial_${d.id}`, ...horario }]])) as unknown as SemanaDaAgenda;
/** A semana ainda como nasceu (todo dia das 10:00 às 18:00): ninguém mexeu, então dá para trocar sem perder nada. */
export const semanaIntocada = (s: SemanaDaAgenda) =>
    DIAS_DA_SEMANA.every((d) => s[d.id].length === 1 && s[d.id][0].inicio === HORARIO_PADRAO.inicio && s[d.id][0].fim === HORARIO_PADRAO.fim);

export const REGRA_INICIAL: RegraNoFormulario = {
    periodoInicio: "",
    periodoFim: "",
    semana: semanaCom(HORARIO_PADRAO),
    duracao: 0,
    intervalo: 0,
    datasEspeciais: [],
};

const DATA = /^\d{4}-\d\d-\d\d$/;

/** A regra como o motor e o banco leem: datas especiais sem data ficam de fora (a validação aponta). */
export function regraDoFormulario(f: RegraNoFormulario): Pick<Recorrencia, "inicio" | "fim" | "semana" | "duracao" | "intervalo" | "excecoes" | "duracoesDasExcecoes"> {
    const validas = f.datasEspeciais.filter((x) => DATA.test(x.dia));
    const excecoes = Object.fromEntries(validas.map((x) => [x.dia, x.horarios]));
    // Só a data aberta com duração própria entra; a fechada não tem sessão.
    const duracoesDasExcecoes = Object.fromEntries(validas.filter((x) => x.horarios.length && x.duracao !== undefined).map((x) => [x.dia, x.duracao!]));
    return {
        inicio: f.periodoInicio,
        fim: f.periodoFim,
        semana: f.semana,
        ...(f.duracao ? { duracao: f.duracao } : {}),
        // O intervalo só vale com duração: sem ela, cada horário já é uma sessão inteira.
        ...(f.duracao && f.intervalo ? { intervalo: f.intervalo } : {}),
        ...(Object.keys(excecoes).length ? { excecoes } : {}),
        ...(Object.keys(duracoesDasExcecoes).length ? { duracoesDasExcecoes } : {}),
    };
}

/** O primeiro problema do "Quando", com as datas especiais como estão na tela (vazias e repetidas contam). */
export const erroDoFormulario = (f: RegraNoFormulario) => erroDaRegra(regraDoFormulario(f), f.datasEspeciais);

/**
 * Só os erros dos horários (dias da semana e datas especiais), com ou sem período escolhido: o painel de
 * horários valida o que ele edita. Sem período, as contas usam um período largo, que não acusa nada sozinho.
 */
export function erroDosHorarios(f: RegraNoFormulario) {
    const comPeriodo = f.periodoInicio && f.periodoFim && f.periodoFim >= f.periodoInicio;
    const e = erroDaRegra({ ...regraDoFormulario(f), ...(comPeriodo ? {} : { inicio: "2000-01-01", fim: "2099-12-31" }) }, f.datasEspeciais);
    return e && (e.campo === "semana" || e.campo === "datas") ? e : null;
}

/** A regra gravada de volta no formulário (Informações do evento), inclusive a do formato antigo. */
export const formularioDaRegra = (r: RegraDaAgenda): RegraNoFormulario => ({
    periodoInicio: r.inicio,
    periodoFim: r.fim,
    semana: semanaDaRegra(r),
    duracao: r.duracao ?? 0,
    intervalo: r.intervalo ?? 0,
    datasEspeciais: Object.entries(r.excecoes ?? {})
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([dia, horarios]) => ({ id: `data_${dia}`, dia, horarios, ...(r.duracoesDasExcecoes?.[dia] !== undefined ? { duracao: r.duracoesDasExcecoes[dia] } : {}) })),
});

/** A lista vai até 1 h; acima disso é Personalizada (pedido do Victor, 14/12/2026). */
const DURACOES = [0, 15, 30, 45, 60];
/** Duração personalizada: de 5 min a 12 h, em minutos inteiros (REC-11). */
export const DURACAO_MINIMA = 5;
export const DURACAO_MAXIMA = 12 * 60;

const pad2 = (n: number) => String(n).padStart(2, "0");
const emMinutos = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const emHora = (m: number) => `${pad2(Math.floor((m % 1440) / 60))}:${pad2(m % 60)}`;

/**
 * Tira uma sessão de uma data (REC-26): a data vira (ou continua) data especial, com os horários dela sem
 * o pedaço da sessão. Pedaço menor que uma sessão some, porque não gera sessão nenhuma; sem pedaço
 * nenhum, a data fica fechada. Tirar a data da lista de datas especiais devolve o horário da semana.
 */
export function tirarSessao(f: RegraNoFormulario, s: { dia: string; inicio: string; fim: string }): RegraNoFormulario {
    const existente = f.datasEspeciais.find((x) => x.dia === s.dia);
    const base = existente ? existente.horarios : f.semana[new Date(`${s.dia}T12:00`).getDay() as DiaDaSemana];
    // Minutos contados da meia-noite do dia da agenda: a sessão da madrugada passa de 1440.
    const noDia = (iso: string) => emMinutos(iso.slice(11, 16)) + (iso.slice(0, 10) > s.dia ? 1440 : 0);
    const a = noDia(s.inicio);
    const b = noDia(s.fim);
    const minimo = Math.max(existente?.duracao ?? f.duracao, 1);
    const horarios = base.flatMap((h) => {
        if (!horarioCompleto(h)) return [h];
        const hi = emMinutos(h.inicio);
        const hf = emMinutos(h.fim) <= hi ? emMinutos(h.fim) + 1440 : emMinutos(h.fim);
        if (b <= hi || a >= hf) return [{ ...h, id: novoId("hor") }];
        return [
            [hi, a],
            [b, hf],
        ]
            .filter(([x, y]) => y - x >= minimo)
            .map(([x, y]) => ({ id: novoId("hor"), inicio: emHora(x), fim: emHora(y) }));
    });
    const datasEspeciais = existente
        ? f.datasEspeciais.map((x) => (x.id === existente.id ? { ...x, horarios } : x))
        : [...f.datasEspeciais, { id: novoId("data"), dia: s.dia, horarios }].sort((x, y) => (x.dia || "9").localeCompare(y.dia || "9"));
    return { ...f, datasEspeciais };
}

export const somarHoras = (hora: string, horas: number) => {
    const [h, m] = hora.split(":").map(Number);
    return `${String(Math.min(23, h + horas)).padStart(2, "0")}:${String(h + horas > 23 ? 59 : m).padStart(2, "0")}`;
};
export const comIdsNovos = (horarios: HorarioDaRecorrencia[]) => horarios.map((h) => ({ ...h, id: novoId("hor") }));
const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const focar = (seletor: string) => requestAnimationFrame(() => document.querySelector<HTMLElement>(seletor)?.focus());

/** Só a virada da madrugada: quanto cada dia gera aparece na prévia do mês, não embaixo de cada dia. */
export const apoioDoDia = (horarios: HorarioDaRecorrencia[]) => (horarios.filter(horarioCompleto).some((h) => h.fim < h.inicio) ? "Termina no dia seguinte." : "");

const horaDosMinutos = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const listaDeHoras = (h: string[]) => (h.length < 2 ? (h[0] ?? "") : `${h.slice(0, -1).join(", ")} e ${h.at(-1)}`);

/**
 * Em que horas as sessões do dia começam, quando a duração corta os horários (22/12/2026, conversa do Victor com a Jana:
 * das 17:00 às 20:00 em sessões de 3 h dá uma sessão só, e só o calendário mostrava isso; "como comunicar aqui que eu
 * tenho que falar o horário final"). Até três, as horas; mais que isso, quantas e a hora da última. Vazio no horário
 * inteiro: cada horário já é uma sessão, e os campos dizem isso.
 */
export function sessoesNoDia(horarios: HorarioDaRecorrencia[], duracao: number, intervalo = 0): string {
    if (!duracao) return "";
    const inicios = horarios
        .filter(horarioCompleto)
        .flatMap((h) => sessoesDoHorario(h, duracao, intervalo))
        .map((s) => s.inicio)
        .sort((a, b) => a - b)
        .map(horaDosMinutos);
    if (!inicios.length) return "";
    if (inicios.length === 1) return `Uma sessão, às ${inicios[0]}.`;
    if (inicios.length <= 3) return `Sessões às ${listaDeHoras(inicios)}.`;
    return `${inicios.length} sessões, a última às ${inicios.at(-1)}.`;
}

/**
 * Outros dias para a regra: as datas especiais que ficam fora deles saem (como as sessões no evento em
 * sessões). Os horários da semana e a duração continuam.
 */
export function diasDaRegraMudados<T extends RegraNoFormulario>(f: T, inicio: string, fim: string): T {
    return { ...f, periodoInicio: inicio, periodoFim: fim, datasEspeciais: f.datasEspeciais.filter((x) => !DATA.test(x.dia) || (x.dia >= inicio && x.dia <= fim)) };
}

/**
 * O aviso antes de confirmar outros dias, com os horários já configurados (pedido do Victor): o novo total de
 * sessões e as datas especiais que saem. Os mesmos dias não avisam.
 */
export function avisoDosDiasDaRegra(f: RegraNoFormulario, inicio: string, fim: string): string | null {
    if (inicio === f.periodoInicio && fim === f.periodoFim) return null;
    const antes = f.periodoInicio && f.periodoFim ? contarSessoes(regraDoFormulario(f)) : 0;
    const depois = contarSessoes(regraDoFormulario(diasDaRegraMudados(f, inicio, fim)));
    const saem = f.datasEspeciais.filter((x) => DATA.test(x.dia) && (x.dia < inicio || x.dia > fim)).length;
    const n = (x: number) => x.toLocaleString("pt-BR");
    const sessoes =
        antes === depois
            ? `${depois === 1 ? "Continua 1 sessão" : `Continuam ${n(depois)} sessões`}, agora nestes dias.`
            : `As sessões passam de ${n(antes)} para ${n(depois)}.`;
    const datas = saem ? ` ${saem} ${saem === 1 ? "data especial fica fora e sai" : "datas especiais ficam fora e saem"}.` : "";
    return sessoes + datas;
}

/* ---------------- peças ---------------- */

/**
 * Hora compacta, sem rótulo visível: o dia da linha já diz de quando é (o nome vai para o leitor de tela).
 * É o seletor de hora padrão: digita ou escolhe na lista de 15 em 15 minutos (pedido do Victor).
 */
function Hora({ rotulo, valor, onChange, invalido }: { rotulo: string; valor: string; onChange: (v: string) => void; invalido: boolean }) {
    return <SeletorDeHora label={rotulo} rotuloOculto tamanho="sm" valor={valor} onChange={onChange} isInvalid={invalido} className="min-w-0 flex-1 sm:w-26 sm:flex-none" />;
}

/**
 * Os horários de um dia (ou de uma data especial): cada um com início e fim; do segundo em diante, remover. Exportado
 * para a semana agrupada do Criar evento (eventos/components/semana-agrupada.tsx, EVT-237).
 */
export function HorariosDoDia({
    horarios,
    nome,
    invalido,
    onChange,
    tirarNaColunaDasAcoes = false,
}: {
    horarios: HorarioDaRecorrencia[];
    /** "segunda" ou "25 de dez.": entra no nome acessível dos campos. */
    nome: string;
    invalido: boolean;
    onChange: (horarios: HorarioDaRecorrencia[]) => void;
    /**
     * Na semana (22/12/2026, Jana: "vê esse espaçamento entre eles e os campos, um buraquinho"): do `sm` em diante, o
     * tirar do segundo horário em diante fica na coluna das ações do dia, embaixo do primeiro botão, e a primeira linha
     * não guarda mais o lugar dele ao lado dos campos. No celular, como antes.
     */
    tirarNaColunaDasAcoes?: boolean;
}) {
    const transicao = useTransicao();
    const set = (id: string, mudanca: Partial<HorarioDaRecorrencia>) => onChange(horarios.map((h) => (h.id === id ? { ...h, ...mudanca } : h)));
    // Era `<span className="flex h-9 items-center text-sm text-tertiary">Fechado</span>` (até o critique de 21/12/2026).
    if (!horarios.length) return <DiaFechado semVaoNoFim={tirarNaColunaDasAcoes} />;
    return (
        <ul className="flex flex-col gap-2">
            <AnimatePresence initial={false}>
                {horarios.map((h, i) => (
                    <motion.li
                        key={h.id}
                        data-horario-id={h.id}
                        // `marginTop: -8` desconta o vão da lista (gap-2) enquanto a linha cresce ou encolhe: sem ele, o vão
                        // entrava inteiro no primeiro quadro e os horários de baixo pulavam 8 px (28/12/2026, EVT-240).
                        initial={{ opacity: 0, height: 0, marginTop: i > 0 ? -8 : 0 }}
                        animate={{ opacity: 1, height: "auto", marginTop: 0 }}
                        exit={{ opacity: 0, height: 0, marginTop: i > 0 ? -8 : 0 }}
                        transition={transicao}
                        className={cx("flex items-center gap-2", tirarNaColunaDasAcoes && "relative")}
                    >
                        <Hora rotulo={`${maiuscula(nome)}, começa às`} valor={h.inicio} onChange={(v) => set(h.id, { inicio: v })} invalido={invalido} />
                        <span className="shrink-0 text-sm text-tertiary">às</span>
                        <Hora rotulo={`${maiuscula(nome)}, termina às`} valor={h.fim} onChange={(v) => set(h.id, { fim: v })} invalido={invalido} />
                        {i > 0 ? (
                            tirarNaColunaDasAcoes ? (
                                // Com borda, como as ações do dia (22/12/2026, Jana). `left-full ml-3`: o vão da grade do dia.
                                <ButtonUtility
                                    size="sm"
                                    color="secondary"
                                    icon={XClose}
                                    tooltip={`Tirar o horário das ${h.inicio || "--:--"}`}
                                    onClick={() => onChange(horarios.filter((x) => x.id !== h.id))}
                                    className="shrink-0 p-2 sm:absolute sm:left-full sm:ml-3"
                                />
                            ) : (
                                <ButtonUtility size="sm" color="tertiary" icon={XClose} tooltip={`Tirar o horário das ${h.inicio || "--:--"}`} onClick={() => onChange(horarios.filter((x) => x.id !== h.id))} />
                            )
                        ) : (
                            // Guarda o lugar do botão de remover: os horários de todas as linhas ficam alinhados. Na semana, só no
                            // celular, onde o tirar fica ao lado dos campos (o botão com borda tem 36 px).
                            <span aria-hidden className={cx("shrink-0", tirarNaColunaDasAcoes ? "size-9 sm:hidden" : "size-8")} />
                        )}
                    </motion.li>
                ))}
            </AnimatePresence>
        </ul>
    );
}

/**
 * O dia fechado numa caixa do tamanho dos dois campos de hora, com o relógio, como um campo desabilitado (21/12/2026,
 * critique do Wander: "parece que o fechado é título da coluna ali em cima e ele não é"; "podia ser dentro de uma
 * caixinha igual ao outro, só que desabilitado, escrito fechado"). O vão do fim guarda o lugar do remover, como nas
 * linhas abertas, para a caixa terminar onde termina o segundo campo.
 */
export function DiaFechado({ semVaoNoFim = false }: { semVaoNoFim?: boolean }) {
    return (
        <div className="flex items-center gap-2">
            {/* A medida vem de uma cópia invisível da linha de horário (hora, "às", hora): a caixa cobre exatamente os dois
                campos, no celular (que esticam) e no desktop (104 px cada). Antes ela esticava até o fim da coluna. */}
            <span className="relative flex min-w-0 flex-1 items-center gap-2 sm:flex-none">
                <span aria-hidden="true" className="invisible h-9 min-w-0 flex-1 sm:w-26 sm:flex-none" />
                <span aria-hidden="true" className="invisible shrink-0 text-sm">
                    às
                </span>
                <span aria-hidden="true" className="invisible h-9 min-w-0 flex-1 sm:w-26 sm:flex-none" />
                <span className="absolute inset-0 flex items-center gap-1.5 rounded-lg bg-secondary px-3 text-sm text-tertiary ring-1 ring-secondary ring-inset select-none">
                    <Clock aria-hidden="true" className="size-4 shrink-0 text-fg-quaternary" />
                    Fechado
                </span>
            </span>
            {/* Na semana, o vão só no celular, como nas linhas abertas (22/12/2026). */}
            <span aria-hidden className={cx("shrink-0", semVaoNoFim ? "size-9 sm:hidden" : "size-8")} />
        </div>
    );
}

function AcoesDoDia({
    aberto,
    nome,
    onFechar,
    onAdicionar,
    onCopiar,
    onRemover,
    onMapa,
    setoresBloqueados = 0,
    className,
}: {
    aberto: boolean;
    nome: string;
    onFechar: () => void;
    onAdicionar: () => void;
    onCopiar?: () => void;
    onRemover?: () => void;
    /** Com mapa de lugar marcado: os setores à venda no dia (21/12/2026). Junto do copiar desde o critique do mesmo dia. */
    onMapa?: () => void;
    setoresBloqueados?: number;
    className?: string;
}) {
    // Com borda e da altura dos campos (22/12/2026, Jana: "não tem como colocar ele naquele estilo do que tem a bordinha,
    // que é da tabelinha"; sem moldura, os ícones soltos ao lado dos campos pareciam estranhos). Eram `color="tertiary"`
    // (o mapa, `secondary` só com bloqueio) e 4 px entre eles; o ponto no canto continua dizendo o bloqueio.
    const botao = "p-2";
    return (
        <div className={cx("flex shrink-0 items-center gap-2", className)}>
            {aberto && <ButtonUtility size="sm" color="secondary" icon={SlashCircle01} tooltip={`Fechar ${nome}`} onClick={onFechar} className={botao} />}
            <ButtonUtility size="sm" color="secondary" icon={Plus} tooltip={aberto ? `Adicionar outro horário ${nome}` : `Abrir ${nome}`} onClick={onAdicionar} className={botao} />
            {/* Com mapa de lugar marcado, o mapa do dia toma o lugar de copiar (21/12/2026, pedido do Victor: "no lugar do
                ícone de copiar para os dias em aberto, coloque o ícone de mapa para editar setores disponíveis no dia").
                O dia com setor bloqueado fica com o botão marcado. */}
            {/* Com um ponto no canto quando o dia tem bloqueio (21/12/2026, Design Weekly, Victor: "eu não tenho aviso que eu
                editei aqui"). Antes, só o botão secundário marcava o dia. */}
            {/* O copiar volta para o lado do mapa (21/12/2026, critique do Wander: "é legal que tá o copiar aí já. Aí faltou o
                mapa"): os dois servem a coisas diferentes, os horários e os setores. Era um ternário, mapa ou copiar. */}
            {aberto && onCopiar && <ButtonUtility size="sm" color="secondary" icon={Copy01} tooltip="Copiar para os outros dias abertos" onClick={onCopiar} className={botao} />}
            {aberto && onMapa && (
                <span className="relative inline-flex">
                    <ButtonUtility
                        size="sm"
                        color="secondary"
                        icon={Map01}
                        tooltip={setoresBloqueados > 0 ? `Setores e assentos ${nome}, com bloqueio` : `Setores e assentos ${nome}`}
                        onClick={onMapa}
                        className={botao}
                    />
                    {setoresBloqueados > 0 && <span aria-hidden="true" className="pointer-events-none absolute -top-0.5 -right-0.5 size-2 rounded-full bg-fg-primary ring-[1.5px] ring-bg-primary" />}
                </span>
            )}
            {onRemover && <ButtonUtility size="sm" color="secondary" icon={Trash01} tooltip="Tirar esta data" onClick={onRemover} className={botao} />}
        </div>
    );
}

/* ---------------- duração ---------------- */

/**
 * Duração de cada sessão (REC-11): as durações comuns no Select e "Personalizada", que abre horas e
 * minutos ao lado. Só vale o que fica entre 5 min e 12 h; fora disso, o erro aparece embaixo e a
 * duração anterior continua.
 */
/**
 * A duração das sessões: as da lista ou Personalizada (horas e minutos, de 5 min a 12 h). Com `igualASemana`,
 * a primeira opção deixa a data especial com a duração da semana (`undefined`).
 */
function SeletorDeDuracao({
    valor,
    onChange,
    rotulo,
    igualASemana = false,
    compacto = false,
}: {
    valor: number | undefined;
    onChange: (minutos: number | undefined) => void;
    rotulo: string;
    igualASemana?: boolean;
    /** Na data especial: Select e campos mais estreitos, para caber na grade ao lado de "Sessões". */
    compacto?: boolean;
}) {
    const id = useId();
    const atual = valor ?? 0;
    const [personalizada, setPersonalizada] = useState(valor !== undefined && !DURACOES.includes(valor));
    const [horas, setHoras] = useState(String(Math.floor(atual / 60)));
    const [minutos, setMinutos] = useState(String(atual % 60));
    const total = Number(horas || 0) * 60 + Number(minutos || 0);
    const invalida = personalizada && (total < DURACAO_MINIMA || total > DURACAO_MAXIMA);
    const mudar = (h: string, m: string) => {
        const so = (v: string) => v.replace(/\D/g, "").slice(0, 3);
        setHoras(so(h));
        setMinutos(so(m));
        const t = Number(so(h) || 0) * 60 + Number(so(m) || 0);
        if (t >= DURACAO_MINIMA && t <= DURACAO_MAXIMA) onChange(t);
    };
    return (
        <div className="flex flex-col gap-1.5">
            <div className={cx("flex flex-wrap items-center", compacto ? "gap-2" : "gap-3")}>
                <Select
                    aria-label={rotulo}
                    className={compacto ? "w-40" : "w-full sm:w-52"}
                    items={[
                        ...(igualASemana ? [{ id: "semana", label: "Padrão" }] : []),
                        ...DURACOES.map((m) => ({ id: String(m), label: m ? formatarDuracao(m) : "O horário inteiro" })),
                        { id: "personalizada", label: "Personalizada" },
                    ]}
                    selectedKey={personalizada ? "personalizada" : valor === undefined ? "semana" : String(valor)}
                    onSelectionChange={(k) => {
                        if (k === "personalizada") {
                            // Começa da duração atual (ou de 1 h 15, se era o horário inteiro) para a pessoa só ajustar.
                            const base = atual || 75;
                            setPersonalizada(true);
                            mudar(String(Math.floor(base / 60)), String(base % 60));
                            focar(`[data-duracao-horas="${id}"] input`);
                            return;
                        }
                        setPersonalizada(false);
                        onChange(k === "semana" ? undefined : Number(k));
                    }}
                >
                    {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                </Select>
                {personalizada && (
                    <div className="flex items-center gap-2">
                        <div data-duracao-horas={id} className={compacto ? "w-14" : "w-16"}>
                            <Input aria-label={`Horas: ${rotulo.toLowerCase()}`} inputMode="numeric" value={horas} onChange={(v) => mudar(v, minutos)} isInvalid={invalida} />
                        </div>
                        <span className="text-sm text-tertiary">h</span>
                        <div className={compacto ? "w-14" : "w-16"}>
                            <Input aria-label={`Minutos: ${rotulo.toLowerCase()}`} inputMode="numeric" value={minutos} onChange={(v) => mudar(horas, v)} isInvalid={invalida} />
                        </div>
                        <span className="text-sm text-tertiary">min</span>
                    </div>
                )}
            </div>
            {invalida && <p className="text-sm text-error-primary contain-inline-size">De 5 min a 12 h.</p>}
        </div>
    );
}

/** Os intervalos da lista: o tempo de limpar a sala ou trocar o público (21/12/2026). */
const INTERVALOS = [0, 5, 10, 15, 20, 30];

/**
 * Com duração, o intervalo entre as sessões embaixo dela (21/12/2026, Design Weekly, Juliana: "às vezes ele tem alguns
 * minutinhos ali para limpar a sala"). À parte da duração para a sessão não parecer mais longa do que é ("a pessoa vai
 * achar que a sessão dura 1 hora e meia"). Era só a duração, com `({ valor, onChange })`.
 */
export function CampoDuracao({ valor, onChange, intervalo, onIntervalo }: { valor: number; onChange: (minutos: number) => void; intervalo: number; onIntervalo: (minutos: number) => void }) {
    return (
        <Secao icone={Clock} titulo="Duração de cada sessão">
            <SeletorDeDuracao valor={valor} onChange={(m) => onChange(m ?? 0)} rotulo="Duração de cada sessão" />
            <Surgir visivel={valor > 0}>
                <Select
                    label="Intervalo entre sessões"
                    className="w-full sm:w-52"
                    items={INTERVALOS.map((m) => ({ id: String(m), label: m ? formatarDuracao(m) : "Sem intervalo" }))}
                    selectedKey={String(INTERVALOS.includes(intervalo) ? intervalo : 0)}
                    onSelectionChange={(k) => onIntervalo(Number(k))}
                >
                    {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                </Select>
            </Surgir>
        </Secao>
    );
}

/**
 * "Adicionar data" e "Adicionar horário": botão terciário, que tem a área de toque inteira (o de link não tem).
 * A margem negativa põe o "+" na mesma borda do resto da seção, sem perder essa área.
 */
function BotaoDeAdicionar({ children, onClick, "aria-label": rotulo }: { children: ReactNode; onClick: () => void; "aria-label"?: string }) {
    return (
        <Button color="tertiary" size="sm" iconLeading={Plus} onClick={onClick} aria-label={rotulo} className="-ml-3 self-start">
            {children}
        </Button>
    );
}

/**
 * Uma seção do painel, como as do Google Agenda: o ícone e o título numa linha e o conteúdo embaixo, a partir
 * da borda do ícone, sem recuo (pedido do Victor).
 */
export function Secao({ icone: Icone, titulo, erro, children }: { icone: FC<{ className?: string }>; titulo: string; erro?: boolean; children: ReactNode }) {
    return (
        <section className="flex flex-col gap-3" data-erro={erro ? "" : undefined}>
            <div className="flex items-center gap-3">
                <Icone aria-hidden="true" className="size-5 shrink-0 text-fg-quaternary" />
                <h3 className="text-md font-semibold text-primary">{titulo}</h3>
            </div>
            {children}
        </section>
    );
}

/* ---------------- o campo ---------------- */

/**
 * Na prévia do mês, o dia escolhido: "Mudar este dia" cria a data especial dele em Datas especiais, aberta com
 * o horário da semana, e põe o cursor no primeiro horário; numa data especial, "Voltar ao padrão" a tira (REC-13).
 */
export function mudarODia(valor: RegraNoFormulario, dia: string): { valor: RegraNoFormulario; id: string } {
    const daSemana = valor.semana[new Date(`${dia}T12:00`).getDay() as DiaDaSemana] ?? [];
    const id = novoId("data");
    // Quem clica em mudar quer abrir ou mudar o horário: começa aberto, com o da semana (ou 10:00 às 18:00, se o dia fecha na semana).
    const nova: DataEspecial = { id, dia, horarios: daSemana.length ? comIdsNovos(daSemana) : [{ id: novoId("hor"), ...HORARIO_PADRAO }] };
    return { valor: { ...valor, datasEspeciais: [...valor.datasEspeciais, nova] }, id };
}
export const voltarAoPadrao = (valor: RegraNoFormulario, dia: string): RegraNoFormulario => ({ ...valor, datasEspeciais: valor.datasEspeciais.filter((x) => x.dia !== dia) });

export function CampoRecorrencia({
    valor,
    onChange,
    mostrarErros,
    somenteLeitura = false,
    periodo,
    comTotal = true,
    diaEmFoco,
    onEscolherData,
    onMapaDoDia,
    bloqueiosDoDia,
    semDatasEspeciais = false,
    sessoesEmCadaDia = false,
}: {
    valor: RegraNoFormulario;
    onChange: (v: RegraNoFormulario) => void;
    /** Depois do primeiro "Criar evento": os campos com problema ficam marcados. */
    mostrarErros: boolean;
    /** Informações do evento: a agenda não muda depois de criar (REC-14). */
    somenteLeitura?: boolean;
    /** Período: outro campo no lugar de Primeiro dia e Último dia, ou `false` quando o período fica fora (o painel de horários). */
    periodo?: ReactNode | false;
    /** O total de sessões no fim; o painel de horários mostra o total na prévia. */
    comTotal?: boolean;
    /** O dia escolhido na prévia do mês: a linha dele fica marcada em Datas especiais. */
    diaEmFoco?: string | null;
    /** Clicar numa data especial leva a ela no calendário, onde ela se muda. */
    onEscolherData?: (dia: string) => void;
    /** Com mapa de lugar marcado: o ícone de mapa no lugar de copiar, para os setores à venda no dia (21/12/2026). */
    onMapaDoDia?: (dia: DiaDaSemana) => void;
    /** Quantos setores estão bloqueados em cada dia da semana. */
    bloqueiosDoDia?: Partial<Record<DiaDaSemana, number>>;
    /** Sem a seção Datas especiais (21/12/2026, pedido do Victor: "nesse primeiro momento, remova o datas especiais"). */
    semDatasEspeciais?: boolean;
    /**
     * Embaixo de cada dia, em que horas as sessões começam (`sessoesNoDia`), onde a prévia do mês não está ao lado: no
     * Criar evento, fora do painel (22/12/2026).
     */
    sessoesEmCadaDia?: boolean;
}) {
    const transicao = useTransicao();
    const regra = regraDoFormulario(valor);
    // No painel de horários (sem período), só os erros do que ele edita.
    const erro = periodo === false ? erroDosHorarios(valor) : erroDoFormulario(valor);
    const total = regra.inicio && regra.fim && regra.fim >= regra.inicio ? contarSessoes(regra) : 0;
    const perto = total > LIMITES.sessoes * LIMITES.alerta && total <= LIMITES.sessoes;
    const marcar = (campo: ErroDaRegra["campo"]) => mostrarErros && erro?.campo === campo;
    const marcarLinha = (campo: ErroDaRegra["campo"], linha: string) => marcar(campo) && erro?.linha === linha;
    const set = <K extends keyof RegraNoFormulario>(k: K, v: RegraNoFormulario[K]) => onChange({ ...valor, [k]: v });

    /* semana */
    const setDia = (d: DiaDaSemana, horarios: HorarioDaRecorrencia[]) => set("semana", { ...valor.semana, [d]: horarios });
    const primeiroAberto = DIAS_DA_SEMANA.map((x) => valor.semana[x.id]).find((h) => h.length);
    const novoHorario = (horarios: HorarioDaRecorrencia[]): HorarioDaRecorrencia => {
        const ultimo = horarios.at(-1);
        const inicio = ultimo && /^\d\d:\d\d$/.test(ultimo.fim) ? ultimo.fim : HORARIO_PADRAO.inicio;
        return { id: novoId("hor"), inicio, fim: somarHoras(inicio, 4) };
    };
    const adicionarNoDia = (d: DiaDaSemana) => {
        const atuais = valor.semana[d];
        // Abrir um dia fechado traz os horários do primeiro dia aberto: quase sempre é o mesmo horário.
        const novos = atuais.length ? [...atuais, novoHorario(atuais)] : primeiroAberto ? comIdsNovos(primeiroAberto) : [{ id: novoId("hor"), ...HORARIO_PADRAO }];
        setDia(d, novos);
        focar(`[data-horario-id="${novos.at(-1)!.id}"] input`); // era [role="spinbutton"], antes dos campos com máscara
    };
    const copiarDoDia = (d: DiaDaSemana) => {
        const origem = valor.semana[d];
        const destinos = DIAS_DA_SEMANA.filter((x) => x.id !== d && valor.semana[x.id].length);
        if (!destinos.length) {
            toast("Nenhum outro dia aberto. Abra um dia para copiar os horários.");
            return;
        }
        set("semana", { ...valor.semana, ...Object.fromEntries(destinos.map((x) => [x.id, comIdsNovos(origem)])) });
        const nome = DIAS_DA_SEMANA.find((x) => x.id === d)!.longo;
        toast.success(`Horários de ${nome} copiados para ${destinos.length === 1 ? destinos[0].longo : `os outros ${destinos.length} dias abertos`}.`);
    };

    /* datas especiais */
    const setData = (id: string, mudanca: Partial<DataEspecial>) => set("datasEspeciais", valor.datasEspeciais.map((x) => (x.id === id ? { ...x, ...mudanca } : x)));
    const adicionarData = () => {
        const id = novoId("data");
        set("datasEspeciais", [...valor.datasEspeciais, { id, dia: "", horarios: [] }]);
        focar(`[data-data-id="${id}"] input`); // era [role="spinbutton"], antes dos campos com máscara
    };
    /** Abrir uma data fechada traz os horários do dia da semana dela: quase sempre só um pedaço muda. */
    const abrirData = (x: DataEspecial) => {
        const doDiaDaSemana = DATA.test(x.dia) ? valor.semana[new Date(`${x.dia}T12:00`).getDay() as DiaDaSemana] : [];
        setData(x.id, { horarios: doDiaDaSemana.length ? comIdsNovos(doDiaDaSemana) : [{ id: novoId("hor"), ...HORARIO_PADRAO }] });
    };
    const adicionarHorarioNaData = (x: DataEspecial) => {
        const novo = novoHorario(x.horarios);
        setData(x.id, { horarios: [...x.horarios, novo] });
        focar(`[data-horario-id="${novo.id}"] input`); // era [role="spinbutton"], antes dos campos com máscara
    };

    if (somenteLeitura) {
        return (
            <div className="flex flex-col gap-1">
                <p className="text-md font-semibold text-primary">{total.toLocaleString("pt-BR")} sessões</p>
                {textoDaSemana(regra).map((linha) => (
                    <p key={linha} className="text-sm text-secondary">
                        {linha}
                    </p>
                ))}
                <p className="text-sm text-secondary">{textoDaDuracao(regra.duracao, regra.intervalo)}</p>
                {textoDasDatas(regra) && <p className="text-sm text-secondary">{textoDasDatas(regra)}</p>}
                <p className="text-sm text-secondary">
                    De {formatarDiaLongo(regra.inicio)} a {formatarDiaLongo(regra.fim)}.
                </p>
                <p className="text-sm text-tertiary">A agenda se define na criação. Para mudar uma sessão, use Ingressos e produtos.</p>
            </div>
        );
    }

    return (
        // Sem @container: o editor tem a largura do conteúdo no painel (a coluna cinza abraça o que tem dentro), e
        // container query anula essa largura. Os pontos de quebra são os da tela.
        <div className="flex flex-col gap-8">
            {/* Data e hora em campos separados (UI-FRM-008): aqui só datas; os horários vêm depois. */}
            {periodo === false ? null : periodo ?? (
            <div className="grid gap-4 sm:grid-cols-2" data-erro={marcar("periodo") ? "" : undefined}>
                <CampoData
                    label="Primeiro dia"
                    isRequired
                    valor={valor.periodoInicio}
                    minimo={hojeISO()}
                    onChange={(v) => onChange({ ...valor, periodoInicio: v, periodoFim: valor.periodoFim && valor.periodoFim < v ? "" : valor.periodoFim })}
                    isInvalid={marcar("periodo") && !valor.periodoInicio}
                    hint={marcar("periodo") && !valor.periodoInicio ? erro?.texto : undefined}
                />
                <CampoData
                    label="Último dia"
                    isRequired
                    valor={valor.periodoFim}
                    minimo={valor.periodoInicio || hojeISO()}
                    onChange={(v) => set("periodoFim", v)}
                    isInvalid={marcar("periodo") && !!valor.periodoInicio}
                    hint={marcar("periodo") && !!valor.periodoInicio ? erro?.texto : undefined}
                />
            </div>
            )}

            {/* Duração: corta cada horário em sessões (REC-11). O horário inteiro é o padrão de quem vende o dia. */}
            <CampoDuracao valor={valor.duracao} onChange={(m) => set("duracao", m)} intervalo={valor.intervalo ?? 0} onIntervalo={(m) => set("intervalo", m)} />

            {/* A semana: uma linha por dia, como a disponibilidade geral do Google Agenda (REC-10). */}
            {/* Como no Google Agenda: o dia, os horários e as ações numa linha só; fechado, "Fechado" e o +.
                Em largura estreita (celular), os horários descem para a linha de baixo. */}
            <Secao icone={CalendarDate} titulo="Horários de funcionamento" erro={marcar("semana")}>
                <ul className="flex flex-col gap-2">
                    {DIAS_NA_TELA.map((d) => {
                        const horarios = valor.semana[d.id];
                        const aberto = horarios.length > 0;
                        const nome = d.id === 0 || d.id === 6 ? `no ${d.longo}` : `na ${d.longo}`;
                        const invalido = marcarLinha("semana", String(d.id));
                        return (
                            <li key={d.id} className="grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1.5 sm:grid-cols-[2.75rem_auto_1fr]">
                                <span aria-label={maiuscula(d.longo)} className={cx("flex h-9 items-center text-sm font-semibold", aberto ? "text-primary" : "text-quaternary")}>
                                    {d.curto}
                                </span>
                                {/* Sem largura fixa desde 22/12/2026: a coluna tem a largura dos campos, e as ações vêm logo depois (Jana:
                                    "um buraquinho"). Os textos embaixo não alargam a coluna (`contain-inline-size`). Era `sm:w-71`, com o
                                    lugar do tirar guardado em toda linha. */}
                                <div className="col-span-3 row-start-2 flex min-w-0 flex-col gap-1.5 sm:col-span-1 sm:col-start-2 sm:row-start-1">
                                    {aberto ? (
                                        <HorariosDoDia horarios={horarios} nome={d.longo} invalido={invalido} onChange={(h) => setDia(d.id, h)} tirarNaColunaDasAcoes />
                                    ) : (
                                        // Era `<span className="flex h-9 items-center text-sm text-tertiary">Fechado</span>`.
                                        <DiaFechado semVaoNoFim />
                                    )}
                                    {invalido ? (
                                        <p className="text-sm text-error-primary contain-inline-size">{erro?.texto}</p>
                                    ) : (
                                        (() => {
                                            const apoio = [aberto && sessoesEmCadaDia ? sessoesNoDia(horarios, valor.duracao, valor.intervalo ?? 0) : "", apoioDoDia(horarios)].filter(Boolean).join(" ");
                                            return apoio && <p className="text-sm text-tertiary contain-inline-size">{apoio}</p>;
                                        })()
                                    )}
                                </div>
                                <AcoesDoDia
                                    aberto={aberto}
                                    nome={nome}
                                    onFechar={() => setDia(d.id, [])}
                                    onAdicionar={() => adicionarNoDia(d.id)}
                                    onCopiar={() => copiarDoDia(d.id)}
                                    onMapa={onMapaDoDia && (() => onMapaDoDia(d.id))}
                                    setoresBloqueados={bloqueiosDoDia?.[d.id] ?? 0}
                                    className="col-start-3 row-start-1 h-9 justify-self-end sm:justify-self-start"
                                />
                            </li>
                        );
                    })}
                </ul>
                {marcar("semana") && !erro?.linha && <p className="text-sm text-error-primary contain-inline-size">{erro?.texto}</p>}
            </Secao>

            {/* Datas especiais, a partir do "Set Special Hours" (referência do Pinterest), cada uma num cartão (REC-13, pedido
                do Victor em 14/12/2026: "falta um container"): em cima, a data, o interruptor com "Aberto" ou "Fechado" e a
                lixeira; aberta, embaixo, Horários e Duração das sessões, cada um com o seu rótulo. */}
            {!semDatasEspeciais && (
            <Secao icone={CalendarPlus01} titulo="Datas especiais" erro={marcar("datas")}>
                {valor.datasEspeciais.length > 0 && (
                    <ul className="flex flex-col gap-3">
                        <AnimatePresence initial={false}>
                            {valor.datasEspeciais.map((x) => {
                                const invalido = marcarLinha("datas", x.id);
                                const nome = DATA.test(x.dia) ? `em ${formatarDiaLongo(x.dia)}` : "nesta data";
                                const aberta = x.horarios.length > 0;
                                const mensagem = invalido ? erro?.texto : apoioDoDia(x.horarios);
                                return (
                                    <motion.li
                                        key={x.id}
                                        data-data-id={x.id}
                                        // Focável pelo "Mudar este dia" do painel: o foco vai para o cartão inteiro, sem abrir a lista de horas (EVT-242 de eventos).
                                        tabIndex={-1}
                                        className="outline-hidden"
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: "auto" }}
                                        exit={{ opacity: 0, height: 0 }}
                                        transition={transicao}
                                    >
                                        <div
                                            className={cx(
                                                "flex flex-col rounded-xl bg-primary shadow-xs ring-1 transition duration-100 ease-linear",
                                                invalido ? "ring-error_subtle" : x.dia && x.dia === diaEmFoco ? "ring-2 ring-brand" : "ring-secondary",
                                            )}
                                        >
                                            <div className="flex items-center gap-3 p-3">
                                                {/* 11rem: cabe o "DD / MM / AAAA" vazio com o botão do calendário. relative: o rótulo só para
                                                    leitor de tela (absoluto) fica preso aqui, sem esticar a rolagem do painel. */}
                                                <div className="relative w-44 shrink-0">
                                                    <CampoData
                                                        label="Data especial"
                                                        rotuloOculto
                                                        valor={x.dia}
                                                        minimo={valor.periodoInicio || hojeISO()}
                                                        onChange={(v) => setData(x.id, { dia: v })}
                                                        isInvalid={invalido && (!DATA.test(x.dia) || /período|duas vezes/.test(erro?.texto ?? ""))}
                                                    />
                                                </div>
                                                <div className="ml-auto flex items-center gap-1">
                                                    <Toggle
                                                        size="sm"
                                                        aria-label={`Aberto ${nome}`}
                                                        label={aberta ? "Aberto" : "Fechado"}
                                                        isSelected={aberta}
                                                        onChange={(v) => (v ? abrirData(x) : setData(x.id, { horarios: [] }))}
                                                    />
                                                    <ButtonUtility
                                                        size="sm"
                                                        color="tertiary"
                                                        icon={Trash01}
                                                        tooltip="Tirar esta data"
                                                        onClick={() => set("datasEspeciais", valor.datasEspeciais.filter((y) => y.id !== x.id))}
                                                        className="ml-1"
                                                    />
                                                </div>
                                            </div>
                                            {aberta && (
                                                <div className="flex flex-col gap-4 px-3 pb-3">
                                                    <div className="flex flex-col gap-1.5">
                                                        <span className="text-sm font-medium text-secondary">Horários</span>
                                                        <HorariosDoDia horarios={x.horarios} nome={DATA.test(x.dia) ? formatarDiaLongo(x.dia) : "data"} invalido={invalido} onChange={(h) => setData(x.id, { horarios: h })} />
                                                        <BotaoDeAdicionar aria-label={`Adicionar horário ${nome}`} onClick={() => adicionarHorarioNaData(x)}>
                                                            Adicionar horário
                                                        </BotaoDeAdicionar>
                                                    </div>
                                                    <div className="flex flex-col gap-1.5">
                                                        <span className="text-sm font-medium text-secondary">Duração das sessões</span>
                                                        <SeletorDeDuracao key={x.id} compacto igualASemana rotulo={`Duração das sessões ${nome}`} valor={x.duracao} onChange={(m) => setData(x.id, { duracao: m })} />
                                                    </div>
                                                </div>
                                            )}
                                            {mensagem && (
                                                <p className={cx("px-3 pb-3 text-sm contain-inline-size", invalido ? "text-error-primary" : "text-tertiary")}>{mensagem}</p>
                                            )}
                                        </div>
                                    </motion.li>
                                );
                            })}
                        </AnimatePresence>
                    </ul>
                )}
                <BotaoDeAdicionar onClick={adicionarData}>Adicionar data</BotaoDeAdicionar>
            </Secao>
            )}

            {/* Quantas sessões a regra gera: muda a cada escolha (REC-12). Perto ou acima do limite, avisa antes de salvar (REC-30). */}
            {comTotal && total > 0 && (
                <div aria-live="polite" className="flex flex-col gap-1">
                    <p className="text-md font-semibold text-primary">
                        {total.toLocaleString("pt-BR")} {total === 1 ? "sessão" : "sessões"}
                    </p>
                    <p className="text-sm text-secondary">
                        De {formatarDiaLongo(regra.inicio)} a {formatarDiaLongo(regra.fim)}. {textoDaDuracao(regra.duracao, regra.intervalo)}
                    </p>
                    {erro?.campo === "limite" ? (
                        <p className="text-sm text-error-primary" data-erro="">
                            {erro.texto}
                        </p>
                    ) : perto ? (
                        <p className="text-sm text-warning-primary">
                            Perto do limite de {LIMITES.sessoes.toLocaleString("pt-BR")} sessões por evento. Dá para criar, mas sobra pouco para mais horários.
                        </p>
                    ) : (
                        <p className="text-sm text-tertiary">Ao criar, as sessões são geradas em segundo plano. Você acompanha o progresso em Ingressos e produtos.</p>
                    )}
                </div>
            )}
        </div>
    );
}
