import { useEffect, useState, type ReactNode } from "react";
import { CheckCircle, FlipBackward, XClose } from "@untitledui/icons";
import { Dialog as AriaDialog, Modal as AriaModal, ModalOverlay as AriaModalOverlay } from "react-aria-components";
import { Tabs } from "@/components/application/tabs/tabs";
import { Badge } from "@/components/base/badges/badges";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { cx } from "@/utils/cx";
import { historicoDoIngresso, useVersaoHistorico, type Atividade } from "../data/historico-entrada";
import { ROTULO_PLATAFORMA, rotuloValidacao, type CanalValidacao, type IngressoEntrada } from "../data/ingressos-entrada";
import type { TipoImpedimento } from "../data/entrada-nova";

export interface DetalheAbertoV2 {
    ingresso: IngressoEntrada;
    evento: { nome: string; id: string };
    /** "Sessão de hoje às 20h". */
    sessao: string;
    impedimento?: TipoImpedimento;
}

type Aba = "detalhes" | "historico";

/** Copy do agente de Writing (17/12/2026). */
export const TXT_DETALHES_V2 = {
    titulo: "Detalhes do ingresso",
    fechar: "Fechar detalhes do ingresso",
    abas: { detalhes: "Detalhes", historico: "Histórico de validação" },
    secoes: { titular: "Titular", ingresso: "Ingresso", evento: "Evento e sessão" },
    status: { naoValidado: "Não validado", validado: "Validado", revenda: "Em revenda", antifraude: "Bloqueado" },
    legenda: {
        revenda: "Este ingresso está anunciado na revenda e não pode ser validado. Peça ao titular para retirar o anúncio no app ou no site e depois valide a entrada.",
        antifraude: "Este ingresso foi bloqueado pela análise de segurança da Ingresse e não pode ser validado. Oriente a pessoa a falar com o atendimento da Ingresse.",
    },
    campos: { origem: "Origem", quando: "Data e hora", responsavel: "Responsável", ponto: "Ponto de entrada" },
    naoInformado: "Não informado",
    vazio: { titulo: "Nenhuma validação ainda", descricao: "Quando a entrada for validada ou desfeita, o registro aparece aqui." },
};

/** Origem da validação: Backstage, app de validação ou integrador externo (catraca). */
export const ORIGEM: Record<CanalValidacao, string> = { backstage: "Backstage", app: "App de validação", catraca: "Integrador (catraca)" };

const ROTULO_ITEM: Partial<Record<Atividade["tipo"], string>> = {
    "validacao-backstage": "Validado no Backstage",
    "validacao-app": "Validado no app de validação",
    "validacao-catraca": "Validado por integrador (catraca)",
    "validacao-desfeita": "Validação desfeita",
};

/** Só validações e validações desfeitas: sem buscas e sem transferência (17/12/2026). */
const doHistorico = (i: IngressoEntrada) => historicoDoIngresso(i).filter((a) => ROTULO_ITEM[a.tipo]);

/**
 * Meia tela "Detalhes do ingresso" da V2: o mesmo desenho da versão em uso, com o status de revenda e antifraude e o
 * "Histórico de validação" (quem, quando, origem e desfeitas). A catraca não tem pessoa: no lugar do responsável, o
 * ponto de entrada.
 */
export function DetalhesIngressoV2({ aberto, onFechar }: { aberto: DetalheAbertoV2 | null; onFechar: () => void }) {
    const [aba, setAba] = useState<Aba>("detalhes");
    useVersaoHistorico();
    const id = aberto?.ingresso.id;
    useEffect(() => {
        if (id) setAba("detalhes");
    }, [id]);
    const historico = aberto ? doHistorico(aberto.ingresso) : [];

    return (
        <AriaModalOverlay
            isOpen={!!aberto}
            onOpenChange={(v) => !v && onFechar()}
            isDismissable
            className={({ isEntering, isExiting }) =>
                cx(
                    "fixed inset-0 z-50 flex justify-end bg-black/40 outline-hidden backdrop-blur-[2px]",
                    isEntering && "duration-300 ease-out animate-in fade-in",
                    isExiting && "duration-200 ease-in animate-out fade-out",
                )
            }
        >
            <AriaModal
                className={({ isEntering, isExiting }) =>
                    cx(
                        "tema-entrada h-full w-full bg-primary shadow-xl outline-hidden ring-1 ring-border-secondary md:max-w-[600px]",
                        isEntering && "duration-300 ease-out animate-in slide-in-from-right motion-reduce:animate-none",
                        isExiting && "duration-200 ease-in animate-out slide-out-to-right motion-reduce:animate-none",
                    )
                }
            >
                <AriaDialog aria-label={TXT_DETALHES_V2.titulo} className="flex h-full flex-col outline-hidden">
                    {aberto && (
                        <>
                            <header className="flex items-start justify-between gap-4 px-4 pt-5 md:px-6">
                                <div className="flex min-w-0 flex-col gap-1">
                                    <h2 className="text-lg font-semibold text-primary">{TXT_DETALHES_V2.titulo}</h2>
                                    <p className="truncate text-sm text-tertiary">
                                        {aberto.ingresso.nome} · {aberto.ingresso.grupo} · {aberto.ingresso.tipo}
                                    </p>
                                </div>
                                <ButtonUtility size="sm" color="tertiary" icon={XClose} tooltip="Fechar" aria-label={TXT_DETALHES_V2.fechar} onClick={onFechar} />
                            </header>
                            <Tabs selectedKey={aba} onSelectionChange={(k) => setAba(k as Aba)} className="min-h-0 flex-1">
                                <Tabs.List type="underline" size="sm" className="mt-4 border-b border-secondary px-4 md:px-6">
                                    <Tabs.Item id="detalhes">{TXT_DETALHES_V2.abas.detalhes}</Tabs.Item>
                                    <Tabs.Item id="historico" badge={historico.length || undefined}>
                                        {TXT_DETALHES_V2.abas.historico}
                                    </Tabs.Item>
                                </Tabs.List>
                                <Tabs.Panel id="detalhes" className="min-h-0 flex-1 overflow-y-auto px-4 py-5 outline-hidden md:px-6">
                                    <AbaDetalhes d={aberto} />
                                </Tabs.Panel>
                                <Tabs.Panel id="historico" className="min-h-0 flex-1 overflow-y-auto px-4 py-5 outline-hidden md:px-6">
                                    <AbaHistorico historico={historico} />
                                </Tabs.Panel>
                            </Tabs>
                        </>
                    )}
                </AriaDialog>
            </AriaModal>
        </AriaModalOverlay>
    );
}

function AbaDetalhes({ d }: { d: DetalheAbertoV2 }) {
    const { ingresso: i } = d;
    const v = i.validacao;
    const imp = !v ? d.impedimento : undefined;
    const status = v
        ? { rotulo: TXT_DETALHES_V2.status.validado, cor: "success" as const }
        : imp
          ? { rotulo: TXT_DETALHES_V2.status[imp], cor: imp === "revenda" ? ("warning" as const) : ("error" as const) }
          : { rotulo: TXT_DETALHES_V2.status.naoValidado, cor: "gray" as const };
    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm text-tertiary">Status</span>
                    <Badge size="md" type="pill-color" color={status.cor}>
                        {status.rotulo}
                    </Badge>
                </div>
                {imp && <p className="text-sm text-tertiary">{TXT_DETALHES_V2.legenda[imp]}</p>}
                {v && (
                    <dl className="grid grid-cols-[120px_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-sm">
                        <Campo rotulo={TXT_DETALHES_V2.campos.origem}>{ORIGEM[v.canal]}</Campo>
                        <Campo rotulo={TXT_DETALHES_V2.campos.quando} numerico>
                            {rotuloValidacao(v.em)}
                        </Campo>
                        <Campo rotulo={v.canal === "catraca" ? TXT_DETALHES_V2.campos.ponto : TXT_DETALHES_V2.campos.responsavel}>{v.por || TXT_DETALHES_V2.naoInformado}</Campo>
                    </dl>
                )}
            </div>
            <Secao titulo={TXT_DETALHES_V2.secoes.titular}>
                <Campo rotulo="Nome">{i.nome}</Campo>
                <Campo rotulo="E-mail">{i.email}</Campo>
                <Campo rotulo="CPF" numerico>
                    {i.documento}
                </Campo>
            </Secao>
            <Secao titulo={TXT_DETALHES_V2.secoes.ingresso}>
                <Campo rotulo="Ingresso">
                    {i.grupo} · {i.tipo}
                </Campo>
                <Campo rotulo="Origem da venda">{ROTULO_PLATAFORMA[i.plataforma]}</Campo>
                <Campo rotulo="Código" mono>
                    {i.codigo}
                </Campo>
            </Secao>
            <Secao titulo={TXT_DETALHES_V2.secoes.evento}>
                <Campo rotulo="Evento">{d.evento.nome}</Campo>
                <Campo rotulo="ID do evento" numerico>
                    {d.evento.id}
                </Campo>
                <Campo rotulo="Sessão">{d.sessao.replace(/^Sessão de /, "").replace(/^./, (c) => c.toUpperCase())}</Campo>
            </Secao>
        </div>
    );
}

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
    return (
        <section className="flex flex-col gap-3 border-t border-secondary pt-5">
            <h3 className="text-sm font-semibold text-primary">{titulo}</h3>
            <dl className="grid grid-cols-[120px_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-sm">{children}</dl>
        </section>
    );
}

function Campo({ rotulo, children, mono, numerico }: { rotulo: string; children: ReactNode; mono?: boolean; numerico?: boolean }) {
    return (
        <>
            <dt className="text-tertiary">{rotulo}</dt>
            <dd className={cx("min-w-0 break-words text-primary", mono && "font-mono", (mono || numerico) && "tabular-nums")}>{children}</dd>
        </>
    );
}

function AbaHistorico({ historico }: { historico: Atividade[] }) {
    if (historico.length === 0)
        return (
            <div className="flex flex-col items-start gap-1 rounded-xl p-4 ring-1 ring-border-secondary ring-inset">
                <p className="text-sm font-semibold text-primary">{TXT_DETALHES_V2.vazio.titulo}</p>
                <p className="text-sm text-tertiary">{TXT_DETALHES_V2.vazio.descricao}</p>
            </div>
        );
    return (
        <ol className="flex flex-col">
            {historico.map((a, n) => {
                const desfeita = a.tipo === "validacao-desfeita";
                const Icone = desfeita ? FlipBackward : CheckCircle;
                const ultimo = n === historico.length - 1;
                const catraca = a.canal === "catraca";
                return (
                    <li key={a.id} className="relative flex gap-3">
                        <div className="flex shrink-0 flex-col items-center">
                            <span className={cx("flex size-8 items-center justify-center rounded-full", desfeita ? "bg-warning-secondary" : "bg-success-secondary")}>
                                <Icone className={cx("size-4", desfeita ? "text-fg-warning-primary" : "text-fg-success-primary")} aria-hidden="true" />
                            </span>
                            {!ultimo && <span className="my-1 w-px flex-1 bg-border-secondary" aria-hidden="true" />}
                        </div>
                        <div className={cx("flex min-w-0 flex-col gap-0.5 pt-1.5", !ultimo && "pb-5")}>
                            <p className="text-sm font-semibold text-primary">{ROTULO_ITEM[a.tipo]}</p>
                            <p className="text-sm text-tertiary tabular-nums">{rotuloValidacao(a.em)}</p>
                            <p className="text-sm text-tertiary">
                                {catraca ? TXT_DETALHES_V2.campos.ponto : TXT_DETALHES_V2.campos.responsavel}: {a.por || TXT_DETALHES_V2.naoInformado}
                                {desfeita && a.canal ? ` · ${ORIGEM[a.canal]}` : ""}
                            </p>
                        </div>
                    </li>
                );
            })}
        </ol>
    );
}
