import { useEffect, type ReactNode } from "react";
import { ArrowLeft, HelpCircle, Share07 } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { useTheme } from "@/providers/theme-provider";
import ingresseLogoLight from "../assets/ingresse-logo-light.svg";

/*
 * Casca do checkout Ingresse no futebol, igual ao link de compra real: barra INGRESSE com o nome de
 * quem está logado sobre a capa desfocada, barra branca com o nome do evento, "Compartilhar" e
 * "Preciso de ajuda". Cópia local do MarketplaceLayout (imports entre produtos são proibidos).
 */

/** O checkout real é sempre claro: força o tema claro e devolve a preferência ao sair. */
function useTemaClaro() {
    const { theme, setTheme } = useTheme();
    useEffect(() => {
        const anterior = theme;
        setTheme("light");
        return () => {
            if (anterior !== "light") setTheme(anterior);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
}

interface CheckoutIngresseProps {
    /** Nome do evento (aqui, o pacote multieventos). */
    titulo: string;
    /** Nome de quem está logado. */
    usuario: string;
    /** Imagem de fundo da barra INGRESSE, desfocada. */
    capa?: string;
    /** Ferramentas do protótipo, acima de tudo e fora da interface do torcedor. */
    ferramentas?: ReactNode;
    /** Seta de voltar antes do título. Omitir esconde a seta. */
    onVoltar?: () => void;
    children: ReactNode;
}

export function CheckoutIngresse({ titulo, usuario, capa, ferramentas, onVoltar, children }: CheckoutIngresseProps) {
    useTemaClaro();
    return (
        <div className="flex h-dvh flex-col overflow-hidden bg-secondary text-primary">
            {ferramentas}
            <header className="relative h-14 shrink-0 overflow-hidden bg-primary-solid md:h-16">
                {capa && <img src={capa} alt="" aria-hidden="true" className="absolute inset-0 size-full scale-125 object-cover opacity-60 blur-xl" />}
                <div className="relative flex h-full items-center justify-between gap-4 px-4 md:px-8">
                    <img src={ingresseLogoLight} alt="Ingresse" className="h-6 w-auto md:h-7" />
                    <div className="flex min-w-0 items-center gap-3 text-sm font-semibold text-white">
                        <span className="truncate uppercase">{usuario}</span>
                        <span className="text-base leading-none" role="img" aria-label="Brasil">
                            🇧🇷
                        </span>
                    </div>
                </div>
            </header>
            <div className="shrink-0 border-b border-secondary bg-primary">
                <div className="flex h-16 items-center justify-between gap-4 px-4 md:h-[72px] md:px-6">
                    <div className="flex min-w-0 items-center gap-3">
                        {onVoltar && (
                            <button type="button" onClick={onVoltar} aria-label="Voltar" className="shrink-0 rounded-md text-fg-secondary transition duration-100 ease-linear outline-focus-ring hover:text-fg-primary focus-visible:outline-2">
                                <ArrowLeft className="size-5" />
                            </button>
                        )}
                        <h1 className="line-clamp-2 text-md font-bold text-primary md:text-lg">{titulo}</h1>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                        <Button color="secondary" size="md" iconTrailing={Share07} aria-label="Compartilhar">
                            <span className="hidden sm:inline">Compartilhar</span>
                        </Button>
                        <Button color="secondary" size="md" iconTrailing={HelpCircle} aria-label="Preciso de ajuda">
                            <span className="hidden sm:inline">Preciso de ajuda</span>
                        </Button>
                    </div>
                </div>
            </div>
            <main className="min-h-0 flex-1 overflow-y-auto lg:overflow-hidden">{children}</main>
        </div>
    );
}
