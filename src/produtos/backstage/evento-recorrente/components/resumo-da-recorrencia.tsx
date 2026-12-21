import type { ReactNode } from "react";
import { Button } from "@/components/base/buttons/button";
import { ProgressBarBase } from "@/components/base/progress-indicators/progress-indicators";
import type { Evento, Recorrencia, TarefaDaRecorrencia } from "@/plataforma";
import { cx } from "@/utils/cx";
import {
    contarSessoes,
    filaDaSessao,
    ingressosDoModelo,
    LIMITES,
    plural,
    proximaSessao,
    resumirSessao,
    textoDaDuracao,
    textoDasDatas,
    textoDaSemana,
    todasAsSessoes,
    type SessaoRecorrente,
} from "../data/recorrencia";
import { formatarDataHora, formatarDiaLongo, formatarDiaRelativo, formatarHorario, formatarNumero, formatarPorcento } from "../data/textos";
import { EstadoDaSessaoBadge } from "./estado-da-sessao";

/*
 * O topo da tela do evento recorrente: a próxima sessão, a agenda, a venda e o uso dos limites (REC-30),
 * cada um num cartão. É o que o produtor confere antes de mexer em qualquer sessão.
 */

function Cartao({ rotulo, valor, children }: { rotulo: string; valor: ReactNode; children?: ReactNode }) {
    return (
        <section className="flex min-w-0 flex-col gap-3 rounded-xl bg-primary p-4 ring-1 ring-secondary">
            <div className="flex flex-col gap-0.5">
                <h3 className="text-sm font-medium text-tertiary">{rotulo}</h3>
                <p className="text-lg font-semibold text-primary">{valor}</p>
            </div>
            {children}
        </section>
    );
}

function UsoDoLimite({ rotulo, usado, limite }: { rotulo: string; usado: number; limite: number }) {
    const perto = usado > limite * LIMITES.alerta;
    return (
        <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="text-secondary">{rotulo}</span>
                <span className={cx("tabular-nums", perto ? "font-medium text-warning-primary" : "text-tertiary")}>
                    {formatarNumero(usado)} de {formatarNumero(limite)}
                </span>
            </div>
            <ProgressBarBase value={Math.min(100, (usado / limite) * 100)} progressClassName={perto ? "bg-fg-warning-primary" : undefined} />
        </div>
    );
}

export function ResumoDaRecorrencia({
    evento,
    recorrencia: r,
    agora,
    agoraMs,
    emAndamento,
    onProgramarVenda,
    onAbrirSessao,
}: {
    evento: Evento;
    recorrencia: Recorrencia;
    agora: string;
    agoraMs: number;
    emAndamento: TarefaDaRecorrencia[];
    onProgramarVenda: () => void;
    onAbrirSessao: (s: SessaoRecorrente) => void;
}) {
    const agenda = todasAsSessoes(evento.id, r);
    const total = contarSessoes(r);
    const proxima = proximaSessao(evento, agora);
    const porVir = proxima && proxima.fim > agora ? proxima : undefined;
    const indice = porVir ? agenda.findIndex((s) => s.id === porVir.id) : -1;
    const resumo = porVir ? resumirSessao(evento, porVir, agora, filaDaSessao(emAndamento, porVir.id, indice, agoraMs)) : null;
    const realizadas = porVir ? indice : agenda.length;
    const tiposNoModelo = ingressosDoModelo(r.modelo).length;
    const venda = r.venda;
    const perto = total > LIMITES.sessoes * LIMITES.alerta || total * tiposNoModelo > LIMITES.ingressos * LIMITES.alerta;

    return (
        <div className="@container">
            <div className="grid grid-cols-1 gap-4 @min-[40rem]:grid-cols-2 @min-[72rem]:grid-cols-4">
                <Cartao rotulo="Próxima sessão" valor={porVir ? `${formatarDiaRelativo(porVir.dia)}, ${formatarHorario(porVir.inicio, porVir.fim)}` : "Nenhuma por vir"}>
                    {resumo ? (
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                            <EstadoDaSessaoBadge estado={resumo.estado} />
                            {resumo.estado === "agendada" && resumo.abreEm ? (
                                <span className="text-sm text-tertiary">Abre em {formatarDataHora(resumo.abreEm)}</span>
                            ) : resumo.capacidade > 0 && resumo.estado !== "gerando" ? (
                                <span className="text-sm text-tertiary tabular-nums">{formatarPorcento(resumo.ocupacao)} vendido</span>
                            ) : null}
                            <Button color="link-color" size="sm" className="ml-auto" onClick={() => onAbrirSessao(porVir!)}>
                                Ver sessão
                            </Button>
                        </div>
                    ) : (
                        <p className="text-sm text-tertiary">A última sessão foi em {formatarDiaLongo(r.fim)}.</p>
                    )}
                </Cartao>

                <Cartao rotulo="Agenda" valor={plural(total, "sessão", "sessões")}>
                    <div className="flex flex-col gap-1 text-sm text-tertiary">
                        {textoDaSemana(r).map((linha) => (
                            <p key={linha}>{linha}</p>
                        ))}
                        <p>
                            {textoDaDuracao(r.duracao, r.intervalo)} {textoDasDatas(r)}
                        </p>
                        <p>
                            De {formatarDiaLongo(r.inicio)} a {formatarDiaLongo(r.fim)}.
                        </p>
                        {realizadas > 0 && (
                            <p className="tabular-nums">
                                {plural(realizadas, "realizada", "realizadas")}, {formatarNumero(total - realizadas)} por vir.
                            </p>
                        )}
                    </div>
                </Cartao>

                <Cartao rotulo="Venda" valor={!venda ? "Não programada" : venda.inicio > agora ? "Agendada" : "Aberta"}>
                    <div className="flex flex-col gap-1 text-sm text-tertiary">
                        {!venda ? (
                            <p>As sessões só vendem depois que você programa o início das vendas.</p>
                        ) : (
                            <>
                                <p>
                                    {venda.inicio > agora ? `Começa em ${formatarDataHora(venda.inicio)}.` : `Desde ${formatarDataHora(venda.inicio)}.`}{" "}
                                    {venda.diasAntes ? `Cada sessão abre ${plural(venda.diasAntes, "dia", "dias")} antes.` : "Todas as sessões abrem juntas."}
                                </p>
                                <p>{venda.ate === "fim" ? "Vende até o fim de cada sessão." : "Vende até o início de cada sessão."}</p>
                                {evento.status === "rascunho" && <p className="text-warning-primary">O evento está em rascunho: publique para começar a vender.</p>}
                            </>
                        )}
                    </div>
                    <div className="mt-auto">
                        {!venda ? (
                            <Button size="sm" onClick={onProgramarVenda} isDisabled={!tiposNoModelo}>
                                Programar vendas
                            </Button>
                        ) : (
                            <Button color="link-color" size="sm" onClick={onProgramarVenda}>
                                Alterar venda
                            </Button>
                        )}
                        {!venda && !tiposNoModelo && <p className="mt-2 text-sm text-tertiary">Crie o modelo de ingressos antes.</p>}
                    </div>
                </Cartao>

                <Cartao rotulo="Limites do evento" valor={perto ? "Perto do limite" : "Dentro do limite"}>
                    <div className="flex flex-col gap-3">
                        <UsoDoLimite rotulo="Sessões" usado={total} limite={LIMITES.sessoes} />
                        <UsoDoLimite rotulo="Ingressos" usado={total * tiposNoModelo} limite={LIMITES.ingressos} />
                    </div>
                </Cartao>
            </div>
        </div>
    );
}
