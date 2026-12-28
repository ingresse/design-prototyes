import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { transferirIngresso, useBanco, useColecao } from "@/plataforma";
import { PaginaPublica } from "../components/pagina-publica";

/* ------------------------------------------------------------------ */
/*  Cortesia ganha por meta, na visão de quem está com ela (BAS-60).   */
/*  Só a transferência, pela regra do evento. Venda não existe.        */
/* ------------------------------------------------------------------ */

export function CortesiaPorMeta() {
    const { ingressoId = "" } = useParams();
    const navigate = useNavigate();
    const { modo } = useBanco();
    const ingressos = useColecao("ingressos");
    const pedidos = useColecao("pedidos");
    const [passando, setPassando] = useState(false);
    const [para, setPara] = useState({ nome: "", email: "" });
    const [tentou, setTentou] = useState(false);

    const ingresso = ingressos.find((i) => i.id === ingressoId);
    const meta = pedidos.find((p) => p.id === ingresso?.pedidoId)?.cortesiaDeMeta;

    if (modo === "carregando") return <PaginaPublica carregando titulo="Carregando" />;
    if (!ingresso || !meta) return <PaginaPublica titulo="Cortesia não encontrada" texto="Confira o link com quem enviou a cortesia." />;
    if (ingresso.status === "transferido") return <PaginaPublica titulo="Cortesia passada adiante" texto="Este ingresso não vale mais: ele agora está com outra pessoa." />;
    if (ingresso.status !== "valido")
        return <PaginaPublica titulo={ingresso.status === "utilizado" ? "Cortesia já usada" : "Cortesia cancelada"} texto="Este ingresso não vale mais para a entrada." />;

    const cobra = (meta.transferenciasFeitas ?? 0) >= 1;
    const emailValido = /^\S+@\S+\.\S+$/.test(para.email.trim());
    const mesmo = para.email.trim().toLowerCase() === ingresso.titular.email;
    const passar = async () => {
        if (!para.nome.trim() || !emailValido || mesmo) return setTentou(true);
        const novo = await transferirIngresso(ingresso.id, { nome: para.nome.trim(), email: para.email.trim() });
        if (!novo) return;
        setPassando(false);
        setPara({ nome: "", email: "" });
        navigate(`/backstage-old/comissarios/cortesia/${novo.id}`, { replace: true });
    };

    return (
        <PaginaPublica titulo={ingresso.rotulo.evento} texto={`Cortesia no nome de ${ingresso.titular.nome}.`}>
            <dl className="flex flex-col gap-2 rounded-xl bg-secondary p-4 text-sm">
                {[
                    ["Ingresso", `${ingresso.rotulo.ingresso}, ${ingresso.rotulo.grupo}`],
                    ["E-mail", ingresso.titular.email],
                    ["Código", ingresso.codigo],
                ].map(([rotulo, valor]) => (
                    <div key={rotulo} className="flex justify-between gap-4">
                        <dt className="text-tertiary">{rotulo}</dt>
                        <dd className="min-w-0 text-right font-semibold break-all text-primary">{valor}</dd>
                    </div>
                ))}
            </dl>
            <p className="text-sm text-tertiary">
                {cobra ? "Esta cortesia já mudou de mãos: passar de novo é cobrado, como manda a regra do evento." : "Você pode passar adiante. A partir da segunda transferência há cobrança, pela regra do evento."} Cortesia não pode ser vendida.
            </p>
            {passando ? (
                    <form
                        noValidate
                        className="flex flex-col gap-4"
                        onSubmit={(e) => {
                            e.preventDefault();
                            void passar();
                        }}
                    >
                        <Input label="Nome de quem recebe" isRequired value={para.nome} onChange={(nome) => setPara({ ...para, nome })} isInvalid={tentou && !para.nome.trim()} hint={tentou && !para.nome.trim() ? "Informe o nome." : undefined} />
                        <Input
                            label="E-mail de quem recebe"
                            type="email"
                            isRequired
                            value={para.email}
                            onChange={(email) => setPara({ ...para, email })}
                            isInvalid={tentou && (!emailValido || mesmo)}
                            hint={tentou && !emailValido ? "Informe um e-mail válido." : tentou && mesmo ? "A cortesia já está neste e-mail." : cobra ? "O código atual deixa de valer. Há cobrança pela regra do evento." : "O código atual deixa de valer."}
                        />
                        <div className="flex flex-col gap-3">
                            <Button type="submit" size="lg">
                                Passar cortesia
                            </Button>
                            <Button size="lg" color="secondary" onClick={() => setPassando(false)}>
                                Cancelar
                            </Button>
                        </div>
                    </form>
                ) : (
                    <Button size="lg" color="secondary" onClick={() => setPassando(true)}>
                        Passar para outra pessoa
                    </Button>
                )}
        </PaginaPublica>
    );
}
