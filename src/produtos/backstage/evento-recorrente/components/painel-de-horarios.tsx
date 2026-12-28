import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Clock, Edit05, ReverseLeft, Trash01, XClose } from "@untitledui/icons";
import { Dialog, Modal, ModalOverlay } from "@/components/application/modals/modal";
import { AnimatePresence, motion } from "motion/react";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { useTransicao } from "@/components/foundations/transicao";
import { cx } from "@/utils/cx";
import {
    contarSessoes,
    DIAS_NA_TELA,
    LIMITES,
    formatarDuracao,
    sessoesEntre,
    type RegraDaAgenda,
    type SessaoRecorrente,
} from "../data/recorrencia";
import { CampoRecorrencia, erroDoFormulario, erroDosHorarios, mudarODia, regraDoFormulario, tirarSessao, voltarAoPadrao, type RegraNoFormulario } from "./campo-recorrencia";

/* ------------------------------------------------------------------ */
/*  Horários do evento recorrente (REC-18), no modelo da página de     */
/*  agendamento do Google Agenda: o editor à esquerda e, à direita,    */
/*  a prévia da semana com as sessões que a regra gera, calculadas     */
/*  pelas mesmas contas que geram as sessões de verdade. No cartão     */
/*  "Quando" fica só o resumo, com o botão que abre o painel.          */
/* ------------------------------------------------------------------ */

const pad = (n: number) => String(n).padStart(2, "0");
const isoDoDia = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dataDoDia = (iso: string) => new Date(`${iso}T12:00`);
const somarDias = (iso: string, n: number) => {
    const d = dataDoDia(iso);
    d.setDate(d.getDate() + n);
    return isoDoDia(d);
};
/** Domingo da semana do dia: a prévia vai de domingo a sábado, como o editor (DIAS_NA_TELA). */
const domingoDa = (iso: string) => somarDias(iso, -dataDoDia(iso).getDay());
const primeiroDoMes = (iso: string) => `${iso.slice(0, 7)}-01`;
const somarMeses = (iso: string, n: number) => {
    const d = dataDoDia(primeiroDoMes(iso));
    d.setMonth(d.getMonth() + n);
    return isoDoDia(d);
};
const mesAno = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" });
const diaLongo = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" });

/** Na célula do mês, hora cheia fica curta ("10h"), para caber "10h às 18h" em qualquer largura. */
const horaCurta = (quando: string) => (quando.slice(14, 16) === "00" ? `${Number(quando.slice(11, 13))}h` : quando.slice(11, 16));
const temPeriodo = (r: RegraDaAgenda) => !!r.inicio && !!r.fim && r.fim >= r.inicio;
const plural = (n: number, um: string, varios: string) => `${n.toLocaleString("pt-BR")} ${n === 1 ? um : varios}`;

/** Total da regra e o aviso do limite (REC-12, REC-30): só o número; o período já está no campo de dias. */
function TotalDaRegra({ valor, className }: { valor: RegraNoFormulario; className?: string }) {
    const regra = regraDoFormulario(valor);
    const erro = erroDoFormulario(valor);
    if (!temPeriodo(regra)) return null;
    const total = contarSessoes(regra);
    const perto = total > LIMITES.sessoes * LIMITES.alerta && total <= LIMITES.sessoes;
    return (
        <div aria-live="polite" className="flex flex-col gap-0.5">
            <p className={cx("font-semibold text-primary", className)}>{plural(total, "sessão", "sessões")}</p>
            {erro?.campo === "limite" ? (
                <p className="text-sm text-error-primary">{erro.texto}</p>
            ) : perto ? (
                <p className="text-sm text-warning-primary">Perto do limite de {LIMITES.sessoes.toLocaleString("pt-BR")} sessões.</p>
            ) : null}
        </div>
    );
}

/**
 * Resumo dos horários no cartão "Quando" da criação, com o botão que abre o painel (REC-18). Embaixo, o mês
 * com as sessões, a mesma grade da prévia do painel; um clique no dia abre o painel nele. Só existe com os
 * dias escolhidos, e o calendário só depois dos horários configurados (pedido do Victor): antes disso, o
 * pedido para configurar, que vira erro ao tentar criar.
 */
export function ResumoDosHorarios({
    valor,
    configurado,
    mostrarErros,
    onEditar,
}: {
    valor: RegraNoFormulario;
    configurado: boolean;
    mostrarErros: boolean;
    onEditar: (dia?: string) => void;
}) {
    const regra = regraDoFormulario(valor);
    const erro = erroDosHorarios(valor);
    const especiais = Object.keys(regra.excecoes ?? {}).length;
    if (!temPeriodo(regra)) return null;
    if (!configurado)
        return (
            <div
                data-erro={mostrarErros ? "" : undefined}
                className={cx("flex flex-wrap items-center justify-between gap-3 rounded-xl bg-secondary p-4", mostrarErros && "ring-1 ring-error_subtle ring-inset")}
            >
                <p className={cx("text-sm", mostrarErros ? "text-error-primary" : "text-secondary")}>
                    {mostrarErros ? "Configure os horários das sessões." : "Falta configurar os horários das sessões."}
                </p>
                <Button color="secondary" size="md" iconLeading={Clock} onClick={() => onEditar()}>
                    Configurar horários
                </Button>
            </div>
        );
    return (
        <div className="flex flex-col gap-3" data-erro={mostrarErros && erro ? "" : undefined}>
            <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 flex-col gap-2">
                    <TotalDaRegra valor={valor} className="text-lg" />
                    <div className="flex flex-wrap gap-1.5">
                        <Badge color="gray" size="md">
                            {regra.duracao ? `Sessões de ${formatarDuracao(regra.duracao)}` : "Horário inteiro"}
                        </Badge>
                        {especiais > 0 && (
                            <Badge color="gray" size="md">
                                {plural(especiais, "data especial", "datas especiais")}
                            </Badge>
                        )}
                    </div>
                </div>
                <Button color="secondary" size="md" iconLeading={Clock} onClick={() => onEditar()} className="shrink-0">
                    Editar horários
                </Button>
            </div>
            <MesDoResumo regra={regra} onEscolher={onEditar} />
            {mostrarErros && erro && <p className="text-sm text-error-primary">{erro.texto}</p>}
        </div>
    );
}

/** Painel de horários em tela cheia: o rascunho só vale ao concluir (REC-18). */
export function PainelDeHorarios({
    aberto,
    valor,
    diaInicial,
    onConcluir,
    onFechar,
    semDatasEspeciais = false,
    editor,
}: {
    /**
     * Outro editor no lugar do `CampoRecorrencia` (28/12/2026, EVT-241 de eventos): o Criar evento põe aqui os sete dias
     * do cartão "Quando" (`HorariosDaSemana`), com as mesmas ações. Sem ele, o editor de sempre do evento recorrente.
     */
    editor?: (p: { valor: RegraNoFormulario; onChange: (v: RegraNoFormulario) => void; mostrarErros: boolean; diaEmFoco: string | null }) => ReactNode;
    /** Sem datas especiais: some a seção e o "Mudar este dia" da prévia (21/12/2026, pedido do Victor). */
    semDatasEspeciais?: boolean;
    aberto: boolean;
    valor: RegraNoFormulario;
    /** O dia clicado no resumo: o painel abre no mês dele, com ele escolhido. */
    diaInicial?: string | null;
    onConcluir: (v: Pick<RegraNoFormulario, "semana" | "duracao" | "intervalo" | "datasEspeciais">) => void;
    onFechar: () => void;
}) {
    const [rascunho, setRascunho] = useState(valor);
    const [tentou, setTentou] = useState(false);
    const [descartar, setDescartar] = useState(false);
    // O dia em foco na prévia: a linha dele fica marcada em Datas especiais.
    const [foco, setFoco] = useState<string | null>(null);
    // Cada abertura começa do que está no formulário.
    useEffect(() => {
        if (!aberto) return;
        setRascunho(valor);
        setTentou(false);
    }, [aberto]);

    // Com o intervalo desde 21/12/2026.
    const mudou =
        JSON.stringify([rascunho.semana, rascunho.duracao, rascunho.intervalo ?? 0, rascunho.datasEspeciais]) !==
        JSON.stringify([valor.semana, valor.duracao, valor.intervalo ?? 0, valor.datasEspeciais]);
    const pedirFechar = () => (mudou ? setDescartar(true) : onFechar());
    const concluir = () => {
        setTentou(true);
        if (erroDosHorarios(rascunho)) {
            requestAnimationFrame(() => document.querySelector<HTMLElement>("[data-painel-horarios] [data-erro]")?.scrollIntoView({ behavior: "smooth", block: "center" }));
            return;
        }
        onConcluir({ semana: rascunho.semana, duracao: rascunho.duracao, intervalo: rascunho.intervalo ?? 0, datasEspeciais: rascunho.datasEspeciais });
    };
    const regra = regraDoFormulario(rascunho);

    return (
        <>
            <ModalOverlay isOpen={aberto} onOpenChange={(a) => !a && pedirFechar()} className="p-0 sm:p-4">
                <Modal className="h-full max-w-[1440px] max-sm:rounded-none">
                    <Dialog aria-labelledby="titulo-horarios" className="h-full items-stretch">
                        {/* Como o Google Agenda: o editor numa área cinza e o calendário num cartão branco ao lado, da altura
                            do painel. A coluna cinza tem a largura do conteúdo (só cresce com uma data especial aberta). Desktop: grade de duas colunas (título, editor e rodapé à esquerda; cartão à direita).
                            Celular: título, editor, cartão e rodapé, um embaixo do outro, numa rolagem só. */}
                        <div
                            data-painel-horarios
                            className="flex h-full w-full flex-col overflow-hidden bg-secondary shadow-xl ring-1 ring-secondary_alt sm:rounded-2xl lg:grid lg:grid-cols-[auto_minmax(0,1fr)] lg:grid-rows-[auto_minmax(0,1fr)_auto]"
                        >
                            <header className="flex items-center gap-4 px-4 pt-5 pb-2 sm:px-6 lg:col-start-1 lg:row-start-1">
                                <h2 id="titulo-horarios" className="min-w-0 flex-1 text-lg font-semibold text-primary">
                                    Horários do evento
                                </h2>
                                <ButtonUtility icon={XClose} size="sm" color="tertiary" tooltip="Fechar" onClick={pedirFechar} />
                            </header>

                            {/* No desktop, esta caixa some (contents) e o editor e o cartão viram células da grade. */}
                            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:contents">
                                {/* Com outro editor, a coluna tem largura fixa: ele mede a si mesmo (`@container`) e não dá largura à coluna. */}
                                <div className={cx("shrink-0 px-4 py-4 sm:px-6 lg:col-start-1 lg:row-start-2 lg:min-h-0 lg:max-w-[48rem] lg:overflow-y-auto", editor && "lg:w-[38rem]")}>
                                    {editor ? (
                                        editor({ valor: rascunho, onChange: setRascunho, mostrarErros: tentou, diaEmFoco: foco })
                                    ) : (
                                        <CampoRecorrencia valor={rascunho} onChange={setRascunho} mostrarErros={tentou} periodo={false} comTotal={false} diaEmFoco={foco} semDatasEspeciais={semDatasEspeciais} />
                                    )}
                                </div>
                                <PreviaDoMes
                                    regra={regra}
                                    diaInicial={diaInicial}
                                    onFoco={setFoco}
                                    onTirarSessao={(sessao) => setRascunho((r) => tirarSessao(r, sessao))}
                                    onMudarDia={(dia) => {
                                        const { valor: novo, id } = mudarODia(rascunho, dia);
                                        setRascunho(novo);
                                        // A data nova aparece em Datas especiais com o cursor no primeiro horário (ou no interruptor, se o dia é fechado na semana).
                                        requestAnimationFrame(() => {
                                            const linha = document.querySelector<HTMLElement>(`[data-data-id="${id}"]`);
                                            linha?.scrollIntoView({ behavior: "smooth", block: "center" });
                                            // Era "[data-horario-id] [role='spinbutton']", antes dos campos com máscara (20/12/2026).
                                            linha?.querySelector<HTMLElement>("[data-horario-id] input, input[role='switch'], input[type='checkbox']")?.focus({ preventScroll: true });
                                        });
                                    }}
                                    onVoltarAoPadrao={(dia) => setRascunho((r) => voltarAoPadrao(r, dia))}
                                    semMudarODia={semDatasEspeciais}
                                />
                            </div>

                            <footer className="flex flex-col gap-3 px-4 py-4 max-lg:border-t max-lg:border-secondary sm:flex-row sm:items-center sm:px-6 lg:col-start-1 lg:row-start-3">
                                <div className="min-w-0 flex-1 contain-inline-size">
                                    <TotalDaRegra valor={rascunho} className="text-md" />
                                </div>
                                <div className="grid shrink-0 grid-cols-2 gap-3 sm:flex">
                                    <Button color="secondary" size="md" onClick={pedirFechar}>
                                        Cancelar
                                    </Button>
                                    <Button color="primary" size="md" onClick={concluir}>
                                        Concluir
                                    </Button>
                                </div>
                            </footer>
                        </div>
                    </Dialog>
                </Modal>
            </ModalOverlay>

            {/* Fechar com mudanças pergunta antes: o único alerta que pode ficar sobre outro painel. */}
            <ModalOverlay isOpen={descartar} onOpenChange={setDescartar} isDismissable>
                <Modal className="sm:max-w-[400px]">
                    <Dialog aria-labelledby="titulo-descartar-horarios">
                        <div className="flex w-full flex-col gap-5 rounded-2xl bg-primary p-6 shadow-xl ring-1 ring-secondary_alt">
                            <div className="flex flex-col gap-1">
                                <h2 id="titulo-descartar-horarios" className="text-lg font-semibold text-primary">
                                    Descartar as mudanças nos horários?
                                </h2>
                                <p className="text-sm text-tertiary">Os horários voltam a ser os de antes de abrir o painel.</p>
                            </div>
                            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                                <Button color="secondary" size="md" onClick={() => setDescartar(false)}>
                                    Continuar editando
                                </Button>
                                <Button
                                    color="primary-destructive"
                                    size="md"
                                    onClick={() => {
                                        setDescartar(false);
                                        onFechar();
                                    }}
                                >
                                    Descartar
                                </Button>
                            </div>
                        </div>
                    </Dialog>
                </Modal>
            </ModalOverlay>
        </>
    );
}

/* ---------------- prévia ---------------- */

type EstadoDoDia = "outro-mes" | "fora" | "fechado" | "aberto";

/**
 * O mês da agenda, de domingo a sábado, com as sessões que a regra gera: vêm de `sessoesEntre`, a mesma conta
 * que gera as sessões de verdade. Anda mês a mês dentro do período; sem período, mostra o mês atual a partir
 * de hoje. Serve à prévia do painel e ao resumo do cartão "Quando".
 */
function useMesDaAgenda(regra: RegraDaAgenda, diaInicial?: string | null) {
    const comPeriodo = temPeriodo(regra);
    const hoje = isoDoDia(new Date());
    const primeiroMes = primeiroDoMes(comPeriodo ? regra.inicio : hoje);
    const ultimoMes = comPeriodo ? primeiroDoMes(regra.fim) : primeiroMes;
    const [mes, setMes] = useState(diaInicial ? primeiroDoMes(diaInicial) : primeiroMes);
    // Mudou o período: volta para o primeiro mês dele.
    const [doPeriodo, setDoPeriodo] = useState(primeiroMes);
    if (doPeriodo !== primeiroMes) {
        setDoPeriodo(primeiroMes);
        setMes(primeiroMes);
    }

    // A grade: do domingo da primeira semana ao sábado da última, de 4 a 6 semanas.
    const inicioDaGrade = domingoDa(mes);
    const fimDoMes = somarDias(somarMeses(mes, 1), -1);
    const fimDaGrade = somarDias(domingoDa(fimDoMes), 6);
    const dias: string[] = [];
    for (let d = inicioDaGrade; d <= fimDaGrade; d = somarDias(d, 1)) dias.push(d);

    // Sem período, o mês atual faz as vezes de período.
    const regraDoMes: RegraDaAgenda = comPeriodo ? regra : { ...regra, inicio: mes < hoje ? hoje : mes, fim: fimDoMes };
    const chave = JSON.stringify(regraDoMes);
    const porDia = useMemo(() => {
        const m = new Map<string, SessaoRecorrente[]>();
        for (const s of sessoesEntre("previa", regraDoMes, mes, fimDoMes)) m.set(s.dia, [...(m.get(s.dia) ?? []), s]);
        return m;
    }, [chave, mes]);
    const totalDoMes = [...porDia.values()].reduce((n, l) => n + l.length, 0);
    const estado = (d: string): EstadoDoDia =>
        d.slice(0, 7) !== mes.slice(0, 7) ? "outro-mes" : d < regraDoMes.inicio || d > regraDoMes.fim ? "fora" : porDia.get(d)?.length ? "aberto" : "fechado";

    return { comPeriodo, hoje, mes, setMes, primeiroMes, ultimoMes, dias, porDia, totalDoMes, estado };
}
type MesDaAgenda = ReturnType<typeof useMesDaAgenda>;

/** O nome do mês, o total dele (só no painel) e as setas, quando o período passa de um mês. */
function CabecalhoDoMes({ m, comTotal = false, className }: { m: MesDaAgenda; comTotal?: boolean; className?: string }) {
    return (
        <div className="flex items-center gap-3">
            <div className="flex min-w-0 flex-1 flex-col">
                <h3 className={cx("font-semibold text-primary first-letter:uppercase", className)}>{mesAno.format(dataDoDia(m.mes))}</h3>
                {comTotal && m.comPeriodo && <p className="text-sm text-tertiary">{plural(m.totalDoMes, "sessão", "sessões")}</p>}
            </div>
            {m.comPeriodo && m.primeiroMes !== m.ultimoMes && (
                <div className="flex items-center gap-2">
                    <ButtonUtility icon={ChevronLeft} size="sm" color="secondary" tooltip="Mês anterior" onClick={() => m.setMes(somarMeses(m.mes, -1))} isDisabled={m.mes <= m.primeiroMes} />
                    <ButtonUtility icon={ChevronRight} size="sm" color="secondary" tooltip="Próximo mês" onClick={() => m.setMes(somarMeses(m.mes, 1))} isDisabled={m.mes >= m.ultimoMes} />
                </div>
            )}
        </div>
    );
}

/**
 * A grade do mês. Cada dia mostra uma informação só, em cor neutra: o horário, se é uma sessão; o total, se
 * são várias. O azul fica para o que localiza (hoje e o dia escolhido). No celular, só o número do dia e o
 * ponto de dia aberto. `emFoco` só existe no painel (o dia escolhido); no resumo, o clique abre o painel.
 */
function GradeDoMes({ m, regra, emFoco, onEscolher, compacta = false }: { m: MesDaAgenda; regra: RegraDaAgenda; emFoco?: string; onEscolher: (dia: string) => void; compacta?: boolean }) {
    return (
        <div className="shrink-0 overflow-hidden rounded-xl ring-1 ring-secondary">
            <div className="grid grid-cols-7 border-b border-secondary bg-secondary">
                {DIAS_NA_TELA.map((d) => (
                    <span key={d.id} className="py-2 text-center text-sm font-medium text-tertiary">
                        {d.curto}
                    </span>
                ))}
            </div>
            <div className="grid grid-cols-7 gap-px bg-border-secondary">
                {m.dias.map((d) => {
                    const e = m.estado(d);
                    const doDia = m.porDia.get(d) ?? [];
                    const clicavel = e !== "outro-mes";
                    const escolhido = emFoco !== undefined && d === emFoco;
                    return (
                        <button
                            key={d}
                            type="button"
                            disabled={!clicavel}
                            aria-pressed={emFoco === undefined ? undefined : escolhido}
                            aria-haspopup={emFoco === undefined ? "dialog" : undefined}
                            aria-label={`${diaLongo.format(dataDoDia(d))}: ${e === "aberto" ? plural(doDia.length, "sessão", "sessões") : e === "fechado" ? "fechado" : "fora do período"}`}
                            onClick={() => onEscolher(d)}
                            className={cx(
                                "relative flex min-h-12 flex-col items-center gap-1 p-1.5 text-left outline-hidden transition duration-100 ease-linear focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-inset lg:items-stretch",
                                compacta ? "lg:min-h-16" : "lg:min-h-20",
                                e === "aberto" ? "bg-primary hover:bg-primary_hover" : "bg-secondary",
                                clicavel && e !== "aberto" && "hover:bg-secondary_hover",
                                escolhido && "ring-2 ring-utility-blue-500 ring-inset",
                            )}
                        >
                            <span className="flex items-center gap-1.5">
                                <span
                                    className={cx(
                                        "flex size-7 items-center justify-center rounded-full text-sm font-semibold",
                                        d === m.hoje ? "bg-utility-blue-500 text-fg-white" : e === "aberto" ? "text-primary" : "text-quaternary",
                                    )}
                                >
                                    {dataDoDia(d).getDate()}
                                </span>
                                {regra.excecoes?.[d] && e !== "outro-mes" && <span aria-hidden="true" className="size-2 rounded-full bg-fg-warning-secondary max-lg:hidden" />}
                            </span>
                            {e === "aberto" && <span aria-hidden="true" className="size-1.5 rounded-full bg-fg-quaternary lg:hidden" />}
                            {e === "aberto" && (
                                <span className="line-clamp-2 text-sm font-medium text-secondary tabular-nums max-lg:hidden">
                                    {doDia.length === 1 ? `${horaCurta(doDia[0].inicio)} às ${horaCurta(doDia[0].fim)}` : plural(doDia.length, "sessão", "sessões")}
                                </span>
                            )}
                            {e === "fechado" && <span className="text-sm text-quaternary max-lg:hidden">Fechado</span>}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

/** O ponto amarelo das datas especiais, explicado embaixo da grade (só no desktop, onde o ponto aparece). */
function LegendaDasEspeciais({ regra }: { regra: RegraDaAgenda }) {
    if (!regra.excecoes || Object.keys(regra.excecoes).length === 0) return null;
    return (
        <p className="flex items-center gap-2 text-sm text-tertiary max-lg:hidden">
            <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-fg-warning-secondary" />
            Data especial
        </p>
    );
}

/** O mês no resumo do cartão "Quando": um clique no dia abre o painel já nele. */
function MesDoResumo({ regra, onEscolher }: { regra: RegraDaAgenda; onEscolher: (dia: string) => void }) {
    const m = useMesDaAgenda(regra);
    return (
        <section aria-label="Calendário dos horários" className="flex flex-col gap-3">
            <CabecalhoDoMes m={m} className="text-md" />
            <GradeDoMes m={m} regra={regra} onEscolher={onEscolher} compacta />
            <LegendaDasEspeciais regra={regra} />
        </section>
    );
}

/**
 * A prévia do painel: o mês e, embaixo, as sessões do dia escolhido com o horário exato, onde dá para tirar
 * uma sessão ou mudar o dia.
 */
function PreviaDoMes({
    regra,
    diaInicial,
    onTirarSessao,
    onFoco,
    onMudarDia,
    onVoltarAoPadrao,
    semMudarODia = false,
}: {
    regra: RegraDaAgenda;
    diaInicial?: string | null;
    onTirarSessao: (s: SessaoRecorrente) => void;
    onFoco: (dia: string | null) => void;
    onMudarDia: (dia: string) => void;
    onVoltarAoPadrao: (dia: string) => void;
    semMudarODia?: boolean;
}) {
    const transicao = useTransicao();
    const m = useMesDaAgenda(regra, diaInicial);
    const { mes, dias, porDia, estado } = m;
    const [selecionado, setSelecionado] = useState<string | null>(diaInicial ?? null);
    const especial = (d: string) => !!regra.excecoes?.[d];

    // Dia em foco: o escolhido, ou o primeiro dia aberto do mês.
    const emFoco = selecionado && selecionado.slice(0, 7) === mes.slice(0, 7) ? selecionado : (dias.find((d) => estado(d) === "aberto") ?? mes);
    const sessoesEmFoco = porDia.get(emFoco) ?? [];
    const estadoEmFoco = estado(emFoco);
    useEffect(() => onFoco(selecionado ? emFoco : null), [emFoco, selecionado]);

    return (
        <section
            aria-label="Prévia do mês"
            className="mx-4 mb-4 flex min-w-0 shrink-0 flex-col gap-4 rounded-2xl bg-primary p-4 shadow-xs ring-1 ring-secondary sm:mx-6 sm:p-6 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:m-3 lg:ml-0 lg:min-h-0 lg:overflow-y-auto"
        >
            <CabecalhoDoMes m={m} comTotal className="text-lg" />
            <GradeDoMes m={m} regra={regra} emFoco={emFoco} onEscolher={setSelecionado} />

            {/* As sessões do dia em foco, com o horário exato; a lixeira tira uma sessão desta data (REC-26). */}
            <div aria-live="polite" className="flex shrink-0 flex-col gap-3 rounded-xl bg-secondary p-4">
                {/* Sem espaço, o botão desce para a linha de baixo em vez de espremer o título. */}
                <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
                    <div className="flex min-w-48 flex-1 flex-col gap-0.5">
                        <p className="flex items-center gap-2 text-md font-semibold text-primary">
                            <span className="first-letter:uppercase">{diaLongo.format(dataDoDia(emFoco))}</span>
                            {especial(emFoco) && <span aria-label="Data especial" className="size-2 shrink-0 rounded-full bg-fg-warning-secondary" />}
                        </p>
                        <p className="text-sm text-tertiary">
                            {estadoEmFoco === "aberto" ? plural(sessoesEmFoco.length, "sessão", "sessões") : estadoEmFoco === "fechado" ? "Fechado" : "Fora do período"}
                        </p>
                    </div>
                    {/* Mudar o dia: cria a data especial dele em Datas especiais; numa data especial, volta ao horário da semana (REC-13). */}
                    {!semMudarODia &&
                        estadoEmFoco !== "fora" &&
                        estadoEmFoco !== "outro-mes" &&
                        (especial(emFoco) ? (
                            <Button color="tertiary" size="sm" iconLeading={ReverseLeft} onClick={() => onVoltarAoPadrao(emFoco)}>
                                Voltar ao padrão
                            </Button>
                        ) : (
                            <Button color="secondary" size="sm" iconLeading={Edit05} onClick={() => onMudarDia(emFoco)}>
                                Mudar este dia
                            </Button>
                        ))}
                </div>
                {sessoesEmFoco.length > 0 && (
                    // A lista recomeça a cada dia: a animação de saída é só para a sessão tirada, não para a troca de dia.
                    <ul key={emFoco} className="flex flex-wrap gap-2">
                        <AnimatePresence initial={false}>
                            {sessoesEmFoco.map((s) => {
                                const horario = `${s.inicio.slice(11, 16)} às ${s.fim.slice(11, 16)}`;
                                return (
                                    <motion.li
                                        key={s.id}
                                        layout
                                        initial={{ opacity: 0, scale: 0.9 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.9 }}
                                        transition={transicao}
                                        className="group flex items-center gap-0.5 rounded-lg bg-utility-blue-500/10 py-0.5 pr-0.5 pl-2.5 ring-1 ring-utility-blue-500/20 ring-inset"
                                    >
                                        <span className="text-sm font-medium text-utility-blue-700 tabular-nums">{horario}</span>
                                        {/* Aparece no hover e no foco; em tela de toque, sempre. */}
                                        {/* Tirar uma sessão cria a data especial do dia: sem datas especiais, não aparece. */}
                                        {!semMudarODia && <ButtonUtility
                                            icon={Trash01}
                                            size="xs"
                                            color="tertiary"
                                            tooltip="Tirar esta sessão"
                                            aria-label={`Tirar a sessão das ${horario}`}
                                            onClick={() => onTirarSessao(s)}
                                            className="opacity-0 transition duration-100 ease-linear group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
                                        />}
                                    </motion.li>
                                );
                            })}
                        </AnimatePresence>
                    </ul>
                )}
            </div>

            <LegendaDasEspeciais regra={regra} />
        </section>
    );
}
