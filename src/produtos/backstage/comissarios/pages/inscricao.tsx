import { useState } from "react";
import { useParams } from "react-router";
import { CheckCircle } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { RadioButton, RadioGroup } from "@/components/base/radio-buttons/radio-buttons";
import { Select } from "@/components/base/select/select";
import { useBanco, useColecao } from "@/plataforma";
import { PaginaPublica } from "../components/pagina-publica";
import { EMAIL, EscolhaDeTipos } from "../components/modais-da-base";
import { mudarBase, mudarComissario, novoComissario, useBaseDeComissarios } from "../data/base";

/* ------------------------------------------------------------------ */
/*  Link de inscrição (BAS-20 a BAS-23): público, no celular.          */
/*  Vira comissário (o produtor aprova) ou pede para entrar num grupo  */
/*  (o admin do grupo aprova).                                         */
/* ------------------------------------------------------------------ */

export function InscricaoDeComissario() {
    const { organizacaoId = "" } = useParams();
    const { modo } = useBanco();
    const organizacoes = useColecao("organizacoes");
    const org = organizacoes.find((o) => o.id === organizacaoId);
    const base = useBaseDeComissarios(organizacaoId);
    const grupos = base.filter((c) => c.status === "aprovado" && c.tipo === "organizacao");

    const [caminho, setCaminho] = useState<"novo" | "entrar">("novo");
    const [d, setD] = useState({ nome: "", email: "", telefone: "", cidade: "", grupo: "", equipe: "", canais: "", tipos: [] as string[] });
    const campo = (k: keyof typeof d) => (v: unknown) => setD((x) => ({ ...x, [k]: v }));
    const [tentou, setTentou] = useState(false);
    const [enviado, setEnviado] = useState<string | null>(null);

    const email = d.email.trim().toLowerCase();
    const grupo = grupos.find((g) => g.id === d.grupo);
    const jaNaBase = base.find((c) => c.responsavel.email.toLowerCase() === email && c.status !== "reprovado");
    const jaNoGrupo = !!grupo && (grupo.responsavel.email.toLowerCase() === email || grupo.membros.some((m) => m.email.toLowerCase() === email));
    const erros = {
        nome: !d.nome.trim() ? "Informe seu nome." : undefined,
        email: !EMAIL.test(email)
            ? "Informe um e-mail válido."
            : caminho === "novo" && jaNaBase
              ? "Este e-mail já tem cadastro com este organizador."
              : caminho === "entrar" && jaNoGrupo
                ? "Você já está neste grupo ou já pediu para entrar."
                : undefined,
        grupo: caminho === "entrar" && !grupo ? "Escolha um grupo." : undefined,
    };

    const enviar = () => {
        if (Object.values(erros).some(Boolean)) return setTentou(true);
        if (caminho === "entrar" && grupo) {
            mudarComissario(grupo, base, { membros: [...grupo.membros, { email, nome: d.nome.trim(), status: "pediu-entrada", desde: new Date().toISOString() }] });
            return setEnviado(`Seu pedido foi para o admin de ${grupo.nome}. Você começa a vender quando ele aprovar.`);
        }
        const novo = novoComissario(organizacaoId, {
            nome: d.equipe.trim() || d.nome.trim(),
            tipo: d.equipe.trim() ? "organizacao" : "individual",
            status: "pendente",
            origem: "inscricao",
            responsavel: { nome: d.nome.trim(), email, telefone: d.telefone.trim() || undefined },
            cidade: d.cidade.trim() || undefined,
            canais: d.canais.trim() ? [d.canais.trim()] : [],
            tiposDeEvento: d.tipos,
            comoChegou: "Link de inscrição",
            criadoEm: new Date().toISOString(),
        });
        // Quem foi reprovado pode tentar de novo: o pedido novo substitui o antigo.
        mudarBase(organizacaoId, base, (l) => [novo, ...l.filter((c) => c.id !== novo.id)]);
        setEnviado(`${org?.nome} vai analisar sua inscrição. A resposta chega no seu e-mail.`);
    };

    const erro = (k: keyof typeof erros) => ({ isInvalid: tentou && !!erros[k], hint: tentou ? erros[k] : undefined });

    if (modo === "carregando") return <PaginaPublica carregando titulo="Carregando" />;
    if (!org) return <PaginaPublica titulo="Link não encontrado" texto="Peça o link de novo a quem organiza o evento." />;
    if (enviado)
        return (
            <PaginaPublica titulo="Pedido enviado" texto={enviado}>
                <CheckCircle className="size-10 text-fg-success-primary" aria-hidden="true" />
            </PaginaPublica>
        );

    return (
        <PaginaPublica titulo={`Venda para ${org.nome}`} texto="Peça para ser comissário ou para entrar num grupo que já vende.">
            <form
                className="flex flex-col gap-5"
                noValidate
                onSubmit={(e) => {
                    e.preventDefault();
                    enviar();
                }}
            >
                <RadioGroup
                    aria-label="O que você quer fazer"
                    value={caminho}
                    onChange={(v) => {
                        setCaminho(v as "novo" | "entrar");
                        setTentou(false);
                    }}
                    className="gap-3"
                >
                    <RadioButton value="novo" label="Ser comissário" hint="Sozinho ou com a sua equipe." />
                    <RadioButton value="entrar" label="Entrar num grupo" hint="O admin do grupo aprova." isDisabled={grupos.length === 0} />
                </RadioGroup>
                {caminho === "entrar" && (
                    <Select label="Grupo" isRequired placeholder="Escolha o grupo" selectedKey={d.grupo || null} onSelectionChange={(k) => campo("grupo")(String(k))} items={grupos.map((g) => ({ id: g.id, label: g.nome }))} {...erro("grupo")}>
                        {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                    </Select>
                )}
                <Input label="Seu nome" isRequired autoComplete="name" value={d.nome} onChange={campo("nome")} {...erro("nome")} />
                <Input label="E-mail" type="email" inputMode="email" autoComplete="email" isRequired value={d.email} onChange={campo("email")} {...erro("email")} />
                {caminho === "novo" && (
                    <>
                        <Input label="Telefone" type="tel" autoComplete="tel" value={d.telefone} onChange={campo("telefone")} />
                        <Input label="Cidade" value={d.cidade} onChange={campo("cidade")} />
                        <Input label="Nome da equipe" hint="Deixe em branco se você vende sozinho." value={d.equipe} onChange={campo("equipe")} />
                        <Input label="Onde você divulga" placeholder="Ex.: WhatsApp e Instagram" value={d.canais} onChange={campo("canais")} />
                        <EscolhaDeTipos valor={d.tipos} onChange={campo("tipos")} />
                    </>
                )}
                <Button type="submit" size="lg" className="w-full">
                    Enviar pedido
                </Button>
            </form>
        </PaginaPublica>
    );
}
