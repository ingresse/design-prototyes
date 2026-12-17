import { type ReactNode, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { parseDate, parseTime, type Time } from "@internationalized/date";
import { Calendar as CalendarIcon, Clock } from "@untitledui/icons";
import type { DateValue } from "react-aria-components";
import {
    Button as AriaButton,
    DateInput as AriaDateInput,
    DatePicker as AriaDatePicker,
    DatePickerStateContext,
    DateSegment as AriaDateSegment,
    Dialog as AriaDialog,
    Group as AriaGroup,
    ListBox as AriaListBox,
    Popover as AriaPopover,
    TimeField as AriaTimeField,
} from "react-aria-components";
import { Calendar } from "@/components/application/date-picker/calendar";
import { HintText } from "@/components/base/input/hint-text";
import { Input } from "@/components/base/input/input";
import { Label } from "@/components/base/input/label";
import { Popover } from "@/components/base/select/popover";
import { SelectItem } from "@/components/base/select/select-item";
import { cx } from "@/utils/cx";

/*
 * Data e hora em dois campos (UI-FRM-008): a data num campo com calendário e digitação, a hora num
 * campo próprio ao lado. Composto do DS: DatePicker do React Aria com Label, HintText e Calendar do
 * DS; a hora usa o Input do DS.
 */

const segmento = (isPlaceholder: boolean, type: string) =>
    cx(
        "rounded px-0.5 text-primary tabular-nums caret-transparent focus:bg-brand-solid focus:font-medium focus:text-white focus:outline-hidden",
        isPlaceholder && "text-placeholder uppercase",
        type === "literal" && "text-fg-quaternary",
    );

/** Clicar em qualquer ponto do campo abre o calendário (UI-FRM-001); o foco segue no segmento para digitar. */
const GrupoClicavel = ({ children }: { children: ReactNode }) => {
    const state = useContext(DatePickerStateContext);
    return (
        <AriaGroup
            onClickCapture={(e) => {
                if (e.detail === 0 || state?.isOpen) return;
                state?.open();
            }}
            className={({ isFocusWithin, isInvalid }) =>
                cx(
                    "relative flex w-full cursor-pointer items-center rounded-lg bg-primary shadow-xs ring-1 ring-primary transition-shadow duration-100 ease-linear ring-inset",
                    (isFocusWithin || state?.isOpen) && "ring-2 ring-brand",
                    isInvalid && "ring-error_subtle",
                    isInvalid && isFocusWithin && "ring-2 ring-error",
                )
            }
        >
            {children}
        </AriaGroup>
    );
};

interface CampoDataProps {
    label: string;
    /** `AAAA-MM-DD` ou vazio. */
    valor: string;
    onChange: (v: string) => void;
    isRequired?: boolean;
    isInvalid?: boolean;
    hint?: ReactNode;
    /** `AAAA-MM-DD`: dias antes dele ficam bloqueados. */
    minimo?: string;
    className?: string;
    /** Rótulo só para leitor de tela, quando o contexto já diz o que é (a lista de datas especiais). */
    rotuloOculto?: boolean;
}

/** Só a data: segmentos digitáveis e calendário; escolher o dia fecha o calendário. */
export function CampoData({ label, valor, onChange, isRequired, isInvalid, hint, minimo, className, rotuloOculto }: CampoDataProps) {
    let value: DateValue | null = null;
    try {
        value = valor ? parseDate(valor) : null;
    } catch {
        value = null;
    }
    return (
        <AriaDatePicker
            value={value}
            onChange={(v) => onChange(v ? v.toString() : "")}
            minValue={minimo ? parseDate(minimo) : undefined}
            isRequired={isRequired}
            isInvalid={isInvalid}
            granularity="day"
            className={cx("flex w-full flex-col gap-1.5", className)}
        >
            <Label isRequired={isRequired} isInvalid={isInvalid} className={rotuloOculto ? "sr-only" : undefined}>
                {label}
            </Label>
            <GrupoClicavel>
                <AriaDateInput className="flex w-full py-2 pr-1 pl-3 text-md">
                    {(s) => <AriaDateSegment segment={s} className={segmento(s.isPlaceholder, s.type)} />}
                </AriaDateInput>
                <AriaButton
                    aria-label="Abrir calendário"
                    className="mr-1 flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-fg-quaternary outline-focus-ring transition duration-100 ease-linear hover:bg-primary_hover hover:text-fg-quaternary_hover focus-visible:outline-2"
                >
                    <CalendarIcon className="size-5" />
                </AriaButton>
            </GrupoClicavel>
            {hint && <HintText isInvalid={isInvalid}>{hint}</HintText>}
            <AriaPopover
                offset={6}
                placement="bottom start"
                className={({ isEntering, isExiting }) =>
                    cx(
                        "w-(--trigger-width) min-w-[288px] overflow-y-auto rounded-2xl will-change-transform",
                        isEntering && "duration-150 ease-out animate-in fade-in motion-reduce:animate-none",
                        isExiting && "duration-100 ease-in animate-out fade-out motion-reduce:animate-none",
                    )
                }
            >
                <AriaDialog
                    aria-label={label}
                    className={cx(
                        "rounded-2xl bg-primary p-4 shadow-xl ring ring-secondary_alt outline-hidden",
                        "[&_table]:w-full [&_table]:table-fixed [&_th>div]:w-full [&_[role=gridcell]>div]:h-10 [&_[role=gridcell]>div]:w-full [&_[role=gridcell]>div>div]:mx-auto [&_[role=gridcell]>div>div]:size-10",
                    )}
                >
                    {/* Sem a linha de data digitada do Calendar: o próprio campo é a entrada digitável. */}
                    <Calendar>
                        <></>
                    </Calendar>
                </AriaDialog>
            </AriaPopover>
        </AriaDatePicker>
    );
}

/** O relógio nativo do campo de hora acompanha o tema; sem isso, fica escuro sobre o fundo escuro. */
const HORA_COM_CONTRASTE = "[color-scheme:light] dark:[color-scheme:dark]";

interface CampoHoraProps {
    label: string;
    /** `HH:mm` ou vazio. */
    valor: string;
    onChange: (v: string) => void;
    isRequired?: boolean;
    isInvalid?: boolean;
    hint?: string;
}

/** Só a hora, 24 h, digitável: o mesmo campo de hora do Criar evento. */
export function CampoHora({ label, valor, onChange, isRequired, isInvalid, hint }: CampoHoraProps) {
    // Com erro, o ícone de alerta do Input ocupa o fim do campo: o relógio nativo sai para não ficar por baixo.
    const inputClassName = cx(HORA_COM_CONTRASTE, isInvalid && "[&::-webkit-calendar-picker-indicator]:hidden");
    return <Input label={label} type="time" inputClassName={inputClassName} isRequired={isRequired} value={valor} onChange={onChange} isInvalid={isInvalid} hint={hint} />;
}

/* ---------------- seletor de hora ---------------- */

const doisDigitos = (n: number) => String(n).padStart(2, "0");
/** Os horários da lista: de 15 em 15 minutos, o dia inteiro. */
const HORAS_DA_LISTA = Array.from({ length: 96 }, (_, i) => `${doisDigitos(Math.floor(i / 4))}:${doisDigitos((i % 4) * 15)}`);

interface SeletorDeHoraProps {
    label: string;
    /** `HH:mm` ou vazio. */
    valor: string;
    onChange: (v: string) => void;
    isRequired?: boolean;
    isInvalid?: boolean;
    hint?: ReactNode;
    /** Rótulo só para leitor de tela, quando a linha já diz de quando é a hora. */
    rotuloOculto?: boolean;
    tamanho?: "sm" | "md";
    className?: string;
}

/**
 * O seletor de hora padrão (pedido do Victor): pode digitar ou escolher. Os segmentos são os mesmos do
 * CampoData (24 h, digitáveis); tocar no campo abre a lista de 15 em 15 minutos, que rola até a hora do campo.
 * Escolher um horário, tocar fora, Esc ou Tab fecham a lista. Alt + seta para baixo abre pelo teclado.
 * Composto do DS: Label, HintText, o Popover e o SelectItem do Select.
 */
export function SeletorDeHora({ label, valor, onChange, isRequired, isInvalid, hint, rotuloOculto, tamanho = "md", className }: SeletorDeHoraProps) {
    const grupo = useRef<HTMLDivElement>(null);
    const lista = useRef<HTMLElement>(null);
    const [aberta, setAberta] = useState(false);
    // O mesmo objeto enquanto a hora não muda: o campo do React Aria compara por referência e, com um
    // objeto novo a cada render, descartava o que estava sendo digitado.
    const value = useMemo<Time | null>(() => {
        try {
            return valor ? parseTime(valor) : null;
        } catch {
            return null;
        }
    }, [valor]);

    // Tocar fora do campo e da lista fecha.
    useEffect(() => {
        if (!aberta) return;
        const fora = (e: PointerEvent) => {
            const alvo = e.target as Node;
            if (!grupo.current?.contains(alvo) && !lista.current?.contains(alvo)) setAberta(false);
        };
        document.addEventListener("pointerdown", fora, true);
        return () => document.removeEventListener("pointerdown", fora, true);
    }, [aberta]);

    // A lista rola até a hora do campo (ou a primeira depois dela) ao abrir e ao digitar; vazia, começa da
    // meia-noite. Os itens chegam alguns quadros depois do popover: tenta até eles aparecerem.
    const idDaLista = useId();
    useEffect(() => {
        if (!aberta || !valor) return;
        const alvo = HORAS_DA_LISTA.find((h) => h >= valor) ?? HORAS_DA_LISTA.at(-1);
        let quadro = 0;
        let pedido = 0;
        const rolar = () => {
            const caixaDaLista = document.getElementById(idDaLista);
            const caixa = caixaDaLista?.parentElement;
            const item = caixaDaLista?.querySelector<HTMLElement>(`[data-key="${alvo}"]`);
            if (caixa && item && caixa.scrollHeight > caixa.clientHeight) {
                caixa.scrollTop = item.offsetTop - caixa.clientHeight / 2 + item.offsetHeight / 2;
                return;
            }
            if (quadro++ < 20) pedido = requestAnimationFrame(rolar);
        };
        pedido = requestAnimationFrame(rolar);
        return () => cancelAnimationFrame(pedido);
    }, [aberta, valor]);

    const escolher = (h: string) => {
        onChange(h);
        setAberta(false);
        grupo.current?.querySelector<HTMLElement>('[role="spinbutton"]')?.focus();
    };

    return (
        <AriaTimeField
            value={value}
            onChange={(t) => onChange(t ? `${doisDigitos(t.hour)}:${doisDigitos(t.minute)}` : "")}
            hourCycle={24}
            shouldForceLeadingZeros
            isRequired={isRequired}
            isInvalid={isInvalid}
            className={cx("relative flex flex-col gap-1.5", className)}
        >
            <Label isRequired={isRequired} isInvalid={isInvalid} className={rotuloOculto ? "sr-only" : undefined}>
                {label}
            </Label>
            <AriaGroup
                ref={grupo}
                // Na captura: o segmento segura o toque (é ele que recebe o foco para digitar).
                onPointerDownCapture={() => setAberta(true)}
                // Tocar no relógio ou nas bordas também põe o cursor na hora, para digitar.
                onClick={(e) => {
                    if ((e.target as HTMLElement).getAttribute("role") !== "spinbutton") grupo.current?.querySelector<HTMLElement>('[role="spinbutton"]')?.focus();
                }}
                onKeyDown={(e) => {
                    // Com a lista aberta, o Esc fecha só ela, não o painel em volta.
                    if (e.key === "Escape" && aberta) {
                        e.stopPropagation();
                        setAberta(false);
                    }
                    if (e.key === "Tab") setAberta(false);
                    if (e.key === "ArrowDown" && e.altKey) setAberta(true);
                }}
                className={({ isFocusWithin, isInvalid }) =>
                    cx(
                        "relative flex w-full cursor-text items-center rounded-lg bg-primary pl-3 shadow-xs ring-1 ring-primary transition-shadow duration-100 ease-linear ring-inset",
                        (isFocusWithin || aberta) && "ring-2 ring-brand",
                        isInvalid && "ring-error_subtle",
                        isInvalid && isFocusWithin && "ring-2 ring-error",
                    )
                }
            >
                {/* Margem no ícone, não gap no grupo: o campo escondido do React Aria também é filho e ganharia espaço. */}
                <Clock aria-hidden="true" className={cx("pointer-events-none shrink-0 text-fg-quaternary", tamanho === "sm" ? "mr-1.5 size-4" : "mr-2 size-5")} />
                <AriaDateInput className={cx("flex w-full py-2", tamanho === "sm" ? "pr-2 text-sm" : "pr-3 text-md")}>
                    {(s) => <AriaDateSegment segment={s} className={segmento(s.isPlaceholder, s.type)} />}
                </AriaDateInput>
            </AriaGroup>
            {hint && <HintText isInvalid={isInvalid}>{hint}</HintText>}
            {/* Sem foco preso: o foco fica nos segmentos para digitar; a lista é para tocar. */}
            <Popover size="md" triggerRef={grupo} isOpen={aberta} onOpenChange={setAberta} isNonModal placement="bottom start" ref={lista} className="min-w-32">
                <AriaListBox
                    id={idDaLista}
                    aria-label={`${label}: horários`}
                    selectionMode="single"
                    selectedKeys={value ? [valor] : []}
                    onSelectionChange={(chaves) => {
                        const h = [...(chaves as Set<string>)][0];
                        if (h) escolher(String(h));
                        else setAberta(false);
                    }}
                    className="outline-hidden"
                >
                    {HORAS_DA_LISTA.map((h) => (
                        <SelectItem key={h} id={h} label={h} />
                    ))}
                </AriaListBox>
            </Popover>
        </AriaTimeField>
    );
}
