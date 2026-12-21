/**
 * Setores de exemplo dos mapas de assentos da organização, para o mapa por sessão (21/12/2026, pedido do Victor:
 * "mapa de assento marcado por sessão, onde posso editar o mapa para bloquear setores em sessões específicas").
 * Os mapas do protótipo só têm nome e total de assentos; os setores são inventados para a demonstração.
 */
export interface SetorDoMapa {
    id: string;
    nome: string;
    assentos: number;
}

const SETORES: Record<string, SetorDoMapa[]> = {
    "mapa-arena-exemplo": [
        { id: "pista", nome: "Pista", assentos: 6000 },
        { id: "pista-premium", nome: "Pista premium", assentos: 2000 },
        { id: "camarote-a", nome: "Camarote A", assentos: 900 },
        { id: "camarote-b", nome: "Camarote B", assentos: 900 },
        { id: "arquibancada-norte", nome: "Arquibancada norte", assentos: 1300 },
        { id: "arquibancada-sul", nome: "Arquibancada sul", assentos: 1300 },
        { id: "pcd", nome: "Área PCD", assentos: 80 },
    ],
    "mapa-teatro-exemplo": [
        { id: "plateia", nome: "Plateia", assentos: 420 },
        { id: "plateia-superior", nome: "Plateia superior", assentos: 220 },
        { id: "frisas", nome: "Frisas", assentos: 60 },
        { id: "camarotes", nome: "Camarotes", assentos: 80 },
        { id: "balcao", nome: "Balcão", assentos: 80 },
    ],
    "mapa-estadio-exemplo": [
        { id: "norte", nome: "Setor norte", assentos: 10500 },
        { id: "sul", nome: "Setor sul", assentos: 10500 },
        { id: "leste", nome: "Setor leste", assentos: 9800 },
        { id: "oeste", nome: "Setor oeste", assentos: 9800 },
        { id: "visitante", nome: "Visitante", assentos: 1200 },
        { id: "camarotes", nome: "Camarotes", assentos: 500 },
    ],
};

export const setoresDoMapa = (mapaId: string): SetorDoMapa[] =>
    SETORES[mapaId] ?? [
        { id: "setor-a", nome: "Setor A", assentos: 500 },
        { id: "setor-b", nome: "Setor B", assentos: 500 },
        { id: "setor-c", nome: "Setor C", assentos: 300 },
    ];

/*
 * Assentos de exemplo (21/12/2026, pedido do Victor: "além de bloquear setor, permita bloquear assento também").
 * Um setor de verdade tem milhares de lugares; o placeholder mostra poucas filas de 12, só para o teste do bloqueio.
 * O bloqueio de um assento é guardado junto com os dos setores, como "setor:fila+número" (ex.: "pista:A3").
 */
export const POR_FILA = 12;
export const filasDoSetor = (setor: SetorDoMapa): string[] => "ABCDEF".slice(0, setor.assentos < 200 ? 3 : 6).split("");
export const idDoAssento = (setorId: string, fila: string, numero: number) => `${setorId}:${fila}${numero}`;
export const assentosBloqueadosNoSetor = (setorId: string, bloqueados: string[]) => bloqueados.filter((id) => id.startsWith(`${setorId}:`)).length;

/** "Todos os setores", ou o que está fora de venda: "1 setor e 3 assentos bloqueados". */
export function resumoDosBloqueios(mapaId: string, bloqueados: string[]): string {
    const setores = setoresDoMapa(mapaId);
    const inteiros = setores.filter((s) => bloqueados.includes(s.id));
    const assentos = setores.filter((s) => !bloqueados.includes(s.id)).reduce((n, s) => n + assentosBloqueadosNoSetor(s.id, bloqueados), 0);
    if (!inteiros.length && !assentos) return "Todos os setores";
    const partes = [
        inteiros.length && `${inteiros.length} ${inteiros.length === 1 ? "setor" : "setores"}`,
        assentos && `${assentos} ${assentos === 1 ? "assento" : "assentos"}`,
    ].filter(Boolean);
    return `${partes.join(" e ")} ${inteiros.length + assentos === 1 ? "bloqueado" : "bloqueados"}`;
}

/** "Camarote B inteiro, 3 assentos da Pista". */
export function detalheDosBloqueios(mapaId: string, bloqueados: string[]): string {
    return setoresDoMapa(mapaId)
        .map((s) => {
            if (bloqueados.includes(s.id)) return `${s.nome} inteiro`;
            const n = assentosBloqueadosNoSetor(s.id, bloqueados);
            return n ? `${n} ${n === 1 ? "assento" : "assentos"} de ${s.nome}` : "";
        })
        .filter(Boolean)
        .join(", ");
}
