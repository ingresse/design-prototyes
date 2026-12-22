import { useSyncExternalStore } from "react";

/* Anotações da linha do tempo de vendas (BAS-55). Ficam no navegador: o protótipo não tem servidor para elas. */

export const MOTIVOS = ["Virada de lote", "Divulgação de lineup", "Publicação de influenciador", "Investimento em mídia", "Outro"] as const;

export interface Anotacao {
    id: string;
    /** De quem é: `org:<id>` (produtora) ou `equipe:<id do comissário>`. Um não vê a anotação do outro. */
    escopo: string;
    /** Sem evento: vale para todos os eventos. */
    eventoId?: string;
    /** Dia, em AAAA-MM-DD. */
    data: string;
    motivo: string;
    texto: string;
    /** Material de divulgação que explica o dia (MAT-13). */
    materialId?: string;
}

const CHAVE = "plataforma:anotacoes-vendas:v1";
const ouvintes = new Set<() => void>();
let bruto: string | null | undefined;
let lista: Anotacao[] = [];

const ler = () => {
    const atual = window.localStorage.getItem(CHAVE);
    if (atual !== bruto) {
        bruto = atual;
        try {
            lista = JSON.parse(atual ?? "[]");
        } catch {
            lista = [];
        }
    }
    return lista;
};

const gravar = (nova: Anotacao[]) => {
    window.localStorage.setItem(CHAVE, JSON.stringify(nova));
    ouvintes.forEach((o) => o());
};

export const salvarAnotacao = (a: Anotacao) => gravar([...ler().filter((x) => x.id !== a.id), a]);
export const apagarAnotacao = (id: string) => gravar(ler().filter((x) => x.id !== id));

export const useAnotacoes = () =>
    useSyncExternalStore(
        (fn) => {
            ouvintes.add(fn);
            window.addEventListener("storage", fn);
            return () => {
                ouvintes.delete(fn);
                window.removeEventListener("storage", fn);
            };
        },
        ler,
        () => lista,
    );
