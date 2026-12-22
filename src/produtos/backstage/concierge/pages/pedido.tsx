import { useState } from "react";
import { useParams } from "react-router";
import { toast } from "sonner";
import { Copy01, Ticket01 } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { NativeSelect } from "@/components/base/select/select-native";
import { Input } from "@/components/base/input/input";
import { SlideoutMenu } from "@/components/application/slideout-menus/slideout-menu";
import { CabecalhoDaPagina } from "../../components/cabecalho-da-pagina";
import { BackstageLayout } from "../../components/Backstage";
import { ModalDeConfirmacao } from "../../components/modal-de-confirmacao";
import { PainelLateral } from "../../components/painel-lateral";
import { CartaoDaTabela, VazioDaTabela } from "../../components/tabela";
import { copiar, Linha, SeloDoPedido } from "../components/moldura";
import {
    cancelarPedido,
    comissao,
    estenderPrazo,
    falta,
    NOITES,
    pagarComissao,
    pagarCota,
    recebido,
    redividir,
    situacaoDoPedido,
    useConcierge,
    type Cota,
    type Pedido,
} from "../data/concierge";
import { brl, dataEHora, linkDe, plural } from "../utils/formato";

/* Um pedido: cobrar cada parte, registrar o que veio por fora, prazo, comissão e cancelamento (CNC-43 a CNC-49). */

const MEIO = {
    pix: "Pix pela Ingresse",
    cartao: "Cartão pela Ingresse",
    "por-fora": "Por fora",
};

const secao = "flex flex-col gap-4 p-4 md:p-6";
const tituloDaSecao = "text-lg font-semibold text-primary";

function PagamentoPorFora({ pedido, cota, aoFechar }: { pedido: Pedido; cota: Cota; aoFechar: () => void }) {
    const [observacao, setObservacao] = useState("");
    const [tentou, setTentou] = useState(false);
    const registrar = () => {
        setTentou(true);
        if (!observacao.trim()) return;
        pagarCota(pedido.id, cota.id, "por-fora", {
            observacao: observacao.trim(),
        });
        toast.success("Pagamento registrado.");
        aoFechar();
    };
    return (
        <PainelLateral titulo="Registrar pagamento por fora" subtitulo={`${brl(cota.valor)}${cota.nome ? ` de ${cota.nome}` : ""}`} aoFechar={aoFechar}>
            <SlideoutMenu.Content>
                <p className="text-sm text-tertiary">A Ingresse não recebe este dinheiro. O registro serve para controlar o saldo e a porta.</p>
                <Input
                    label="Como e quando foi pago"
                    isRequired
                    value={observacao}
                    onChange={setObservacao}
                    isInvalid={tentou && !observacao.trim()}
                    hint={tentou && !observacao.trim() ? "Informe como o pagamento foi feito." : "Ex.: transferência recebida hoje."}
                />
            </SlideoutMenu.Content>
            <SlideoutMenu.Footer className="flex justify-end gap-3">
                <Button color="secondary" onClick={aoFechar}>
                    Cancelar
                </Button>
                <Button onClick={registrar}>Registrar pagamento</Button>
            </SlideoutMenu.Footer>
        </PainelLateral>
    );
}

export function PedidoDoConcierge() {
    const { pedidoId } = useParams();
    const estado = useConcierge();
    const [porFora, setPorFora] = useState<Cota | null>(null);
    const [cancelando, setCancelando] = useState(false);
    const pedido = estado.pedidos.find((p) => p.id === pedidoId);
    const espaco = estado.espacos.find((e) => e.id === pedido?.espacoId);
    const voltar = { rotulo: "Pedidos", href: "/backstage/concierge/pedidos" };

    if (!pedido || !espaco) {
        return (
            <BackstageLayout activeSection="concierge" activeItem="concierge">
                <div className="flex min-w-0 flex-1 flex-col gap-6 px-4 py-6 md:px-8">
                    <CabecalhoDaPagina voltar={voltar} titulo="Pedido não encontrado" />
                    <VazioDaTabela icone={Ticket01} titulo="Nenhum pedido neste endereço" texto="Volte para a lista e escolha um pedido." />
                </div>
            </BackstageLayout>
        );
    }

    const situacao = situacaoDoPedido(pedido);
    const encerrado = situacao === "cancelado" || situacao === "expirado";
    const abertas = pedido.cotas.filter((c) => !c.paga);
    const noite = NOITES.find((n) => n.id === pedido.noiteId)!;

    return (
        <BackstageLayout activeSection="concierge" activeItem="concierge">
            <div className="flex min-w-0 flex-1 flex-col gap-6 px-4 py-6 md:px-8">
                <CabecalhoDaPagina
                    voltar={voltar}
                    titulo={`${espaco.nome}, ${noite.rotulo}`}
                    subtitulo={`Pedido ${pedido.id} de ${pedido.titular.nome}, ${pedido.titular.celular}`}
                    selo={<SeloDoPedido situacao={situacao} />}
                />

                {situacao === "vencido" && (
                    <p role="status" className="text-sm text-error-primary">
                        Cobre o titular ou dê mais prazo. O espaço segue reservado porque já há dinheiro recebido.
                    </p>
                )}

                <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                    <CartaoDaTabela className={secao}>
                        <h2 className={tituloDaSecao}>Partes do pagamento</h2>
                        <ul className="flex flex-col divide-y divide-secondary">
                            {pedido.cotas.map((c, i) => (
                                <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                                    <span className="flex min-w-0 flex-col">
                                        <span className="text-sm font-semibold text-primary">
                                            {brl(c.valor)}, {c.nome || `parte ${i + 1}`}
                                        </span>
                                        <span className="text-sm text-tertiary">
                                            {c.paga ? `Pago em ${dataEHora(c.pagaEm!)}. ${MEIO[c.meio!]}` : "Em aberto"}
                                            {c.observacao ? `: ${c.observacao}` : ""}
                                        </span>
                                    </span>
                                    {!c.paga && !encerrado && (
                                        <span className="flex flex-wrap gap-2">
                                            <Button color="tertiary" size="sm" onClick={() => setPorFora(c)}>
                                                Pago por fora
                                            </Button>
                                            <Button
                                                color="secondary"
                                                size="sm"
                                                iconLeading={Copy01}
                                                onClick={() => copiar(linkDe(`/concierge/cota/${pedido.id}/${c.id}`))}
                                            >
                                                Copiar link
                                            </Button>
                                        </span>
                                    )}
                                </li>
                            ))}
                        </ul>
                        {abertas.length > 0 && !encerrado && (
                            <NativeSelect
                                className="max-w-xs"
                                label="Redividir o que falta"
                                hint="Os links em aberto são trocados."
                                value={String(abertas.length)}
                                onChange={(e) => {
                                    redividir(pedido.id, Number(e.target.value));
                                    toast.success("Novas partes criadas. Envie os links de novo.");
                                }}
                                options={Array.from({ length: Math.max(espaco.capacidade, abertas.length) }, (_, i) => ({
                                    label: plural(i + 1, "parte", "partes"),
                                    value: String(i + 1),
                                }))}
                            />
                        )}
                    </CartaoDaTabela>

                    <div className="flex flex-col gap-6">
                        <CartaoDaTabela className={secao}>
                            <h2 className={tituloDaSecao}>Valores</h2>
                            <dl className="flex flex-col gap-2">
                                {pedido.desconto && <Linha rotulo="Desconto">{brl(pedido.desconto.valor)}</Linha>}
                                <Linha rotulo="Total" forte>
                                    {brl(pedido.total)}
                                </Linha>
                                <Linha rotulo="Recebido">{brl(recebido(pedido))}</Linha>
                                <Linha rotulo="A receber">{brl(falta(pedido))}</Linha>
                                <Linha rotulo="Prazo">{dataEHora(pedido.prazo)}</Linha>
                                <Linha rotulo="Acessos">{situacao === "quitado" ? "Liberados" : "Saem com o total pago"}</Linha>
                            </dl>
                            {pedido.desconto && (
                                <p className="text-sm text-tertiary">
                                    Desconto autorizado por {pedido.desconto.autorizadoPor}: {pedido.desconto.motivo}.
                                </p>
                            )}
                        </CartaoDaTabela>

                        <CartaoDaTabela className={secao}>
                            <h2 className={tituloDaSecao}>Venda</h2>
                            <dl className="flex flex-col gap-2">
                                <Linha rotulo="Caminho">{pedido.caminho === "mapa" ? "Compra pelo mapa" : "Venda assistida"}</Linha>
                                <Linha rotulo="Quem vendeu">{pedido.vendedor.tipo === "nenhum" ? "Ninguém" : pedido.vendedor.nome}</Linha>
                                <Linha rotulo="Comissão sobre o recebido">
                                    {pedido.comissaoPct}%, {brl(comissao(pedido))}
                                </Linha>
                                {pedido.comissaoPagaEm && <Linha rotulo="Comissão paga em">{dataEHora(pedido.comissaoPagaEm)}</Linha>}
                            </dl>
                            {!pedido.comissaoPagaEm && comissao(pedido) > 0 && (
                                <Button
                                    color="secondary"
                                    size="sm"
                                    className="self-start"
                                    onClick={() => (pagarComissao(pedido.id), toast.success("Comissão marcada como paga."))}
                                >
                                    Marcar comissão como paga
                                </Button>
                            )}
                        </CartaoDaTabela>

                        {!encerrado && situacao !== "quitado" && (
                            <div className="flex flex-wrap gap-3">
                                <Button color="secondary" onClick={() => (estenderPrazo(pedido.id, 24), toast.success("Prazo estendido em 24 horas."))}>
                                    Dar mais 24 horas
                                </Button>
                                <Button color="tertiary-destructive" onClick={() => setCancelando(true)}>
                                    Cancelar pedido
                                </Button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
            {porFora && <PagamentoPorFora pedido={pedido} cota={porFora} aoFechar={() => setPorFora(null)} />}
            <ModalDeConfirmacao
                aberto={cancelando}
                titulo={`Cancelar o pedido de ${espaco.nome}?`}
                descricao={
                    recebido(pedido) > 0
                        ? `O espaço volta à venda e os links param de funcionar. Já entraram ${brl(recebido(pedido))}: combine o reembolso com o financeiro antes.`
                        : "O espaço volta à venda e os links param de funcionar."
                }
                confirmar="Cancelar pedido"
                destrutiva
                onConfirmar={() => {
                    cancelarPedido(pedido.id);
                    setCancelando(false);
                    toast.success("Pedido cancelado.");
                }}
                onFechar={() => setCancelando(false)}
            />
        </BackstageLayout>
    );
}
