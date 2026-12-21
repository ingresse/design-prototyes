import type { FC, ReactNode } from "react";
import { Minus, Plus } from "@untitledui/icons";
import {
    Button as AriaButton,
    Checkbox as AriaCheckbox,
    CheckboxGroup as AriaCheckboxGroup,
    Group as AriaGroup,
    Input as AriaInput,
    NumberField as AriaNumberField,
    Radio as AriaRadio,
    RadioGroup as AriaRadioGroup,
    ToggleButton as AriaToggleButton,
    ToggleButtonGroup as AriaToggleButtonGroup,
} from "react-aria-components";
import { HintText } from "@/components/base/input/hint-text";
import { Label } from "@/components/base/input/label";
import { cx } from "@/utils/cx";
import { CLASSIFICACOES } from "./classificacao-indicativa";

/*
 * Os campos de escolha das linhas da ficha (20/12/2026, EVT-222, pedido do Victor: o resto da criação "parece um
 * formulário extenso e cansativo de responder"). Com poucas opções curtas, todas ficam à vista e um toque escolhe,
 * em vez de abrir uma lista (NN/g, EAS: simplificar a entrada). Compostos do DS: o RadioGroup e o NumberField do
 * React Aria com o Label, o HintText e os tokens do DS.
 */

/**
 * A idade mínima: as seis caixas da classificação indicativa numa fileira. Só a escolhida tem a cor oficial
 * (ClassInd) e o nome embaixo; as outras ficam cinza (20/12/2026, pedido do Victor: "deixa só a opção selecionada
 * colorida, as outras ficam cinza"). Antes todas tinham cor, apagadas, e o nome ficava ao lado da fileira.
 */
export function EscolhaDeIdade({ valor, onChange, rotuladoPor }: { valor: string; onChange: (v: string) => void; rotuladoPor: string }) {
    return (
        // `pb-6`: o lugar do nome embaixo da caixa, reservado para a fileira não pular quando a escolha muda.
        <AriaRadioGroup aria-labelledby={rotuladoPor} orientation="horizontal" value={valor} onChange={onChange} className="flex items-start gap-2 pb-6">
            {Object.entries(CLASSIFICACOES).map(([id, c]) => (
                <AriaRadio key={id} value={id} aria-label={c.nome} className="group relative flex cursor-pointer flex-col items-center outline-hidden">
                    {({ isSelected, isFocusVisible }) => (
                        <>
                            <span
                                aria-hidden="true"
                                className={cx(
                                    "flex size-10 items-center justify-center rounded-lg text-md font-bold tabular-nums transition duration-150 ease-out",
                                    isSelected
                                        ? "ring-2 ring-brand-solid ring-offset-2 ring-offset-bg-primary"
                                        : "bg-secondary text-quaternary ring-1 ring-secondary ring-inset group-hover:bg-secondary_hover group-hover:text-tertiary",
                                    isFocusVisible && "outline-2 outline-offset-4 outline-focus-ring",
                                )}
                                style={isSelected ? { backgroundColor: c.fundo, color: c.texto } : undefined}
                            >
                                {c.sigla}
                            </span>
                            {/* O nome de todas existe, e só o da escolhida aparece: a troca é um fade, sem pulo. */}
                            <span
                                aria-hidden="true"
                                className={cx(
                                    "pointer-events-none absolute top-full mt-1.5 text-sm font-medium whitespace-nowrap text-secondary transition-opacity duration-150 ease-out",
                                    isSelected ? "opacity-100" : "opacity-0",
                                )}
                            >
                                {c.nome}
                            </span>
                        </>
                    )}
                </AriaRadio>
            ))}
        </AriaRadioGroup>
    );
}

/**
 * Uma escolha entre opções com ícone, em pílulas que quebram linha (a categoria). `isDisabled` bloqueia enquanto a
 * leitura automática procura a sugestão (EVT-189).
 *
 * Fora de uso desde 20/12/2026: a categoria passou a aceitar até duas, em `PilulasDeVarias`. Fica aqui enquanto a
 * decisão não fecha.
 */
export function PilulasDeEscolha({
    rotulo,
    opcoes,
    valor,
    onChange,
    isDisabled = false,
    isInvalid = false,
}: {
    rotulo: string;
    opcoes: { id: string; label: string; icon?: FC<{ className?: string }> }[];
    valor: string;
    onChange: (v: string) => void;
    isDisabled?: boolean;
    isInvalid?: boolean;
}) {
    return (
        <AriaRadioGroup
            aria-label={rotulo}
            orientation="horizontal"
            value={valor || null}
            onChange={onChange}
            isDisabled={isDisabled}
            isInvalid={isInvalid}
            className={cx("flex flex-wrap gap-2", isDisabled && "opacity-50")}
        >
            {opcoes.map((o) => (
                <AriaRadio
                    key={o.id}
                    value={o.id}
                    className={({ isSelected, isFocusVisible, isHovered }) =>
                        cx(
                            "flex h-10 cursor-pointer items-center gap-2 rounded-lg bg-primary px-3.5 text-sm font-semibold whitespace-nowrap ring-inset transition duration-100 ease-linear disabled:cursor-not-allowed",
                            // A escolhida no padrão do Backstage para item selecionado (BKS-123, o do ButtonGroup): sólida de
                            // marca, preta com texto branco no claro e o inverso no escuro.
                            isSelected
                                ? cx("bg-brand-solid text-white ring-1 ring-brand-solid", isHovered && "bg-brand-solid_hover ring-brand-solid_hover")
                                : cx("text-secondary ring-1", isInvalid ? "ring-error" : "ring-primary", isHovered && "bg-primary_hover"),
                            isFocusVisible && "outline-2 outline-offset-2 outline-focus-ring",
                        )
                    }
                >
                    {({ isSelected }) => (
                        <>
                            {o.icon && <o.icon aria-hidden="true" className={cx("size-4 shrink-0", isSelected ? "text-current" : "text-fg-quaternary")} />}
                            {o.label}
                        </>
                    )}
                </AriaRadio>
            ))}
        </AriaRadioGroup>
    );
}

/**
 * As pílulas de escolha única para pergunta opcional: um toque escolhe, outro toque na escolhida desmarca (21/12/2026,
 * critique com o Wander: em branco é o mesmo que não informar, então tem de dar para voltar ao branco). É o
 * ToggleButtonGroup do React Aria em seleção única, que deixa o grupo vazio; o rádio não deixa desmarcar.
 */
export function PilulasDeUma({
    rotulo,
    rotuladoPor,
    opcoes,
    valor,
    onChange,
    isInvalid = false,
}: {
    rotulo?: string;
    rotuladoPor?: string;
    opcoes: { id: string; label: string }[];
    valor: string;
    onChange: (v: string) => void;
    isInvalid?: boolean;
}) {
    return (
        <AriaToggleButtonGroup
            aria-label={rotuladoPor ? undefined : rotulo}
            aria-labelledby={rotuladoPor}
            selectionMode="single"
            selectedKeys={valor ? [valor] : []}
            onSelectionChange={(k) => onChange(String([...k][0] ?? ""))}
            className="flex flex-wrap gap-2"
        >
            {opcoes.map((o) => (
                <AriaToggleButton
                    key={o.id}
                    id={o.id}
                    className={({ isSelected, isFocusVisible, isHovered }) =>
                        cx(
                            "flex h-10 cursor-pointer items-center gap-2 rounded-lg bg-primary px-3.5 text-sm font-semibold whitespace-nowrap ring-inset transition duration-100 ease-linear",
                            isSelected
                                ? cx("bg-brand-solid text-white ring-1 ring-brand-solid", isHovered && "bg-brand-solid_hover ring-brand-solid_hover")
                                : cx("text-secondary ring-1", isInvalid ? "ring-error" : "ring-primary", isHovered && "bg-primary_hover"),
                            isFocusVisible && "outline-2 outline-offset-2 outline-focus-ring",
                        )
                    }
                >
                    {o.label}
                </AriaToggleButton>
            ))}
        </AriaToggleButtonGroup>
    );
}

/**
 * As mesmas pílulas, marcando até `maximo` (a categoria, até duas: 20/12/2026, pedido do Victor: "em Categoria, remova
 * o categoria secundária, permita selecionar até duas"). Antes era uma principal nas pílulas e a secundária num campo
 * à parte, atrás de um "+".
 *
 * Com o máximo marcado, as outras ficam esmaecidas e sem clique até uma sair: trocar pede tirar uma antes, para
 * nenhuma escolha sumir sem a pessoa ver. A ordem devolvida é a do toque, não a da fileira: a primeira marcada vai
 * como principal, porque o evento ainda guarda principal e secundária.
 */
export function PilulasDeVarias({
    rotulo,
    opcoes,
    valor,
    onChange,
    maximo = 2,
    isDisabled = false,
    isInvalid = false,
}: {
    rotulo: string;
    /** `sazonal`: a data do ano, com cor própria enquanto não está marcada (21/12/2026, Design Weekly). Na cor da
     *  marca desde o critique do mesmo dia (Wander: "podia ser a cor da marca nesses especiais"); era fúcsia. A marca
     *  no Backstage é neutra (BKS-123), então o destaque é o contorno e o texto de marca, não um fundo: o fundo de marca
     *  claro vira cinza no escuro e a pílula parecia desabilitada. */
    opcoes: { id: string; label: string; icon?: FC<{ className?: string }>; sazonal?: boolean }[];
    valor: string[];
    onChange: (v: string[]) => void;
    maximo?: number;
    isDisabled?: boolean;
    isInvalid?: boolean;
}) {
    const cheio = valor.length >= maximo;
    return (
        <AriaCheckboxGroup
            aria-label={rotulo}
            value={valor}
            // As que ficam mantêm o lugar e a nova entra no fim: tirar a primeira promove a segunda a principal.
            onChange={(marcadas) => onChange([...valor.filter((id) => marcadas.includes(id)), ...marcadas.filter((id) => !valor.includes(id))].slice(0, maximo))}
            isDisabled={isDisabled}
            isInvalid={isInvalid}
            className={cx("flex flex-wrap gap-2", isDisabled && "opacity-50")}
        >
            {opcoes.map((o) => (
                <AriaCheckbox
                    key={o.id}
                    value={o.id}
                    isDisabled={cheio && !valor.includes(o.id)}
                    className={({ isSelected, isFocusVisible, isHovered, isDisabled: semClique }) =>
                        cx(
                            "flex h-10 cursor-pointer items-center gap-2 rounded-lg bg-primary px-3.5 text-sm font-semibold whitespace-nowrap ring-inset transition duration-100 ease-linear data-disabled:cursor-not-allowed",
                            isSelected
                                ? // A segunda marcada (a secundária) um pouco mais clara: a principal se vê sem ler (21/12/2026, critique
                                  // do Wander: "a cor principal fica 100%, a cor secundária ficar tipo 80"). Eram as duas iguais.
                                  valor.indexOf(o.id) > 0
                                    ? cx("bg-brand-solid/80 text-white ring-1 ring-transparent", isHovered && "bg-brand-solid_hover/80")
                                    : cx("bg-brand-solid text-white ring-1 ring-brand-solid", isHovered && "bg-brand-solid_hover ring-brand-solid_hover")
                                : o.sazonal
                                  ? // Era `bg-utility-fuchsia-50 text-utility-fuchsia-700`, anel `ring-utility-fuchsia-200` e `hover:bg-utility-fuchsia-100`.
                                    cx("text-primary ring-1", isInvalid ? "ring-error" : "ring-brand", isHovered && "bg-primary_hover")
                                  : cx("text-secondary ring-1", isInvalid ? "ring-error" : "ring-primary", isHovered && "bg-primary_hover"),
                            // Só a que sobrou de fora quando o máximo foi atingido; o grupo bloqueado inteiro já esmaece acima.
                            semClique && !isDisabled && "opacity-50",
                            isFocusVisible && "outline-2 outline-offset-2 outline-focus-ring",
                        )
                    }
                >
                    {({ isSelected }) => (
                        <>
                            {o.icon && <o.icon aria-hidden="true" className={cx("size-4 shrink-0", isSelected ? "text-current" : o.sazonal ? "text-fg-primary" : "text-fg-quaternary")} />}
                            {o.label}
                        </>
                    )}
                </AriaCheckbox>
            ))}
        </AriaCheckboxGroup>
    );
}

/**
 * Fora de uso desde o mesmo dia (pedido do Victor: "O limite por usuário antigo era melhor, porque é uma configuração
 * mais complicada"): o limite voltou ao campo com "Mais opções". Fica aqui enquanto a decisão não fecha.
 *
 * Um número pequeno com o − e o + nas pontas (o limite por usuário): o NumberField do React Aria, que também aceita
 * as setas do teclado, com a caixa do Input do DS. Vazio vale "" para o formulário.
 */
export function CampoDeQuantidade({
    rotulo,
    ocultarRotulo = false,
    valor,
    onChange,
    minimo = 1,
    erro,
    dica,
    className,
}: {
    rotulo: string;
    ocultarRotulo?: boolean;
    valor: string;
    onChange: (v: string) => void;
    minimo?: number;
    erro?: string;
    dica?: ReactNode;
    className?: string;
}) {
    const botao =
        "flex h-full w-10 shrink-0 cursor-pointer items-center justify-center text-fg-quaternary outline-hidden transition duration-100 ease-linear hover:bg-primary_hover hover:text-fg-quaternary_hover focus-visible:bg-primary_hover disabled:cursor-not-allowed disabled:opacity-50";
    return (
        <AriaNumberField
            aria-label={ocultarRotulo ? rotulo : undefined}
            value={valor === "" ? Number.NaN : Number(valor)}
            onChange={(n) => onChange(Number.isNaN(n) ? "" : String(Math.max(minimo, Math.round(n))))}
            minValue={minimo}
            isInvalid={!!erro}
            formatOptions={{ maximumFractionDigits: 0 }}
            className={cx("flex flex-col gap-1.5", className)}
        >
            {!ocultarRotulo && <Label>{rotulo}</Label>}
            <AriaGroup
                className={cx(
                    "flex h-10 w-36 items-stretch overflow-hidden rounded-lg bg-primary shadow-xs ring-1 ring-inset transition duration-100 ease-linear focus-within:ring-2",
                    erro ? "ring-error_subtle focus-within:ring-error" : "ring-primary focus-within:ring-brand",
                )}
            >
                <AriaButton slot="decrement" className={botao}>
                    <Minus aria-hidden="true" className="size-4" />
                </AriaButton>
                <AriaInput className="w-full min-w-0 bg-transparent text-center text-md text-primary tabular-nums outline-hidden" />
                <AriaButton slot="increment" className={botao}>
                    <Plus aria-hidden="true" className="size-4" />
                </AriaButton>
            </AriaGroup>
            {(erro || dica) && <HintText isInvalid={!!erro}>{erro ?? dica}</HintText>}
        </AriaNumberField>
    );
}
