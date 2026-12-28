import { useNavigate } from "react-router";
import { ShoppingBag02, Trash01 } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { FeaturedIcon } from "@/components/foundations/featured-icon/featured-icon";
import { useForceLightTheme } from "../../utils/use-force-light-theme";
import { FundoPagina } from "../components/fundo-pagina";
import { BASE_LOJA, ItensResumoLoja, MarcaLoja, RetiradaResumo, SeletorQuantidade } from "../components/loja/pecas-loja";
import { MolduraCheckout } from "../components/moldura-checkout";
import { Topo } from "../components/topo";
import { VistaPrototipo } from "../components/vista-prototipo";
import { EVENTO_LOJA, LIMITE_POR_PEDIDO, LOJA } from "../data/loja";
import { brl } from "../data/servicos";
import { alterarQuantidade, naSacola, nomeLinha, remover, totalSacola, useSacola, type LinhaCompleta } from "../utils/sacola";

/**
 * Sacola: etapa antes do pagamento, na mesma moldura do checkout (como a etapa de endereço do Bolso
 * Protegido): itens à esquerda, com quantidade editável e remover; resumo à direita com onde retirar e
 * "Ir para o pagamento". No celular, o resumo vira a barra fixa do rodapé. Sacola vazia: estado vazio
 * com "Ver produtos".
 */
export function LojaSacola() {
    useForceLightTheme();
    const navigate = useNavigate();
    const linhas = useSacola();
    const evento = EVENTO_LOJA;

    if (!linhas.length) return <SacolaVazia />;

    return (
        <VistaPrototipo>
            <MolduraCheckout
                titulo={LOJA.sacola.titulo}
                onVoltar={() => navigate(BASE_LOJA)}
                rotuloVoltar={LOJA.sacola.voltar}
                resumo={{
                    nome: LOJA.marca,
                    marca: <MarcaLoja evento={evento} />,
                    itens: <ItensResumoLoja linhas={linhas} />,
                    total: totalSacola(linhas),
                    extra: <RetiradaResumo evento={evento} />,
                }}
                rodapeResumo={
                    <Button size="xl" color="primary" className="w-full" onClick={() => navigate(`${BASE_LOJA}/checkout`)}>
                        {LOJA.sacola.cta}
                    </Button>
                }
            >
                <ul className="flex flex-col divide-y divide-secondary rounded-2xl bg-primary px-4 shadow-xs ring-1 ring-secondary lg:px-6">
                    {linhas.map((l) => (
                        <ItemSacola key={`${l.produto}-${l.cor}-${l.tamanho ?? ""}`} linha={l} outras={naSacola(linhas, l.produto) - l.quantidade} />
                    ))}
                </ul>
                <p className="mt-4 flex items-start gap-2 text-sm text-tertiary">
                    <ShoppingBag02 className="mt-0.5 size-4 shrink-0 text-fg-quaternary" aria-hidden="true" />
                    {LOJA.sacola.aviso}
                </p>
            </MolduraCheckout>
        </VistaPrototipo>
    );
}

/** Linha da sacola: foto, nome com a variação, preço unitário, quantidade (até o limite do produto) e remover. */
function ItemSacola({ linha, outras }: { linha: LinhaCompleta; outras: number }) {
    const nome = nomeLinha(linha);
    const chave = { produto: linha.produto, cor: linha.cor, tamanho: linha.tamanho };
    return (
        <li className="flex gap-4 py-4 lg:py-5">
            <img src={linha.foto} alt="" className="size-20 shrink-0 rounded-xl bg-secondary object-cover ring-1 ring-secondary lg:size-24" />
            <div className="flex min-w-0 flex-1 flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-col gap-0.5">
                        <p className="text-md font-semibold text-primary">{nome}</p>
                        <p className="text-sm text-tertiary tabular-nums">{brl(linha.dados.preco)} cada</p>
                    </div>
                    <p className="shrink-0 text-md font-semibold text-primary tabular-nums">{brl(linha.subtotal)}</p>
                </div>
                <div className="flex items-center justify-between gap-3">
                    <SeletorQuantidade
                        nome={nome}
                        valor={linha.quantidade}
                        onChange={(q) => alterarQuantidade(chave, q)}
                        maximo={LIMITE_POR_PEDIDO - outras}
                        comApoio={false}
                        tamanho="sm"
                    />
                    <Button size="sm" color="link-gray" iconLeading={Trash01} onClick={() => remover(chave)} aria-label={`Remover ${nome.replace(/ · /g, ", ")}`}>
                        Remover
                    </Button>
                </div>
            </div>
        </li>
    );
}

function SacolaVazia() {
    const navigate = useNavigate();
    return (
        <FundoPagina className="lg:bg-secondary">
            <Topo comEvento={false} />
            <main className="mx-auto flex w-full max-w-[480px] flex-col items-center gap-5 px-4 pt-16 pb-16 text-center">
                <FeaturedIcon icon={ShoppingBag02} color="gray" theme="modern" size="xl" />
                <div className="flex flex-col gap-2">
                    <h1 className="text-xl font-bold text-primary">{LOJA.sacola.vazia.titulo}</h1>
                    <p className="text-md text-tertiary">{LOJA.sacola.vazia.legenda}</p>
                </div>
                <Button size="lg" color="primary" onClick={() => navigate(BASE_LOJA)}>
                    {LOJA.sacola.vazia.cta}
                </Button>
            </main>
        </FundoPagina>
    );
}
