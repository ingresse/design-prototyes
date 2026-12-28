import type { AjusteDaSessao, AjusteDoIngresso, Beneficio, DiaDaSemana, Evento, GrupoDoModelo, HorarioDaRecorrencia, IngressoDoModelo, Recorrencia, TarefaDaRecorrencia, TipoDeTarefa, VendaDaRecorrencia } from "@/plataforma";
import { novoId } from "@/plataforma";

/* ------------------------------------------------------------------ */
/*  Evento recorrente (POR-383): o motor, sem tela.                    */
/*                                                                     */
/*  A regra (período, dias da semana, horários) e o modelo de          */
/*  ingressos ficam no evento; as sessões são calculadas por período,  */
/*  nunca replicadas no documento (REC-01). Cada sessão guarda só o    */
/*  que tem de diferente do modelo (ajustes).                          */
/* ------------------------------------------------------------------ */

/**
 * Limites por evento (REC-30). LACUNA: valores provisórios do protótipo. O limite técnico real e onde a
 * abertura de vendas dos 990 grupos falhou estão em aberto no POR-383; trocar aqui quando a engenharia
 * confirmar. O critério de sucesso pede ao menos 365 sessões e 10 mil ingressos.
 */
export const LIMITES = { sessoes: 1000, ingressos: 20000, alerta: 0.8 } as const;

/** Segunda primeiro, como a semana de trabalho de um parque ou exposição. */
export const DIAS_DA_SEMANA: { id: DiaDaSemana; curto: string; longo: string; plural: string }[] = [
    { id: 1, curto: "Seg", longo: "segunda", plural: "segundas" },
    { id: 2, curto: "Ter", longo: "terça", plural: "terças" },
    { id: 3, curto: "Qua", longo: "quarta", plural: "quartas" },
    { id: 4, curto: "Qui", longo: "quinta", plural: "quintas" },
    { id: 5, curto: "Sex", longo: "sexta", plural: "sextas" },
    { id: 6, curto: "Sáb", longo: "sábado", plural: "sábados" },
    { id: 0, curto: "Dom", longo: "domingo", plural: "domingos" },
];

/** A ordem das colunas e das listas na tela: de domingo a sábado, como no Google Agenda e no calendário brasileiro.
    DIAS_DA_SEMANA (segunda primeiro) segue valendo para os textos ("De segunda a sábado"). */
export const DIAS_NA_TELA = [DIAS_DA_SEMANA[6], ...DIAS_DA_SEMANA.slice(0, 6)];

/* ---------------- datas (sempre no meio-dia local: sem susto com horário de verão) ---------------- */

const pad = (n: number) => String(n).padStart(2, "0");
export const isoDoDia = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const dataDoDia = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00`);
export const somarDias = (iso: string, n: number) => {
    const d = dataDoDia(iso);
    d.setDate(d.getDate() + n);
    return isoDoDia(d);
};
export const hojeISO = () => isoDoDia(new Date());
/** Agora em ISO local (`AAAA-MM-DDTHH:mm`), para comparar com início e fim das sessões. */
export const agoraLocal = (ms = Date.now()) => {
    const d = new Date(ms);
    return `${isoDoDia(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
export const diasEntre = (de: string, ate: string) => Math.round((dataDoDia(ate).getTime() - dataDoDia(de).getTime()) / 86_400_000);
export const diaDaSemana = (iso: string) => dataDoDia(iso).getDay() as DiaDaSemana;

/* ---------------- agenda ---------------- */

export type RegraDaAgenda = Pick<Recorrencia, "inicio" | "fim" | "semana" | "duracao" | "intervalo" | "excecoes" | "duracoesDasExcecoes" | "diasDaSemana" | "horarios">;

/** A duração que vale numa data: a da data especial, se ela tem uma (REC-13), ou a da semana. */
export const duracaoDaData = (r: RegraDaAgenda, dia: string) => r.duracoesDasExcecoes?.[dia] ?? r.duracao;
export type SemanaDaAgenda = Record<DiaDaSemana, HorarioDaRecorrencia[]>;

const HORA = /^\d\d:\d\d$/;
export const horarioCompleto = (h: { inicio: string; fim: string }) => HORA.test(h.inicio) && HORA.test(h.fim) && h.inicio !== h.fim;
const emOrdem = (lista: HorarioDaRecorrencia[]) => lista.filter(horarioCompleto).sort((a, b) => a.inicio.localeCompare(b.inicio));

/**
 * Os horários de cada dia da semana (REC-10). Evento gravado antes de 14/12/2026 tem os mesmos horários
 * em todos os dias marcados (`diasDaSemana` e `horarios`): é lido como uma semana com esses horários.
 */
export function semanaDaRegra(r: RegraDaAgenda): SemanaDaAgenda {
    const out = {} as SemanaDaAgenda;
    const legado = !r.semana;
    const dias = new Set(r.diasDaSemana ?? []);
    for (let d = 0; d < 7; d++) {
        const dia = d as DiaDaSemana;
        out[dia] = legado ? (dias.has(dia) ? (r.horarios ?? []) : []) : (r.semana[dia] ?? []);
    }
    return out;
}

/** Os horários válidos de uma data: a data especial, se houver, ou o dia da semana (REC-13). */
const horariosDaData = (r: RegraDaAgenda, semana: SemanaDaAgenda, dia: string) => emOrdem(r.excecoes?.[dia] ?? semana[diaDaSemana(dia)]);

export const minutosDaHora = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));
const horaDosMinutos = (m: number) => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;

/**
 * As sessões de um horário, em minutos desde o começo do dia (REC-11). Sem duração, o horário inteiro é uma
 * sessão. Com duração, uma sessão começa a cada `duracao` minutos e só entra se couber inteira: 10:00 às
 * 18:00 em sessões de 1 h 30 dá 10:00, 11:30, 13:00, 14:30 e 16:00. Fim antes do início vira a madrugada.
 * Com `intervalo`, a próxima começa esse tanto de minutos depois do fim da anterior (21/12/2026, Design Weekly,
 * Juliana: "às vezes ele tem alguns minutinhos ali para limpar a sala"): sessões de 1 h com 15 min de intervalo, das
 * 10:00 às 13:00, dão 10:00 e 11:15.
 */
export function sessoesDoHorario(h: { inicio: string; fim: string }, duracao?: number, intervalo = 0): { inicio: number; fim: number }[] {
    if (!horarioCompleto(h)) return [];
    const inicio = minutosDaHora(h.inicio);
    let fim = minutosDaHora(h.fim);
    if (fim <= inicio) fim += 24 * 60;
    if (!duracao) return [{ inicio, fim }];
    const out: { inicio: number; fim: number }[] = [];
    // Era `t += duracao`: as sessões emendadas, sem intervalo.
    for (let t = inicio; t + duracao <= fim; t += duracao + intervalo) out.push({ inicio: t, fim: t + duracao });
    return out;
}

/** Proteção contra período absurdo: dez anos de dias, no máximo, por conta. */
const MAXIMO_DE_DIAS = 3660;

/** Cada data do período entre `de` e `ate` (inclusive), com os horários dela. Data fechada fica de fora. */
function datasComHorarios(r: RegraDaAgenda, de = r.inicio, ate = r.fim): { dia: string; horarios: HorarioDaRecorrencia[] }[] {
    if (!r.inicio || !r.fim) return [];
    const inicio = de > r.inicio ? de : r.inicio;
    const fim = ate < r.fim ? ate : r.fim;
    if (inicio > fim) return [];
    const semana = semanaDaRegra(r);
    const out: { dia: string; horarios: HorarioDaRecorrencia[] }[] = [];
    const d = dataDoDia(inicio);
    const f = dataDoDia(fim);
    for (let i = 0; d <= f && i < MAXIMO_DE_DIAS; i++) {
        const dia = isoDoDia(d);
        const horarios = horariosDaData(r, semana, dia);
        if (horarios.length) out.push({ dia, horarios });
        d.setDate(d.getDate() + 1);
    }
    return out;
}

/** Dias da agenda (com ao menos um horário) entre `de` e `ate`, sem sair do período da regra. */
export const diasDaAgenda = (r: RegraDaAgenda, de?: string, ate?: string) => datasComHorarios(r, de, ate).map((x) => x.dia);

/** Quantas sessões a regra gera, sem montar a agenda: conta por data (REC-12). */
export const contarSessoes = (r: RegraDaAgenda) =>
    datasComHorarios(r).reduce((n, x) => n + x.horarios.reduce((m, h) => m + sessoesDoHorario(h, duracaoDaData(r, x.dia), r.intervalo).length, 0), 0);

export interface SessaoRecorrente {
    id: string;
    /** `AAAA-MM-DD`: o dia da agenda (a sessão da madrugada fica no dia em que o horário começou). */
    dia: string;
    /** `AAAA-MM-DDTHH:mm`. */
    inicio: string;
    /** `AAAA-MM-DDTHH:mm`; pode cair no dia seguinte. */
    fim: string;
    /** `HH:mm` do início: o filtro de horário da lista. */
    hora: string;
}

/** `HH` passa de 23 na sessão que começa depois da meia-noite de um horário da noite, para o id não repetir. */
export const idDaSessao = (eventoId: string, dia: string, hora: string) => `${eventoId}-${dia.replace(/-/g, "")}-${hora.replace(":", "")}`;
const quando = (dia: string, minutos: number) => `${minutos >= 24 * 60 ? somarDias(dia, 1) : dia}T${horaDosMinutos(minutos)}`;

/** Sessões de um período: só os dias pedidos são calculados (o calendário pede um mês por vez, REC-01). */
export function sessoesEntre(eventoId: string, r: RegraDaAgenda, de?: string, ate?: string): SessaoRecorrente[] {
    return datasComHorarios(r, de, ate).flatMap(({ dia, horarios }) =>
        horarios
            .flatMap((h) => sessoesDoHorario(h, duracaoDaData(r, dia), r.intervalo))
            .sort((a, b) => a.inicio - b.inicio)
            .map((t) => ({
                id: idDaSessao(eventoId, dia, `${pad(Math.floor(t.inicio / 60))}:${pad(t.inicio % 60)}`),
                dia,
                inicio: quando(dia, t.inicio),
                fim: quando(dia, t.fim),
                hora: horaDosMinutos(t.inicio),
            })),
    );
}

/** O que muda a agenda: período, semana, duração e datas especiais. Chave dos caches. */
// O intervalo só entra na chave quando existe, para a chave das regras gravadas antes dele não mudar.
export const chaveDaRegra = (r: RegraDaAgenda) =>
    JSON.stringify([r.inicio, r.fim, semanaDaRegra(r), r.duracao ?? 0, r.excecoes ?? {}, r.duracoesDasExcecoes ?? {}, ...(r.intervalo ? [r.intervalo] : [])]);

const cacheDaAgenda = new Map<string, SessaoRecorrente[]>();
/** A agenda inteira, guardada por regra: a lista, o resumo e as tarefas leem a mesma (UI-LST-002). */
export function todasAsSessoes(eventoId: string, r: RegraDaAgenda): SessaoRecorrente[] {
    const chave = `${eventoId}|${chaveDaRegra(r)}`;
    let lista = cacheDaAgenda.get(chave);
    if (!lista) {
        lista = sessoesEntre(eventoId, r);
        cacheDaAgenda.set(chave, lista);
    }
    return lista;
}

/**
 * A data que representa o evento recorrente fora da tela de Ingressos (lista de eventos, Visão geral, guia):
 * a próxima sessão que ainda não terminou; sem próxima, a última (REC-02). Sem isso, um parque aberto desde
 * outubro aparecia como "Evento realizado" porque a data do evento é a da primeira sessão.
 */
export function proximaSessao(evento: Pick<Evento, "id" | "recorrencia">, agora = agoraLocal()): SessaoRecorrente | undefined {
    const r = evento.recorrencia;
    if (!r) return undefined;
    // Começa um dia antes de hoje: a sessão de ontem que vira a madrugada ainda pode estar acontecendo.
    const candidatas = sessoesEntre(evento.id, r, somarDias(agora.slice(0, 10), -1), r.fim);
    return candidatas.find((s) => s.fim > agora) ?? todasAsSessoes(evento.id, r).at(-1);
}

/** A recorrência ainda tem sessão por acontecer (REC-02). */
export const recorrenciaEmAndamento = (evento: Pick<Evento, "id" | "recorrencia">, agora = agoraLocal()) => {
    const s = proximaSessao(evento, agora);
    return !!s && s.fim > agora;
};

/* ---------------- ingressos de uma sessão ---------------- */

export interface IngressoDaSessao {
    id: string;
    grupoId: string;
    grupoNome: string;
    nome: string;
    beneficio?: Beneficio;
    preco: number;
    estoque: number;
    ativo: boolean;
    limitePorPedido?: number | null;
    /** De onde vem o valor diferente do modelo, se houver. */
    origem: "modelo" | "sessao" | "modelo-anterior";
}

const temValorProprio = (a?: AjusteDoIngresso) => !!a && (a.preco !== undefined || a.estoque !== undefined || a.ativo !== undefined);

export function ingressosDaSessao(r: Recorrencia, sessaoId: string): IngressoDaSessao[] {
    const ajustes = r.ajustes[sessaoId]?.ingressos ?? {};
    return r.modelo.flatMap((g) =>
        g.ingressos.map((t) => {
            const a = ajustes[t.id];
            return {
                id: t.id,
                grupoId: g.id,
                grupoNome: g.nome,
                nome: t.nome,
                beneficio: t.beneficio,
                preco: a?.preco ?? t.preco,
                estoque: a?.estoque ?? t.estoque,
                ativo: a?.ativo ?? t.ativo,
                limitePorPedido: t.limitePorPedido,
                origem: temValorProprio(a) ? (a!.origem ?? "sessao") : "modelo",
            };
        }),
    );
}

/** A sessão tem algum valor que o produtor ajustou nela (não conta o que ficou do modelo anterior). */
export const sessaoPersonalizada = (r: Recorrencia, sessaoId: string) => Object.values(r.ajustes[sessaoId]?.ingressos ?? {}).some((a) => temValorProprio(a) && (a.origem ?? "sessao") === "sessao");
/** A sessão ficou com o modelo anterior em algum ingresso (tinha vendas quando o modelo mudou, REC-22). */
export const sessaoComModeloAnterior = (r: Recorrencia, sessaoId: string) => Object.values(r.ajustes[sessaoId]?.ingressos ?? {}).some((a) => temValorProprio(a) && a.origem === "modelo-anterior");

export const ingressosDoModelo = (modelo: GrupoDoModelo[]) => modelo.flatMap((g) => g.ingressos);

/* ---------------- venda ---------------- */

/** Quando a sessão abre: o início das vendas ou, com janela, N dias antes dela (o que vier depois). */
export function aberturaDaSessao(venda: VendaDaRecorrencia, s: SessaoRecorrente) {
    if (!venda.diasAntes) return venda.inicio;
    const janela = `${somarDias(s.dia, -venda.diasAntes)}T${s.inicio.slice(11, 16)}`;
    return janela > venda.inicio ? janela : venda.inicio;
}

/** Até quando a sessão vende. */
export const encerramentoDaSessao = (venda: VendaDaRecorrencia | undefined, s: SessaoRecorrente) => (venda?.ate === "fim" ? s.fim : s.inicio);

/* ---------------- vendas (simuladas no protótipo) ---------------- */

/*
 * DADO DO PROTÓTIPO (REC-60): ainda não há compra de evento recorrente no link nem no checkout, então
 * as vendas de cada sessão são simuladas, sempre as mesmas para a mesma sessão: mais procura no fim de
 * semana, crescendo conforme a sessão se aproxima, só depois da abertura e nunca em rascunho.
 */
const sorteio = (s: string) => {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return (h >>> 0) / 4294967295;
};
const PROCURA_DO_DIA: Record<number, number> = { 0: 1, 1: 0.42, 2: 0.48, 3: 0.52, 4: 0.58, 5: 0.82, 6: 1.14 };
const PESO_DO_INGRESSO = [1, 0.52, 0.2, 0.16, 0.12, 0.1];
/** Público de referência da simulação: a procura do ingresso principal num sábado cheio. */
const PUBLICO_DE_REFERENCIA = 120;

function procura(evento: Evento, s: SessaoRecorrente, agora: string) {
    const r = evento.recorrencia;
    if (!r?.venda || evento.status === "rascunho") return 0;
    if (aberturaDaSessao(r.venda, s) > agora) return 0;
    const base = PROCURA_DO_DIA[diaDaSemana(s.dia)] * (0.72 + sorteio(s.id) * 0.56);
    if (s.fim <= agora) return base;
    const janela = r.venda.diasAntes ?? 60;
    const proximidade = Math.max(0, 1 - diasEntre(agora.slice(0, 10), s.dia) / Math.max(janela, 1));
    return base * (0.12 + 0.88 * proximidade ** 1.6);
}

/** Vendidos por ingresso do modelo, nesta sessão. Nunca passam do estoque da sessão. */
export function vendidosDaSessao(evento: Evento, s: SessaoRecorrente, agora: string, ingressos?: IngressoDaSessao[]): Map<string, number> {
    const r = evento.recorrencia!;
    const lista = ingressos ?? ingressosDaSessao(r, s.id);
    const p = procura(evento, s, agora);
    const out = new Map<string, number>();
    lista.forEach((t, i) => {
        const pedido = Math.round(p * (PESO_DO_INGRESSO[i] ?? 0.1) * PUBLICO_DE_REFERENCIA * (0.9 + sorteio(`${s.id}-${t.id}`) * 0.2));
        out.set(t.id, Math.max(0, Math.min(t.estoque, pedido)));
    });
    return out;
}

/* ---------------- estado de cada sessão ---------------- */

export type EstadoDaSessao = "gerando" | "realizada" | "pausada" | "esgotada" | "a-venda" | "agendada" | "fora-da-venda" | "sem-ingressos";

export interface ResumoDaSessao {
    sessao: SessaoRecorrente;
    ingressos: IngressoDaSessao[];
    vendidos: Map<string, number>;
    totalVendido: number;
    capacidade: number;
    /** 0 a 1. */
    ocupacao: number;
    estado: EstadoDaSessao;
    /** Quando abre, se ainda não abriu. */
    abreEm?: string;
    personalizada: boolean;
    modeloAnterior: boolean;
    /** Tarefa em andamento que ainda não passou por esta sessão. */
    naFila?: TipoDeTarefa;
}

export function resumirSessao(evento: Evento, s: SessaoRecorrente, agora: string, naFila?: TipoDeTarefa): ResumoDaSessao {
    const r = evento.recorrencia!;
    const ingressos = ingressosDaSessao(r, s.id);
    const vendidos = vendidosDaSessao(evento, s, agora, ingressos);
    let totalVendido = 0;
    let capacidade = 0;
    let comEstoque = false;
    for (const t of ingressos) {
        totalVendido += vendidos.get(t.id) ?? 0;
        capacidade += t.estoque;
        if (t.ativo && (vendidos.get(t.id) ?? 0) < t.estoque) comEstoque = true;
    }
    const venda = r.venda;
    const abre = venda ? aberturaDaSessao(venda, s) : undefined;
    const estado: EstadoDaSessao =
        naFila === "gerar-sessoes"
            ? "gerando"
            : s.inicio <= agora && encerramentoDaSessao(venda, s) <= agora
              ? "realizada"
              : !ingressos.length
                ? "sem-ingressos"
                : r.ajustes[s.id]?.pausada
                  ? "pausada"
                  : !comEstoque && totalVendido > 0
                    ? "esgotada"
                    : !venda || evento.status === "rascunho" || evento.status === "encerrado"
                      ? "fora-da-venda"
                      : abre! > agora
                        ? "agendada"
                        : "a-venda";
    return {
        sessao: s,
        ingressos,
        vendidos,
        totalVendido,
        capacidade,
        ocupacao: capacidade ? totalVendido / capacidade : 0,
        estado,
        abreEm: estado === "agendada" ? abre : undefined,
        personalizada: sessaoPersonalizada(r, s.id),
        modeloAnterior: sessaoComModeloAnterior(r, s.id),
        naFila,
    };
}

/** Resume uma lista de sessões, com a fila das tarefas em andamento (REC-40). `indice`: posição de cada sessão na agenda. */
export function resumirLista(evento: Evento, lista: SessaoRecorrente[], agora: string, emAndamento: TarefaDaRecorrencia[], indice: Map<string, number>, agoraMs = Date.now()) {
    return lista.map((s) => resumirSessao(evento, s, agora, emAndamento.length ? filaDaSessao(emAndamento, s.id, indice.get(s.id) ?? 0, agoraMs) : undefined));
}

/* ---------------- tarefas em background (REC-40) ---------------- */

/** Duração simulada: cresce com o volume, de 3 s a 14 s. No produto, o progresso vem do back-end. */
export const duracaoDaTarefa = (total: number) => Math.round(Math.min(14_000, Math.max(3_000, 2_400 + total * 12)));

export function novaTarefa(tipo: TipoDeTarefa, total: number, resumo: string, sessoes?: string[]): TarefaDaRecorrencia {
    return { id: novoId("tar"), tipo, total, iniciadaEm: new Date().toISOString(), duracaoMs: duracaoDaTarefa(total), resumo, ...(sessoes ? { sessoes } : {}) };
}

export const progressoDaTarefa = (t: TarefaDaRecorrencia, agoraMs = Date.now()) => Math.min(1, Math.max(0, (agoraMs - Date.parse(t.iniciadaEm)) / t.duracaoMs));
export const processadasDaTarefa = (t: TarefaDaRecorrencia, agoraMs = Date.now()) => Math.min(t.total, Math.floor(progressoDaTarefa(t, agoraMs) * t.total));
export const tarefasEmAndamento = (r: Recorrencia | undefined, agoraMs = Date.now()) => (r?.tarefas ?? []).filter((t) => progressoDaTarefa(t, agoraMs) < 1);

const posicoesCache = new Map<string, Map<string, number>>();
const posicoesDaTarefa = (t: TarefaDaRecorrencia) => {
    let m = posicoesCache.get(t.id);
    if (!m) {
        m = new Map((t.sessoes ?? []).map((id, i) => [id, i]));
        posicoesCache.set(t.id, m);
    }
    return m;
};

/** Qual tarefa em andamento ainda não chegou nesta sessão (a de gerar primeiro: sem sessão, nada mais vale). */
export function filaDaSessao(emAndamento: TarefaDaRecorrencia[], sessaoId: string, indiceNaAgenda: number, agoraMs = Date.now()): TipoDeTarefa | undefined {
    for (const t of emAndamento) {
        const feitas = processadasDaTarefa(t, agoraMs);
        if (!t.sessoes) {
            if (indiceNaAgenda >= feitas) return t.tipo;
            continue;
        }
        const pos = posicoesDaTarefa(t).get(sessaoId);
        if (pos !== undefined && pos >= feitas) return t.tipo;
    }
    return undefined;
}

/* ---------------- modelo: o que muda nas sessões (REC-20 a REC-24) ---------------- */

const CAMPOS = ["preco", "estoque", "ativo"] as const;

export interface ImpactoDoModelo {
    /** Sessões futuras sem vendas que recebem alguma mudança. */
    semVendas: number;
    /** Sessões futuras com vendas que receberiam alguma mudança. */
    comVendas: number;
    /** Sessões com ajuste próprio no ingresso que mudou: mantêm o ajuste. */
    personalizadas: number;
    /** Realizadas: não mudam. */
    realizadas: number;
    /** Alguma mudança de preço, estoque ou venda nos ingressos que já existiam. */
    mudouAlgo: boolean;
}

type Mudanca = { id: string; campo: (typeof CAMPOS)[number]; antes: IngressoDoModelo; depois: IngressoDoModelo };

function mudancas(antigo: GrupoDoModelo[], novo: GrupoDoModelo[]): Mudanca[] {
    const depois = new Map(ingressosDoModelo(novo).map((t) => [t.id, t]));
    const out: Mudanca[] = [];
    for (const antes of ingressosDoModelo(antigo)) {
        const d = depois.get(antes.id);
        if (!d) continue;
        for (const campo of CAMPOS) if (antes[campo] !== d[campo]) out.push({ id: antes.id, campo, antes, depois: d });
    }
    return out;
}

export function impactoDoModelo(evento: Evento, novo: GrupoDoModelo[], agora: string): ImpactoDoModelo {
    const r = evento.recorrencia!;
    const lista = mudancas(r.modelo, novo);
    const impacto: ImpactoDoModelo = { semVendas: 0, comVendas: 0, personalizadas: 0, realizadas: 0, mudouAlgo: lista.length > 0 };
    if (!lista.length) return impacto;
    for (const s of todasAsSessoes(evento.id, r)) {
        if (s.inicio <= agora) {
            impacto.realizadas++;
            continue;
        }
        const ajustes = r.ajustes[s.id]?.ingressos ?? {};
        const livres = lista.filter((m) => ajustes[m.id]?.[m.campo] === undefined);
        if (livres.length < lista.length) impacto.personalizadas++;
        if (!livres.length) continue;
        const vendidos = vendidosDaSessao(evento, s, agora);
        const comVendas = [...vendidos.values()].some((n) => n > 0);
        if (comVendas) impacto.comVendas++;
        else impacto.semVendas++;
    }
    return impacto;
}

/**
 * Aplica o modelo novo (REC-21, REC-22): sessões futuras sem vendas recebem tudo; com vendas, só se o
 * produtor incluir, e o estoque nunca fica abaixo do vendido. Quem não recebe (realizadas, e as com
 * vendas fora da escolha) guarda o valor de antes como ajuste "modelo-anterior". Ajuste que o produtor
 * fez numa sessão continua valendo. Ingresso novo entra em toda sessão futura que recebe o modelo.
 */
export function aplicarModelo(evento: Evento, novo: GrupoDoModelo[], incluirComVendas: boolean, agora: string) {
    const r = evento.recorrencia!;
    const lista = mudancas(r.modelo, novo);
    const idsAntigos = new Set(ingressosDoModelo(r.modelo).map((t) => t.id));
    const novos = ingressosDoModelo(novo).filter((t) => !idsAntigos.has(t.id));
    const idsNovos = new Set(ingressosDoModelo(novo).map((t) => t.id));
    const ajustes: Record<string, AjusteDaSessao> = {};
    const recebem: string[] = [];
    let estoqueNoVendido = 0;
    const ajuste = (sessaoId: string, ingressoId: string, valor: AjusteDoIngresso) => {
        const a = (ajustes[sessaoId] ??= { ...r.ajustes[sessaoId], ingressos: { ...r.ajustes[sessaoId]?.ingressos } });
        a.ingressos![ingressoId] = { ...a.ingressos![ingressoId], ...valor };
    };
    for (const s of todasAsSessoes(evento.id, r)) {
        const realizada = s.inicio <= agora;
        const existentes = r.ajustes[s.id]?.ingressos ?? {};
        const vendidos = realizada || lista.length || novos.length ? vendidosDaSessao(evento, s, agora) : new Map<string, number>();
        const comVendas = [...vendidos.values()].some((n) => n > 0);
        const congelar = realizada || (comVendas && !incluirComVendas);
        let recebe = false;
        for (const m of lista) {
            if (existentes[m.id]?.[m.campo] !== undefined) continue;
            if (congelar) ajuste(s.id, m.id, { [m.campo]: m.antes[m.campo], origem: "modelo-anterior" });
            else if (m.campo === "estoque" && m.depois.estoque < (vendidos.get(m.id) ?? 0)) {
                ajuste(s.id, m.id, { estoque: vendidos.get(m.id) ?? 0 });
                estoqueNoVendido++;
                recebe = true;
            } else recebe = true;
        }
        // Ingresso novo não entra na sessão congelada (ela fica como estava).
        for (const t of novos) {
            if (congelar) ajuste(s.id, t.id, { ativo: false, origem: "modelo-anterior" });
            else recebe = true;
        }
        if (recebe && !realizada) recebem.push(s.id);
    }
    // Ajustes de ingresso que saiu do modelo não servem mais.
    const todos = { ...r.ajustes, ...ajustes };
    for (const [id, a] of Object.entries(todos)) {
        if (!a.ingressos) continue;
        const limpos = Object.fromEntries(Object.entries(a.ingressos).filter(([ingressoId]) => idsNovos.has(ingressoId)));
        todos[id] = { ...a, ingressos: limpos };
    }
    return { ajustes: todos, recebem, estoqueNoVendido };
}

/* ---------------- edição em massa (REC-50) ---------------- */

export type AcaoEmMassa =
    | { tipo: "pausar" }
    | { tipo: "retomar" }
    | { tipo: "preco"; ingressos: string[]; valor: number }
    | { tipo: "estoque"; ingressos: string[]; valor: number }
    | { tipo: "restaurar" };

export function editarEmMassa(evento: Evento, sessoes: SessaoRecorrente[], acao: AcaoEmMassa, agora: string) {
    const r = evento.recorrencia!;
    const ajustes: Record<string, AjusteDaSessao> = { ...r.ajustes };
    let estoqueNoVendido = 0;
    for (const s of sessoes) {
        const atual = r.ajustes[s.id] ?? {};
        if (acao.tipo === "pausar") ajustes[s.id] = { ...atual, pausada: true };
        else if (acao.tipo === "retomar") ajustes[s.id] = { ...atual, pausada: false };
        else if (acao.tipo === "restaurar") {
            // Volta ao modelo, menos onde o estoque do modelo ficaria abaixo do que a sessão já vendeu.
            const vendidos = vendidosDaSessao(evento, s, agora);
            const ingressos: Record<string, AjusteDoIngresso> = {};
            for (const t of ingressosDoModelo(r.modelo)) {
                const n = vendidos.get(t.id) ?? 0;
                if (t.estoque < n) {
                    ingressos[t.id] = { estoque: n, origem: "sessao" };
                    estoqueNoVendido++;
                }
            }
            ajustes[s.id] = { pausada: atual.pausada, ...(Object.keys(ingressos).length ? { ingressos } : {}) };
        }
        else {
            const vendidos = acao.tipo === "estoque" ? vendidosDaSessao(evento, s, agora) : null;
            const ingressos = { ...atual.ingressos };
            for (const id of acao.ingressos) {
                let valor = acao.valor;
                if (vendidos && valor < (vendidos.get(id) ?? 0)) {
                    valor = vendidos.get(id) ?? 0;
                    estoqueNoVendido++;
                }
                ingressos[id] = { ...ingressos[id], [acao.tipo]: valor, origem: "sessao" };
            }
            ajustes[s.id] = { ...atual, ingressos };
        }
    }
    return { ajustes, estoqueNoVendido };
}

/* ---------------- validação da regra (criação, REC-10 a REC-13) ---------------- */

const DATA = /^\d{4}-\d\d-\d\d$/;

export type CampoDaRegra = "periodo" | "semana" | "datas" | "limite";
/** `linha`: o dia da semana (`"1"`) ou o id da data especial com o problema, para marcar só aquela linha. */
export interface ErroDaRegra {
    campo: CampoDaRegra;
    texto: string;
    linha?: string;
}

export const formatarDuracao = (minutos: number) => (minutos < 60 ? `${minutos} min` : minutos % 60 ? `${Math.floor(minutos / 60)} h ${minutos % 60}` : `${minutos / 60} h`);
const nomeDoDia = (d: DiaDaSemana) => DIAS_DA_SEMANA.find((x) => x.id === d)!.longo;
const dataCurta = (iso: string) => dataDoDia(iso).toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(".", "");

/** Problema nos horários de um dia: incompleto, início igual ao fim, sobreposição ou menor que a sessão. */
function erroDosHorarios(horarios: HorarioDaRecorrencia[], duracao: number | undefined, onde: string): string | null {
    if (horarios.some((h) => !HORA.test(h.inicio) || !HORA.test(h.fim))) return `${onde}, preencha o início e o fim de cada horário.`;
    if (horarios.some((h) => h.inicio === h.fim)) return `${onde}, um horário termina na mesma hora em que começa.`;
    const faixas = horarios
        .map((h) => {
            const i = minutosDaHora(h.inicio);
            const f = minutosDaHora(h.fim);
            return { h, i, f: f <= i ? f + 24 * 60 : f };
        })
        .sort((a, b) => a.i - b.i);
    if (faixas.some((x, k) => k > 0 && x.i < faixas[k - 1].f)) return `${onde}, dois horários se sobrepõem. Ajuste um deles.`;
    const curto = duracao ? faixas.find((x) => x.f - x.i < duracao) : undefined;
    if (curto) return `${onde}, o horário das ${curto.h.inicio} às ${curto.h.fim} é menor que uma sessão de ${formatarDuracao(duracao!)}.`;
    return null;
}

/**
 * Primeiro problema da regra, na ordem da tela, ou `null`. `datas` é a lista de datas especiais como está no
 * formulário (com as vazias e as repetidas, que o registro gravado não guarda). O limite é conferido antes de
 * salvar (REC-30).
 */
export function erroDaRegra(r: RegraDaAgenda, datas?: { id: string; dia: string; horarios: HorarioDaRecorrencia[] }[]): ErroDaRegra | null {
    if (!DATA.test(r.inicio) || !DATA.test(r.fim)) return { campo: "periodo", texto: "Escolha o primeiro e o último dia." };
    if (r.fim < r.inicio) return { campo: "periodo", texto: "Escolha um último dia depois do primeiro." };
    const semana = semanaDaRegra(r);
    if (DIAS_DA_SEMANA.every((d) => !semana[d.id].length)) return { campo: "semana", texto: "Abra ao menos um dia da semana." };
    for (const d of DIAS_DA_SEMANA) {
        const texto = erroDosHorarios(semana[d.id], r.duracao, `Na ${nomeDoDia(d.id)}`.replace("Na sábado", "No sábado").replace("Na domingo", "No domingo"));
        if (texto) return { campo: "semana", texto, linha: String(d.id) };
    }
    const lista = datas ?? Object.entries(r.excecoes ?? {}).map(([dia, horarios]) => ({ id: dia, dia, horarios }));
    for (const x of lista) {
        if (!DATA.test(x.dia)) return { campo: "datas", texto: "Escolha a data de cada dia com horário diferente.", linha: x.id };
        if (x.dia < r.inicio || x.dia > r.fim) return { campo: "datas", texto: `O dia ${dataCurta(x.dia)} fica fora do período do evento.`, linha: x.id };
        if (lista.some((y) => y !== x && y.dia === x.dia)) return { campo: "datas", texto: `O dia ${dataCurta(x.dia)} aparece duas vezes. Tire uma delas.`, linha: x.id };
        const texto = erroDosHorarios(x.horarios, duracaoDaData(r, x.dia), `No dia ${dataCurta(x.dia)}`);
        if (texto) return { campo: "datas", texto, linha: x.id };
    }
    const n = contarSessoes(r);
    if (n === 0) return { campo: "semana", texto: "O período não tem nenhum dia aberto. Abra outros dias ou aumente o período." };
    if (n > LIMITES.sessoes)
        return {
            campo: "limite",
            texto: `São ${n.toLocaleString("pt-BR")} sessões, acima do limite de ${LIMITES.sessoes.toLocaleString("pt-BR")} por evento. Encurte o período, feche dias ou use sessões mais longas.`,
        };
    return null;
}

/** Primeira e última sessão da regra, sem gerar a agenda inteira. */
export function pontasDaAgenda(r: RegraDaAgenda) {
    const dias = diasDaAgenda(r);
    if (!dias.length) return null;
    const primeira = sessoesEntre("", r, dias[0], dias[0])[0];
    const ultima = sessoesEntre("", r, dias[dias.length - 1], dias[dias.length - 1]).at(-1);
    return primeira && ultima ? { inicio: primeira.inicio, fim: ultima.fim } : null;
}

/* ---------------- textos que mais de uma tela usa ---------------- */

const lista = (itens: string[]) => new Intl.ListFormat("pt-BR", { style: "long", type: "conjunction" }).format(itens);

/** "Todos os dias", "De segunda a sexta", "Fins de semana" ou "Terças, quintas e sábados". */
export function textoDosDias(dias: DiaDaSemana[]) {
    const s = new Set(dias);
    if (s.size === 7) return "Todos os dias";
    if (s.size === 0) return "Nenhum dia";
    if (s.size === 5 && [1, 2, 3, 4, 5].every((d) => s.has(d as DiaDaSemana))) return "De segunda a sexta";
    if (s.size === 4 && [2, 3, 4, 5].every((d) => s.has(d as DiaDaSemana))) return "De terça a sexta";
    if (s.size === 2 && s.has(0) && s.has(6)) return "Sábados e domingos";
    if (s.size === 6 && !s.has(1)) return "De terça a domingo";
    if (s.size === 6 && !s.has(0)) return "De segunda a sábado";
    const nomes = DIAS_DA_SEMANA.filter((d) => s.has(d.id)).map((d) => d.plural);
    const frase = lista(nomes);
    return frase.charAt(0).toUpperCase() + frase.slice(1);
}

/** "das 10:00 às 18:00" ou "das 10:00 às 13:00 e das 14:00 às 18:00". */
export function textoDosHorarios(horarios: { inicio: string; fim: string }[]) {
    const validos = horarios.filter(horarioCompleto).sort((a, b) => a.inicio.localeCompare(b.inicio));
    return lista(validos.map((h) => `das ${h.inicio} às ${h.fim}`));
}

/** Uma frase por grupo de dias com os mesmos horários: "De terça a sexta, das 10:00 às 18:00." */
export function textoDaSemana(r: RegraDaAgenda): string[] {
    const semana = semanaDaRegra(r);
    const grupos = new Map<string, DiaDaSemana[]>();
    for (const d of DIAS_DA_SEMANA) {
        const horarios = emOrdem(semana[d.id]);
        if (!horarios.length) continue;
        const chave = horarios.map((h) => `${h.inicio}-${h.fim}`).join(",");
        grupos.set(chave, [...(grupos.get(chave) ?? []), d.id]);
    }
    return [...grupos.values()].map((dias) => `${textoDosDias(dias)}, ${textoDosHorarios(semana[dias[0]])}.`);
}

/** "Cada horário é uma sessão.", "Uma sessão a cada 1 h." ou "Sessões de 1 h, com 15 min de intervalo." */
export const textoDaDuracao = (duracao?: number, intervalo?: number) =>
    duracao
        ? intervalo
            ? `Sessões de ${formatarDuracao(duracao)}, com ${formatarDuracao(intervalo)} de intervalo.`
            : `Uma sessão a cada ${formatarDuracao(duracao)}.`
        : "Cada horário é uma sessão.";

/** "2 datas com horário diferente." ou nada. */
export const textoDasDatas = (r: RegraDaAgenda) => {
    const n = Object.keys(r.excecoes ?? {}).length;
    return n ? `${n.toLocaleString("pt-BR")} ${n === 1 ? "data especial" : "datas especiais"}.` : null;
};

export const plural = (n: number, um: string, varios: string) => `${n.toLocaleString("pt-BR")} ${n === 1 ? um : varios}`;
