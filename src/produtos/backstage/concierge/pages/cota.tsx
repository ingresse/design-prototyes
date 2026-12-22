import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { FormaDePagamento, TelaDoCelular, usePagamento } from "../components/celular";
import { Linha } from "../components/moldura";
import { NOITES, pagarCota, recebido, situacaoDoPedido, useConcierge, type Meio } from "../data/concierge";
import { brl, dataEHora } from "../utils/formato";

/* Quem recebeu o link paga a própria parte e informa o nome (CNC-80 a CNC-85). */

export function PagarCota() {
    const { pedidoId, cotaId } = useParams();
    const estado = useConcierge();
    const navigate = useNavigate();
    const pedido = estado.pedidos.find((p) => p.id === pedidoId);
    const cota = pedido?.cotas.find((c) => c.id === cotaId);
    const espaco = estado.espacos.find((e) => e.id === pedido?.espacoId);
    const [nome, setNome] = useState(cota?.nome ?? "");
    const [meio, setMeio] = useState<Meio>("pix");
    const [tentou, setTentou] = useState(false);
    const pagamento = usePagamento();

    if (!pedido || !cota || !espaco) {
        return (
            <TelaDoCelular
                titulo="Peça um link novo"
                apoio="Este link não vale mais. Fale com quem enviou: o pagamento pode ter sido redividido."
                children={null}
            />
        );
    }

    const noite = NOITES.find((n) => n.id === pedido.noiteId)!;
    const situacao = situacaoDoPedido(pedido);

    if (cota.paga) {
        const tudo = recebido(pedido) >= pedido.total;
        return (
            <TelaDoCelular
                titulo="Sua parte está paga"
                apoio={
                    tudo
                        ? `${espaco.nome}, ${noite.rotulo}. O grupo pagou tudo e os ingressos estão liberados.`
                        : `${espaco.nome}, ${noite.rotulo}. Seu ingresso sai quando o grupo pagar o total.`
                }
            >
                <dl className="flex flex-col gap-2">
                    <Linha rotulo="Você pagou" forte>
                        {brl(cota.valor)}
                    </Linha>
                    <Linha rotulo="Nome na lista">{cota.nome}</Linha>
                    <Linha rotulo="Falta para o grupo">{brl(pedido.total - recebido(pedido))}</Linha>
                    <Linha rotulo="Titular">{pedido.titular.nome}</Linha>
                </dl>
            </TelaDoCelular>
        );
    }

    if (situacao === "cancelado" || situacao === "expirado" || situacao === "vencido") {
        return (
            <TelaDoCelular
                titulo={situacao === "cancelado" ? "Reserva cancelada" : "O prazo deste link acabou"}
                apoio={`Não pague por fora deste link. Fale com ${pedido.titular.nome}, titular da reserva de ${espaco.nome}.`}
                children={null}
            />
        );
    }

    const semNome = !nome.trim();
    const pagar = () => {
        setTentou(true);
        if (semNome) return;
        pagamento.pagar(() => {
            pagarCota(pedido.id, cota.id, meio, { nome: nome.trim() });
            navigate(`/concierge/cota/${pedido.id}/${cota.id}/pago`, {
                replace: true,
            });
        });
    };

    return (
        <TelaDoCelular
            titulo={`Sua parte: ${brl(cota.valor)}`}
            apoio={`${pedido.titular.nome} reservou ${espaco.nome} para ${noite.rotulo} e dividiu o pagamento com você.`}
            ferramentas={
                <Button size="xs" color="tertiary" isDisabled={pagamento.recusaArmada} onClick={pagamento.forcarRecusa}>
                    Recusar próximo pagamento
                </Button>
            }
            rodape={
                <>
                    {pagamento.erro && (
                        <p role="alert" className="text-sm text-error-primary">
                            {pagamento.erro}
                        </p>
                    )}
                    <Button size="lg" isLoading={pagamento.processando} showTextWhileLoading onClick={pagar}>
                        {pagamento.processando ? "Confirmando o pagamento" : `Pagar ${brl(cota.valor)}`}
                    </Button>
                </>
            }
        >
            <dl className="flex flex-col gap-2">
                <Linha rotulo="Total do espaço">{brl(pedido.total)}</Linha>
                <Linha rotulo="Já pago pelo grupo">{brl(recebido(pedido))}</Linha>
                <Linha rotulo="Pague até">{dataEHora(pedido.prazo)}</Linha>
                <Linha rotulo="Quem responde pelo total">{pedido.titular.nome}</Linha>
            </dl>
            <p className="text-sm text-tertiary">{espaco.inclui}. Seu ingresso sai quando o grupo pagar o total.</p>
            <Input
                size="md"
                label="Seu nome completo"
                autoComplete="name"
                isRequired
                value={nome}
                onChange={setNome}
                isInvalid={tentou && semNome}
                hint={tentou && semNome ? "Informe seu nome para entrar na lista." : "Vai na lista de entrada."}
            />
            <section className="flex flex-col gap-3">
                <h2 className="text-lg font-semibold">Forma de pagamento</h2>
                <FormaDePagamento meio={meio} onChange={setMeio} />
            </section>
        </TelaDoCelular>
    );
}
