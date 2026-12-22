import { useState } from "react";
import { useParams, useSearchParams } from "react-router";
import { CheckCircle } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { RadioButton, RadioGroup } from "@/components/base/radio-buttons/radio-buttons";
import { Select } from "@/components/base/select/select";
import { useBanco, useColecao } from "@/plataforma";
import { categoriaDoEvento, tagsDoEvento } from "@/plataforma/categorias";
import { organizacaoDoEvento } from "@/plataforma/regras";
import { EscolhaDeInteresses, type OpcaoDeInteresse } from "../components/interesses";
import { PaginaPublica } from "../components/pagina-publica";
import { EMAIL, EscolhaDeCategorias } from "../components/modais-da-base";
import { mudarBase, mudarComissario, nomesDasCategorias, nomesDosGeneros, novoComissario, OPCOES_DE_GENERO, temGenero, useBaseDeComissarios, type Interesse } from "../data/base";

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
    const [d, setD] = useState({ nome: "", email: "", telefone: "", cidade: "", grupo: "", equipe: "", canais: "", categorias: [] as string[], generos: [] as string[] });
    const [interesses, setInteresses] = useState<Interesse[] | null>(null);
    const campo = (k: keyof typeof d) => (v: unknown) => setD((x) => ({ ...x, [k]: v }));
    const [tentou, setTentou] = useState(false);
    const [enviado, setEnviado] = useState<string | null>(null);

    // Link de um evento (?evento=id) oferece também o evento, a categoria e o gênero dele.
    const eventoId = useSearchParams()[0].get("evento");
    const evento = useColecao("eventos").find((e) => e.id === eventoId && organizacaoDoEvento(e) === organizacaoId && !e.fechadoANovosComissarios);
    const categoriaDoLink = evento ? categoriaDoEvento(evento) : undefined;
    const generosDoLink = evento ? tagsDoEvento(evento).filter((id) => OPCOES_DE_GENERO.some((o) => o.id === id)) : [];
    const categorias = evento ? (categoriaDoLink ? [categoriaDoLink] : []) : d.categorias;
    const generos = evento ? generosDoLink : temGenero(d.categorias) ? d.generos : [];
    const opcoes: OpcaoDeInteresse[] = [
        ...(evento ? [{ id: "evento" as const, label: `Este evento: ${evento.nome}` }] : []),
        ...(categorias.length ? [{ id: "categoria" as const, label: `Eventos de ${nomesDasCategorias(categorias).join(" e ")}` }] : []),
        ...(generos.length ? [{ id: "genero" as const, label: `Eventos de ${nomesDosGeneros(generos).join(" e ")}` }] : []),
        { id: "produtora", label: `Todos os eventos da ${org?.nome}` },
        { id: "ingresse", label: "Eventos de toda a Ingresse", hint: "Você autoriza a Ingresse a usar seus dados para oferecer eventos de outras produtoras." },
    ];
    const escolhidos = (interesses ?? (evento ? ["evento" as const] : [])).filter((i) => opcoes.some((o) => o.id === i));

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
                ? "Você já está nesta equipe ou já pediu para entrar."
                : undefined,
        telefone: caminho === "novo" && d.telefone.replace(/\D/g, "").length < 10 ? "Informe o WhatsApp com DDD." : undefined,
        grupo: caminho === "entrar" && !grupo ? "Escolha uma equipe." : undefined,
    };

    const enviar = () => {
        if (Object.values(erros).some(Boolean)) return setTentou(true);
        if (caminho === "entrar" && grupo) {
            mudarComissario(grupo, base, { membros: [...grupo.membros, { email, nome: d.nome.trim(), status: "pediu-entrada", desde: new Date().toISOString() }] });
            return setEnviado(`Seu pedido foi para o admin de ${grupo.nome}. Você começa a vender quando o pedido for aprovado.`);
        }
        const novo = novoComissario(organizacaoId, {
            nome: d.equipe.trim() || d.nome.trim(),
            tipo: d.equipe.trim() ? "organizacao" : "individual",
            status: "pendente",
            origem: "inscricao",
            responsavel: { nome: d.nome.trim(), email, telefone: d.telefone.trim() || undefined },
            cidade: d.cidade.trim() || undefined,
            canais: d.canais.trim() ? [d.canais.trim()] : [],
            // O interesse na categoria ou no gênero do evento entra no cadastro, para a base filtrar.
            categorias: [...new Set([...d.categorias, ...(escolhidos.includes("categoria") || escolhidos.includes("genero") ? categorias : [])])],
            generos: [...new Set([...(temGenero(d.categorias) ? d.generos : []), ...(escolhidos.includes("genero") ? generos : [])])],
            interesses: escolhidos,
            eventoDeInteresse: escolhidos.includes("evento") ? evento?.id : undefined,
            consentiuIngresse: escolhidos.includes("ingresse") || undefined,
            comoChegou: "Link de inscrição",
            criadoEm: new Date().toISOString(),
        });
        // Quem foi reprovado pode tentar de novo: o pedido novo substitui o antigo.
        mudarBase(organizacaoId, base, (l) => [novo, ...l.filter((c) => c.id !== novo.id)]);
        setEnviado(`${org?.nome} vai analisar sua inscrição.`);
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
        <PaginaPublica titulo={evento ? `Venda ingressos para ${evento.nome}` : `Venda ingressos com a ${org.nome}`} texto="Comissário é quem vende ingressos de um evento e ganha por ingresso vendido. Vale para promoter, influenciador, vendedor, agência, atlética ou qualquer pessoa que leve gente para o evento.">
            <dl className="flex flex-col gap-4 rounded-2xl bg-secondary p-5">
                {[
                    [evento ? "Neste evento" : "Em cada evento", "Comissão por ingresso vendido, com link e cupom seus. Cortesia e desconto para quem compra, quando a produtora oferecer."],
                    [`Com a ${org.nome}`, "Um cadastro só: a produtora pode convidar você para os próximos eventos."],
                    ["Na Ingresse", "Suas vendas e o que há para receber aparecem no celular, reunindo as produtoras com que você vende."],
                ].map(([titulo, texto]) => (
                    <div key={titulo} className="flex flex-col gap-0.5">
                        <dt className="text-sm font-semibold text-primary">{titulo}</dt>
                        <dd className="text-sm text-tertiary">{texto}</dd>
                    </div>
                ))}
            </dl>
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
                    <RadioButton value="novo" label="Vender como comissário" hint="Por conta própria, com uma equipe ou como agência." />
                    <RadioButton value="entrar" label="Entrar numa equipe" hint="O admin da equipe aprova." isDisabled={grupos.length === 0} />
                </RadioGroup>
                {caminho === "entrar" && (
                    <Select label="Equipe" isRequired placeholder="Escolha a equipe" selectedKey={d.grupo || null} onSelectionChange={(k) => campo("grupo")(String(k))} items={grupos.map((g) => ({ id: g.id, label: g.nome }))} {...erro("grupo")}>
                        {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                    </Select>
                )}
                <Input label="Seu nome" isRequired autoComplete="name" value={d.nome} onChange={campo("nome")} {...erro("nome")} />
                <Input label="E-mail" type="email" inputMode="email" autoComplete="email" isRequired value={d.email} onChange={campo("email")} {...erro("email")} />
                {caminho === "novo" && (
                    <>
                        <Input label="WhatsApp" type="tel" autoComplete="tel" isRequired value={d.telefone} onChange={campo("telefone")} isInvalid={tentou && !!erros.telefone} hint={tentou && erros.telefone ? erros.telefone : "É por ele que chegam o convite, o link de venda e os comunicados."} />
                        <Input label="Cidade" value={d.cidade} onChange={campo("cidade")} />
                        <Input label="Nome da equipe" hint="Ou da agência. Deixe em branco se você vende sozinho." value={d.equipe} onChange={campo("equipe")} />
                        <Input label="Onde você divulga" placeholder="Ex.: WhatsApp e Instagram" value={d.canais} onChange={campo("canais")} />
                        <EscolhaDeCategorias categorias={d.categorias} generos={d.generos} onCategorias={campo("categorias")} onGeneros={campo("generos")} />
                        <EscolhaDeInteresses opcoes={opcoes} valor={escolhidos} onChange={setInteresses} />
                    </>
                )}
                <Button type="submit" size="lg" className="w-full">
                    Enviar pedido
                </Button>
            </form>
        </PaginaPublica>
    );
}
