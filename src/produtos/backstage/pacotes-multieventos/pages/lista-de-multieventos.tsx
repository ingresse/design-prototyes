import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { BarChart07, CalendarCheck01, DotsVertical, Edit05, Package, Plus, SearchLg } from "@untitledui/icons";
import { BadgeWithDot } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Dropdown } from "@/components/base/dropdown/dropdown";
import { InputBase } from "@/components/base/input/input";
import { Select } from "@/components/base/select/select";
import { situacaoDoMultieventos, usePacotesMultieventos, type PacoteMultieventos } from "@/plataforma";
import { BackstageLayout } from "../../components/Backstage";
import { CabecalhoDaPagina } from "../../components/cabecalho-da-pagina";
import { CartaoDaTabela, SemResultados, VazioDaTabela } from "../../components/tabela";
import { PosterDoMultieventos } from "../components/poster-do-multieventos";
import { rotaDoMultieventos } from "../data/plataforma";

/*
 * Pacotes multieventos da organização (menu da organização › Pacotes, PMV-01 e PMV-02): cartões com
 * capa, iguais aos de Seus eventos do AWA: busca e um filtro de status ao lado (Todos por padrão).
 * Os encerrados (último jogo já aconteceu) vêm por último.
 */

const T = {
    titulo: "Pacotes multieventos",
    criar: "Criar pacote multieventos",
    buscar: "Buscar pacote multieventos",
    filtro: "Filtrar por status",
    todos: "Todos",
    semNada: "Nenhum pacote multieventos ainda",
    semNadaDica: "Crie o primeiro para vender vários jogos juntos com desconto.",
    nada: "Nenhum pacote multieventos com esse nome ou status.",
    acoes: "Ações de {nome}",
    menu: { informacoes: "Informações", pacotes: "Pacotes", aberturas: "Aberturas de vendas", relatorios: "Relatórios" },
    periodo: (inicio: string, fim: string) => `${inicio} a ${fim}`,
};

const diaEMes = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });

export function ListaDeMultieventos() {
    const E = usePacotesMultieventos();
    const navegar = useNavigate();
    const [status, setStatus] = useState("todos");
    const [busca, setBusca] = useState("");

    // Encerrados por último; o resto na ordem do cadastro.
    const todos = useMemo(() => {
        const xs = E.multieventos.map((m) => ({ m, situacao: situacaoDoMultieventos(m) }));
        return [...xs.filter((x) => x.situacao.id !== "encerrado"), ...xs.filter((x) => x.situacao.id === "encerrado")];
    }, [E]);
    // Opções do filtro: Todos e os status que existem na lista (sem o complemento ", só pelo link").
    const opcoes = useMemo(() => {
        const vistos = new Map<string, string>();
        todos.forEach(({ situacao }) => !vistos.has(situacao.id) && vistos.set(situacao.id, situacao.id === "a-venda" ? "À venda" : situacao.id === "sem-abertura-vigente" ? "Sem abertura vigente" : situacao.rotulo));
        return [{ id: "todos", label: T.todos }, ...[...vistos].map(([id, label]) => ({ id, label }))];
    }, [todos]);
    const termo = busca.trim().toLowerCase();
    const lista = todos.filter((x) => (status === "todos" || x.situacao.id === status) && (!termo || x.m.nome.toLowerCase().includes(termo)));

    return (
        <BackstageLayout showEventContext={false} activeProducer="pacotes">
            <div className="flex w-full min-w-0 flex-col gap-6">
                <CabecalhoDaPagina
                    titulo={T.titulo}
                    acoes={
                        <Button size="md" iconLeading={Plus} href="/backstage/pacotes/novo">
                            {T.criar}
                        </Button>
                    }
                />
                <div className="flex flex-wrap items-center gap-3">
                    <div className="w-full sm:w-96">
                        <InputBase size="sm" icon={SearchLg} aria-label={T.buscar} placeholder={T.buscar} value={busca} onChange={(v: unknown) => setBusca(typeof v === "string" ? v : "")} />
                    </div>
                    <div className="w-full sm:w-48">
                        <Select size="sm" aria-label={T.filtro} items={opcoes} selectedKey={status} onSelectionChange={(k) => k != null && setStatus(String(k))}>
                            {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                        </Select>
                    </div>
                </div>

                {!lista.length ? (
                    <CartaoDaTabela>
                        {termo || status !== "todos" ? (
                            <SemResultados
                                texto={T.nada}
                                onLimpar={() => {
                                    setBusca("");
                                    setStatus("todos");
                                }}
                            />
                        ) : (
                            <VazioDaTabela icone={Package} titulo={T.semNada} texto={T.semNadaDica} />
                        )}
                    </CartaoDaTabela>
                ) : (
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
                        {lista.map(({ m, situacao }, i) => (
                            <CartaoDoMultieventos key={m.id} multieventos={m} indice={i} encerrado={situacao.id === "encerrado"} rotulo={situacao.rotulo} cor={situacao.cor} onAbrir={(secao) => navegar(rotaDoMultieventos(m.id, secao))} />
                        ))}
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
    onAbrir,
}: {
    multieventos: PacoteMultieventos;
    indice: number;
    encerrado: boolean;
    rotulo: string;
    cor: "gray" | "warning" | "success" | "error";
    onAbrir: (secao: "informacoes" | "pacotes" | "aberturas" | "relatorios") => void;
}) {
    return (
        <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl bg-primary ring-1 ring-border-secondary outline-focus-ring transition duration-100 ease-linear hover:ring-brand has-[>button:focus-visible]:outline-2 has-[>button:focus-visible]:outline-offset-2">
            <button type="button" onClick={() => onAbrir("informacoes")} className="flex flex-col text-left outline-hidden after:absolute after:inset-0">
                <div className="aspect-[3/4] w-full overflow-hidden">
                    <PosterDoMultieventos multieventos={m} indice={indice} encerrado={encerrado} className="transition-transform duration-200 ease-out group-hover:scale-105" />
                </div>
                <div className="flex flex-col gap-3 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm text-tertiary">{T.periodo(diaEMes(m.inicio), diaEMes(m.fim))}</span>
                        <BadgeWithDot size="sm" type="pill-color" color={cor}>
                            {rotulo}
                        </BadgeWithDot>
                    </div>
                    <h3 className="line-clamp-2 text-md font-bold text-primary">{m.nome}</h3>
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
