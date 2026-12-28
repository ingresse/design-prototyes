import { useEffect } from "react";
import { useNavigate } from "react-router";
import { ChevronRight } from "@untitledui/icons";
import { useForceLightTheme } from "../../utils/use-force-light-theme";
import { TopoEvento } from "../components/contexto-evento";
import { FundoPagina } from "../components/fundo-pagina";
import { BarraSacola, BotaoSacola, CartaoProduto, MarcaLoja } from "../components/loja/pecas-loja";
import { SeloServico } from "../components/selo-servico";
import { Topo, TopoComImagem } from "../components/topo";
import { EVENTO_LOJA, LOJA, PRODUTOS } from "../data/loja";
import { SERVICOS, textoDoEvento } from "../data/servicos";
import { useSacola } from "../utils/sacola";

/**
 * Vitrine da loja oficial do evento (merchandising). Grade de produtos com foto, nome e preço (2 colunas
 * no celular, 4 no desktop); o último card leva à recarga, que tem checkout próprio. Com itens na sacola,
 * o celular ganha a barra fixa "Ver sacola"; no desktop, o botão fica na linha da marca.
 */
export function Loja() {
    useForceLightTheme();
    const linhas = useSacola();
    const evento = EVENTO_LOJA;

    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    return (
        <FundoPagina className="lg:bg-primary lg:pb-16">
            {/* Mobile: imagem do evento no topo, card da loja desliza por cima (como as ofertas de evento) */}
            <TopoComImagem>
                <TopoEvento evento={evento} />
            </TopoComImagem>
            <div className="hidden lg:block">
                <Topo comEvento={false} />
            </div>

            <main className="relative z-10 mx-auto -mt-[208px] w-full max-w-[1264px] lg:mt-0 lg:px-6 lg:pt-10">
                <section className="flex min-h-[calc(100dvh-72px)] flex-col gap-8 rounded-t-3xl bg-primary px-4 pt-8 pb-28 lg:min-h-0 lg:rounded-none lg:p-0">
                    <div className="flex items-center justify-between gap-4">
                        <MarcaLoja evento={evento} />
                        <div className="hidden lg:block">
                            <BotaoSacola linhas={linhas} />
                        </div>
                    </div>

                    <div className="flex flex-col gap-2">
                        <h1 className="text-xl font-bold text-primary sm:text-display-xs lg:text-display-sm">{textoDoEvento(LOJA.titulo, evento)}</h1>
                        <p className="text-md text-tertiary lg:text-lg">{LOJA.legenda}</p>
                    </div>

                    <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-10">
                        {PRODUTOS.map((p) => (
                            <li key={p.id}>
                                <CartaoProduto produto={p} />
                            </li>
                        ))}
                        <li>
                            <CartaoRecarga />
                        </li>
                    </ul>
                </section>
            </main>

            <BarraSacola linhas={linhas} />
        </FundoPagina>
    );
}

/** Recarga na vitrine: mesmo tamanho dos produtos, mas com o selo da recarga; abre a oferta dela (checkout próprio). */
function CartaoRecarga() {
    const navigate = useNavigate();
    const recarga = SERVICOS.meep;
    return (
        <button
            type="button"
            onClick={() => navigate("/novos-negocios/servicos-adicionais/meep")}
            className="group flex w-full flex-col gap-3 rounded-2xl text-left outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-4"
        >
            <span className="flex aspect-square w-full flex-col items-center justify-center gap-3 rounded-2xl bg-secondary p-4 text-center ring-1 ring-secondary">
                <SeloServico servico={recarga} tamanho="lg" className="transition duration-150 ease-out lg:group-hover:scale-105" />
                <span className="text-sm font-semibold text-primary sm:text-md">{LOJA.recarga.titulo}</span>
                <span className="text-xs text-tertiary sm:text-sm">{textoDoEvento(LOJA.recarga.apoio, EVENTO_LOJA)}</span>
            </span>
            <span className="flex items-center gap-1 px-0.5 text-sm font-semibold text-brand-secondary sm:text-md">
                {LOJA.recarga.acao}
                <ChevronRight className="size-4 transition duration-150 ease-out group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
        </button>
    );
}
