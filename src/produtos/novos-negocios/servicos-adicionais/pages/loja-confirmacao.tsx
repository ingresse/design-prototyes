import { useEffect, useMemo } from "react";
import { Navigate, useNavigate } from "react-router";
import { CheckCircle, ChevronRight } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { FeaturedIcon } from "@/components/foundations/featured-icon/featured-icon";
import { useForceLightTheme } from "../../utils/use-force-light-theme";
import fotoRecarga from "../assets/foto-recarga.jpg";
import { FundoPagina } from "../components/fundo-pagina";
import { SeloServico } from "../components/selo-servico";
import { BASE_LOJA } from "../components/loja/pecas-loja";
import { Topo } from "../components/topo";
import { EVENTO_LOJA, LOJA } from "../data/loja";
import { SERVICOS, brl, textoDoEvento } from "../data/servicos";
import { lerContratados } from "../utils/contratados";
import { completar, lerPedidoLoja, nomeLinha, totalSacola } from "../utils/sacola";

/**
 * Confirmação da loja, no mesmo desenho das confirmações dos serviços (recarga, proteção): um card só,
 * com o sucesso, o que a pessoa comprou, o total, os passos de retirada e "Ver na Carteira". Sem QR code
 * aqui: na hora, pareceria um ingresso; ele fica só na Carteira (pedido da designer). Embaixo, o banner da
 * recarga (Meep), que leva à oferta dela no Prepare seu rolê.
 */
export function LojaConfirmacao() {
    useForceLightTheme();
    const navigate = useNavigate();
    const pedido = useMemo(() => lerPedidoLoja(), []);
    const evento = EVENTO_LOJA;
    const textos = LOJA.confirmacao;
    // Recarga já feita no Prepare seu rolê: o banner não aparece
    const recargaFeita = useMemo(() => !!lerContratados().meep, []);

    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    if (!pedido || !pedido.linhas.length) return <Navigate to={BASE_LOJA} replace />;

    const linhas = completar(pedido.linhas);
    const forma = pedido.forma === "cartao" ? "Cartão de crédito" : "Pix";
    const meep = SERVICOS.meep;

    return (
        <FundoPagina>
            <Topo comEvento={false} />
            <main className="mx-auto flex w-full max-w-[560px] flex-col gap-4 px-4 pt-8 pb-16 lg:pt-12">
                <section className="flex flex-col items-center gap-5 rounded-2xl bg-primary p-6 text-center shadow-xs ring-1 ring-secondary lg:p-8">
                    <FeaturedIcon icon={CheckCircle} color="success" theme="light" size="xl" />
                    <div className="flex flex-col gap-2">
                        <h1 className="text-display-xs font-bold text-primary">{textos.titulo}</h1>
                        <p className="text-md text-tertiary">{textoDoEvento(textos.legenda, evento)}</p>
                    </div>

                    <dl className="flex w-full flex-col gap-2 rounded-xl bg-secondary p-4 text-left text-md">
                        {linhas.map((l) => (
                            <div key={l.produto} className="flex justify-between gap-4">
                                {/* Nome numa linha só, com reticências: a pessoa já pagou e reconhece o produto pelo começo do nome (pedido da designer) */}
                                <dt className="min-w-0 truncate text-tertiary" title={`${l.quantidade}× ${nomeLinha(l)}`}>
                                    {l.quantidade}× {nomeLinha(l)}
                                </dt>
                                <dd className="shrink-0 text-secondary tabular-nums">{brl(l.subtotal)}</dd>
                            </div>
                        ))}
                        <div className="flex justify-between gap-3">
                            <dt className="text-tertiary">Pago com {forma}</dt>
                            <dd className="font-semibold text-primary tabular-nums">{brl(totalSacola(linhas))}</dd>
                        </div>
                    </dl>

                    <Button size="xl" color="primary" className="w-full" onClick={() => navigate("/carteira-web")}>
                        {textos.ctaCarteira}
                    </Button>

                    {/* Passos de retirada depois do CTA, com divisor e título, como na confirmação do voucher Uber
                        (pedido da designer; conteúdo dos passos provisório, a designer ainda define) */}
                    <div className="flex w-full flex-col gap-4 text-left">
                        <span aria-hidden="true" className="-mx-6 mt-2 mb-1 border-t border-secondary lg:-mx-8" />
                        <p className="text-md font-semibold text-primary">{textos.passosTitulo}</p>
                        <ol className="flex w-full flex-col gap-3">
                            {textos.passos.map((p, i) => (
                                <li key={p} className="flex gap-3">
                                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-tertiary text-xs font-semibold text-primary">{i + 1}</span>
                                    <span className="text-md text-secondary">{textoDoEvento(p, evento)}</span>
                                </li>
                            ))}
                        </ol>
                    </div>
                </section>

                {/* Banner da recarga (Meep), como o atalho com imagem do Prepare seu rolê na Carteira: fundo escuro,
                    a foto da oferta da recarga (amigos no festival com os lanches, do Figma) e o degradê preto à esquerda para o texto em branco. A seta já diz que abre. */}
                {!recargaFeita && (
                    <button
                        type="button"
                        onClick={() => navigate(`/novos-negocios/servicos-adicionais/${meep.id}?de=checklist`)}
                        aria-label={textoDoEvento(textos.recarga.rotulo, evento)}
                        className="group relative isolate mt-2 flex w-full items-center gap-4 overflow-hidden rounded-2xl bg-black p-5 text-left ring-1 ring-black/10 outline-focus-ring transition duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-[0.98] lg:p-6 lg:hover:-translate-y-0.5 lg:hover:shadow-lg"
                    >
                        <img
                            src={fotoRecarga}
                            alt=""
                            aria-hidden="true"
                            className="absolute inset-0 -z-10 size-full object-cover object-[center_40%] transition duration-300 ease-out group-hover:scale-105"
                        />
                        <span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-black/85 via-black/60 to-black/20" />
                        <SeloServico servico={meep} tamanho="md" />
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                            <span className="text-md font-bold text-white">{textos.recarga.titulo}</span>
                            <span className="text-sm text-white/80">
                                {textoDoEvento(textos.recarga.texto, evento)
                                    .split("|")
                                    .map((parte, i) => (
                                        <span key={i}>
                                            {i > 0 && (
                                                <>
                                                    <br className="hidden sm:inline" />
                                                    <span className="sm:hidden"> </span>
                                                </>
                                            )}
                                            {parte}
                                        </span>
                                    ))}
                            </span>
                        </span>
                        <ChevronRight className="size-5 shrink-0 text-white/80 transition duration-150 ease-out group-hover:translate-x-1" aria-hidden="true" />
                    </button>
                )}
            </main>
        </FundoPagina>
    );
}
