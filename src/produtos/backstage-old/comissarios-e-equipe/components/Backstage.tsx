import type { ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { cx } from "@/utils/cx";
import { BackstageLayout as LayoutAntigo, EventoDoMenuProvider, type BackstageItem, type BackstageSection } from "../../components/Backstage";
import { ThemeToggle } from "../../components/ThemeToggle";
import { useEventoAtual } from "../eventos/data/eventos";
import { useSemearComissarios } from "../freepass/data/minhas-vendas";

/* Adaptador das telas de Comissários para o layout do Backstage antigo (BKO-08). As telas copiadas
 * continuam importando `BackstageLayout` deste caminho; aqui ele vira o layout de 30/10. */

interface Props {
    activeSection?: BackstageSection | "comissarios";
    activeItem?: BackstageItem | "minhas-vendas-evento";
    activeProducer?: string;
    showEventContext?: boolean;
    /** Existe no layout atual; o antigo não tem Guia de configuração. */
    recolherGuia?: boolean;
    children: ReactNode;
}

export function BackstageLayout({ activeSection, activeItem, activeProducer, showEventContext = true, children }: Props) {
    const { pathname } = useLocation();
    const evento = useEventoAtual();
    if (pathname.startsWith("/backstage-old/freepass")) return <CascaDoFreepass>{children}</CascaDoFreepass>;
    return (
        <EventoDoMenuProvider value={evento}>
            <LayoutAntigo
                activeSection={activeSection as BackstageSection | undefined}
                activeItem={activeItem as BackstageItem | undefined}
                activeProducer={activeProducer}
                showEventContext={showEventContext}
                showLayoutSwitcher={false}
            >
                <div className="flex min-w-0 flex-1 flex-col">{children}</div>
            </LayoutAntigo>
        </EventoDoMenuProvider>
    );
}

const ABAS = [
    { rotulo: "Eventos", para: "/backstage-old/freepass/eventos" },
    { rotulo: "Recebimentos", para: "/backstage-old/freepass/recebimentos" },
];

/** O Backstage de 30/10 não tinha Freepass: o painel de quem vende usa uma barra simples, sem o menu da produtora. */
function CascaDoFreepass({ children }: { children: ReactNode }) {
    const { pathname } = useLocation();
    useSemearComissarios();
    return (
        <div className="min-h-screen bg-primary_alt">
            <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-secondary bg-primary px-4 md:px-6">
                <span className="text-md font-semibold text-primary">Freepass</span>
                <nav className="flex items-center gap-1">
                    {ABAS.map((a) => (
                        <Link
                            key={a.para}
                            to={a.para}
                            aria-current={pathname === a.para ? "page" : undefined}
                            className={cx("rounded-md px-3 py-2 text-sm font-semibold", pathname === a.para ? "bg-tertiary text-primary" : "text-tertiary hover:text-primary")}
                        >
                            {a.rotulo}
                        </Link>
                    ))}
                </nav>
                <div className="ml-auto">
                    <ThemeToggle />
                </div>
            </header>
            <main className="mx-auto flex w-full max-w-[1088px] flex-col px-4 py-6 md:px-6">{children}</main>
        </div>
    );
}
