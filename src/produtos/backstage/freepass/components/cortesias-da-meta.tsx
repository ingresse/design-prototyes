import { useState } from "react";
import { Link01 } from "@untitledui/icons";
import { toast } from "sonner";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { resgatarCortesiaDeMeta, useColecao } from "@/plataforma";
import { cortesiasGanhas, somaPorRecorte, textoDoUsoDaCortesia, transferenciasDaCortesia } from "@/plataforma/base-de-comissarios";
import { diasDosIngressos, ingressosDoEvento } from "@/plataforma/comissarios";
import { CascaDoModalDeMembros } from "../../components/CriarMembroModal";
import type { Participacao } from "../data/minhas-vendas";
import { USUARIO } from "../data/usuario";
import { plural } from "../utils/formato";

/* ------------------------------------------------------------------ */
/*  Cortesias ganhas por meta (BAS-57 a BAS-61): quem bateu a meta     */
/*  resgata para si ou envia para alguém, nas regras do produtor.      */
/* ------------------------------------------------------------------ */

export const linkDaCortesia = (ingressoId: string) => `${window.location.origin}/comissarios/cortesia/${ingressoId}`;

export function CortesiasDaMeta({ p }: { p: Participacao }) {
    const pedidos = useColecao("pedidos");
    const ingressos = useColecao("ingressos");
    const [enviando, setEnviando] = useState(false);
    const [para, setPara] = useState({ nome: "", email: "" });
    const [tentou, setTentou] = useState(false);
    const [ocupado, setOcupado] = useState(false);

    const metas = p.grupo.metas;
    if (!metas?.cortesia) return null;
    const vendas = somaPorRecorte(p.vendas.filter((v) => v.vendedor === p.nome), metas.contagem, diasDosIngressos(p.evento));
    const ganhas = [...vendas.values()].reduce((soma, n) => soma + cortesiasGanhas(n, metas), 0);
    const resgatadas = pedidos.filter(
        (x) => x.status === "pago" && x.eventoId === p.evento.id && x.cortesiaDeMeta?.grupoId === p.grupo.id && x.cortesiaDeMeta.vendedor === USUARIO.email.toLowerCase(),
    );
    if (!ganhas && !resgatadas.length) return null;

    const disponiveis = Math.max(0, ganhas - resgatadas.length);
    const vezes = transferenciasDaCortesia(metas);
    const catalogo = ingressosDoEvento(p.evento);
    const ingresso = catalogo.find((i) => i.id === metas.cortesia?.ingressoId) ?? catalogo[0];
    const emailValido = /^\S+@\S+\.\S+$/.test(para.email.trim());
    const proprio = para.email.trim().toLowerCase() === USUARIO.email.toLowerCase();

    const resgatar = async (destino: { nome: string; email: string }, aviso: string) => {
        setOcupado(true);
        const emitido = await resgatarCortesiaDeMeta({
            eventoId: p.evento.id,
            ingressoId: ingresso?.id,
            grupoId: p.grupo.id,
            vendedor: USUARIO.email,
            transferencias: vezes,
            para: destino,
        });
        setOcupado(false);
        if (!emitido) return toast.error("Não foi possível emitir a cortesia. Tente de novo.");
        toast.success(aviso);
        setEnviando(false);
    };
    const enviar = () => {
        if (!para.nome.trim() || !emailValido || proprio) return setTentou(true);
        void resgatar(para, `Cortesia enviada para ${para.nome.trim()}.`);
    };
    const copiar = (id: string) => {
        void navigator.clipboard?.writeText(linkDaCortesia(id));
        toast.success("Link da cortesia copiado.", { action: { label: "Abrir", onClick: () => window.open(linkDaCortesia(id), "_blank") } });
    };

    return (
        <section className="flex flex-col gap-4 rounded-2xl bg-primary p-5 ring-1 ring-secondary md:p-6">
            <div className="flex flex-col gap-0.5">
                <h2 className="text-lg font-semibold text-primary">Suas cortesias</h2>
                <p className="text-sm text-tertiary">
                    Ganhas por meta de vendas. {ingresso && `Ingresso ${ingresso.nome}, ${ingresso.setor}; `}
                    {textoDoUsoDaCortesia(vezes)}. Não pode ser vendida.
                </p>
            </div>

            {disponiveis > 0 && !p.passou && (
                <div className="flex flex-col gap-3 rounded-xl bg-secondary p-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-md font-semibold text-primary">{plural(disponiveis, "cortesia para resgatar", "cortesias para resgatar")}</p>
                    <div className="flex flex-col gap-3 sm:flex-row">
                        <Button size="md" isDisabled={ocupado} onClick={() => void resgatar({ nome: p.nome, email: USUARIO.email }, "Cortesia resgatada no seu nome.")}>
                            Resgatar para mim
                        </Button>
                        {vezes > 0 && (
                            <Button
                                size="md"
                                color="secondary"
                                isDisabled={ocupado}
                                onClick={() => {
                                    setPara({ nome: "", email: "" });
                                    setTentou(false);
                                    setEnviando(true);
                                }}
                            >
                                Enviar para alguém
                            </Button>
                        )}
                    </div>
                </div>
            )}
            {disponiveis > 0 && p.passou && <p className="text-sm text-tertiary">O evento já aconteceu: {plural(disponiveis, "cortesia ficou", "cortesias ficaram")} sem resgate.</p>}

            {resgatadas.length > 0 && (
                <ul className="flex flex-col divide-y divide-secondary">
                    {resgatadas.map((pedido) => {
                        // O ingresso vale o último: a cada transferência nasce um novo.
                        const atual = ingressos.find((i) => i.pedidoId === pedido.id && i.status !== "transferido");
                        if (!atual) return null;
                        const comigo = atual.titular.email === USUARIO.email.toLowerCase();
                        return (
                            <li key={pedido.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-primary">{comigo ? "No seu nome" : `Com ${atual.titular.nome}`}</p>
                                    <p className="truncate text-sm text-tertiary">{atual.titular.email}</p>
                                </div>
                                <div className="flex items-center gap-3">
                                    {atual.status !== "valido" && (
                                        <Badge size="sm" type="pill-color" color="gray">
                                            {atual.status === "utilizado" ? "Usada" : "Cancelada"}
                                        </Badge>
                                    )}
                                    <Button size="sm" color="secondary" iconLeading={Link01} onClick={() => copiar(atual.id)}>
                                        Copiar link
                                    </Button>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}

            {enviando && (
                <CascaDoModalDeMembros
                    isOpen
                    titulo="Enviar cortesia"
                    alterado={!!(para.nome || para.email)}
                    onFechar={() => setEnviando(false)}
                    largura="sm:max-w-[480px]"
                    rodape={(pedirParaFechar) => (
                        <>
                            <Button size="lg" color="secondary" onClick={pedirParaFechar}>
                                Cancelar
                            </Button>
                            <Button size="lg" isDisabled={ocupado} onClick={enviar}>
                                Enviar cortesia
                            </Button>
                        </>
                    )}
                >
                    <div className="flex flex-col gap-4">
                        <p className="text-sm text-tertiary">
                            O ingresso sai no nome de quem você indicar. {vezes > 1 ? `A pessoa ainda pode passar adiante ${plural(vezes - 1, "vez", "vezes")}.` : "A pessoa não pode passar adiante."}
                        </p>
                        <Input label="Nome" isRequired value={para.nome} onChange={(nome) => setPara({ ...para, nome })} isInvalid={tentou && !para.nome.trim()} hint={tentou && !para.nome.trim() ? "Informe o nome." : undefined} />
                        <Input
                            label="E-mail"
                            type="email"
                            isRequired
                            value={para.email}
                            onChange={(email) => setPara({ ...para, email })}
                            isInvalid={tentou && (!emailValido || proprio)}
                            hint={tentou && !emailValido ? "Informe um e-mail válido." : tentou && proprio ? "Este é o seu e-mail. Para usar, resgate para você." : undefined}
                        />
                    </div>
                </CascaDoModalDeMembros>
            )}
        </section>
    );
}
