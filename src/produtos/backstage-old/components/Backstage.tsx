import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore, type ComponentType, type CSSProperties, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { MenuItem as AriaMenuItem, type Key } from "react-aria-components";
import {
    Announcement01,
    Bank,
    Calendar,
    ChevronDown,
    ClipboardCheck,
    CoinsHand,
    Eye,
    File03,
    Globe01,
    InfoCircle,
    LayoutLeft,
    LayoutTop,
    LogOut01,
    Menu02,
    Package,
    Settings01,
    Settings03,
    Scan,
    ShoppingCart01,
    Ticket01,
    Users01,
    UserPlus01,
    UsersPlus,
    XClose,
} from "@untitledui/icons";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Dropdown } from "@/components/base/dropdown/dropdown";
import { NavButton } from "@/components/application/app-navigation/base-components/nav-button";
import { TreeView } from "@/components/application/tree-view/tree-view";
import { Dot } from "@/components/foundations/dot-icon";
import { cx } from "@/utils/cx";
import LogoBlack from "../../../assets/Company logo_black.svg";
import LogoWhite from "../../../assets/Company logo_white.svg";
import { AlterarStatusModal, ORDEM_STATUS } from "../eventos/components/AlterarStatusModal";
import { EVENTO_STATUS_BADGE_COLOR, EVENTO_STATUS_LABEL, setEventoStatus, useEventoAtual, type EventoStatus } from "../eventos/data/eventos";

/** Logo da Ingresse, clicável, leva para a home do Backstage.
 *  O alvo era a altura da imagem, 20px: no telefone só acertava quem mirasse bem. O padding leva
 *  o alvo a 44px e as margens negativas devolvem o espaço ao layout, para a barra do telefone não
 *  crescer 8px em toda página. */
const BrandLogo = ({ className }: { className?: string }) => {
    const navigate = useNavigate();
    return (
        <button
            type="button"
            onClick={() => navigate("/backstage-old/eventos")}
            aria-label="Ir para a home do Backstage"
            className="-mx-1 -my-1.5 flex shrink-0 items-center rounded-md px-1 py-3 transition-opacity duration-100 ease-linear hover:opacity-80"
        >
            <img src={LogoBlack} alt="Ingresse" className={cx("block dark:hidden", className)} />
            <img src={LogoWhite} alt="Ingresse" className={cx("hidden dark:block", className)} />
        </button>
    );
};
import { ThemeToggle } from "./ThemeToggle";
import { RemixDock } from "./remix/RemixShell";
import { ROTA_ENTRADA } from "./rota-entrada";

type EventoDoMenu = ReturnType<typeof useEventoAtual>;
const EventoDoMenuContext = createContext<EventoDoMenu | null>(null);
/** Comissários (BKO-08) tem a própria lista de eventos, a da plataforma: o card do evento mostra o evento de lá. */
export const EventoDoMenuProvider = EventoDoMenuContext.Provider;
function useEventoDoMenu(): EventoDoMenu {
    const daCopia = useEventoAtual();
    return useContext(EventoDoMenuContext) ?? daCopia;
}

export type BackstageSection =
    | "equipe-e-comissarios"
    | "equipe-e-permissoes"
    | "informacoes-evento"
    | "itens"
    | "pesquisas"
    | "cortesias"
    | "equipe-de-operacao"
    | "estrategias-venda"
    | "gerenciamento-cotas"
    | "coleta-dados"
    | "controle-de-entrada"
    | "relatorios"
    | "marketing";

/** Variante do event rail. "gestao-operacao" é o menu usado no contexto da Equipe de operação v3. */
export type RailVariant = "gestao-operacao";

export type BackstageItem =
    | "equipe-e-comissarios"
    | "relatorio-comissarios"
    | "informacoes-gerais"
    | "permissao-envio"
    | "catalogo-itens"
    | "catalogo-ingressos"
    | "catalogo-combos"
    | "catalogo-produtos"
    | "catalogo-aberturas"
    | "emissao-cortesias"
    | "bilheteria-online"
    | "grupos-operacao"
    | "lotes-sincronizados"
    | "compras-em-grupo"
    | "vendas-por-grupo"
    | "transacoes"
    | "acesso"
    | "bordero"
    | "transferencias"
    | "comparativos"
    | "relatorio-personalizado"
    | "relatorio-questionarios"
    | "chave-de-acesso"
    | "formularios-compra"
    | "controle-de-entrada";

const DISABLED_KEYS: Key[] = ["catalogo-combos", "catalogo-produtos"];

/** Uma única instância do modal de status vive no BackstageLayout — qualquer
 *  gatilho dentro do contexto do evento (card desktop, topo mobile, drawer
 *  mobile, ou uma página inteira como "Informações do evento") abre essa
 *  mesma instância em vez de criar a sua própria. */
const EventStatusModalContext = createContext<(statusInicial?: EventoStatus) => void>(() => {});
export const useAbrirModalDeStatus = () => useContext(EventStatusModalContext);

interface BackstageLayoutProps {
    activeSection?: BackstageSection;
    activeItem?: BackstageItem;
    activeProducer?: string;
    /** Mostra o contexto do evento (card + funcionalidades). Default: true. */
    showEventContext?: boolean;
    /** Mostra o switch flutuante de variante de layout (clássico/topbar). Default: true. */
    showLayoutSwitcher?: boolean;
    /** Variante do menu de funcionalidades do evento (event rail). Default: menu padrão. */
    railVariant?: RailVariant;
    /** Telas de operação usadas no tablet (ex.: Controle de entrada): o menu do celular vale até 1280 px,
     *  e os menus laterais só aparecem a partir de xl, para o conteúdo não ficar espremido no tablet em pé. */
    compactoAteXl?: boolean;
    children: ReactNode;
}

/** true quando a tela pediu o menu do celular até xl (compactoAteXl). */
const CompactoAteXl = createContext(false);

/* ------------------------------------------------------------------ */
/*  Variante de layout — alterna entre a shell clássica (rails         */
/*  laterais) e a nova (barra da organização no topo). Persistida em   */
/*  localStorage para sobreviver à navegação entre páginas.            */
/* ------------------------------------------------------------------ */

type LayoutVariant = "classic" | "topbar";
const LAYOUT_STORAGE_KEY = "backstage-old:layout-variant";

function useLayoutVariant(): [LayoutVariant, (v: LayoutVariant) => void] {
    const [variant, setVariant] = useState<LayoutVariant>(() => {
        if (typeof window === "undefined") return "classic";
        return window.localStorage.getItem(LAYOUT_STORAGE_KEY) === "topbar" ? "topbar" : "classic";
    });
    const update = useCallback((v: LayoutVariant) => {
        setVariant(v);
        try {
            window.localStorage.setItem(LAYOUT_STORAGE_KEY, v);
        } catch {
            /* ignora ambientes sem storage */
        }
    }, []);
    return [variant, update];
}

// O switch de layout é ferramenta de protótipo: fica oculto e alterna com Shift+L.
// Estado no módulo para continuar visível ao navegar entre páginas.
let switcherVisivel = false;
const switcherListeners = new Set<() => void>();

function useSwitcherVisivel() {
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const alvo = e.target as HTMLElement | null;
            const digitando = alvo?.closest("input, textarea, select, [contenteditable='true']");
            if (!e.shiftKey || e.metaKey || e.ctrlKey || e.altKey || e.key.toLowerCase() !== "l" || digitando) return;
            switcherVisivel = !switcherVisivel;
            switcherListeners.forEach((l) => l());
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, []);
    return useSyncExternalStore(
        (fn) => {
            switcherListeners.add(fn);
            return () => switcherListeners.delete(fn);
        },
        () => switcherVisivel,
    );
}

export function BackstageLayout({
    activeSection,
    activeItem,
    activeProducer,
    showEventContext = true,
    showLayoutSwitcher = true,
    railVariant,
    compactoAteXl = false,
    children,
}: BackstageLayoutProps) {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [variant, setVariant] = useLayoutVariant();
    const mostrarSwitcher = useSwitcherVisivel();
    const [statusModalOpen, setStatusModalOpen] = useState(false);
    const [statusInicial, setStatusInicial] = useState<EventoStatus | undefined>(undefined);
    const eventoAtual = useEventoDoMenu();

    const abrirModalDeStatus = useCallback((status?: EventoStatus) => {
        setStatusInicial(status);
        setStatusModalOpen(true);
    }, []);

    useEffect(() => {
        if (!isMobileMenuOpen) return;
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") setIsMobileMenuOpen(false);
        };
        window.addEventListener("keydown", onKey);
        return () => {
            document.body.style.overflow = prev;
            window.removeEventListener("keydown", onKey);
        };
    }, [isMobileMenuOpen]);

    const mobileChrome = (
        <>
            <MobileTopBar onOpenMenu={() => setIsMobileMenuOpen(true)} showEventContext={showEventContext} />
            <MobileDrawer
                isOpen={isMobileMenuOpen}
                onClose={() => setIsMobileMenuOpen(false)}
                showEventContext={showEventContext}
                activeProducer={activeProducer}
                activeSection={activeSection}
                activeItem={activeItem}
                railVariant={railVariant}
            />
        </>
    );

    const statusModal = showEventContext && (
        <AlterarStatusModal
            isOpen={statusModalOpen}
            onClose={() => setStatusModalOpen(false)}
            statusAtual={eventoAtual.status}
            statusInicial={statusInicial}
            onConfirm={(novoStatus) => setEventoStatus(eventoAtual.id, novoStatus)}
        />
    );

    if (variant === "topbar") {
        return (
            <EventStatusModalContext.Provider value={abrirModalDeStatus}>
                <div
                    className="min-h-screen bg-primary_alt"
                    style={{ "--bs-header-offset": "64px" } as CSSProperties}
                >
                    {mobileChrome}
                    <OrgTopBar activeProducer={activeProducer} />
                    <div className="flex flex-col gap-3 px-2 py-3 md:flex-row md:gap-6 md:px-6 md:py-6">
                        {showEventContext && <EventRailTop activeSection={activeSection} activeItem={activeItem} railVariant={railVariant} />}
                        <main className="flex min-w-0 flex-1 flex-col">
                            <div className="mx-auto flex w-full max-w-[1088px] flex-1 flex-col">{children}</div>
                        </main>
                        <RemixDock />
                    </div>
                    {showLayoutSwitcher && mostrarSwitcher && <LayoutSwitcher variant={variant} onChange={setVariant} />}
                    {statusModal}
                </div>
            </EventStatusModalContext.Provider>
        );
    }

    return (
        <EventStatusModalContext.Provider value={abrirModalDeStatus}>
          <CompactoAteXl.Provider value={compactoAteXl}>
            <div className="min-h-screen bg-primary_alt">
                {mobileChrome}
                <div className={cx("flex min-h-screen flex-col gap-3 px-2 py-3", compactoAteXl ? "xl:flex-row xl:px-3 xl:py-6" : "md:flex-row md:px-3 md:py-6")}>
                    <ProducerRail activeProducer={activeProducer} />
                    {showEventContext && <EventRail activeSection={activeSection} activeItem={activeItem} railVariant={railVariant} />}
                    {children}
                    <RemixDock />
                </div>
                {showLayoutSwitcher && mostrarSwitcher && <LayoutSwitcher variant={variant} onChange={setVariant} />}
                {statusModal}
            </div>
          </CompactoAteXl.Provider>
        </EventStatusModalContext.Provider>
    );
}

/* ------------------------------------------------------------------ */
/*  Switch flutuante para alternar entre as duas shells.               */
/* ------------------------------------------------------------------ */

const LAYOUT_OPTIONS = [
    { id: "classic", icon: LayoutLeft, label: "Clássico" },
    { id: "topbar", icon: LayoutTop, label: "Novo" },
] as const;

const LayoutSwitcher = ({ variant, onChange }: { variant: LayoutVariant; onChange: (v: LayoutVariant) => void }) => (
    <div className="fixed bottom-4 right-4 z-50 hidden items-center gap-1 rounded-full bg-primary p-1 shadow-lg ring-1 ring-border-secondary md:flex">
        {LAYOUT_OPTIONS.map((opt) => {
            const active = variant === opt.id;
            return (
                <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange(opt.id)}
                    aria-pressed={active}
                    className={cx(
                        "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold transition duration-100 ease-linear",
                        active ? "bg-secondary text-primary ring-1 ring-border-secondary" : "text-tertiary hover:text-secondary_hover",
                    )}
                >
                    <opt.icon className="size-4" aria-hidden="true" />
                    {opt.label}
                </button>
            );
        })}
    </div>
);

/* ------------------------------------------------------------------ */
/*  Mobile top bar + drawer                                           */
/* ------------------------------------------------------------------ */

const MobileTopBar = ({ onOpenMenu, showEventContext }: { onOpenMenu: () => void; showEventContext?: boolean }) => {
    const evento = useEventoDoMenu();
    const abrirModalDeStatus = useAbrirModalDeStatus();
    const compacto = useContext(CompactoAteXl);
    return (
        <header className={cx("sticky top-0 z-30", compacto ? "xl:hidden" : "md:hidden")}>
            <div className="flex items-center justify-between gap-3 border-b border-secondary bg-primary px-4 py-3">
                <BrandLogo className="h-5" />
                <button
                    type="button"
                    onClick={onOpenMenu}
                    aria-label="Abrir menu"
                    className="flex size-9 shrink-0 items-center justify-center rounded-md text-fg-secondary transition duration-100 ease-linear hover:bg-secondary"
                >
                    <Menu02 className="size-5" />
                </button>
            </div>
            {showEventContext && (
                <div className="flex items-center gap-2.5 border-b border-secondary bg-primary px-4 py-2">
                    <img src={evento.cover} alt="" className="size-9 shrink-0 rounded-md object-cover" />
                    <div className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-sm leading-tight font-semibold text-primary">{evento.nome}</span>
                        <span className="text-sm text-tertiary">ID: {evento.id}</span>
                    </div>
                    <Badge size="sm" type="pill-color" color={EVENTO_STATUS_BADGE_COLOR[evento.status]}>
                        {EVENTO_STATUS_LABEL[evento.status]}
                    </Badge>
                    {evento.status !== "encerrado" && (
                        <ButtonUtility
                            className="size-11"
                            color="tertiary"
                            icon={ChevronDown}
                            tooltip="Alterar status do evento"
                            onClick={() => abrirModalDeStatus()}
                        />
                    )}
                </div>
            )}
        </header>
    );
};

const MobileEventCard = () => {
    const evento = useEventoDoMenu();
    const abrirModalDeStatus = useAbrirModalDeStatus();
    return (
        <div className="flex items-start gap-3 rounded-xl bg-secondary p-3">
            <img src={evento.cover} alt={evento.nome} className="size-16 shrink-0 rounded-lg object-cover" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                    <span className="text-sm text-tertiary">ID: {evento.id}</span>
                    <div className="flex items-center gap-1">
                        <Badge size="sm" type="pill-color" color={EVENTO_STATUS_BADGE_COLOR[evento.status]}>
                            {EVENTO_STATUS_LABEL[evento.status]}
                        </Badge>
                        {evento.status !== "encerrado" && (
                            <ButtonUtility
                                className="size-11"
                                color="tertiary"
                                icon={ChevronDown}
                                tooltip="Alterar status do evento"
                                onClick={() => abrirModalDeStatus()}
                            />
                        )}
                    </div>
                </div>
                <p className="text-sm font-semibold leading-snug text-primary line-clamp-2">{evento.nome}</p>
            </div>
        </div>
    );
};

const SECTION_LABELS: Record<BackstageSection, string> = {
    "equipe-e-permissoes": "Equipe e Permissões",
    "informacoes-evento": "Informações do evento",
    itens: "Itens",
    pesquisas: "Coleta de dados",
    cortesias: "Emissão de ingressos",
    "equipe-de-operacao": "Equipe de operação",
    relatorios: "Relatórios",
    marketing: "Marketing",
};

const ITEM_LABELS: Record<BackstageItem, string> = {
    "permissao-envio": "Permissão de envio",
    "catalogo-itens": "Itens",
    "catalogo-ingressos": "Ingressos",
    "catalogo-combos": "Combos",
    "catalogo-produtos": "Produtos",
    "catalogo-aberturas": "Aberturas de vendas",
    "emissao-cortesias": "Cortesia",
    "bilheteria-online": "Bilheteria online",
    "grupos-operacao": "Grupos de operação",
    "vendas-por-grupo": "Vendas",
    transacoes: "Transações",
    acesso: "Acesso",
    bordero: "Borderô",
    transferencias: "Transferências",
    comparativos: "Comparativos",
    "relatorio-personalizado": "Relatório personalizado",
    "relatorio-questionarios": "Questionários",
    "chave-de-acesso": "Chave de acesso",
    "formularios-compra": "Perguntas por ingresso",
};

const MobileSectionSelector = ({
    activeSection,
    activeItem,
}: {
    activeSection?: BackstageSection;
    activeItem?: BackstageItem;
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const sectionLabel = activeSection ? SECTION_LABELS[activeSection] : null;
    const itemLabel = activeItem ? ITEM_LABELS[activeItem] : null;
    const breadcrumb = sectionLabel
        ? itemLabel
            ? `${sectionLabel} › ${itemLabel}`
            : sectionLabel
        : "Selecionar seção";

    return (
        <div className="flex flex-col">
            <button
                type="button"
                onClick={() => setIsOpen((v) => !v)}
                aria-expanded={isOpen}
                className={cx(
                    "flex items-center justify-between gap-3 rounded-xl bg-secondary px-4 py-3 text-left ring-1 ring-border-secondary transition duration-100 ease-linear hover:bg-secondary_hover",
                    isOpen && "ring-2 ring-brand",
                )}
            >
                <span className="truncate text-sm font-semibold text-primary">
                    {breadcrumb}
                </span>
                <ChevronDown
                    className={cx(
                        "size-5 shrink-0 text-fg-secondary transition-transform duration-150",
                        isOpen && "rotate-180",
                    )}
                />
            </button>
            {isOpen && (
                <div className="mt-2 rounded-xl bg-secondary p-2 ring-1 ring-border-secondary">
                    <EventFunctionalitiesList
                        activeSection={activeSection}
                        activeItem={activeItem}
                    />
                </div>
            )}
        </div>
    );
};

interface MobileDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    showEventContext?: boolean;
    activeSection?: BackstageSection;
    activeItem?: BackstageItem;
    activeProducer?: string;
    railVariant?: RailVariant;
}

const PRODUCER_NAV: Array<{
    id: string;
    icon: ComponentType<{ className?: string }>;
    label: string;
    href?: string;
    children?: Array<{ id: string; label: string }>;
}> = [
    { id: "eventos", icon: Calendar, label: "Eventos", href: "/backstage-old/eventos" },
    { id: "comissarios", icon: UserPlus01, label: "Comissários", href: "/backstage-old/comissarios" },
    { id: "pedidos", icon: ShoppingCart01, label: "Pedidos", href: "/backstage-old/pedidos" },
    { id: "permissao", icon: UsersPlus, label: "Permissão", href: "/backstage-old/permissao-envio" },
    { id: "produtos", icon: Package, label: "Produtos" },
    {
        id: "publico",
        icon: Users01,
        label: "Público",
        children: [{ id: "segmentos", label: "Segmentos" }],
    },
    {
        id: "ajustes",
        icon: Settings01,
        label: "Ajustes",
        children: [
            { id: "termos", label: "Termos de uso" },
            { id: "organizacao", label: "Organização" },
        ],
    },
];

/** Controle de entrada: "Entrada" fica no menu da organização depois de Público, antes de Ajustes. */
function comEntrada<T extends { id: string }>(lista: T[]): Array<T | (T & { id: "entrada"; icon: typeof Scan; label: string; href: string })> {
    const i = lista.findIndex((x) => x.id === "publico") + 1;
    const item = { id: "entrada", icon: Scan, label: "Entrada", href: ROTA_ENTRADA } as unknown as T;
    return [...lista.slice(0, i), item, ...lista.slice(i)];
}

/* ------------------------------------------------------------------ */
/*  Menu de funcionalidades — versão MOBILE (accordion touch).         */
/* ------------------------------------------------------------------ */

interface EventNavItem {
    id: BackstageItem;
    label: string;
    href: string;
    novo?: boolean;
    ia?: boolean;
}
interface EventNavSection {
    id: BackstageSection;
    label: string;
    icon: ComponentType<{ className?: string }>;
    novo?: boolean;
    /** Vazio = seção sem destino (apenas rótulo, desabilitada). */
    items: EventNavItem[];
}

const EVENT_NAV: EventNavSection[] = [
    {
        id: "informacoes-evento", label: "Informações do evento", icon: InfoCircle, items: [
            { id: "informacoes-gerais", label: "Informações do evento", href: "/backstage-old/informacoes-evento" },
        ],
    },
    { id: "equipe-de-operacao", label: "Equipe de operação", icon: UsersPlus, novo: true, items: [{ id: "grupos-operacao", label: "Grupos de operação", href: "/backstage-old/equipe-de-operacao" }] },
    { id: "equipe-e-comissarios", label: "Equipe e comissários", icon: Users01, novo: true, items: [{ id: "equipe-e-comissarios", label: "Equipe e comissários", href: "/backstage-old/evento/equipe" }] },
    {
        id: "itens", label: "Itens", icon: ShoppingCart01, items: [
            { id: "catalogo-ingressos", label: "Ingressos", href: "/backstage-old/catalogo/ingressos" },
            { id: "catalogo-combos", label: "Combos", href: "/backstage-old/catalogo/ingressos" },
            { id: "catalogo-produtos", label: "Produtos", href: "/backstage-old/catalogo/ingressos", novo: true },
        ],
    },
    {
        id: "cortesias", label: "Emissão de ingressos", icon: Ticket01, novo: true, items: [
            { id: "emissao-cortesias", label: "Cortesia", href: "/backstage-old/cortesias" },
            { id: "bilheteria-online", label: "Bilheteria online", href: "/backstage-old/bilheteria" },
        ],
    },
    {
        id: "relatorios", label: "Relatórios", icon: File03, items: [
            { id: "vendas-por-grupo", label: "Vendas", href: "/backstage-old/relatorios/vendas-por-grupo" },
            { id: "relatorio-comissarios", label: "Comissários", href: "/backstage-old/relatorios/comissarios", novo: true },
            { id: "transacoes", label: "Transações", href: "/backstage-old/relatorios/transacoes" },
            { id: "acesso", label: "Acesso", href: "/backstage-old/relatorios/acesso" },
            { id: "bordero", label: "Borderô", href: "/backstage-old/relatorios/bordero" },
            { id: "transferencias", label: "Transferências", href: "/backstage-old/relatorios/transferencias" },
            { id: "comparativos", label: "Comparativos", href: "/backstage-old/relatorios/comparativos", novo: true },
            { id: "relatorio-questionarios", label: "Questionários", href: "/backstage-old/relatorios/questionarios" },
            { id: "relatorio-personalizado", label: "Relatório personalizado", href: "/backstage-old/relatorios/relatorio-personalizado", ia: true },
        ],
    },
    { id: "marketing", label: "Marketing", icon: Announcement01, items: [{ id: "chave-de-acesso", label: "Chave de acesso", href: "/backstage-old/marketing/chave-de-acesso" }] },
];

// Menu do contexto da Equipe de operação v3 (variante "gestao-operacao").
const EVENT_NAV_GESTAO_OPERACAO: EventNavSection[] = [
    { id: "informacoes-evento", label: "Informações do evento", icon: InfoCircle, items: [{ id: "informacoes-gerais", label: "Informações do evento", href: "/backstage-old/informacoes-evento" }] },
    {
        id: "itens", label: "Itens", icon: ShoppingCart01, items: [
            { id: "catalogo-ingressos", label: "Ingressos", href: "/backstage-old/catalogo/ingressos" },
            { id: "catalogo-combos", label: "Combos", href: "/backstage-old/catalogo/ingressos" },
            { id: "catalogo-produtos", label: "Produtos", href: "/backstage-old/catalogo/ingressos", novo: true },
        ],
    },
    {
        id: "estrategias-venda", label: "Estratégias de venda", icon: CoinsHand, items: [
            { id: "lotes-sincronizados", label: "Lotes Sincronizados", href: "#" },
            { id: "compras-em-grupo", label: "Compras em grupo", href: "#" },
        ],
    },
    {
        id: "cortesias", label: "Cortesias", icon: Ticket01, items: [
            { id: "emissao-cortesias", label: "Cortesia", href: "/backstage-old/cortesias" },
            { id: "bilheteria-online", label: "Bilheteria online", href: "/backstage-old/bilheteria" },
        ],
    },
    // Primeiro nível, logo abaixo de Cortesias e sem submenu — como no Figma.
    { id: "gerenciamento-cotas", label: "Gerenciamento de cotas", icon: Settings03, items: [{ id: "gerenciamento-cotas", label: "Gerenciamento de cotas", href: "/backstage-old/equipe-de-operacao/v3" }] },
    {
        id: "relatorios", label: "Relatórios", icon: File03, items: [
            { id: "vendas-por-grupo", label: "Vendas", href: "/backstage-old/relatorios/vendas-por-grupo" },
            { id: "transacoes", label: "Transações", href: "/backstage-old/relatorios/transacoes" },
            { id: "acesso", label: "Acesso", href: "/backstage-old/relatorios/acesso" },
            { id: "bordero", label: "Borderô", href: "/backstage-old/relatorios/bordero" },
            { id: "transferencias", label: "Transferências", href: "/backstage-old/relatorios/transferencias" },
            { id: "comparativos", label: "Comparativos", href: "/backstage-old/relatorios/comparativos" },
            { id: "relatorio-questionarios", label: "Questionários", href: "/backstage-old/relatorios/questionarios" },
            { id: "relatorio-personalizado", label: "Relatório personalizado", href: "/backstage-old/relatorios/relatorio-personalizado", ia: true },
        ],
    },
    { id: "marketing", label: "Marketing", icon: Announcement01, items: [{ id: "chave-de-acesso", label: "Chave de acesso", href: "/backstage-old/marketing/chave-de-acesso" }] },
    { id: "coleta-dados", label: "Coleta de dados", icon: ClipboardCheck, items: [] },
];

const ItemBadges = ({ item }: { item: EventNavItem }) => (
    <>
        {item.novo && <Badge size="sm" type="pill-color" color="error">Novo</Badge>}
        {item.ia && <Badge size="sm" type="pill-color" color="brand">IA</Badge>}
    </>
);

const MobileEventNav = ({ activeSection, activeItem, railVariant, onNavigate }: { activeSection?: BackstageSection; activeItem?: BackstageItem; railVariant?: RailVariant; onNavigate: (href: string) => void }) => {
    const [open, setOpen] = useState<Set<string>>(() => new Set(activeSection ? [activeSection] : []));
    const toggle = (id: string) => setOpen((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });

    const rowBase = "flex items-center gap-3 rounded-lg px-3 py-3 text-left transition duration-100 ease-linear";
    const nav = railVariant === "gestao-operacao" ? EVENT_NAV_GESTAO_OPERACAO : EVENT_NAV;
    const hrefs = useHrefsDoMenu();

    return (
        <div className="flex flex-col gap-0.5">
            {nav.map((sec) => {
                const active = activeSection === sec.id;
                const rowCls = cx(rowBase, active ? "bg-tertiary text-primary" : "text-secondary hover:bg-tertiary");
                const badge = sec.novo && <Badge size="sm" type="pill-color" color="error">Novo</Badge>;

                // Sem destino → apenas rótulo (desabilitado).
                if (sec.items.length === 0) {
                    return (
                        <div key={sec.id} className={cx(rowBase, "cursor-not-allowed text-tertiary opacity-60")}>
                            <sec.icon className="size-5 shrink-0 text-fg-quaternary" />
                            <span className="flex-1 text-sm font-medium">{sec.label}</span>
                        </div>
                    );
                }

                // Um único destino → a própria seção vira link.
                if (sec.items.length === 1) {
                    return (
                        <button key={sec.id} type="button" onClick={() => onNavigate(hrefs[sec.items[0].id] ?? sec.items[0].href)} className={rowCls}>
                            <sec.icon className="size-5 shrink-0 text-fg-secondary" />
                            <span className="flex-1 text-sm font-medium">{sec.label}</span>
                            {badge}
                        </button>
                    );
                }

                // Vários destinos → accordion.
                const isOpen = open.has(sec.id);
                return (
                    <div key={sec.id} className="flex flex-col">
                        <button type="button" onClick={() => toggle(sec.id)} aria-expanded={isOpen} className={rowCls}>
                            <sec.icon className="size-5 shrink-0 text-fg-secondary" />
                            <span className="flex-1 text-sm font-medium">{sec.label}</span>
                            {badge}
                            <ChevronDown className={cx("size-4 shrink-0 text-fg-quaternary transition-transform duration-150", isOpen && "rotate-180")} />
                        </button>
                        {isOpen && (
                            <div className="flex flex-col gap-0.5 py-1 pl-11">
                                {sec.items.map((it) => (
                                    <button
                                        key={it.id}
                                        type="button"
                                        onClick={() => onNavigate(hrefs[it.id] ?? it.href)}
                                        className={cx("flex items-center gap-2 rounded-md px-3 py-2.5 text-left text-sm transition duration-100 ease-linear", activeItem === it.id ? "bg-tertiary font-medium text-primary" : "text-secondary hover:bg-tertiary")}
                                    >
                                        <span className="flex-1">{it.label}</span>
                                        <ItemBadges item={it} />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
};

const MobileDrawer = ({ isOpen, onClose, showEventContext, activeSection, activeItem, activeProducer, railVariant }: MobileDrawerProps) => {
    const navigate = useNavigate();
    const [expanded, setExpanded] = useState<Set<string>>(new Set());
    const compacto = useContext(CompactoAteXl);
    if (!isOpen) return null;
    const toggle = (id: string) =>
        setExpanded((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });

    return (
        <div className={cx("fixed inset-0 z-50 flex", compacto ? "xl:hidden" : "md:hidden")}>
            <aside className="relative flex h-full w-[85%] max-w-[340px] flex-col gap-1 overflow-y-auto bg-secondary p-3 shadow-xl">
                <div className="flex items-center justify-between gap-2 pb-2">
                    <BrandLogo className="h-5" />
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Fechar menu"
                        className="flex size-9 items-center justify-center rounded-md text-fg-secondary transition duration-100 ease-linear hover:bg-tertiary"
                    >
                        <XClose className="size-5" />
                    </button>
                </div>

                {showEventContext && (
                    <div className="mb-1 flex flex-col gap-3 border-b border-secondary pb-3">
                        <MobileEventCard />
                        <div className="flex flex-col gap-1">
                            <span className="px-1 text-xs font-semibold tracking-wide text-quaternary uppercase">Funcionalidades do evento</span>
                            <MobileEventNav
                                activeSection={activeSection}
                                activeItem={activeItem}
                                railVariant={railVariant}
                                onNavigate={(href) => { navigate(href); onClose(); }}
                            />
                        </div>
                    </div>
                )}

                <nav className="flex flex-col gap-0.5">
                    {comEntrada(PRODUCER_NAV).map((entry) => {
                        const isActive = entry.id === (activeProducer ?? "eventos");
                        const isExpanded = expanded.has(entry.id);
                        const hasChildren = !!entry.children?.length;
                        return (
                            <div key={entry.id} className="flex flex-col">
                                <button
                                    type="button"
                                    onClick={
                                        hasChildren
                                            ? () => toggle(entry.id)
                                            : entry.href
                                              ? () => {
                                                    navigate(entry.href!);
                                                    onClose();
                                                }
                                              : undefined
                                    }
                                    className={cx(
                                        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-left transition duration-100 ease-linear",
                                        isActive
                                            ? "bg-tertiary text-primary"
                                            : "text-secondary hover:bg-tertiary",
                                    )}
                                >
                                    <entry.icon className="size-5 shrink-0 text-fg-secondary" />
                                    <span className="flex-1 text-sm font-medium">
                                        {entry.label}
                                    </span>
                                    {hasChildren && (
                                        <ChevronDown
                                            className={cx(
                                                "size-4 shrink-0 text-fg-quaternary transition-transform duration-150",
                                                isExpanded && "rotate-180",
                                            )}
                                        />
                                    )}
                                </button>
                                {hasChildren && isExpanded && (
                                    <div className="flex flex-col gap-0.5 pl-11">
                                        {entry.children?.map((child) => (
                                            <button
                                                key={child.id}
                                                type="button"
                                                className="rounded-md px-3 py-2 text-left text-sm text-secondary transition duration-100 ease-linear hover:bg-tertiary"
                                            >
                                                {child.label}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </nav>

                <div className="mt-auto flex flex-col gap-2 pt-4">
                    <button
                        type="button"
                        className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-secondary transition duration-100 ease-linear hover:bg-tertiary"
                    >
                        <Globe01 className="size-5 shrink-0 text-fg-secondary" />
                        <span className="text-sm font-medium">Alterar idioma</span>
                    </button>
                    <button
                        type="button"
                        className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-secondary transition duration-100 ease-linear hover:bg-tertiary"
                    >
                        <LogOut01 className="size-5 shrink-0 text-fg-secondary" />
                        <span className="text-sm font-medium">Sair</span>
                    </button>
                    <button
                        type="button"
                        className="flex items-center justify-between gap-3 rounded-full bg-tertiary px-3 py-2 ring-1 ring-border-secondary transition duration-100 ease-linear hover:bg-primary_hover"
                    >
                        <span className="flex items-center gap-2">
                            <span className="flex size-6 items-center justify-center overflow-hidden rounded-full bg-secondary-solid text-[10px] font-bold text-base-white">
                                OR
                            </span>
                            <span className="text-sm font-medium text-primary">
                                {"{org_name}"}
                            </span>
                        </span>
                        <ChevronDown className="size-4 text-fg-quaternary" />
                    </button>
                </div>

                <div className="pt-2">
                    <ThemeToggle />
                </div>
            </aside>
            <button
                type="button"
                aria-label="Fechar menu"
                onClick={onClose}
                className="flex-1 bg-overlay"
            />
        </div>
    );
};

interface ProducerRailItemProps {
    icon: ComponentType<{ className?: string }>;
    label: string;
    isActive?: boolean;
    href?: string;
}

const ProducerRailItem = ({ icon: Icon, label, isActive, href }: ProducerRailItemProps) => {
    const navigate = useNavigate();
    return (
        <button
            type="button"
            onClick={href ? () => navigate(href) : undefined}
            className={cx(
                "flex flex-col items-center gap-1 rounded-md px-2 py-2 transition duration-100 ease-linear",
                isActive ? "text-secondary" : "text-tertiary hover:text-secondary_hover",
            )}
        >
            <span
                className={cx(
                    "flex size-10 items-center justify-center rounded-lg transition duration-100 ease-linear",
                    isActive ? "bg-tertiary" : "hover:bg-secondary_hover",
                )}
            >
                <Icon className="size-5" />
            </span>
            <span className="text-center text-xs font-medium leading-tight whitespace-pre-line">{label}</span>
        </button>
    );
};

const ProducerRail = ({ activeProducer }: { activeProducer?: string }) => {
    return (
    <aside
        className={cx(
            "sticky top-6 hidden h-[calc(100vh-3rem)] w-[72px] shrink-0 flex-col items-center justify-between rounded-2xl bg-primary py-4",
            useContext(CompactoAteXl) ? "xl:flex" : "lg:flex",
        )}
    >
        <div className="flex flex-col items-center gap-4">
            <div className="relative">
                <span className="flex size-10 items-center justify-center overflow-hidden rounded-lg bg-secondary-solid text-xs font-bold text-base-white">
                    eng
                </span>
                <button
                    type="button"
                    className="absolute -right-1 -bottom-1 flex size-4 items-center justify-center rounded-full bg-primary ring-1 ring-secondary"
                    aria-label="Trocar produtor"
                >
                    <ChevronDown className="size-3 text-fg-quaternary" />
                </button>
            </div>
            <nav className="flex flex-col items-center gap-1">
                <ProducerRailItem icon={Calendar} label="Eventos" href="/backstage-old/eventos" isActive={activeProducer === "eventos" || !activeProducer} />
                <ProducerRailItem icon={UsersPlus} label="Membros" href="/backstage-old/membros" isActive={activeProducer === "equipe"} />
                <ProducerRailItem icon={UserPlus01} label="Comissários" href="/backstage-old/comissarios" isActive={activeProducer === "comissarios"} />
                <ProducerRailItem icon={Bank} label="Finanças" />
                <ProducerRailItem
                    icon={ShoppingCart01}
                    label="Pedidos"
                    href="/backstage-old/pedidos"
                    isActive={activeProducer === "pedidos"}
                />
                <ProducerRailItem icon={Users01} label="Público" href="/backstage-old/publico" isActive={activeProducer === "publico"} />
                <ProducerRailItem icon={Scan} label="Entrada" href={ROTA_ENTRADA} isActive={activeProducer === "entrada"} />
                <ProducerRailItem icon={Settings01} label="Ajustes" />
            </nav>
        </div>
        <ThemeToggle />
    </aside>
    );
};

interface EventRailProps {
    activeSection?: BackstageSection;
    activeItem?: BackstageItem;
    railVariant?: RailVariant;
}

/** Scrollbar suave (fino, track transparente, thumb em cor de borda) — evita
 *  o contraste alto do scrollbar global dentro do card branco do menu. */
const SOFT_SCROLLBAR =
    "[&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[var(--color-border-secondary)] hover:[&::-webkit-scrollbar-thumb]:bg-[var(--color-border-primary)]";

const EventRail = ({ activeSection, activeItem, railVariant }: EventRailProps) => (
    <aside
        className={cx(
            "sticky top-6 hidden h-[calc(100vh-3rem)] w-[280px] shrink-0 flex-col gap-3 overflow-y-auto rounded-2xl bg-primary p-3",
            useContext(CompactoAteXl) ? "xl:flex" : "md:flex",
            SOFT_SCROLLBAR,
        )}
    >
        <EventDetailsCard />
        <EventFunctionalitiesList activeSection={activeSection} activeItem={activeItem} railVariant={railVariant} />
    </aside>
);

/* ------------------------------------------------------------------ */
/*  Nova shell — barra horizontal da organização no topo.              */
/* ------------------------------------------------------------------ */

const ORG_NAV: Array<{ id: string; icon: ComponentType<{ className?: string }>; label: string; href?: string }> = [
    { id: "eventos", icon: Calendar, label: "Eventos", href: "/backstage-old/eventos" },
    { id: "equipe", icon: UsersPlus, label: "Membros", href: "/backstage-old/membros" },
    { id: "comissarios", icon: UserPlus01, label: "Comissários", href: "/backstage-old/comissarios" },
    { id: "financas", icon: Bank, label: "Finanças" },
    { id: "pedidos", icon: ShoppingCart01, label: "Pedidos", href: "/backstage-old/pedidos" },
    { id: "publico", icon: Users01, label: "Público" },
    { id: "ajustes", icon: Settings01, label: "Ajustes" },
];

const OrgTopBar = ({ activeProducer }: { activeProducer?: string }) => {
    const navigate = useNavigate();
    return (
        <header className="sticky top-0 z-30 hidden border-b border-secondary bg-primary md:block">
            <div className="flex h-16 items-center gap-3 px-4 md:px-6">
                <BrandLogo className="h-6 shrink-0" />
                <span className="h-6 w-px shrink-0 bg-border-secondary" aria-hidden="true" />
                <nav className="flex items-center gap-0.5">
                    {comEntrada(ORG_NAV).map((item) => {
                        const current = activeProducer === item.id || (item.id === "eventos" && !activeProducer);
                        return (
                            <NavButton
                                key={item.id}
                                icon={item.icon}
                                current={current}
                                href={item.href ?? "#"}
                                onClick={(e) => {
                                    e.preventDefault();
                                    if (item.href) navigate(item.href);
                                }}
                                tooltipPlacement="bottom"
                                className="text-tertiary"
                            >
                                {item.label}
                            </NavButton>
                        );
                    })}
                </nav>
                <div className="ml-auto flex items-center gap-3">
                    <ThemeToggle />
                    <span className="h-6 w-px shrink-0 bg-border-secondary" aria-hidden="true" />
                    <button
                        type="button"
                        className="flex shrink-0 items-center gap-2 rounded-full bg-secondary py-1.5 pr-2.5 pl-1.5 ring-1 ring-border-secondary transition duration-100 ease-linear hover:bg-secondary_hover"
                    >
                        <span className="flex size-6 items-center justify-center overflow-hidden rounded-full bg-secondary-solid text-[10px] font-bold text-base-white">
                            eng
                        </span>
                        <span className="text-sm font-semibold text-primary">Ingresse</span>
                        <ChevronDown className="size-4 text-fg-quaternary" />
                    </button>
                </div>
            </div>
        </header>
    );
};

/** Menu do evento à esquerda na nova shell (offset abaixo da barra do topo). */
const EventRailTop = ({ activeSection, activeItem, railVariant }: EventRailProps) => (
    <aside className={cx("sticky top-22 hidden h-[calc(100vh-7rem)] w-[280px] shrink-0 flex-col gap-3 overflow-y-auto rounded-2xl bg-primary p-3 md:flex", SOFT_SCROLLBAR)}>
        <EventDetailsCard />
        <EventFunctionalitiesList activeSection={activeSection} activeItem={activeItem} railVariant={railVariant} />
    </aside>
);

/* Mesma paleta que BadgeWithDot usa por trás do badge de status (ver
   colors.styles[cor].addon em badges.tsx) — o ponto ao lado do nome do status
   lê como a mesma cor do badge em qualquer lugar do produto, não uma nova. */
const STATUS_DOT_COR: Record<EventoStatus, string> = {
    rascunho: "text-utility-yellow-500",
    privado: "text-utility-blue-500",
    publicado: "text-utility-green-500",
    encerrado: "text-utility-neutral-500",
};

/** Legenda curta por opção — versão enxuta da explicação mais longa que já existe em
 *  EVENTO_STATUS_DESCRICAO (usada no modal): aqui é só um lembrete de uma linha ao lado
 *  do nome, o modal continua sendo o lugar com a explicação completa antes de confirmar. */
const STATUS_DESCRICAO_CURTA: Record<EventoStatus, string> = {
    rascunho: "Vendas desligadas",
    privado: "Ligadas, só com o link",
    publicado: "Ligadas, sem restrição",
    encerrado: "Vendas encerradas",
};

const EventDetailsCard = () => {
    const evento = useEventoDoMenu();
    const abrirModalDeStatus = useAbrirModalDeStatus();
    const encerrado = evento.status === "encerrado";

    return (
        <div className="flex flex-col gap-4 rounded-2xl bg-secondary p-3">
            <div className="relative aspect-[256/292] w-full overflow-hidden rounded-2xl bg-secondary">
                <img src={evento.cover} alt={evento.nome} className="size-full object-cover" />
                <Badge size="sm" type="pill-color" color={EVENTO_STATUS_BADGE_COLOR[evento.status]} className="absolute top-3 left-3">
                    {EVENTO_STATUS_LABEL[evento.status]}
                </Badge>
                <div className="absolute bottom-3 right-3 flex w-12 flex-col items-center rounded-xl bg-white/50 px-2 py-3 text-primary backdrop-blur-md">
                    <span className="text-[10px] font-medium tracking-wide uppercase">{evento.weekday}</span>
                    <span className="text-base font-bold leading-tight">{evento.day}</span>
                    <span className="text-[10px] font-medium tracking-wide uppercase">{evento.month}</span>
                </div>
            </div>
            <div className="flex flex-col gap-0.5 px-1">
                <span className="text-sm text-tertiary">ID: {evento.id}</span>
                <h3 className="text-md font-bold text-primary">{evento.nome}</h3>
                <p className="text-sm text-tertiary">{evento.produtor}</p>
            </div>
            <div className="flex flex-col gap-1.5 px-1">
                <span className="text-sm text-quaternary">Status do evento</span>
                <div className="flex items-center gap-2">
                    {/* Teste: dropdown real em vez do botão que só abria o modal direto — a
                        seta agora tem uma função de verdade (abre a lista aqui do lado) e o
                        ponto de cor dá o mesmo sinal do badge sem precisar ler o texto. Cada
                        opção já pré-seleciona a escolha no modal em vez de aplicar na hora:
                        a lista fica rápida para escolher, mas quem confirma — com o texto de
                        apoio de cada status e o aviso de "não pode ser desfeito" — continua
                        sendo só o modal, não dois lugares reimplementando a mesma coisa. */}
                    <Dropdown.Root>
                        <Button size="sm" color="secondary" className="flex-1 justify-between" iconTrailing={encerrado ? undefined : ChevronDown} isDisabled={encerrado}>
                            <span className="flex min-w-0 items-center gap-1.5">
                                <Dot size="sm" className={STATUS_DOT_COR[evento.status]} aria-hidden="true" />
                                <span className="truncate">{EVENTO_STATUS_LABEL[evento.status]}</span>
                            </span>
                        </Button>
                        <Dropdown.Popover className="w-64" placement="bottom start">
                            <Dropdown.Menu>
                                {/* Dropdown.Item só tem uma linha de texto (label) — o rótulo
                                    curto sozinho não deixa espaço pra legenda de apoio, então
                                    o item aqui é montado na mão com o MenuItem do React Aria
                                    por baixo do Dropdown, reaproveitando as mesmas classes de
                                    hover/foco do item padrão, só com duas linhas em vez de uma. */}
                                {ORDEM_STATUS.map((status) => {
                                    const isAtual = status === evento.status;
                                    return (
                                        <AriaMenuItem
                                            key={status}
                                            id={status}
                                            isDisabled={isAtual}
                                            textValue={EVENTO_STATUS_LABEL[status]}
                                            onAction={() => abrirModalDeStatus(status)}
                                            className={(state) => cx("group block cursor-pointer px-1.5 py-px outline-hidden", state.isDisabled && "cursor-not-allowed opacity-50")}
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
                                                    <Dot size="sm" className={cx("mt-1 shrink-0 size-2", STATUS_DOT_COR[status])} aria-hidden="true" />
                                                    <span className="flex min-w-0 flex-col">
                                                        <span className="truncate text-sm font-semibold text-secondary">{EVENTO_STATUS_LABEL[status]}</span>
                                                        <span className="truncate text-sm text-tertiary">{isAtual ? "Status atual" : STATUS_DESCRICAO_CURTA[status]}</span>
                                                    </span>
                                                </div>
                                            )}
                                        </AriaMenuItem>
                                    );
                                })}
                            </Dropdown.Menu>
                        </Dropdown.Popover>
                    </Dropdown.Root>
                    <button
                        type="button"
                        disabled
                        aria-label="Pré-visualizar evento (em breve)"
                        className="flex size-9 shrink-0 cursor-not-allowed items-center justify-center rounded-md bg-primary text-fg-secondary opacity-50 ring-1 ring-border-primary shadow-xs"
                    >
                        <Eye className="size-4" />
                    </button>
                </div>
                {encerrado && <p className="px-1 text-sm text-tertiary">Evento encerrado. O status não pode mais ser alterado.</p>}
            </div>
        </div>
    );
};

interface EventFunctionalitiesListProps {
    activeSection?: BackstageSection;
    activeItem?: BackstageItem;
    railVariant?: RailVariant;
}

/** Destinos do menu do evento trocados por um experimento (ex.: Ingressos da Importação em lote).
 *  Fora de um provider, o menu usa os destinos de sempre. */
const HrefsDoMenu = createContext<Partial<Record<BackstageItem, string>>>({});
export const HrefsDoMenuProvider = HrefsDoMenu.Provider;

/** Destinos do menu do evento trocados por um experimento. */
function useHrefsDoMenu(): Partial<Record<BackstageItem, string>> {
    return useContext(HrefsDoMenu);
}

const ACTIVE_CLASS = "bg-tertiary hover:bg-tertiary";

const EventFunctionalitiesList = ({ activeSection, activeItem, railVariant }: EventFunctionalitiesListProps) => {
    const grupoAtivo: Key | undefined = activeSection;
    const [expandedKeys, setExpandedKeys] = useState<Set<Key>>(
        () => new Set(grupoAtivo ? [grupoAtivo] : []),
    );

    useEffect(() => {
        if (grupoAtivo) {
            setExpandedKeys((prev) => (prev.has(grupoAtivo) ? prev : new Set([...prev, grupoAtivo])));
        }
    }, [grupoAtivo]);

    const itemClass = (id: BackstageItem) => (activeItem === id ? ACTIVE_CLASS : undefined);
    const hrefs = useHrefsDoMenu();

    // Variante "gestao-operacao" — menu usado no contexto da Equipe de operação v3.
    if (railVariant === "gestao-operacao") {
        return (
            <TreeView
                aria-label="Funcionalidades do evento"
                size="sm"
                selectionMode="none"
                disabledKeys={[...DISABLED_KEYS, "lotes-sincronizados", "compras-em-grupo", "coleta-dados"]}
                expandedKeys={expandedKeys}
                onExpandedChange={(keys: Set<Key>) => setExpandedKeys(new Set(keys))}
            >
                <TreeView.Item id="informacoes-evento" textValue="Informações do evento" href="/backstage-old/informacoes-evento">
                    <TreeView.ItemContent icon={InfoCircle} className={activeSection === "informacoes-evento" ? ACTIVE_CLASS : undefined}>
                        Informações do evento
                    </TreeView.ItemContent>
                </TreeView.Item>

                <TreeView.Item id="itens" textValue="Itens">
                    <TreeView.ItemContent icon={ShoppingCart01}>Itens</TreeView.ItemContent>
                    <TreeView.Item id="catalogo-ingressos" textValue="Ingressos" href={hrefs["catalogo-ingressos"] ?? "/backstage-old/catalogo/ingressos"}>
                        <TreeView.ItemContent className={itemClass("catalogo-ingressos")}>Ingressos</TreeView.ItemContent>
                    </TreeView.Item>
                    <TreeView.Item id="catalogo-combos" textValue="Combos">
                        <TreeView.ItemContent className={itemClass("catalogo-combos")}>Combos</TreeView.ItemContent>
                    </TreeView.Item>
                    <TreeView.Item id="catalogo-produtos" textValue="Produtos">
                        <TreeView.ItemContent className={itemClass("catalogo-produtos")}>Produtos</TreeView.ItemContent>
                    </TreeView.Item>
                    <TreeView.Item id="catalogo-aberturas" textValue="Aberturas de vendas" href="/backstage-old/catalogo/aberturas-de-vendas">
                        <TreeView.ItemContent className={itemClass("catalogo-aberturas")}>Aberturas de vendas</TreeView.ItemContent>
                    </TreeView.Item>
                </TreeView.Item>

                <TreeView.Item id="estrategias-venda" textValue="Estratégias de venda">
                    <TreeView.ItemContent icon={CoinsHand}>Estratégias de venda</TreeView.ItemContent>
                    <TreeView.Item id="lotes-sincronizados" textValue="Lotes Sincronizados">
                        <TreeView.ItemContent>Lotes Sincronizados</TreeView.ItemContent>
                    </TreeView.Item>
                    <TreeView.Item id="compras-em-grupo" textValue="Compras em grupo">
                        <TreeView.ItemContent>Compras em grupo</TreeView.ItemContent>
                    </TreeView.Item>
                </TreeView.Item>

                <TreeView.Item id="cortesias" textValue="Cortesias">
                    <TreeView.ItemContent icon={Ticket01}>Cortesias</TreeView.ItemContent>
                    <TreeView.Item id="emissao-cortesias" textValue="Cortesia" href="/backstage-old/cortesias">
                        <TreeView.ItemContent className={itemClass("emissao-cortesias")}>Cortesia</TreeView.ItemContent>
                    </TreeView.Item>
                    <TreeView.Item id="bilheteria-online" textValue="Bilheteria online" href="/backstage-old/bilheteria">
                        <TreeView.ItemContent className={itemClass("bilheteria-online")}>Bilheteria online</TreeView.ItemContent>
                    </TreeView.Item>
                </TreeView.Item>

                <TreeView.Item id="gerenciamento-cotas" textValue="Gerenciamento de cotas" href="/backstage-old/equipe-de-operacao/v3">
                    <TreeView.ItemContent icon={Settings03} className={activeSection === "gerenciamento-cotas" ? ACTIVE_CLASS : undefined}>
                        Gerenciamento de cotas
                    </TreeView.ItemContent>
                </TreeView.Item>

                <TreeView.Item id="relatorios" textValue="Relatórios">
                    <TreeView.ItemContent icon={File03}>Relatórios</TreeView.ItemContent>
                    <TreeView.Item id="vendas-por-grupo" textValue="Vendas" href="/backstage-old/relatorios/vendas-por-grupo">
                        <TreeView.ItemContent className={itemClass("vendas-por-grupo")}>Vendas</TreeView.ItemContent>
                    </TreeView.Item>
                    <TreeView.Item id="transacoes" textValue="Transações" href="/backstage-old/relatorios/transacoes">
                        <TreeView.ItemContent className={itemClass("transacoes")}>Transações</TreeView.ItemContent>
                    </TreeView.Item>
                    <TreeView.Item id="acesso" textValue="Acesso" href="/backstage-old/relatorios/acesso">
                        <TreeView.ItemContent className={itemClass("acesso")}>Acesso</TreeView.ItemContent>
                    </TreeView.Item>
                    <TreeView.Item id="bordero" textValue="Borderô" href="/backstage-old/relatorios/bordero">
                        <TreeView.ItemContent className={itemClass("bordero")}>Borderô</TreeView.ItemContent>
                    </TreeView.Item>
                    <TreeView.Item id="transferencias" textValue="Transferências" href="/backstage-old/relatorios/transferencias">
                        <TreeView.ItemContent className={itemClass("transferencias")}>Transferências</TreeView.ItemContent>
                    </TreeView.Item>
                    <TreeView.Item id="comparativos" textValue="Comparativos" href="/backstage-old/relatorios/comparativos">
                        <TreeView.ItemContent className={itemClass("comparativos")}>Comparativos</TreeView.ItemContent>
                    </TreeView.Item>
                    <TreeView.Item id="relatorio-questionarios" textValue="Questionários" href="/backstage-old/relatorios/questionarios">
                        <TreeView.ItemContent className={itemClass("relatorio-questionarios")}>Questionários</TreeView.ItemContent>
                    </TreeView.Item>
                    <TreeView.Item id="relatorio-personalizado" textValue="Relatório personalizado" href="/backstage-old/relatorios/relatorio-personalizado">
                        <TreeView.ItemContent
                            className={itemClass("relatorio-personalizado")}
                            action={
                                <Badge size="sm" type="pill-color" color="brand">
                                    IA
                                </Badge>
                            }
                        >
                            Relatório personalizado
                        </TreeView.ItemContent>
                    </TreeView.Item>
                </TreeView.Item>

                <TreeView.Item id="marketing" textValue="Marketing">
                    <TreeView.ItemContent icon={Announcement01}>Marketing</TreeView.ItemContent>
                    <TreeView.Item id="chave-de-acesso" textValue="Chave de acesso" href="/backstage-old/marketing/chave-de-acesso">
                        <TreeView.ItemContent className={itemClass("chave-de-acesso")}>Chave de acesso</TreeView.ItemContent>
                    </TreeView.Item>
                </TreeView.Item>


                <TreeView.Item id="coleta-dados" textValue="Coleta de dados">
                    <TreeView.ItemContent icon={ClipboardCheck}>Coleta de dados</TreeView.ItemContent>
                </TreeView.Item>
            </TreeView>
        );
    }

    return (
        <TreeView
            aria-label="Funcionalidades do evento"
            size="sm"
            selectionMode="none"
            disabledKeys={DISABLED_KEYS}
            expandedKeys={expandedKeys}
            onExpandedChange={(keys: Set<Key>) => setExpandedKeys(new Set(keys))}
        >
            <TreeView.Item id="informacoes-evento" textValue="Informações do evento" href="/backstage-old/informacoes-evento">
                <TreeView.ItemContent icon={InfoCircle} className={activeSection === "informacoes-evento" ? ACTIVE_CLASS : undefined}>
                    Informações do evento
                </TreeView.ItemContent>
            </TreeView.Item>

            <TreeView.Item id="equipe-de-operacao" textValue="Equipe de operação" href="/backstage-old/equipe-de-operacao">
                <TreeView.ItemContent
                    icon={UsersPlus}
                    className={activeSection === "equipe-de-operacao" ? ACTIVE_CLASS : undefined}
                >
                    Equipe de operação
                </TreeView.ItemContent>
            </TreeView.Item>

            <TreeView.Item id="equipe-e-comissarios" textValue="Equipe e comissários" href="/backstage-old/evento/equipe">
                <TreeView.ItemContent icon={Users01} className={activeSection === "equipe-e-comissarios" ? ACTIVE_CLASS : undefined}>
                    Equipe e comissários
                </TreeView.ItemContent>
            </TreeView.Item>

            <TreeView.Item id="itens" textValue="Itens">
                <TreeView.ItemContent icon={ShoppingCart01}>Itens</TreeView.ItemContent>
                <TreeView.Item id="catalogo-ingressos" textValue="Ingressos" href={hrefs["catalogo-ingressos"] ?? "/backstage-old/catalogo/ingressos"}>
                    <TreeView.ItemContent className={itemClass("catalogo-ingressos")}>Ingressos</TreeView.ItemContent>
                </TreeView.Item>
                <TreeView.Item id="catalogo-combos" textValue="Combos">
                    <TreeView.ItemContent className={itemClass("catalogo-combos")}>Combos</TreeView.ItemContent>
                </TreeView.Item>
                <TreeView.Item id="catalogo-produtos" textValue="Produtos">
                    <TreeView.ItemContent className={itemClass("catalogo-produtos")}>Produtos</TreeView.ItemContent>
                </TreeView.Item>
                <TreeView.Item id="catalogo-aberturas" textValue="Aberturas de vendas" href="/backstage-old/catalogo/aberturas-de-vendas">
                    <TreeView.ItemContent className={itemClass("catalogo-aberturas")}>Aberturas de vendas</TreeView.ItemContent>
                </TreeView.Item>
            </TreeView.Item>

            <TreeView.Item id="cortesias" textValue="Emissão de ingressos">
                <TreeView.ItemContent icon={Ticket01}>Emissão de ingressos</TreeView.ItemContent>
                <TreeView.Item id="emissao-cortesias" textValue="Cortesia" href="/backstage-old/cortesias">
                    <TreeView.ItemContent className={itemClass("emissao-cortesias")}>Cortesia</TreeView.ItemContent>
                </TreeView.Item>
                <TreeView.Item id="bilheteria-online" textValue="Bilheteria online" href="/backstage-old/bilheteria">
                    <TreeView.ItemContent className={itemClass("bilheteria-online")}>Bilheteria online</TreeView.ItemContent>
                </TreeView.Item>
            </TreeView.Item>

            <TreeView.Item id="relatorios" textValue="Relatórios">
                <TreeView.ItemContent icon={File03}>Relatórios</TreeView.ItemContent>
                <TreeView.Item id="vendas-por-grupo" textValue="Vendas" href="/backstage-old/relatorios/vendas-por-grupo">
                    <TreeView.ItemContent className={itemClass("vendas-por-grupo")}>Vendas</TreeView.ItemContent>
                </TreeView.Item>
                <TreeView.Item id="relatorio-comissarios" textValue="Comissários" href="/backstage-old/relatorios/comissarios">
                    <TreeView.ItemContent className={itemClass("relatorio-comissarios")}>Comissários</TreeView.ItemContent>
                </TreeView.Item>
                <TreeView.Item id="transacoes" textValue="Transações" href="/backstage-old/relatorios/transacoes">
                    <TreeView.ItemContent className={itemClass("transacoes")}>Transações</TreeView.ItemContent>
                </TreeView.Item>
                <TreeView.Item id="acesso" textValue="Acesso" href="/backstage-old/relatorios/acesso">
                    <TreeView.ItemContent className={itemClass("acesso")}>Acesso</TreeView.ItemContent>
                </TreeView.Item>
                <TreeView.Item id="bordero" textValue="Borderô" href="/backstage-old/relatorios/bordero">
                    <TreeView.ItemContent className={itemClass("bordero")}>Borderô</TreeView.ItemContent>
                </TreeView.Item>
                <TreeView.Item id="transferencias" textValue="Transferências" href="/backstage-old/relatorios/transferencias">
                    <TreeView.ItemContent className={itemClass("transferencias")}>Transferências</TreeView.ItemContent>
                </TreeView.Item>
                <TreeView.Item id="comparativos" textValue="Comparativos" href="/backstage-old/relatorios/comparativos">
                    <TreeView.ItemContent className={itemClass("comparativos")}>Comparativos</TreeView.ItemContent>
                </TreeView.Item>
                <TreeView.Item id="relatorio-questionarios" textValue="Questionários" href="/backstage-old/relatorios/questionarios">
                    <TreeView.ItemContent className={itemClass("relatorio-questionarios")}>Questionários</TreeView.ItemContent>
                </TreeView.Item>
                <TreeView.Item id="relatorio-personalizado" textValue="Relatório personalizado" href="/backstage-old/relatorios/relatorio-personalizado">
                    <TreeView.ItemContent
                        className={itemClass("relatorio-personalizado")}
                        action={
                            <Badge size="sm" type="pill-color" color="brand">
                                IA
                            </Badge>
                        }
                    >
                        Relatório personalizado
                    </TreeView.ItemContent>
                </TreeView.Item>
            </TreeView.Item>

            <TreeView.Item id="marketing" textValue="Marketing">
                <TreeView.ItemContent icon={Announcement01}>Marketing</TreeView.ItemContent>
                <TreeView.Item id="chave-de-acesso" textValue="Chave de acesso" href="/backstage-old/marketing/chave-de-acesso">
                    <TreeView.ItemContent className={itemClass("chave-de-acesso")}>Chave de acesso</TreeView.ItemContent>
                </TreeView.Item>
            </TreeView.Item>

        </TreeView>
    );
};
