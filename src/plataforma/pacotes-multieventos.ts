import { useSyncExternalStore } from "react";
import type { AberturaDeVendas, Evento, Grupo, Lote, TipoIngresso } from "./modelo";
import { brl, loteAtual, saldoDoLote } from "./regras";

/* ------------------------------------------------------------------ */
/*  Pacotes multieventos (PMV): modelo, regras e estado compartilhados */
/*                                                                     */
/*  Um pacote multieventos é um evento por baixo (a criação do evento  */
/*  é abstraída): reúne jogos de um clube e, dentro dele, ficam os     */
/*  pacotes, as aberturas de vendas, relatórios e marketing. Cada      */
/*  ingresso vendido num pacote sai do jogo de origem.                 */
/*                                                                     */
/*  Backstage (src/produtos/backstage/pacotes-multieventos) e a compra */
/*  do torcedor (src/produtos/futebol/pacotes-multieventos) leem e     */
/*  gravam o mesmo estado, por isso ele mora na plataforma.            */
/*                                                                     */
/*  Os jogos usam o modelo da plataforma (`Evento` > sessão > grupo =  */
/*  setor > `TipoIngresso` > `Lote`) e as regras de lote dela          */
/*  (`loteAtual`, `saldoDoLote`). Eles não vão para o banco            */
/*  compartilhado: a seed da plataforma não tem um clube com uma       */
/*  temporada de jogos, e gravar 14 jogos lá mudaria Eventos, o site e */
/*  as carteiras de todo mundo. Vendidos, pacotes e pacotes            */
/*  multieventos ficam no localStorage deste navegador.                */
/* ------------------------------------------------------------------ */

/** Data simulada do protótipo: os jogos são de 2027. */
export const HOJE_DOS_PACOTES = new Date("2027-03-20T12:00:00");

/* ---------------- Públicos e catálogo do estádio ---------------- */

export type PublicoDoPacote = "geral" | "ouro" | "diamante";
export const PUBLICOS_DO_PACOTE: Record<PublicoDoPacote, string> = { geral: "Público geral", ouro: "Sócio Ouro", diamante: "Sócio Diamante" };
/**
 * Programas de membros da organização (PMV-12). Na criação, o produtor marca quais aparecem como
 * opção nas aberturas de vendas; os sócios em si não se escolhem aqui. Ouro e Diamante são planos
 * do Sócio Azul.
 */
export const PROGRAMAS_DE_MEMBROS = ["Sócio Azul", "Sócio Azul Kids", "Conselho Azul"] as const;
export const PROGRAMA_DO_PUBLICO: Record<Exclude<PublicoDoPacote, "geral">, string> = { ouro: "Sócio Azul", diamante: "Sócio Azul" };
/** Públicos que as aberturas podem usar: geral sempre; os de sócio, se o programa deles foi marcado. */
export const publicosDoMultieventos = (m: Pick<PacoteMultieventos, "programasDeMembros">): PublicoDoPacote[] =>
    (Object.keys(PUBLICOS_DO_PACOTE) as PublicoDoPacote[]).filter((p) => p === "geral" || m.programasDeMembros.includes(PROGRAMA_DO_PUBLICO[p]));

/** Segmentação da organização que libera cada público (`TipoIngresso.segmentos`). */
const SEGMENTO_DO_PUBLICO: Record<Exclude<PublicoDoPacote, "geral">, string> = { ouro: "socio-ouro", diamante: "socio-diamante" };

export type TipoDoIngressoDoJogo = "inteira" | "meia" | "infantil" | "ouro" | "diamante";
const TIPOS: Record<TipoDoIngressoDoJogo, { nome: string; publico: PublicoDoPacote }> = {
    inteira: { nome: "Inteira", publico: "geral" },
    meia: { nome: "Meia-entrada", publico: "geral" },
    infantil: { nome: "Infantil", publico: "geral" },
    ouro: { nome: "Sócio Ouro", publico: "ouro" },
    diamante: { nome: "Sócio Diamante", publico: "diamante" },
};

export type CategoriaDoJogo = "A" | "B" | "C";

export interface SetorDoEstadio {
    id: string;
    nome: string;
    /** Setor com cadeira marcada: a compra mostra o mapa. */
    comCadeira: boolean;
    capacidade: number;
}

const SETORES: (SetorDoEstadio & { base: Record<CategoriaDoJogo, number>; diamante: number; infantil: boolean })[] = [
    { id: "norte", nome: "Arquibancada Norte", comCadeira: false, base: { A: 90, B: 70, C: 50 }, diamante: 0.5, infantil: true, capacidade: 4000 },
    { id: "leste", nome: "Superior Leste", comCadeira: true, base: { A: 150, B: 110, C: 80 }, diamante: 0.5, infantil: true, capacidade: 2500 },
    { id: "gramado", nome: "Gramado Oeste", comCadeira: true, base: { A: 200, B: 150, C: 110 }, diamante: 0.6, infantil: false, capacidade: 1800 },
    { id: "gold", nome: "Gold Oeste", comCadeira: true, base: { A: 280, B: 210, C: 160 }, diamante: 0.7, infantil: false, capacidade: 900 },
];
export const SETORES_DO_ESTADIO: SetorDoEstadio[] = SETORES.map(({ id, nome, comCadeira, capacidade }) => ({ id, nome, comCadeira, capacidade }));
export const setorDoEstadio = (id: string) => SETORES_DO_ESTADIO.find((s) => s.id === id);

/* ---------------- Jogos (modelo da plataforma) ---------------- */

/** Um jogo do clube: o `Evento` da plataforma com o que a tela do pacote precisa à mão. */
export interface JogoDoPacote {
    id: string;
    nome: string;
    adversario: string;
    categoria: CategoriaDoJogo;
    /** Campeonato do jogo (filtro da lista de jogos). */
    campeonato: string;
    /** Início do jogo (ISO local). */
    data: string;
    local: string;
    evento: Evento;
}

/** Um ingresso de um jogo, com o contexto de jogo, setor, tipo e público. */
export interface IngressoDoJogo {
    id: string;
    jogoId: string;
    setorId: string;
    tipo: TipoDoIngressoDoJogo;
    nome: string;
    publico: PublicoDoPacote;
    tipoIngresso: TipoIngresso;
}

const BRASILEIRAO = "Brasileirão 2027";
const COPA = "Copa do Brasil 2027";
const ESTADUAL = "Estadual 2027";

const JOGOS_BASE: [string, string, CategoriaDoJogo, string, string][] = [
    ["e1", "Estrela do Sul", "A", "2027-03-14T16:00", BRASILEIRAO],
    ["e2", "União Litoral", "B", "2027-03-28T18:30", BRASILEIRAO],
    ["e3", "Bandeirante EC", "C", "2027-04-07T21:30", COPA],
    ["e4", "Atlético Serrano", "A", "2027-04-18T16:00", BRASILEIRAO],
    ["e5", "Real Planalto", "B", "2027-04-28T19:00", COPA],
    ["e6", "Porto Alto FC", "C", "2027-05-09T18:30", BRASILEIRAO],
    ["e7", "Vale Verde EC", "B", "2027-05-19T21:30", COPA],
    ["e8", "Cidade Nova EC", "C", "2027-05-30T16:00", BRASILEIRAO],
    ["e9", "Operário Central", "B", "2027-06-13T18:30", BRASILEIRAO],
    ["e10", "Sertão FC", "C", "2027-06-27T16:00", BRASILEIRAO],
    // Estadual 2027: todos os jogos já aconteceram.
    ["s1", "Pampa FC", "B", "2027-01-24T16:00", ESTADUAL],
    ["s2", "Fronteira EC", "C", "2027-02-07T18:30", ESTADUAL],
    ["s3", "Serra Gaúcha", "B", "2027-02-21T16:00", ESTADUAL],
    ["s4", "Litoral Norte", "C", "2027-03-07T16:00", ESTADUAL],
];

/** Período do pacote multieventos (PMV-14): do início do primeiro jogo ao início do último. */
export function periodoDosJogos(ids: string[]): { inicio: string; fim: string } {
    const datas = ids
        .map((id) => JOGOS_BASE.find((j) => j[0] === id)?.[3])
        .filter((d): d is string => !!d)
        .sort();
    return { inicio: datas[0] ?? "", fim: datas.at(-1) ?? "" };
}

const fimDoJogo = (inicio: string) => {
    const d = new Date(inicio);
    d.setHours(d.getHours() + 2);
    const p = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

function montarJogos(): JogoDoPacote[] {
    return JOGOS_BASE.map(([id, adversario, categoria, data, campeonato]) => {
        // e7: o Gramado Oeste não abre nesse jogo.
        const grupos: Grupo[] = SETORES.filter((s) => !(id === "e7" && s.id === "gramado")).map((s) => {
            const inteira = s.base[categoria];
            const tipos: TipoDoIngressoDoJogo[] = ["inteira", "meia", "ouro", "diamante", ...(s.infantil ? (["infantil"] as const) : [])];
            const ingressos: TipoIngresso[] = tipos.map((t) => {
                const preco = t === "inteira" ? inteira : t === "meia" ? inteira / 2 : t === "ouro" ? inteira * 0.9 : t === "diamante" ? inteira * (1 - s.diamante) : 20;
                const quantidade = Math.round(s.capacidade * (t === "inteira" ? 0.45 : t === "meia" ? 0.15 : t === "infantil" ? 0.05 : 0.18));
                const tid = `${id}-${s.id}-${t}`;
                const lotes: Lote[] = [{ id: `${tid}-l1`, nome: "Lote 1", preco: Math.round(preco * 100) / 100, quantidade }];
                // e4 Gold Inteira: o Lote 1 esgotou e o Lote 2 (R$ 300) está à venda.
                if (tid === "e4-gold-inteira") lotes.push({ id: `${tid}-l2`, nome: "Lote 2", preco: 300, quantidade });
                const publico = TIPOS[t].publico;
                return {
                    id: tid,
                    nome: TIPOS[t].nome,
                    ativo: tid !== "e5-leste-meia",
                    lotes,
                    ...(t === "meia" ? { beneficio: "meia-entrada" as const } : {}),
                    ...(publico !== "geral" ? { segmentos: [SEGMENTO_DO_PUBLICO[publico]] } : {}),
                };
            });
            return { id: s.id, nome: s.nome, capacidade: s.capacidade, ingressos };
        });
        const nome = `Clube Azul x ${adversario}`;
        const evento: Evento = {
            id: `jogo-${id}`,
            slug: `clube-azul-x-${id}`,
            nome,
            produtora: "Clube Azul",
            status: new Date(data) < HOJE_DOS_PACOTES ? "encerrado" : "publicado",
            local: "Arena Azul",
            data,
            fim: fimDoJogo(data),
            sessoes: [{ id: `${id}-s1`, inicio: data, fim: fimDoJogo(data), grupos }],
            tipo: "futebol",
            partida: { mandanteId: "clube-azul", visitanteId: adversario },
            mapa: { tipo: "assentos", mapaId: "arena-azul" },
            taxaServico: 0.1,
            criadoEm: "2026-12-01T10:00",
            atualizadoEm: "2026-12-01T10:00",
        };
        return { id, nome, adversario, categoria, campeonato, data, local: "Arena Azul", evento };
    });
}

export const JOGOS_DOS_PACOTES: JogoDoPacote[] = montarJogos();
const JOGO_POR_ID = new Map(JOGOS_DOS_PACOTES.map((j) => [j.id, j]));
export const jogoDoPacote = (id: string) => JOGO_POR_ID.get(id);
/** Local do pacote multieventos, tirado dos jogos: o mesmo em todos, ou nenhum quando os jogos são em locais diferentes. */
export function localDoMultieventos(m: Pick<PacoteMultieventos, "jogos">): string | undefined {
    const locais = new Set(m.jogos.map((id) => jogoDoPacote(id)?.local).filter(Boolean));
    return locais.size === 1 ? [...locais][0] : undefined;
}

const INGRESSOS: IngressoDoJogo[] = JOGOS_DOS_PACOTES.flatMap((j) =>
    j.evento.sessoes[0].grupos.flatMap((g) =>
        g.ingressos.map((t) => {
            const tipo = t.id.split("-").at(-1) as TipoDoIngressoDoJogo;
            return { id: t.id, jogoId: j.id, setorId: g.id, tipo, nome: t.nome, publico: TIPOS[tipo].publico, tipoIngresso: t };
        }),
    ),
);
const INGRESSO_POR_ID = new Map(INGRESSOS.map((x) => [x.id, x]));
export const ingressoDoJogo = (id: string) => INGRESSO_POR_ID.get(id);
export const ingressosDoJogo = (jogoId: string) => INGRESSOS.filter((x) => x.jogoId === jogoId);
export const jogoJaAconteceu = (j: JogoDoPacote) => new Date(j.data) < HOJE_DOS_PACOTES;

/* ---------------- Modelo dos pacotes ---------------- */

export type TipoDeDesconto = "nenhum" | "percentual" | "valor";
/** "Levando `aPartirDe` ingressos ou mais, ganha `valor`" (% ou R$ por ingresso). */
export interface FaixaDeDesconto {
    aPartirDe: number;
    valor: number;
}
export interface DescontoDoPacote {
    tipo: TipoDeDesconto;
    faixas: FaixaDeDesconto[];
}

export interface RegistroDoPacote {
    quando: string;
    quem: string;
    acao: string;
}

/** Uma opção que o torcedor compra dentro do pacote multieventos (ex.: "5 jogos · Inteira"). */
export interface PacoteDoMultieventos {
    id: string;
    multieventosId: string;
    nome: string;
    /** Jogos do pacote, na ordem do calendário. */
    jogos: string[];
    /** Ids dos ingressos dos jogos (`TipoIngresso.id`) que entram no pacote. */
    ingressos: string[];
    /** Ingressos por compra: um por jogo. Iguais = quantidade fixa. */
    minimo: number;
    maximo: number;
    /** Só com todos obrigatórios: quando um jogo acontece ou esgota, segue com os jogos que restam. */
    seguirComRestantes: boolean;
    /** Com `seguirComRestantes`: para de vender quando restarem menos jogos que isto. */
    minimoRestantes: number;
    desconto: DescontoDoPacote;
    ativo: boolean;
    desligadoEm?: string;
    vendidos: number;
    historico: RegistroDoPacote[];
}

/**
 * Uma linha de configuração da abertura (PMV-52), como na tela Aberturas de vendas do Backstage: para
 * quais públicos (um ou mais) e quais pacotes. O canal é sempre o site nesta versão.
 */
export interface ConfiguracaoDaAbertura {
    id: string;
    publicos: PublicoDoPacote[];
    pacotes: string[];
}

/** Abertura de vendas do pacote multieventos: nome, período e as configurações (público × pacotes). */
export interface AberturaDePacotes extends Omit<AberturaDeVendas, "itens" | "configuracoes"> {
    configuracoes: ConfiguracaoDaAbertura[];
    /** Só o site nesta versão. */
    canal: "site";
}

/** Todos os pacotes de uma abertura, sem repetir. */
export const pacotesDaAbertura = (a: Pick<AberturaDePacotes, "configuracoes">) => [...new Set(a.configuracoes.flatMap((c) => c.pacotes))];
/** Todos os públicos de uma abertura, sem repetir. */
export const publicosDaAbertura = (a: Pick<AberturaDePacotes, "configuracoes">) => [...new Set(a.configuracoes.flatMap((c) => c.publicos))];
/** Pacotes que a abertura vende para um público. */
export const pacotesDaAberturaPara = (a: Pick<AberturaDePacotes, "configuracoes">, publico: PublicoDoPacote) => [
    ...new Set(a.configuracoes.filter((c) => c.publicos.includes(publico)).flatMap((c) => c.pacotes)),
];

/** Os mesmos status do evento no Backstage atual (Rascunho, Privado, Público, Suspenso); encerrado é automático. */
export type StatusDoMultieventos = "rascunho" | "privado" | "publico" | "suspenso" | "encerrado";
export const STATUS_DO_MULTIEVENTOS: Record<StatusDoMultieventos, string> = { rascunho: "Rascunho", privado: "Privado", publico: "Público", suspenso: "Suspenso", encerrado: "Encerrado" };
/** Privado e Público vendem (privado: só quem tem o link). */
export const multieventosVende = (m: Pick<PacoteMultieventos, "status">) => m.status === "privado" || m.status === "publico";

export interface PacoteMultieventos {
    id: string;
    nome: string;
    /** Jogos do pacote multieventos, na ordem do calendário. Vigente até o último. */
    jogos: string[];
    /** Programas de membros que aparecem nas aberturas de vendas. Vazio: só público geral. */
    programasDeMembros: string[];
    /** Início do primeiro jogo. Calculado pelos jogos, não se digita (PMV-14). */
    inicio: string;
    /** Início do último jogo. Calculado pelos jogos, não se digita (PMV-14). */
    fim: string;
    moeda: "BRL";
    /** Compras por usuário, somando todos os pacotes (1 a 20). */
    limitePorUsuario: number;
    descricao: string;
    /** Nome do arquivo do banner enviado. Opcional. */
    banner?: string;
    /** Imagem do banner enviado (data URL reduzida, guardada neste navegador). */
    bannerImagem?: string;
    pixel: string;
    status: StatusDoMultieventos;
    pagamento: { pix: boolean; cartao: boolean; parcelas: number; juros: "organizador" | "comprador" };
    aberturas: AberturaDePacotes[];
    criadoEm: string;
}

export interface EstadoDosPacotes {
    versao: number;
    /** Vendidos por lote dos jogos (id do lote). */
    vendidosPorLote: Record<string, number>;
    multieventos: PacoteMultieventos[];
    pacotes: PacoteDoMultieventos[];
    /** Cadeiras vendidas pela compra de pacotes, por "jogo|setor". */
    cadeirasVendidas: Record<string, string[]>;
}

/* ---------------- Seed ---------------- */

/**
 * 2: aberturas com configurações (públicos × pacotes); sem mapa e sem "exigir face" (07/12/2026).
 * 3: período pelos jogos, vários programas de membros, limite por usuário, status do Backstage (09/12/2026).
 */
const VERSAO = 3;

function semear(): EstadoDosPacotes {
    const vendidosPorLote: Record<string, number> = {};
    JOGOS_DOS_PACOTES.forEach((j, i) =>
        j.evento.sessoes[0].grupos.forEach((g) =>
            g.ingressos.forEach((t) => {
                const l1 = t.lotes[0];
                vendidosPorLote[l1.id] = Math.round(l1.quantidade * (0.2 + ((i * 7 + t.id.split("-").at(-1)!.length) % 5) / 10));
            }),
        ),
    );
    // e2 Gold Inteira esgotado; e4 Gold Inteira virou para o Lote 2.
    vendidosPorLote["e2-gold-inteira-l1"] = ingressoDoJogo("e2-gold-inteira")!.tipoIngresso.lotes[0].quantidade;
    vendidosPorLote["e4-gold-inteira-l1"] = ingressoDoJogo("e4-gold-inteira")!.tipoIngresso.lotes[0].quantidade;

    const brasileirao = JOGOS_DOS_PACOTES.filter((j) => j.id.startsWith("e")).map((j) => j.id);
    const estadual = JOGOS_DOS_PACOTES.filter((j) => j.id.startsWith("s")).map((j) => j.id);
    const itens = (jogos: string[], filtro: (x: IngressoDoJogo) => boolean) => INGRESSOS.filter((x) => jogos.includes(x.jogoId) && filtro(x)).map((x) => x.id);
    const pct = (...faixas: [number, number][]): DescontoDoPacote => ({ tipo: "percentual", faixas: faixas.map(([aPartirDe, valor]) => ({ aPartirDe, valor })) });
    const criado: RegistroDoPacote = { quando: "2027-02-10T10:12", quem: "Josué", acao: "Criou o pacote" };
    const base = (p: Omit<PacoteDoMultieventos, "seguirComRestantes" | "minimoRestantes" | "ativo" | "historico"> & Partial<PacoteDoMultieventos>): PacoteDoMultieventos => ({
        seguirComRestantes: false,
        minimoRestantes: 3,
        ativo: true,
        historico: [criado],
        ...p,
    });
    const pacotes: PacoteDoMultieventos[] = [
        base({ id: "p1", multieventosId: "v1", nome: "5 jogos · Inteira", jogos: brasileirao, ingressos: itens(brasileirao, (x) => x.tipo === "inteira"), minimo: 5, maximo: 5, desconto: pct([5, 10]), vendidos: 312 }),
        base({ id: "p2", multieventosId: "v1", nome: "7 jogos · Inteira", jogos: brasileirao, ingressos: itens(brasileirao, (x) => x.tipo === "inteira"), minimo: 7, maximo: 7, desconto: pct([7, 15]), vendidos: 140 }),
        base({ id: "p3", multieventosId: "v1", nome: "Todos os jogos · Inteira", jogos: brasileirao, ingressos: itens(brasileirao, (x) => x.tipo === "inteira"), minimo: 10, maximo: 10, desconto: pct([10, 20]), seguirComRestantes: true, minimoRestantes: 3, vendidos: 85 }),
        base({ id: "p4", multieventosId: "v1", nome: "Monte seu pacote · Sócio Ouro", jogos: brasileirao, ingressos: itens(brasileirao, (x) => x.tipo === "ouro"), minimo: 3, maximo: 10, desconto: pct([3, 5], [5, 10], [8, 15]), vendidos: 420 }),
        base({ id: "p5", multieventosId: "v1", nome: "Monte seu pacote · Sócio Diamante", jogos: brasileirao, ingressos: itens(brasileirao, (x) => x.tipo === "diamante"), minimo: 3, maximo: 10, desconto: pct([3, 5], [5, 10], [8, 15]), vendidos: 96 }),
        base({ id: "p6", multieventosId: "v1", nome: "10 jogos · Gramado Oeste", jogos: brasileirao, ingressos: itens(brasileirao, (x) => x.setorId === "gramado" && x.tipo === "inteira"), minimo: 10, maximo: 10, desconto: pct([10, 20]), vendidos: 30 }),
        base({
            id: "p7",
            multieventosId: "v1",
            nome: "5 jogos · Gold Oeste Meia",
            jogos: brasileirao,
            ingressos: itens(brasileirao, (x) => x.setorId === "gold" && x.tipo === "meia"),
            minimo: 5,
            maximo: 5,
            desconto: pct([5, 10]),
            ativo: false,
            desligadoEm: "2027-03-02",
            vendidos: 12,
            historico: [criado, { quando: "2027-03-02T15:40", quem: "Josué", acao: "Desligou o pacote" }],
        }),
        base({ id: "p8", multieventosId: "v2", nome: "4 jogos · Público geral", jogos: estadual, ingressos: itens(estadual, (x) => x.tipo === "inteira"), minimo: 4, maximo: 4, desconto: pct([4, 10]), vendidos: 210 }),
        base({ id: "p9", multieventosId: "v2", nome: "4 jogos · Sócio Ouro", jogos: estadual, ingressos: itens(estadual, (x) => x.tipo === "ouro"), minimo: 4, maximo: 4, desconto: pct([4, 15]), vendidos: 380 }),
    ];
    const pagamento = { pix: true, cartao: true, parcelas: 10, juros: "organizador" as const };
    const multieventos: PacoteMultieventos[] = [
        {
            id: "v1",
            nome: "Pacotes Brasileirão 2027",
            jogos: brasileirao,
            programasDeMembros: ["Sócio Azul"],
            ...periodoDosJogos(brasileirao),
            moeda: "BRL",
            limitePorUsuario: 4,
            descricao: "Garanta seus jogos do Brasileirão 2027 com desconto.",
            banner: "banner-brasileirao-2027.jpg",
            pixel: "",
            status: "publico",
            pagamento,
            criadoEm: "2027-02-10T10:00",
            aberturas: [
                { id: "ab1", nome: "Pré-venda Sócio Ouro", configuracoes: [{ id: "cfg1", publicos: ["ouro"], pacotes: ["p4"] }], inicio: "2027-02-15T10:00", fim: "2027-06-27T12:00", canal: "site" },
                { id: "ab2", nome: "Pré-venda Sócio Diamante", configuracoes: [{ id: "cfg2", publicos: ["diamante"], pacotes: ["p5"] }], inicio: "2027-02-15T10:00", fim: "2027-06-27T12:00", canal: "site" },
                { id: "ab3", nome: "Venda geral", configuracoes: [{ id: "cfg3", publicos: ["geral"], pacotes: ["p1", "p2", "p3", "p6"] }], inicio: "2027-02-20T10:00", fim: "2027-06-27T12:00", canal: "site" },
            ],
        },
        {
            id: "v2",
            nome: "Pacotes Estadual 2027",
            jogos: estadual,
            programasDeMembros: ["Sócio Azul"],
            ...periodoDosJogos(estadual),
            moeda: "BRL",
            limitePorUsuario: 4,
            descricao: "",
            banner: "banner-estadual-2027.jpg",
            pixel: "",
            status: "encerrado",
            pagamento: { ...pagamento, parcelas: 6 },
            criadoEm: "2026-12-20T10:00",
            aberturas: [
                { id: "ab4", nome: "Venda geral", configuracoes: [{ id: "cfg4", publicos: ["geral"], pacotes: ["p8"] }], inicio: "2027-01-05T10:00", fim: "2027-01-24T12:00", canal: "site" },
                { id: "ab5", nome: "Pré-venda Sócio Ouro", configuracoes: [{ id: "cfg5", publicos: ["ouro"], pacotes: ["p9"] }], inicio: "2027-01-03T10:00", fim: "2027-01-24T12:00", canal: "site" },
            ],
        },
    ];
    return { versao: VERSAO, vendidosPorLote, multieventos, pacotes, cadeirasVendidas: {} };
}

/* ---------------- Estado (localStorage deste navegador) ---------------- */

const CHAVE = "plataforma:pacotes-multieventos:v1";
const ouvintes = new Set<() => void>();

function ler(): EstadoDosPacotes {
    try {
        const salvo = JSON.parse(window.localStorage.getItem(CHAVE) ?? "null") as EstadoDosPacotes | null;
        if (salvo && salvo.versao === VERSAO) return salvo;
    } catch {
        /* sem storage ou dado corrompido: volta à seed */
    }
    return semear();
}

let estado: EstadoDosPacotes = typeof window === "undefined" ? semear() : ler();

function gravar(novo: EstadoDosPacotes) {
    estado = novo;
    try {
        window.localStorage.setItem(CHAVE, JSON.stringify(novo));
    } catch {
        /* ignora ambientes sem storage */
    }
    ouvintes.forEach((l) => l());
}

const assinar = (fn: () => void) => {
    ouvintes.add(fn);
    return () => ouvintes.delete(fn);
};

/** Estado dos pacotes multieventos; a tela atualiza a cada gravação. */
export function usePacotesMultieventos(): EstadoDosPacotes {
    return useSyncExternalStore(assinar, () => estado, () => estado);
}
export const lerPacotesMultieventos = () => estado;

/** Volta tudo ao exemplo inicial (ferramenta de protótipo). */
export function restaurarPacotesMultieventos() {
    gravar(semear());
}

/* ---------------- Datas ---------------- */

export const dataLongaDoPacote = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
export const dataCurtaDoPacote = (iso: string) => {
    const d = new Date(iso);
    return `${d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })} às ${d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
};
export const diaDoJogo = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" });
export const horaDoJogo = (iso: string) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

/* ---------------- Regras: ingressos e jogos ---------------- */

const vendidosDe = (E: EstadoDosPacotes) => new Map(Object.entries(E.vendidosPorLote));

export interface SituacaoDoIngresso {
    ok: boolean;
    motivo: string;
    /** Lote à venda hoje; esgotado, o último. */
    lote: Lote;
    preco: number;
}

/** Situação de um ingresso no jogo de origem (PMV-24): encerrado, inativo, esgotado ou disponível, com o lote vigente. */
export function situacaoDoIngresso(E: EstadoDosPacotes, x: IngressoDoJogo): SituacaoDoIngresso {
    const vendidos = vendidosDe(E);
    const lote = loteAtual(x.tipoIngresso, vendidos);
    const ultimo = x.tipoIngresso.lotes.at(-1)!;
    const base = { lote: lote ?? ultimo, preco: (lote ?? ultimo).preco };
    const jogo = jogoDoPacote(x.jogoId)!;
    if (jogoJaAconteceu(jogo)) return { ...base, ok: false, motivo: "Venda do jogo encerrada" };
    if (!x.tipoIngresso.ativo) return { ...base, ok: false, motivo: "Ingresso inativo no jogo" };
    if (!lote || saldoDoLote(lote, vendidos) <= 0) return { ...base, ok: false, motivo: "Ingresso esgotado no jogo" };
    return { ...base, ok: true, motivo: "Disponível" };
}

export interface JogoNoPacote {
    jogo: JogoDoPacote;
    itens: IngressoDoJogo[];
    disponiveis: IngressoDoJogo[];
    ok: boolean;
    motivo: string;
}

/** Situação de cada jogo dentro do pacote. */
export function jogosNoPacote(E: EstadoDosPacotes, p: Pick<PacoteDoMultieventos, "jogos" | "ingressos">): JogoNoPacote[] {
    const itensDoPacote = p.ingressos.map(ingressoDoJogo).filter((x): x is IngressoDoJogo => !!x);
    return p.jogos.map((jid) => {
        const jogo = jogoDoPacote(jid)!;
        const itens = itensDoPacote.filter((x) => x.jogoId === jid);
        const disponiveis = itens.filter((x) => situacaoDoIngresso(E, x).ok);
        let motivo = "Disponível";
        if (!itens.length) motivo = "Nenhum ingresso deste jogo no pacote";
        else if (jogoJaAconteceu(jogo)) motivo = "Venda do jogo encerrada";
        else if (!disponiveis.length) motivo = itens.every((x) => !x.tipoIngresso.ativo) ? "Ingressos do pacote inativos no jogo" : "Ingressos do pacote esgotados no jogo";
        return { jogo, itens, disponiveis, ok: disponiveis.length > 0, motivo };
    });
}

/** "Todos obrigatórios, seguindo com os restantes" (PMV-07). */
export const segueComRestantes = (p: Pick<PacoteDoMultieventos, "seguirComRestantes" | "maximo" | "jogos">) => p.seguirComRestantes && p.maximo === p.jogos.length;

/** Quantidade efetiva (PMV-08): seguir com os restantes reduz mínimo e máximo aos jogos disponíveis. */
export function limitesEfetivos(E: EstadoDosPacotes, p: PacoteDoMultieventos) {
    const disponiveis = jogosNoPacote(E, p).filter((x) => x.ok).length;
    if (segueComRestantes(p)) return { minimo: Math.min(p.minimo, disponiveis), maximo: disponiveis, disponiveis, reduzido: disponiveis < p.maximo };
    return { minimo: p.minimo, maximo: Math.min(p.maximo, disponiveis), disponiveis, reduzido: false };
}

/* ---------------- Regras: pacote multieventos e aberturas ---------------- */

export const jogosDoMultieventos = (m: Pick<PacoteMultieventos, "jogos">) =>
    m.jogos
        .map(jogoDoPacote)
        .filter((j): j is JogoDoPacote => !!j)
        .sort((a, b) => +new Date(a.data) - +new Date(b.data));
export const primeiroJogo = (m: Pick<PacoteMultieventos, "jogos">) => jogosDoMultieventos(m)[0];
export const ultimoJogo = (m: Pick<PacoteMultieventos, "jogos">) => jogosDoMultieventos(m).at(-1);
export const jogosRestantes = (m: Pick<PacoteMultieventos, "jogos">) => jogosDoMultieventos(m).filter((j) => !jogoJaAconteceu(j)).length;
/** Vigente até o último jogo (PMV-02): sem jogo pela frente, vai para Encerrados. */
export const multieventosEncerrado = (m: PacoteMultieventos) => m.status === "encerrado" || jogosRestantes(m) === 0;

export const aberturaVigente = (a: Pick<AberturaDePacotes, "inicio" | "fim">) => new Date(a.inicio) <= HOJE_DOS_PACOTES && new Date(a.fim) >= HOJE_DOS_PACOTES;
export const estadoDaAbertura = (a: Pick<AberturaDePacotes, "inicio" | "fim">): "vigente" | "agendada" | "encerrada" =>
    aberturaVigente(a) ? "vigente" : new Date(a.inicio) > HOJE_DOS_PACOTES ? "agendada" : "encerrada";

export const multieventosDoPacote = (E: EstadoDosPacotes, p: Pick<PacoteDoMultieventos, "multieventosId">) => E.multieventos.find((m) => m.id === p.multieventosId);
export const pacotesDoMultieventos = (E: EstadoDosPacotes, m: Pick<PacoteMultieventos, "id">) => E.pacotes.filter((p) => p.multieventosId === m.id);
export const aberturasDoPacote = (E: EstadoDosPacotes, p: PacoteDoMultieventos) => {
    const m = multieventosDoPacote(E, p);
    return m ? m.aberturas.filter((a) => pacotesDaAbertura(a).includes(p.id)).map((abertura) => ({ multieventos: m, abertura })) : [];
};

export type SituacaoDoMultieventos = { id: "encerrado" | "rascunho" | "suspenso" | "a-venda" | "sem-abertura-vigente"; rotulo: string; cor: "gray" | "warning" | "success" | "error" };
export function situacaoDoMultieventos(m: PacoteMultieventos): SituacaoDoMultieventos {
    if (multieventosEncerrado(m)) return { id: "encerrado", rotulo: "Encerrado", cor: "gray" };
    if (m.status === "rascunho") return { id: "rascunho", rotulo: "Rascunho", cor: "warning" };
    if (m.status === "suspenso") return { id: "suspenso", rotulo: "Suspenso", cor: "error" };
    const privado = m.status === "privado" ? ", só pelo link" : "";
    return m.aberturas.some(aberturaVigente)
        ? { id: "a-venda", rotulo: `À venda${privado}`, cor: "success" }
        : { id: "sem-abertura-vigente", rotulo: `${STATUS_DO_MULTIEVENTOS[m.status]}, sem abertura vigente`, cor: "warning" };
}

/** O que falta para publicar (PMV-50): pelo menos um pacote ligado e uma abertura de vendas. */
export function faltasParaPublicar(E: EstadoDosPacotes, m: PacoteMultieventos): string[] {
    const faltas: string[] = [];
    if (!pacotesDoMultieventos(E, m).some((p) => p.ativo)) faltas.push("Crie pelo menos um pacote ligado.");
    if (!m.aberturas.length) faltas.push("Crie pelo menos uma abertura de vendas.");
    return faltas;
}

export const publicosDoPacote = (p: Pick<PacoteDoMultieventos, "ingressos">) => [...new Set(p.ingressos.map(ingressoDoJogo).filter(Boolean).map((x) => x!.publico))];
export function rotuloDoPublico(p: Pick<PacoteDoMultieventos, "ingressos">) {
    const ps = publicosDoPacote(p);
    return ps.length === 1 ? PUBLICOS_DO_PACOTE[ps[0]] : ps.length ? "Misto" : "—";
}

/* ---------------- Situação do pacote ---------------- */

export type IdDaSituacao = "encerrado" | "desligado" | "parado" | "sem-abertura" | "agendado" | "a-venda";
export interface SituacaoDoPacote {
    id: IdDaSituacao;
    rotulo: string;
    cor: "gray" | "error" | "warning" | "success";
    motivo: string;
}

/** Situação do pacote com o motivo (PMV-40 a PMV-45). */
export function situacaoDoPacote(E: EstadoDosPacotes, p: PacoteDoMultieventos): SituacaoDoPacote {
    const m = multieventosDoPacote(E, p);
    if (m && multieventosEncerrado(m)) {
        const ultimo = ultimoJogo(m);
        return { id: "encerrado", rotulo: "Encerrado", cor: "gray", motivo: ultimo ? `Último jogo em ${dataLongaDoPacote(ultimo.data)}.` : "" };
    }
    if (!p.ativo) return { id: "desligado", rotulo: "Desligado", cor: "gray", motivo: "Não vende, mesmo numa abertura de vendas." };
    const lim = limitesEfetivos(E, p);
    if (segueComRestantes(p) && lim.disponiveis < (p.minimoRestantes || 1))
        return { id: "parado", rotulo: "Parado", cor: "error", motivo: `Restam ${lim.disponiveis} jogos disponíveis e o pacote para abaixo de ${p.minimoRestantes}.` };
    if (!segueComRestantes(p) && lim.disponiveis < p.minimo)
        return { id: "parado", rotulo: "Parado", cor: "error", motivo: `Só ${lim.disponiveis} de ${p.jogos.length} jogos têm ingresso disponível, e o mínimo do pacote é ${p.minimo}.` };
    const abs = aberturasDoPacote(E, p);
    if (!abs.length) return { id: "sem-abertura", rotulo: "Sem abertura", cor: "warning", motivo: "Ligado, mas ainda não está em nenhuma abertura de vendas." };
    if (!abs.some((x) => aberturaVigente(x.abertura) && multieventosVende(x.multieventos)))
        return { id: "agendado", rotulo: "Agendado", cor: "warning", motivo: "Está numa abertura de vendas que ainda não começou ou já terminou." };
    return { id: "a-venda", rotulo: "À venda", cor: "success", motivo: lim.reduzido ? `Vendendo com os ${lim.disponiveis} jogos restantes.` : "" };
}

/* ---------------- Desconto e preço ---------------- */

/** Faixa de desconto para quem leva `n` ingressos (PMV-09): vale para todos os ingressos da compra. */
export function faixaPara(E: EstadoDosPacotes, p: PacoteDoMultieventos, n: number): FaixaDeDesconto | null {
    if (p.desconto.tipo === "nenhum" || !p.desconto.faixas.length) return null;
    const ordenadas = [...p.desconto.faixas].sort((a, b) => a.aPartirDe - b.aPartirDe);
    // Seguindo com os restantes, levar todos os jogos que sobraram dá a maior faixa.
    if (segueComRestantes(p) && n === limitesEfetivos(E, p).maximo) return ordenadas.at(-1)!;
    return ordenadas.filter((f) => n >= f.aPartirDe).at(-1) ?? null;
}

/** Preço de um ingresso no pacote: % ou R$ sobre o lote vigente, nunca abaixo de zero. */
export function precoNoPacote(preco: number, faixa: Pick<FaixaDeDesconto, "valor"> | null, tipo: TipoDeDesconto) {
    if (!faixa || tipo === "nenhum") return preco;
    return Math.max(0, tipo === "valor" ? preco - faixa.valor : Math.round(preco * (1 - faixa.valor / 100) * 100) / 100);
}

export const rotuloDaFaixa = (tipo: TipoDeDesconto, f: Pick<FaixaDeDesconto, "valor">) => (tipo === "valor" ? `−${brl(f.valor)} por ingresso` : `−${f.valor}%`);

/** Uma linha por faixa ("2+ ingressos −10%"), para tabela e resumo em lista. */
export function faixasDoDesconto(p: Pick<PacoteDoMultieventos, "desconto" | "minimo" | "maximo">): string[] {
    if (p.desconto.tipo === "nenhum" || !p.desconto.faixas.length) return ["Sem desconto"];
    return [...p.desconto.faixas]
        .sort((a, b) => a.aPartirDe - b.aPartirDe)
        .map((f) => (p.minimo === p.maximo ? "" : `${f.aPartirDe}+ ingressos `) + rotuloDaFaixa(p.desconto.tipo, f));
}

export const resumoDoDesconto = (p: Pick<PacoteDoMultieventos, "desconto" | "minimo" | "maximo">) => faixasDoDesconto(p).join(", ");

export const resumoDaQuantidade = (p: Pick<PacoteDoMultieventos, "minimo" | "maximo">) => (p.minimo === p.maximo ? `${p.minimo} jogos` : `de ${p.minimo} a ${p.maximo}`);
export const ingressosEmitidos = (p: PacoteDoMultieventos) => p.vendidos * Math.round((p.minimo + p.maximo) / 2);

/** Receita estimada nos jogos de origem (protótipo: preço médio × vendidos × ingressos médios por compra). */
export function receitaDoPacote(E: EstadoDosPacotes, p: PacoteDoMultieventos) {
    const precos = p.ingressos.map(ingressoDoJogo).filter((x): x is IngressoDoJogo => !!x).map((x) => situacaoDoIngresso(E, x).preco);
    const media = precos.length ? precos.reduce((s, v) => s + v, 0) / precos.length : 0;
    return ingressosEmitidos(p) * precoNoPacote(media, faixaPara(E, p, p.maximo), p.desconto.tipo);
}

/* ---------------- Cadeiras (estoque de cada jogo) ---------------- */

export const FILEIRAS_DO_MAPA = "ABCDEFGH".split("");
export const CADEIRAS_POR_FILEIRA = 14;
function hash(s: string) {
    let h = 2166136261;
    for (const c of s) {
        h ^= c.charCodeAt(0);
        h = Math.imul(h, 16777619) >>> 0;
    }
    h ^= h >>> 13;
    h = Math.imul(h, 0x5bd1e995) >>> 0;
    return (h ^ (h >>> 15)) >>> 0;
}
/** Estado da cadeira num jogo: fixa de sócio (A1 a A4, nunca à venda), vendida ou livre. */
export function estadoDaCadeiraNoJogo(E: EstadoDosPacotes, jogoId: string, setorId: string, cadeira: string): "socio" | "vendida" | "livre" {
    if (/^A[1-4]$/.test(cadeira)) return "socio";
    if ((E.cadeirasVendidas[`${jogoId}|${setorId}`] ?? []).includes(cadeira)) return "vendida";
    return hash(`${jogoId}|${setorId}|${cadeira}`) % 100 < 12 ? "vendida" : "livre";
}

/* ---------------- Ações ---------------- */

const agoraNoPrototipo = () => {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};
const QUEM = "Você";
const idNovo = (prefixo: string) => `${prefixo}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const ordenarJogos = (ids: string[]) => JOGOS_DOS_PACOTES.map((j) => j.id).filter((id) => ids.includes(id));

export type DadosDoMultieventos = Pick<PacoteMultieventos, "nome" | "jogos" | "programasDeMembros" | "limitePorUsuario" | "descricao" | "banner" | "bannerImagem">;

export function criarMultieventos(dados: DadosDoMultieventos): PacoteMultieventos {
    const m: PacoteMultieventos = {
        id: idNovo("v"),
        ...dados,
        jogos: ordenarJogos(dados.jogos),
        ...periodoDosJogos(dados.jogos),
        moeda: "BRL",
        pixel: "",
        status: "rascunho",
        pagamento: { pix: true, cartao: true, parcelas: 6, juros: "organizador" },
        aberturas: [],
        criadoEm: agoraNoPrototipo(),
    };
    gravar({ ...estado, multieventos: [m, ...estado.multieventos] });
    return m;
}

export function salvarInformacoesDoMultieventos(id: string, dados: DadosDoMultieventos) {
    gravar({ ...estado, multieventos: estado.multieventos.map((m) => (m.id === id ? { ...m, ...dados, jogos: ordenarJogos(dados.jogos), ...periodoDosJogos(dados.jogos) } : m)) });
}

/**
 * Troca o status (PMV-55). Privado e Público ligam a venda e só valem sem faltas (PMV-50);
 * devolve o que falta. Rascunho e Suspenso sempre podem.
 */
export function alterarStatusDoMultieventos(id: string, status: Exclude<StatusDoMultieventos, "encerrado">): string[] {
    const m = estado.multieventos.find((x) => x.id === id);
    if (!m) return ["Pacote multieventos não encontrado."];
    const faltas = status === "privado" || status === "publico" ? faltasParaPublicar(estado, m) : [];
    if (!faltas.length) gravar({ ...estado, multieventos: estado.multieventos.map((x) => (x.id === id ? { ...x, status } : x)) });
    return faltas;
}

export function salvarPixelDoMultieventos(id: string, pixel: string) {
    gravar({ ...estado, multieventos: estado.multieventos.map((m) => (m.id === id ? { ...m, pixel } : m)) });
}

export type DadosDoPacote = Pick<PacoteDoMultieventos, "multieventosId" | "nome" | "jogos" | "ingressos" | "minimo" | "maximo" | "seguirComRestantes" | "minimoRestantes" | "desconto">;

export function salvarPacoteDoMultieventos(dados: DadosDoPacote, editarId?: string): PacoteDoMultieventos {
    const jogos = ordenarJogos(dados.jogos);
    if (editarId) {
        let salvo!: PacoteDoMultieventos;
        const pacotes = estado.pacotes.map((p) => {
            if (p.id !== editarId) return p;
            salvo = { ...p, ...dados, jogos, historico: [...p.historico, { quando: agoraNoPrototipo(), quem: QUEM, acao: "Editou o pacote (vale para as próximas compras)" }] };
            return salvo;
        });
        gravar({ ...estado, pacotes });
        return salvo;
    }
    const novo: PacoteDoMultieventos = { id: idNovo("p"), ...dados, jogos, ativo: true, vendidos: 0, historico: [{ quando: agoraNoPrototipo(), quem: QUEM, acao: "Criou o pacote" }] };
    gravar({ ...estado, pacotes: [...estado.pacotes, novo] });
    return novo;
}

export function ligarPacote(id: string, ligado: boolean) {
    gravar({
        ...estado,
        pacotes: estado.pacotes.map((p) =>
            p.id === id
                ? {
                      ...p,
                      ativo: ligado,
                      desligadoEm: ligado ? undefined : HOJE_DOS_PACOTES.toISOString().slice(0, 10),
                      historico: [...p.historico, { quando: agoraNoPrototipo(), quem: QUEM, acao: ligado ? "Ligou o pacote" : "Desligou o pacote" }],
                  }
                : p,
        ),
    });
}

/** Duplica desligado, sem vendas e fora das aberturas (PMV-06). */
export function duplicarPacote(id: string): PacoteDoMultieventos | undefined {
    const p = estado.pacotes.find((x) => x.id === id);
    if (!p) return;
    const copia: PacoteDoMultieventos = {
        ...structuredClone(p),
        id: idNovo("p"),
        nome: `Cópia de ${p.nome}`,
        ativo: false,
        desligadoEm: undefined,
        vendidos: 0,
        historico: [{ quando: agoraNoPrototipo(), quem: QUEM, acao: `Duplicou de "${p.nome}"` }],
    };
    gravar({ ...estado, pacotes: [...estado.pacotes, copia] });
    return copia;
}

export type DadosDaAbertura = Omit<AberturaDePacotes, "id" | "canal">;
export const novoIdDeConfiguracao = () => idNovo("cfg");
export function salvarAberturaDePacotes(multieventosId: string, dados: DadosDaAbertura, editarId?: string) {
    gravar({
        ...estado,
        multieventos: estado.multieventos.map((m) => {
            if (m.id !== multieventosId) return m;
            const aberturas = editarId
                ? m.aberturas.map((a) => (a.id === editarId ? { ...a, ...dados } : a))
                : [...m.aberturas, { id: idNovo("ab"), ...dados, canal: "site" as const }];
            return { ...m, aberturas };
        }),
    });
}

export function excluirAberturaDePacotes(multieventosId: string, aberturaId: string) {
    gravar({ ...estado, multieventos: estado.multieventos.map((m) => (m.id === multieventosId ? { ...m, aberturas: m.aberturas.filter((a) => a.id !== aberturaId) } : m)) });
}

/** Compra de um pacote: um ingresso por jogo sai do lote vigente do jogo de origem; as cadeiras ficam vendidas nos jogos. */
export function registrarCompraDePacote(pacoteId: string, escolhas: Record<string, string>, cadeiras: Record<string, string>) {
    const vendidosPorLote = { ...estado.vendidosPorLote };
    const cadeirasVendidas = { ...estado.cadeirasVendidas };
    Object.entries(escolhas).forEach(([jogoId, ingressoId]) => {
        const x = ingressoDoJogo(ingressoId);
        if (!x) return;
        const lote = situacaoDoIngresso(estado, x).lote;
        vendidosPorLote[lote.id] = (vendidosPorLote[lote.id] ?? 0) + 1;
        const c = cadeiras[x.setorId];
        if (c && setorDoEstadio(x.setorId)?.comCadeira) cadeirasVendidas[`${jogoId}|${x.setorId}`] = [...(cadeirasVendidas[`${jogoId}|${x.setorId}`] ?? []), c];
    });
    gravar({ ...estado, vendidosPorLote, cadeirasVendidas, pacotes: estado.pacotes.map((p) => (p.id === pacoteId ? { ...p, vendidos: p.vendidos + 1 } : p)) });
}
