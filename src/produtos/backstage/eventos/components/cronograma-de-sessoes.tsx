import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, Map01, Plus, Trash01, XClose } from "@untitledui/icons";
import { Dialog as AriaDialog, DialogTrigger as AriaDialogTrigger, Popover as AriaPopover } from "react-aria-components";
import { parseDate } from "@internationalized/date";
import { Calendar } from "@/components/application/date-picker/calendar";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Tag, TagGroup, TagList } from "@/components/base/tags/tags";
import { cx } from "@/utils/cx";
import { CURVA, DURACAO, emSegundos } from "./movimento";
import { horaCompleta, SeletorDeHora } from "../../components/campos-de-data-e-hora";

/*
 * Cronograma de sessões (EVT-89, EVT-175). Desde 18/12/2026, no desenho que saiu das referências do Pinterest
 * (o editor de "working hours" é o mais próximo): uma linha por dia do evento, todos eles, numa grade de duas
 * colunas, a data sempre na mesma largura à esquerda e os horários alinhados à direita, com uma linha fina
 * entre os dias. Dia sem sessão fica apagado, com "Adicionar horário" na própria linha; dia com sessões mostra
 * as etiquetas com o X e um "+" no fim da fila. A sessão grava só o início.
 */

/** Quantos dias o cronograma mostra antes do "Carregar mais" (EVT-175). */
/** Até aqui os dias cabem em botões; passando disso, o calendário. */
const DIAS_EM_BOTOES = 7;
const DIAS_POR_VEZ = 10;

export interface SessaoExtra {
    id: number;
    /** Início, ISO local `AAAA-MM-DDTHH:mm`. */
    valor: string;
    /** Horário de fim `HH:mm` das sessões gravadas antes de 14/12/2026. As novas não têm (só o início, EVT-175). */
    fim: string;
}

export const diasEntre = (inicio: string, fim: string) => {
    const dias: string[] = [];
    const d = new Date(`${inicio.slice(0, 10)}T12:00`);
    const ultimo = new Date(`${fim.slice(0, 10)}T12:00`);
    while (d <= ultimo) {
        dias.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
        d.setDate(d.getDate() + 1);
    }
    return dias;
};

const partes = (d: string) => {
    const data = new Date(`${d}T12:00`);
    const semana = new Intl.DateTimeFormat("pt-BR", { weekday: "short" }).format(data).replace(".", "");
    const mes = new Intl.DateTimeFormat("pt-BR", { month: "short" }).format(data).replace(".", "");
    return { semana: semana.charAt(0).toUpperCase() + semana.slice(1), numero: data.getDate(), mes: mes.charAt(0).toUpperCase() + mes.slice(1), ano: data.getFullYear() };
};
/** O dia num botão: "Sex, 20 de mar". */
const rotuloCurto = (d: string) => {
    const p = partes(d);
    return `${p.semana}, ${p.numero} de ${p.mes}`;
};
const porExtenso = (d: string) => new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" }).format(new Date(`${d}T12:00`));

/** A folhinha deitada: dia da semana, o número em destaque, o mês e o ano. */
function Folhinha({ d }: { d: string }) {
    const p = partes(d);
    return (
        <span className="inline-flex w-36 shrink-0 items-baseline gap-1.5 tabular-nums" aria-hidden="true">
            <span className="text-sm text-tertiary">{p.semana}</span>
            <span className="text-xl font-semibold text-primary">{p.numero}</span>
            <span className="text-sm font-medium text-secondary">{p.mes}</span>
            <span className="text-sm text-tertiary">{p.ano}</span>
        </span>
    );
}

/**
 * A primeira sessão é o próprio começo do evento (18/12/2026, pedido do Victor): assim que a data e a hora de
 * início existem, este quadro aparece embaixo delas com essa sessão, só com o dia e a hora de começar, e o
 * convite para criar as outras. Quem aceita o convite passa a mexer no cronograma inteiro.
 */
export function PrimeiraSessao({ inicio, item, onAdicionar }: { inicio: string; item: string; onAdicionar: () => void }) {
    const plural = item === "sessão" ? "sessões" : "largadas";
    const d = inicio.slice(0, 10);
    return (
        <div className="flex flex-col gap-4">
            <ul className="flex flex-col gap-4" aria-label={`${plural.charAt(0).toUpperCase()}${plural.slice(1)} por dia`}>
                <li className="flex flex-wrap items-center gap-4" aria-label={`${porExtenso(d)}, às ${inicio.slice(11, 16)}`}>
                    <Folhinha d={d} />
                    <span className="text-md text-primary tabular-nums">{inicio.slice(11, 16)}</span>
                </li>
            </ul>
            <Button size="md" color="secondary" iconLeading={Plus} className="self-start" onClick={onAdicionar}>
                {`Criar mais ${plural}`}
            </Button>
        </div>
    );
}

interface CronogramaProps {
    inicio: string;
    fim: string;
    sessoes: SessaoExtra[];
    onChange: (sessoes: SessaoExtra[]) => void;
    /** Vocabulário: "sessão" ou "largada" (evento esportivo). */
    item: string;
    /** Com mapa de lugar marcado: o ícone de mapa no fim de cada dia com sessão, para os setores e assentos (21/12/2026). */
    onMapaDoDia?: (dia: string) => void;
    /** Os dias com algum bloqueio: o botão do mapa fica marcado. */
    diasComBloqueio?: string[];
}

/**
 * Cronograma só com os dias que têm sessão (28/12/2026, EVT-235, pedido do Victor com os prints "default",
 * "intervalo selecionado", "selecionando sessão" e "sessão adicionada"). Escolhido o intervalo, a lista nasce com o
 * dia do início e a sessão na hora de começar; os outros dias entram por "Adicionar outro dia", num calendário só
 * com os dias do intervalo, e saem pela lixeira da linha. Cada sessão é um campo de hora com o X dentro, e o
 * "Adicionar horário" fica por extenso em toda linha. Antes, todo dia do intervalo era uma linha (a versão de
 * baixo, `CronogramaComTodosOsDias`).
 */
export function CronogramaDeSessoes({ inicio, fim, sessoes, onChange, item, onMapaDoDia, diasComBloqueio = [] }: CronogramaProps) {
    const periodo = diasEntre(inicio, fim);
    const plural = item === "sessão" ? "sessões" : "largadas";
    const reduzir = useReducedMotion();
    const [novo, setNovo] = useState<{ dia: string; id: number } | null>(null);
    // Os dias que a pessoa abriu (pelo "Adicionar outro dia", ou que ficaram sem horário pelo X) e os que ela tirou
    // pela lixeira. O dia do início aparece sozinho, a não ser que tenha sido tirado.
    const [abertos, setAbertos] = useState<string[]>([]);
    const [tirados, setTirados] = useState<string[]>([]);
    const atuais = useRef(sessoes);
    atuais.current = sessoes;
    const lista = useRef<HTMLUListElement>(null);

    const diaDe = (s: SessaoExtra) => s.valor.slice(0, 10);
    const primeiroDia = inicio.slice(0, 10);
    const visiveis = [...new Set([...(tirados.includes(primeiroDia) ? [] : [primeiroDia]), ...sessoes.map(diaDe), ...abertos])]
        .filter((d) => periodo.includes(d))
        .sort();
    const livres = periodo.filter((d) => !visiveis.includes(d));

    const mudarHora = (id: number, dia: string, hora: string) => {
        const atual = atuais.current;
        if (atual.some((s) => s.id === id)) onChange(atual.map((s) => (s.id === id ? { ...s, valor: `${dia}T${hora}` } : s)));
        else {
            onChange([...atual, { id, valor: `${dia}T${hora}`, fim: "" }]);
            setNovo(null);
        }
    };
    // Tirar o último horário de um dia deixa a linha, com o "Adicionar horário": quem tira o dia é a lixeira.
    const remover = (ids: number[]) => {
        const dias = atuais.current.filter((s) => ids.includes(s.id)).map(diaDe);
        setAbertos((a) => [...new Set([...a, ...dias])]);
        onChange(atuais.current.filter((s) => !ids.includes(s.id)));
    };
    const tirarDia = (d: string) => {
        setAbertos((a) => a.filter((x) => x !== d));
        setTirados((t) => [...new Set([...t, d])]);
        setNovo((n) => (n?.dia === d ? null : n));
        if (atuais.current.some((s) => diaDe(s) === d)) onChange(atuais.current.filter((s) => diaDe(s) !== d));
        // O foco vai para o "Adicionar outro dia", que continua no mesmo lugar embaixo da lista.
        requestAnimationFrame(() => document.querySelector<HTMLElement>("[data-outro-dia] button")?.focus({ preventScroll: true }));
    };
    const adicionarDia = (d: string) => {
        setTirados((t) => t.filter((x) => x !== d));
        setAbertos((a) => [...new Set([...a, d])]);
        // O foco vai para o "Adicionar horário" do dia que entrou, que é o próximo passo.
        let tentativas = 0;
        const focar = () => {
            const alvo = lista.current?.querySelector<HTMLElement>(`[data-dia="${d}"] [data-adicionar] button`);
            if (alvo) alvo.focus({ preventScroll: true });
            else if (tentativas++ < 20) requestAnimationFrame(focar);
        };
        requestAnimationFrame(focar);
    };
    const primeiraHora = sessoes.map((s) => s.valor.slice(11, 16)).sort()[0];

    return (
        <div className="flex flex-col gap-2">
            <ul ref={lista} className="flex flex-col" aria-label={`${plural.charAt(0).toUpperCase()}${plural.slice(1)} por dia`}>
                <AnimatePresence initial={false}>
                    {visiveis.map((d, i) => (
                        <LinhaDoDia
                            key={d}
                            d={d}
                            item={item}
                            ultima={i === visiveis.length - 1}
                            horarios={sessoes.filter((s) => diaDe(s) === d)}
                            novo={novo?.dia === d ? novo.id : null}
                            horaDosOutrosDias={primeiraHora}
                            onMudarHora={(id, hora) => mudarHora(id, d, hora)}
                            onRemover={remover}
                            onNovo={() => setNovo((n) => (n?.dia === d ? n : { dia: d, id: Date.now() }))}
                            onDescartarNovo={() => setNovo((n) => (n?.dia === d ? null : n))}
                            onMapa={onMapaDoDia && (() => onMapaDoDia(d))}
                            comBloqueio={diasComBloqueio.includes(d)}
                            onTirarDia={() => tirarDia(d)}
                            // O dia único fica: a lixeira só aparece com dois dias ou mais (30/12/2026, EVT-246).
                            podeTirarDia={visiveis.length > 1}
                            maisPorExtenso
                            xDentro
                            animar={!reduzir}
                        />
                    ))}
                </AnimatePresence>
            </ul>
            {livres.length > 0 && (
                <AdicionarOutroDia
                    periodo={periodo}
                    ocupados={visiveis}
                    item={item}
                    rotulo={visiveis.length ? "Adicionar outro dia" : "Adicionar dia"}
                    onEscolher={adicionarDia}
                />
            )}
        </div>
    );
}

/**
 * "Adicionar outro dia" (28/12/2026, EVT-235): o calendário do DS num popover, só com os dias do intervalo; os que
 * já estão na lista ficam marcados e indisponíveis. Abre acima do botão e desce quando não cabe.
 * Também o "Adicionar data" das datas fora da regra (semana-agrupada.tsx, EVT-237).
 */
export function AdicionarOutroDia({ periodo, ocupados, item, rotulo, onEscolher }: { periodo: string[]; ocupados: string[]; item: string; rotulo: string; onEscolher: (d: string) => void }) {
    const [aberto, setAberto] = useState(false);
    const livres = periodo.filter((d) => !ocupados.includes(d));
    return (
        <span data-outro-dia className="flex">
            <AriaDialogTrigger isOpen={aberto} onOpenChange={setAberto}>
                <Button size="sm" color="link-gray" iconLeading={Plus} className="h-9">
                    {rotulo}
                </Button>
                <AriaPopover
                    placement="top start"
                    offset={8}
                    className={({ isEntering, isExiting }) =>
                        cx("z-50 will-change-transform", isEntering && "duration-150 ease-out animate-in fade-in", isExiting && "duration-100 ease-in animate-out fade-out")
                    }
                >
                    {/* A mesma caixa do calendário do campo de data (CampoData), sem a linha da data digitada e o "Hoje". */}
                    <AriaDialog aria-label={`Dia da nova ${item}`} className="rounded-2xl bg-primary p-4 shadow-xl ring ring-secondary_alt outline-hidden">
                        <Calendar
                            aria-label={`Dia da nova ${item}`}
                            minValue={parseDate(periodo[0])}
                            maxValue={parseDate(periodo[periodo.length - 1])}
                            defaultFocusedValue={parseDate(livres[0] ?? periodo[0])}
                            isDateUnavailable={(v) => ocupados.includes(v.toString())}
                            highlightedDates={ocupados.map((d) => parseDate(d))}
                            onChange={(v) => {
                                if (!v) return;
                                onEscolher(v.toString());
                                setAberto(false);
                            }}
                        >
                            <></>
                        </Calendar>
                    </AriaDialog>
                </AriaPopover>
            </AriaDialogTrigger>
        </span>
    );
}

/**
 * Cronograma com cada horário sempre editável (20/12/2026, EVT-219, pedido do Victor: "essa interação para
 * adicionar e editar horário ainda não me pegou" e "o tamanho do campo durante a edição e do badge após a edição
 * me incomoda"). Como no Calendly e no Cal.com, cada sessão é o mesmo campo de hora do Início e do Fim, do mesmo
 * tamanho antes e depois de mexer: sem etiqueta para ler e campo para mudar (dois modos, NN/g), sem confirmar.
 * Uma linha por dia do intervalo, todos eles. Trocado pelo de cima em 28/12/2026 (EVT-235).
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function CronogramaComTodosOsDias({ inicio, fim, sessoes, onChange, item, onMapaDoDia, diasComBloqueio = [] }: CronogramaProps) {
    const dias = diasEntre(inicio, fim);
    const plural = item === "sessão" ? "sessões" : "largadas";
    // O horário novo: o dia e o id que a sessão vai ter, para o campo continuar o mesmo (com o cursor) quando valer.
    const [novo, setNovo] = useState<{ dia: string; id: number } | null>(null);
    const [limite, setLimite] = useState(DIAS_POR_VEZ);
    const visiveis = dias.slice(0, Math.max(limite, novo ? dias.indexOf(novo.dia) + 1 : 0));
    const faltam = dias.length - visiveis.length;
    // As mudanças podem chegar seguidas (sair do campo e sair da linha): sempre a partir da lista mais nova.
    const atuais = useRef(sessoes);
    atuais.current = sessoes;

    const mudarHora = (id: number, dia: string, hora: string) => {
        const lista = atuais.current;
        if (lista.some((s) => s.id === id)) onChange(lista.map((s) => (s.id === id ? { ...s, valor: `${dia}T${hora}` } : s)));
        else {
            onChange([...lista, { id, valor: `${dia}T${hora}`, fim: "" }]);
            setNovo(null);
        }
    };
    const remover = (ids: number[]) => onChange(atuais.current.filter((s) => !ids.includes(s.id)));
    const primeiraHora = sessoes.map((s) => s.valor.slice(11, 16)).sort()[0];

    return (
        <div className="flex flex-col gap-3">
            <ul className="flex flex-col" aria-label={`${plural.charAt(0).toUpperCase()}${plural.slice(1)} por dia`}>
                {visiveis.map((d, i) => (
                    <LinhaDoDia
                        key={d}
                        d={d}
                        item={item}
                        ultima={i === visiveis.length - 1}
                        horarios={sessoes.filter((s) => s.valor.slice(0, 10) === d)}
                        novo={novo?.dia === d ? novo.id : null}
                        // Dia ainda vazio: a lista abre no primeiro horário que o evento já usa nos outros dias.
                        horaDosOutrosDias={primeiraHora}
                        onMudarHora={(id, hora) => mudarHora(id, d, hora)}
                        onRemover={remover}
                        onNovo={() => setNovo((n) => (n?.dia === d ? n : { dia: d, id: Date.now() }))}
                        onDescartarNovo={() => setNovo((n) => (n?.dia === d ? null : n))}
                        onMapa={onMapaDoDia && (() => onMapaDoDia(d))}
                        comBloqueio={diasComBloqueio.includes(d)}
                    />
                ))}
            </ul>

            {faltam > 0 && (
                <Button size="sm" color="link-gray" className="self-start" onClick={() => setLimite((n) => n + DIAS_POR_VEZ)}>
                    {`Carregar mais (${faltam} ${faltam === 1 ? "dia" : "dias"})`}
                </Button>
            )}
        </div>
    );
}

/**
 * Uma linha por dia: a data à esquerda, na altura dos campos, e à direita um campo de hora por sessão, cada um com
 * o X de tirar, e o "+" no fim da fila ("Adicionar horário" por extenso, quando o dia não tem nenhuma). O "+" cria
 * um campo vazio com o cursor e a lista aberta, rolada para depois do último horário do dia; escolher ou digitar já
 * vale. Enquanto o foco está na linha a ordem fica parada, para nada trocar de lugar sob o cursor; ao sair, os
 * campos deslizam para a ordem das horas, e campo deixado vazio sai.
 */
function LinhaDoDia({
    d,
    item,
    horarios,
    novo,
    horaDosOutrosDias,
    ultima,
    onMudarHora,
    onRemover,
    onNovo,
    onDescartarNovo,
    onMapa,
    comBloqueio = false,
    onTirarDia,
    podeTirarDia = true,
    maisPorExtenso = false,
    xDentro = false,
    animar = false,
}: {
    onMapa?: () => void;
    comBloqueio?: boolean;
    /** A lixeira no fim da linha: tira o dia e os horários dele (EVT-235). */
    onTirarDia?: () => void;
    /** Sem ela, a lixeira some: o dia único da lista não sai, só os horários dele (EVT-246). */
    podeTirarDia?: boolean;
    /** "Adicionar horário" por extenso mesmo com horários no dia (EVT-235). Antes, só o "+". */
    maisPorExtenso?: boolean;
    /** O X de cada horário dentro do campo, depois de uma linha (EVT-235). Antes, ao lado. */
    xDentro?: boolean;
    /** A linha entra e sai deslizando a altura (dentro de um AnimatePresence). */
    animar?: boolean;
    d: string;
    item: string;
    horarios: SessaoExtra[];
    /** Id do horário novo deste dia, ainda sem hora. */
    novo: number | null;
    /** O primeiro horário do evento, para a lista do dia vazio abrir nele. */
    horaDosOutrosDias?: string;
    ultima: boolean;
    onMudarHora: (id: number, hora: string) => void;
    onRemover: (ids: number[]) => void;
    onNovo: () => void;
    onDescartarNovo: () => void;
}) {
    const reduzir = useReducedMotion();
    const linha = useRef<HTMLLIElement>(null);
    const [parada, setParada] = useState<number[] | null>(null);
    // Campos de sessão que a pessoa esvaziou: saem quando ela sai da linha, não a cada tecla.
    const vazios = useRef(new Set<number>());
    const saida = useRef(0);
    const ultimo = useRef({ onRemover, onDescartarNovo, novo });
    ultimo.current = { onRemover, onDescartarNovo, novo };
    useEffect(() => () => window.clearTimeout(saida.current), []);

    const hora = (s: SessaoExtra) => s.valor.slice(11, 16);
    const naOrdem = [...horarios].sort((a, b) => a.valor.localeCompare(b.valor));
    const naTela = parada ? [...parada.flatMap((id) => horarios.filter((h) => h.id === id)), ...horarios.filter((h) => !parada.includes(h.id))] : naOrdem;
    const campos = [...naTela.map((s) => ({ id: s.id, hora: hora(s) })), ...(novo != null ? [{ id: novo, hora: "" }] : [])];
    const contagem = new Map<string, number>();
    horarios.forEach((s) => contagem.set(hora(s), (contagem.get(hora(s)) ?? 0) + 1));
    const repetida = [...contagem].find(([, n]) => n > 1)?.[0];
    // A lista do horário novo abre no último horário do dia (o próximo vem logo embaixo) ou, no dia vazio, no
    // primeiro que o evento já usa (lembrar as escolhas anteriores, padrão "adicionar outro" do Home Office).
    const ultimaHora = naOrdem.at(-1) ? hora(naOrdem.at(-1)!) : horaDosOutrosDias;
    const Item = `${item.charAt(0).toUpperCase()}${item.slice(1)}`;

    // O foco passa pela lista de horários, que mora fora da linha (popover): o React leva o foco dela até aqui, e a
    // saída só conta se nenhum foco voltar no mesmo instante.
    const entrou = () => {
        window.clearTimeout(saida.current);
        setParada((p) => p ?? naOrdem.map((s) => s.id));
    };
    const saiu = () => {
        window.clearTimeout(saida.current);
        saida.current = window.setTimeout(() => {
            const { onRemover: tirar, onDescartarNovo: descartar, novo: aindaNovo } = ultimo.current;
            setParada(null);
            if (vazios.current.size) {
                tirar([...vazios.current]);
                vazios.current.clear();
            }
            if (aindaNovo != null) descartar();
        }, 0);
    };
    const focarNoMais = () => requestAnimationFrame(() => linha.current?.querySelector<HTMLElement>("[data-adicionar] button")?.focus());

    const p = partes(d);
    const vazio = campos.length === 0;
    const comAcoes = !!onMapa || !!onTirarDia;
    const tirar = (c: { id: number; hora: string }) => {
        vazios.current.delete(c.id);
        if (c.id === novo) onDescartarNovo();
        else onRemover([c.id]);
        focarNoMais();
    };
    // A linha desliza a altura ao entrar e sair (UI-VIS-008); o recorte só vale durante o movimento, para não cortar
    // o anel de foco da lixeira.
    const movimento = animar
        ? {
              initial: { height: 0, opacity: 0, overflow: "hidden" as const },
              animate: { height: "auto", opacity: 1, transitionEnd: { overflow: "visible" as const } },
              exit: { height: 0, opacity: 0, overflow: "hidden" as const },
              transition: { duration: emSegundos(DURACAO.base), ease: CURVA.entrada },
          }
        : {};
    return (
        <motion.li ref={linha} onFocus={entrou} onBlur={saiu} data-dia={d} aria-label={porExtenso(d)} {...movimento}>
        <div
            className={cx(
                "grid items-start gap-4 py-3",
                comAcoes ? "grid-cols-[6.5rem_minmax(0,1fr)_auto]" : "grid-cols-[6.5rem_minmax(0,1fr)]",
                !ultima && "border-b border-secondary",
            )}
        >
            <span className="flex h-10 items-center tabular-nums" aria-hidden="true">
                <span className={cx("text-md", vazio ? "text-tertiary" : "text-primary")}>{`${p.semana}, ${p.numero}`}</span>
                <span className="text-md whitespace-pre text-tertiary">{` ${p.mes}`}</span>
            </span>
            <div className="flex min-w-0 flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    {campos.map((c) => (
                        <motion.div
                            key={c.id}
                            layout={reduzir ? false : "position"}
                            transition={{ duration: emSegundos(DURACAO.base), ease: CURVA.entrada }}
                            className="flex items-center gap-1"
                        >
                            <SeletorDeHora
                                label={`${Item} em ${porExtenso(d)}`}
                                rotuloOculto
                                valor={c.hora}
                                onChange={(h) => {
                                    if (!h) {
                                        if (c.id !== novo) vazios.current.add(c.id);
                                        return;
                                    }
                                    vazios.current.delete(c.id);
                                    onMudarHora(c.id, h);
                                }}
                                isInvalid={!!c.hora && c.hora === repetida}
                                abrirAoMontar={c.id === novo}
                                perto={ultimaHora}
                                className={xDentro ? "w-38" : "w-28"}
                                acaoNoFim={
                                    xDentro ? (
                                        <ButtonUtility icon={XClose} size="xs" color="tertiary" tooltip={c.hora ? `Tirar a ${item} das ${c.hora}` : "Descartar"} onClick={() => tirar(c)} />
                                    ) : undefined
                                }
                            />
                            {!xDentro && (
                                <ButtonUtility icon={XClose} size="xs" color="tertiary" tooltip={c.hora ? `Tirar a ${item} das ${c.hora}` : "Descartar"} onClick={() => tirar(c)} />
                            )}
                        </motion.div>
                    ))}
                    {/* Com um horário novo ainda sem hora, o "+" some até ele valer ou sair (pedido do Victor: "se eu não
                        posso criar um horário durante a edição, pode tirar o botão de adição nesse meio tempo"). Antes
                        ele ficava, e clicar nele só voltava para o campo novo. */}
                    {novo == null && (
                    <span data-adicionar className="flex">
                        {vazio || maisPorExtenso ? (
                            // Sem moldura (link-gray), para começar na mesma coluna dos campos das linhas de cima.
                            <Button size="sm" color="link-gray" iconLeading={Plus} onClick={onNovo} className="h-10">
                                Adicionar horário
                            </Button>
                        ) : (
                            <ButtonUtility icon={Plus} size="sm" color="tertiary" tooltip={`Adicionar horário em ${porExtenso(d)}`} onClick={onNovo} />
                        )}
                    </span>
                    )}
                </div>
                {repetida && <p className="text-sm text-error-primary">{`Já existe uma ${item} às ${repetida}.`}</p>}
            </div>
            {/* O mapa do dia no fim da linha, como no evento recorrente (21/12/2026, pedido do Victor, com as referências
                do Fanbase e do Eventbrite: o ajuste de uma data fica na própria data). Só no dia com sessão. */}
            {comAcoes && (
                <span className="flex h-10 items-center gap-2">
                    {/* Com um ponto no canto quando o dia tem bloqueio (21/12/2026, Design Weekly). Antes, só o botão secundário. */}
                    {onMapa && horarios.length > 0 && (
                        <span className="relative inline-flex">
                            <ButtonUtility
                                icon={Map01}
                                size="sm"
                                color={comBloqueio ? "secondary" : "tertiary"}
                                tooltip={comBloqueio ? `Setores e assentos em ${porExtenso(d)}, com bloqueio` : `Setores e assentos em ${porExtenso(d)}`}
                                onClick={onMapa}
                            />
                            {comBloqueio && <span aria-hidden="true" className="pointer-events-none absolute -top-0.5 -right-0.5 size-2 rounded-full bg-fg-primary ring-[1.5px] ring-bg-primary" />}
                        </span>
                    )}
                    {/* A lixeira tira o dia inteiro, com os horários dele (EVT-235). Com um dia só na lista, ela some com um
                        fade e volta quando entra o segundo dia (30/12/2026, EVT-246, pedido do Victor: "A lixeira não deve
                        tirar o item único"). Era:
                    {onTirarDia && <ButtonUtility icon={Trash01} size="sm" color="tertiary" tooltip={`Tirar ${porExtenso(d)}`} onClick={onTirarDia} />} */}
                    <AnimatePresence initial={false}>
                        {onTirarDia && podeTirarDia && (
                            <motion.span
                                key="lixeira"
                                className="inline-flex"
                                initial={reduzir ? false : { opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={reduzir ? undefined : { opacity: 0 }}
                                transition={{ duration: emSegundos(DURACAO.base), ease: CURVA.entrada }}
                            >
                                <ButtonUtility icon={Trash01} size="sm" color="tertiary" tooltip={`Tirar ${porExtenso(d)}`} onClick={onTirarDia} />
                            </motion.span>
                        )}
                    </AnimatePresence>
                </span>
            )}
        </div>
        </motion.li>
    );
}

/** O cronograma com as etiquetas e o confirmar (18/12/2026 a 20/12/2026), trocado pelo de cima em EVT-219. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function CronogramaDeSessoesComEtiquetas({ inicio, fim, sessoes, onChange, item }: CronogramaProps) {
    const dias = diasEntre(inicio, fim);
    const plural = item === "sessão" ? "sessões" : "largadas";
    // O horário que está nascendo: o dia e o que já foi digitado. Some ao confirmar ou descartar.
    const [rascunho, setRascunho] = useState<{ dia: string; hora: string; tentou: boolean } | null>(null);
    const [limite, setLimite] = useState(DIAS_POR_VEZ);
    // Todos os dias do evento viram linha (18/12/2026): o dia sem sessão não some, fica apagado com o convite
    // na própria linha. Antes só os dias com sessão eram linha, e os outros, botões soltos embaixo.
    const visiveis = dias.slice(0, Math.max(limite, rascunho ? dias.indexOf(rascunho.dia) + 1 : 0));
    const horariosDe = (d: string) => sessoes.filter((s) => s.valor.slice(0, 10) === d).sort((a, b) => a.valor.localeCompare(b.valor));

    const repetida = !!rascunho?.hora && sessoes.some((s) => s.valor === `${rascunho.dia}T${rascunho.hora}`);
    /* O campo de hora só manda a hora ao sair dele (20/12/2026, campos com máscara): o Enter traz o que está
       escrito. Era: const confirmar = () => { if (!rascunho) return; if (!rascunho.hora || repetida) ... } */
    const confirmar = (escrita?: string) => {
        if (!rascunho) return;
        const hora = escrita ?? rascunho.hora;
        const jaExiste = !!hora && sessoes.some((s) => s.valor === `${rascunho.dia}T${hora}`);
        if (!hora || jaExiste) return setRascunho({ ...rascunho, hora, tentou: true });
        onChange([...sessoes, { id: Date.now(), valor: `${rascunho.dia}T${hora}`, fim: "" }]);
        setRascunho(null);
    };
    const novaNoDia = (d: string) => setRascunho({ dia: d, hora: "", tentou: false });
    const faltam = dias.length - visiveis.length;

    return (
        <div className="flex flex-col gap-3">
            {/* O título "Cronograma de sessões" saiu daqui em 18/12/2026: as sessões ganharam a própria caixa na
                tela, e dois títulos seguidos diziam a mesma coisa duas vezes. Saiu também o convite de quando
                não havia sessão nenhuma ("Sem pelo menos uma sessão, o evento não pode ser criado."): cada linha
                já convida no lugar dela, e o erro de criar sem sessão se diz embaixo do cronograma. */}
            <ul className="flex flex-col" aria-label={`${plural.charAt(0).toUpperCase()}${plural.slice(1)} por dia`}>
                {visiveis.map((d, i) => (
                    <LinhaDoDiaComEtiquetas
                        key={d}
                        d={d}
                        item={item}
                        ultima={i === visiveis.length - 1}
                        horarios={horariosDe(d)}
                        rascunho={rascunho?.dia === d ? rascunho : null}
                        repetida={rascunho?.dia === d && repetida}
                        onRemover={(id) => onChange(sessoes.filter((s) => s.id !== id))}
                        onNovoHorario={() => novaNoDia(d)}
                        onRascunho={(hora) => setRascunho((r) => (r ? { ...r, hora, tentou: false } : r))}
                        onConfirmar={confirmar}
                        onDescartar={() => setRascunho(null)}
                    />
                ))}
            </ul>

            {faltam > 0 && (
                <Button size="sm" color="link-gray" className="self-start" onClick={() => setLimite((n) => n + DIAS_POR_VEZ)}>
                    {`Carregar mais (${faltam} ${faltam === 1 ? "dia" : "dias"})`}
                </Button>
            )}

            {/* Saíram daqui em 18/12/2026 os botões com a data dos dias sem sessão e, acima de sete dias, o
                calendário de "Adicionar sessão": agora todo dia do evento tem a sua linha, com o convite nela.
                O calendário (EscolherDia) continua no arquivo, sem uso, enquanto a decisão não fecha. */}
        </div>
    );
}

/**
 * Uma linha por dia: a data numa coluna de largura fixa à esquerda, os horários em etiquetas à direita e, no
 * fim da fila, o "+" (ou "Adicionar horário" por extenso, quando o dia ainda não tem nenhum). Trocada pela
 * `LinhaDoDia` de campos em EVT-219.
 */
function LinhaDoDiaComEtiquetas({
    d,
    item,
    horarios,
    rascunho,
    repetida,
    ultima,
    onRemover,
    onNovoHorario,
    onRascunho,
    onConfirmar,
    onDescartar,
}: {
    d: string;
    item: string;
    horarios: SessaoExtra[];
    rascunho: { hora: string; tentou: boolean } | null;
    repetida: boolean;
    /** Última linha da lista: sem a linha fina embaixo. */
    ultima: boolean;
    onRemover: (id: number) => void;
    onNovoHorario: () => void;
    onRascunho: (hora: string) => void;
    onConfirmar: (escrita?: string) => void;
    onDescartar: () => void;
}) {
    const campo = useRef<HTMLDivElement>(null);
    // O campo nasce com o cursor nele, um quadro depois de aparecer (CEV-20).
    useEffect(() => {
        if (!rascunho) return;
        // Era '[role="spinbutton"]', antes dos campos com máscara (20/12/2026).
        const id = requestAnimationFrame(() => campo.current?.querySelector<HTMLElement>("input")?.focus());
        return () => cancelAnimationFrame(id);
    }, [!!rascunho]);
    const erro = rascunho?.tentou ? (repetida ? `Já existe uma ${item} nesse dia e horário.` : "Escolha o horário de início.") : repetida ? `Já existe uma ${item} nesse dia e horário.` : null;

    const p = partes(d);
    const vazio = horarios.length === 0 && !rascunho;
    return (
        <li className={cx("grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-4 py-2.5", !ultima && "border-b border-secondary")} aria-label={porExtenso(d)}>
            <span className="tabular-nums" aria-hidden="true">
                <span className={cx("text-md", vazio ? "text-tertiary" : "text-primary")}>{`${p.semana}, ${p.numero}`}</span>
                <span className="text-md text-tertiary">{` ${p.mes}`}</span>
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex min-h-9 flex-wrap items-center gap-2">
                    {horarios.length > 0 && (
                        <TagGroup label={`Horários de ${porExtenso(d)}`} size="md" onRemove={(keys) => [...keys].forEach((k) => onRemover(Number(k)))} className="contents">
                            <TagList className="contents" items={horarios.map((s) => ({ id: s.id, hora: s.valor.slice(11, 16) }))}>
                                {(s) => (
                                    <Tag id={s.id} textValue={`${item} das ${s.hora}`}>
                                        <span className="tabular-nums">{s.hora}</span>
                                    </Tag>
                                )}
                            </TagList>
                        </TagGroup>
                    )}
                    {rascunho ? (
                        <div
                            ref={campo}
                            className="flex items-center gap-1"
                            // Enter confirma (na captura: o campo de hora do react-aria segura o Enter); Esc com a lista
                            // de horários fechada descarta.
                            onKeyDownCapture={(e) => {
                                if (e.key !== "Enter") return;
                                e.preventDefault();
                                e.stopPropagation();
                                const escrita = e.target instanceof HTMLInputElement ? horaCompleta(e.target.value) : "";
                                onConfirmar(escrita || undefined);
                            }}
                            onKeyDown={(e) => {
                                if (e.key === "Escape" && !e.defaultPrevented) onDescartar();
                            }}
                        >
                            <SeletorDeHora label={`Horário de início da nova ${item}`} rotuloOculto tamanho="sm" valor={rascunho.hora} onChange={onRascunho} isInvalid={!!erro} className="w-28" />
                            <ButtonUtility icon={Check} size="sm" color="secondary" tooltip={`Confirmar ${item}`} onClick={() => onConfirmar()} />
                            <ButtonUtility icon={XClose} size="sm" color="tertiary" tooltip="Descartar" onClick={onDescartar} />
                        </div>
                    ) : vazio ? (
                        // Dia ainda sem nenhum horário: o convite por extenso, que é o que a linha tem a oferecer.
                        // Sem moldura (link-gray), para começar na mesma coluna das etiquetas das linhas de cima.
                        <Button size="sm" color="link-gray" iconLeading={Plus} onClick={onNovoHorario}>
                            Adicionar horário
                        </Button>
                    ) : (
                        // Com horários na linha, o "+" no fim da fila basta: o texto repetido em toda linha virava ruído.
                        <ButtonUtility icon={Plus} size="sm" color="tertiary" tooltip={`Adicionar horário em ${porExtenso(d)}`} onClick={onNovoHorario} />
                    )}
                </div>
                {erro && <p className="text-sm text-error-primary">{erro}</p>}
            </div>
        </li>
    );
}

/** "Adicionar sessão": um calendário só com os dias do evento; os que já têm sessão ficam marcados (CEV-20). */
function EscolherDia({ dias, comSessao, item, onEscolher }: { dias: string[]; comSessao: string[]; item: string; onEscolher: (d: string) => void }) {
    const [aberto, setAberto] = useState(false);
    return (
        <AriaDialogTrigger isOpen={aberto} onOpenChange={setAberto}>
            <Button size="md" color="secondary" iconLeading={Plus} className="w-full">
                {`Adicionar ${item}`}
            </Button>
            <AriaPopover
                placement="bottom"
                offset={8}
                className={({ isEntering, isExiting }) => cx("z-50 will-change-transform", isEntering && "duration-150 ease-out animate-in fade-in", isExiting && "duration-100 ease-in animate-out fade-out")}
            >
                <AriaDialog aria-label={`Dia da nova ${item}`} className="rounded-2xl bg-primary px-6 py-5 shadow-xl ring ring-secondary_alt outline-hidden">
                    <Calendar
                        aria-label={`Dia da nova ${item}`}
                        minValue={parseDate(dias[0])}
                        maxValue={parseDate(dias[dias.length - 1])}
                        defaultFocusedValue={parseDate(dias[0])}
                        highlightedDates={comSessao.map((d) => parseDate(d))}
                        onChange={(v) => {
                            if (!v) return;
                            onEscolher(v.toString());
                            setAberto(false);
                        }}
                    >
                        <p className="text-sm text-tertiary">{`Só os dias do evento. Os que já têm ${item === "sessão" ? "sessão" : "largada"} estão marcados.`}</p>
                    </Calendar>
                </AriaDialog>
            </AriaPopover>
        </AriaDialogTrigger>
    );
}
