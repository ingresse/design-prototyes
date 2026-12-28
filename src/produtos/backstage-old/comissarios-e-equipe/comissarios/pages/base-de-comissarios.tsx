import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";
import { ChevronRight, HelpCircle, Link01, Plus, SearchLg, Upload01, Users01 } from "@untitledui/icons";
import { TabList, Tabs } from "@/components/application/tabs/tabs";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { Select } from "@/components/base/select/select";
import { Toggle } from "@/components/base/toggle/toggle";
import { lerDoc, salvar, useColecao } from "@/plataforma";
import { CartoesDeExplicacao, ModalDeApresentacao, useExplicacoesFechadas } from "../components/apresentacao";
import { ModalDaRedeIngresse } from "../components/rede-ingresse";
import { PainelDeDev, useTelaVazia } from "../components/painel-dev";
import { VisaoPorEvento } from "../components/visao-por-evento";
import { BackstageLayout } from "../../components/Backstage";
import { SeloDeVisao } from "../../components/selo-de-visao";
import { CabecalhoDaPagina } from "../../components/cabecalho-da-pagina";
import { RodapeDePaginacao, usePaginacao } from "../../components/rodape-de-paginacao";
import { BarraDaLista, CabecalhoDaTabela, CarregandoTabela, CartaoDaTabela, Celula, LinhaDaTabela, SemResultados, TituloDaLinha, VazioDaTabela } from "../../components/tabela";
import { paraBusca } from "../../itens/components/escala";
import { moeda, numero, plural, textoComissao, textoDesconto } from "../components/comuns";
import { ModalDeModelo, ModalTrocarProposta, useGruposQueVendem } from "../components/proposta";
import { modeloPadrao, ROTULO_PAGAMENTO, textoDasMetas, useModelosDeProposta, useModelosTravados, type ModeloDeProposta } from "@/plataforma/base-de-comissarios";
import { ModalAdicionarComissario, ModalDecidirInscricao, ModalImportarPlanilha } from "../components/modais-da-base";
import { BASE_DE_COMISSARIOS, linkDeInscricao, ROTULO_ORIGEM, OPCOES_DE_CATEGORIA, ROTULO_TIPO, useBaseComHistorico, type ComissarioDaBase } from "../data/base";

/* ------------------------------------------------------------------ */
/*  Base de comissários da organização (BAS-01 a BAS-09)               */
/* ------------------------------------------------------------------ */

type Ordem = "vendas" | "menos" | "nome";
const ORDENS = [
    { id: "vendas", label: "Mais vendas" },
    { id: "menos", label: "Menos vendas" },
    { id: "nome", label: "Nome" },
];

export function BaseDeComissarios() {
    const navigate = useNavigate();
    const [params, setParams] = useSearchParams();
    const pedida = params.get("aba");
    const aba = pedida === "inscricoes" || pedida === "eventos" || pedida === "modelos" ? pedida : "base";
    /** Modelo aberto no modal; `"novo"` cria. */
    const [modeloAberto, setModeloAberto] = useState<ModeloDeProposta | "novo" | null>(null);
    const { carregando, organizacao, orgId, base, lista, estado } = useBaseComHistorico();
    const [busca, setBusca] = useState("");
    const organizacoes = useColecao("organizacoes");
    const modelos = useModelosDeProposta(orgId);
    const travados = useModelosTravados();
    /** Modelo recém-criado: oferece a troca a quem já vende (BAS-81). */
    const [trocarPara, setTrocarPara] = useState<string | null>(null);
    const vendendo = useGruposQueVendem(orgId);
    const [tipo, setTipo] = useState("todos");
    const [cidade, setCidade] = useState("todas");
    const [ordem, setOrdem] = useState<Ordem>("vendas");
    const [modal, setModal] = useState<"adicionar" | "importar" | null>(null);
    const [decidindo, setDecidindo] = useState<{ pedido: ComissarioDaBase; decisao: "aprovar" | "reprovar" } | null>(null);

    const { ocultos, simular } = useTelaVazia();
    const explicacoes = useExplicacoesFechadas();
    const visiveis = ocultos ? lista.filter((c) => !ocultos.has(c.id)) : lista;
    const modelosVisiveis = ocultos ? modelos.filter((m) => !ocultos.has(m.id)) : modelos;
    const org = organizacoes.find((o) => o.id === orgId);
    const [redeAberta, setRedeAberta] = useState(false);
    // Onboarding na primeira visita; depois só em "Como funciona" (BAS-89).
    const [apresentando, setApresentando] = useState(() => !localStorage.getItem("backstage-old:comissarios-apresentados"));
    const fecharApresentacao = () => {
        localStorage.setItem("backstage-old:comissarios-apresentados", "1");
        setApresentando(false);
    };

    const aprovados = visiveis.filter((c) => c.status === "aprovado");
    const pendentes = visiveis.filter((c) => c.status === "pendente");
    const cidades = useMemo(() => [...new Set(lista.map((c) => c.cidade).filter((c): c is string => !!c))].sort((a, b) => a.localeCompare(b, "pt-BR")), [lista]);

    const filtrados = useMemo(() => {
        const t = paraBusca(busca.trim());
        return aprovados
            .filter((c) => (tipo === "todos" || c.categorias.includes(tipo)) && (cidade === "todas" || c.cidade === cidade))
            .filter((c) => !t || paraBusca(`${c.nome} ${c.responsavel.nome} ${c.responsavel.email}`).includes(t))
            .sort((a, b) => (ordem === "nome" ? a.nome.localeCompare(b.nome, "pt-BR") : ordem === "menos" ? a.receita - b.receita : b.receita - a.receita));
    }, [aprovados, busca, tipo, cidade, ordem]);
    const paginacao = usePaginacao(filtrados, [busca, tipo, cidade, ordem]);

    const copiarLink = () => {
        navigator.clipboard?.writeText(linkDeInscricao(orgId)).catch(() => {});
        toast.success("Link de inscrição copiado.", { action: { label: "Abrir", onClick: () => window.open(linkDeInscricao(orgId), "_blank") } });
    };

    const seletor = (rotulo: string, valor: string, mudar: (v: string) => void, itens: Array<{ id: string; label: string }>) => (
        <div className="w-full sm:w-44">
            <Select size="sm" aria-label={rotulo} selectedKey={valor} onSelectionChange={(k) => k && mudar(String(k))} items={itens}>
                {(item) => (
                    <Select.Item id={item.id} selectionIndicator="none">
                        {item.label}
                    </Select.Item>
                )}
            </Select>
        </div>
    );

    return (
        <BackstageLayout activeProducer="comissarios" showEventContext={false}>
            <div className="flex min-w-0 flex-1 flex-col gap-6">
                <CabecalhoDaPagina
                    titulo="Comissários"
                    selo={<SeloDeVisao de="produtor" />}
                    subtitulo="Quem pode vender os seus eventos. Em cada evento, escolha quem vende em Equipe e comissários."
                    acoes={
                        <div className="flex flex-wrap gap-3">
                            <Button size="md" iconLeading={Plus} onClick={() => setModal("adicionar")}>
                                Adicionar comissário
                            </Button>
                            <Button size="md" color="secondary" iconLeading={Upload01} onClick={() => setModal("importar")}>
                                Importar planilha
                            </Button>
                            <Button size="md" color="secondary" iconLeading={Link01} onClick={copiarLink}>
                                Copiar link de inscrição
                            </Button>
                            <Button size="md" color="secondary" iconLeading={SearchLg} onClick={() => setRedeAberta(true)}>
                                Buscar comissários na Ingresse
                            </Button>
                            <Button size="md" color="link-gray" className="self-center" iconLeading={HelpCircle} onClick={() => setApresentando(true)}>
                                Como funciona
                            </Button>
                        </div>
                    }
                />

                <Tabs selectedKey={aba} onSelectionChange={(k) => setParams(k === "base" ? {} : { aba: String(k) }, { replace: true })}>
                    <TabList
                        type="underline"
                        size="sm"
                        aria-label="Base de comissários"
                        items={[
                            { id: "eventos", label: "Por evento" },
                            { id: "base", label: "Base", badge: aprovados.length || undefined },
                            { id: "inscricoes", label: "Inscrições", badge: pendentes.length || undefined },
                            { id: "modelos", label: "Modelos de proposta" },
                        ]}
                    />
                </Tabs>

                {carregando ? (
                    <CarregandoTabela linhas={5} rotulo="Carregando comissários" />
                ) : aba === "modelos" ? (
                    <div className="flex flex-col gap-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            {explicacoes.fechadas.includes("modelos") ? <span /> : <p className="max-w-2xl text-sm text-tertiary">Modelo de proposta é o acordo pronto que você oferece a quem vende: comissão, desconto, pagamento e metas. Escolha um ao incluir comissários num evento. Mudar o modelo não altera evento já aplicado.</p>}
                            <Button size="md" color="secondary" iconLeading={Plus} onClick={() => setModeloAberto("novo")}>
                                Criar modelo
                            </Button>
                        </div>
                        {modelosVisiveis.length === 0 ? (
                            <VazioDaTabela icone={Users01} titulo="Nenhum modelo ainda" texto="Crie o primeiro para aplicar nos seus eventos." acao={<Button size="md" iconLeading={Plus} onClick={() => setModeloAberto("novo")}>Criar modelo</Button>} />
                        ) : (
                            <CartaoDaTabela>
                                <ul className="flex flex-col divide-y divide-secondary">
                                    {modelosVisiveis.map((m) => (
                                        <LinhaDaTabela key={m.id} interativa className="p-0 md:px-0">
                                            <button type="button" onClick={() => setModeloAberto(m)} className="flex w-full cursor-pointer items-center gap-4 px-5 py-3 text-left outline-focus-ring focus-visible:outline-2 focus-visible:-outline-offset-2 md:px-6">
                                                <TituloDaLinha
                                                    titulo={modelos.length > 1 && modeloPadrao(modelos)?.id === m.id ? `${m.nome} (modelo padrão)` : m.nome}
                                                    apoio={
                                                        <span className="block whitespace-normal">
                                                            <span className="block">{[textoComissao(m.condicoes), textoDesconto(m.condicoes).toLowerCase(), m.pagamento.map((f) => ROTULO_PAGAMENTO[f]).join(" ou ")].join(", ")}</span>
                                                            <span className="block">{textoDasMetas(m.metas)}</span>
                                                            {travados.has(m.id) && <span className="block font-medium text-secondary">Travado: já tem venda</span>}
                                                        </span>
                                                    }
                                                />
                                                <ChevronRight className="size-4 shrink-0 text-fg-quaternary" aria-hidden="true" />
                                            </button>
                                        </LinhaDaTabela>
                                    ))}
                                </ul>
                            </CartaoDaTabela>
                        )}
                    </div>
                ) : aba === "eventos" ? (
                    ocultos ? (
                        <VazioDaTabela icone={Users01} titulo="Ninguém vendendo ainda" texto="Quando você escolher quem vende num evento, ele aparece aqui." />
                    ) : (
                    <VisaoPorEvento eventos={organizacao?.eventos ?? []} estado={estado} />
                    )
                ) : aba === "inscricoes" ? (
                    <div className="flex flex-col gap-4">
                    {!explicacoes.fechadas.includes("link") && (
                    <p className="max-w-2xl text-sm text-tertiary">
                        O link de inscrição é uma página pública onde a pessoa pede para vender os seus eventos. Aprove para ela entrar na base, ou recuse.{" "}
                        <Button color="link-gray" size="sm" onClick={() => window.open(linkDeInscricao(orgId), "_blank")}>
                            Ver a página
                        </Button>
                    </p>
                    )}
                    {pendentes.length === 0 ? (
                        <VazioDaTabela
                            icone={Users01}
                            titulo="Nenhuma inscrição para aprovar"
                            texto="Quem se inscreve pelo seu link aparece aqui."
                            acao={
                                <Button size="md" color="secondary" iconLeading={Link01} onClick={copiarLink}>
                                    Copiar link de inscrição
                                </Button>
                            }
                        />
                    ) : (
                        <CartaoDaTabela>
                            <ul className="flex flex-col divide-y divide-secondary">
                                {pendentes.map((c) => (
                                    <LinhaDaTabela key={c.id} className="flex-col @min-[44rem]:flex-row">
                                        <TituloDaLinha
                                            titulo={c.nome}
                                            apoio={
                                                <span className="block whitespace-normal">
                                                    {[c.responsavel.email, c.cidade, c.canais.join(" e "), ROTULO_TIPO[c.tipo]].filter(Boolean).join(", ")}
                                                </span>
                                            }
                                            className="w-full"
                                        />
                                        <div className="flex gap-3">
                                            <Button size="sm" onClick={() => setDecidindo({ pedido: c, decisao: "aprovar" })}>
                                                Aprovar
                                            </Button>
                                            <Button size="sm" color="secondary" onClick={() => setDecidindo({ pedido: c, decisao: "reprovar" })}>
                                                Recusar
                                            </Button>
                                        </div>
                                    </LinhaDaTabela>
                                ))}
                            </ul>
                        </CartaoDaTabela>
                    )}
                    </div>
                ) : aprovados.length === 0 ? (
                    <div className="flex flex-col gap-4">
                    <CartoesDeExplicacao link={linkDeInscricao(orgId)} onCopiar={copiarLink} onCriarModelo={() => setModeloAberto("novo")} onVerModelos={() => setParams({ aba: "modelos" }, { replace: true })} modelos={modelosVisiveis.length} fechadas={explicacoes.fechadas} onFechar={explicacoes.fechar} />
                    <VazioDaTabela
                        icone={Users01}
                        titulo="Sua base está vazia"
                        texto="Adicione uma pessoa, importe a planilha que você já usa ou divulgue o link de inscrição."
                        acao={
                            <div className="flex flex-wrap justify-center gap-3">
                                <Button size="md" iconLeading={Plus} onClick={() => setModal("adicionar")}>
                                    Adicionar comissário
                                </Button>
                                <Button size="md" color="secondary" iconLeading={SearchLg} onClick={() => setRedeAberta(true)}>
                                    Buscar comissários na Ingresse
                                </Button>
                            </div>
                        }
                    />
                    </div>
                ) : (
                    <div className="flex flex-col gap-4">
                        <CartoesDeExplicacao link={linkDeInscricao(orgId)} onCopiar={copiarLink} onCriarModelo={() => setModeloAberto("novo")} onVerModelos={() => setParams({ aba: "modelos" }, { replace: true })} modelos={modelosVisiveis.length} fechadas={explicacoes.fechadas} onFechar={explicacoes.fechar} />
                        <Toggle
                            label="Exigir nota fiscal dos comissários"
                            hint="Vale para todos. Cada um informa o CPF ou CNPJ antes de vender."
                            isSelected={!!organizacoes.find((o) => o.id === orgId)?.comissariosExigemNota}
                            onChange={(v) => {
                                const doc = lerDoc("organizacoes", orgId);
                                if (doc) void salvar("organizacoes", { ...doc, comissariosExigemNota: v });
                                toast.success(v ? "Nota fiscal exigida de todos os comissários." : "Nota fiscal dispensada.");
                            }}
                        />
                        <BarraDaLista busca={{ valor: busca, onChange: setBusca, placeholder: "Nome ou e-mail", rotulo: "Buscar comissário" }}>
                            {seletor("Categoria", tipo, setTipo, [{ id: "todos", label: "Todas as categorias" }, ...OPCOES_DE_CATEGORIA])}
                            {seletor("Cidade", cidade, setCidade, [{ id: "todas", label: "Todas as cidades" }, ...cidades.map((c) => ({ id: c, label: c }))])}
                            {seletor("Ordenar por", ordem, (v) => setOrdem(v as Ordem), ORDENS)}
                        </BarraDaLista>
                        <CartaoDaTabela>
                            <CabecalhoDaTabela>
                                <span className="min-w-0 flex-1">Comissário</span>
                                <span className="w-44">Tipo</span>
                                <span className="w-24 text-right">Eventos</span>
                                <span className="w-32 text-right">Vendido</span>
                                <span className="w-4" />
                            </CabecalhoDaTabela>
                            {filtrados.length === 0 ? (
                                <SemResultados
                                    texto="Nenhum comissário encontrado com essa busca ou esses filtros."
                                    onLimpar={() => {
                                        setBusca("");
                                        setTipo("todos");
                                        setCidade("todas");
                                    }}
                                />
                            ) : (
                                <ul className="flex flex-col divide-y divide-secondary">
                                    {paginacao.visiveis.map((c) => (
                                        <LinhaDaTabela key={c.id} interativa className="p-0 md:px-0">
                                            <button
                                                type="button"
                                                onClick={() => navigate(`${BASE_DE_COMISSARIOS}/${encodeURIComponent(c.id)}`)}
                                                className="flex w-full cursor-pointer items-center gap-4 px-5 py-3 text-left outline-focus-ring focus-visible:outline-2 focus-visible:-outline-offset-2 md:px-6"
                                            >
                                                <span className="flex min-w-0 flex-1 flex-col gap-1 @min-[44rem]:flex-row @min-[44rem]:items-center @min-[44rem]:gap-4">
                                                    <TituloDaLinha titulo={c.nome} apoio={[c.cidade, c.origem !== "evento" && ROTULO_ORIGEM[c.origem]].filter(Boolean).join(", ")} />
                                                    <span className="@min-[44rem]:w-44">
                                                        <Badge size="sm" type="pill-color" color="gray">
                                                            {c.tipo === "organizacao" ? `${ROTULO_TIPO[c.tipo]}, ${plural(c.membros.filter((m) => m.status === "ativo").length + 1, "pessoa", "pessoas")}` : ROTULO_TIPO[c.tipo]}
                                                        </Badge>
                                                    </span>
                                                    <Celula rotulo="Eventos" numero className="@min-[44rem]:w-24">
                                                        {numero(c.historico.length)}
                                                    </Celula>
                                                    <Celula rotulo="Vendido" numero className="@min-[44rem]:w-32">
                                                        {c.vendidos > 0 ? (
                                                            <>
                                                                <span className="font-medium">{moeda(c.receita)}</span>
                                                                <span className="text-tertiary @min-[44rem]:block"> {plural(c.vendidos, "ingresso", "ingressos")}</span>
                                                            </>
                                                        ) : (
                                                            <span className="text-tertiary">Nenhuma venda</span>
                                                        )}
                                                    </Celula>
                                                </span>
                                                <ChevronRight className="size-4 shrink-0 text-fg-quaternary" aria-hidden="true" />
                                            </button>
                                        </LinhaDaTabela>
                                    ))}
                                </ul>
                            )}
                            {filtrados.length > 10 && <RodapeDePaginacao {...paginacao} />}
                        </CartaoDaTabela>
                    </div>
                )}
            </div>
            <ModalAdicionarComissario aberto={modal === "adicionar"} onFechar={() => setModal(null)} orgId={orgId} base={base} />
            <ModalImportarPlanilha aberto={modal === "importar"} onFechar={() => setModal(null)} orgId={orgId} base={base} />
            {modeloAberto && <ModalDeModelo organizacaoId={orgId} modelo={modeloAberto === "novo" ? null : modeloAberto} travado={modeloAberto !== "novo" && travados.has(modeloAberto.id)} onFechar={() => setModeloAberto(null)} onCriado={(m) => { setModeloAberto(null); if (vendendo.length) setTrocarPara(m.id); }} />}
            {trocarPara && <ModalTrocarProposta grupos={vendendo} modelos={modelos} modeloInicial={trocarPara} recemCriado onFechar={() => setTrocarPara(null)} />}
            {apresentando && !carregando && <ModalDeApresentacao onFechar={fecharApresentacao} />}
            {redeAberta && <ModalDaRedeIngresse orgId={orgId} onFechar={() => setRedeAberta(false)} />}
            <PainelDeDev
                vazia={!!ocultos}
                onVazia={(v) => simular(v ? [...lista.map((c) => c.id), ...modelos.map((m) => m.id)] : null)}
                onApresentacao={() => setApresentando(true)}
                onReabrirExplicacoes={explicacoes.fechadas.length ? explicacoes.reabrir : undefined}
                cliques={org?.redeIngresse?.cliques ?? 0}
                respostas={org?.redeIngresse?.respostas ?? []}
            />
            {decidindo && <ModalDecidirInscricao {...decidindo} base={base} onFechar={() => setDecidindo(null)} />}
        </BackstageLayout>
    );
}
