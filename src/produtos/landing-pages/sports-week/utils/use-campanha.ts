import { useEffect, useRef } from "react";
import { useTheme } from "@/providers/theme-provider";

/* Dois efeitos de página inteira que a campanha precisa enquanto está montada.
   Moravam na moldura de protótipo; a moldura saiu, eles continuam. */

/* A campanha é sempre escura e com cor própria: o tema do app não pode
   interferir. Forçamos light no ThemeProvider (que é a fonte autoritativa) e
   restauramos no unmount. */
export function useTemaFixo() {
    const { theme, setTheme } = useTheme();
    const anterior = useRef(theme);
    useEffect(() => {
        setTheme("light");
        return () => setTheme(anterior.current);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
}
