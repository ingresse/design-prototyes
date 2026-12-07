import { useNavigate, useParams } from "react-router";
import { Copy01, Edit01 } from "@untitledui/icons";
import { BadgeWithDot } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import {
    aberturasDoPacote,
    aberturaVigente,
    brl,
    dataCurtaDoPacote,
    ingressosEmitidos,
    jogosNoPacote,
    limitesEfetivos,
    PUBLICOS_DO_PACOTE,
    receitaDoPacote,
    resumoDoDesconto,
    segueComRestantes,
    situacaoDoPacote,
} from "@/plataforma";
import { CabecalhoDaPagina } from "../../components/cabecalho-da-pagina";
import { CabecalhoDaTabela, CartaoDaTabela, Celula, LinhaDaTabela, TituloDaLinha } from "../../components/tabela";
import { useAcoesDoPacote } from "../components/acoes-do-pacote";
import { Aviso } from "../components/aviso";
import { Indicador } from "../components/indicador";
import { MolduraDoMultieventos } from "../components/moldura-do-multieventos";
import { PreviaDePrecos } from "../components/previa-de-precos";
import { rotaDoMultieventos, rotaDoPacote, useMultieventosDaRota } from "../data/plataforma";

/*
 * Detalhe do pacote (PMV-46 a PMV-49): a situação com o motivo e como resolver, números, a situação
 * de cada jogo, a prévia de preços, as aberturas em que ele está e o histórico. Encerrado é só consulta.
 */

const T = {
    voltar: "Pacotes",
    sub: (nome: string, qtd: string, desconto: string) => `${nome} · ${qtd} · ${desconto}`,
    qtdFixa: (n: number) => `${n} jogos`,
    qtdFaixa: (a: number, b: number) => `de ${a} a ${b} jogos`,
    duplicar: "Duplicar",
    desligar: "Desligar",
    ligar: "Ligar",
    editar: "Editar",
    comoResolver: {
        parado: 'Como resolver: nos jogos marcados como indisponíveis abaixo, reative o ingresso, aumente o estoque ou inclua outro ingresso no pacote. Outra saída é reduzir o mínimo de jogos ou ligar "Continuar vendendo com os jogos que restam".',
        encerrado: "Todos os jogos já aconteceram. O pacote fica aqui só para consulta. Para a próxima temporada, crie um novo pacote multieventos.",
        desligado: "Ligue o pacote para ele voltar a vender nas aberturas em que está.",
    },
    irParaAberturas: "Incluir numa abertura de vendas",
    kpis: {
        vendidos: "Pacotes vendidos",
        emitidos: "Ingressos emitidos nos jogos",
        receita: "Receita nos jogos de origem",
        receitaDica: "borderô e repasse ficam em cada jogo",
        disponiveis: "Jogos disponíveis",
        disponiveisDica: (min: number, restantes?: number) => `mínimo do pacote: ${min}${restantes ? ` · para abaixo de ${restantes}` : ""}`,
    },
    jogos: "Jogos do pacote",
    colunas: { jogo: "Jogo", data: "Data", ingressos: "Ingressos", situacao: "Situação", vendidos: "Vendidos no pacote" },
    disponiveis: (a: number, b: number) => `${a} de ${b} disponíveis`,
    disponivel: "Disponível",
    indisponivel: "Indisponível",
    categoria: "Categoria {c}",
    previa: "Prévia de preços",
    aberturas: "Aberturas de vendas",
    foraDeAbertura: "Fora de qualquer abertura de vendas",
    foraDeAberturaDica: "Inclua o pacote numa abertura de vendas para ele vender.",
    vigente: "Vigente",
    foraDoPeriodo: "Fora do período",
    historico: "Histórico",
};

const dataDoRegistro = (iso: string) => (/^\d{4}-\d{2}-\d{2}T/.test(iso) ? dataCurtaDoPacote(iso) : iso);

export function DetalheDoPacote() {
    const { E, multieventos: m } = useMultieventosDaRota();
    const { pacoteId } = useParams();
    const navegar = useNavigate();
    const acoes = useAcoesDoPacote();
    const p = E.pacotes.find((x) => x.id === pacoteId);
    if (!m || !p) return null;

    const s = situacaoDoPacote(E, p);
    const js = jogosNoPacote(E, p);
    const lim = limitesEfetivos(E, p);
    const abs = aberturasDoPacote(E, p);
    const encerrado = s.id === "encerrado";
    const tom = s.id === "a-venda" ? "sucesso" : s.id === "parado" ? "erro" : s.id === "encerrado" || s.id === "desligado" ? "info" : "alerta";
    const como = s.id === "parado" ? T.comoResolver.parado : s.id === "encerrado" ? T.comoResolver.encerrado : s.id === "desligado" ? T.comoResolver.desligado : undefined;

    return (
        <MolduraDoMultieventos multieventos={m} atual="pacotes">
            <CabecalhoDaPagina
                voltar={{ rotulo: T.voltar, href: rotaDoMultieventos(m.id, "pacotes") }}
                titulo={p.nome}
                subtitulo={T.sub(m.nome, p.minimo === p.maximo ? T.qtdFixa(p.minimo) : T.qtdFaixa(p.minimo, p.maximo), resumoDoDesconto(p))}
                acoes={
                    !encerrado && (
                        <>
                            <Button size="md" color="secondary" iconLeading={Copy01} onClick={() => acoes.duplicar(p)}>
                                {T.duplicar}
                            </Button>
                            {p.ativo ? (
                                <Button size="md" color="secondary-destructive" onClick={() => acoes.pedirParaDesligar(p)}>
                                    {T.desligar}
                                </Button>
                            ) : (
                                <Button size="md" color="secondary" onClick={() => acoes.ligar(p)}>
                                    {T.ligar}
                                </Button>
                            )}
                            <Button size="md" iconLeading={Edit01} onClick={() => navegar(`${rotaDoPacote(m.id, p.id)}/editar`)}>
                                {T.editar}
                            </Button>
                        </>
                    )
                }
            />

            <Aviso
                tom={tom}
                titulo={`${s.rotulo}${s.motivo ? `: ${s.motivo}` : ""}`}
                acao={
                    s.id === "sem-abertura" && (
                        <Button size="sm" color="link-color" href={rotaDoMultieventos(m.id, "aberturas")}>
                            {T.irParaAberturas}
                        </Button>
                    )
                }
            >
                {como}
            </Aviso>

            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                <Indicador rotulo={T.kpis.vendidos} valor={p.vendidos.toLocaleString("pt-BR")} />
                <Indicador rotulo={T.kpis.emitidos} valor={ingressosEmitidos(p).toLocaleString("pt-BR")} />
                <Indicador rotulo={T.kpis.receita} valor={brl(receitaDoPacote(E, p)).replace(",00", "")} dica={T.kpis.receitaDica} />
                <Indicador
                    rotulo={T.kpis.disponiveis}
                    valor={`${lim.disponiveis} de ${p.jogos.length}`}
                    dica={T.kpis.disponiveisDica(p.minimo, segueComRestantes(p) ? p.minimoRestantes : undefined)}
                    alerta={lim.disponiveis < p.minimo && !segueComRestantes(p)}
                />
            </div>

            <section className="flex flex-col gap-3">
                <h2 className="text-lg font-semibold text-primary">{T.jogos}</h2>
                <CartaoDaTabela>
                    <CabecalhoDaTabela>
                        <span className="min-w-0 flex-[2]">{T.colunas.jogo}</span>
                        <span className="w-32 shrink-0">{T.colunas.data}</span>
                        <span className="w-36 shrink-0">{T.colunas.ingressos}</span>
                        <span className="min-w-0 flex-[1.5]">{T.colunas.situacao}</span>
                        <span className="w-32 shrink-0 text-right">{T.colunas.vendidos}</span>
                    </CabecalhoDaTabela>
                    <ul className="divide-y divide-secondary">
                        {js.map((x, i) => (
                            <LinhaDaTabela key={x.jogo.id} className="flex-wrap @min-[44rem]:flex-nowrap">
                                <TituloDaLinha className="flex-[2]" titulo={x.jogo.nome} apoio={T.categoria.replace("{c}", x.jogo.categoria)} />
                                <Celula rotulo={T.colunas.data} className="w-full shrink-0 @min-[44rem]:w-32">
                                    {dataCurtaDoPacote(x.jogo.data)}
                                </Celula>
                                <Celula rotulo={T.colunas.ingressos} className="w-full shrink-0 @min-[44rem]:w-36">
                                    {T.disponiveis(x.disponiveis.length, x.itens.length)}
                                </Celula>
                                <div className="flex w-full min-w-0 @min-[44rem]:w-auto @min-[44rem]:flex-[1.5] flex-col items-start gap-1">
                                    <BadgeWithDot size="sm" type="pill-color" color={x.ok ? "success" : "error"}>
                                        {x.ok ? T.disponivel : T.indisponivel}
                                    </BadgeWithDot>
                                    {!x.ok && <span className="text-xs text-tertiary">{x.motivo}</span>}
                                </div>
                                <Celula rotulo={T.colunas.vendidos} numero className="w-full shrink-0 @min-[44rem]:w-32">
                                    {Math.round(p.vendidos * (0.3 + ((i * 13) % 7) / 10)).toLocaleString("pt-BR")}
                                </Celula>
                            </LinhaDaTabela>
                        ))}
                    </ul>
                </CartaoDaTabela>
            </section>

            <section className="flex flex-col gap-3">
                <h2 className="text-lg font-semibold text-primary">{T.previa}</h2>
                <PreviaDePrecos E={E} jogos={p.jogos} ingressos={p.ingressos} desconto={p.desconto} minimo={p.minimo} maximo={p.maximo} />
            </section>

            <section className="flex flex-col gap-3">
                <h2 className="text-lg font-semibold text-primary">{T.aberturas}</h2>
                {abs.length ? (
                    <ul className="divide-y divide-secondary rounded-2xl bg-primary ring-1 ring-secondary">
                        {abs.map(({ abertura: a }) => (
                            <li key={a.id} className="flex items-center gap-3 px-5 py-3">
                                <TituloDaLinha titulo={a.nome} apoio={`${PUBLICOS_DO_PACOTE[a.publico]} · ${dataCurtaDoPacote(a.inicio)} a ${dataCurtaDoPacote(a.fim)}`} />
                                <BadgeWithDot size="sm" type="pill-color" color={aberturaVigente(a) ? "success" : "gray"}>
                                    {aberturaVigente(a) ? T.vigente : T.foraDoPeriodo}
                                </BadgeWithDot>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <Aviso
                        tom="alerta"
                        titulo={T.foraDeAbertura}
                        acao={
                            <Button size="sm" color="link-color" href={rotaDoMultieventos(m.id, "aberturas")}>
                                {T.irParaAberturas}
                            </Button>
                        }
                    >
                        {T.foraDeAberturaDica}
                    </Aviso>
                )}
            </section>

            <section className="flex flex-col gap-3">
                <h2 className="text-lg font-semibold text-primary">{T.historico}</h2>
                <ol className="flex flex-col gap-3 rounded-2xl bg-primary p-5 ring-1 ring-secondary">
                    {[...p.historico].reverse().map((h, i) => (
                        <li key={i} className="flex flex-col border-l-2 border-secondary pl-3">
                            <span className="text-sm text-primary">{h.acao}</span>
                            <span className="text-xs text-tertiary">
                                {h.quem} · {dataDoRegistro(h.quando)}
                            </span>
                        </li>
                    ))}
                </ol>
            </section>
            {acoes.modal}
        </MolduraDoMultieventos>
    );
}

