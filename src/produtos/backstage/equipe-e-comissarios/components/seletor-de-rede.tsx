/*
 * "Repetir rede": escolhe um ou vários outros eventos e marca quem vendeu neles (BAS-36).
 *
 * Lacuna do DS: o `MultiSelect` tem textos fixos em inglês e o item é de uma linha, com avatar redondo.
 * Aqui o item segue a lista de Finanças (capa, nome, data e ID), com as peças do DS e do React Aria.
 */
import { useState } from "react";
import { Calendar, ChevronDown, RefreshCcw01, SearchLg } from "@untitledui/icons";
import { useFilter } from "react-aria";
import {
    Autocomplete as AriaAutocomplete,
    Dialog as AriaDialog,
    DialogTrigger as AriaDialogTrigger,
    Input as AriaInput,
    ListBox as AriaListBox,
    ListBoxItem as AriaListBoxItem,
    Popover as AriaPopover,
    SearchField as AriaSearchField,
} from "react-aria-components";
import { Button } from "@/components/base/buttons/button";
import { CheckboxBase } from "@/components/base/checkbox/checkbox";
import { cx } from "@/utils/cx";

export interface EventoDaRede {
    id: string;
    nome: string;
    capa?: string;
    /** "21 nov 2026"; vazio em evento sem data. */
    data: string;
    comissarios: number;
}

const contagem = (n: number) => `${n} ${n === 1 ? "comissário" : "comissários"}`;

export function SeletorDeRede({ eventos, escolhidos, onChange }: { eventos: EventoDaRede[]; escolhidos: string[]; onChange: (ids: string[]) => void }) {
    const { contains } = useFilter({ sensitivity: "base" });
    const [busca, setBusca] = useState("");
    const rotulo = escolhidos.length === 0 ? "Repetir rede de eventos" : `Rede de ${escolhidos.length} ${escolhidos.length === 1 ? "evento" : "eventos"}`;

    return (
        <AriaDialogTrigger onOpenChange={() => setBusca("")}>
            <Button size="sm" color="secondary" iconLeading={RefreshCcw01} iconTrailing={ChevronDown}>
                {rotulo}
            </Button>
            <AriaPopover
                placement="bottom start"
                offset={4}
                containerPadding={12}
                className="flex w-[26rem] max-w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-lg bg-primary shadow-lg ring-1 ring-secondary_alt outline-hidden"
            >
                <AriaDialog aria-label="Repetir a rede de outros eventos" className="flex min-h-0 flex-col outline-hidden">
                    <AriaAutocomplete filter={contains} inputValue={busca} onInputChange={setBusca}>
                        <AriaSearchField aria-label="Buscar evento" autoFocus className="border-b border-secondary">
                            <div className="flex items-center gap-2 px-4 py-3">
                                <SearchLg aria-hidden="true" className="size-4 shrink-0 text-fg-quaternary" />
                                <AriaInput placeholder="Buscar evento" className="w-full appearance-none bg-transparent text-sm text-primary outline-hidden placeholder:text-placeholder" />
                            </div>
                        </AriaSearchField>
                        <AriaListBox
                            aria-label="Outros eventos"
                            items={eventos}
                            selectionMode="multiple"
                            selectedKeys={new Set(escolhidos)}
                            onSelectionChange={(chaves) => onChange(chaves === "all" ? eventos.map((e) => e.id) : [...chaves].map(String))}
                            renderEmptyState={() => <p className="px-4 py-6 text-center text-sm text-tertiary">Nenhum evento encontrado. Confira o nome.</p>}
                            className="max-h-76 overflow-y-auto p-1.5 outline-hidden"
                        >
                            {(e) => (
                                <AriaListBoxItem id={e.id} textValue={`${e.nome} ${e.data} ${e.id}`} className="cursor-pointer rounded-md outline-hidden">
                                    {({ isSelected, isFocused, isHovered, isFocusVisible }) => (
                                        <div className={cx("flex items-center gap-3 rounded-md px-2.5 py-2", (isFocused || isHovered) && "bg-primary_hover", isFocusVisible && "ring-2 ring-focus-ring ring-inset")}>
                                            <CheckboxBase isSelected={isSelected} />
                                            {e.capa ? (
                                                <img src={e.capa} alt="" className="h-12 w-9 shrink-0 rounded object-cover" />
                                            ) : (
                                                <span className="flex h-12 w-9 shrink-0 items-center justify-center rounded bg-secondary">
                                                    <Calendar aria-hidden="true" className="size-4 text-fg-quaternary" />
                                                </span>
                                            )}
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate text-sm font-medium text-primary">{e.nome}</span>
                                                <span className="block text-sm text-tertiary">{[e.data, `ID ${e.id}`].filter(Boolean).join(", ")}</span>
                                                <span className="block text-sm text-tertiary sm:hidden">{contagem(e.comissarios)}</span>
                                            </span>
                                            <span className="hidden shrink-0 text-sm text-tertiary tabular-nums sm:block">{contagem(e.comissarios)}</span>
                                        </div>
                                    )}
                                </AriaListBoxItem>
                            )}
                        </AriaListBox>
                    </AriaAutocomplete>
                    <div className="flex justify-between border-t border-secondary p-3">
                        <Button size="xs" color="secondary" onClick={() => onChange([])}>
                            Limpar
                        </Button>
                        <Button size="xs" color="secondary" onClick={() => onChange(eventos.map((e) => e.id))}>
                            Selecionar todos
                        </Button>
                    </div>
                </AriaDialog>
            </AriaPopover>
        </AriaDialogTrigger>
    );
}
