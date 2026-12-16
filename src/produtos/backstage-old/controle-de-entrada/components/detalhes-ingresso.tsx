import { useEffect, useState, type FC, type ReactNode } from "react";
import { AlertTriangle, CheckCircle, FlipBackward, InfoCircle, SearchLg, SwitchHorizontal01, XClose } from "@untitledui/icons";
import { Dialog as AriaDialog, Modal as AriaModal, ModalOverlay as AriaModalOverlay } from "react-aria-components";
import { Tabs } from "@/components/application/tabs/tabs";
import { Badge } from "@/components/base/badges/badges";
import { ButtonGroup, ButtonGroupItem } from "@/components/base/button-group/button-group";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { cx } from "@/utils/cx";
import { ehBusca, ehValidacao, historicoDoIngresso, useVersaoHistorico, type Atividade, type TipoAtividade } from "../data/historico-entrada";
import { ROTULO_CANAL, ROTULO_PLATAFORMA, rotuloValidacao, type IngressoEntrada } from "../data/ingressos-entrada";

/** O que a meia tela precisa do resultado da busca. */
export interface DetalheAberto {
    ingresso: IngressoEntrada;
    evento: { nome: string; id: string; capa?: string };
    /** "Sessão de hoje às 20h". */
    sessao: string;
    /** Entrada da sessão ainda fechada: "Abre amanhã às 8h". */
    entradaFechada?: string;
}

type Aba = "detalhes" | "historico";
type FiltroHistorico = "tudo" | "validacoes" | "buscas";

/** Copy do agente de Writing (16/12/2026). "Histórico de atividades" é o nome do pedido; o agente sugeriu "Histórico". */
const TXT = {
    titulo: "Detalhes do ingresso",
    fechar: "Fechar detalhes do ingresso",
    abas: { detalhes: "Detalhes", historico: "Histórico de atividades" },
    secoes: { titular: "Titular", ingresso: "Ingresso", evento: "Evento e sessão", transferencia: "Transferência", validacao: "Validação" },
    status: { naoValidado: "Não validado", validado: "Validado", transferencia: "Transferência pendente", fechada: "Entrada ainda fechada" },
    semValidacao: "Este ingresso ainda não foi validado.",
    aviso: {
        titulo: "Transferência pendente",
        corpo: "Este ingresso foi enviado para outra pessoa, que ainda não aceitou. A entrada só pode ser validada depois que a transferência for aceita ou cancelada no app.",
        orientar: "O que dizer ao participante",
        recebeu: ["Se recebeu o ingresso:", "“Aceite a transferência no app da Ingresse.”"],
        enviou: ["Se enviou o ingresso:", "“Cancele a transferência no app. O ingresso volta para a sua conta.”"],
        nota: "Depois, busque de novo para validar a entrada. A transferência não pode ser cancelada pelo Backstage.",
    },
    nota: "Buscas por nome ou CPF aparecem em todos os ingressos do titular. Não indicam que este ingresso foi aberto ou validado.",
    filtros: { tudo: "Tudo", validacoes: "Validações", buscas: "Buscas" } as Record<FiltroHistorico, string>,
    vazio: {
        tudo: { titulo: "Nenhuma atividade ainda", descricao: "Buscas e validações deste ingresso aparecem aqui." },
        validacoes: { titulo: "Nenhuma validação", descricao: "Este ingresso ainda não foi validado." },
        buscas: { titulo: "Nenhuma busca", descricao: "Ninguém buscou este ingresso ou o titular até agora." },
        acao: "Ver tudo",
    },
};

const ROTULO_ATIVIDADE: Record<TipoAtividade, string> = {
    "busca-cpf": "Busca pelo CPF do titular",
    "busca-nome": "Busca pelo nome do titular",
    "busca-codigo": "Busca pelo código do ingresso",
    "validacao-backstage": "Validado no Backstage",
    "validacao-app": "Validado no app",
    "validacao-catraca": "Validado na catraca",
    "validacao-desfeita": "Validação desfeita",
    "transferencia-enviada": "Transferência enviada",
};

/**
 * Meia tela lateral com os detalhes de um ingresso, aberta pela linha (16/12/2026). Mesmo desenho da meia tela do
 * Backstage (Detalhes do pedido, em Cortesias): sobre a lista, que fica como estava (busca, recorte, filtro, página).
 * Só consulta: validar e desfazer continuam na linha. No celular ocupa a tela toda.
 */
export function DetalhesIngresso({ aberto, foco, onFechar }: { aberto: DetalheAberto | null; foco?: "transferencia"; onFechar: () => void }) {
    const [aba, setAba] = useState<Aba>("detalhes");
    const [filtro, setFiltro] = useState<FiltroHistorico>("tudo");
    useVersaoHistorico();
    const id = aberto?.ingresso.id;
    // Cada ingresso abre em "Detalhes", com o histórico em "Tudo".
    useEffect(() => {
        if (id) {
            setAba("detalhes");
            setFiltro("tudo");
        }
    }, [id, foco]);

    const historico = aberto ? historicoDoIngresso(aberto.ingresso) : [];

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
                <AriaDialog aria-label={TXT.titulo} className="flex h-full flex-col outline-hidden">
                    {aberto && (
                        <>
                            <header className="flex items-start justify-between gap-4 px-4 pt-5 md:px-6">
                                <div className="flex min-w-0 flex-col gap-1">
                                    <h2 className="text-lg font-semibold text-primary">{TXT.titulo}</h2>
                                    <p className="truncate text-sm text-tertiary">
                                        {aberto.ingresso.nome} · {aberto.ingresso.grupo} · {aberto.ingresso.tipo}
                                    </p>
                                </div>
                                <ButtonUtility size="sm" color="tertiary" icon={XClose} tooltip="Fechar" aria-label={TXT.fechar} onClick={onFechar} />
                            </header>

                            <Tabs selectedKey={aba} onSelectionChange={(k) => setAba(k as Aba)} className="min-h-0 flex-1">
                                <Tabs.List type="underline" size="sm" className="mt-4 border-b border-secondary px-4 md:px-6">
                                    <Tabs.Item id="detalhes">{TXT.abas.detalhes}</Tabs.Item>
                                    <Tabs.Item id="historico" badge={historico.length || undefined}>
                                        {TXT.abas.historico}
                                    </Tabs.Item>
                                </Tabs.List>
                                <Tabs.Panel id="detalhes" className="min-h-0 flex-1 overflow-y-auto px-4 py-5 outline-hidden md:px-6">
                                    <AbaDetalhes d={aberto} />
                                </Tabs.Panel>
                                <Tabs.Panel id="historico" className="min-h-0 flex-1 overflow-y-auto px-4 py-5 outline-hidden md:px-6">
                                    <AbaHistorico historico={historico} filtro={filtro} onFiltro={setFiltro} />
                                </Tabs.Panel>
                            </Tabs>
                        </>
                    )}
                </AriaDialog>
            </AriaModal>
        </AriaModalOverlay>
    );
}

/* ------------------------------ Aba Detalhes ------------------------------ */

function AbaDetalhes({ d }: { d: DetalheAberto }) {
    const { ingresso: i } = d;
    const t = i.transferencia && !i.validacao ? i.transferencia : null;
    const v = i.validacao;
    const status = v
        ? { rotulo: TXT.status.validado, cor: "success" as const }
        : t
          ? { rotulo: TXT.status.transferencia, cor: "warning" as const }
          : d.entradaFechada
            ? { rotulo: TXT.status.fechada, cor: "gray" as const }
            : { rotulo: TXT.status.naoValidado, cor: "gray" as const };

    return (
        <div className="flex flex-col gap-6">
            {/* O status vem primeiro: é o que a portaria procura ao abrir. */}
            <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm text-tertiary">Status</span>
                <Badge size="md" type="pill-color" color={status.cor}>
                    {status.rotulo}
                </Badge>
                {d.entradaFechada && !v && !t && <span className="text-sm text-tertiary">{d.entradaFechada}</span>}
            </div>

            {t && (
                <section role="note" aria-labelledby="aviso-transferencia" className="flex gap-3 rounded-xl bg-secondary p-4 ring-1 ring-border-secondary ring-inset">
                    <AlertTriangle className="mt-0.5 size-5 shrink-0 text-fg-warning-primary" aria-hidden="true" />
                    <div className="flex min-w-0 flex-col gap-3 text-sm">
                        <div className="flex flex-col gap-1">
                            <h3 id="aviso-transferencia" className="font-semibold text-primary">
                                {TXT.aviso.titulo}
                            </h3>
                            <p className="text-secondary">{TXT.aviso.corpo}</p>
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <p className="font-semibold text-primary">{TXT.aviso.orientar}</p>
                            {[TXT.aviso.recebeu, TXT.aviso.enviou].map(([quem, fala]) => (
                                <p key={quem} className="text-secondary">
                                    <span className="font-medium text-primary">{quem}</span> {fala}
                                </p>
                            ))}
                        </div>
                        <p className="text-tertiary">{TXT.aviso.nota}</p>
                    </div>
                </section>
            )}

            <Secao titulo={TXT.secoes.titular}>
                <Campo rotulo="Nome">{i.nome}</Campo>
                <Campo rotulo="E-mail">{i.email}</Campo>
                <Campo rotulo="CPF" numerico>
                    {i.documento}
                </Campo>
            </Secao>

            <Secao titulo={TXT.secoes.ingresso}>
                <Campo rotulo="Ingresso">
                    {i.grupo} · {i.tipo}
                </Campo>
                <Campo rotulo="Origem">{ROTULO_PLATAFORMA[i.plataforma]}</Campo>
                <Campo rotulo="Código" mono>
                    {i.codigo}
                </Campo>
            </Secao>

            <Secao titulo={TXT.secoes.evento}>
                <Campo rotulo="Evento">{d.evento.nome}</Campo>
                <Campo rotulo="ID do evento" numerico>
                    {d.evento.id}
                </Campo>
                <Campo rotulo="Sessão">{d.sessao.replace(/^Sessão de /, "").replace(/^./, (c) => c.toUpperCase())}</Campo>
            </Secao>

            {t && (
                <Secao titulo={TXT.secoes.transferencia}>
                    <Campo rotulo="Enviada por">{i.nome}</Campo>
                    <Campo rotulo="Para">
                        <span className="flex flex-col">
                            <span>{t.paraNome}</span>
                            <span className="text-tertiary">{t.paraEmail}</span>
                        </span>
                    </Campo>
                    <Campo rotulo="Enviada em" numerico>
                        {rotuloValidacao(t.enviadaEm)}
                    </Campo>
                    <Campo rotulo="Aceite">Aguardando {t.paraNome} aceitar</Campo>
                </Secao>
            )}

            <Secao titulo={TXT.secoes.validacao}>
                {v ? (
                    <>
                        <Campo rotulo="Canal">{ROTULO_CANAL[v.canal]}</Campo>
                        <Campo rotulo="Data e hora" numerico>
                            {rotuloValidacao(v.em)}
                        </Campo>
                        <Campo rotulo="Validado por">{v.por}</Campo>
                    </>
                ) : (
                    <p className="col-span-2 text-sm text-tertiary">{TXT.semValidacao}</p>
                )}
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

/* ------------------------------ Aba Histórico ------------------------------ */

function AbaHistorico({ historico, filtro, onFiltro }: { historico: Atividade[]; filtro: FiltroHistorico; onFiltro: (f: FiltroHistorico) => void }) {
    const lista = historico.filter((a) => filtro === "tudo" || (filtro === "buscas" ? ehBusca(a.tipo) : ehValidacao(a.tipo)));
    const vazio = TXT.vazio[filtro];
    return (
        <div className="flex flex-col gap-5">
            <p className="flex gap-2 text-sm text-tertiary">
                <InfoCircle className="mt-0.5 size-4 shrink-0 text-fg-quaternary" aria-hidden="true" />
                {TXT.nota}
            </p>
            <ButtonGroup
                aria-label="Filtrar histórico"
                selectedKeys={[filtro]}
                disallowEmptySelection
                onSelectionChange={(k) => {
                    const f = [...k][0] as FiltroHistorico | undefined;
                    if (f) onFiltro(f);
                }}
                className="w-full md:w-max"
            >
                {(Object.keys(TXT.filtros) as FiltroHistorico[]).map((f) => (
                    <ButtonGroupItem key={f} id={f} className="flex-1 justify-center md:flex-none">
                        {TXT.filtros[f]}
                    </ButtonGroupItem>
                ))}
            </ButtonGroup>

            {lista.length === 0 ? (
                <div className="flex flex-col items-start gap-1 rounded-xl p-4 ring-1 ring-border-secondary ring-inset">
                    <p className="text-sm font-semibold text-primary">{vazio.titulo}</p>
                    <p className="text-sm text-tertiary">{vazio.descricao}</p>
                    {filtro !== "tudo" && (
                        <Button size="sm" color="link-gray" className="mt-2 min-h-11 md:min-h-0" onClick={() => onFiltro("tudo")}>
                            {TXT.vazio.acao}
                        </Button>
                    )}
                </div>
            ) : (
                <ol className="flex flex-col">
                    {lista.map((a, n) => (
                        <ItemHistorico key={a.id} a={a} ultimo={n === lista.length - 1} />
                    ))}
                </ol>
            )}
        </div>
    );
}

/** Aparência por tipo: buscas neutras (lupa, texto mais leve); validações com o ícone e a cor do resultado. */
const VISUAL: Record<TipoAtividade, { icone: FC<{ className?: string }>; cor: string; fundo: string }> = {
    "busca-cpf": { icone: SearchLg, cor: "text-fg-quaternary", fundo: "bg-primary ring-1 ring-border-secondary ring-inset" },
    "busca-nome": { icone: SearchLg, cor: "text-fg-quaternary", fundo: "bg-primary ring-1 ring-border-secondary ring-inset" },
    "busca-codigo": { icone: SearchLg, cor: "text-fg-quaternary", fundo: "bg-primary ring-1 ring-border-secondary ring-inset" },
    "validacao-backstage": { icone: CheckCircle, cor: "text-fg-success-primary", fundo: "bg-success-secondary" },
    "validacao-app": { icone: CheckCircle, cor: "text-fg-success-primary", fundo: "bg-success-secondary" },
    "validacao-catraca": { icone: CheckCircle, cor: "text-fg-success-primary", fundo: "bg-success-secondary" },
    "validacao-desfeita": { icone: FlipBackward, cor: "text-fg-warning-primary", fundo: "bg-warning-secondary" },
    "transferencia-enviada": { icone: SwitchHorizontal01, cor: "text-fg-tertiary", fundo: "bg-tertiary" },
};

function ItemHistorico({ a, ultimo }: { a: Atividade; ultimo: boolean }) {
    const busca = ehBusca(a.tipo);
    const { icone: Icone, cor, fundo } = VISUAL[a.tipo];
    // Validações já dizem o canal no rótulo; buscas e transferência mostram.
    const canal = a.canal && !ehValidacao(a.tipo) ? ROTULO_CANAL[a.canal] : null;
    const linha = [a.por, canal, rotuloValidacao(a.em)].filter(Boolean).join(" · ");
    const complemento = busca
        ? [`Busca: ${a.termo}`, a.encontrados != null && `Encontrou ${a.encontrados} ${a.encontrados === 1 ? "ingresso" : "ingressos"} desta pessoa`].filter(Boolean)
        : a.para
          ? [`Para ${a.para}`]
          : [];
    return (
        <li className="relative flex gap-3">
            <div className="flex shrink-0 flex-col items-center">
                <span className={cx("flex size-8 items-center justify-center rounded-full", fundo)}>
                    <Icone className={cx("size-4", cor)} aria-hidden="true" />
                </span>
                {!ultimo && <span className="my-1 w-px flex-1 bg-border-secondary" aria-hidden="true" />}
            </div>
            <div className={cx("flex min-w-0 flex-col gap-0.5 pt-1.5", !ultimo && "pb-5")}>
                <p className={cx("text-sm", busca ? "font-medium text-secondary" : "font-semibold text-primary")}>{ROTULO_ATIVIDADE[a.tipo]}</p>
                <p className="text-sm text-tertiary tabular-nums">{linha}</p>
                {complemento.map((c) => (
                    <p key={c as string} className="text-sm break-words text-tertiary">
                        {c}
                    </p>
                ))}
            </div>
        </li>
    );
}
