import { useEffect, useMemo } from "react";
import { Navigate, useNavigate } from "react-router";
import { CheckCircle } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { FeaturedIcon } from "@/components/foundations/featured-icon/featured-icon";
import { useForceLightTheme } from "../../utils/use-force-light-theme";
import { FundoPagina } from "../components/fundo-pagina";
import { BASE_LOJA } from "../components/loja/pecas-loja";
import { Topo } from "../components/topo";
import { EVENTO_LOJA, LOJA } from "../data/loja";
import { brl, textoDoEvento } from "../data/servicos";
import { completar, lerPedidoLoja, nomeLinha, totalSacola } from "../utils/sacola";

/**
 * Confirmação da loja: o que a pessoa comprou, o QR code de retirada (ilustrativo) e como retirar na loja
 * oficial, no dia do evento. "Ver na Carteira" abre a Carteira; "Ver outros serviços", o Prepare seu rolê
 * do evento (onde a loja vira status).
 */
export function LojaConfirmacao() {
    useForceLightTheme();
    const navigate = useNavigate();
    const pedido = useMemo(() => lerPedidoLoja(), []);
    const evento = EVENTO_LOJA;

    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    if (!pedido || !pedido.linhas.length) return <Navigate to={BASE_LOJA} replace />;

    const linhas = completar(pedido.linhas);
    const forma = pedido.forma === "cartao" ? "Cartão de crédito" : "Pix";

    return (
        <FundoPagina>
            <Topo comEvento={false} />
            <main className="mx-auto flex w-full max-w-[560px] flex-col gap-4 px-4 pt-8 pb-16 lg:pt-12">
                <section className="flex flex-col items-center gap-5 rounded-2xl bg-primary p-6 text-center shadow-xs ring-1 ring-secondary lg:p-8">
                    <FeaturedIcon icon={CheckCircle} color="success" theme="light" size="xl" />
                    <div className="flex flex-col gap-2">
                        <h1 className="text-display-xs font-bold text-primary">{LOJA.confirmacao.titulo}</h1>
                        <p className="text-md text-tertiary">{LOJA.confirmacao.legenda}</p>
                    </div>

                    {/* QR de retirada (ilustrativo) */}
                    <div className="flex w-full flex-col items-center gap-3 rounded-xl bg-secondary p-5">
                        <div className="flex flex-col gap-0.5">
                            <h2 className="text-md font-semibold text-primary">{LOJA.confirmacao.qrTitulo}</h2>
                            <p className="text-sm text-tertiary">{LOJA.confirmacao.qrLegenda}</p>
                        </div>
                        <QrCode codigo={pedido.codigo} />
                        <p className="text-sm font-semibold tracking-wider text-secondary tabular-nums">{pedido.codigo}</p>
                    </div>

                    <dl className="flex w-full flex-col gap-2 rounded-xl bg-secondary p-4 text-left text-md">
                        {linhas.map((l) => (
                            <div key={`${l.produto}-${l.cor}-${l.tamanho ?? ""}`} className="flex justify-between gap-3">
                                <dt className="text-tertiary">
                                    {l.quantidade}× {nomeLinha(l)}
                                </dt>
                                <dd className="shrink-0 text-secondary tabular-nums">{brl(l.subtotal)}</dd>
                            </div>
                        ))}
                        <div className="mt-1 flex justify-between gap-3 border-t border-secondary pt-3">
                            <dt className="text-tertiary">Pago com {forma}</dt>
                            <dd className="font-semibold text-primary tabular-nums">{brl(totalSacola(linhas))}</dd>
                        </div>
                    </dl>

                    <ol className="flex w-full flex-col gap-3 text-left">
                        {LOJA.confirmacao.passos.map((p, i) => (
                            <li key={p} className="flex items-start gap-3 text-md text-secondary">
                                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-tertiary text-xs font-semibold text-primary">{i + 1}</span>
                                {textoDoEvento(p, evento)}
                            </li>
                        ))}
                    </ol>

                    <div className="flex w-full flex-col gap-3 pt-1">
                        <Button size="lg" color="primary" className="w-full" onClick={() => navigate("/carteira-web")}>
                            {LOJA.confirmacao.ctaCarteira}
                        </Button>
                        <Button size="lg" color="secondary" className="w-full" onClick={() => navigate("/novos-negocios/servicos-adicionais/checklist?evento=festival-aurora")}>
                            {LOJA.confirmacao.ctaServicos}
                        </Button>
                    </div>
                </section>
            </main>
        </FundoPagina>
    );
}

/** QR code ilustrativo: grade 25×25 derivada do código, com os três quadrados de posição. Não é lido por câmera. */
function QrCode({ codigo }: { codigo: string }) {
    const N = 25;
    const celulas = useMemo(() => {
        let s = [...codigo].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
        const aleatorio = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
        const out: [number, number][] = [];
        const naMarca = (x: number, y: number) => (x < 8 && y < 8) || (x > N - 9 && y < 8) || (x < 8 && y > N - 9);
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!naMarca(x, y) && aleatorio() > 0.52) out.push([x, y]);
        return out;
    }, [codigo]);
    const marca = (x: number, y: number) => (
        <g key={`${x}-${y}`}>
            <rect x={x} y={y} width={7} height={7} fill="currentColor" />
            <rect x={x + 1} y={y + 1} width={5} height={5} fill="white" />
            <rect x={x + 2} y={y + 2} width={3} height={3} fill="currentColor" />
        </g>
    );
    return (
        <svg viewBox={`-2 -2 ${N + 4} ${N + 4}`} role="img" aria-label={`QR code de retirada, pedido ${codigo}`} className="size-44 rounded-lg bg-white text-fg-primary">
            <rect x={-2} y={-2} width={N + 4} height={N + 4} fill="white" />
            {celulas.map(([x, y]) => (
                <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="currentColor" />
            ))}
            {marca(0, 0)}
            {marca(N - 7, 0)}
            {marca(0, N - 7)}
        </svg>
    );
}
