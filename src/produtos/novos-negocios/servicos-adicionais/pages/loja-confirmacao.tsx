import { useEffect, useMemo } from "react";
import { Navigate, useNavigate } from "react-router";
import { CheckCircle, ChevronRight } from "@untitledui/icons";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { FeaturedIcon } from "@/components/foundations/featured-icon/featured-icon";
import { useForceLightTheme } from "../../utils/use-force-light-theme";
import { FundoPagina } from "../components/fundo-pagina";
import { SeloServico } from "../components/selo-servico";
import { BASE_LOJA } from "../components/loja/pecas-loja";
import { Topo } from "../components/topo";
import { EVENTO_LOJA, LOJA } from "../data/loja";
import { SERVICOS, brl, textoDoEvento } from "../data/servicos";
import { lerContratados } from "../utils/contratados";
import { completar, lerPedidoLoja, nomeLinha, totalSacola } from "../utils/sacola";

/**
 * Confirmação da loja, com a estrutura da confirmação de compra de ingresso: sucesso, card com o evento,
 * os produtos (cada um com o selo de retirada), total pago, passos e as ações. Sem QR code aqui: na
 * hora, pareceria um ingresso; ele fica só na Carteira (pedido da designer). Embaixo, o banner da recarga
 * (Meep), que leva à oferta dela no Prepare seu rolê. "Ver outros serviços" abre o Prepare seu rolê.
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
            <main className="mx-auto flex w-full max-w-[640px] flex-col gap-6 px-4 pt-8 pb-16 lg:pt-12">
                <div className="flex flex-col items-center gap-4 text-center">
                    <FeaturedIcon icon={CheckCircle} color="success" theme="light" size="xl" />
                    <div className="flex flex-col gap-1">
                        <h1 className="text-display-xs font-semibold text-primary">{textos.titulo}</h1>
                        <p className="text-md text-tertiary">{textoDoEvento(textos.legenda, evento)}</p>
                    </div>
                </div>

                <section aria-label="Seu pedido" className="flex flex-col gap-4 rounded-2xl bg-primary p-5 shadow-xs ring-1 ring-secondary">
                    {/* Evento do pedido, como no ingresso */}
                    <div className="flex items-center gap-4">
                        {evento.poster && <img src={evento.poster} alt="" className="h-16 w-12 shrink-0 rounded-lg object-cover" />}
                        <div className="flex min-w-0 flex-col gap-0.5">
                            <p className="text-lg font-semibold text-primary">{evento.nome}</p>
                            <p className="text-sm text-tertiary">
                                {evento.dataLabel} · {evento.local}
                            </p>
                        </div>
                    </div>

                    {/* Produtos: foto, nome, quantidade e o selo de retirada (no ingresso, "Válido") */}
                    <ul className="flex flex-col divide-y divide-border-secondary border-t border-secondary">
                        {linhas.map((l) => (
                            <li key={l.produto} className="flex items-center justify-between gap-3 py-3">
                                <span className="flex min-w-0 items-center gap-3">
                                    <img src={l.foto} alt="" className="size-12 shrink-0 rounded-lg bg-secondary object-contain p-1" />
                                    <span className="flex min-w-0 flex-col">
                                        <span className="text-md font-medium text-primary">{nomeLinha(l)}</span>
                                        <span className="text-sm text-tertiary tabular-nums">
                                            {l.quantidade}× · {brl(l.subtotal)}
                                        </span>
                                    </span>
                                </span>
                                <Badge size="sm" type="pill-color" color="success" className="shrink-0">
                                    {textos.selo}
                                </Badge>
                            </li>
                        ))}
                    </ul>

                    <div className="flex items-baseline justify-between gap-3 border-t border-secondary pt-4">
                        <span className="text-md text-secondary">Total pago · {forma}</span>
                        <span className="text-lg font-semibold text-primary tabular-nums">{brl(totalSacola(linhas))}</span>
                    </div>

                    {/* Passos de retirada (conteúdo provisório, a designer ainda define) */}
                    <ol className="flex flex-col gap-3 border-t border-secondary pt-4">
                        {textos.passos.map((p, i) => (
                            <li key={p} className="flex items-start gap-3 text-md text-secondary">
                                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-tertiary text-xs font-semibold text-primary">{i + 1}</span>
                                {textoDoEvento(p, evento)}
                            </li>
                        ))}
                    </ol>
                </section>

                <div className="flex flex-col gap-3 sm:flex-row">
                    <Button size="lg" color="primary" className="flex-1" onClick={() => navigate("/carteira-web")}>
                        {textos.ctaCarteira}
                    </Button>
                    <Button size="lg" color="secondary" className="flex-1" onClick={() => navigate("/novos-negocios/servicos-adicionais/checklist?evento=festival-aurora")}>
                        {textos.ctaServicos}
                    </Button>
                </div>

                {/* Banner da recarga (Meep): o próximo passo natural depois dos produtos */}
                {!recargaFeita && (
                    <button
                        type="button"
                        onClick={() => navigate(`/novos-negocios/servicos-adicionais/${meep.id}?de=checklist`)}
                        aria-label={textoDoEvento(textos.recarga.rotulo, evento)}
                        className="group flex w-full items-center gap-4 rounded-2xl bg-primary p-4 text-left shadow-xs ring-1 ring-secondary outline-focus-ring transition duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-[0.98] sm:p-5 lg:hover:-translate-y-0.5 lg:hover:shadow-md lg:hover:ring-primary"
                    >
                        <SeloServico servico={meep} tamanho="md" />
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                            <span className="text-md font-semibold text-primary">{textos.recarga.titulo}</span>
                            <span className="text-sm text-tertiary">{textoDoEvento(textos.recarga.texto, evento)}</span>
                            <span className="mt-1.5 text-sm font-semibold text-brand-secondary sm:hidden">{textos.recarga.cta}</span>
                        </span>
                        <span className="hidden shrink-0 items-center gap-0.5 text-sm font-semibold text-brand-secondary sm:flex">
                            {textos.recarga.cta}
                            <ChevronRight className="size-5 transition duration-150 ease-out group-hover:translate-x-1" aria-hidden="true" />
                        </span>
                        <ChevronRight className="size-5 shrink-0 text-fg-quaternary sm:hidden" aria-hidden="true" />
                    </button>
                )}
            </main>
        </FundoPagina>
    );
}

