import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { Copy01 } from "@untitledui/icons";
import { SlideoutMenu } from "@/components/application/slideout-menus/slideout-menu";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { NativeSelect } from "@/components/base/select/select-native";
import { PainelLateral, useProtecaoDoPreenchido } from "../../components/painel-lateral";
import { CartaoDaTabela } from "../../components/tabela";
import { Legenda, MapaDaNoite } from "../components/mapa-da-noite";
import { copiar, EscolhaDaNoite, Linha, MolduraDoConcierge, SeloDoEspaco, SeloDoPedido } from "../components/moldura";
import {
    criarPedido,
    dividir,
    falta,
    NOITES,
    pedidoDoEspaco,
    recebido,
    situacaoDoEspaco,
    situacaoDoPedido,
    useConcierge,
    VENDEDORES,
    type Espaco,
} from "../data/concierge";
import { genero, brl, dataEHora, linkDe, plural } from "../utils/formato";

/* Venda assistida: ver o que está livre, reservar com prazo e enviar os links (CNC-30 a CNC-35). */

const PRAZOS = [
    { label: "24 horas", value: "24" },
    { label: "48 horas", value: "48" },
    { label: "7 dias", value: "168" },
];

function Reserva({ espaco, noiteId, aoFechar }: { espaco: Espaco; noiteId: string; aoFechar: () => void }) {
    const condicao = espaco.condicoes[noiteId];
    const [nome, setNome] = useState("");
    const [celular, setCelular] = useState("");
    const [vendedor, setVendedor] = useState(VENDEDORES[0].nome);
    const [prazo, setPrazo] = useState("48");
    const [partes, setPartes] = useState("sinal");
    const [desconto, setDesconto] = useState("");
    const [autorizou, setAutorizou] = useState("");
    const [motivo, setMotivo] = useState("");
    const [tentou, setTentou] = useState(false);
    const [criado, setCriado] = useState<string | null>(null);
    const [perdeu, setPerdeu] = useState(false);
    const estado = useConcierge();
    const navigate = useNavigate();

    const valorDoDesconto = Math.round(Number(desconto.replace(/\./g, "").replace(",", ".")) * 100) || 0;
    const total = condicao.preco - valorDoDesconto;
    const erros = {
        nome: !nome.trim() && "Informe o nome de quem responde pela reserva.",
        celular: celular.replace(/\D/g, "").length < 10 && "Informe o celular com DDD.",
        desconto: valorDoDesconto < 0 || total < condicao.sinal ? "O desconto não pode deixar o total abaixo do sinal." : false,
        autorizou: valorDoDesconto > 0 && !autorizou.trim() && "Informe quem autorizou o desconto.",
        motivo: valorDoDesconto > 0 && !motivo.trim() && "Informe o motivo do desconto.",
    };
    const alterado = !criado && !!(nome || celular || desconto);
    const { pedirParaFechar, confirmacao } = useProtecaoDoPreenchido({
        alterado,
        onFechar: aoFechar,
        avisarAoRecarregar: false,
    });

    const reservar = () => {
        setTentou(true);
        if (Object.values(erros).some(Boolean)) return;
        const escolhido = VENDEDORES.find((v) => v.nome === vendedor)!;
        const valores = partes === "sinal" ? [condicao.sinal, total - condicao.sinal] : dividir(total, Number(partes));
        const id = criarPedido({
            noiteId,
            espacoId: espaco.id,
            caminho: "assistida",
            titular: { nome: nome.trim(), celular },
            vendedor: { tipo: escolhido.tipo, nome: escolhido.nome },
            desconto: valorDoDesconto
                ? {
                      valor: valorDoDesconto,
                      autorizadoPor: autorizou.trim(),
                      motivo: motivo.trim(),
                  }
                : null,
            comissaoPct: escolhido.comissaoPct,
            prazo: new Date(Date.now() + Number(prazo) * 3_600_000).toISOString(),
            cotas: valores
                .filter((v) => v > 0)
                .map((valor, i) => ({
                    id: `q${i + 1}`,
                    valor,
                    nome: i === 0 ? nome.trim() : "",
                    paga: false,
                })),
        });
        if (!id) return setPerdeu(true);
        setCriado(id);
        toast.success(`${espaco.nome} ${genero(espaco.tipo, "reservad")}.`);
    };

    const pedido = estado.pedidos.find((p) => p.id === criado);
    const noite = NOITES.find((n) => n.id === noiteId)!;

    return (
        <PainelLateral
            titulo={pedido ? "Envie os links" : `Reservar ${espaco.nome}`}
            subtitulo={`${noite.rotulo}, até ${plural(espaco.capacidade, "pessoa", "pessoas")}`}
            aoFechar={pedirParaFechar}
            fechaClicandoFora={!alterado}
        >
            <SlideoutMenu.Content>
                {pedido ? (
                    <>
                        <p className="text-sm text-tertiary">
                            Reservado até {dataEHora(pedido.prazo)}. Cada link cobra uma parte; o acesso só sai com o total pago.
                        </p>
                        <ul className="flex flex-col divide-y divide-secondary">
                            {pedido.cotas.map((c, i) => (
                                <li key={c.id} className="flex items-center justify-between gap-4 py-3">
                                    <span className="text-sm text-primary">
                                        <span className="font-semibold">{brl(c.valor)}</span>{" "}
                                        {c.nome ? `para ${c.nome}` : partes === "sinal" ? "de saldo" : `na parte ${i + 1}`}
                                    </span>
                                    <Button
                                        color="secondary"
                                        size="sm"
                                        iconLeading={Copy01}
                                        onClick={() => copiar(linkDe(`/concierge/cota/${pedido.id}/${c.id}`))}
                                    >
                                        Copiar link
                                    </Button>
                                </li>
                            ))}
                        </ul>
                    </>
                ) : (
                    <>
                        {perdeu && (
                            <p role="alert" className="text-sm text-error-primary">
                                Escolha outro espaço: este acabou de ser reservado ou vendido.
                            </p>
                        )}
                        <Input
                            label="Nome do titular"
                            isRequired
                            value={nome}
                            onChange={setNome}
                            isInvalid={tentou && !!erros.nome}
                            hint={tentou && erros.nome ? erros.nome : "Responde pelo total da reserva."}
                        />
                        <Input
                            label="Celular do titular"
                            isRequired
                            type="tel"
                            value={celular}
                            onChange={setCelular}
                            isInvalid={tentou && !!erros.celular}
                            hint={(tentou && erros.celular) || undefined}
                        />
                        <NativeSelect
                            label="Quem está vendendo"
                            value={vendedor}
                            onChange={(e) => setVendedor(e.target.value)}
                            options={VENDEDORES.map((v) => ({
                                label: `${v.nome}, comissão de ${v.comissaoPct}%`,
                                value: v.nome,
                            }))}
                        />
                        <NativeSelect label="Prazo da reserva" value={prazo} onChange={(e) => setPrazo(e.target.value)} options={PRAZOS} />
                        <NativeSelect
                            label="Como cobrar"
                            value={partes}
                            onChange={(e) => setPartes(e.target.value)}
                            options={[
                                { label: "Sinal agora e saldo depois", value: "sinal" },
                                { label: "Total em um link", value: "1" },
                                ...Array.from({ length: espaco.capacidade - 1 }, (_, i) => ({
                                    label: `Dividir em ${i + 2} partes iguais`,
                                    value: String(i + 2),
                                })),
                            ]}
                        />
                        <Input
                            label="Desconto em reais"
                            inputMode="decimal"
                            value={desconto}
                            onChange={setDesconto}
                            isInvalid={!!erros.desconto}
                            hint={erros.desconto || "Deixe vazio se não houver."}
                        />
                        {valorDoDesconto > 0 && (
                            <>
                                <Input
                                    label="Quem autorizou o desconto"
                                    isRequired
                                    value={autorizou}
                                    onChange={setAutorizou}
                                    isInvalid={tentou && !!erros.autorizou}
                                    hint={(tentou && erros.autorizou) || undefined}
                                />
                                <Input
                                    label="Motivo do desconto"
                                    isRequired
                                    value={motivo}
                                    onChange={setMotivo}
                                    isInvalid={tentou && !!erros.motivo}
                                    hint={(tentou && erros.motivo) || undefined}
                                />
                            </>
                        )}
                        <dl className="flex flex-col gap-2 border-t border-secondary pt-4">
                            <Linha rotulo="Preço da noite">{brl(condicao.preco)}</Linha>
                            {valorDoDesconto > 0 && <Linha rotulo="Desconto">- {brl(valorDoDesconto)}</Linha>}
                            <Linha rotulo="Total" forte>
                                {brl(total)}
                            </Linha>
                            <Linha rotulo="Sinal">{brl(condicao.sinal)}</Linha>
                        </dl>
                    </>
                )}
            </SlideoutMenu.Content>
            <SlideoutMenu.Footer className="flex justify-end gap-3">
                {pedido ? (
                    <>
                        <Button color="secondary" onClick={() => navigate(`/backstage/concierge/pedidos/${pedido.id}`)}>
                            Ver pedido
                        </Button>
                        <Button onClick={aoFechar}>Concluir</Button>
                    </>
                ) : (
                    <>
                        <Button color="secondary" onClick={pedirParaFechar}>
                            Cancelar
                        </Button>
                        <Button onClick={reservar}>Reservar e gerar links</Button>
                    </>
                )}
            </SlideoutMenu.Footer>
            {confirmacao}
        </PainelLateral>
    );
}

export function MapaDoConcierge() {
    const estado = useConcierge();
    const navigate = useNavigate();
    const [noiteId, setNoiteId] = useState(NOITES[0].id);
    const [reservando, setReservando] = useState<Espaco | null>(null);

    const escolher = (espaco: Espaco) => {
        const pedido = pedidoDoEspaco(estado, noiteId, espaco.id);
        if (pedido) return navigate(`/backstage/concierge/pedidos/${pedido.id}`);
        const situacao = situacaoDoEspaco(estado, noiteId, espaco);
        if (situacao === "reservado")
            return toast.info(`${espaco.nome} está em compra agora.`, {
                description: "Alguém está pagando pelo mapa. Tente de novo em alguns minutos.",
            });
        if (situacao === "fora")
            return toast.info(`${espaco.nome} está fora de venda.`, {
                description: "Mude na aba Espaços.",
            });
        setReservando(espaco);
    };

    const contagem = estado.espacos.reduce(
        (soma, e) => ({
            ...soma,
            [situacaoDoEspaco(estado, noiteId, e)]: soma[situacaoDoEspaco(estado, noiteId, e)] + 1,
        }),
        { livre: 0, reservado: 0, vendido: 0, fora: 0 },
    );

    return (
        <MolduraDoConcierge aba="mapa">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <EscolhaDaNoite noiteId={noiteId} onChange={setNoiteId} />
                <p className="text-sm text-tertiary" role="status">
                    {plural(contagem.livre, "livre", "livres")}, {plural(contagem.reservado, "reservado", "reservados")},{" "}
                    {plural(contagem.vendido, "vendido", "vendidos")}
                </p>
            </div>
            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <CartaoDaTabela className="flex flex-col gap-4 p-4 md:p-6">
                    <Legenda />
                    <MapaDaNoite noiteId={noiteId} aoEscolher={escolher} selecionado={reservando?.id} />
                </CartaoDaTabela>
                <CartaoDaTabela>
                    <ul className="divide-y divide-secondary" aria-label="Espaços da noite">
                        {estado.espacos.map((espaco) => {
                            const pedido = pedidoDoEspaco(estado, noiteId, espaco.id);
                            const condicao = espaco.condicoes[noiteId];
                            return (
                                <li key={espaco.id}>
                                    <button
                                        type="button"
                                        onClick={() => escolher(espaco)}
                                        className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-3 px-5 py-3 text-left outline-focus-ring transition duration-100 ease-linear hover:bg-primary_hover focus-visible:outline-2 focus-visible:-outline-offset-2"
                                    >
                                        <span className="flex min-w-0 flex-col">
                                            <span className="text-sm font-semibold text-primary">{espaco.nome}</span>
                                            <span className="text-sm text-tertiary">
                                                {pedido
                                                    ? `${pedido.titular.nome}: ${brl(recebido(pedido))} recebidos, falta ${brl(falta(pedido))}`
                                                    : `${plural(espaco.capacidade, "pessoa", "pessoas")}, ${brl(condicao.preco)}`}
                                            </span>
                                        </span>
                                        {pedido ? (
                                            <SeloDoPedido situacao={situacaoDoPedido(pedido)} />
                                        ) : (
                                            <SeloDoEspaco situacao={situacaoDoEspaco(estado, noiteId, espaco)} />
                                        )}
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                </CartaoDaTabela>
            </div>
            {reservando && <Reserva key={reservando.id} espaco={reservando} noiteId={noiteId} aoFechar={() => setReservando(null)} />}
        </MolduraDoConcierge>
    );
}
