import { Fragment } from "react";
import { Edit01, Plus, Ticket01 } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import type { Recorrencia } from "@/plataforma";
import { CabecalhoDaTabela, CartaoDaTabela, Celula, LinhaDaTabela, TituloDaLinha, VazioDaTabela } from "../../components/tabela";
import { formatarMoeda, formatarNumero } from "../data/textos";

/*
 * O modelo de ingressos (REC-20): grupos e ingressos que toda sessão tem, com preço e estoque por sessão.
 * É o que se edita uma vez para mudar centenas de sessões; a sessão só guarda o que tiver de diferente.
 */

export const ROTULO_DO_BENEFICIO = { inteira: "Inteira", "meia-entrada": "Meia-entrada" } as const;

export function ModeloDeIngressos({ recorrencia: r, onEditar }: { recorrencia: Recorrencia; onEditar: () => void }) {
    const vazio = r.modelo.length === 0;
    return (
        <section aria-labelledby="titulo-modelo" className="flex flex-col gap-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div className="flex flex-col gap-1">
                    <h2 id="titulo-modelo" className="text-lg font-semibold text-primary">
                        Modelo de ingressos
                    </h2>
                    <p className="text-sm text-tertiary">Toda sessão nasce com estes ingressos. Mudou aqui, as sessões futuras recebem.</p>
                </div>
                {!vazio && (
                    <Button color="secondary" size="sm" iconLeading={Edit01} onClick={onEditar}>
                        Editar modelo
                    </Button>
                )}
            </div>

            <CartaoDaTabela>
                {vazio ? (
                    <VazioDaTabela
                        icone={Ticket01}
                        titulo="Crie o modelo de ingressos"
                        texto="Grupos e ingressos que toda sessão vai ter, com preço e estoque por sessão. Depois dá para ajustar uma sessão só."
                        acao={
                            <Button size="md" iconLeading={Plus} onClick={onEditar}>
                                Criar modelo
                            </Button>
                        }
                    />
                ) : (
                    <>
                        <CabecalhoDaTabela>
                            <span className="flex-1">Ingresso</span>
                            <span className="w-28 text-right">Preço</span>
                            <span className="w-40 text-right">Estoque por sessão</span>
                            <span className="w-36 text-right">Máximo por pedido</span>
                        </CabecalhoDaTabela>
                        <ul className="divide-y divide-secondary">
                            {r.modelo.map((g) => (
                                <Fragment key={g.id}>
                                    {/* O grupo como faixa de título dentro do cartão, sem outro cartão em volta (um nível de contêiner). */}
                                    <li className="flex flex-wrap items-baseline gap-x-2 bg-secondary_subtle px-5 py-2 md:px-6">
                                        <span className="text-sm font-semibold text-secondary">{g.nome}</span>
                                        {g.acesso && <span className="text-sm text-tertiary">Acesso pelo {g.acesso}</span>}
                                    </li>
                                    {g.ingressos.map((t) => (
                                        <LinhaDaTabela key={t.id} className="flex-col @min-[44rem]:flex-row">
                                            <TituloDaLinha
                                                titulo={t.nome}
                                                apoio={
                                                    // Inteira é o normal e não ganha rótulo; meia-entrada só quando o nome não diz.
                                                    [t.beneficio === "meia-entrada" && !/meia/i.test(t.nome) ? ROTULO_DO_BENEFICIO[t.beneficio] : null, !t.ativo ? "Fora da venda em todas as sessões" : null]
                                                        .filter(Boolean)
                                                        .join(". ") || undefined
                                                }
                                            />
                                            <Celula rotulo="Preço" numero className="@min-[44rem]:w-28">
                                                {t.preco ? formatarMoeda(t.preco) : "Gratuito"}
                                            </Celula>
                                            <Celula rotulo="Estoque por sessão" numero className="@min-[44rem]:w-40">
                                                {formatarNumero(t.estoque)}
                                            </Celula>
                                            <Celula rotulo="Máximo por pedido" numero className="@min-[44rem]:w-36">
                                                {t.limitePorPedido ? formatarNumero(t.limitePorPedido) : "Sem limite"}
                                            </Celula>
                                        </LinhaDaTabela>
                                    ))}
                                </Fragment>
                            ))}
                        </ul>
                    </>
                )}
            </CartaoDaTabela>
        </section>
    );
}
