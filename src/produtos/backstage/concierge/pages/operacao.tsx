import { useState } from "react";
import { Users01 } from "@untitledui/icons";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { NativeSelect } from "@/components/base/select/select-native";
import { BarraDaLista, CartaoDaTabela, SemResultados, VazioDaTabela } from "../../components/tabela";
import { EscolhaDaNoite, MolduraDoConcierge, SeloDoPedido } from "../components/moldura";
import { entregarPulseiras, falta, fazerCheckIn, NOITES, ocupaEspaco, situacaoDoPedido, useConcierge } from "../data/concierge";
import { brl, plural } from "../utils/formato";

/* Operação: a noite, a lista de nomes, a entrada do titular e as pulseiras (CNC-50 a CNC-53). */

export function OperacaoDoConcierge() {
    const estado = useConcierge();
    const [noiteId, setNoiteId] = useState(NOITES[0].id);
    const [busca, setBusca] = useState("");

    const daNoite = estado.pedidos
        .filter((p) => p.noiteId === noiteId && ocupaEspaco(p))
        .map((p) => ({
            pedido: p,
            espaco: estado.espacos.find((e) => e.id === p.espacoId)!,
        }))
        .sort((a, b) => a.espaco.nome.localeCompare(b.espaco.nome, "pt-BR", { numeric: true }));

    const termo = busca.trim().toLowerCase();
    const linhas = daNoite.filter(({ pedido, espaco }) =>
        `${espaco.nome} ${pedido.titular.nome} ${pedido.cotas.map((c) => c.nome).join(" ")}`.toLowerCase().includes(termo),
    );
    const liberados = daNoite.filter(({ pedido }) => situacaoDoPedido(pedido) === "quitado");

    return (
        <MolduraDoConcierge aba="operacao">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <EscolhaDaNoite noiteId={noiteId} onChange={setNoiteId} />
                <p className="text-sm text-tertiary" role="status">
                    {liberados.length} de {plural(daNoite.length, "espaço liberado", "espaços liberados")} para entrar
                </p>
            </div>
            {daNoite.length === 0 ? (
                <VazioDaTabela icone={Users01} titulo="Nenhum espaço reservado nesta noite" texto="Os nomes aparecem aqui depois da reserva ou da compra." />
            ) : (
                <>
                    <BarraDaLista
                        busca={{
                            valor: busca,
                            onChange: setBusca,
                            placeholder: "Nome ou espaço",
                        }}
                    />
                    <CartaoDaTabela>
                        {linhas.length === 0 ? (
                            <SemResultados texto="Nenhum nome ou espaço com essa busca." onLimpar={() => setBusca("")} />
                        ) : (
                            <ul className="divide-y divide-secondary">
                                {linhas.map(({ pedido, espaco }) => {
                                    const liberado = situacaoDoPedido(pedido) === "quitado";
                                    const nomes = [...new Set([pedido.titular.nome, ...pedido.cotas.map((c) => c.nome).filter(Boolean)])];
                                    return (
                                        <li key={pedido.id} className="flex flex-col gap-3 px-5 py-4 md:px-6">
                                            <div className="flex flex-wrap items-center justify-between gap-3">
                                                <h2 className="text-sm font-semibold text-primary">
                                                    {espaco.nome}, {pedido.titular.nome}
                                                </h2>
                                                <SeloDoPedido situacao={situacaoDoPedido(pedido)} />
                                            </div>
                                            <p className="text-sm text-tertiary">
                                                Lista ({nomes.length} de {espaco.capacidade}): {nomes.join(", ")}
                                            </p>
                                            {liberado ? (
                                                <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                                                    <Checkbox label="Titular chegou" isSelected={pedido.checkIn} onChange={(v) => fazerCheckIn(pedido.id, v)} />
                                                    <NativeSelect
                                                        aria-label={`Pulseiras entregues em ${espaco.nome}`}
                                                        size="sm"
                                                        value={String(pedido.pulseiras)}
                                                        onChange={(e) => entregarPulseiras(pedido.id, Number(e.target.value))}
                                                        options={Array.from({ length: espaco.capacidade + 1 }, (_, i) => ({
                                                            label: `${i} de ${espaco.capacidade} pulseiras`,
                                                            value: String(i),
                                                        }))}
                                                    />
                                                </div>
                                            ) : (
                                                <p className="text-sm text-error-primary">Não libere a entrada: falta {brl(falta(pedido))}.</p>
                                            )}
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </CartaoDaTabela>
                </>
            )}
        </MolduraDoConcierge>
    );
}
