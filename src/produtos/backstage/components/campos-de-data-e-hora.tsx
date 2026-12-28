import { type ReactNode, type RefObject, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { type CalendarDate, getLocalTimeZone, parseDate, parseTime, type Time, today } from "@internationalized/date";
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
    Input as AriaInput,
    ListBox as AriaListBox,
    Popover as AriaPopover,
    TextField as AriaTextField,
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

/**
 * Só a data: segmentos digitáveis e calendário; escolher o dia fecha o calendário. Substituída em 20/12/2026 pelo
 * `CampoData` com máscara (pedido do Victor: "tenho que poder escrever normalmente com a barrinha vertical, a
 * diferença é que o campo tem máscara aplicada"); fica aqui enquanto a decisão não fecha.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function CampoDataEmSegmentos({ label, valor, onChange, isRequired, isInvalid, hint, minimo, className, rotuloOculto }: CampoDataProps) {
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
    /** Nasce com o cursor e a lista aberta (o horário novo do cronograma de sessões). */
    abrirAoMontar?: boolean;
    /** Sem hora no campo, a lista abre rolada até esta (`HH:mm`), em vez do começo do dia. */
    perto?: string;
    /**
     * Uma ação dentro da caixa, depois da hora, separada por uma linha (28/12/2026, o X de tirar a sessão no
     * cronograma, pedido do Victor com o print). Tocar nela não abre a lista de horários.
     */
    acaoNoFim?: ReactNode;
}

/**
 * O seletor de hora padrão (pedido do Victor): pode digitar ou escolher. Os segmentos são os mesmos do
 * CampoData (24 h, digitáveis); tocar no campo abre a lista de 15 em 15 minutos, que rola até a hora do campo.
 * Escolher um horário, tocar fora, Esc ou Tab fecham a lista. Alt + seta para baixo abre pelo teclado.
 * Composto do DS: Label, HintText, o Popover e o SelectItem do Select.
 */
// Substituído em 20/12/2026 pelo `SeletorDeHora` com máscara e lista filtrada; fica aqui enquanto a decisão não fecha.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function SeletorDeHoraEmSegmentos({ label, valor, onChange, isRequired, isInvalid, hint, rotuloOculto, tamanho = "md", className }: SeletorDeHoraProps) {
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

/* ---------------- campos com máscara (20/12/2026) ---------------- */

/*
 * Data e hora como campos de texto comuns, com cursor, seleção e apagar como em qualquer campo, e uma máscara que
 * põe as barras e os dois-pontos (pedido do Victor em 20/12/2026). Antes eram segmentos do React Aria, um bloco por
 * parte, sem cursor. O celular abre o teclado numérico.
 */

interface Mascara {
    /** Quantos dígitos cada parte tem. */
    partes: number[];
    separador: string;
    /** O maior primeiro dígito de cada parte de dois: acima dele, a parte já está inteira ("4" no dia é "04"). */
    teto: number[];
}

const MASCARA_DA_DATA: Mascara = { partes: [2, 2, 4], separador: "/", teto: [3, 1, 9] };
const MASCARA_DA_HORA: Mascara = { partes: [2, 2], separador: ":", teto: [2, 5] };

/**
 * O texto digitado com a máscara: "29012027" é "29/01/2027", "2030" é "20:30". Um separador digitado fecha a parte
 * ("1/" é "01/", "9:" é "09:"), e o separador da máscara só aparece quando a parte seguinte começa, para o apagar
 * não esbarrar nele.
 */
function aplicarMascara(bruto: string, { partes, separador, teto }: Mascara): string {
    const valores = partes.map(() => "");
    let i = 0;
    for (const c of bruto) {
        if (/\d/.test(c)) {
            if (valores[i].length === partes[i]) {
                if (i === partes.length - 1) break;
                i++;
            }
            valores[i] += c;
            if (partes[i] === 2 && valores[i].length === 1 && Number(c) > teto[i]) {
                valores[i] = `0${c}`;
                if (i < partes.length - 1) i++;
            }
        } else if (valores[i].length > 0 && i < partes.length - 1) {
            valores[i] = valores[i].padStart(partes[i] === 2 ? 2 : valores[i].length, "0");
            i++;
        }
    }
    return valores.slice(0, i + 1).join(separador);
}

/** Onde o cursor fica depois da máscara: depois do mesmo número de dígitos que havia antes dele. */
function cursorDepois(bruto: string, cursor: number, mascarado: string): number {
    if (cursor >= bruto.length) return mascarado.length;
    const antes = bruto.slice(0, cursor).replace(/\D/g, "").length;
    if (antes === 0) return 0;
    let n = 0;
    for (let k = 0; k < mascarado.length; k++) {
        if (/\d/.test(mascarado[k]) && ++n === antes) return k + 1;
    }
    return mascarado.length;
}

/** O texto do campo com a máscara e o cursor no lugar certo depois de cada tecla. */
function useTextoComMascara(mascara: Mascara, inicial: string) {
    const [texto, setTexto] = useState(inicial);
    const entrada = useRef<HTMLInputElement>(null);
    const cursor = useRef<number | null>(null);
    useLayoutEffect(() => {
        const el = entrada.current;
        if (cursor.current == null || !el || document.activeElement !== el) return;
        el.setSelectionRange(cursor.current, cursor.current);
        cursor.current = null;
    });
    const digitar = (bruto: string) => {
        const novo = aplicarMascara(bruto, mascara);
        cursor.current = cursorDepois(bruto, entrada.current?.selectionStart ?? bruto.length, novo);
        setTexto(novo);
        return novo;
    };
    return { texto, setTexto, entrada, digitar };
}

/**
 * O valor que o campo mandou por último. O valor de fora só reescreve o texto quando muda por outro motivo (o
 * início que empurra o fim, por exemplo): enquanto a pessoa digita uma parte, o texto é dela.
 */
function useValorDeFora(valor: string, aoMudarDeFora: (v: string) => void, onChange: (v: string) => void) {
    const emitido = useRef(valor);
    useEffect(() => {
        if (valor === emitido.current) return;
        emitido.current = valor;
        aoMudarDeFora(valor);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [valor]);
    return (v: string) => {
        emitido.current = v;
        if (v !== valor) onChange(v);
    };
}

/** Fecha a lista ou o calendário ao tocar fora do campo e dele. */
function useFecharAoTocarFora(aberto: boolean, fechar: () => void, ...dentro: RefObject<HTMLElement | null>[]) {
    useEffect(() => {
        if (!aberto) return;
        const fora = (e: PointerEvent) => {
            const alvo = e.target as Node;
            if (!dentro.some((r) => r.current?.contains(alvo))) fechar();
        };
        document.addEventListener("pointerdown", fora, true);
        return () => document.removeEventListener("pointerdown", fora, true);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [aberto]);
}

/** A caixa dos dois campos, com os anéis do Input do DS. */
const caixaDoCampo = (focado: boolean, invalido: boolean) =>
    cx(
        "relative flex w-full cursor-text items-center rounded-lg bg-primary pl-3 shadow-xs ring-1 ring-primary transition-shadow duration-100 ease-linear ring-inset",
        focado && "ring-2 ring-brand",
        invalido && "ring-error_subtle",
        invalido && focado && "ring-2 ring-error",
    );

const textoDaData = (iso: string) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "");

/** A data do texto, se ele for uma data que existe ("31/02/2027" não é). */
function dataDoTexto(texto: string): CalendarDate | null {
    const m = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (!m) return null;
    const [d, mes, ano] = [Number(m[1]), Number(m[2]), Number(m[3])];
    const js = new Date(ano, mes - 1, d);
    if (ano < 1000 || js.getFullYear() !== ano || js.getMonth() !== mes - 1 || js.getDate() !== d) return null;
    return parseDate(`${m[3]}-${m[2]}-${m[1]}`);
}

/**
 * Só a data, num campo de texto com máscara (DD/MM/AAAA) e o calendário do DS. Tocar no campo abre o calendário,
 * que acompanha o que é digitado; escolher um dia preenche o campo e fecha. Seta para baixo leva o foco para o
 * calendário; Esc, Tab ou tocar fora fecham. Ano com dois dígitos vira deste século ao sair ("27" é 2027). Data que
 * não existe, incompleta ou antes do mínimo fica com a borda de erro.
 */
export function CampoData({ label, valor, onChange, isRequired, isInvalid, hint, minimo, className, rotuloOculto }: CampoDataProps) {
    const grupo = useRef<HTMLDivElement>(null);
    const popover = useRef<HTMLElement>(null);
    const [aberto, setAberto] = useState(false);
    const [focado, setFocado] = useState(false);
    const [incompleto, setIncompleto] = useState(false);
    const { texto, setTexto, entrada, digitar } = useTextoComMascara(MASCARA_DA_DATA, textoDaData(valor));
    const emitir = useValorDeFora(
        valor,
        (v) => {
            setTexto(textoDaData(v));
            setIncompleto(false);
        },
        onChange,
    );
    useFecharAoTocarFora(aberto, () => setAberto(false), grupo, popover);

    const minimoData = useMemo(() => {
        try {
            return minimo ? parseDate(minimo) : undefined;
        } catch {
            return undefined;
        }
    }, [minimo]);
    const data = dataDoTexto(texto);
    const antesDoMinimo = !!data && !!minimoData && data.compare(minimoData) < 0;
    const invalido = !!isInvalid || incompleto || antesDoMinimo;

    // O mês à vista no calendário: o da data digitada, ou o primeiro dia que dá para escolher.
    const inicioDoFoco = () => {
        const hoje = today(getLocalTimeZone());
        return data ?? (minimoData && minimoData.compare(hoje) > 0 ? minimoData : hoje);
    };
    const [foco, setFoco] = useState<CalendarDate>(inicioDoFoco);
    const chaveDaData = data?.toString();
    useEffect(() => {
        if (data) setFoco(data);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [chaveDaData]);

    const abrir = () => {
        if (aberto) return;
        setFoco(inicioDoFoco());
        setAberto(true);
    };
    const levarFocoAoCalendario = () => {
        abrir();
        let tentativas = 0;
        const tentar = () => {
            const dia = popover.current?.querySelector<HTMLElement>('[role="gridcell"] [tabindex="0"]');
            if (dia) dia.focus();
            else if (tentativas++ < 20) requestAnimationFrame(tentar);
        };
        requestAnimationFrame(tentar);
    };
    const escolher = (d: CalendarDate) => {
        setTexto(textoDaData(d.toString()));
        setIncompleto(false);
        emitir(d.toString());
        setAberto(false);
        entrada.current?.focus();
    };
    const sair = () => {
        if (!texto) return;
        let t = texto;
        const curto = t.match(/^(\d{2})\/(\d{2})\/(\d{2})$/);
        if (curto) {
            t = `${curto[1]}/${curto[2]}/20${curto[3]}`;
            setTexto(t);
        }
        const d = dataDoTexto(t);
        setIncompleto(!d);
        emitir(d ? d.toString() : "");
    };

    return (
        <AriaTextField
            value={texto}
            onChange={(bruto) => {
                // Uma data colada no formato da máquina ("2027-01-29") entra como 29/01/2027.
                const iso = bruto.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
                const novo = iso ? textoDaData(bruto.trim()) : digitar(bruto);
                if (iso) setTexto(novo);
                setIncompleto(false);
                if (!novo) emitir("");
                else {
                    const d = dataDoTexto(novo);
                    if (d) emitir(d.toString());
                }
            }}
            isRequired={isRequired}
            isInvalid={invalido}
            className={cx("flex w-full flex-col gap-1.5", className)}
        >
            <Label isRequired={isRequired} isInvalid={invalido} className={rotuloOculto ? "sr-only" : undefined}>
                {label}
            </Label>
            <div
                ref={grupo}
                onPointerDown={(e) => {
                    abrir();
                    if (e.target !== entrada.current) {
                        e.preventDefault();
                        entrada.current?.focus();
                    }
                }}
                className={caixaDoCampo(focado || aberto, invalido)}
            >
                <CalendarIcon aria-hidden="true" className="pointer-events-none mr-2 size-5 shrink-0 text-fg-quaternary" />
                <AriaInput
                    ref={entrada}
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="DD/MM/AAAA"
                    maxLength={10}
                    aria-haspopup="dialog"
                    aria-expanded={aberto}
                    onFocus={() => setFocado(true)}
                    onBlur={(e) => {
                        setFocado(false);
                        // Indo para o calendário, ainda não saiu do campo.
                        if (popover.current?.contains(e.relatedTarget as Node)) return;
                        sair();
                    }}
                    onKeyDown={(e) => {
                        if (e.key === "ArrowDown") {
                            e.preventDefault();
                            levarFocoAoCalendario();
                        }
                        if (e.key === "Escape" && aberto) {
                            // Fecha só o calendário, não o painel em volta.
                            e.stopPropagation();
                            setAberto(false);
                        }
                        if (e.key === "Tab") setAberto(false);
                    }}
                    className="w-full bg-transparent py-2 pr-3 text-md text-primary tabular-nums outline-hidden placeholder:text-placeholder"
                />
            </div>
            {hint && <HintText isInvalid={invalido}>{hint}</HintText>}
            <AriaPopover
                ref={popover}
                triggerRef={grupo}
                isOpen={aberto}
                onOpenChange={(v) => {
                    if (v) return;
                    const voltar = popover.current?.contains(document.activeElement);
                    setAberto(false);
                    if (voltar) entrada.current?.focus();
                }}
                isNonModal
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
                {/* Sem o Dialog do React Aria: ele puxa o foco ao abrir, e o foco tem de ficar no campo para digitar
                    (e o popover fecha quando o foco sai dele de volta para o campo). */}
                <div
                    role="dialog"
                    aria-label={label}
                    className={cx(
                        "rounded-2xl bg-primary p-4 shadow-xl ring ring-secondary_alt outline-hidden",
                        "[&_table]:w-full [&_table]:table-fixed [&_th>div]:w-full [&_[role=gridcell]>div]:h-10 [&_[role=gridcell]>div]:w-full [&_[role=gridcell]>div>div]:mx-auto [&_[role=gridcell]>div>div]:size-10",
                    )}
                >
                    {/* Sem a linha de data digitada do Calendar: o próprio campo é a entrada digitável. */}
                    <Calendar
                        value={data}
                        minValue={minimoData}
                        focusedValue={foco}
                        onFocusChange={(d) => setFoco(d as CalendarDate)}
                        onChange={(d) => escolher(d as CalendarDate)}
                    >
                        <></>
                    </Calendar>
                </div>
            </AriaPopover>
        </AriaTextField>
    );
}

/**
 * A hora que o texto quer dizer, completada ao sair do campo: "20" é 20:00, "20:3" é 20:30, "2" é 02:00. Vazia se
 * não for uma hora que existe.
 */
export function horaCompleta(texto: string): string {
    if (!texto) return "";
    const [h = "", m = ""] = texto.split(":");
    const hh = h.padStart(2, "0");
    const mm = m.padEnd(2, "0");
    return Number(hh) <= 23 && Number(mm) <= 59 ? `${hh}:${mm}` : "";
}

/** O horário da lista combina com o que foi digitado? "2" acha 02:00 a 02:45 e 20:00 a 23:45. */
const combina = (h: string, texto: string) => h.startsWith(texto) || (/^\d$/.test(texto) && h.startsWith(`0${texto}`));

/**
 * O seletor de hora padrão (pedido do Victor): um campo de texto com máscara (HH:MM, 24 h) e a lista de 15 em 15
 * minutos. Tocar no campo abre a lista inteira, rolada até a hora dele; digitar filtra a lista pelo começo do
 * horário, e sem nada igual ela some (vale o digitado). Seta para baixo leva o foco à lista; escolher, Esc, Tab ou
 * tocar fora fecham. Ao sair, o que foi digitado se completa ("20" é 20:00); hora que não existe fica com a borda
 * de erro. Composto do DS: Label, HintText, o Popover e o SelectItem do Select.
 */
export function SeletorDeHora({ label, valor, onChange, isRequired, isInvalid, hint, rotuloOculto, tamanho = "md", className, abrirAoMontar, perto, acaoNoFim }: SeletorDeHoraProps) {
    const grupo = useRef<HTMLDivElement>(null);
    const idDaLista = useId();
    // O Popover do DS não repassa a ref: a caixa da lista se acha pelo id da lista dentro dela.
    const lista = useMemo<RefObject<HTMLElement | null>>(
        () => ({
            get current() {
                return document.getElementById(idDaLista)?.parentElement ?? null;
            },
        }),
        [idDaLista],
    );
    const [aberta, setAberta] = useState(false);
    const [focado, setFocado] = useState(false);
    const [filtrando, setFiltrando] = useState(false);
    const [errada, setErrada] = useState(false);
    const { texto, setTexto, entrada, digitar } = useTextoComMascara(MASCARA_DA_HORA, valor);
    const emitir = useValorDeFora(
        valor,
        (v) => {
            setTexto(v);
            setErrada(false);
        },
        onChange,
    );
    useFecharAoTocarFora(aberta, () => setAberta(false), grupo, lista);

    const itens = filtrando && texto ? HORAS_DA_LISTA.filter((h) => combina(h, texto)) : HORAS_DA_LISTA;
    const mostrarLista = aberta && itens.length > 0;
    const invalido = !!isInvalid || errada;

    // A lista rola até a hora do campo (ou a primeira depois dela) ao abrir; filtrada, começa do topo. Os itens
    // chegam alguns quadros depois do popover: tenta até eles aparecerem.
    useEffect(() => {
        if (!mostrarLista) return;
        const alvo = filtrando
            ? itens[0]
            : valor
              ? (HORAS_DA_LISTA.find((h) => h >= valor) ?? HORAS_DA_LISTA.at(-1))
              : perto
                ? (HORAS_DA_LISTA.find((h) => h >= perto) ?? HORAS_DA_LISTA.at(-1))
                : HORAS_DA_LISTA[0];
        let quadro = 0;
        let pedido = 0;
        const rolar = () => {
            const caixaDaLista = document.getElementById(idDaLista);
            const caixa = caixaDaLista?.parentElement;
            const item = caixaDaLista?.querySelector<HTMLElement>(`[data-key="${alvo}"]`);
            if (caixa && item) {
                caixa.scrollTop = filtrando ? 0 : item.offsetTop - caixa.clientHeight / 2 + item.offsetHeight / 2;
                return;
            }
            if (quadro++ < 20) pedido = requestAnimationFrame(rolar);
        };
        pedido = requestAnimationFrame(rolar);
        return () => cancelAnimationFrame(pedido);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [mostrarLista, filtrando, texto]);

    const abrirInteira = () => {
        if (aberta) return;
        setFiltrando(false);
        setAberta(true);
    };
    useEffect(() => {
        if (!abrirAoMontar) return;
        // Um quadro depois de aparecer, para o popover achar o campo já no lugar.
        const pedido = requestAnimationFrame(() => {
            entrada.current?.focus({ preventScroll: true });
            setFiltrando(false);
            setAberta(true);
        });
        return () => cancelAnimationFrame(pedido);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    const escolher = (h: string) => {
        setTexto(h);
        setErrada(false);
        setFiltrando(false);
        emitir(h);
        setAberta(false);
        entrada.current?.focus();
    };
    const sair = () => {
        setAberta(false);
        if (!texto) return;
        const h = horaCompleta(texto);
        if (h) setTexto(h);
        setErrada(!h);
        emitir(h);
    };

    return (
        <AriaTextField
            value={texto}
            onChange={(bruto) => {
                const novo = digitar(bruto);
                setErrada(false);
                setFiltrando(true);
                setAberta(true);
                if (!novo) emitir("");
                else if (/^\d{2}:\d{2}$/.test(novo) && horaCompleta(novo) === novo) emitir(novo);
            }}
            isRequired={isRequired}
            isInvalid={invalido}
            className={cx("relative flex flex-col gap-1.5", className)}
        >
            <Label isRequired={isRequired} isInvalid={invalido} className={rotuloOculto ? "sr-only" : undefined}>
                {label}
            </Label>
            <div
                ref={grupo}
                onPointerDown={(e) => {
                    // A ação do fim (o X da sessão) é dela: não abre a lista nem puxa o foco para a hora.
                    if ((e.target as HTMLElement).closest("[data-acao-no-fim]")) return;
                    abrirInteira();
                    if (e.target !== entrada.current) {
                        e.preventDefault();
                        entrada.current?.focus();
                    }
                }}
                className={caixaDoCampo(focado || aberta, invalido)}
            >
                <Clock aria-hidden="true" className={cx("pointer-events-none shrink-0 text-fg-quaternary", tamanho === "sm" ? "mr-1.5 size-4" : "mr-2 size-5")} />
                <AriaInput
                    ref={entrada}
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="--:--"
                    maxLength={5}
                    role="combobox"
                    aria-autocomplete="list"
                    aria-haspopup="listbox"
                    aria-expanded={mostrarLista}
                    aria-controls={mostrarLista ? idDaLista : undefined}
                    onFocus={() => setFocado(true)}
                    onBlur={(e) => {
                        setFocado(false);
                        // Indo para a lista, ainda não saiu do campo.
                        if (lista.current?.contains(e.relatedTarget as Node)) return;
                        sair();
                    }}
                    onKeyDown={(e) => {
                        if (e.key === "ArrowDown") {
                            e.preventDefault();
                            if (!aberta) abrirInteira();
                            let tentativas = 0;
                            const tentar = () => {
                                const caixa = document.getElementById(idDaLista);
                                if (caixa) caixa.focus();
                                else if (tentativas++ < 20) requestAnimationFrame(tentar);
                            };
                            requestAnimationFrame(tentar);
                        }
                        if (e.key === "Escape" && aberta) {
                            // Com a lista aberta, o Esc fecha só ela, não o painel em volta.
                            e.stopPropagation();
                            setAberta(false);
                        }
                        if (e.key === "Tab") setAberta(false);
                        // Era: com a lista aberta, Enter escolhia a opção única ou só fechava a lista.
                        if (e.key === "Enter") {
                            // Enter com uma opção só na lista escolhe ela; senão vale o que está escrito, completado
                            // ("22" é 22:00), sem esperar sair do campo (o cronograma de sessões não tem confirmar).
                            if (aberta && filtrando && itens.length === 1) escolher(itens[0]);
                            else {
                                if (texto) {
                                    const h = horaCompleta(texto);
                                    if (h) setTexto(h);
                                    setErrada(!h);
                                    emitir(h);
                                }
                                setAberta(false);
                            }
                        }
                    }}
                    className={cx(
                        "w-full bg-transparent py-2 text-primary tabular-nums outline-hidden placeholder:text-placeholder",
                        tamanho === "sm" ? "pr-2 text-sm" : "pr-3 text-md",
                    )}
                />
                {acaoNoFim && (
                    <span data-acao-no-fim className="flex shrink-0 items-center self-stretch border-l border-primary px-1">
                        {acaoNoFim}
                    </span>
                )}
            </div>
            {hint && <HintText isInvalid={invalido}>{hint}</HintText>}
            {/* Sem foco preso: o foco fica no campo para digitar; a seta para baixo leva à lista. */}
            <Popover
                size="md"
                triggerRef={grupo}
                isOpen={mostrarLista}
                onOpenChange={(v) => {
                    if (v) return;
                    const voltar = lista.current?.contains(document.activeElement);
                    setAberta(false);
                    if (voltar) entrada.current?.focus();
                }}
                isNonModal
                placement="bottom start"
                className="min-w-32"
            >
                <AriaListBox
                    id={idDaLista}
                    aria-label={`${label}: horários`}
                    selectionMode="single"
                    selectedKeys={valor && itens.includes(valor) ? [valor] : []}
                    onSelectionChange={(chaves) => {
                        const h = [...(chaves as Set<string>)][0];
                        // Tocar na hora que já está escolhida desmarca na lista: só fecha, a hora fica.
                        if (h) escolher(String(h));
                        else {
                            setAberta(false);
                            entrada.current?.focus();
                        }
                    }}
                    onKeyDown={(e) => {
                        if (e.key === "Escape") {
                            e.stopPropagation();
                            setAberta(false);
                            entrada.current?.focus();
                        }
                    }}
                    className="outline-hidden"
                >
                    {itens.map((h) => (
                        <SelectItem key={h} id={h} label={h} />
                    ))}
                </AriaListBox>
            </Popover>
        </AriaTextField>
    );
}
