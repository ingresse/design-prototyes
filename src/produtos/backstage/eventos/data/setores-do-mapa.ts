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
