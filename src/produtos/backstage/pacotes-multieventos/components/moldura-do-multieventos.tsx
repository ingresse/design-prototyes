import { type FC, type HTMLAttributes, type ReactNode, useEffect, useRef } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { Announcement02, BarChart07, CalendarCheck01, CheckCircle, Circle, Edit05, LinkExternal01, Package } from "@untitledui/icons";
import { NavItemBase } from "@/components/application/app-navigation/base-components/nav-item";
import { BadgeWithDot } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { faltasParaPublicar, localDoMultieventos, pacotesDoMultieventos, publicarMultieventos, situacaoDoMultieventos, usePacotesMultieventos, type PacoteMultieventos } from "@/plataforma";
import { cx } from "@/utils/cx";
import { BackstageLayout } from "../../components/Backstage";
import { rotaDaCompra, rotaDoMultieventos } from "../data/plataforma";
import { PosterDoMultieventos } from "./poster-do-multieventos";

/*
 * Moldura do pacote multieventos (PMV-03): ele é um evento por baixo, então tem a "cara de evento":
 * o cartão com capa, status, nome e local, o botão de publicar e o menu próprio, com cinco opções:
 * Informações do evento, Pacotes, Aberturas de vendas, Relatórios e Marketing. Sem Pagamento: a forma
 * de pagamento já é por evento e não muda. Fica dentro do Backstage, com "Pacotes" ativo no menu da
 * organização. Ainda sem salvar as informações, só Informações abre (PMV-04).
 */

export type SecaoDoMultieventos = "informacoes" | "pacotes" | "aberturas" | "relatorios" | "marketing";

const T = {
    menu: "Menu do pacote multieventos",
    novo: "Novo pacote multieventos",
    tipo: "pacote multieventos",
    publicar: "Publicar",
    verNoSite: "Ver no site",
    encerrado: "Encerrado",
    rascunho: "Rascunho",
    publicado: "Pacote multieventos publicado",
    publicadoDica: "Os pacotes das aberturas vigentes já aparecem no site.",
    naoDa: "Ainda não dá para publicar",
    salveAntes: "Salve as informações primeiro. Depois você cria os pacotes e as aberturas de vendas.",
    paraPublicar: "Para publicar",
    passoPacote: "Um pacote ligado",
    passoAbertura: "Uma abertura de vendas",
    feito: "feito",
    falta: "falta",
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
    // O que falta para publicar fica à vista, embaixo do botão, e não só num toast (PMV-03, PMV-50).
    const rascunho = !!multieventos && multieventos.status !== "publicado" && situacao?.id !== "encerrado";
    const passos = multieventos
        ? [
              { rotulo: T.passoPacote, ok: pacotesDoMultieventos(E, multieventos).some((p) => p.ativo), href: rotaDoMultieventos(multieventos.id, "pacotes") },
              { rotulo: T.passoAbertura, ok: multieventos.aberturas.length > 0, href: rotaDoMultieventos(multieventos.id, "aberturas") },
          ]
        : [];
    const podePublicar = !!multieventos && !faltasParaPublicar(E, multieventos).length;

    const publicar = () => {
        if (!multieventos) return toast.warning(T.salveAntes);
        const faltas = publicarMultieventos(multieventos.id);
        if (faltas.length) toast.warning(T.naoDa, { description: faltas.join(" ") });
        else toast.success(T.publicado, { description: T.publicadoDica });
    };

    const acao = !multieventos ? (
        <Button size="sm" color="primary" isDisabled className="flex-1">
            {T.publicar}
        </Button>
    ) : situacao?.id === "encerrado" ? (
        <Button size="sm" color="secondary" isDisabled className="flex-1">
            {T.encerrado}
        </Button>
    ) : multieventos.status === "publicado" ? (
        <Button size="sm" color="secondary" href={rotaDaCompra(multieventos.id)} iconTrailing={LinkExternal01} className="flex-1">
            {T.verNoSite}
        </Button>
    ) : (
        <Button size="sm" color="primary" onClick={publicar} className="flex-1">
            {T.publicar}
        </Button>
    );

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
                            <div className="flex flex-col gap-0.5">
                                <span className="line-clamp-2 text-sm font-semibold text-primary" title={multieventos?.nome}>
                                    {multieventos?.nome ?? T.novo}
                                </span>
                                <span className="text-xs text-tertiary">{multieventos && localDoMultieventos(multieventos) ? T.local(localDoMultieventos(multieventos)!) : T.tipo}</span>
                            </div>
                            <div className="flex gap-2">{acao}</div>
                            {rascunho && !podePublicar && (
                                <div className="flex flex-col gap-1.5">
                                    <span className="text-xs font-semibold text-tertiary">{T.paraPublicar}</span>
                                    <ul className="flex flex-col gap-1">
                                        {passos.map((x) => (
                                            <li key={x.rotulo} className="flex items-center gap-2 text-sm">
                                                {x.ok ? (
                                                    <CheckCircle className="size-4 shrink-0 text-fg-success-primary" aria-hidden="true" />
                                                ) : (
                                                    <Circle className="size-4 shrink-0 text-fg-quaternary" aria-hidden="true" />
                                                )}
                                                {x.ok ? (
                                                    <span className="text-tertiary line-through">{x.rotulo}</span>
                                                ) : (
                                                    <Link to={x.href} className="rounded-sm text-secondary underline underline-offset-2 outline-focus-ring hover:text-primary focus-visible:outline-2">
                                                        {x.rotulo}
                                                    </Link>
                                                )}
                                                <span className="sr-only">{x.ok ? T.feito : T.falta}</span>
                                            </li>
                                        ))}
                                    </ul>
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
