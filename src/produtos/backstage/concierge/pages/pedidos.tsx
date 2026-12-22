import { useState } from "react";
import { useNavigate } from "react-router";
import { Ticket01 } from "@untitledui/icons";
import { ButtonGroup, ButtonGroupItem } from "@/components/base/button-group/button-group";
import { Button } from "@/components/base/buttons/button";
import { NativeSelect } from "@/components/base/select/select-native";
import { useBreakpoint } from "@/hooks/use-breakpoint";
import { BarraDaLista, CabecalhoDaTabela, CartaoDaTabela, Celula, LinhaDaTabela, SemResultados, TituloDaLinha, VazioDaTabela } from "../../components/tabela";
import { MolduraDoConcierge, SeloDoPedido } from "../components/moldura";
import { comissao, falta, NOITES, ocupaEspaco, recebido, situacaoDoPedido, useConcierge } from "../data/concierge";
import { brl, dataEHora } from "../utils/formato";

/* Pedidos: recebido, a receber, quem vendeu, comissão e prazo (CNC-40 a CNC-42). */

type Filtro = "todos" | "cobrar" | "vencido" | "quitado";

const FILTROS: { id: Filtro; rotulo: string }[] = [
    { id: "todos", rotulo: "Todos" },
    { id: "cobrar", rotulo: "A receber" },
    { id: "vencido", rotulo: "Vencidos" },
    { id: "quitado", rotulo: "Quitados" },
];

export function PedidosDoConcierge() {
    const estado = useConcierge();
    const navigate = useNavigate();
    const desktop = useBreakpoint("md");
    const [busca, setBusca] = useState("");
    const [filtro, setFiltro] = useState<Filtro>("todos");

    const ativos = estado.pedidos.filter(ocupaEspaco);
    const soma = (f: (p: (typeof ativos)[number]) => number) => ativos.reduce((s, p) => s + f(p), 0);
    const nomeDoEspaco = (id: string) => estado.espacos.find((e) => e.id === id)?.nome ?? id;

    const linhas = estado.pedidos
        .filter((p) => {
            const s = situacaoDoPedido(p);
            if (filtro === "cobrar" && !["aguardando", "parcial", "vencido"].includes(s)) return false;
            if (filtro === "vencido" && s !== "vencido") return false;
            if (filtro === "quitado" && s !== "quitado") return false;
            return `${p.titular.nome} ${nomeDoEspaco(p.espacoId)} ${p.vendedor.nome} ${p.id}`.toLowerCase().includes(busca.trim().toLowerCase());
        })
        // O que pede ação primeiro: vencidos, depois pelo prazo mais próximo.
        .sort((a, b) => Number(situacaoDoPedido(b) === "vencido") - Number(situacaoDoPedido(a) === "vencido") || Date.parse(a.prazo) - Date.parse(b.prazo));

    return (
        <MolduraDoConcierge aba="pedidos">
            <dl className="grid grid-cols-2 gap-4 md:grid-cols-3">
                {[
                    ["Recebido", soma(recebido)],
                    ["A receber", soma(falta)],
                    ["Comissão a pagar", soma((p) => (p.comissaoPagaEm ? 0 : comissao(p)))],
                ].map(([rotulo, valor]) => (
                    <div key={rotulo} className="flex flex-col gap-1">
                        <dt className="text-sm text-tertiary">{rotulo}</dt>
                        <dd className="text-display-xs font-semibold text-primary tabular-nums">{brl(valor as number)}</dd>
                    </div>
                ))}
            </dl>
            <BarraDaLista
                busca={{
                    valor: busca,
                    onChange: setBusca,
                    placeholder: "Titular, espaço ou vendedor",
                }}
                filtro={
                    desktop ? (
                        <ButtonGroup
                            aria-label="Situação"
                            selectedKeys={[filtro]}
                            disallowEmptySelection
                            onSelectionChange={(k) => setFiltro(([...k][0] as Filtro) ?? "todos")}
                        >
                            {FILTROS.map((f) => (
                                <ButtonGroupItem key={f.id} id={f.id}>
                                    {f.rotulo}
                                </ButtonGroupItem>
                            ))}
                        </ButtonGroup>
                    ) : (
                        <NativeSelect
                            aria-label="Situação"
                            value={filtro}
                            onChange={(e) => setFiltro(e.target.value as Filtro)}
                            options={FILTROS.map((f) => ({ label: f.rotulo, value: f.id }))}
                        />
                    )
                }
            />
            {estado.pedidos.length === 0 ? (
                <VazioDaTabela
                    icone={Ticket01}
                    titulo="Nenhum pedido ainda"
                    texto="Reserve um espaço no mapa para gerar o primeiro."
                    acao={<Button onClick={() => navigate("/backstage/concierge")}>Abrir o mapa</Button>}
                />
            ) : (
                <CartaoDaTabela>
                    <CabecalhoDaTabela>
                        <span className="flex-1">Pedido</span>
                        <span className="w-28 text-right">Recebido</span>
                        <span className="w-28 text-right">A receber</span>
                        <span className="w-28 text-right">Comissão</span>
                        <span className="w-32">Prazo</span>
                        <span className="w-44">Situação</span>
                    </CabecalhoDaTabela>
                    {linhas.length === 0 ? (
                        <SemResultados texto="Nenhum pedido com essa busca ou filtro." onLimpar={() => (setBusca(""), setFiltro("todos"))} />
                    ) : (
                        <ul className="divide-y divide-secondary">
                            {linhas.map((p) => (
                                <LinhaDaTabela key={p.id} interativa className="relative flex-col @min-[44rem]:flex-row">
                                    {/* A linha inteira abre o pedido; o link é o nome. */}
                                    <TituloDaLinha
                                        titulo={
                                            <a
                                                href={`/backstage/concierge/pedidos/${p.id}`}
                                                onClick={(e) => (e.preventDefault(), navigate(`/backstage/concierge/pedidos/${p.id}`))}
                                                className="outline-focus-ring after:absolute after:inset-0 focus-visible:outline-2"
                                            >
                                                {nomeDoEspaco(p.espacoId)}, {p.titular.nome}
                                            </a>
                                        }
                                        apoio={`${NOITES.find((n) => n.id === p.noiteId)?.rotulo}, ${p.vendedor.nome}`}
                                    />
                                    <Celula rotulo="Recebido" numero className="@min-[44rem]:w-28">
                                        {brl(recebido(p))}
                                    </Celula>
                                    <Celula rotulo="A receber" numero className="@min-[44rem]:w-28">
                                        {brl(falta(p))}
                                    </Celula>
                                    <Celula rotulo="Comissão" numero className="@min-[44rem]:w-28">
                                        {brl(comissao(p))}
                                    </Celula>
                                    <Celula rotulo="Prazo" className="@min-[44rem]:w-32">
                                        {situacaoDoPedido(p) === "quitado" ? "Quitado" : dataEHora(p.prazo)}
                                    </Celula>
                                    <Celula rotulo="Situação" className="@min-[44rem]:w-44">
                                        <SeloDoPedido situacao={situacaoDoPedido(p)} />
                                    </Celula>
                                </LinhaDaTabela>
                            ))}
                        </ul>
                    )}
                </CartaoDaTabela>
            )}
        </MolduraDoConcierge>
    );
}
