import { useLayoutEffect } from "react";
import "../components/protecao.css";

/**
 * Marca neutra (preto e cinza) nesta jornada, como no Backstage: troca a escala de marca no <html> enquanto a
 * página está aberta, para valer também nos modais, que abrem fora da árvore da página. Regra PCD-34.
 * Também declara a página como pt-BR e desliga a tradução automática do navegador (PCD-35).
 */
export function useTemaNeutro() {
    useLayoutEffect(() => {
        const raiz = document.documentElement;
        raiz.classList.add("pcd-tema");
        // O index.html declara a página em inglês e o tradutor do navegador reescreve os textos em português
        // ("Proteção de compra" já apareceu como "Calda de compra"). Aqui a página se declara pt-BR e sem tradução.
        const idioma = raiz.lang;
        const traduzir = raiz.getAttribute("translate");
        raiz.lang = "pt-BR";
        raiz.setAttribute("translate", "no");
        return () => {
            raiz.classList.remove("pcd-tema");
            raiz.lang = idioma;
            if (traduzir === null) raiz.removeAttribute("translate");
            else raiz.setAttribute("translate", traduzir);
        };
    }, []);
}
