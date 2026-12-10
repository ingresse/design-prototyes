/* ------------------------------------------------------------------ */
/*  Peças visuais do Controle de entrada. Seguem as do Gerenciamento   */
/*  de cotas (mesma data do Backstage): tema escuro, Elza e marca      */
/*  vermelha do AfterDS, cabeçalho fixo com voltar e título.           */
/* ------------------------------------------------------------------ */

import { useEffect, useState, type ReactNode } from "react";
import { ChevronLeft } from "@untitledui/icons";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { useTheme } from "@/providers/theme-provider";
import { cx } from "@/utils/cx";
import "../tema-entrada.css";

/** `temaLivre` (V2): a tela segue o tema claro ou escuro escolhido no Backstage. Sem ele (V1), o fluxo fica escuro, como no Figma. */
export const TemaEntrada = ({ children, className, temaLivre = false }: { children: ReactNode; className?: string; temaLivre?: boolean }) => {
    useEffect(() => {
        document.body.classList.add("entrada-aberto");
        return () => document.body.classList.remove("entrada-aberto");
    }, []);

    // Como as telas de cotas: o Backstage dessa data é escuro.
    const { theme, setTheme } = useTheme();
    useEffect(() => {
        if (temaLivre) return;
        const anterior = theme;
        setTheme("dark");
        return () => setTheme(anterior);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return <div className={cx("tema-entrada flex min-w-0 flex-1 flex-col", className)}>{children}</div>;
};

/** Cabeçalho fixo: voltar + título + ações à direita. Ao rolar ganha a linha de separação. */
/** Sem onVoltar (V2, nível da organização: a tela é ponto de partida), o título fica sem o botão de voltar. */
export function CabecalhoEntrada({ titulo, apoio, onVoltar, acoes }: { titulo: string; apoio?: ReactNode; onVoltar?: () => void; acoes?: ReactNode }) {
    const [rolou, setRolou] = useState(false);
    useEffect(() => {
        const onScroll = () => setRolou(window.scrollY > 8);
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    return (
        <header
            className={cx(
                "relative z-20 flex items-center gap-3 border-b bg-[var(--entrada-fundo-pagina)] px-4 py-5 md:px-6 xl:sticky xl:top-0 xl:z-30 transition-colors duration-200 ease-out",
                rolou ? "border-secondary" : "border-transparent",
            )}
        >
            {onVoltar && <ButtonUtility size="sm" color="secondary" icon={ChevronLeft} tooltip="Voltar" onClick={onVoltar} />}
            <div className="flex min-w-0 flex-1 flex-col">
                <h1 className="truncate text-lg font-bold text-primary md:text-display-xs">{titulo}</h1>
                {apoio && <p className="text-sm text-tertiary">{apoio}</p>}
            </div>
            {acoes && <div className="flex items-center gap-2 sm:gap-3">{acoes}</div>}
        </header>
    );
}
