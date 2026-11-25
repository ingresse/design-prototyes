import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type { Selection } from "react-aria-components";
import { Button as AriaButton } from "react-aria-components";
import ingresseLogoLight from "../assets/ingresse-logo-light.svg";
import { ArrowLeft, ChevronDown, HelpCircle, LogOut01, Share07, Ticket01, User01 } from "@untitledui/icons";
import { Avatar } from "@/components/base/avatar/avatar";
import { Dropdown } from "@/components/base/dropdown/dropdown";
import { useTheme } from "@/providers/theme-provider";
import { cx } from "@/utils/cx";

/*
 * Estado em nível de módulo para forçar light mode em TODAS as telas do
 * marketplace, inclusive ao navegar entre elas (ex: Config → preview).
 *
 * Um contador de montagens evita que o unmount de uma tela restaure o tema
 * antes da próxima assumir: a restauração é adiada (setTimeout 0) e cancelada
 * se outra tela do marketplace montar em seguida. Só quando o contador zera de
 * verdade (usuário saiu do marketplace) a preferência anterior é restaurada.
 */
let mpCount = 0;
let mpPrevTheme: "light" | "dark" | "system" | null = null;
let mpRestoreTimer: ReturnType<typeof setTimeout> | null = null;

function useForceLightMode() {
    const { theme, setTheme } = useTheme();
    useEffect(() => {
        if (mpRestoreTimer !== null) {
            clearTimeout(mpRestoreTimer);
            mpRestoreTimer = null;
        }
        if (mpCount === 0) mpPrevTheme = theme;
        mpCount++;
        setTheme("light");

        return () => {
            mpCount--;
            if (mpCount === 0) {
                mpRestoreTimer = setTimeout(() => {
                    if (mpCount === 0 && mpPrevTheme && mpPrevTheme !== "light") setTheme(mpPrevTheme);
                    mpPrevTheme = null;
                    mpRestoreTimer = null;
                }, 0);
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
}

interface MarketplaceLayoutProps {
    /** Título exibido no subheader (nome do evento/teste). */
    title: string;
    /** Selo opcional ao lado do título (ex.: "Rascunho"). */
    badge?: string;
    /** URL da logo exibida no header (substitui o wordmark INGRESSE). */
    logo?: string;
    /** Cor de destaque (hex) — aplica a botões primários e links via variáveis do tema. */
    accent?: string;
    /** Handler do botão voltar. Omitir esconde a seta. */
    onBack?: () => void;
    /** Nome do usuário logado. Ausente = exibe o botão "Acessar conta". */
    usuario?: string;
    /** E-mail do usuário logado, mostrado no topo do menu da conta. */
    email?: string;
    /** Handler do botão de conta (abre o login). */
    onAcessar?: () => void;
    /** Handler do "Sair" no menu da conta. */
    onSair?: () => void;
    /**
     * Evento da compra. Presente, o subheader vira a barra do evento (miniatura, nome, quando e onde) e as duas barras do topo
     * ganham ao fundo a capa do evento desfocada sob 70% de preto; o conteúdo sobe sobre esse fundo com os cantos de cima
     * arredondados. Ausente, ficam a barra INGRESSE escura e o subheader claro.
     */
    evento?: { capa?: string; quando?: string; onde?: string };
    children: ReactNode;
}

/** Variáveis de marca sobrescritas pela cor de destaque do evento (botões + links). */
export function accentVars(accent?: string): CSSProperties | undefined {
    if (!accent) return undefined;
    return {
        // tokens base
        "--color-bg-brand-solid": accent,
        "--color-bg-brand-solid_hover": accent,
        "--color-text-brand-secondary": accent,
        "--color-text-brand-secondary_hover": accent,
        "--color-fg-brand-primary": accent,
        "--color-border-brand": accent,
        // namespaces usados pelos utilitários (bg-, text-, border-, ring-)
        "--background-color-brand-solid": accent,
        "--background-color-brand-solid_hover": accent,
        "--text-color-brand-secondary": accent,
        "--text-color-brand-secondary_hover": accent,
        "--border-color-brand": accent,
        "--ring-color-brand": accent,
    } as CSSProperties;
}

/** Logo oficial da Ingresse (versão clara, para a barra escura). */
// Local, não remoto: a URL de produção redireciona e a logo quebrava em toda
// tela do fluxo. Variante clara porque o header é escuro.
const INGRESSE_LOGO = ingresseLogoLight;

const IDIOMAS = [
    { id: "pt", sigla: "PT", nome: "Português", bandeira: "/novo-site/assets/flags/br.svg" },
    { id: "en", sigla: "EN", nome: "English", bandeira: "/novo-site/assets/flags/us.svg" },
    { id: "es", sigla: "ES", nome: "Español", bandeira: "/novo-site/assets/flags/es.svg" },
];

const iniciais = (nome: string) =>
    nome
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((p) => p[0])
        .filter((_, i, a) => i === 0 || i === a.length - 1)
        .join("")
        .toUpperCase();

/** Avatar do usuário logado: abre o menu da conta (nome, e-mail, atalhos e sair). */
function MenuDaConta({ usuario, email, onSair }: { usuario: string; email?: string; onSair?: () => void }) {
    return (
        <Dropdown.Root>
            <AriaButton
                aria-label={`Conta de ${usuario}`}
                className={({ isFocusVisible }) =>
                    cx("cursor-pointer rounded-full outline-focus-ring transition duration-100 ease-linear hover:opacity-80", isFocusVisible && "outline-2 outline-offset-2")
                }
            >
                <Avatar size="sm" initials={iniciais(usuario)} alt={usuario} />
            </AriaButton>
            <Dropdown.Popover className="w-64">
                <div className="flex items-center gap-3 border-b border-secondary px-4 py-3">
                    <Avatar size="md" initials={iniciais(usuario)} alt="" />
                    <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-primary">{usuario}</p>
                        {email && <p className="truncate text-sm text-tertiary">{email}</p>}
                    </div>
                </div>
                <Dropdown.Menu aria-label="Conta">
                    <Dropdown.Item icon={Ticket01}>Meus ingressos</Dropdown.Item>
                    <Dropdown.Item icon={User01}>Minha conta</Dropdown.Item>
                    <Dropdown.Separator />
                    <Dropdown.Item icon={LogOut01} onAction={onSair}>
                        Sair
                    </Dropdown.Item>
                </Dropdown.Menu>
            </Dropdown.Popover>
        </Dropdown.Root>
    );
}

/** Seletor de idioma: bandeira e sigla do idioma atual, lista com os três idiomas. */
function SeletorDeIdioma() {
    const [selecao, setSelecao] = useState<Selection>(new Set(["pt"]));
    const atual = IDIOMAS.find((i) => selecao !== "all" && selecao.has(i.id)) ?? IDIOMAS[0];
    return (
        <Dropdown.Root>
            <AriaButton
                aria-label={`Idioma: ${atual.nome}`}
                className={({ isFocusVisible }) =>
                    cx(
                        "flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-semibold text-white outline-focus-ring transition duration-100 ease-linear hover:bg-white/10",
                        isFocusVisible && "outline-2 outline-offset-2",
                    )
                }
            >
                <img src={atual.bandeira} alt="" className="size-4 rounded-full object-cover" />
                {atual.sigla}
                <ChevronDown className="size-4" aria-hidden="true" />
            </AriaButton>
            <Dropdown.Popover className="w-48">
                <Dropdown.Menu aria-label="Idioma" selectionMode="single" disallowEmptySelection selectedKeys={selecao} onSelectionChange={setSelecao}>
                    {IDIOMAS.map((i) => (
                        <Dropdown.Item key={i.id} id={i.id} avatarUrl={i.bandeira} label={i.nome} />
                    ))}
                </Dropdown.Menu>
            </Dropdown.Popover>
        </Dropdown.Root>
    );
}

/**
 * Chrome do checkout Ingresse: barra superior escura (marca + usuário + país)
 * e subheader claro (voltar + título + selo, ações Compartilhar / Preciso de ajuda).
 * Reaproveitado por todas as telas do produto Marketplace.
 */
export function MarketplaceLayout({ title, badge, logo, accent, onBack, usuario, email, onAcessar, onSair, evento, children }: MarketplaceLayoutProps) {
    useForceLightMode();

    return (
        <div className={cx("relative flex h-[100dvh] flex-col overflow-hidden text-primary", evento ? "bg-primary-solid" : "bg-primary md:bg-secondary")} style={accentVars(accent)}>
            {/* Com evento: a capa desfocada sob 70% de preto atrás das duas barras (e dos cantos arredondados do conteúdo) */}
            {evento && (
                <div className="pointer-events-none absolute inset-x-0 top-0 h-[128px] overflow-hidden" aria-hidden="true">
                    {evento.capa && <img src={evento.capa} alt="" className="absolute inset-0 size-full scale-125 object-cover blur-2xl" />}
                    <div className="absolute inset-0 bg-black/70" />
                </div>
            )}
            {/* Barra INGRESSE (escura) */}
            <header className={cx("relative h-[56px] shrink-0", !evento && "bg-primary-solid")}>
                <div className="mx-auto flex h-[56px] w-full items-center justify-between px-4 md:px-6">
                    {logo ? (
                        <img src={logo} alt="Logo do evento" className="h-7 w-auto object-contain md:h-[38px]" />
                    ) : (
                        <img src={INGRESSE_LOGO} alt="Ingresse" className="h-6 w-auto md:h-8" />
                    )}
                    <div className="flex items-center gap-2 text-sm text-white">
                        <SeletorDeIdioma />
                        {usuario ? (
                            <MenuDaConta usuario={usuario} email={email} onSair={onSair} />
                        ) : (
                            <button type="button" onClick={onAcessar} className="rounded-md px-2 py-1.5 font-semibold transition duration-100 ease-linear hover:bg-white/10">
                                Acessar conta
                            </button>
                        )}
                    </div>
                </div>
            </header>

            {evento ? (
                /* Barra do evento: miniatura, nome e, ao lado, quando e onde */
                <div className="relative shrink-0">
                    <div className="mx-auto flex h-14 w-full items-center justify-between gap-4 px-4 md:px-6">
                        <div className="flex min-w-0 items-center gap-3">
                            {onBack && (
                                <button type="button" onClick={onBack} aria-label="Voltar" className="shrink-0 text-white transition duration-100 ease-linear hover:opacity-80">
                                    <ArrowLeft className="size-5" />
                                </button>
                            )}
                            {evento.capa && <img src={evento.capa} alt="" className="size-8 shrink-0 rounded-md object-cover" />}
                            <div className="flex min-w-0 items-baseline gap-3">
                                <h1 className="truncate text-sm font-semibold text-white">{title}</h1>
                                {badge && <span className="shrink-0 rounded-md bg-white/10 px-2 py-0.5 text-sm font-medium text-white">{badge}</span>}
                                {evento.quando && <span className="hidden shrink-0 text-sm text-tooltip-supporting-text md:inline">{evento.quando}</span>}
                                {evento.onde && <span className="hidden min-w-0 truncate text-sm text-tooltip-supporting-text lg:inline">{evento.onde}</span>}
                            </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-5">
                            <button type="button" className="flex items-center gap-1.5 text-sm text-white transition duration-100 ease-linear hover:opacity-80">
                                <Share07 className="size-4" />
                                <span className="hidden sm:inline">Compartilhar</span>
                            </button>
                            <button type="button" className="flex items-center gap-1.5 text-sm text-white transition duration-100 ease-linear hover:opacity-80">
                                <HelpCircle className="size-4" />
                                <span className="hidden sm:inline">Preciso de ajuda</span>
                            </button>
                        </div>
                    </div>
                </div>
            ) : (
            /* Subheader (claro) */
            <div className="shrink-0 border-b border-secondary bg-primary">
                <div className="mx-auto flex h-16 w-full items-center justify-between gap-4 px-4 md:px-6">
                    <div className="flex min-w-0 items-center gap-3">
                        {onBack && (
                            <button type="button" onClick={onBack} aria-label="Voltar" className="shrink-0 text-fg-secondary transition hover:text-fg-primary">
                                <ArrowLeft className="size-5" />
                            </button>
                        )}
                        <h1 className="line-clamp-2 text-lg font-semibold leading-tight text-primary">{title}</h1>
                        {badge && <span className="shrink-0 rounded-md bg-secondary px-2 py-0.5 text-sm font-medium text-tertiary">{badge}</span>}
                    </div>
                    <div className="flex shrink-0 items-center gap-5">
                        <button type="button" className="flex items-center gap-1.5 text-sm text-secondary transition hover:text-primary">
                            <Share07 className="size-4" />
                            <span className="hidden sm:inline">Compartilhar</span>
                        </button>
                        <button type="button" className="flex items-center gap-1.5 text-sm text-secondary transition hover:text-primary">
                            <HelpCircle className="size-4" />
                            <span className="hidden sm:inline">Preciso de ajuda</span>
                        </button>
                    </div>
                </div>
            </div>
            )}

            <main
                className={cx(
                    "mx-auto w-full min-h-0 flex-1 overflow-y-auto p-0 md:p-4",
                    evento && "relative rounded-t-2xl bg-primary md:bg-secondary",
                )}
            >
                {children}
            </main>
        </div>
    );
}
