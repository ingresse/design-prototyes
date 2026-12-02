import type { ReactNode } from "react";
import { ChevronRight } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { Tooltip, TooltipTrigger } from "@/components/base/tooltip/tooltip";
import { cx } from "@/utils/cx";
import { COR_DA_PARTE, COR_DO_NEGATIVO, Secao, type ParteComDetalhe } from "./cascata";
import { CONTRATO, HOJE, contaGeral, totalizar, type Evento } from "./dados";
import { dataCurta, reais } from "./formato";
import { tituloDeTooltip } from "./dica";
import { detalhesDaDistribuicao } from "./frases";

/*
 * Topo de Finanças pedido pelo time financeiro (02/12/2026). Vale igual na Visão geral e na página
 * do evento: a organização e o evento leem a mesma tela, só muda o recorte.
 *   1. Dois cartões: "Total vendido" e "Disponível para saque" (com o botão de sacar).
 *   2. "Modelo de contrato": os prazos e as retenções que explicam as datas da tela.
 *   3. "Entenda seu saldo disponível", em dois passos:
 *        Vendido − Já sacado − Saque agendado − Taxas e devoluções + Bonificações = Saldo total
 *        Saldo total = Disponível + Em processamento + Antecipável + A liberar
 * Substitui "Confira a conta" e o "Resumo financeiro" nessas duas telas. O "Líquido" não aparece mais.
 * Os termos são os da referência do financeiro, que são os que os produtores usam, e valem em todas as telas:
 * "Já sacado", "Bonificações", "Taxas financeiras" e "A liberar" (o valor em retenção pré-evento ou antifraude).
 * A soma de Em processamento + Antecipável + A liberar é o "Total a liberar" do Calendário e do Extrato.
 */

const CARTAO = "rounded-xl shadow-xs ring-1 ring-inset";
const VERDE = "bg-success-primary ring-utility-green-200";
const VERMELHO = "bg-error-primary ring-error_subtle";

/* ---------------- 1. cartões do topo ---------------- */

interface CartoesDoTopoProps {
    vendido: number;
    disponivel: number;
    /** Saques pausados: o saldo continua na tela, o botão não. */
    bloqueado?: boolean;
    rotuloDeSacar?: string;
    aoSacar: () => void;
    /** Link discreto do cartão de vendido: a composição por evento ou o relatório de vendas. */
    linkDoVendido?: ReactNode;
}

export const CartoesDoTopo = ({ vendido, disponivel, bloqueado, rotuloDeSacar = "Sacar", aoSacar, linkDoVendido }: CartoesDoTopoProps) => {
    const apoio = disponivel < 0 ? "Negativo: sai das próximas liberações" : disponivel === 0 ? "Nada disponível agora" : bloqueado ? "Saques pausados até a confirmação da conta" : "Pronto para saque";
    return (
        <div className="grid grid-cols-2 gap-6">
            <section aria-label="Total vendido" className={cx(CARTAO, "flex flex-col gap-2 bg-primary p-6 ring-secondary")}>
                <h2 className="text-md font-semibold text-secondary">Total vendido</h2>
                <p className="text-display-md font-semibold whitespace-nowrap text-primary tabular-nums">{reais(vendido)}</p>
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                    <p className="text-md text-tertiary">Valor total com desconto</p>
                    {linkDoVendido}
                </div>
            </section>
            <section
                aria-label="Disponível para saque"
                className={cx(CARTAO, "flex items-center justify-between gap-6 p-6", disponivel > 0 ? VERDE : disponivel < 0 ? VERMELHO : "bg-primary ring-secondary")}
            >
                <div className="flex min-w-0 flex-col gap-2">
                    <h2 className={cx("text-md font-semibold", disponivel > 0 ? "text-success-primary" : disponivel < 0 ? "text-error-primary" : "text-secondary")}>Disponível para saque</h2>
                    <p className={cx("text-display-md font-semibold whitespace-nowrap tabular-nums", disponivel < 0 ? COR_DO_NEGATIVO : "text-primary")}>{reais(disponivel)}</p>
                    <p className="text-md text-tertiary">{apoio}</p>
                </div>
                <Button size="lg" color="primary" className="shrink-0" isDisabled={bloqueado || disponivel <= 0} onClick={aoSacar}>
                    {rotuloDeSacar}
                </Button>
            </section>
        </div>
    );
};

/* ---------------- 2. modelo de contrato ---------------- */

const Clausula = ({ rotulo, valor, depois }: { rotulo: string; valor: string; depois?: string }) => (
    <div className="flex items-baseline gap-2">
        <dt className="text-sm text-tertiary">{rotulo}</dt>
        <dd className="text-sm font-semibold whitespace-nowrap text-primary">
            {valor}
            {depois && <span className="font-normal text-tertiary"> {depois}</span>}
        </dd>
    </div>
);

const Divisor = () => <span aria-hidden="true" className="h-5 w-px shrink-0 bg-border-secondary" />;

const percentual = (n: number) => `${n.toLocaleString("pt-BR")}%`;

/** O contrato é da organização: a faixa é a mesma na Visão geral e em cada evento. */
export const ModeloDeContrato = () => (
    <section aria-label="Modelo de contrato" className={cx(CARTAO, "flex flex-wrap items-center gap-x-6 gap-y-2 bg-primary px-6 py-4 ring-secondary")}>
        <h2 className="text-sm font-semibold text-primary">Modelo de contrato</h2>
        <Divisor />
        <dl className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Clausula rotulo="Pix" valor={`D+${CONTRATO.pix}`} />
            <Clausula rotulo="Crédito e débito" valor={`D+${CONTRATO.cartao}`} />
            <Divisor />
            <Clausula rotulo="Retenção pré-evento" valor={percentual(CONTRATO.retencaoPreEvento)} />
            <Clausula rotulo="Retenção antifraude" valor={percentual(CONTRATO.retencaoAntifraude)} depois={`por ${CONTRATO.diasDaAntifraude} dias`} />
        </dl>
        <p className="ml-auto text-xs whitespace-nowrap text-tertiary">
            D+{CONTRATO.pix} = {CONTRATO.pix} dias após a venda
        </p>
    </section>
);

/* ---------------- 3. entenda seu saldo disponível ---------------- */

/** Fatia inteira ("78%"). Fatia que existe mas arredonda para zero vira "menos de 1%". */
const fatia = (valor: number, total: number, de: string) => {
    if (valor <= 0 || total <= 0) return undefined;
    const p = (valor / total) * 100;
    return `${p < 1 ? "menos de 1%" : `${Math.round(p)}%`} ${de}`;
};

interface Segmento {
    rotulo: string;
    valor: number;
    cor: string;
}

/**
 * Barra de proporção: só as partes positivas, na ordem das linhas abaixo dela. Cada parte mostra, ao passar
 * o mouse ou focar pelo teclado, o que é, quanto vale e a fatia. A área de toque é mais alta que a barra,
 * para a parte fina não escapar do cursor.
 */
const Barra = ({ segmentos, descricao, total, de }: { segmentos: Segmento[]; descricao: string; total: number; de: string }) => {
    const visiveis = segmentos.filter((s) => s.valor > 0);
    if (visiveis.length === 0) return null;
    return (
        <div role="group" aria-label={descricao} className="flex w-full items-center gap-0.5">
            {visiveis.map((s, i) => {
                const parte = fatia(s.valor, total, de);
                return (
                    <Tooltip key={s.rotulo} title={tituloDeTooltip(s.rotulo)} description={parte ? `${reais(s.valor)} · ${parte}` : reais(s.valor)} delay={0} closeDelay={0} arrow>
                        <TooltipTrigger
                            aria-label={`${s.rotulo}: ${reais(s.valor)}${parte ? `, ${parte}` : ""}`}
                            className="group flex h-6 min-w-2 cursor-default items-center outline-focus-ring focus-visible:outline-2"
                            style={{ flexGrow: s.valor, flexBasis: 0 }}
                        >
                            <span
                                className={cx(
                                    "h-3 w-full transition duration-100 ease-linear group-hover:h-4 group-focus-visible:h-4",
                                    i === 0 && "rounded-l-full",
                                    i === visiveis.length - 1 && "rounded-r-full",
                                    s.cor,
                                )}
                            />
                        </TooltipTrigger>
                    </Tooltip>
                );
            })}
        </div>
    );
};

const Passo = ({ titulo, apoio, lateral, children }: { titulo: string; apoio: string; lateral?: ReactNode; children: ReactNode }) => (
    <div className="flex flex-col gap-3 px-6 py-5">
        <div className="flex items-end justify-between gap-4">
            <div className="flex flex-col gap-0.5">
                <h3 className="text-xs font-semibold tracking-wide text-secondary uppercase">{titulo}</h3>
                <p className="text-sm text-tertiary">{apoio}</p>
            </div>
            {lateral}
        </div>
        {children}
    </div>
);

interface LinhaDaContaProps {
    rotulo: string;
    /** Classe de cor do ponto, a mesma da barra. */
    cor: string;
    /** Ponto vazado: a parte não está na barra (as bonificações reduzem o descontado). `cor` é a classe do contorno. */
    vazado?: boolean;
    apoio?: string;
    acoes?: ReactNode;
    valor: string;
    classeDoValor?: string;
    nota?: string;
    /** Linha em caixa: o resultado do passo. */
    destaque?: "neutro" | "verde" | "vermelho";
}

const LinhaDaConta = ({ rotulo, cor, vazado, apoio, acoes, valor, classeDoValor, nota, destaque }: LinhaDaContaProps) => (
    <div
        className={cx(
            "flex items-center justify-between gap-6",
            destaque ? cx("rounded-xl px-5 py-4 ring-1 ring-inset", destaque === "verde" ? VERDE : destaque === "vermelho" ? VERMELHO : "bg-secondary ring-primary") : "py-4",
        )}
    >
        <div className="flex min-w-0 gap-3">
            <span aria-hidden="true" className={cx("mt-1.5 size-2.5 shrink-0 rounded-full", vazado ? cx("ring-2 ring-inset", cor) : cor)} />
            <div className="flex min-w-0 flex-col gap-0.5">
                <dt className={cx("font-semibold text-primary", destaque ? "text-md" : "text-sm")}>{rotulo}</dt>
                {apoio && <dd className="text-sm text-tertiary">{apoio}</dd>}
                {acoes && <dd className="flex flex-wrap gap-2 pt-1.5">{acoes}</dd>}
            </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-0.5">
            <dd className={cx("font-semibold whitespace-nowrap tabular-nums", destaque ? "text-xl" : "text-lg", classeDoValor ?? "text-primary")}>{valor}</dd>
            {nota && <dd className="text-xs text-tertiary">{nota}</dd>}
        </div>
    </div>
);

/*
 * Passo 1 em tons neutros (é o que já saiu do vendido), com degraus largos para cada parte se separar no
 * fundo escuro; o saldo total é o branco. Passo 2 usa as cores das partes, as mesmas do Calendário.
 */
const COR = {
    sacado: "bg-utility-neutral-600",
    agendado: "bg-utility-neutral-700",
    descontado: "bg-utility-neutral-500",
    bonificacoes: "ring-fg-tertiary",
    saldoTotal: "bg-fg-primary",
};

interface EntendaSeuSaldoProps {
    /** O recorte: todos os eventos, os escolhidos no filtro ou um evento só. */
    eventos: Evento[];
    lateral?: ReactNode;
    /** Abre o painel com a composição de taxas, devoluções ou bonificações. */
    aoAbrir: (parte: ParteComDetalhe) => void;
    destinos: { saques: string; agendado: string; calendario: string };
}

export const EntendaSeuSaldo = ({ eventos, lateral, aoAbrir, destinos }: EntendaSeuSaldoProps) => {
    const t = totalizar(eventos);
    const c = contaGeral(eventos);
    const detalhes = detalhesDaDistribuicao(eventos);
    const pendente = eventos.some((e) => e.creditoPendente);
    const descontado = t.taxas + t.ajustes;
    const quando = (iso: string) => (iso === HOJE ? "hoje" : `em ${dataCurta(iso)}`);
    const link = (rotulo: string, props: { href: string } | { onClick: () => void }) => (
        <Button size="sm" color="secondary" iconTrailing={ChevronRight} {...props}>
            {rotulo}
        </Button>
    );
    const doVendido = (valor: number) => fatia(valor, t.vendido, "do vendido");
    const doSaldo = (valor: number) => fatia(valor, c.saldoTotal, "do saldo total");
    /** Parte zerada fica apagada, para o olho ir ao que tem valor. */
    const tom = (valor: number) => (valor === 0 ? "text-tertiary" : undefined);

    return (
        <Secao titulo="Entenda seu saldo disponível" lateral={lateral}>
            <p className="border-b border-secondary px-6 py-3 text-sm text-tertiary">Em dois passos: do total vendido até o saldo total e, depois, até o que está disponível para saque.</p>

            <Passo titulo="Passo 1 · Do vendido ao saldo total" apoio={t.vendido > 0 ? `A barra inteira representa os ${reais(t.vendido)} vendidos.` : "Ainda não há vendas para mostrar na barra."}>
                <Barra
                    descricao="Para onde foi o total vendido"
                    total={t.vendido}
                    de="do vendido"
                    segmentos={[
                        { rotulo: "Já sacado", valor: t.recebido, cor: COR.sacado },
                        { rotulo: "Saque agendado", valor: t.agendado, cor: COR.agendado },
                        { rotulo: "Taxas e devoluções, menos bonificações", valor: descontado - t.creditos, cor: COR.descontado },
                        { rotulo: "Saldo total", valor: c.saldoTotal, cor: COR.saldoTotal },
                    ]}
                />
                <dl className="flex flex-col">
                    <div className="flex flex-col divide-y divide-secondary border-t border-secondary">
                        <LinhaDaConta
                            rotulo="Já sacado"
                            cor={COR.sacado}
                            apoio={t.recebido > 0 ? "Já caiu na sua conta" : "Nenhum saque pago ainda"}
                            acoes={t.recebido > 0 && link("Ver no extrato", { href: destinos.saques })}
                            valor={reais(t.recebido)}
                            classeDoValor={tom(t.recebido)}
                            nota={doVendido(t.recebido)}
                        />
                        <LinhaDaConta
                            rotulo="Saque agendado"
                            cor={COR.agendado}
                            apoio={c.proximoSaque ? `${c.proximoSaque.valor === t.agendado ? "Cai" : `${reais(c.proximoSaque.valor)} caem`} na conta ${quando(c.proximoSaque.data)}` : "Nenhum saque agendado"}
                            acoes={t.agendado > 0 && link("Ver no extrato", { href: destinos.agendado })}
                            valor={reais(t.agendado)}
                            classeDoValor={tom(t.agendado)}
                            nota={doVendido(t.agendado)}
                        />
                        <LinhaDaConta
                            rotulo="Taxas e devoluções"
                            cor={COR.descontado}
                            apoio={`${reais(t.taxas)} de taxas financeiras e ${reais(t.ajustes)} de devoluções`}
                            acoes={
                                descontado > 0 && (
                                    <>
                                        {t.taxas > 0 && link("Ver taxas", { onClick: () => aoAbrir("taxas") })}
                                        {t.ajustes > 0 && link("Ver devoluções", { onClick: () => aoAbrir("ajustes") })}
                                    </>
                                )
                            }
                            valor={reais(descontado)}
                            classeDoValor={tom(descontado)}
                            nota={descontado > 0 ? "descontado" : undefined}
                        />
                        {(t.creditos > 0 || pendente) && (
                            <LinhaDaConta
                                rotulo="Bonificações"
                                cor={COR.bonificacoes}
                                vazado
                                apoio={t.creditos > 0 ? `Valores a seu favor: reduzem o total descontado para ${reais(descontado - t.creditos)}` : "Há um valor aguardando a sua nota fiscal"}
                                acoes={link("Ver detalhe", { onClick: () => aoAbrir("creditos") })}
                                valor={reais(-t.creditos)}
                                classeDoValor={t.creditos > 0 ? "text-success-primary" : "text-tertiary"}
                                nota={t.creditos > 0 ? "a seu favor" : undefined}
                            />
                        )}
                    </div>
                    <LinhaDaConta
                        rotulo="Saldo total"
                        cor={COR.saldoTotal}
                        apoio="Disponível + a liberar"
                        valor={reais(c.saldoTotal)}
                        classeDoValor={c.saldoTotal < 0 ? COR_DO_NEGATIVO : undefined}
                        nota={doVendido(c.saldoTotal)}
                        destaque="neutro"
                    />
                </dl>
            </Passo>

            <div className="border-t border-secondary">
                <Passo
                    titulo="Passo 2 · Do saldo total ao disponível para saque"
                    apoio={
                        t.disponivel < 0
                            ? "O saldo disponível para saque está negativo: a barra mostra só o que ainda vai liberar."
                            : c.saldoTotal > 0
                              ? `A barra inteira representa os ${reais(c.saldoTotal)} de saldo total.`
                              : "Não há saldo a sacar nem a liberar."
                    }
                    lateral={
                        c.aLiberar > 0 && (
                            <Button size="sm" color="secondary" iconTrailing={ChevronRight} href={destinos.calendario}>
                                Ver no calendário
                            </Button>
                        )
                    }
                >
                    <Barra
                        descricao="Como o saldo total se divide"
                        total={t.disponivel < 0 ? 0 : c.saldoTotal}
                        de="do saldo total"
                        segmentos={[
                            { rotulo: "Disponível para saque", valor: t.disponivel, cor: COR_DA_PARTE.disponivel },
                            { rotulo: "Em processamento", valor: t.processamento, cor: COR_DA_PARTE.processamento },
                            { rotulo: "Antecipável", valor: t.aLiberar, cor: COR_DA_PARTE.aLiberar },
                            { rotulo: "A liberar", valor: t.retido, cor: COR_DA_PARTE.retido },
                        ]}
                    />
                    <dl className="flex flex-col">
                        <LinhaDaConta
                            rotulo="Disponível para saque"
                            cor={t.disponivel < 0 ? "bg-utility-red-500" : COR_DA_PARTE.disponivel}
                            apoio={t.disponivel > 0 ? "Pronto para saque" : t.disponivel < 0 ? "Negativo: sai das próximas liberações" : "Nada disponível agora"}
                            valor={reais(t.disponivel)}
                            classeDoValor={t.disponivel < 0 ? COR_DO_NEGATIVO : undefined}
                            nota={t.disponivel > 0 ? doSaldo(t.disponivel) : undefined}
                            destaque={t.disponivel > 0 ? "verde" : t.disponivel < 0 ? "vermelho" : "neutro"}
                        />
                        <div className="flex flex-col divide-y divide-secondary">
                            <LinhaDaConta
                                rotulo="Em processamento"
                                cor={COR_DA_PARTE.processamento}
                                apoio={detalhes.processamento}
                                valor={reais(t.processamento)}
                                classeDoValor={tom(t.processamento)}
                                nota={t.disponivel >= 0 ? doSaldo(t.processamento) : undefined}
                            />
                            <LinhaDaConta
                                rotulo="Antecipável"
                                cor={COR_DA_PARTE.aLiberar}
                                apoio={detalhes.aLiberar}
                                valor={reais(t.aLiberar)}
                                classeDoValor={tom(t.aLiberar)}
                                nota={t.disponivel >= 0 ? doSaldo(t.aLiberar) : undefined}
                            />
                            <LinhaDaConta
                                rotulo="A liberar"
                                cor={COR_DA_PARTE.retido}
                                apoio={detalhes.retido}
                                valor={reais(t.retido)}
                                classeDoValor={tom(t.retido)}
                                nota={t.disponivel >= 0 ? doSaldo(t.retido) : undefined}
                            />
                        </div>
                    </dl>
                </Passo>
            </div>
        </Secao>
    );
};
