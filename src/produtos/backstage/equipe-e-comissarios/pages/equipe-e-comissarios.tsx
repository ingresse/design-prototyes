import { diferencasDoModelo, termosDoGrupo, useBaseDeComissarios, useModelosDeProposta, vendasPausadas } from "@/plataforma/base-de-comissarios";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { toast } from "sonner";
import { ChevronRight, CoinsHand, Image01, Plus, UsersPlus } from "@untitledui/icons";
import { BadgeWithIcon, Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { ButtonGroup, ButtonGroupItem } from "@/components/base/button-group/button-group";
import { Select } from "@/components/base/select/select";
import { TabList, Tabs } from "@/components/application/tabs/tabs";
import { useSearchParams } from "react-router";
import { SeloDeVisao } from "../../components/selo-de-visao";
import { Toggle } from "@/components/base/toggle/toggle";
import { BackstageLayout } from "../../components/Backstage";
import { AvisoDeEscala } from "../../itens/components/escala";
import { CabecalhoDaPagina } from "../../components/cabecalho-da-pagina";
import { RodapeDePaginacao, usePaginacao } from "../../components/rodape-de-paginacao";
import { BarraDaLista, CabecalhoDaTabela, CarregandoTabela, CartaoDaTabela, Celula, SemResultados, TituloDaLinha, VazioDaTabela } from "../../components/tabela";
import { FaixaDeMetricas, Metrica, moeda, numero } from "../../comissarios/components/comuns";
import { CAMINHO_CRIAR_INGRESSOS, eventoSemItens } from "../components/formulario-canal";
import { ComoOPublicoCompra } from "../components/como-o-publico-compra";
import { ModalCriarGrupo } from "../components/modal-criar-grupo";
import { ModalDesativar } from "../components/modal-desativar";
import { BadgeInativo, TemaCotas } from "../components/ui-cotas";
import { ITEM_POR_ID } from "../data/catalogo-evento";
import {
    alterarGrupo,
    BASE,
    canaisLigados,
    plural,
    ROTULO_CANAL,
    totaisDosPedidos,
    useEquipeDoEvento,
    type CanalGrupo,
    type DadosDoGrupo,
    type GrupoEquipe,
} from "../data/equipe";
import { ModalTrocarProposta } from "../../comissarios/components/proposta";
import { abaDoGrupo, ITEM_DA_ABA, lerAba, VAZIO_DA_ABA } from "../data/abas";

type FiltroCanal = "todos" | CanalGrupo;
type FiltroStatus = "todos" | "ativos" | "inativos";

const CANAIS: Array<{ id: FiltroCanal; label: string }> = [
    { id: "todos", label: "Todos os canais" },
    { id: "link", label: ROTULO_CANAL.link },
    { id: "pdv", label: ROTULO_CANAL.pdv },
    { id: "bilheteria", label: ROTULO_CANAL.bilheteria },
    { id: "cortesia", label: ROTULO_CANAL.cortesia },
];
const STATUS: Array<{ id: FiltroStatus; label: string }> = [
    { id: "todos", label: "Todos" },
    { id: "ativos", label: "Ativos" },
    { id: "inativos", label: "Inativos" },
];

/** Lista da Equipe e Comissários do evento (ECO-02 a ECO-05). */
export function EquipeEComissarios() {
    const navigate = useNavigate();
    const { carregando, evento, organizacao, grupos } = useEquipeDoEvento();
    // Comissários, grupos e assessorias e equipe interna em abas separadas; a aba vai no endereço para o Voltar do grupo (BAS-82).
    const [params, setParams] = useSearchParams();
    const aba = lerAba(params.get("aba"));
    const base = useBaseDeComissarios(organizacao?.id ?? "");
    const porAba = useMemo(() => Object.groupBy(grupos, (x) => abaDoGrupo(x.grupo, !!x.comissario, base)), [grupos, base]);
    const daAba = useMemo(() => porAba[aba] ?? [], [porAba, aba]);
    const [busca, setBusca] = useState("");
    const [canal, setCanal] = useState<FiltroCanal>("todos");
    const [status, setStatus] = useState<FiltroStatus>("todos");
    const [desativando, setDesativando] = useState<GrupoEquipe | null>(null);
    const [criando, setCriando] = useState(false);
    const [trocandoVarios, setTrocandoVarios] = useState(false);
    const modelos = useModelosDeProposta(organizacao?.id);

    const filtrados = useMemo(() => {
        const q = busca.trim().toLowerCase();
        const lista = daAba.filter(({ grupo: g, comissario }) => {
            if (aba === "equipe" && canal !== "todos" && !g.canais[canal]?.ligado) return false;
            if (status === "ativos" && !g.ativo) return false;
            if (status === "inativos" && g.ativo) return false;
            if (!q) return true;
            return (
                g.nome.toLowerCase().includes(q) ||
                !!comissario?.nome.toLowerCase().includes(q) ||
                g.operadores.some((e) => e.toLowerCase().includes(q)) ||
                Object.values(g.canais).some((c) => c?.itens.some((id) => ITEM_POR_ID[id]?.nome.toLowerCase().includes(q)))
            );
        });
        // Ativos primeiro, inativos no fim (ECO-04).
        return [...lista.filter((x) => x.grupo.ativo), ...lista.filter((x) => !x.grupo.ativo)];
    }, [daAba, aba, busca, canal, status]);

    // Soma exata dos grupos-comissário: os mesmos pedidos e repasses que cada grupo lista (ECO-87).
    const comComissarios = useMemo(() => grupos.filter((x) => x.comissario), [grupos]);
    const geral = useMemo(() => totaisDosPedidos(daAba.flatMap((x) => x.pedidos), daAba.flatMap((x) => x.repasses)), [daAba]);

    // Busca, filtro ou tamanho novo voltam à página 1 (BKS-114, ECO-03).
    const paginacao = usePaginacao(filtrados, [aba, busca, canal, status]);
    const limparFiltros = () => {
        setBusca("");
        setCanal("todos");
        setStatus("todos");
    };
    // Liga e desliga gravando na hora, com toast e Desfazer (ECO-93); desativar pergunta antes (ECO-05).
    const mudarAtivo = (g: GrupoEquipe, ativo: boolean, desfazendo = false) => {
        alterarGrupo(g.id, (x) => ({ ...x, ativo }));
        toast.success(`${g.nome} ${ativo ? "ativado" : "desativado"}.`, desfazendo ? undefined : { action: { label: "Desfazer", onClick: () => mudarAtivo(g, !ativo, true) } });
    };
    const alternar = (g: GrupoEquipe) => (g.ativo ? setDesativando(g) : mudarAtivo(g, true));

    return (
        <BackstageLayout activeSection="equipe-e-comissarios" activeItem={ITEM_DA_ABA[aba]}>
            <TemaCotas className="gap-6">
                <CabecalhoDaPagina
                    titulo="Equipe e comissários"
                    selo={<SeloDeVisao de="produtor" />}
                    subtitulo="Comissários vendem pelo próprio link e ganham comissão. A equipe interna opera PDV, bilheteria e cortesias."
                />
                <AvisoDeEscala />
                {trocandoVarios && <ModalTrocarProposta grupos={(daAba.length ? daAba : comComissarios).map((x) => x.grupo).filter((g) => g.ativo)} modelos={modelos} onFechar={() => setTrocandoVarios(false)} />}

                {carregando ? (
                    <CarregandoTabela linhas={5} rotulo="Carregando grupos" />
                ) : grupos.length === 0 ? (
                    <VazioDaTabela
                        icone={UsersPlus}
                        titulo="Nenhum grupo neste evento"
                        texto={`Crie um grupo para quem emite cortesias, vende no PDV e na bilheteria ou vende pelo link como comissário.${
                            // Os canais precisam de itens: avisa antes de criar o grupo (ECO-37).
                            eventoSemItens() ? " O evento ainda não tem ingressos: crie antes, para os canais terem o que vender." : ""
                        }`}
                        acao={
                            <>
                                {eventoSemItens() && (
                                    <Button color="secondary" size="md" onClick={() => navigate(CAMINHO_CRIAR_INGRESSOS)}>
                                        Criar ingressos
                                    </Button>
                                )}
                                <Button color="secondary" size="md" iconLeading={Plus} onClick={() => setCriando(true)}>
                                    Criar grupo
                                </Button>
                                <Button color="primary" size="md" onClick={() => navigate(`${BASE}/selecionar`)}>
                                    Meus comissários
                                </Button>
                            </>
                        }
                    />
                ) : (
                    <main className="flex flex-1 flex-col gap-6">
                        <Tabs selectedKey={aba} onSelectionChange={(k) => setParams(k === "comissarios" ? {} : { aba: String(k) }, { replace: true })}>
                            <TabList
                                type="underline"
                                size="sm"
                                aria-label="Quem trabalha no evento"
                                items={[
                                    { id: "comissarios", label: "Comissários", badge: String(porAba.comissarios?.length ?? 0) },
                                    { id: "grupos", label: "Grupos e Assessorias", badge: String(porAba.grupos?.length ?? 0) },
                                    { id: "equipe", label: "Equipe interna", badge: String(porAba.equipe?.length ?? 0) },
                                ]}
                            />
                        </Tabs>
                        {/* Ações da aba escolhida (BAS-82). */}
                        <div className="flex flex-wrap gap-3">
                            {aba === "equipe" ? (
                                <Button size="md" color="primary" onClick={() => setCriando(true)}>
                                    Criar grupo
                                </Button>
                            ) : (
                                <>
                                    <Button size="md" color="primary" onClick={() => navigate(`${BASE}/selecionar`)}>
                                        Meus comissários
                                    </Button>
                                    {daAba.length > 0 && (
                                        <Button size="md" color="secondary" onClick={() => setTrocandoVarios(true)}>
                                            Trocar proposta
                                        </Button>
                                    )}
                                    {comComissarios.length > 0 && (
                                        <Button size="md" color="secondary" iconLeading={Image01} onClick={() => navigate(`${BASE}/materiais`)}>
                                            Materiais e comunicados
                                        </Button>
                                    )}
                                </>
                            )}
                        </div>
                        {aba !== "equipe" && daAba.length > 0 && (
                            <FaixaDeMetricas>
                                <Metrica
                                    rotulo={aba === "grupos" ? "Vendido por grupos e assessorias" : "Vendido por comissários"}
                                    valor={moeda(geral.receita)}
                                    apoio={`${plural(geral.porCanal.online.quantidade, "ingresso", "ingressos")} no link, ${numero(geral.porCanal.bilheteria.quantidade)} no PDV e na bilheteria`}
                                />
                                <Metrica rotulo="Comissão gerada" valor={moeda(geral.comissao)} apoio={geral.estornado > 0 ? `${moeda(geral.estornado)} estornados em cancelamentos` : undefined} />
                                <Metrica rotulo="Comissão a pagar" valor={moeda(geral.aRepassar)} apoio={`Sobre vendas já feitas. ${moeda(geral.repassado)} já pagos`} />
                            </FaixaDeMetricas>
                        )}

                        {aba !== "equipe" && comComissarios.length > 0 && (
                            <ComoOPublicoCompra eventoId={evento.id} grupos={comComissarios.map((x) => x.grupo)} onTrocarProposta={() => setTrocandoVarios(true)} />
                        )}

                        <div className="flex flex-col gap-4">
                            <BarraDaLista
                                busca={{ valor: busca, onChange: setBusca, placeholder: "Grupo, comissário, pessoa ou item", rotulo: "Buscar grupo" }}
                                filtro={
                                    // Status em botões segmentados (BKS-111); na largura toda no celular.
                                    <ButtonGroup
                                        size="sm"
                                        aria-label="Status"
                                        disallowEmptySelection
                                        selectedKeys={[status]}
                                        onSelectionChange={(keys) => {
                                            const [k] = [...keys];
                                            if (k !== undefined) setStatus(String(k) as FiltroStatus);
                                        }}
                                        className="w-full sm:w-max"
                                    >
                                        {STATUS.map((s) => (
                                            <ButtonGroupItem key={s.id} id={s.id} className="flex-1 justify-center sm:flex-none">
                                                {s.label}
                                            </ButtonGroupItem>
                                        ))}
                                    </ButtonGroup>
                                }
                            >
                                {aba === "equipe" && (
                                    <div className="w-full sm:w-48">
                                        <Select size="sm" aria-label="Canal" selectedKey={canal} onSelectionChange={(k) => k && setCanal(String(k) as FiltroCanal)} items={CANAIS}>
                                            {(item) => (
                                                <Select.Item id={item.id} selectionIndicator="none">
                                                    {item.label}
                                                </Select.Item>
                                            )}
                                        </Select>
                                    </div>
                                )}
                            </BarraDaLista>

                            <CartaoDaTabela>
                                <CabecalhoDaTabela>
                                    <span className="w-9 shrink-0">Ativo</span>
                                    <span className="min-w-0 flex-1">{aba === "comissarios" ? "Comissário" : "Grupo"}</span>
                                    {aba !== "equipe" ? (
                                        <>
                                            <span className="w-28 text-right">Ingressos</span>
                                            <span className="w-36 text-right">Vendido</span>
                                        </>
                                    ) : (
                                        <>
                                            <span className="w-56">Canais</span>
                                            <span className="w-20 text-right">Pessoas</span>
                                        </>
                                    )}
                                    <span className="w-4" />
                                </CabecalhoDaTabela>
                                {daAba.length === 0 ? (
                                    <p className="px-5 py-10 text-center text-sm text-tertiary">
                                        {VAZIO_DA_ABA[aba]}
                                    </p>
                                ) : filtrados.length === 0 ? (
                                    <SemResultados texto="Nenhum grupo encontrado para essa busca ou esses filtros." onLimpar={limparFiltros} />
                                ) : (
                                    <ul className="flex flex-col divide-y divide-secondary">
                                        {/* Desativar leva o grupo para o fim, reativar o traz para cima: a linha desliza até o novo lugar (ECO-101). */}
                                        <AnimatePresence initial={false}>
                                            {paginacao.visiveis.map((d) => (
                                                <LinhaGrupo key={d.grupo.id} dados={d} onToggle={() => alternar(d.grupo)} onAbrir={() => navigate(`${BASE}/${d.grupo.id}`)} />
                                            ))}
                                        </AnimatePresence>
                                    </ul>
                                )}
                                <RodapeDePaginacao {...paginacao} />
                            </CartaoDaTabela>
                        </div>
                    </main>
                )}

                <ModalDesativar
                    aberto={!!desativando}
                    titulo="Desativar grupo?"
                    descricao={
                        desativando?.comissarioId
                            ? "Ao desativar, as pessoas do grupo deixam de operar os canais dele e o link de venda do comissário para de contar vendas. O já vendido e o saldo continuam. Você pode ativar de novo quando quiser."
                            : "Ao desativar, as pessoas do grupo deixam de ter acesso aos itens dos canais dele. Você pode ativar de novo quando quiser."
                    }
                    acao="Desativar grupo"
                    onCancelar={() => setDesativando(null)}
                    onConfirmar={() => {
                        if (desativando) mudarAtivo(desativando, false);
                        setDesativando(null);
                    }}
                />
                <ModalCriarGrupo aberto={criando} onFechar={() => setCriando(false)} eventoId={evento.id} organizacaoId={organizacao?.id ?? ""} grupos={grupos.map((x) => x.grupo)} />
            </TemaCotas>
        </BackstageLayout>
    );
}

/* ------------------------------ Linha ------------------------------- */

function LinhaGrupo({ dados, onToggle, onAbrir }: { dados: DadosDoGrupo; onToggle: () => void; onAbrir: () => void }) {
    // Sem cota, uso e valores na lista: ficam no detalhe do grupo (ECO-14).
    const { grupo, comissario, pedidos, repasses } = dados;
    // Comissário mostra quanto vendeu neste evento (BAS-83); equipe interna, canais e pessoas.
    const t = comissario ? totaisDosPedidos(pedidos, repasses) : null;
    // Inativo mostra os canais que voltam ao reativar.
    const ligados = canaisLigados({ ...grupo, ativo: true });
    const canais = ligados.length ? ligados.map((c) => ROTULO_CANAL[c]).join(", ") : "Nenhum canal ligado";
    const selos = !grupo.ativo || comissario;

    const desconto = comissario ? termosDoGrupo(grupo).condicoes.desconto : null;
    const excecao = !!grupo.proposta && diferencasDoModelo(grupo.proposta.original, termosDoGrupo(grupo)).length > 0;
    const reduzir = useReducedMotion();
    return (
        // A linha toda abre o grupo (o botão cobre a linha); o toggle fica por cima. Mesmas classes da
        // LinhaDaTabela (BKS-113), num motion.li para deslizar ao mudar de lugar (ECO-101).
        <motion.li
            layout={reduzir ? false : "position"}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="group relative flex items-start gap-4 bg-primary px-5 py-3 transition-colors duration-100 ease-linear hover:bg-primary_hover @min-[44rem]:items-center md:px-6"
        >
            <Toggle
                size="sm"
                isSelected={grupo.ativo}
                onChange={onToggle}
                aria-label={`${grupo.nome} ativo`}
                className="relative z-10 mt-0.5 w-9 shrink-0 @min-[44rem]:mt-0"
            />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5 @min-[44rem]:flex-row @min-[44rem]:items-center @min-[44rem]:gap-4">
                <TituloDaLinha
                    titulo={
                        <button type="button" onClick={onAbrir} className="text-left outline-hidden after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-focus-ring">
                            {grupo.nome}
                        </button>
                    }
                    apoio={
                        selos ? (
                            <span className="mt-1 flex flex-wrap items-center gap-2">
                                {!grupo.ativo && <BadgeInativo />}
                                {comissario && (
                                    <BadgeWithIcon size="sm" type="pill-color" color="brand" iconLeading={CoinsHand}>
                                        Comissário {comissario.codigo}
                                    </BadgeWithIcon>
                                )}
                                {!!desconto && (
                                    <Badge size="sm" type="pill-color" color="success">
                                        {desconto}% de desconto
                                    </Badge>
                                )}
                                {excecao && (
                                    <Badge size="sm" type="pill-color" color="warning">
                                        Exceção na proposta
                                    </Badge>
                                )}
                                {grupo.trocaDeProposta && (
                                    <Badge size="sm" type="pill-color" color={vendasPausadas(grupo) ? "error" : "gray"}>
                                        {vendasPausadas(grupo) ? "Vendas pausadas" : grupo.trocaDeProposta.recusadaEm ? "Troca recusada" : "Aguardando aceite"}
                                    </Badge>
                                )}
                            </span>
                        ) : undefined
                    }
                />
                {t ? (
                    <>
                        <Celula rotulo="Ingressos" numero className="@min-[44rem]:w-28">
                            {numero(t.vendidos)}
                        </Celula>
                        <Celula rotulo="Vendido" numero className="@min-[44rem]:w-36">
                            {moeda(t.receita)}
                        </Celula>
                    </>
                ) : (
                    <>
                        <Celula rotulo="Canais" className="@min-[44rem]:w-56">
                            <span className="@min-[44rem]:block @min-[44rem]:truncate">{canais}</span>
                        </Celula>
                        <Celula rotulo="Pessoas" numero className="@min-[44rem]:w-20">
                            {numero(grupo.operadores.length)}
                        </Celula>
                    </>
                )}
            </div>
            <ChevronRight className="mt-0.5 size-4 shrink-0 text-fg-quaternary transition duration-100 ease-linear group-hover:translate-x-0.5 @min-[44rem]:mt-0" aria-hidden="true" />
        </motion.li>
    );
}
