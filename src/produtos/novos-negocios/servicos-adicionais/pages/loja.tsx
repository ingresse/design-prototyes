import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/base/buttons/button";
import { useForceLightTheme } from "../../utils/use-force-light-theme";
import { CardEvento, TopoEvento } from "../components/contexto-evento";
import { FundoPagina } from "../components/fundo-pagina";
import { CartaoProdutoGrade, ItensResumoEditaveis, estaVoando } from "../components/loja/cartao-produto";
import { Compartilhar, PreviaTexto } from "../components/compartilhar-oferta";
import { BASE_LOJA, MarcaLoja, SeloLoja } from "../components/loja/pecas-loja";
import { CHAVE_APRESENTADA, Sacola, TituloResumoCelular } from "../components/loja/sacola";
import { ResumoCelular } from "../components/moldura-checkout";
import { Topo, TopoComImagem } from "../components/topo";
import { EVENTO_LOJA, LOJA, PRODUTOS_VITRINE } from "../data/loja";
import { textoDoEvento } from "../data/servicos";
import { carregarCoresDoEvento } from "../utils/paleta-evento";
import { esvaziar, totalSacola, useSacola } from "../utils/sacola";

/** Só para teste do protótipo: ao recarregar a página, a sacola volta ao estado zero. */
let jaLimpouNoReload = false;
function limparSeRecarregou() {
    if (jaLimpouNoReload) return;
    jaLimpouNoReload = true;
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (nav?.type === "reload") {
        esvaziar();
        sessionStorage.removeItem(CHAVE_APRESENTADA);
    }
}

/**
 * Loja oficial do evento numa página só. Desktop: como nas ofertas de evento, o card do evento fica à
 * esquerda (centralizado na altura da tela, acompanhando a rolagem) e a loja à direita: marca com a
 * sacola, título com o compartilhar e a vitrine em 3 colunas fixas. A sacola mostra o total e abre
 * "Seus produtos" num painel lateral. Celular: imagem do evento no topo, card da loja por cima e o
 * resumo na barra fixa do rodapé, que abre como gaveta.
 */
export function Loja() {
    useState(limparSeRecarregou);
    useForceLightTheme();
    const navigate = useNavigate();
    const linhas = useSacola();
    const evento = EVENTO_LOJA;
    // Celular: o total só soma o item que voou quando a foto pousa
    const [, atualizarTotal] = useState(0);
    useEffect(() => {
        const chegou = () => atualizarTotal((n) => n + 1);
        window.addEventListener("loja:chegou", chegou);
        return () => window.removeEventListener("loja:chegou", chegou);
    }, []);
    const total = totalSacola(linhas.filter((l) => !estaVoando(l.produto)));
    const temItens = linhas.length > 0;
    const pagar = () => navigate(`${BASE_LOJA}/checkout`);

    useEffect(() => {
        window.scrollTo(0, 0);
        // Tons do banner do evento para o rastro do "Eu quero"
        carregarCoresDoEvento(evento.poster);
    }, [evento.poster]);

    // Compartilhar a loja: o link é o da página, sem marcações de teste (?x=)
    const link = window.location.href.split("?")[0];
    const compartilhar = {
        rotulo: LOJA.compartilhar.rotulo,
        titulo: LOJA.compartilhar.titulo,
        legenda: textoDoEvento(LOJA.compartilhar.legenda, evento),
        mensagem: textoDoEvento(LOJA.compartilhar.mensagem, evento),
    };
    const botaoCompartilhar = (
        <Compartilhar
            textos={compartilhar}
            url={link}
            previa={
                <>
                    <SeloLoja tamanho="sm" />
                    <PreviaTexto titulo={`${LOJA.marca} do ${evento.nome}`} url={link} />
                </>
            }
        />
    );

    const vitrine = [...PRODUTOS_VITRINE.filter((p) => !p.esgotado), ...PRODUTOS_VITRINE.filter((p) => p.esgotado)];

    return (
        <FundoPagina className="lg:bg-secondary lg:pb-16">
            {/* Celular: imagem do evento no topo, card da loja por cima (como as ofertas de evento) */}
            <TopoComImagem>
                <TopoEvento evento={evento} />
            </TopoComImagem>
            <div className="hidden lg:block">
                <Topo comEvento={false} />
            </div>

            <main className="relative z-10 mx-auto -mt-[208px] w-full max-w-[1264px] lg:mt-0 lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start lg:gap-12 lg:px-6 lg:pt-10">
                {/* Desktop: o evento à esquerda, sempre no meio da altura da tela, acompanhando a rolagem. A faixa
                    tem a altura da tela e sobe 112px (topo de 72 + respiro de 40) para o card já nascer centralizado */}
                <div className="hidden lg:sticky lg:top-0 lg:-mt-[112px] lg:flex lg:h-dvh lg:items-center">
                    <CardEvento evento={evento} />
                </div>

                <div className="flex min-h-[calc(100dvh-72px)] flex-col gap-8 rounded-t-3xl bg-primary px-4 pt-8 pb-8 lg:min-h-0 lg:gap-6 lg:rounded-none lg:bg-transparent lg:p-0">
                    {/* Barra da loja: marca à esquerda e, no desktop, só a sacola à direita (em destaque, sem outra ação
                        disputando); presa no topo ao rolar */}
                    <div className="flex items-center justify-between gap-4 lg:sticky lg:top-0 lg:z-20 lg:-mx-3 lg:bg-secondary lg:px-3 lg:py-3">
                        <MarcaLoja evento={evento} semEvento />
                        {/* Celular: compartilhar na linha da marca, como nos outros serviços */}
                        <div className="shrink-0 lg:hidden" data-compartilhar-celular>{botaoCompartilhar}</div>
                        <div className="hidden shrink-0 lg:block">
                            <Sacola linhas={linhas} onPagar={pagar} />
                        </div>
                    </div>
                    {/* 24px entre a marca e o título, como nas ofertas (no desktop, a barra presa já tem 12px de respiro).
                        No desktop, compartilhar à direita do título, como no Prepare seu rolê */}
                    <header className="-mt-2 flex flex-col gap-2 lg:-mt-3">
                        <div className="flex items-start justify-between gap-4">
                            <h1 id="loja-titulo" tabIndex={-1} className="text-xl font-bold text-primary outline-none sm:text-display-xs lg:text-display-sm">
                                {textoDoEvento(LOJA.titulo, evento)}
                            </h1>
                            {/* Desktop: à direita do título (a linha da marca fica só para a sacola) */}
                            <div className="mt-1.5 hidden shrink-0 lg:block" data-compartilhar-desktop>{botaoCompartilhar}</div>
                        </div>
                        <p className="text-md text-tertiary lg:text-lg">{LOJA.legenda}</p>
                    </header>

                    <ul className="grid w-full grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 lg:mt-2 lg:gap-x-6 lg:gap-y-10">
                        {vitrine.map((p) => (
                            <li key={p.id} data-card-loja className="rounded-2xl">
                                <CartaoProdutoGrade produto={p} linhas={linhas} />
                            </li>
                        ))}
                    </ul>
                </div>
            </main>

            {/* Celular: resumo no rodapé, como no checkout de ingressos (só depois do primeiro item) */}
            {temItens && (
                <div className="lg:hidden">
                    {/* Dobra "Seus produtos" com a bolsa (destino do voo); aberta, só a lista */}
                    <ResumoCelular
                        titulo={<TituloResumoCelular linhas={linhas} />}
                        entrar
                        itens={<ItensResumoEditaveis linhas={linhas} semCabecalho />}
                        total={total}
                        acao={
                            <Button size="xl" color="primary" className="w-full" onClick={pagar} data-acao="pagar">
                                {LOJA.sacola.cta}
                            </Button>
                        }
                    />
                </div>
            )}
        </FundoPagina>
    );
}
