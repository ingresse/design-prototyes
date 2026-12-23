import { useState } from "react";
import { useParams } from "react-router";
import { CheckCircle } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { useBanco, useColecao } from "@/plataforma";
import { useEstadoComissarios, alterarGrupo } from "@/plataforma/comissarios";
import { PaginaPublica } from "../components/pagina-publica";
import { grupoDoComissario, mudarComissario, useBaseDeComissarios } from "../data/base";

/* ------------------------------------------------------------------ */
/*  Convite de membro (BAS-24): o admin do grupo convidou; a pessoa    */
/*  confirma o e-mail e passa a vender pelo grupo.                     */
/* ------------------------------------------------------------------ */

export function ConviteDeMembro() {
    const { comissarioId = "" } = useParams();
    const { modo } = useBanco();
    const organizacoes = useColecao("organizacoes");
    const orgId = organizacoes.find((o) => comissarioId.startsWith(`base-${o.id}-`))?.id ?? "";
    const base = useBaseDeComissarios(orgId);
    const estado = useEstadoComissarios();
    const c = base.find((x) => x.id === comissarioId);
    const [email, setEmail] = useState("");
    const [erro, setErro] = useState("");
    const [aceito, setAceito] = useState(false);

    if (modo === "carregando" || estado.carregando) return <PaginaPublica carregando titulo="Carregando" />;
    if (!c || c.tipo === "individual") return <PaginaPublica titulo="Convite não encontrado" texto="Peça um novo convite a quem chamou você." />;
    if (aceito)
        return (
            <PaginaPublica titulo="Você entrou na equipe" texto={`Agora você vende por ${c.nome}.`}>
                <CheckCircle className="size-10 text-fg-success-primary" aria-hidden="true" />
            </PaginaPublica>
        );

    const aceitar = () => {
        const e = email.trim().toLowerCase();
        const membro = c.membros.find((m) => m.email.toLowerCase() === e && m.status === "convidado");
        if (!membro) return setErro("Confira o e-mail com quem convidou você. Não há convite para este endereço.");
        mudarComissario(c, base, { membros: c.membros.map((m) => (m === membro ? { ...m, status: "ativo" as const } : m)) });
        // Entra nos grupos ativos deste comissário, para já vender com código próprio.
        for (const g of estado.grupos.filter((x) => x.ativo && grupoDoComissario(x, c) && !x.operadores.includes(membro.email)))
            alterarGrupo(g.id, (x) => ({ ...x, operadores: [...x.operadores, membro.email], emailsAvulsos: [...x.emailsAvulsos, membro.email], nomes: { ...x.nomes, [membro.email]: membro.nome } }));
        setAceito(true);
    };

    return (
        <PaginaPublica titulo="Convite para a equipe" texto={`${c.nome} chamou você para vender junto. Digite o e-mail que recebeu o convite. Você vai ver só o que é das suas vendas.`}>
            <form
                noValidate
                className="flex flex-col gap-4"
                onSubmit={(e) => {
                    e.preventDefault();
                    aceitar();
                }}
            >
                <Input
                    label="E-mail"
                    type="email"
                    autoComplete="email"
                    isRequired
                    value={email}
                    onChange={(v) => {
                        setEmail(v);
                        setErro("");
                    }}
                    isInvalid={!!erro}
                    hint={erro || undefined}
                />
                <Button type="submit" size="lg" className="w-full">
                    Entrar na equipe
                </Button>
            </form>
        </PaginaPublica>
    );
}
