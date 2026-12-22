import { useSyncExternalStore } from "react";

/*
 * Estoque e pedidos do concierge (mesas e camarotes), num lugar só: a venda assistida e a compra
 * pelo mapa leem e gravam aqui (CNC-01).
 *
 * A plataforma ainda não tem este dado, então ele fica no navegador (localStorage), nunca no banco
 * compartilhado. Vale entre abas do mesmo navegador. Nomes e valores são fictícios.
 *
 * O mapa de assentos próprio segura um espaço por 15 minutos, no máximo 2 horas. A reserva de dias,
 * o sinal, o saldo e a divisão são regra do concierge (CNC-10).
 */

export type TipoDeEspaco = "mesa" | "camarote";

export interface Noite {
    id: string;
    rotulo: string;
    data: string;
}

/** Preço e condições de um espaço numa noite. */
export interface Condicao {
    preco: number;
    sinal: number;
    /** Dias antes da noite em que o saldo vence. */
    saldoDiasAntes: number;
    aVenda: boolean;
}

export interface Espaco {
    id: string;
    nome: string;
    tipo: TipoDeEspaco;
    setor: string;
    capacidade: number;
    inclui: string;
    /** Posição no desenho do mapa (viewBox 360 × 400). */
    x: number;
    y: number;
    condicoes: Record<string, Condicao>;
}

export type Meio = "pix" | "cartao" | "por-fora";

export interface Cota {
    id: string;
    valor: number;
    /** Nome de quem paga ou entra nesta parte. */
    nome: string;
    paga: boolean;
    meio?: Meio;
    observacao?: string;
    pagaEm?: string;
}

export interface Pedido {
    id: string;
    noiteId: string;
    espacoId: string;
    caminho: "assistida" | "mapa";
    criadoEm: string;
    /** A reserva e as cotas dividem o mesmo prazo (CNC-12). */
    prazo: string;
    titular: { nome: string; celular: string };
    vendedor: { tipo: "equipe" | "intermediario" | "nenhum"; nome: string };
    desconto: { valor: number; autorizadoPor: string; motivo: string } | null;
    comissaoPct: number;
    comissaoPagaEm: string | null;
    total: number;
    sinal: number;
    cotas: Cota[];
    cancelado: boolean;
    checkIn: boolean;
    pulseiras: number;
}

interface Hold {
    noiteId: string;
    espacoId: string;
    ate: string;
    dono: string;
}

interface Estado {
    espacos: Espaco[];
    pedidos: Pedido[];
    holds: Hold[];
}

export const EVENTO_DEMO = {
    nome: "Festival de Verão (exemplo)",
    local: "Arena Exemplo",
};

export const NOITES: Noite[] = [
    { id: "n1", rotulo: "Sex, 15 jan", data: "2027-01-15T22:00:00" },
    { id: "n2", rotulo: "Sáb, 16 jan", data: "2027-01-16T22:00:00" },
];

export const MINUTOS_DE_HOLD = 15;

export const VENDEDORES = [
    { tipo: "equipe" as const, nome: "Vendas 1 (equipe)", comissaoPct: 3 },
    { tipo: "equipe" as const, nome: "Vendas 2 (equipe)", comissaoPct: 3 },
    { tipo: "intermediario" as const, nome: "Hotel Exemplo", comissaoPct: 10 },
    { tipo: "intermediario" as const, nome: "Agência Exemplo", comissaoPct: 8 },
];

const HORA = 3_600_000;
const daqui = (horas: number) => new Date(Date.now() + horas * HORA).toISOString();

function criarEspacos(): Espaco[] {
    const condicoes = (preco: number, sinal: number): Record<string, Condicao> => ({
        n1: { preco, sinal, saldoDiasAntes: 7, aVenda: true },
        n2: {
            preco: Math.round(preco * 1.2),
            sinal: Math.round(sinal * 1.2),
            saldoDiasAntes: 7,
            aVenda: true,
        },
    });
    const camarotes: Espaco[] = [
        [20, 70],
        [20, 160],
        [20, 250],
        [290, 70],
        [290, 160],
        [290, 250],
    ].map(([x, y], i) => ({
        id: `c${i + 1}`,
        nome: `Camarote ${i + 1}`,
        tipo: "camarote",
        setor: i < 3 ? "Lateral esquerda" : "Lateral direita",
        capacidade: i % 3 === 0 ? 12 : 10,
        inclui: "Entrada para todo o grupo, bar exclusivo e um atendente",
        x,
        y,
        condicoes: condicoes(i % 3 === 0 ? 720000 : 600000, i % 3 === 0 ? 216000 : 180000),
    }));
    const mesas: Espaco[] = Array.from({ length: 12 }, (_, i) => {
        const fila = Math.floor(i / 4);
        const perto = fila === 0;
        return {
            id: `m${i + 1}`,
            nome: `Mesa ${i + 1}`,
            tipo: "mesa",
            setor: perto ? "Frente do palco" : "Salão",
            capacidade: perto ? 6 : 4,
            inclui: perto ? "Entrada para todo o grupo, mesa reservada e um balde de bebidas" : "Entrada para todo o grupo e mesa reservada",
            x: 105 + (i % 4) * 50,
            y: 110 + fila * 80,
            condicoes: condicoes(perto ? 240000 : 160000, perto ? 60000 : 40000),
        };
    });
    return [...camarotes, ...mesas];
}

function pedidoDeExemplo(p: Partial<Pedido> & Pick<Pedido, "id" | "espacoId" | "total" | "sinal" | "cotas" | "titular">): Pedido {
    return {
        noiteId: "n1",
        caminho: "assistida",
        criadoEm: daqui(-72),
        prazo: daqui(48),
        vendedor: { tipo: "equipe", nome: "Vendas 1 (equipe)" },
        desconto: null,
        comissaoPct: 3,
        comissaoPagaEm: null,
        cancelado: false,
        checkIn: false,
        pulseiras: 0,
        ...p,
    };
}

function estadoInicial(): Estado {
    const paga = (id: string, valor: number, nome: string, meio: Meio = "pix"): Cota => ({ id, valor, nome, meio, paga: true, pagaEm: daqui(-48) });
    const aberta = (id: string, valor: number, nome = ""): Cota => ({
        id,
        valor,
        nome,
        paga: false,
    });
    return {
        espacos: criarEspacos(),
        holds: [],
        pedidos: [
            pedidoDeExemplo({
                id: "p-1001",
                espacoId: "c1",
                total: 720000,
                sinal: 216000,
                titular: { nome: "Cliente Exemplo A", celular: "(00) 90000-0001" },
                vendedor: { tipo: "intermediario", nome: "Hotel Exemplo" },
                comissaoPct: 10,
                cotas: [paga("q1", 360000, "Cliente Exemplo A"), paga("q2", 360000, "Convidado 1", "por-fora")],
            }),
            pedidoDeExemplo({
                id: "p-1002",
                espacoId: "c4",
                total: 660000,
                sinal: 216000,
                titular: { nome: "Cliente Exemplo B", celular: "(00) 90000-0002" },
                desconto: {
                    valor: 60000,
                    autorizadoPor: "Gerência (exemplo)",
                    motivo: "Cliente recorrente",
                },
                cotas: [paga("q1", 220000, "Cliente Exemplo B"), aberta("q2", 220000), aberta("q3", 220000)],
            }),
            pedidoDeExemplo({
                id: "p-1003",
                espacoId: "m2",
                total: 240000,
                sinal: 60000,
                titular: { nome: "Cliente Exemplo C", celular: "(00) 90000-0003" },
                prazo: daqui(20),
                vendedor: { tipo: "intermediario", nome: "Agência Exemplo" },
                comissaoPct: 8,
                cotas: [aberta("q1", 60000, "Cliente Exemplo C"), aberta("q2", 180000, "Cliente Exemplo C")],
            }),
            pedidoDeExemplo({
                id: "p-1004",
                espacoId: "m7",
                total: 160000,
                sinal: 40000,
                caminho: "mapa",
                titular: { nome: "Cliente Exemplo D", celular: "(00) 90000-0004" },
                vendedor: { tipo: "nenhum", nome: "Compra pelo mapa" },
                comissaoPct: 0,
                prazo: daqui(-3),
                cotas: [paga("q1", 40000, "Cliente Exemplo D"), aberta("q2", 120000, "Cliente Exemplo D")],
            }),
        ],
    };
}

/* ------------------------------------------------------------------ store */

const CHAVE = "concierge-prototipo:v1";
const ouvintes = new Set<() => void>();
let memoria: Estado | null = null;

function ler(): Estado {
    if (memoria) return memoria;
    try {
        const salvo = localStorage.getItem(CHAVE);
        memoria = salvo ? (JSON.parse(salvo) as Estado) : estadoInicial();
    } catch {
        memoria = estadoInicial();
    }
    return memoria;
}

function gravar(estado: Estado) {
    memoria = estado;
    try {
        localStorage.setItem(CHAVE, JSON.stringify(estado));
    } catch {
        // Sem armazenamento (modo restrito): vale só nesta aba.
    }
    ouvintes.forEach((o) => o());
}

window.addEventListener("storage", (e) => {
    if (e.key !== CHAVE) return;
    memoria = null;
    ouvintes.forEach((o) => o());
});

const assinar = (o: () => void) => {
    ouvintes.add(o);
    return () => {
        ouvintes.delete(o);
    };
};

export function useConcierge() {
    return useSyncExternalStore(assinar, ler);
}

export const restaurar = () => gravar(estadoInicial());

/* ------------------------------------------------------------- derivados */

export type SituacaoDoPedido = "aguardando" | "parcial" | "quitado" | "vencido" | "expirado" | "cancelado";

export const recebido = (p: Pedido) => p.cotas.filter((c) => c.paga).reduce((s, c) => s + c.valor, 0);
export const falta = (p: Pedido) => Math.max(0, p.total - recebido(p));
export const comissao = (p: Pedido) => Math.round((recebido(p) * p.comissaoPct) / 100);

export function situacaoDoPedido(p: Pedido, agora = Date.now()): SituacaoDoPedido {
    if (p.cancelado) return "cancelado";
    if (recebido(p) >= p.total) return "quitado";
    // Com dinheiro recebido, o espaço não volta à venda sozinho (CNC-11).
    if (Date.parse(p.prazo) < agora) return recebido(p) > 0 ? "vencido" : "expirado";
    return recebido(p) > 0 ? "parcial" : "aguardando";
}

export const ocupaEspaco = (p: Pedido) => !["cancelado", "expirado"].includes(situacaoDoPedido(p));

export const pedidoDoEspaco = (e: Estado, noiteId: string, espacoId: string) =>
    e.pedidos.find((p) => p.noiteId === noiteId && p.espacoId === espacoId && ocupaEspaco(p));

export type SituacaoDoEspaco = "livre" | "reservado" | "vendido" | "fora";

export function situacaoDoEspaco(e: Estado, noiteId: string, espaco: Espaco, meuHold?: string): SituacaoDoEspaco {
    const pedido = pedidoDoEspaco(e, noiteId, espaco.id);
    if (pedido) return situacaoDoPedido(pedido) === "quitado" ? "vendido" : "reservado";
    const hold = e.holds.find((h) => h.noiteId === noiteId && h.espacoId === espaco.id && Date.parse(h.ate) > Date.now());
    if (hold && hold.dono !== meuHold) return "reservado";
    return espaco.condicoes[noiteId].aVenda ? "livre" : "fora";
}

/** Divide um valor em partes iguais, em centavos; a primeira fica com a sobra. */
export function dividir(valor: number, partes: number) {
    const base = Math.floor(valor / partes);
    return Array.from({ length: partes }, (_, i) => (i === 0 ? valor - base * (partes - 1) : base));
}

/* ----------------------------------------------------------------- ações */

const atualizarPedido = (id: string, muda: (p: Pedido) => Pedido) => {
    const e = ler();
    gravar({ ...e, pedidos: e.pedidos.map((p) => (p.id === id ? muda(p) : p)) });
};

/** Segura o espaço durante o checkout do mapa. `false`: outra pessoa chegou antes. */
export function segurar(noiteId: string, espacoId: string, dono: string): string | false {
    const e = ler();
    const espaco = e.espacos.find((x) => x.id === espacoId)!;
    if (situacaoDoEspaco(e, noiteId, espaco, dono) !== "livre") return false;
    const ate = new Date(Date.now() + MINUTOS_DE_HOLD * 60_000).toISOString();
    gravar({
        ...e,
        holds: [...e.holds.filter((h) => h.dono !== dono), { noiteId, espacoId, ate, dono }],
    });
    return ate;
}

export function soltar(dono: string) {
    const e = ler();
    gravar({ ...e, holds: e.holds.filter((h) => h.dono !== dono) });
}

export interface NovoPedido {
    noiteId: string;
    espacoId: string;
    caminho: Pedido["caminho"];
    titular: Pedido["titular"];
    vendedor: Pedido["vendedor"];
    desconto: Pedido["desconto"];
    comissaoPct: number;
    prazo: string;
    cotas: Cota[];
}

/** Cria a reserva ou a compra. `null`: o espaço deixou de estar livre (CNC-02). */
export function criarPedido(novo: NovoPedido, dono?: string): string | null {
    const e = ler();
    const espaco = e.espacos.find((x) => x.id === novo.espacoId)!;
    if (situacaoDoEspaco(e, novo.noiteId, espaco, dono) !== "livre") return null;
    const condicao = espaco.condicoes[novo.noiteId];
    const id = `p-${1001 + e.pedidos.length}`;
    const pedido: Pedido = {
        ...novo,
        id,
        criadoEm: new Date().toISOString(),
        total: condicao.preco - (novo.desconto?.valor ?? 0),
        sinal: condicao.sinal,
        comissaoPagaEm: null,
        cancelado: false,
        checkIn: false,
        pulseiras: 0,
    };
    gravar({
        ...e,
        pedidos: [...e.pedidos, pedido],
        holds: e.holds.filter((h) => h.dono !== dono),
    });
    return id;
}

export function pagarCota(pedidoId: string, cotaId: string, meio: Meio, extra: { nome?: string; observacao?: string } = {}) {
    atualizarPedido(pedidoId, (p) => ({
        ...p,
        cotas: p.cotas.map((c) =>
            c.id === cotaId && !c.paga
                ? {
                      ...c,
                      paga: true,
                      meio,
                      pagaEm: new Date().toISOString(),
                      nome: extra.nome ?? c.nome,
                      observacao: extra.observacao,
                  }
                : c,
        ),
    }));
    avancarPrazo(pedidoId);
}

/** Com o sinal recebido, o prazo do pedido passa a ser o do saldo daquela noite (CNC-13). */
function avancarPrazo(pedidoId: string) {
    const e = ler();
    const pedido = e.pedidos.find((p) => p.id === pedidoId);
    if (!pedido || recebido(pedido) < pedido.sinal) return;
    const noite = NOITES.find((n) => n.id === pedido.noiteId)!;
    const espaco = e.espacos.find((x) => x.id === pedido.espacoId)!;
    const saldo = Date.parse(noite.data) - espaco.condicoes[pedido.noiteId].saldoDiasAntes * 24 * HORA;
    if (saldo > Date.parse(pedido.prazo))
        atualizarPedido(pedidoId, (p) => ({
            ...p,
            prazo: new Date(saldo).toISOString(),
        }));
}

/** Redivide o que falta em partes iguais; o que já foi pago não muda. */
export function redividir(pedidoId: string, partes: number) {
    atualizarPedido(pedidoId, (p) => {
        const pagas = p.cotas.filter((c) => c.paga);
        const resto = p.total - pagas.reduce((s, c) => s + c.valor, 0);
        const marca = Date.now().toString(36);
        const novas = dividir(resto, partes).map((valor, i) => ({
            id: `q${marca}${i}`,
            valor,
            nome: "",
            paga: false,
        }));
        return { ...p, cotas: [...pagas, ...novas] };
    });
}

export const estenderPrazo = (pedidoId: string, horas: number) =>
    atualizarPedido(pedidoId, (p) => ({
        ...p,
        prazo: new Date(Math.max(Date.now(), Date.parse(p.prazo)) + horas * HORA).toISOString(),
    }));

export const cancelarPedido = (pedidoId: string) => atualizarPedido(pedidoId, (p) => ({ ...p, cancelado: true }));

export const pagarComissao = (pedidoId: string) =>
    atualizarPedido(pedidoId, (p) => ({
        ...p,
        comissaoPagaEm: new Date().toISOString(),
    }));

export const fazerCheckIn = (pedidoId: string, valor: boolean) => atualizarPedido(pedidoId, (p) => ({ ...p, checkIn: valor }));

export const entregarPulseiras = (pedidoId: string, quantidade: number) => atualizarPedido(pedidoId, (p) => ({ ...p, pulseiras: quantidade }));

export function salvarEspaco(espaco: Espaco) {
    const e = ler();
    gravar({
        ...e,
        espacos: e.espacos.map((x) => (x.id === espaco.id ? espaco : x)),
    });
}

/** Ferramenta do teste: outra pessoa leva o espaço agora. */
export function simularOutraPessoa(noiteId: string, espacoId: string) {
    const e = ler();
    const ate = new Date(Date.now() + MINUTOS_DE_HOLD * 60_000).toISOString();
    gravar({
        ...e,
        holds: [...e.holds.filter((h) => !(h.noiteId === noiteId && h.espacoId === espacoId)), { noiteId, espacoId, ate, dono: "outra-pessoa" }],
    });
}
