import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CalendarDate, CalendarPlus01, ClockPlus, Map01, SlashCircle01, Trash01 } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Surgir, useTransicao } from "@/components/foundations/transicao";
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
import { DIAS_NA_TELA } from "../../evento-recorrente/data/recorrencia";
import { AdicionarOutroDia, diasEntre } from "./cronograma-de-sessoes";

/* ------------------------------------------------------------------ */
/*  Os horários de mais de 8 dias no Criar evento (28/12/2026, EVT-238) */
/*                                                                     */
/*  Os sete dias sempre, na vertical, com menos tinta (direção 2,      */
/*  escolhida pelo Victor: "Segue com a 2"). Os dias agrupados pelo    */
/*  horário (EVT-237, semana-agrupada.tsx, fora de uso) confundiam o   */
/*  "Adicionar horário" do mesmo dia com o "Outro horário para alguns  */
/*  dias" ("por isso era vertical com os nomes dos dias da semana").   */
/*  Aqui o + de cada linha só adiciona outro horário naquele dia.      */
/* ------------------------------------------------------------------ */

const focar = (seletor: string) => requestAnimationFrame(() => document.querySelector<HTMLElement>(seletor)?.focus());
const comPreposicao = (d: (typeof DIAS_NA_TELA)[number]) => `${d.id === 0 || d.id === 6 ? "no" : "na"} ${d.longo}`;

/** O horário novo começa onde o último termina e dura 4 h, como no editor do evento recorrente. */
const novoHorario = (horarios: HorarioDaRecorrencia[]): HorarioDaRecorrencia => {
    const ultimo = horarios.at(-1);
    const inicio = ultimo && /^\d\d:\d\d$/.test(ultimo.fim) ? ultimo.fim : HORARIO_PADRAO.inicio;
    return { id: novoId("hor"), inicio, fim: somarHoras(inicio, 4) };
};

const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const partesDaData = (iso: string) => {
    const data = new Date(`${iso}T12:00`);
    const curto = (o: Intl.DateTimeFormatOptions) => maiuscula(new Intl.DateTimeFormat("pt-BR", o).format(data).replace(".", ""));
    return {
        semana: curto({ weekday: "short" }),
        numero: data.getDate(),
        mes: curto({ month: "short" }),
    };
};
const dataPorExtenso = (iso: string) => new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long" }).format(new Date(`${iso}T12:00`));

/**
 * Uma linha da semana ou de uma data (o nome em 5rem nas duas seções, para os horários ficarem na mesma coluna): o nome, os horários (com o apoio embaixo) e as ações logo depois dos horários, sem o
 * "buraquinho" da Jana (22/12/2026). Estreita (celular), o nome e as ações em cima e os horários embaixo. A medida é a do
 * Quando (`@container`), não a da tela.
 */
function Linha({ rotulo, campos, apoio, acoes }: { rotulo: ReactNode; campos: ReactNode; apoio: ReactNode; acoes: ReactNode }) {
    return (
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1.5 @[30rem]:grid-cols-[auto_auto_minmax(0,1fr)]">
            <div className="flex h-9 items-center">{rotulo}</div>
            <div className="col-span-3 row-start-2 flex min-w-0 flex-col gap-1.5 @[30rem]:col-span-1 @[30rem]:col-start-2 @[30rem]:row-start-1">
                {campos}
                {apoio}
            </div>
            {/* `relative`: o grupo de ações que sai fica por cima, no mesmo lugar, enquanto o que entra aparece (popLayout). */}
            <div className="relative col-start-3 row-start-1 flex h-9 items-center gap-2 justify-self-end @[30rem]:justify-self-start">{acoes}</div>
        </div>
    );
}

/*
 * Cada clique anima a troca (28/12/2026, pedido do Victor: "Anime a transição de cada botão clicado"), na duração e na
 * curva de `useTransicao` (200 ms, ou só um fade curto com prefers-reduced-motion):
 * - fechar e abrir: os campos e o "Fechado" trocam, um encolhendo enquanto o outro cresce, e as ações trocam no lugar;
 * - adicionar e tirar horário: a linha do horário cresce ou encolhe (em `HorariosDoDia`, sem o pulo do vão);
 * - o "Termina no dia seguinte." e o erro aparecem e somem deslizando; o ponto de bloqueio do Setores cresce.
 * Antes, fechar e abrir trocavam tudo de uma vez.
 */

/** O apoio embaixo dos horários. Guarda o último texto para ele sumir deslizando, em vez de sumir e só depois fechar o vão. */
function Apoio({ erro, texto }: { erro?: string; texto: string }) {
    const atual = erro ? { erro: true, texto: erro } : texto ? { erro: false, texto } : null;
    const [ultimo, setUltimo] = useState(atual);
    if (atual && (atual.texto !== ultimo?.texto || atual.erro !== ultimo?.erro)) setUltimo(atual);
    const mostrar = atual ?? ultimo;
    return (
        <Surgir visivel={!!atual} gap={6}>
            {mostrar && <p className={cx("text-sm contain-inline-size", mostrar.erro ? "text-error-primary" : "text-tertiary")}>{mostrar.texto}</p>}
        </Surgir>
    );
}

/**
 * Os campos do dia, trocando entre os horários e o "Fechado": o que sai encolhe enquanto o que entra cresce, e a linha
 * desliza de uma altura para a outra. O corte (`overflow: hidden`) só vale durante a troca: parado, o tirar do segundo
 * horário fica fora da caixa, na coluna das ações.
 */
function TrocaDosCampos({ aberto, children }: { aberto: boolean; children: ReactNode }) {
    const transicao = useTransicao();
    return (
        // A div junta os dois durante a troca: soltos na coluna, ganhavam o vão dela (gap-1.5) e a linha pulava 6 px no fim.
        <div>
            <AnimatePresence initial={false}>
                <motion.div
                    key={aberto ? "aberto" : "fechado"}
                    initial={{ opacity: 0, height: 0, overflow: "hidden" }}
                    animate={{
                        opacity: 1,
                        height: "auto",
                        transitionEnd: { overflow: "visible" },
                    }}
                    exit={{ opacity: 0, height: 0, overflow: "hidden" }}
                    transition={transicao}
                >
                    {children}
                </motion.div>
            </AnimatePresence>
        </div>
    );
}

/** As ações do dia, trocando no lugar entre fechar e adicionar e o "Abrir" (os dois grupos têm a mesma largura). */
function TrocaDasAcoes({ aberto, children }: { aberto: boolean; children: ReactNode }) {
    const transicao = useTransicao();
    return (
        <AnimatePresence initial={false} mode="popLayout">
            <motion.div
                key={aberto ? "aberto" : "fechado"}
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={transicao}
                className="flex items-center gap-2"
            >
                {children}
            </motion.div>
        </AnimatePresence>
    );
}

/*
 * As ações com borda, como no painel "Ver no calendário" (28/12/2026, pedido do Victor: "Nos ícones, veja o botão que usamos
 * no calendário e passe para essa visão, além de usar botões melhores para adicionar horário, abrir uma data que foi
 * fechada e alterar o mapa"). Adicionar horário é o relógio com +, não o + solto; abrir o dia fechado e os setores do mapa
 * vão escritos. Eram ícones sem borda (`color="tertiary"`), o + servindo para os dois casos e o mapa só no ícone.
 */

/** "Abrir" no dia ou na data fechada, da largura do fechar e do adicionar juntos: a ação seguinte fica na mesma coluna. */
function BotaoDeAbrir({ nome, onClick }: { nome: string; onClick: () => void }) {
    return (
        <Button size="sm" color="secondary" aria-label={`Abrir ${nome}`} onClick={onClick} className="w-20 justify-center">
            Abrir
        </Button>
    );
}

/** Os setores e assentos à venda no dia, com o ponto no canto quando o dia tem bloqueio (21/12/2026, Design Weekly). */
function BotaoDosSetores({ nome, comBloqueio, onClick }: { nome: string; comBloqueio: boolean; onClick: () => void }) {
    const transicao = useTransicao();
    return (
        <span className="relative inline-flex">
            <Button
                size="sm"
                color="secondary"
                iconLeading={Map01}
                aria-label={comBloqueio ? `Setores e assentos ${nome}, com bloqueio` : `Setores e assentos ${nome}`}
                onClick={onClick}
            >
                Setores
            </Button>
            <AnimatePresence initial={false}>
                {comBloqueio && (
                    <motion.span
                        aria-hidden="true"
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0, opacity: 0 }}
                        transition={transicao}
                        className="pointer-events-none absolute -top-0.5 -right-0.5 size-2 rounded-full bg-fg-primary ring-[1.5px] ring-bg-primary"
                    />
                )}
            </AnimatePresence>
        </span>
    );
}

export function HorariosDaSemana({
    valor,
    onChange,
    mostrarErros,
    onMapaDosDias,
    bloqueiosDoDia,
    diaEmFoco,
}: {
    valor: RegraNoFormulario;
    /** No painel do calendário: o dia escolhido no mês. A data fora da regra dele fica marcada (como no evento recorrente). */
    diaEmFoco?: string | null;
    onChange: (v: RegraNoFormulario) => void;
    mostrarErros: boolean;
    /** Com mapa de lugar marcado: os setores à venda no dia (21/12/2026). */
    onMapaDosDias?: (dias: DiaDaSemana[]) => void;
    bloqueiosDoDia?: Partial<Record<DiaDaSemana, number>>;
}) {
    const transicao = useTransicao();
    const erro = erroDosHorarios(valor);
    const marcar = (campo: string) => mostrarErros && erro?.campo === campo;
    const marcarLinha = (campo: string, linha: string) => marcar(campo) && erro?.linha === linha;

    /* a semana */
    const setDia = (d: DiaDaSemana, horarios: HorarioDaRecorrencia[]) => onChange({ ...valor, semana: { ...valor.semana, [d]: horarios } });
    const primeiroAberto = DIAS_NA_TELA.map((x) => valor.semana[x.id]).find((h) => h.length);
    /** Abrir um dia fechado traz os horários do primeiro dia aberto: quase sempre é o mesmo horário (como antes). */
    const horariosParaAbrir = () => (primeiroAberto ? comIdsNovos(primeiroAberto) : [{ id: novoId("hor"), ...HORARIO_PADRAO }]);
    const adicionarNoDia = (d: DiaDaSemana) => {
        const atuais = valor.semana[d];
        const novos = atuais.length ? [...atuais, novoHorario(atuais)] : horariosParaAbrir();
        setDia(d, novos);
        focar(`[data-horario-id="${novos.at(-1)!.id}"] input`);
    };

    /** Fechar tira o botão do lugar: o foco vai para o "Abrir" que entra no lugar dele, e não se perde na página. */
    const fecharDia = (d: DiaDaSemana) => {
        setDia(d, []);
        focar(`[data-dia-da-semana="${d}"] button[aria-label^="Abrir"]`);
    };

    /* as datas fora da regra */
    const datas = [...valor.datasEspeciais].sort((a, b) => a.dia.localeCompare(b.dia));
    const periodo = valor.periodoInicio && valor.periodoFim && valor.periodoFim >= valor.periodoInicio ? diasEntre(valor.periodoInicio, valor.periodoFim) : [];
    const setDatas = (lista: DataEspecial[]) => onChange({ ...valor, datasEspeciais: lista });
    const setData = (id: string, mudanca: Partial<DataEspecial>) => setDatas(valor.datasEspeciais.map((x) => (x.id === id ? { ...x, ...mudanca } : x)));
    /** A data nova chega com o horário do dia da semana dela (ou do primeiro dia aberto, se o dia é fechado). */
    const adicionarData = (dia: string) => {
        const doDia = valor.semana[new Date(`${dia}T12:00`).getDay() as DiaDaSemana];
        const id = novoId("data");
        setDatas([
            ...valor.datasEspeciais,
            {
                id,
                dia,
                horarios: doDia.length ? comIdsNovos(doDia) : horariosParaAbrir(),
            },
        ]);
        focar(`[data-data-id="${id}"] input`);
    };
    const fecharData = (id: string) => {
        setData(id, { horarios: [] });
        focar(`[data-data-id="${id}"] button[aria-label^="Abrir"]`);
    };
    const adicionarNaData = (x: DataEspecial) => {
        const novos = x.horarios.length ? [...x.horarios, novoHorario(x.horarios)] : horariosParaAbrir();
        setData(x.id, { horarios: novos });
        focar(`[data-horario-id="${novos.at(-1)!.id}"] input`);
    };

    return (
        <div className="@container flex flex-col gap-8">
            <CampoDuracao
                valor={valor.duracao}
                onChange={(m) => onChange({ ...valor, duracao: m })}
                intervalo={valor.intervalo ?? 0}
                onIntervalo={(m) => onChange({ ...valor, intervalo: m })}
            />

            {/* Os sete dias, de domingo a sábado, sem o copiar e sem borda nas ações (direção 2, "com menos tinta"). Sem a
                contagem de sessões embaixo de cada dia (pedido do Victor em 28/12/2026). */}
            <Secao icone={CalendarDate} titulo="Horários de funcionamento" erro={marcar("semana")}>
                <ul className="flex flex-col gap-3">
                    {DIAS_NA_TELA.map((d) => {
                        const horarios = valor.semana[d.id];
                        const aberto = horarios.length > 0;
                        const nome = comPreposicao(d);
                        const comErro = marcarLinha("semana", String(d.id));
                        const comBloqueio = (bloqueiosDoDia?.[d.id] ?? 0) > 0;
                        return (
                            <li key={d.id} data-dia-da-semana={d.id}>
                                <Linha
                                    rotulo={
                                        // 24 px entre o nome do dia e os campos (pedido do Victor, 28/12/2026): a coluna tem a largura do
                                        // nome mais largo ("Dom", 30 px) e a margem soma 12 px aos 12 px do vão da grade. Era `w-20`.
                                        <span
                                            aria-label={maiuscula(d.longo)}
                                            className={cx(
                                                "mr-3 w-7.5 text-sm font-medium whitespace-nowrap transition-colors duration-200 ease-out",
                                                aberto ? "text-primary" : "text-quaternary",
                                            )}
                                        >
                                            {d.curto}
                                        </span>
                                    }
                                    campos={
                                        <TrocaDosCampos aberto={aberto}>
                                            {aberto ? (
                                                <HorariosDoDia
                                                    horarios={horarios}
                                                    nome={d.longo}
                                                    invalido={comErro}
                                                    onChange={(h) => setDia(d.id, h)}
                                                    tirarNaColunaDasAcoes
                                                />
                                            ) : (
                                                <DiaFechado semVaoNoFim />
                                            )}
                                        </TrocaDosCampos>
                                    }
                                    apoio={<Apoio erro={comErro ? erro?.texto : undefined} texto={apoioDoDia(horarios)} />}
                                    acoes={
                                        <TrocaDasAcoes aberto={aberto}>
                                            {aberto ? (
                                                <>
                                                    <ButtonUtility
                                                        size="sm"
                                                        color="secondary"
                                                        icon={SlashCircle01}
                                                        tooltip={`Fechar ${nome}`}
                                                        onClick={() => fecharDia(d.id)}
                                                        className="p-2"
                                                    />
                                                    <ButtonUtility
                                                        size="sm"
                                                        color="secondary"
                                                        icon={ClockPlus}
                                                        tooltip={`Adicionar outro horário ${nome}`}
                                                        onClick={() => adicionarNoDia(d.id)}
                                                        className="p-2"
                                                    />
                                                    {onMapaDosDias && (
                                                        <BotaoDosSetores nome={nome} comBloqueio={comBloqueio} onClick={() => onMapaDosDias([d.id])} />
                                                    )}
                                                </>
                                            ) : (
                                                <>
                                                    <BotaoDeAbrir nome={nome} onClick={() => adicionarNoDia(d.id)} />
                                                    {/* No celular as ações encostam na direita: o dia fechado guarda o lugar dos Setores. */}
                                                    {onMapaDosDias && (
                                                        <span aria-hidden="true" className="invisible">
                                                            <BotaoDosSetores nome="" comBloqueio={false} onClick={() => {}} />
                                                        </span>
                                                    )}
                                                </>
                                            )}
                                        </TrocaDasAcoes>
                                    }
                                />
                            </li>
                        );
                    })}
                </ul>
                {marcar("semana") && !erro?.linha && <p className="text-sm text-error-primary">{erro?.texto}</p>}
            </Secao>

            {/* As datas fora da regra (EVT-237), com as mesmas ações dos dias da semana: o + adiciona outro horário na data
                (ou abre a fechada), o fechar e a lixeira. Era o "+ Adicionar horário" escrito embaixo dos campos. */}
            <Secao icone={CalendarPlus01} titulo="Datas fora da regra" erro={marcar("datas")}>
                {datas.length > 0 && (
                    <ul className="-mb-3 flex flex-col">
                        <AnimatePresence initial={false}>
                            {datas.map((x) => {
                                const p = partesDaData(x.dia);
                                const nome = `em ${dataPorExtenso(x.dia)}`;
                                const aberta = x.horarios.length > 0;
                                const comErro = marcarLinha("datas", x.id);
                                return (
                                    <motion.li
                                        key={x.id}
                                        data-data-id={x.id}
                                        // Focável pelo "Mudar este dia" do painel: o foco vai para a linha inteira, sem abrir a lista de horas (EVT-242).
                                        tabIndex={-1}
                                        className="outline-hidden"
                                        // O corte só durante a entrada e a saída: parada, a marca do dia em foco passa da borda.
                                        initial={{ opacity: 0, height: 0, overflow: "hidden" }}
                                        animate={{ opacity: 1, height: "auto", transitionEnd: { overflow: "visible" } }}
                                        exit={{ opacity: 0, height: 0, overflow: "hidden" }}
                                        transition={transicao}
                                    >
                                        {/* O vão entre as datas fica dentro do item, para a altura animar sem pulo. */}
                                        <div className="pb-3">
                                            {/* O dia escolhido no mês do painel ganha a marca da marca, sem mexer no alinhamento. */}
                                            <div
                                                className={cx(
                                                    "-mx-2 -my-1.5 rounded-lg px-2 py-1.5 ring-inset transition duration-200 ease-out",
                                                    diaEmFoco && x.dia === diaEmFoco ? "ring-2 ring-brand" : "ring-0",
                                                )}
                                            >
                                                <Linha
                                                    rotulo={
                                                        <span className="w-20 text-sm font-medium whitespace-nowrap tabular-nums">
                                                            <span className="text-primary">{`${p.semana}, ${p.numero}`}</span>
                                                            <span className="font-normal text-tertiary">{` ${p.mes}`}</span>
                                                        </span>
                                                    }
                                                    campos={
                                                        <TrocaDosCampos aberto={aberta}>
                                                            {aberta ? (
                                                                <HorariosDoDia
                                                                    horarios={x.horarios}
                                                                    nome={dataPorExtenso(x.dia)}
                                                                    invalido={comErro}
                                                                    onChange={(h) => setData(x.id, { horarios: h })}
                                                                    tirarNaColunaDasAcoes
                                                                />
                                                            ) : (
                                                                <DiaFechado semVaoNoFim />
                                                            )}
                                                        </TrocaDosCampos>
                                                    }
                                                    apoio={<Apoio erro={comErro ? erro?.texto : undefined} texto={apoioDoDia(x.horarios)} />}
                                                    acoes={
                                                        <>
                                                            <TrocaDasAcoes aberto={aberta}>
                                                                {aberta ? (
                                                                    <>
                                                                        <ButtonUtility
                                                                            size="sm"
                                                                            color="secondary"
                                                                            icon={SlashCircle01}
                                                                            tooltip={`Fechar ${nome}`}
                                                                            onClick={() => fecharData(x.id)}
                                                                            className="p-2"
                                                                        />
                                                                        <ButtonUtility
                                                                            size="sm"
                                                                            color="secondary"
                                                                            icon={ClockPlus}
                                                                            tooltip={`Adicionar outro horário ${nome}`}
                                                                            onClick={() => adicionarNaData(x)}
                                                                            className="p-2"
                                                                        />
                                                                    </>
                                                                ) : (
                                                                    <BotaoDeAbrir nome={nome} onClick={() => adicionarNaData(x)} />
                                                                )}
                                                            </TrocaDasAcoes>
                                                            <ButtonUtility
                                                                size="sm"
                                                                color="secondary"
                                                                icon={Trash01}
                                                                tooltip={`Tirar ${dataPorExtenso(x.dia)}`}
                                                                onClick={() => setDatas(valor.datasEspeciais.filter((y) => y.id !== x.id))}
                                                                className="p-2"
                                                            />
                                                        </>
                                                    }
                                                />
                                            </div>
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
