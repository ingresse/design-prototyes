import { type FC, type HTMLAttributes, type ReactNode, useEffect, useRef } from "react";
import { toast } from "sonner";
import { MenuItem as AriaMenuItem } from "react-aria-components";
import { Announcement02, BarChart07, CalendarCheck01, ChevronDown, Copy01, Edit05, LinkExternal01, Package } from "@untitledui/icons";
import { NavItemBase } from "@/components/application/app-navigation/base-components/nav-item";
import { BadgeWithDot } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Dropdown } from "@/components/base/dropdown/dropdown";
import { Dot } from "@/components/foundations/dot-icon";
import {
    alterarStatusDoMultieventos,
    faltasParaPublicar,
    localDoMultieventos,
    situacaoDoMultieventos,
    STATUS_DO_MULTIEVENTOS,
    usePacotesMultieventos,
    type PacoteMultieventos,
    type StatusDoMultieventos,
} from "@/plataforma";
import { cx } from "@/utils/cx";
import { BackstageLayout } from "../../components/Backstage";
import { rotaDaCompra, rotaDoMultieventos } from "../data/plataforma";
import { PosterDoMultieventos } from "./poster-do-multieventos";

/*
 * Moldura do pacote multieventos (PMV-03): ele é um evento por baixo, então tem a "cara de evento":
 * o cartão com capa, ID (com copiar), nome e local, o seletor de status igual ao do evento no Backstage
 * atual (Rascunho, Privado, Público, Suspenso; PMV-55) e o menu próprio, com cinco opções:
 * Informações do evento, Pacotes, Aberturas de vendas, Relatórios e Marketing. Sem Pagamento: a forma
 * de pagamento já é por evento e não muda. Fica dentro do Backstage, com "Pacotes" ativo no menu da
 * organização. Ainda sem salvar as informações, só Informações abre (PMV-04).
 */

export type SecaoDoMultieventos = "informacoes" | "pacotes" | "aberturas" | "relatorios" | "marketing";

const T = {
    menu: "Menu do pacote multieventos",
    novo: "Novo pacote multieventos",
    tipo: "pacote multieventos",
    rascunho: "Rascunho",
    id: (id: string) => `ID: ${id}`,
    copiarId: "Copiar ID",
    idCopiado: "ID copiado",
    abrirNoSite: "Abrir página no site",
    statusRotulo: "Status do evento",
    statusAria: (s: string) => `Status do evento: ${s}. Alterar`,
    statusAtual: "Status atual",
    encerradoDica: "Pacote multieventos encerrado. O status não pode mais ser alterado.",
    descricao: {
        rascunho: "Vendas desligadas",
        privado: "Ligadas, só com o link",
        publico: "Ligadas, sem restrição",
        suspenso: "Vendas pausadas",
    } satisfies Record<Exclude<StatusDoMultieventos, "encerrado">, string>,
    falta: "Falta um pacote ligado e uma abertura de vendas",
    faltaPacote: "Falta um pacote ligado",
    faltaAbertura: "Falta uma abertura de vendas",
    alterado: (s: string) => `Status alterado para ${s}`,
    alteradoDica: {
        rascunho: "As vendas estão desligadas.",
        privado: "Vende só para quem tem o link.",
        publico: "Os pacotes das aberturas vigentes já aparecem no site.",
        suspenso: "As vendas estão pausadas.",
    } satisfies Record<Exclude<StatusDoMultieventos, "encerrado">, string>,
    naoDa: "Ainda não dá para ligar as vendas",
    salveAntes: "Salve as informações primeiro. Depois você cria os pacotes e as aberturas de vendas.",
    local: (local: string) => `${local}, pacote multieventos`,
    secoes: {
        informacoes: "Informações do evento",
        pacotes: "Pacotes",
        aberturas: "Aberturas de vendas",
        relatorios: "Relatórios",
        marketing: "Marketing",
    } satisfies Record<SecaoDoMultieventos, string>,
};

const ICONES: Record<SecaoDoMultieventos, FC<{ className?: string }>> = {
    informacoes: Edit05,
    pacotes: Package,
    aberturas: CalendarCheck01,
    relatorios: BarChart07,
    marketing: Announcement02,
};
const SECOES = Object.keys(T.secoes) as SecaoDoMultieventos[];

type StatusEscolhivel = Exclude<StatusDoMultieventos, "encerrado">;
const ORDEM_STATUS: StatusEscolhivel[] = ["rascunho", "privado", "publico", "suspenso"];
/** Mesmas cores do ponto de status do evento no Backstage. */
const COR_DO_STATUS: Record<StatusDoMultieventos, string> = {
    rascunho: "text-utility-yellow-500",
    privado: "text-utility-blue-500",
    publico: "text-utility-green-500",
    suspenso: "text-utility-red-500",
    encerrado: "text-utility-neutral-500",
};

/**
 * Seletor de status, como o do evento no Backstage atual (PMV-55): lista com Rascunho, Privado,
 * Público e Suspenso, cada um com uma legenda curta. Privado e Público ligam a venda e ficam
 * desabilitados, com o que falta escrito, até haver um pacote ligado e uma abertura (PMV-50).
 */
function SeletorDeStatus({ multieventos: m }: { multieventos: PacoteMultieventos }) {
    const E = usePacotesMultieventos();
    const faltas = faltasParaPublicar(E, m);
    const semPacote = faltas.some((f) => f.includes("pacote"));
    const semAbertura = faltas.some((f) => f.includes("abertura"));
    const motivo = semPacote && semAbertura ? T.falta : semPacote ? T.faltaPacote : semAbertura ? T.faltaAbertura : undefined;
    const atual = m.status as StatusEscolhivel;

    const escolher = (s: StatusEscolhivel) => {
        const f = alterarStatusDoMultieventos(m.id, s);
        if (f.length) toast.warning(T.naoDa, { description: f.join(" ") });
        else toast.success(T.alterado(STATUS_DO_MULTIEVENTOS[s]), { description: T.alteradoDica[s] });
    };

    return (
        <Dropdown.Root>
            <Button size="sm" color="secondary" className="w-full justify-between" iconTrailing={ChevronDown} aria-label={T.statusAria(STATUS_DO_MULTIEVENTOS[atual])}>
                <span className="flex min-w-0 items-center gap-1.5">
                    <Dot size="sm" className={COR_DO_STATUS[atual]} aria-hidden="true" />
                    <span className="truncate">{STATUS_DO_MULTIEVENTOS[atual]}</span>
                </span>
            </Button>
            <Dropdown.Popover className="w-72" placement="bottom start">
                <Dropdown.Menu>
                    {ORDEM_STATUS.map((s) => {
                        const isAtual = s === atual;
                        const bloqueado = (s === "privado" || s === "publico") && !!motivo;
                        return (
                            <AriaMenuItem
                                key={s}
                                id={s}
                                isDisabled={isAtual || bloqueado}
                                textValue={STATUS_DO_MULTIEVENTOS[s]}
                                onAction={() => escolher(s)}
                                className={(state) => cx("group block cursor-pointer px-1.5 py-px outline-hidden", state.isDisabled && "cursor-not-allowed", state.isDisabled && !bloqueado && "opacity-50")}
                            >
                                {(state) => (
                                    <div
                                        className={cx(
                                            "relative flex items-start gap-2 rounded-md px-2.5 py-2 outline-focus-ring transition duration-100 ease-linear",
                                            !state.isDisabled && "group-hover:bg-primary_hover",
                                            state.isFocused && "bg-primary_hover",
                                            state.isFocusVisible && "outline-2 -outline-offset-2",
                                        )}
                                    >
                                        <Dot size="sm" className={cx("mt-1 size-2 shrink-0", COR_DO_STATUS[s], bloqueado && "opacity-50")} aria-hidden="true" />
                                        <span className="flex min-w-0 flex-col">
                                            <span className={cx("text-sm font-semibold", bloqueado ? "text-disabled" : "text-secondary")}>{STATUS_DO_MULTIEVENTOS[s]}</span>
                                            <span className={cx("text-sm", bloqueado ? "text-warning-primary" : "text-tertiary")}>{isAtual ? T.statusAtual : bloqueado ? motivo : T.descricao[s]}</span>
                                        </span>
                                    </div>
                                )}
                            </AriaMenuItem>
                        );
                    })}
                </Dropdown.Menu>
            </Dropdown.Popover>
        </Dropdown.Root>
    );
}

/** Ícone do item atual invertido, como o menu do evento (BKS-124, BKS-130). */
const invertidos = new WeakMap<FC<{ className?: string }>, FC<HTMLAttributes<HTMLOrSVGElement>>>();
const iconeDoItem = (Icone: FC<{ className?: string }>, atual: boolean): FC<HTMLAttributes<HTMLOrSVGElement>> => {
    if (!atual) return Icone as FC<HTMLAttributes<HTMLOrSVGElement>>;
    let inv = invertidos.get(Icone);
    if (!inv) {
        inv = ({ className }) => (
            <span aria-hidden="true" className={cx(className, "-my-1 mr-1 -ml-1 flex size-7 items-center justify-center rounded-md bg-fg-primary text-bg-primary group-hover/item:text-bg-primary")}>
                <Icone className="size-4" />
            </span>
        );
        invertidos.set(Icone, inv);
    }
    return inv;
};

export function MolduraDoMultieventos({ multieventos, atual, children }: { multieventos?: PacoteMultieventos; atual: SecaoDoMultieventos; children: ReactNode }) {
    const E = usePacotesMultieventos();
    const situacao = multieventos ? situacaoDoMultieventos(multieventos) : undefined;
    const menuRef = useRef<HTMLUListElement>(null);
    // No celular o menu rola de lado: o item atual entra na tela ao abrir a página (UI-NAV-004).
    useEffect(() => {
        const ul = menuRef.current;
        const atualEl = ul?.querySelector<HTMLElement>('[aria-current="page"]');
        if (!ul || !atualEl || ul.scrollWidth <= ul.clientWidth) return;
        ul.scrollLeft = atualEl.offsetLeft - (ul.clientWidth - atualEl.offsetWidth) / 2;
    }, [atual]);
    const encerrado = situacao?.id === "encerrado";
    const copiarId = () => {
        if (!multieventos) return;
        void navigator.clipboard?.writeText(multieventos.id);
        toast.success(T.idCopiado);
    };

    const menu = (
        <nav aria-label={T.menu}>
            <ul ref={menuRef} className="flex flex-col gap-0.5 max-lg:flex-row max-lg:overflow-x-auto max-lg:[scrollbar-width:none]">
                {SECOES.map((s) => {
                    const ativo = s === atual;
                    const bloqueado = !multieventos && s !== "informacoes";
                    return (
                        <li
                            key={s}
                            className={cx(
                                "shrink-0 [&_a]:h-11 [&_a]:max-h-11 [&_a]:bg-transparent [&_a]:px-2 [&_a:hover]:bg-primary_hover",
                                ativo ? "[&_a>span:last-child]:text-primary" : "[&_a>span:last-child]:font-medium",
                                bloqueado && "pointer-events-none opacity-50",
                            )}
                            aria-disabled={bloqueado || undefined}
                            title={bloqueado ? T.salveAntes : undefined}
                        >
                            <NavItemBase type="link" href={multieventos ? rotaDoMultieventos(multieventos.id, s) : undefined} icon={iconeDoItem(ICONES[s], ativo)} current={ativo}>
                                {T.secoes[s]}
                            </NavItemBase>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );

    return (
        <BackstageLayout showEventContext={false} activeProducer="pacotes" chaveDaTela={`pacote-multieventos-${multieventos?.id ?? "novo"}`}>
            <div className="flex w-full min-w-0 flex-col gap-6 lg:flex-row lg:gap-8">
                <aside className="flex shrink-0 flex-col gap-4 lg:sticky lg:top-6 lg:w-64 lg:self-start">
                    <div className="overflow-hidden rounded-2xl bg-primary ring-1 ring-secondary">
                        <div className="relative aspect-[4/3] max-lg:hidden">
                            <PosterDoMultieventos multieventos={multieventos} encerrado={situacao?.id === "encerrado"} />
                            <div className="absolute top-3 left-3">
                                <BadgeWithDot size="sm" type="pill-color" color={situacao?.cor ?? "gray"}>
                                    {situacao?.rotulo ?? T.rascunho}
                                </BadgeWithDot>
                            </div>
                        </div>
                        <div className="flex flex-col gap-3 p-4">
                            <div className="flex items-start gap-2">
                                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                                    {multieventos && (
                                        <span className="flex items-center gap-1 text-sm text-tertiary">
                                            <span className="truncate">{T.id(multieventos.id)}</span>
                                            <ButtonUtility size="xs" color="tertiary" icon={Copy01} tooltip={T.copiarId} onClick={copiarId} />
                                        </span>
                                    )}
                                    <span className="line-clamp-2 text-sm font-semibold text-primary" title={multieventos?.nome}>
                                        {multieventos?.nome ?? T.novo}
                                    </span>
                                    <span className="text-xs text-tertiary">{multieventos && localDoMultieventos(multieventos) ? T.local(localDoMultieventos(multieventos)!) : T.tipo}</span>
                                </div>
                                {multieventos && <ButtonUtility size="sm" color="tertiary" icon={LinkExternal01} tooltip={T.abrirNoSite} href={rotaDaCompra(multieventos.id)} target="_blank" className="shrink-0" />}
                            </div>
                            {multieventos && (
                                <div className="flex flex-col gap-1.5">
                                    <span className="text-sm text-quaternary">{T.statusRotulo}</span>
                                    {encerrado ? (
                                        <>
                                            <BadgeWithDot size="sm" type="pill-color" color="gray" className="self-start">
                                                {situacao!.rotulo}
                                            </BadgeWithDot>
                                            <p className="text-sm text-tertiary">{T.encerradoDica}</p>
                                        </>
                                    ) : (
                                        <SeletorDeStatus multieventos={multieventos} />
                                    )}
                                </div>
                            )}
                            <div className="border-t border-secondary pt-2">{menu}</div>
                        </div>
                    </div>
                </aside>
                <div className="flex min-w-0 flex-1 flex-col gap-6">{children}</div>
            </div>
        </BackstageLayout>
    );
}
