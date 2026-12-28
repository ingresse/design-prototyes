import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { CheckCircle } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import { useBanco, useColecao } from "@/plataforma";
import { organizacaoDoEvento } from "@/plataforma/regras";
import { comProposta, DICA_CONTAGEM, DICA_PAGAMENTO, temMeta, temVendaNoGrupo, termosDoGrupo, textoDasMetas, grupoDoComissario, mudarComissario, useBaseDeComissarios } from "@/plataforma/base-de-comissarios";
import { toast } from "sonner";
import { linhasDaProposta, ListaDeMudancas, mudancasDaProposta } from "../components/proposta";
import { alterarGrupo, normalizarCodigo, semear, useEstadoComissarios } from "@/plataforma/comissarios";
import { codigosEmUso, type GrupoEquipe } from "@/plataforma/equipe";
import { ModalDeConfirmacao } from "../../components/modal-de-confirmacao";
import { ganhoEstimado, loteAberto, momentoDoEvento } from "../data/potencial";
import { moeda, textoComissao, textoDesconto } from "../components/comuns";
import { PaginaPublica } from "../components/pagina-publica";

/* ------------------------------------------------------------------ */
/*  Convite do comissário para um evento (BAS-30 a BAS-33). O          */
/*  consentimento para a Ingresse é separado, opcional e não trava.    */
/* ------------------------------------------------------------------ */

export function ConviteDoComissario() {
    const { grupoId } = useParams();
    const estado = useEstadoComissarios();
    const grupo = estado.grupos.find((g) => g.id === grupoId);
    const eventos = useColecao("eventos");
    const { modo } = useBanco();
    // Quem abre o link sem nunca ter entrado no protótipo: semeia os exemplos da produtora do evento.
    useEffect(() => {
        const evento = eventos.find((e) => grupoId?.startsWith(`${e.id}-grp-`));
        if (grupo || !evento || modo === "carregando") return;
        const orgId = organizacaoDoEvento(evento);
        semear(orgId, eventos.filter((e) => organizacaoDoEvento(e) === orgId));
    }, [grupo, grupoId, eventos, modo]);
    if (estado.carregando) return <PaginaPublica carregando titulo="Carregando" />;
    if (!grupo?.comissarioId) return <PaginaPublica titulo="Convite não encontrado" texto="Ele pode ter sido cancelado. Fale com quem organiza o evento." />;
    return grupo.trocaDeProposta && grupo.ativo ? <NovaProposta grupo={grupo} /> : <Convite grupo={grupo} />;
}

/** A mesma página do convite, quando a produtora troca a proposta de quem já vende (BAS-71). */
function NovaProposta({ grupo }: { grupo: GrupoEquipe }) {
    const organizacoes = useColecao("organizacoes");
    const eventos = useColecao("eventos");
    const troca = grupo.trocaDeProposta!;
    const org = organizacoes.find((o) => o.id === grupo.organizacaoId)?.nome ?? "O organizador";
    const evento = eventos.find((e) => e.id === grupo.eventoId)?.nome ?? "o evento";
    const [recusando, setRecusando] = useState(false);
    const situacao = troca.pausarVendas ? "Suas vendas neste evento estão pausadas e voltam quando você aceitar." : "Até você aceitar, vale a proposta atual.";

    if (troca.recusadaEm)
        return (
            <PaginaPublica titulo="Você recusou a nova proposta" texto={troca.pausarVendas ? `Suas vendas em ${evento} seguem pausadas. Fale com ${org}.` : `Em ${evento}, continua valendo a proposta anterior.`}>
                <Button size="lg" href="/backstage-old/freepass/eventos">
                    Ver meus eventos
                </Button>
            </PaginaPublica>
        );
    return (
        <PaginaPublica titulo={`${org} mudou sua proposta`} texto={`Veja o que muda em ${evento}. ${situacao}`}>
            <div className="rounded-2xl p-4 ring-1 ring-secondary">
                <ListaDeMudancas mudancas={mudancasDaProposta(termosDoGrupo(grupo), troca.termos)} />
            </div>
            <p className="text-sm text-tertiary">As vendas que você já fez mantêm as condições da época.</p>
            <Button
                size="lg"
                className="w-full"
                onClick={() => {
                    alterarGrupo(grupo.id, (g) => comProposta(g, troca.termos, troca.proposta));
                    toast.success("Nova proposta aceita.");
                }}
            >
                Aceitar nova proposta
            </Button>
            <Button size="lg" color="tertiary" className="w-full" onClick={() => setRecusando(true)}>
                Recusar
            </Button>
            <ModalDeConfirmacao
                aberto={recusando}
                titulo="Recusar a nova proposta?"
                descricao={troca.pausarVendas ? `Suas vendas em ${evento} seguem pausadas. ${org} vê que você recusou.` : `Continua valendo a proposta atual. ${org} vê que você recusou.`}
                confirmar="Recusar proposta"
                destrutiva
                onConfirmar={() => {
                    alterarGrupo(grupo.id, (g) => ({ ...g, trocaDeProposta: { ...troca, recusadaEm: new Date().toISOString() } }));
                    setRecusando(false);
                }}
                onFechar={() => setRecusando(false)}
            />
        </PaginaPublica>
    );
}

function Convite({ grupo }: { grupo: GrupoEquipe }) {
    const organizacoes = useColecao("organizacoes");
    const eventos = useColecao("eventos");
    const base = useBaseDeComissarios(grupo.organizacaoId);
    const org = organizacoes.find((o) => o.id === grupo.organizacaoId)?.nome ?? "O organizador";
    const doc = eventos.find((e) => e.id === grupo.eventoId);
    const evento = doc?.nome ?? "o evento";
    const lote = loteAberto(doc);
    const exigeNota = !!organizacoes.find((o) => o.id === grupo.organizacaoId)?.comissariosExigemNota;
    const naBase = base.find((c) => grupoDoComissario(grupo, c));
    const responsavel = grupo.responsavel ?? grupo.operadores[0];

    const [nome, setNome] = useState(grupo.nomes?.[responsavel] ?? "");
    const [telefone, setTelefone] = useState(naBase?.responsavel.telefone ?? "");
    const [cidade, setCidade] = useState(naBase?.cidade ?? "");
    const [documento, setDocumento] = useState(naBase?.documento ?? "");
    const [consente, setConsente] = useState(naBase?.consentiuIngresse ?? false);
    const [tentou, setTentou] = useState(false);
    const [recusando, setRecusando] = useState(false);
    const estado = useEstadoComissarios();
    const [codigo, setCodigo] = useState(grupo.codigo ?? "");
    // Quem já vendeu fica com o código: mudar quebraria o link divulgado (BAS-79).
    const codigoFixo = !!grupo.codigoTravado || temVendaNoGrupo(estado.vendas, grupo);
    const erroDoCodigo = codigoFixo
        ? undefined
        : codigo.length < 3
          ? "Use de 3 a 20 letras ou números."
          : codigosEmUso(estado.grupos, grupo.eventoId, { grupoId: grupo.id }).has(codigo)
            ? `${codigo} já é usado neste evento. Escolha outro.`
            : undefined;

    const aceitar = () => {
        if (erroDoCodigo || !nome.trim() || telefone.replace(/\D/g, "").length < 10 || (exigeNota && documento.replace(/\D/g, "").length < 11)) return setTentou(true);
        alterarGrupo(grupo.id, (g) => ({ ...g, conviteAceitoEm: new Date().toISOString(), codigo: codigoFixo ? g.codigo : codigo, codigoTravado: true, nomes: { ...g.nomes, [responsavel]: nome.trim() } }));
        if (naBase)
            mudarComissario(naBase, base, {
                responsavel: { ...naBase.responsavel, nome: nome.trim(), telefone: telefone.trim() || undefined },
                cidade: cidade.trim() || undefined,
                documento: documento.trim() || undefined,
                consentiuIngresse: consente,
            });
    };

    if (!grupo.ativo) return <PaginaPublica titulo="Convite encerrado" texto={`Você não está vendendo ${evento}. Se mudar de ideia, fale com ${org}.`} />;
    if (grupo.conviteAceitoEm)
        return (
            <PaginaPublica titulo="Convite aceito" texto={`Você já pode vender ${evento}. Seu código é ${grupo.codigo} e não muda mais.`}>
                <CheckCircle className="size-10 text-fg-success-primary" aria-hidden="true" />
                <Button size="lg" href="/backstage-old/freepass/eventos">
                    Ver meus eventos
                </Button>
            </PaginaPublica>
        );

    const c = grupo.condicoes;
    const termos: Array<[string, string]> = [
        ["Comissão", c ? textoComissao(c) : "A combinar"],
        ["Desconto para quem compra", c ? textoDesconto(c) : "Sem desconto"],
        ["Metas", temMeta(grupo.metas) ? `${textoDasMetas(grupo.metas)}. ${DICA_CONTAGEM[grupo.metas.contagem]}` : textoDasMetas(grupo.metas)],
        // Só as próprias condições, sem o nome do modelo (BAS-63).
        ...(grupo.proposta ? linhasDaProposta(termosDoGrupo(grupo)).filter(([r]) => ["Comissão por setor", "Desconto por setor", "O que conta para a comissão", "Formas de pagamento", "Contrato", "Taxas e combinações"].includes(r)) : []),
        ["Se a proposta mudar", (grupo.aceiteObrigatorio ?? true) ? "Você precisa aceitar a mudança" : "A mudança vale sem o seu aceite"],
        ["Nota fiscal", exigeNota ? "Exigida antes de vender" : "Não é exigida"],
    ];
    const formas = grupo.pagamento ?? [];

    return (
        <PaginaPublica titulo={`${org} convidou você`} texto={`Venda ${evento}${grupo.nome === nome ? "" : ` como ${grupo.nome}`}.`}>
            <div className="overflow-hidden rounded-2xl ring-1 ring-secondary">
                {doc?.capa && <img src={doc.capa} alt="" className="h-44 w-full object-cover" />}
                <div className="flex flex-col gap-1 p-4">
                    <p className="text-sm font-semibold text-brand-secondary">{momentoDoEvento(doc?.sessoes?.[0]?.inicio)}</p>
                    <p className="text-lg font-semibold text-primary">{evento}</p>
                    {doc?.local && <p className="text-sm text-tertiary">{doc.local}</p>}
                    {lote && (
                        <p className="text-sm text-secondary">
                            {lote.lote} aberto: {lote.ingresso} a {moeda(lote.preco)}
                        </p>
                    )}
                </div>
                {lote && ganhoEstimado(c, lote.preco, 20) !== undefined && (
                    <div className="border-t border-secondary bg-secondary p-4">
                        <p className="text-sm text-tertiary">Vendendo 20 ingressos neste lote</p>
                        <p className="text-display-xs font-semibold text-primary tabular-nums">{moeda(ganhoEstimado(c, lote.preco, 20)!)}</p>
                        <p className="text-sm text-tertiary">Estimativa pela comissão atual. Não é garantia de venda.</p>
                    </div>
                )}
            </div>
            <dl className="flex flex-col divide-y divide-secondary rounded-2xl ring-1 ring-secondary">
                {termos.map(([rotulo, valor]) => (
                    <div key={rotulo} className="flex flex-col gap-0.5 px-4 py-3">
                        <dt className="text-sm text-tertiary">{rotulo}</dt>
                        <dd className="text-sm font-medium text-primary">{valor}</dd>
                        {rotulo === "Formas de pagamento" && formas.map((f) => <dd key={f} className="text-sm text-tertiary">{DICA_PAGAMENTO[f]}</dd>)}
                    </div>
                ))}
            </dl>
            <form
                noValidate
                className="flex flex-col gap-4"
                onSubmit={(e) => {
                    e.preventDefault();
                    aceitar();
                }}
            >
                <Input
                    label="Seu código"
                    isRequired
                    isDisabled={codigoFixo}
                    value={codigo}
                    onChange={(v) => setCodigo(normalizarCodigo(v))}
                    isInvalid={!!erroDoCodigo}
                    hint={codigoFixo ? "Você já vendeu com este código, por isso ele não muda." : (erroDoCodigo ?? "Vira o seu link e o seu cupom. Depois do aceite, não muda.")}
                />
                <Input label="Seu nome" isRequired autoComplete="name" value={nome} onChange={setNome} isInvalid={tentou && !nome.trim()} hint={tentou && !nome.trim() ? "Informe seu nome." : undefined} />
                <Input label="WhatsApp" type="tel" autoComplete="tel" isRequired value={telefone} onChange={setTelefone} isInvalid={tentou && telefone.replace(/\D/g, "").length < 10} hint={tentou && telefone.replace(/\D/g, "").length < 10 ? "Informe o WhatsApp com DDD." : "Por ele chegam o link de venda e os comunicados."} />
                {exigeNota && (
                    <Input label="CPF ou CNPJ de quem emite a nota" inputMode="numeric" isRequired value={documento} onChange={setDocumento} isInvalid={tentou && documento.replace(/\D/g, "").length < 11} hint={tentou && documento.replace(/\D/g, "").length < 11 ? "Informe o CPF ou o CNPJ." : `${org} exige nota fiscal para você vender.`} />
                )}
                <Input label="Cidade" value={cidade} onChange={setCidade} />
                <p className="text-sm text-tertiary">{org} vê seu cadastro e suas vendas nos eventos dele. Você vê só o que é das suas vendas.</p>
                <Checkbox
                    label="Quero que a Ingresse me conheça (opcional)"
                    hint="A Ingresse pode usar seu perfil e suas vendas para convidar você para outras ações. Se não marcar, sua venda não muda."
                    isSelected={consente}
                    onChange={setConsente}
                />
                <Button type="submit" size="lg" className="w-full">
                    Aceitar convite
                </Button>
                <Button size="lg" color="tertiary" className="w-full" onClick={() => setRecusando(true)}>
                    Recusar
                </Button>
            </form>
            <ModalDeConfirmacao
                aberto={recusando}
                titulo="Recusar o convite?"
                descricao={`Seu link e o cupom de ${evento} deixam de valer. ${org} vê que você recusou.`}
                confirmar="Recusar convite"
                destrutiva
                onConfirmar={() => {
                    alterarGrupo(grupo.id, (g) => ({ ...g, ativo: false }));
                    setRecusando(false);
                }}
                onFechar={() => setRecusando(false)}
            />
        </PaginaPublica>
    );
}
