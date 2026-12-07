import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { BarChart07, CalendarCheck01, DotsVertical, Edit05, Package, Plus } from "@untitledui/icons";
import { BadgeWithDot } from "@/components/base/badges/badges";
import { ButtonGroup, ButtonGroupItem } from "@/components/base/button-group/button-group";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Dropdown } from "@/components/base/dropdown/dropdown";
import { pacotesDoMultieventos, situacaoDoMultieventos, usePacotesMultieventos, type PacoteMultieventos } from "@/plataforma";
import { BackstageLayout } from "../../components/Backstage";
import { CabecalhoDaPagina } from "../../components/cabecalho-da-pagina";
import { BarraDaLista, CartaoDaTabela, SemResultados, VazioDaTabela } from "../../components/tabela";
import { Aviso } from "../components/aviso";
import { PosterDoMultieventos } from "../components/poster-do-multieventos";
import { rotaDoMultieventos } from "../data/plataforma";

/*
 * Pacotes multieventos da organização (menu da organização › Pacotes, PMV-01 e PMV-02): cartões com
 * capa, como Eventos. Em vigência até o último jogo; depois, Encerrados. O cartão "Criar pacote
 * multieventos" fica no fim da lista em vigência.
 */

type Vigencia = "vigentes" | "encerrados";

const T = {
    titulo: "Pacotes multieventos",
    subtitulo: "Pacotes de vários jogos, vendidos juntos com desconto.",
    criar: "Criar pacote multieventos",
    buscar: "Buscar pacote multieventos",
    filtro: "Filtrar por vigência",
    filtros: { vigentes: "Em vigência", encerrados: "Encerrados" } satisfies Record<Vigencia, string>,
    dicaVigentes: "Um pacote multieventos fica em vigência até o último jogo. Depois disso, vai para Encerrados.",
    dicaEncerrados: "Todos os jogos já aconteceram. Ficam aqui para consulta.",
    semEncerrados: "Nenhum pacote multieventos encerrado",
    semEncerradosDica: "Quando o último jogo acontecer, ele aparece aqui.",
    nada: "Nenhum pacote multieventos encerrado com esse nome.",
    acoes: "Ações de {nome}",
    menu: { informacoes: "Informações", pacotes: "Pacotes", aberturas: "Aberturas de vendas", relatorios: "Relatórios" },
    vendas: (inicio: string, fim: string) => `Vendas de ${inicio} a ${fim}`,
    pacotes: (n: number, vendidos: number) => `${n} ${n === 1 ? "pacote" : "pacotes"} · ${vendidos.toLocaleString("pt-BR")} vendidos`,
};

const diaEMes = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });

export function ListaDeMultieventos() {
    const E = usePacotesMultieventos();
    const navegar = useNavigate();
    const [vigencia, setVigencia] = useState<Vigencia>("vigentes");
    const [busca, setBusca] = useState("");

    const todos = useMemo(() => E.multieventos.map((m) => ({ m, situacao: situacaoDoMultieventos(m) })), [E]);
    const vigentes = todos.filter((x) => x.situacao.id !== "encerrado");
    const encerrados = todos.filter((x) => x.situacao.id === "encerrado");
    const termo = busca.trim().toLowerCase();
    const lista = (vigencia === "vigentes" ? vigentes : encerrados).filter((x) => !termo || x.m.nome.toLowerCase().includes(termo));

    return (
        <BackstageLayout showEventContext={false} activeProducer="pacotes">
            <div className="flex w-full min-w-0 flex-col gap-6">
                <CabecalhoDaPagina
                    titulo={T.titulo}
                    subtitulo={T.subtitulo}
                    acoes={
                        <Button size="md" iconLeading={Plus} href="/backstage/pacotes/novo">
                            {T.criar}
                        </Button>
                    }
                />
                <BarraDaLista
                    busca={{ valor: busca, onChange: setBusca, placeholder: T.buscar }}
                    filtro={
                        <ButtonGroup
                            size="sm"
                            aria-label={T.filtro}
                            disallowEmptySelection
                            selectedKeys={[vigencia]}
                            onSelectionChange={(keys) => {
                                const [k] = [...keys];
                                if (k !== undefined) setVigencia(String(k) as Vigencia);
                            }}
                        >
                            <ButtonGroupItem id="vigentes">{`${T.filtros.vigentes} (${vigentes.length})`}</ButtonGroupItem>
                            <ButtonGroupItem id="encerrados">{`${T.filtros.encerrados} (${encerrados.length})`}</ButtonGroupItem>
                        </ButtonGroup>
                    }
                />
                <Aviso tom="info">{vigencia === "vigentes" ? T.dicaVigentes : T.dicaEncerrados}</Aviso>

                {vigencia === "encerrados" && !lista.length ? (
                    <CartaoDaTabela>
                        {termo ? <SemResultados texto={T.nada} onLimpar={() => setBusca("")} /> : <VazioDaTabela icone={Package} titulo={T.semEncerrados} texto={T.semEncerradosDica} />}
                    </CartaoDaTabela>
                ) : (
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
                        {lista.map(({ m, situacao }, i) => (
                            <CartaoDoMultieventos key={m.id} multieventos={m} indice={i} encerrado={situacao.id === "encerrado"} rotulo={situacao.rotulo} cor={situacao.cor} vendidos={T.pacotes(pacotesDoMultieventos(E, m).length, pacotesDoMultieventos(E, m).reduce((s, p) => s + p.vendidos, 0))} onAbrir={(secao) => navegar(rotaDoMultieventos(m.id, secao))} />
                        ))}
                        {vigencia === "vigentes" && (
                            <button
                                type="button"
                                onClick={() => navegar("/backstage/pacotes/novo")}
                                className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-primary p-4 text-sm font-semibold text-secondary outline-focus-ring transition duration-100 ease-linear hover:border-brand hover:text-brand-secondary focus-visible:outline-2"
                            >
                                <Plus className="size-6" aria-hidden="true" />
                                {T.criar}
                            </button>
                        )}
                    </div>
                )}
            </div>
        </BackstageLayout>
    );
}

function CartaoDoMultieventos({
    multieventos: m,
    indice,
    encerrado,
    rotulo,
    cor,
    vendidos,
    onAbrir,
}: {
    multieventos: PacoteMultieventos;
    indice: number;
    encerrado: boolean;
    rotulo: string;
    cor: "gray" | "warning" | "success";
    vendidos: string;
    onAbrir: (secao: "informacoes" | "pacotes" | "aberturas" | "relatorios") => void;
}) {
    return (
        <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl bg-primary ring-1 ring-border-secondary outline-focus-ring transition duration-100 ease-linear hover:ring-brand has-[>button:focus-visible]:outline-2 has-[>button:focus-visible]:outline-offset-2">
            <button type="button" onClick={() => onAbrir("informacoes")} className="flex flex-col text-left outline-hidden after:absolute after:inset-0">
                <div className="aspect-[3/4] w-full overflow-hidden">
                    <PosterDoMultieventos multieventos={m} indice={indice} encerrado={encerrado} className="transition-transform duration-200 ease-out group-hover:scale-105" />
                </div>
                <div className="flex flex-col gap-1.5 p-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm text-tertiary">{T.vendas(diaEMes(m.inicio), diaEMes(m.fim))}</span>
                        <BadgeWithDot size="sm" type="pill-color" color={cor}>
                            {rotulo}
                        </BadgeWithDot>
                    </div>
                    <h3 className="line-clamp-3 text-sm font-semibold text-primary">{m.nome}</h3>
                    <span className="text-xs text-tertiary">{vendidos}</span>
                </div>
            </button>
            <div className="absolute top-3 right-3 z-10">
                <Dropdown.Root>
                    <ButtonUtility size="sm" color="secondary" icon={DotsVertical} tooltip={T.acoes.replace("{nome}", m.nome)} className="bg-primary/70 backdrop-blur-md" />
                    <Dropdown.Popover className="w-52" placement="bottom end">
                        <Dropdown.Menu>
                            <Dropdown.Item id="informacoes" icon={Edit05} label={T.menu.informacoes} onAction={() => onAbrir("informacoes")} />
                            <Dropdown.Item id="pacotes" icon={Package} label={T.menu.pacotes} onAction={() => onAbrir("pacotes")} />
                            <Dropdown.Item id="aberturas" icon={CalendarCheck01} label={T.menu.aberturas} onAction={() => onAbrir("aberturas")} />
                            <Dropdown.Item id="relatorios" icon={BarChart07} label={T.menu.relatorios} onAction={() => onAbrir("relatorios")} />
                        </Dropdown.Menu>
                    </Dropdown.Popover>
                </Dropdown.Root>
            </div>
        </article>
    );
}
