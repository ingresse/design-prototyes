/**
 * Histórico de atividades do Controle de entrada (PROPOSTA, 16/12/2026). Tudo fictício: a disponibilidade dos logs
 * de busca e de validação ainda vai ser confirmada com engenharia.
 *
 * Dois tipos de registro, que a tela separa:
 * - **Busca**: fica no titular (CPF). Buscar por nome ou CPF não quer dizer que um ingresso específico foi aberto,
 *   principalmente quando a pessoa tem vários. A busca pelo código é a única que aponta um ingresso.
 * - **Validação** (e desfazer, e transferência enviada): fica no ingresso.
 */
import { useSyncExternalStore } from "react";
import { normalizar, type CanalValidacao, type IngressoEntrada } from "./ingressos-entrada";

export type TipoAtividade =
    | "busca-cpf"
    | "busca-nome"
    | "busca-codigo"
    | "validacao-backstage"
    | "validacao-app"
    | "validacao-catraca"
    | "validacao-desfeita"
    | "transferencia-enviada";

export type CanalAtividade = CanalValidacao;

export interface Atividade {
    id: string;
    tipo: TipoAtividade;
    /** ISO. */
    em: string;
    /** Quem fez: operador, ponto de entrada ("Catraca 3, Portão Norte") ou o próprio titular (transferência). */
    por?: string;
    canal?: CanalAtividade;
    /** CPF do titular: liga as buscas por nome e CPF a todos os ingressos da pessoa. */
    documento: string;
    /** Ingresso do registro (código, validação, transferência). Busca por nome ou CPF não tem. */
    ingressoId?: string;
    /** Termo buscado, como foi digitado. */
    termo?: string;
    /** Quantos ingressos desta pessoa a busca encontrou. */
    encontrados?: number;
    /** Transferência: para quem foi. */
    para?: string;
}

export const ehBusca = (t: TipoAtividade) => t.startsWith("busca");
export const ehValidacao = (t: TipoAtividade) => t.startsWith("validacao");

const MIN = 60_000;
const haMin = (m: number) => new Date(Date.now() - m * MIN).toISOString();

/** Ingressos curados (data/entrada-v2.ts `CURADOS`): `${eventoId}-c${sufixo}`. */
const RENATA = { doc: "135.884.207-42" };
const GABRIEL = { doc: "248.551.930-17", ing: "48213-c920" };
const CAMILA = { doc: "391.076.215-88", ing: "52110-c921" };
const THIAGO = { doc: "507.623.418-09", ing: "48213-c922" };
const PAULO = { doc: "684.209.531-76", hoje: "52110-c923", amanha: "48230-c924", natal: "53020-c925" };
const OTAVIO = { doc: "406.118.392-70", ing: "51027-c905" };

/** Casos para testar a investigação. Os outros ingressos só têm o registro da validação, quando há. */
function curados(): Atividade[] {
    let n = 0;
    const a = (x: Omit<Atividade, "id">): Atividade => ({ id: `cur-${n++}`, ...x });
    return [
        // Validado pelo app.
        a({ tipo: "busca-codigo", em: haMin(32), por: "Carla (Portão 1)", canal: "app", documento: OTAVIO.doc, ingressoId: OTAVIO.ing, termo: "0551027482905", encontrados: 1 }),
        a({ tipo: "validacao-app", em: haMin(30), por: "Carla (Portão 1)", canal: "app", documento: OTAVIO.doc, ingressoId: OTAVIO.ing }),
        // Validado manualmente no Backstage, depois de buscar pelo CPF.
        a({ tipo: "busca-cpf", em: haMin(42), por: "Júlia (Suporte)", canal: "backstage", documento: GABRIEL.doc, termo: GABRIEL.doc, encontrados: 1 }),
        a({ tipo: "validacao-backstage", em: haMin(40), por: "Júlia (Suporte)", canal: "backstage", documento: GABRIEL.doc, ingressoId: GABRIEL.ing }),
        // Catraca validou, o suporte desfez e a portaria buscou de novo pelo nome: o ingresso volta a valer.
        a({ tipo: "validacao-catraca", em: haMin(95), por: "Catraca 3, Portão Norte", canal: "catraca", documento: CAMILA.doc, ingressoId: CAMILA.ing }),
        a({ tipo: "busca-nome", em: haMin(78), por: "Rafael (Portão 2)", canal: "app", documento: CAMILA.doc, termo: "Camila Brandão", encontrados: 1 }),
        a({ tipo: "validacao-desfeita", em: haMin(74), por: "Júlia (Suporte)", canal: "backstage", documento: CAMILA.doc, ingressoId: CAMILA.ing }),
        a({ tipo: "busca-cpf", em: haMin(12), por: "Carla (Portão 1)", canal: "backstage", documento: CAMILA.doc, termo: "39107621588", encontrados: 1 }),
        // Transferência pendente: o titular enviou e a portaria procurou por ele.
        a({ tipo: "transferencia-enviada", em: haMin(190), por: "Thiago Moura", canal: "app", documento: THIAGO.doc, ingressoId: THIAGO.ing, para: "Bruna Távora (bruna.tavora@email.com)" }),
        a({ tipo: "busca-nome", em: haMin(9), por: "Rafael (Portão 2)", canal: "app", documento: THIAGO.doc, termo: "thiago moura", encontrados: 1 }),
        a({ tipo: "busca-cpf", em: haMin(6), por: "Júlia (Suporte)", canal: "backstage", documento: THIAGO.doc, termo: THIAGO.doc, encontrados: 1 }),
        // Titular com três ingressos (dias diferentes) e buscas de três operadores.
        a({ tipo: "busca-cpf", em: haMin(55), por: "Carla (Portão 1)", canal: "app", documento: PAULO.doc, termo: "684.209.531-76", encontrados: 3 }),
        a({ tipo: "busca-nome", em: haMin(28), por: "Rafael (Portão 2)", canal: "app", documento: PAULO.doc, termo: "Paulo Rezende", encontrados: 3 }),
        a({ tipo: "busca-nome", em: haMin(15), por: "Júlia (Suporte)", canal: "backstage", documento: PAULO.doc, termo: "rezende", encontrados: 3 }),
        a({ tipo: "busca-codigo", em: haMin(4), por: "Carla (Portão 1)", canal: "backstage", documento: PAULO.doc, ingressoId: PAULO.hoje, termo: "0552110482923", encontrados: 1 }),
    ];
}

/** Atalhos de cenário (painel Shift+D). Renata não tem nenhum registro: estado vazio do histórico. */
export const CASOS_HISTORICO = { RENATA, GABRIEL, CAMILA, THIAGO, PAULO, OTAVIO };

/* ------------------------------ Store ------------------------------ */

let registros: Atividade[] = curados();
let versao = 0;
const ouvintes = new Set<() => void>();
const avisar = () => {
    versao++;
    ouvintes.forEach((o) => o());
};

export function registrar(x: Omit<Atividade, "id" | "em"> & { em?: string }) {
    registros = [...registros, { id: `ses-${versao}-${registros.length}`, em: new Date().toISOString(), ...x }];
    avisar();
}

/** Volta ao estado inicial, junto com os ingressos (CEV3-09). */
export function reiniciarHistorico() {
    registros = curados();
    avisar();
}

export function useVersaoHistorico() {
    return useSyncExternalStore(
        (o) => {
            ouvintes.add(o);
            return () => ouvintes.delete(o);
        },
        () => versao,
    );
}

/** Tipo da busca pelo termo: código (começa com 05 e só tem dígitos), CPF (11 dígitos) ou nome. */
export function tipoDaBusca(termo: string, ingresso: IngressoEntrada): TipoAtividade {
    const q = normalizar(termo);
    if (q.length >= 6 && normalizar(ingresso.codigo).includes(q)) return "busca-codigo";
    if (/^\d+$/.test(q)) return "busca-cpf";
    return "busca-nome";
}

/**
 * Registros de um ingresso, do mais recente para o mais antigo: os do próprio ingresso, as buscas pela pessoa
 * (nome e CPF, ligadas pelo CPF) e, se não houver registro da validação atual (ingressos gerados), um sintético.
 */
export function historicoDoIngresso(ingresso: IngressoEntrada): Atividade[] {
    const lista = registros.filter((r) => r.ingressoId === ingresso.id || (!r.ingressoId && r.documento === ingresso.documento));
    const v = ingresso.validacao;
    if (v && !lista.some((r) => ehValidacao(r.tipo) && r.tipo !== "validacao-desfeita" && r.ingressoId === ingresso.id)) {
        lista.push({ id: `val-${ingresso.id}`, tipo: `validacao-${v.canal}`, em: v.em, por: v.por, canal: v.canal, documento: ingresso.documento, ingressoId: ingresso.id });
    }
    return lista.sort((a, b) => b.em.localeCompare(a.em));
}
