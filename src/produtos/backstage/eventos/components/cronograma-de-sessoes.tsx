import { useEffect, useRef, useState } from "react";
import { Check, Plus, XClose } from "@untitledui/icons";
import { Dialog as AriaDialog, DialogTrigger as AriaDialogTrigger, Popover as AriaPopover } from "react-aria-components";
import { parseDate } from "@internationalized/date";
import { Calendar } from "@/components/application/date-picker/calendar";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Tag, TagGroup, TagList } from "@/components/base/tags/tags";
import { cx } from "@/utils/cx";
import { horaCompleta, SeletorDeHora } from "../../components/campos-de-data-e-hora";

/*
 * Cronograma de sessões (EVT-89, EVT-175). Desde 18/12/2026, no desenho que saiu das referências do Pinterest
 * (o editor de "working hours" é o mais próximo): uma linha por dia do evento, todos eles, numa grade de duas
 * colunas, a data sempre na mesma largura à esquerda e os horários alinhados à direita, com uma linha fina
 * entre os dias. Dia sem sessão fica apagado, com "Adicionar horário" na própria linha; dia com sessões mostra
 * as etiquetas com o X e um "+" no fim da fila. A sessão grava só o início.
 */

/** Quantos dias o cronograma mostra antes do "Carregar mais" (EVT-175). */
/** Até aqui os dias cabem em botões; passando disso, o calendário. */
const DIAS_EM_BOTOES = 7;
const DIAS_POR_VEZ = 10;

export interface SessaoExtra {
    id: number;
    /** Início, ISO local `AAAA-MM-DDTHH:mm`. */
    valor: string;
    /** Horário de fim `HH:mm` das sessões gravadas antes de 14/12/2026. As novas não têm (só o início, EVT-175). */
    fim: string;
}

const diasEntre = (inicio: string, fim: string) => {
    const dias: string[] = [];
    const d = new Date(`${inicio.slice(0, 10)}T12:00`);
    const ultimo = new Date(`${fim.slice(0, 10)}T12:00`);
    while (d <= ultimo) {
        dias.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
        d.setDate(d.getDate() + 1);
    }
    return dias;
};

const partes = (d: string) => {
    const data = new Date(`${d}T12:00`);
    const semana = new Intl.DateTimeFormat("pt-BR", { weekday: "short" }).format(data).replace(".", "");
    const mes = new Intl.DateTimeFormat("pt-BR", { month: "short" }).format(data).replace(".", "");
    return { semana: semana.charAt(0).toUpperCase() + semana.slice(1), numero: data.getDate(), mes: mes.charAt(0).toUpperCase() + mes.slice(1), ano: data.getFullYear() };
};
/** O dia num botão: "Sex, 20 de mar". */
const rotuloCurto = (d: string) => {
    const p = partes(d);
    return `${p.semana}, ${p.numero} de ${p.mes}`;
};
const porExtenso = (d: string) => new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" }).format(new Date(`${d}T12:00`));

/** A folhinha deitada: dia da semana, o número em destaque, o mês e o ano. */
function Folhinha({ d }: { d: string }) {
    const p = partes(d);
    return (
        <span className="inline-flex w-36 shrink-0 items-baseline gap-1.5 tabular-nums" aria-hidden="true">
            <span className="text-sm text-tertiary">{p.semana}</span>
            <span className="text-xl font-semibold text-primary">{p.numero}</span>
            <span className="text-sm font-medium text-secondary">{p.mes}</span>
            <span className="text-sm text-tertiary">{p.ano}</span>
        </span>
    );
}

/**
 * A primeira sessão é o próprio começo do evento (18/12/2026, pedido do Victor): assim que a data e a hora de
 * início existem, este quadro aparece embaixo delas com essa sessão, só com o dia e a hora de começar, e o
 * convite para criar as outras. Quem aceita o convite passa a mexer no cronograma inteiro.
 */
export function PrimeiraSessao({ inicio, item, onAdicionar }: { inicio: string; item: string; onAdicionar: () => void }) {
    const plural = item === "sessão" ? "sessões" : "largadas";
    const d = inicio.slice(0, 10);
    return (
        <div className="flex flex-col gap-4">
            <ul className="flex flex-col gap-4" aria-label={`${plural.charAt(0).toUpperCase()}${plural.slice(1)} por dia`}>
                <li className="flex flex-wrap items-center gap-4" aria-label={`${porExtenso(d)}, às ${inicio.slice(11, 16)}`}>
                    <Folhinha d={d} />
                    <span className="text-md text-primary tabular-nums">{inicio.slice(11, 16)}</span>
                </li>
            </ul>
            <Button size="md" color="secondary" iconLeading={Plus} className="self-start" onClick={onAdicionar}>
                {`Criar mais ${plural}`}
            </Button>
        </div>
    );
}

interface CronogramaProps {
    inicio: string;
    fim: string;
    sessoes: SessaoExtra[];
    onChange: (sessoes: SessaoExtra[]) => void;
    /** Vocabulário: "sessão" ou "largada" (evento esportivo). */
    item: string;
}

export function CronogramaDeSessoes({ inicio, fim, sessoes, onChange, item }: CronogramaProps) {
    const dias = diasEntre(inicio, fim);
    const plural = item === "sessão" ? "sessões" : "largadas";
    // O horário que está nascendo: o dia e o que já foi digitado. Some ao confirmar ou descartar.
    const [rascunho, setRascunho] = useState<{ dia: string; hora: string; tentou: boolean } | null>(null);
    const [limite, setLimite] = useState(DIAS_POR_VEZ);
    // Todos os dias do evento viram linha (18/12/2026): o dia sem sessão não some, fica apagado com o convite
    // na própria linha. Antes só os dias com sessão eram linha, e os outros, botões soltos embaixo.
    const visiveis = dias.slice(0, Math.max(limite, rascunho ? dias.indexOf(rascunho.dia) + 1 : 0));
    const horariosDe = (d: string) => sessoes.filter((s) => s.valor.slice(0, 10) === d).sort((a, b) => a.valor.localeCompare(b.valor));

    const repetida = !!rascunho?.hora && sessoes.some((s) => s.valor === `${rascunho.dia}T${rascunho.hora}`);
    /* O campo de hora só manda a hora ao sair dele (20/12/2026, campos com máscara): o Enter traz o que está
       escrito. Era: const confirmar = () => { if (!rascunho) return; if (!rascunho.hora || repetida) ... } */
    const confirmar = (escrita?: string) => {
        if (!rascunho) return;
        const hora = escrita ?? rascunho.hora;
        const jaExiste = !!hora && sessoes.some((s) => s.valor === `${rascunho.dia}T${hora}`);
        if (!hora || jaExiste) return setRascunho({ ...rascunho, hora, tentou: true });
        onChange([...sessoes, { id: Date.now(), valor: `${rascunho.dia}T${hora}`, fim: "" }]);
        setRascunho(null);
    };
    const novaNoDia = (d: string) => setRascunho({ dia: d, hora: "", tentou: false });
    const faltam = dias.length - visiveis.length;

    return (
        <div className="flex flex-col gap-3">
            {/* O título "Cronograma de sessões" saiu daqui em 18/12/2026: as sessões ganharam a própria caixa na
                tela, e dois títulos seguidos diziam a mesma coisa duas vezes. Saiu também o convite de quando
                não havia sessão nenhuma ("Sem pelo menos uma sessão, o evento não pode ser criado."): cada linha
                já convida no lugar dela, e o erro de criar sem sessão se diz embaixo do cronograma. */}
            <ul className="flex flex-col" aria-label={`${plural.charAt(0).toUpperCase()}${plural.slice(1)} por dia`}>
                {visiveis.map((d, i) => (
                    <LinhaDoDia
                        key={d}
                        d={d}
                        item={item}
                        ultima={i === visiveis.length - 1}
                        horarios={horariosDe(d)}
                        rascunho={rascunho?.dia === d ? rascunho : null}
                        repetida={rascunho?.dia === d && repetida}
                        onRemover={(id) => onChange(sessoes.filter((s) => s.id !== id))}
                        onNovoHorario={() => novaNoDia(d)}
                        onRascunho={(hora) => setRascunho((r) => (r ? { ...r, hora, tentou: false } : r))}
                        onConfirmar={confirmar}
                        onDescartar={() => setRascunho(null)}
                    />
                ))}
            </ul>

            {faltam > 0 && (
                <Button size="sm" color="link-gray" className="self-start" onClick={() => setLimite((n) => n + DIAS_POR_VEZ)}>
                    {`Carregar mais (${faltam} ${faltam === 1 ? "dia" : "dias"})`}
                </Button>
            )}

            {/* Saíram daqui em 18/12/2026 os botões com a data dos dias sem sessão e, acima de sete dias, o
                calendário de "Adicionar sessão": agora todo dia do evento tem a sua linha, com o convite nela.
                O calendário (EscolherDia) continua no arquivo, sem uso, enquanto a decisão não fecha. */}
        </div>
    );
}

/**
 * Uma linha por dia: a data numa coluna de largura fixa à esquerda, os horários em etiquetas à direita e, no
 * fim da fila, o "+" (ou "Adicionar horário" por extenso, quando o dia ainda não tem nenhum).
 */
function LinhaDoDia({
    d,
    item,
    horarios,
    rascunho,
    repetida,
    ultima,
    onRemover,
    onNovoHorario,
    onRascunho,
    onConfirmar,
    onDescartar,
}: {
    d: string;
    item: string;
    horarios: SessaoExtra[];
    rascunho: { hora: string; tentou: boolean } | null;
    repetida: boolean;
    /** Última linha da lista: sem a linha fina embaixo. */
    ultima: boolean;
    onRemover: (id: number) => void;
    onNovoHorario: () => void;
    onRascunho: (hora: string) => void;
    onConfirmar: (escrita?: string) => void;
    onDescartar: () => void;
}) {
    const campo = useRef<HTMLDivElement>(null);
    // O campo nasce com o cursor nele, um quadro depois de aparecer (CEV-20).
    useEffect(() => {
        if (!rascunho) return;
        // Era '[role="spinbutton"]', antes dos campos com máscara (20/12/2026).
        const id = requestAnimationFrame(() => campo.current?.querySelector<HTMLElement>("input")?.focus());
        return () => cancelAnimationFrame(id);
    }, [!!rascunho]);
    const erro = rascunho?.tentou ? (repetida ? `Já existe uma ${item} nesse dia e horário.` : "Escolha o horário de início.") : repetida ? `Já existe uma ${item} nesse dia e horário.` : null;

    const p = partes(d);
    const vazio = horarios.length === 0 && !rascunho;
    return (
        <li className={cx("grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-4 py-2.5", !ultima && "border-b border-secondary")} aria-label={porExtenso(d)}>
            <span className="tabular-nums" aria-hidden="true">
                <span className={cx("text-md", vazio ? "text-tertiary" : "text-primary")}>{`${p.semana}, ${p.numero}`}</span>
                <span className="text-md text-tertiary">{` ${p.mes}`}</span>
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex min-h-9 flex-wrap items-center gap-2">
                    {horarios.length > 0 && (
                        <TagGroup label={`Horários de ${porExtenso(d)}`} size="md" onRemove={(keys) => [...keys].forEach((k) => onRemover(Number(k)))} className="contents">
                            <TagList className="contents" items={horarios.map((s) => ({ id: s.id, hora: s.valor.slice(11, 16) }))}>
                                {(s) => (
                                    <Tag id={s.id} textValue={`${item} das ${s.hora}`}>
                                        <span className="tabular-nums">{s.hora}</span>
                                    </Tag>
                                )}
                            </TagList>
                        </TagGroup>
                    )}
                    {rascunho ? (
                        <div
                            ref={campo}
                            className="flex items-center gap-1"
                            // Enter confirma (na captura: o campo de hora do react-aria segura o Enter); Esc com a lista
                            // de horários fechada descarta.
                            onKeyDownCapture={(e) => {
                                if (e.key !== "Enter") return;
                                e.preventDefault();
                                e.stopPropagation();
                                const escrita = e.target instanceof HTMLInputElement ? horaCompleta(e.target.value) : "";
                                onConfirmar(escrita || undefined);
                            }}
                            onKeyDown={(e) => {
                                if (e.key === "Escape" && !e.defaultPrevented) onDescartar();
                            }}
                        >
                            <SeletorDeHora label={`Horário de início da nova ${item}`} rotuloOculto tamanho="sm" valor={rascunho.hora} onChange={onRascunho} isInvalid={!!erro} className="w-28" />
                            <ButtonUtility icon={Check} size="sm" color="secondary" tooltip={`Confirmar ${item}`} onClick={() => onConfirmar()} />
                            <ButtonUtility icon={XClose} size="sm" color="tertiary" tooltip="Descartar" onClick={onDescartar} />
                        </div>
                    ) : vazio ? (
                        // Dia ainda sem nenhum horário: o convite por extenso, que é o que a linha tem a oferecer.
                        // Sem moldura (link-gray), para começar na mesma coluna das etiquetas das linhas de cima.
                        <Button size="sm" color="link-gray" iconLeading={Plus} onClick={onNovoHorario}>
                            Adicionar horário
                        </Button>
                    ) : (
                        // Com horários na linha, o "+" no fim da fila basta: o texto repetido em toda linha virava ruído.
                        <ButtonUtility icon={Plus} size="sm" color="tertiary" tooltip={`Adicionar horário em ${porExtenso(d)}`} onClick={onNovoHorario} />
                    )}
                </div>
                {erro && <p className="text-sm text-error-primary">{erro}</p>}
            </div>
        </li>
    );
}

/** "Adicionar sessão": um calendário só com os dias do evento; os que já têm sessão ficam marcados (CEV-20). */
function EscolherDia({ dias, comSessao, item, onEscolher }: { dias: string[]; comSessao: string[]; item: string; onEscolher: (d: string) => void }) {
    const [aberto, setAberto] = useState(false);
    return (
        <AriaDialogTrigger isOpen={aberto} onOpenChange={setAberto}>
            <Button size="md" color="secondary" iconLeading={Plus} className="w-full">
                {`Adicionar ${item}`}
            </Button>
            <AriaPopover
                placement="bottom"
                offset={8}
                className={({ isEntering, isExiting }) => cx("z-50 will-change-transform", isEntering && "duration-150 ease-out animate-in fade-in", isExiting && "duration-100 ease-in animate-out fade-out")}
            >
                <AriaDialog aria-label={`Dia da nova ${item}`} className="rounded-2xl bg-primary px-6 py-5 shadow-xl ring ring-secondary_alt outline-hidden">
                    <Calendar
                        aria-label={`Dia da nova ${item}`}
                        minValue={parseDate(dias[0])}
                        maxValue={parseDate(dias[dias.length - 1])}
                        defaultFocusedValue={parseDate(dias[0])}
                        highlightedDates={comSessao.map((d) => parseDate(d))}
                        onChange={(v) => {
                            if (!v) return;
                            onEscolher(v.toString());
                            setAberto(false);
                        }}
                    >
                        <p className="text-sm text-tertiary">{`Só os dias do evento. Os que já têm ${item === "sessão" ? "sessão" : "largada"} estão marcados.`}</p>
                    </Calendar>
                </AriaDialog>
            </AriaPopover>
        </AriaDialogTrigger>
    );
}
