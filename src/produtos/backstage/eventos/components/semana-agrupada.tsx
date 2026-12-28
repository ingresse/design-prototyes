import { type ReactNode, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CalendarDate, CalendarPlus01, Map01, Plus, SlashCircle01, Trash01 } from "@untitledui/icons";
import { ToggleButton as AriaToggleButton } from "react-aria-components";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { useTransicao } from "@/components/foundations/transicao";
import { novoId, type DiaDaSemana, type HorarioDaRecorrencia } from "@/plataforma";
import { cx } from "@/utils/cx";
import {
    apoioDoDia,
    CampoDuracao,
    comIdsNovos,
    DiaFechado,
    erroDosHorarios,
    HORARIO_PADRAO,
    HorariosDoDia,
    Secao,
    somarHoras,
    type DataEspecial,
    type RegraNoFormulario,
} from "../../evento-recorrente/components/campo-recorrencia";
import { DIAS_NA_TELA, type SemanaDaAgenda } from "../../evento-recorrente/data/recorrencia";
import { AdicionarOutroDia, diasEntre } from "./cronograma-de-sessoes";
import { classeDaPilula } from "./escolhas-da-ficha";

/* ------------------------------------------------------------------ */
/*  FORA DE USO desde EVT-238 (horarios-da-semana.tsx): fica até a      */
/*  decisão fechar.                                                    */
/*  Os horários de mais de 8 dias no Criar evento (28/12/2026, EVT-237) */
/*                                                                     */
/*  Direção A, escolhida pelo Victor ("Seguir com a A"): os dias com o */
/*  mesmo horário numa linha só, marcados por bolinhas, como as horas   */
/*  de trabalho do Google Agenda; embaixo, as datas fora da regra, com */
/*  outro horário ou fechadas, como os "date overrides" do Cal.com e   */
/*  as "date-specific hours" do Calendly. Era uma linha por dia da     */
/*  semana (CampoRecorrencia), o mesmo horário repetido sete vezes.    */
/* ------------------------------------------------------------------ */

/** Um horário e os dias que o seguem. Dia fora de todos os grupos = fechado. */
interface Grupo {
    id: string;
    dias: DiaDaSemana[];
    horarios: HorarioDaRecorrencia[];
}

const LETRA: Record<DiaDaSemana, string> = { 0: "D", 1: "S", 2: "T", 3: "Q", 4: "Q", 5: "S", 6: "S" };
const ORDEM = DIAS_NA_TELA.map((d) => d.id);
const ordenar = (dias: DiaDaSemana[]) => [...dias].sort((a, b) => ORDEM.indexOf(a) - ORDEM.indexOf(b));
const nomeDoDia = (d: DiaDaSemana) => DIAS_NA_TELA.find((x) => x.id === d)!.longo;
const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const emLista = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} e ${xs.at(-1)}`);
const comPreposicao = (d: DiaDaSemana) => `${d === 0 || d === 6 ? "no" : "na"} ${nomeDoDia(d)}`;
const assinatura = (h: HorarioDaRecorrencia[]) => h.map((x) => `${x.inicio}-${x.fim}`).join(",");
const focar = (seletor: string) => requestAnimationFrame(() => document.querySelector<HTMLElement>(seletor)?.focus());

/** Os grupos que a semana tem: os dias abertos com o mesmo horário juntos, na ordem da tela. Reaproveita os ids de antes. */
function gruposDaSemana(semana: SemanaDaAgenda, anteriores: Grupo[] = []): Grupo[] {
    const grupos: Grupo[] = [];
    for (const d of ORDEM) {
        const h = semana[d];
        if (!h.length) continue;
        const igual = grupos.find((g) => assinatura(g.horarios) === assinatura(h));
        if (igual) igual.dias.push(d);
        else grupos.push({ id: anteriores[grupos.length]?.id ?? novoId("grupo"), dias: [d], horarios: h });
    }
    return grupos.length ? grupos : [{ id: anteriores[0]?.id ?? novoId("grupo"), dias: [], horarios: [{ id: novoId("hor"), ...HORARIO_PADRAO }] }];
}

/** Os grupos guardados ainda contam a semana? Cada dia num grupo só, com o horário dele, e nenhum dia aberto de fora. */
function coerentes(grupos: Grupo[], semana: SemanaDaAgenda) {
    if (!grupos.length) return false;
    const vistos = new Set<DiaDaSemana>();
    for (const g of grupos)
        for (const d of g.dias) {
            if (vistos.has(d) || assinatura(semana[d]) !== assinatura(g.horarios)) return false;
            vistos.add(d);
        }
    return ORDEM.every((d) => vistos.has(d) || !semana[d].length);
}

/** O horário novo começa onde o último termina e dura 4 h, como no editor da semana. */
const novoHorario = (horarios: HorarioDaRecorrencia[]): HorarioDaRecorrencia => {
    const ultimo = horarios.at(-1);
    const inicio = ultimo && /^\d\d:\d\d$/.test(ultimo.fim) ? ultimo.fim : HORARIO_PADRAO.inicio;
    return { id: novoId("hor"), inicio, fim: somarHoras(inicio, 4) };
};

const partesDaData = (iso: string) => {
    const data = new Date(`${iso}T12:00`);
    const curto = (o: Intl.DateTimeFormatOptions) => maiuscula(new Intl.DateTimeFormat("pt-BR", o).format(data).replace(".", ""));
    return { semana: curto({ weekday: "short" }), numero: data.getDate(), mes: curto({ month: "short" }) };
};
const dataPorExtenso = (iso: string) => new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long" }).format(new Date(`${iso}T12:00`));

/**
 * A linha de um grupo ou de uma data: a cabeça (as bolinhas ou a data), os horários, o apoio, o "Adicionar horário" e as
 * ações. Com espaço, tudo numa linha, as ações logo depois dos horários (sem o "buraquinho" da Jana); estreita (celular), a cabeça em cima, os horários embaixo e as ações
 * na linha do "Adicionar horário". A medida é a do Quando (`@container`), não a da tela.
 */
function LinhaDaRegra({ cabeca, campos, apoio, adicionar, acoes }: { cabeca: ReactNode; campos: ReactNode; apoio: ReactNode; adicionar: ReactNode; acoes: ReactNode }) {
    return (
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 @[42rem]:grid-cols-[auto_auto_minmax(0,1fr)] @[42rem]:items-start @[42rem]:gap-x-4">
            <div className="col-span-2 flex h-9 items-center @[42rem]:col-span-1 @[42rem]:col-start-1 @[42rem]:row-start-1">{cabeca}</div>
            <div className="col-span-2 min-w-0 @[42rem]:col-span-1 @[42rem]:col-start-2 @[42rem]:row-start-1">{campos}</div>
            <div className="col-span-2 empty:hidden @[42rem]:col-span-1 @[42rem]:col-start-2">{apoio}</div>
            {/* No celular, o "Adicionar horário" e as ações dividem uma linha; com espaço, cada um vai para a sua coluna. */}
            <div className="col-span-2 flex items-center justify-between gap-3 @[42rem]:contents">
                <div className="flex @[42rem]:col-start-2">{adicionar}</div>
                <div className="flex items-center gap-1 @[42rem]:col-start-3 @[42rem]:row-start-1 @[42rem]:h-9">{acoes}</div>
            </div>
        </div>
    );
}

const Apoio = ({ erro, texto }: { erro?: string; texto: string }) =>
    erro ? <p className="text-sm text-error-primary contain-inline-size">{erro}</p> : texto ? <p className="text-sm text-tertiary contain-inline-size">{texto}</p> : null;

export function SemanaAgrupada({
    valor,
    onChange,
    mostrarErros,
    onMapaDosDias,
    bloqueiosDoDia,
}: {
    valor: RegraNoFormulario;
    onChange: (v: RegraNoFormulario) => void;
    mostrarErros: boolean;
    /** Com mapa de lugar marcado: os setores à venda nos dias de um horário (21/12/2026, agora por grupo). */
    onMapaDosDias?: (dias: DiaDaSemana[]) => void;
    bloqueiosDoDia?: Partial<Record<DiaDaSemana, number>>;
}) {
    const transicao = useTransicao();
    // Os grupos ficam guardados para um horário não se juntar a outro no meio da digitação. Se a semana mudar por fora (a
    // troca de sessões para recorrente, o painel do calendário), eles se refazem a partir dela.
    const [guardados, setGuardados] = useState<Grupo[]>(() => gruposDaSemana(valor.semana));
    let grupos = guardados;
    if (!coerentes(guardados, valor.semana)) {
        grupos = gruposDaSemana(valor.semana, guardados);
        setGuardados(grupos);
    }

    const erro = erroDosHorarios(valor);
    const marcar = (campo: string) => mostrarErros && erro?.campo === campo;
    const marcarLinha = (campo: string, linha: string) => marcar(campo) && erro?.linha === linha;

    /* a semana */
    const aplicar = (novos: Grupo[]) => {
        const semana = { ...valor.semana };
        for (const d of ORDEM) semana[d] = [];
        for (const g of novos) for (const d of g.dias) semana[d] = comIdsNovos(g.horarios);
        setGuardados(novos);
        onChange({ ...valor, semana });
    };
    const mudarHorarios = (id: string, horarios: HorarioDaRecorrencia[]) => aplicar(grupos.map((g) => (g.id === id ? { ...g, horarios } : g)));
    /** Marcar um dia num horário tira o dia do horário em que ele estava; desmarcar fecha o dia. */
    const alternarDia = (id: string, d: DiaDaSemana) => {
        const marcado = grupos.find((g) => g.id === id)!.dias.includes(d);
        aplicar(grupos.map((g) => (g.id === id ? { ...g, dias: marcado ? g.dias.filter((x) => x !== d) : ordenar([...g.dias, d]) } : { ...g, dias: g.dias.filter((x) => x !== d) })));
    };
    /** O horário novo nasce sem dias e com o horário do último: quase sempre só um pedaço muda. */
    const adicionarGrupo = () => {
        const novo: Grupo = { id: novoId("grupo"), dias: [], horarios: comIdsNovos(grupos.at(-1)?.horarios ?? [{ id: "", ...HORARIO_PADRAO }]) };
        aplicar([...grupos, novo]);
        focar(`[data-grupo-id="${novo.id}"] [data-dia-da-semana]`);
    };
    /** Tirar um horário devolve os dias dele ao primeiro que sobra, a regra geral, em vez de fechá-los. */
    const tirarGrupo = (id: string) => {
        const tirado = grupos.find((g) => g.id === id)!;
        const resto = grupos.filter((g) => g.id !== id);
        resto[0] = { ...resto[0], dias: ordenar([...resto[0].dias, ...tirado.dias]) };
        aplicar(resto);
    };
    const adicionarHorario = (g: Grupo) => {
        const novo = novoHorario(g.horarios);
        mudarHorarios(g.id, [...g.horarios, novo]);
        focar(`[data-horario-id="${novo.id}"] input`);
    };
    const fechados = ORDEM.filter((d) => !grupos.some((g) => g.dias.includes(d)));

    /* as datas fora da regra */
    const datas = [...valor.datasEspeciais].sort((a, b) => a.dia.localeCompare(b.dia));
    const periodo = valor.periodoInicio && valor.periodoFim && valor.periodoFim >= valor.periodoInicio ? diasEntre(valor.periodoInicio, valor.periodoFim) : [];
    const setDatas = (lista: DataEspecial[]) => onChange({ ...valor, datasEspeciais: lista });
    const setData = (id: string, mudanca: Partial<DataEspecial>) => setDatas(valor.datasEspeciais.map((x) => (x.id === id ? { ...x, ...mudanca } : x)));
    /** A data nova chega com o horário do dia da semana dela (ou da regra geral, se o dia é fechado): só o que muda se mexe. */
    const horariosDaData = (dia: string) => {
        const doDia = valor.semana[new Date(`${dia}T12:00`).getDay() as DiaDaSemana];
        return comIdsNovos(doDia.length ? doDia : grupos[0].horarios);
    };
    const adicionarData = (dia: string) => {
        const id = novoId("data");
        setDatas([...valor.datasEspeciais, { id, dia, horarios: horariosDaData(dia) }]);
        focar(`[data-data-id="${id}"] input`);
    };

    const entrada = { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: "auto" }, exit: { opacity: 0, height: 0 }, transition: transicao };

    return (
        <div className="@container flex flex-col gap-8">
            <CampoDuracao
                valor={valor.duracao}
                onChange={(m) => onChange({ ...valor, duracao: m })}
                intervalo={valor.intervalo ?? 0}
                onIntervalo={(m) => onChange({ ...valor, intervalo: m })}
            />

            <Secao icone={CalendarDate} titulo="Horários de funcionamento" erro={marcar("semana")}>
                {/* -mb-4: o vão do último item (pb-4) não soma com o da seção. */}
                <ul className="-mb-4 flex flex-col">
                    <AnimatePresence initial={false}>
                        {grupos.map((g) => {
                            const nome = g.dias.length ? emLista(g.dias.map(nomeDoDia)) : "horário novo";
                            const linhaComErro = g.dias.find((d) => marcarLinha("semana", String(d)));
                            const comBloqueio = g.dias.some((d) => (bloqueiosDoDia?.[d] ?? 0) > 0);
                            // Sem "16 sessões, a última às 17:30." (28/12/2026, pedido do Victor: "Essa mensagem [...] pode tirar").
                            // Era `[sessoesNoDia(g.horarios, valor.duracao, valor.intervalo ?? 0), apoioDoDia(g.horarios)]`.
                            const texto = g.dias.length ? apoioDoDia(g.horarios) : "Escolha os dias deste horário.";
                            return (
                                <motion.li key={g.id} data-grupo-id={g.id} {...entrada} className="overflow-hidden">
                                    {/* O vão entre os grupos fica dentro do item, para a altura animar sem pulo. */}
                                    <div className="pb-4">
                                        <LinhaDaRegra
                                            cabeca={
                                                <div role="group" aria-label={`Dias do horário: ${nome}`} className="flex items-center gap-1">
                                                    {DIAS_NA_TELA.map((d) => (
                                                        <AriaToggleButton
                                                            key={d.id}
                                                            data-dia-da-semana={d.id}
                                                            aria-label={maiuscula(d.longo)}
                                                            isSelected={g.dias.includes(d.id)}
                                                            onChange={() => alternarDia(g.id, d.id)}
                                                            className={({ isSelected, isHovered, isFocusVisible }) =>
                                                                cx(classeDaPilula({ isSelected, isHovered, isFocusVisible }), "w-8 justify-center px-0")
                                                            }
                                                        >
                                                            {LETRA[d.id]}
                                                        </AriaToggleButton>
                                                    ))}
                                                </div>
                                            }
                                            campos={<HorariosDoDia horarios={g.horarios} nome={nome} invalido={!!linhaComErro} onChange={(h) => mudarHorarios(g.id, h)} />}
                                            apoio={<Apoio erro={linhaComErro !== undefined ? erro?.texto : undefined} texto={texto} />}
                                            adicionar={
                                                <Button size="sm" color="link-gray" iconLeading={Plus} className="h-8" aria-label={`Adicionar horário: ${nome}`} onClick={() => adicionarHorario(g)}>
                                                    Adicionar horário
                                                </Button>
                                            }
                                            acoes={
                                                <>
                                                    {onMapaDosDias && g.dias.length > 0 && (
                                                        <span className="relative inline-flex">
                                                            <ButtonUtility
                                                                size="sm"
                                                                color="tertiary"
                                                                icon={Map01}
                                                                tooltip={comBloqueio ? `Setores e assentos: ${nome}, com bloqueio` : `Setores e assentos: ${nome}`}
                                                                onClick={() => onMapaDosDias(g.dias)}
                                                            />
                                                            {comBloqueio && (
                                                                <span aria-hidden="true" className="pointer-events-none absolute top-0.5 right-0.5 size-2 rounded-full bg-fg-primary ring-[1.5px] ring-bg-primary" />
                                                            )}
                                                        </span>
                                                    )}
                                                    {grupos.length > 1 && <ButtonUtility size="sm" color="tertiary" icon={Trash01} tooltip="Tirar este horário" onClick={() => tirarGrupo(g.id)} />}
                                                </>
                                            }
                                        />
                                    </div>
                                </motion.li>
                            );
                        })}
                    </AnimatePresence>
                </ul>
                {fechados.length > 0 && <p className="text-sm text-tertiary">Fechado {emLista(fechados.map(comPreposicao))}.</p>}
                {marcar("semana") && !erro?.linha && <p className="text-sm text-error-primary">{erro?.texto}</p>}
                {grupos.length < 7 && (
                    <div className="flex">
                        <Button size="sm" color="link-gray" iconLeading={Plus} className="h-9" onClick={adicionarGrupo}>
                            Outro horário para alguns dias
                        </Button>
                    </div>
                )}
            </Secao>

            <Secao icone={CalendarPlus01} titulo="Datas fora da regra" erro={marcar("datas")}>
                {datas.length > 0 && (
                    <ul className="-mb-4 flex flex-col">
                        <AnimatePresence initial={false}>
                            {datas.map((x) => {
                                const p = partesDaData(x.dia);
                                const nome = `em ${dataPorExtenso(x.dia)}`;
                                const aberta = x.horarios.length > 0;
                                const comErro = marcarLinha("datas", x.id);
                                return (
                                    <motion.li key={x.id} data-data-id={x.id} {...entrada} className="overflow-hidden">
                                        <div className="pb-4">
                                            <LinhaDaRegra
                                                cabeca={
                                                    <span className="w-26 text-md tabular-nums">
                                                        <span className="text-primary">{`${p.semana}, ${p.numero}`}</span>
                                                        <span className="text-tertiary">{` ${p.mes}`}</span>
                                                    </span>
                                                }
                                                campos={
                                                    aberta ? (
                                                        <HorariosDoDia horarios={x.horarios} nome={dataPorExtenso(x.dia)} invalido={comErro} onChange={(h) => setData(x.id, { horarios: h })} />
                                                    ) : (
                                                        <DiaFechado />
                                                    )
                                                }
                                                apoio={
                                                    <Apoio
                                                        erro={comErro ? erro?.texto : undefined}
                                                        texto={aberta ? apoioDoDia(x.horarios) : ""}
                                                    />
                                                }
                                                adicionar={
                                                    <Button
                                                        size="sm"
                                                        color="link-gray"
                                                        iconLeading={Plus}
                                                        className="h-8"
                                                        aria-label={`Adicionar horário ${nome}`}
                                                        onClick={() => {
                                                            const novo = novoHorario(x.horarios);
                                                            setData(x.id, { horarios: [...x.horarios, novo] });
                                                            focar(`[data-horario-id="${novo.id}"] input`);
                                                        }}
                                                    >
                                                        Adicionar horário
                                                    </Button>
                                                }
                                                acoes={
                                                    <>
                                                        {aberta && <ButtonUtility size="sm" color="tertiary" icon={SlashCircle01} tooltip={`Fechar ${nome}`} onClick={() => setData(x.id, { horarios: [] })} />}
                                                        <ButtonUtility
                                                            size="sm"
                                                            color="tertiary"
                                                            icon={Trash01}
                                                            tooltip={`Tirar ${dataPorExtenso(x.dia)}`}
                                                            onClick={() => setDatas(valor.datasEspeciais.filter((y) => y.id !== x.id))}
                                                        />
                                                    </>
                                                }
                                            />
                                        </div>
                                    </motion.li>
                                );
                            })}
                        </AnimatePresence>
                    </ul>
                )}
                {periodo.length > 0 && periodo.some((d) => !datas.some((x) => x.dia === d)) && (
                    <AdicionarOutroDia periodo={periodo} ocupados={datas.map((x) => x.dia)} item="data" rotulo="Adicionar data" onEscolher={adicionarData} />
                )}
            </Secao>
        </div>
    );
}
