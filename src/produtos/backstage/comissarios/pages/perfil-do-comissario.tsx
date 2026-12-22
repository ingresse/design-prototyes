import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { Button } from "@/components/base/buttons/button";
import { TextArea } from "@/components/base/textarea/textarea";
import { BackstageLayout } from "../../components/Backstage";
import { CabecalhoDaPagina } from "../../components/cabecalho-da-pagina";
import { CabecalhoDaTabela, CarregandoTabela, CartaoDaTabela, Celula, LinhaDaTabela, TituloDaLinha } from "../../components/tabela";
import { setEventoAtual } from "../../eventos/data/eventos";
import { moeda, numero, plural } from "../components/comuns";
import type { VendaAtribuida } from "../data/comissarios";
import { textoComissao } from "../components/comuns";
import { CampoDeEquipe, ModalDeCondicoes, ModalEditarPreferencias } from "../components/modais-da-base";
import { BASE_DE_COMISSARIOS, contaNaMeta, mudarComissario, nomesDasCategorias, ROTULO_PAGAMENTO, nomesDosGeneros, ROTULO_ORIGEM, temGenero, textoDosInteresses, useBaseComHistorico, type ComissarioComHistorico, type ComissarioDaBase } from "../data/base";

/* ------------------------------------------------------------------ */
/*  Perfil do comissário na base (BAS-10 a BAS-14)                     */
/* ------------------------------------------------------------------ */

const voltar = { rotulo: "Comissários", href: BASE_DE_COMISSARIOS };

export function PerfilDoComissario() {
    const { comissarioId } = useParams();
    const { carregando, organizacao, base, lista, estado } = useBaseComHistorico();
    const c = lista.find((x) => x.id === comissarioId);
    return (
        <BackstageLayout activeProducer="comissarios" showEventContext={false}>
            <div className="flex min-w-0 flex-1 flex-col gap-6">
                {carregando ? (
                    <>
                        <CabecalhoDaPagina voltar={voltar} titulo="Comissário" />
                        <CarregandoTabela linhas={3} rotulo="Carregando comissário" />
                    </>
                ) : !c ? (
                    <CabecalhoDaPagina voltar={voltar} titulo="Comissário não encontrado" subtitulo="Ele pode ser da base de outra organização." />
                ) : (
                    <Perfil key={c.id} c={c} base={base} vendas={estado.vendas} organizacao={organizacao?.nome ?? ""} eventos={organizacao?.eventos ?? []} />
                )}
            </div>
        </BackstageLayout>
    );
}

const Cartao = ({ titulo, children }: { titulo: string; children: React.ReactNode }) => (
    <section className="flex flex-col gap-4 rounded-2xl bg-primary p-5 ring-1 ring-secondary md:p-6">
        <h2 className="text-lg font-semibold text-primary">{titulo}</h2>
        {children}
    </section>
);

function Perfil({ c, base, vendas, organizacao, eventos }: { c: ComissarioComHistorico; base: ComissarioDaBase[]; vendas: VendaAtribuida[]; organizacao: string; eventos: { id: string; nome: string }[] }) {
    const navigate = useNavigate();
    const [editando, setEditando] = useState(false);
    const [combinando, setCombinando] = useState(false);
    const [anotacao, setAnotacao] = useState(c.anotacao ?? "");
    const salvar = (dados: Partial<ComissarioDaBase>, aviso: string) => {
        // O histórico é calculado: não volta para a base.
        mudarComissario(c, base, dados);
        toast.success(aviso);
    };
    const equipe = c.membros.filter((m) => m.status === "ativo");
    const grupos = new Set(c.historico.map((h) => h.grupo.id));
    const doComissario = vendas.filter((v) => grupos.has(v.comissarioId) && contaNaMeta(v));
    // Ingressos de cada pessoa somando os eventos; quem não vendeu aparece também (BAS-13).
    const vendidosPor = (nome: string) => doComissario.filter((v) => v.vendedor === nome).reduce((s, v) => s + v.quantidade, 0);
    const dados: Array<[string, string | undefined]> = [
        ["Nome", c.responsavel.nome],
        ["Nome de apresentação", c.nome],
        ["E-mail", c.responsavel.email],
        ["WhatsApp", c.responsavel.telefone],
        ["Documento para nota fiscal", c.documento],
        ["Cidade", c.cidade],
        ["Canais de divulgação", c.canais.join(", ")],
        ["Como chegou", c.comoChegou ?? ROTULO_ORIGEM[c.origem]],
        ["Ingresse pode usar os dados", c.consentiuIngresse === undefined ? "Ainda não respondeu" : c.consentiuIngresse ? "Aceitou" : "Não aceitou"],
    ];

    return (
        <>
            <CabecalhoDaPagina
                voltar={voltar}
                titulo={c.nome}
                subtitulo={`${plural(c.historico.length, "evento", "eventos")}, ${moeda(c.receita)} vendidos (${plural(c.vendidos, "ingresso", "ingressos")}), ${plural(c.cancelados, "cancelado", "cancelados")}`}
            />

            <Cartao titulo="Eventos">
                {c.historico.length === 0 ? (
                    <p className="text-sm text-tertiary">Ainda não vendeu nenhum evento. Para incluir, abra o evento em Equipe e comissários e escolha da base.</p>
                ) : (
                    <CartaoDaTabela>
                        <CabecalhoDaTabela>
                            <span className="min-w-0 flex-1">Evento</span>
                            <span className="w-28 text-right">Vendido</span>
                            <span className="w-28 text-right">Comissão</span>
                            <span className="w-28 text-right">A repassar</span>
                        </CabecalhoDaTabela>
                        <ul className="flex flex-col divide-y divide-secondary">
                            {c.historico.map((h) => (
                                <LinhaDaTabela key={h.grupo.id} className="flex-col @min-[44rem]:flex-row">
                                    <TituloDaLinha
                                        className="w-full"
                                        titulo={
                                            <Button
                                                color="link-color"
                                                size="sm"
                                                onClick={() => {
                                                    setEventoAtual(h.eventoId);
                                                    navigate(`/backstage/evento/equipe/${h.grupo.id}?aba=pedidos`);
                                                }}
                                            >
                                                {h.evento}
                                            </Button>
                                        }
                                        apoio={h.grupo.nome}
                                    />
                                    <Celula rotulo="Vendido" numero className="@min-[44rem]:w-28">
                                        {moeda(h.t.receita)}
                                    </Celula>
                                    <Celula rotulo="Comissão" numero className="@min-[44rem]:w-28">
                                        {moeda(h.t.comissao)}
                                    </Celula>
                                    <Celula rotulo="A repassar" numero className="@min-[44rem]:w-28">
                                        {moeda(h.t.aRepassar)}
                                    </Celula>
                                </LinhaDaTabela>
                            ))}
                        </ul>
                    </CartaoDaTabela>
                )}
            </Cartao>

            <Cartao titulo="Dados">
                <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {dados.map(([rotulo, valor]) => (
                        <div key={rotulo} className="min-w-0">
                            <dt className="text-sm text-tertiary">{rotulo}</dt>
                            <dd className="text-sm font-medium break-words text-primary">{valor || "Não informado"}</dd>
                        </div>
                    ))}
                </dl>
            </Cartao>

            <Cartao titulo="O que vende">
                <dl className="grid gap-4 sm:grid-cols-2">
                    {[
                        ["Categorias de evento", nomesDasCategorias(c.categorias).join(", ")],
                        ...(temGenero(c.categorias) ? [["Gênero musical", nomesDosGeneros(c.generos).join(", ")]] : []),
                        ["Quer vender", textoDosInteresses(c, organizacao, eventos.find((e) => e.id === c.eventoDeInteresse)?.nome).join(", ")],
                    ].map(([rotulo, valor]) => (
                        <div key={rotulo} className="min-w-0">
                            <dt className="text-sm text-tertiary">{rotulo}</dt>
                            <dd className="text-sm font-medium break-words text-primary">{valor || "Não informado"}</dd>
                        </div>
                    ))}
                </dl>
                <Button size="md" color="secondary" className="self-start" onClick={() => setEditando(true)}>
                    Editar
                </Button>
            </Cartao>
            {editando && <ModalEditarPreferencias comissario={c} base={base} organizacao={organizacao} eventos={eventos} onFechar={() => setEditando(false)} />}

            <Cartao titulo="Condições">
                <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {[
                        ["Comissão", c.acordo?.condicoes ? textoComissao(c.acordo.condicoes) : undefined],
                        ["Formas de pagamento", c.acordo?.pagamento.map((f) => ROTULO_PAGAMENTO[f]).join(", ")],
                        ["Contrato", c.acordo?.contrato],
                        ["Taxas e combinações", c.acordo?.taxas],
                    ].map(([rotulo, valor]) => (
                        <div key={rotulo} className="min-w-0">
                            <dt className="text-sm text-tertiary">{rotulo}</dt>
                            <dd className="text-sm font-medium break-words text-primary">{valor || "A combinar"}</dd>
                        </div>
                    ))}
                </dl>
                <p className="text-sm text-tertiary">Vêm preenchidas quando você inclui a pessoa num evento, e dá para ajustar lá. Metas são definidas por evento.</p>
                <Button size="md" color="secondary" className="self-start" onClick={() => setCombinando(true)}>
                    Editar condições
                </Button>
                <CampoDeEquipe
                    tipo={c.tipo}
                    onTipo={(tipo) => {
                        if (tipo === "individual" && equipe.length > 0) return void toast.error(`Peça para ${c.nome} tirar a equipe antes. São ${plural(equipe.length, "membro", "membros")}.`);
                        salvar({ tipo }, tipo === "organizacao" ? "Equipe liberada." : "Equipe desligada.");
                    }}
                />
            </Cartao>
            {combinando && <ModalDeCondicoes comissario={c} base={base} onFechar={() => setCombinando(false)} />}

            {c.tipo === "organizacao" && (
                <Cartao titulo={`Equipe (${numero(equipe.length + 1)})`}>
                    <p className="text-sm text-tertiary">O admin convida e aprova quem entra na equipe. Você acompanha.</p>
                    <ul className="flex flex-col divide-y divide-secondary">
                        {[{ email: c.responsavel.email, nome: c.responsavel.nome, papel: "Admin" }, ...equipe.map((m) => ({ ...m, papel: "Membro" }))].map((m) => (
                            <li key={m.email} className="flex items-center justify-between gap-3 py-2.5">
                                <TituloDaLinha titulo={m.nome} apoio={m.email} />
                                <span className="shrink-0 text-right text-sm">
                                    <span className="block font-medium text-primary tabular-nums">{vendidosPor(m.nome) ? plural(vendidosPor(m.nome), "ingresso", "ingressos") : "Nenhuma venda"}</span>
                                    <span className="text-tertiary">{m.papel}</span>
                                </span>
                            </li>
                        ))}
                    </ul>
                </Cartao>
            )}

            <Cartao titulo="Anotação">
                <TextArea aria-label="Anotação sobre o comissário" hint="Só a sua organização vê. O comissário e a Ingresse não têm acesso." rows={3} value={anotacao} onChange={setAnotacao} />
                <Button size="md" color="secondary" className="self-start" isDisabled={anotacao === (c.anotacao ?? "")} onClick={() => salvar({ anotacao: anotacao.trim() || undefined }, "Anotação salva.")}>
                    Salvar anotação
                </Button>
            </Cartao>
        </>
    );
}
