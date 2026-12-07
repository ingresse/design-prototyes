import { useState } from "react";
import { CalendarPlus01, Plus } from "@untitledui/icons";
import { BadgeWithDot } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { dataCurtaDoPacote, estadoDaAbertura, multieventosEncerrado, PUBLICOS_DO_PACOTE, situacaoDoPacote, type AberturaDePacotes } from "@/plataforma";
import { CabecalhoDaPagina } from "../../components/cabecalho-da-pagina";
import { CabecalhoDaTabela, CartaoDaTabela, Celula, LinhaDaTabela, TituloDaLinha, VazioDaTabela } from "../../components/tabela";
import { MolduraDoMultieventos } from "../components/moldura-do-multieventos";
import { PainelDaAberturaDePacotes } from "../components/painel-da-abertura-de-pacotes";
import { useMultieventosDaRota } from "../data/plataforma";

/*
 * Aberturas de vendas do pacote multieventos (PMV-50 a PMV-56): uma por público e período. Cada
 * pacote que não vende aparece com o selo e o motivo; a abertura conta quantos estão sem vender.
 */

const T = {
    titulo: "Aberturas de vendas",
    subtitulo: "Quando e para quem cada pacote vende. Sem abertura, os pacotes não aparecem no site.",
    nova: "Nova abertura",
    vazio: "Nenhuma abertura de vendas",
    vazioDica: "Sem abertura, os pacotes não aparecem no site. Crie uma para cada público (ex.: pré-venda de sócios e venda geral).",
    colunas: { abertura: "Abertura", publico: "Vender para", pacotes: "Pacotes", periodo: "Período", situacao: "Situação" },
    canal: "Canal: site",
    ate: (d: string) => `até ${d}`,
    estados: { vigente: "Vigente", agendada: "Agendada", encerrada: "Encerrada" },
    semVender: (n: number) => `${n} ${n === 1 ? "pacote" : "pacotes"} sem vender`,
    editar: "Editar",
    editarAria: (nome: string) => `Editar ${nome}`,
};

export function AberturasDoMultieventos() {
    const { E, multieventos: m } = useMultieventosDaRota();
    const [painel, setPainel] = useState<{ abertura?: AberturaDePacotes } | null>(null);
    if (!m) return null;
    const encerrado = multieventosEncerrado(m);

    return (
        <MolduraDoMultieventos multieventos={m} atual="aberturas">
            <CabecalhoDaPagina
                titulo={T.titulo}
                subtitulo={T.subtitulo}
                acoes={
                    !encerrado &&
                    m.aberturas.length > 0 && (
                        <Button size="md" iconLeading={Plus} onClick={() => setPainel({})}>
                            {T.nova}
                        </Button>
                    )
                }
            />
            <CartaoDaTabela>
                {!m.aberturas.length ? (
                    <VazioDaTabela
                        icone={CalendarPlus01}
                        titulo={T.vazio}
                        texto={T.vazioDica}
                        acao={
                            !encerrado && (
                                <Button iconLeading={Plus} onClick={() => setPainel({})}>
                                    {T.nova}
                                </Button>
                            )
                        }
                    />
                ) : (
                    <>
                        <CabecalhoDaTabela>
                            <span className="min-w-0 flex-[1.5]">{T.colunas.abertura}</span>
                            <span className="w-36 shrink-0">{T.colunas.publico}</span>
                            <span className="min-w-0 flex-[2]">{T.colunas.pacotes}</span>
                            <span className="w-36 shrink-0">{T.colunas.periodo}</span>
                            <span className="w-36 shrink-0">{T.colunas.situacao}</span>
                            <span className="w-20 shrink-0" />
                        </CabecalhoDaTabela>
                        <ul className="divide-y divide-secondary">
                            {m.aberturas.map((a) => {
                                const pacotes = a.pacotes.map((id) => E.pacotes.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => !!p);
                                const situacoes = pacotes.map((p) => situacaoDoPacote(E, p));
                                const semVender = situacoes.filter((s) => s.id !== "a-venda").length;
                                const estado = estadoDaAbertura(a);
                                return (
                                    <LinhaDaTabela key={a.id} className="flex-wrap @min-[44rem]:flex-nowrap">
                                        <TituloDaLinha className="w-full @min-[44rem]:w-auto @min-[44rem]:flex-[1.5]" titulo={a.nome} apoio={T.canal} />
                                        <Celula rotulo={T.colunas.publico} className="w-full shrink-0 @min-[44rem]:w-36">
                                            {PUBLICOS_DO_PACOTE[a.publico]}
                                        </Celula>
                                        <div className="flex w-full min-w-0 @min-[44rem]:w-auto @min-[44rem]:flex-[2] flex-col gap-1 text-sm text-primary">
                                            {pacotes.map((p, i) => (
                                                <div key={p.id} className="flex flex-wrap items-center gap-2">
                                                    <span>{p.nome}</span>
                                                    {situacoes[i].id !== "a-venda" && situacoes[i].id !== "agendado" && (
                                                        <span title={situacoes[i].motivo}>
                                                            <BadgeWithDot size="sm" type="pill-color" color={situacoes[i].cor}>
                                                                {situacoes[i].rotulo}
                                                            </BadgeWithDot>
                                                        </span>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                        <Celula rotulo={T.colunas.periodo} className="w-full shrink-0 @min-[44rem]:w-36">
                                            {dataCurtaDoPacote(a.inicio)}
                                            <span className="block text-xs text-tertiary">{T.ate(dataCurtaDoPacote(a.fim))}</span>
                                        </Celula>
                                        <div className="flex w-full shrink-0 @min-[44rem]:w-36 flex-col items-start gap-1">
                                            <BadgeWithDot size="sm" type="pill-color" color={estado === "vigente" ? "success" : estado === "agendada" ? "blue" : "gray"}>
                                                {T.estados[estado]}
                                            </BadgeWithDot>
                                            {semVender > 0 && <span className="text-xs text-warning-primary">{T.semVender(semVender)}</span>}
                                        </div>
                                        <div className="w-20 shrink-0 text-right">
                                            {!encerrado && (
                                                <Button size="sm" color="secondary" aria-label={T.editarAria(a.nome)} onClick={() => setPainel({ abertura: a })}>
                                                    {T.editar}
                                                </Button>
                                            )}
                                        </div>
                                    </LinhaDaTabela>
                                );
                            })}
                        </ul>
                    </>
                )}
            </CartaoDaTabela>
            {painel && <PainelDaAberturaDePacotes E={E} multieventos={m} abertura={painel.abertura} onFechar={() => setPainel(null)} />}
        </MolduraDoMultieventos>
    );
}
