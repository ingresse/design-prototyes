/**
 * Planilha da importação em lote: o modelo (gerado em .xlsx de verdade), as planilhas de exemplo
 * com erros e a leitura + validação do arquivo enviado. Nada aqui chama serviço; a validação roda
 * no navegador para o experimento, e as regras de verdade dependem da engenharia (ver rules.md).
 */

import * as XLSX from "xlsx";
import { brl, chaveSessao, type Grupo, type Ingresso, type Sessao } from "./estrutura";

/* ------------------------------ Modelo ------------------------------ */
/* O modelo segue o formato que a operação já usa (abas Sessões, Grupos e Ingressos, nessa ordem;
   lotes repetidos lado a lado, sem número). Só as colunas de estrutura entram; as demais são ignoradas. */

export const ABAS = ["Sessões", "Grupos", "Ingressos"] as const;
export type Aba = (typeof ABAS)[number] | "Arquivo";

/** Só o que monta a estrutura: o grupo do ingresso e o nome dele, mais os lotes. Regras de venda ficam fora. */
const COLUNAS_INGRESSO = ["Nome do Grupo", "Nome do Ingresso"] as const;
const CAMPOS_LOTE = ["Nome do lote", "Estoque", "Valor", "Data limite"] as const;
type CampoLote = (typeof CAMPOS_LOTE)[number];

/** Outros nomes que aparecem nas planilhas para a mesma coluna. Reconhecidos sem erro. */
const SINONIMOS: Record<string, string[]> = {
    "Nome do Grupo": ["grupo"],
    "Nome do Ingresso": ["ingresso"],
    "Nome do grupo": ["grupo"],
};
/** Nomes "quase certos": a coluna é lida, mas a pessoa é avisada do nome esperado. */
const APELIDOS: Record<string, string[]> = {
    "Nome do Grupo": ["grupos", "setor", "nome do setor", "group"],
    "Nome do Ingresso": ["nome", "ticket", "nome ingresso", "tipo de ingresso"],
    "Nome do grupo": ["nome", "setor", "nome do setor"],
    Data: ["dia", "date"],
};

export const NOME_MODELO = "modelo-ingressos-por-planilha.xlsx";

const SESSOES_BASE = [
    ["Data", "Sessão 1", "Sessão 2", "Sessão 3"],
    ["18/12/2026", "10:00", "11:30", "15:00"],
];
const SETORES = ["Arquibancada", "Cadeira Inferior"];
const GRUPOS_BASE = [["Nome do grupo"], ...[1, 2, 3].flatMap((s) => SETORES.map((g) => [`Sessão ${s} - ${g}`]))];

const cabecalhoIngressos = (lotes = 2) => [
    ...COLUNAS_INGRESSO,
    ...Array.from({ length: lotes }, () => ["Nome do lote", "Estoque", "Valor", "Data limite (Opcional)"]).flat(),
];

const PRECOS: Record<string, [number, number, number]> = {
    "Arquibancada|Inteira": [500, 80, 100],
    "Arquibancada|Meia-entrada": [300, 40, 50],
    "Cadeira Inferior|Inteira": [400, 120, 150],
    "Cadeira Inferior|Meia-entrada": [200, 60, 75],
};
const INGRESSOS_BASE: (string | number)[][] = [
    cabecalhoIngressos(),
    ...[1, 2, 3].flatMap((s) =>
        SETORES.flatMap((g) =>
            ["Inteira", "Meia-entrada"].map((i) => {
                const [estoque, v1, v2] = PRECOS[`${g}|${i}`];
                return [`Sessão ${s} - ${g}`, i, "Lote 1", estoque, v1, "10/12/2026 23:59", "Lote 2", estoque, v2, ""];
            }),
        ),
    ),
];

const LEIA_ANTES = [
    ["Como preencher"],
    [""],
    ["Sessões", "Uma linha por data, com os horários nas colunas Sessão 1, Sessão 2… Data em dd/mm/aaaa e horário em hh:mm."],
    ["Ordem das sessões", "As sessões são numeradas linha por linha, da esquerda para a direita: a 1ª da linha 2 é a Sessão 1, e assim por diante."],
    [
        "Grupos",
        'Um grupo por linha. Para colocar o grupo em uma sessão só, comece o nome com "Sessão N - ", como "Sessão 1 - Arquibancada". Sem esse começo, o grupo entra em todas as sessões.',
    ],
    ["Ingressos", "Um ingresso por linha, com o nome do grupo igual ao da aba Grupos."],
    ["Lotes", "Ficam na mesma linha do ingresso, lado a lado: Nome do lote, Estoque, Valor e Data limite (Opcional). Para mais lotes, repita essas 4 colunas."],
    ["Outras colunas", "Colunas como tipo, quantidade por pessoa, taxa e transferência são opcionais. Quando preenchidas, aparecem na revisão."],
    ["Estoque", "Só números, sem R$. Exemplo: 500."],
    ["Valor", "Em reais, com ou sem R$. Exemplo: 80 ou R$ 80,00."],
    [""],
    ["Importante", "Se a planilha tiver algum erro, nada é criado. A planilha só cria itens novos: nada do que já existe no evento é apagado ou alterado."],
];

export type CenarioPlanilha =
    | "valida"
    | "formato-operacao"
    | "abas-sem-nome"
    | "com-aviso"
    | "modelo-antigo"
    | "aba-ausente"
    | "datas"
    | "colunas"
    | "lotes"
    | "grupo-inexistente"
    | "sessao-inexistente"
    | "estoque-moeda"
    | "varios";

export const CENARIOS_PLANILHA: Array<{ id: CenarioPlanilha; rotulo: string }> = [
    { id: "valida", rotulo: "Planilha certa (3 sessões, 6 grupos, 12 ingressos)" },
    { id: "formato-operacao", rotulo: "Formato da operação (com colunas a mais)" },
    { id: "abas-sem-nome", rotulo: "Abas Planilha1, Planilha2, Planilha3" },
    { id: "com-aviso", rotulo: "Certa, com um aviso" },
    { id: "modelo-antigo", rotulo: "Modelo antigo (abas em inglês)" },
    { id: "aba-ausente", rotulo: "Sem a aba Grupos" },
    { id: "datas", rotulo: "Data e horário fora do formato" },
    { id: "colunas", rotulo: "Coluna faltando e cabeçalho diferente" },
    { id: "lotes", rotulo: "Lotes fora da estrutura" },
    { id: "grupo-inexistente", rotulo: "Grupo que não está na aba Grupos" },
    { id: "sessao-inexistente", rotulo: "Grupo de uma sessão que não existe" },
    { id: "estoque-moeda", rotulo: "Estoque em formato de moeda" },
    { id: "varios", rotulo: "Vários erros juntos" },
];

const copia = <T>(m: T[][]) => m.map((l) => [...l]);

/** Colunas que a operação usa e que esta tela ignora (formato real das planilhas). */
const EXTRAS_INGRESSO = [
    "Quantidade máxima por usuário",
    "Quantidade mínima por usuário",
    "Descrição (Opcional)",
    "Item vendido",
    "Tipo",
    "Transferência",
    "Tipo do portador",
    "Pagamento de taxas",
];
const EXTRAS_VALORES = ["6", "3", "", "Ingresso", "Inteira", "Somente na compra", "Usuário ou dependente", "Comprador"];

/** Monta o arquivo do modelo ou de um dos exemplos. */
export function montarPlanilha(cenario: CenarioPlanilha = "valida"): XLSX.WorkBook {
    let sessoes = copia(SESSOES_BASE);
    let grupos = copia(GRUPOS_BASE);
    let ingressos = copia(INGRESSOS_BASE);
    let nomes: [string, string, string] = ["Sessões", "Grupos", "Ingressos"];
    let semGrupos = false;
    let moeda = false;
    let leiaAntes = true;

    switch (cenario) {
        case "formato-operacao":
            // Como as planilhas reais: grupos com estoque, acesso e tipo; ingressos com colunas de regra no meio; valor com ponto.
            leiaAntes = false;
            grupos = grupos.map((l, r) =>
                r === 0 ? [...l, "Estoque", "Nome do acesso (Opcional)", "Tipo"] : [...l, 220, `Portão ${"ABCDEF"[r - 1]}`, "Código QR"],
            );
            ingressos = ingressos.map((l, r) => [l[0], l[1], ...(r === 0 ? EXTRAS_INGRESSO : EXTRAS_VALORES), ...l.slice(2)]);
            ingressos[2][2 + EXTRAS_INGRESSO.length + 6] = "37.5";
            break;
        case "abas-sem-nome":
            nomes = ["Planilha1", "Planilha2", "Planilha3"];
            leiaAntes = false;
            break;
        case "com-aviso":
            ingressos[3][5] = "20/12/2026 23:59";
            break;
        case "modelo-antigo":
            nomes = ["sessions", "groups", "tickets"];
            break;
        case "aba-ausente":
            semGrupos = true;
            break;
        case "datas":
            sessoes = [
                ["Data", "Sessão 1", "Sessão 2", "Sessão 3"],
                ["18-12-26", "10:00", "11h30", "15:00"],
            ];
            break;
        case "colunas":
            // "Nome do Grupo" escrito como "Setor" e o "Valor" do lote 2 apagado.
            ingressos[0][0] = "Setor";
            ingressos = ingressos.map((l) => l.filter((_, i) => i !== 8));
            break;
        case "lotes":
            // Estoque e valor do lote 2 trocados no cabeçalho + lote 2 sem estoque numa linha.
            ingressos[0][7] = "Valor";
            ingressos[0][8] = "Estoque";
            ingressos[2][8] = "";
            ingressos[2][7] = 50;
            break;
        case "grupo-inexistente":
            ingressos[4][0] = "Sessão 1 - Cadeira Inferor";
            break;
        case "sessao-inexistente":
            grupos.push(["Sessão 4 - Arquibancada"]);
            break;
        case "estoque-moeda":
            moeda = true;
            break;
        case "varios":
            sessoes = [
                ["Data", "Sessão 1", "Sessão 2", "Sessão 3"],
                ["18/12/2026", "10:00", "11h30", "15:00"],
            ];
            ingressos[4][0] = "Sessão 1 - Cadeira Inferor";
            moeda = true;
            break;
    }

    const wb = XLSX.utils.book_new();
    if (leiaAntes) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(LEIA_ANTES), "Leia antes");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(sessoes), nomes[0]);
    if (!semGrupos) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(grupos), nomes[1]);
    const ws = XLSX.utils.aoa_to_sheet(ingressos);
    if (moeda) {
        // Estoque formatado como moeda: o número está certo, mas a célula diz R$ (caso real dos testes).
        for (let r = 1; r < ingressos.length; r++) {
            for (const c of [3, 7]) {
                const cel = ws[XLSX.utils.encode_cell({ r, c })];
                if (cel) {
                    cel.z = '"R$" #,##0.00';
                    cel.w = `R$ ${Number(cel.v).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;
                }
            }
        }
        ws[XLSX.utils.encode_cell({ r: 1, c: 3 })] = { t: "s", v: "R$ 500,00" };
    }
    XLSX.utils.book_append_sheet(wb, ws, nomes[2]);
    if (cenario === "modelo-antigo") XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["tier"]]), "tiers");
    return wb;
}

const NOMES_ARQUIVO: Record<CenarioPlanilha, string> = {
    valida: "ingressos-selecao-feminina.xlsx",
    "formato-operacao": "importacao_evento_futebol_AWA.xlsx",
    "abas-sem-nome": "ingressos-abas-sem-nome.xlsx",
    "com-aviso": "ingressos-selecao-feminina-v2.xlsx",
    "modelo-antigo": "importacao_evento_futebol_modelo_AWA.xlsx",
    "aba-ausente": "ingressos-sem-grupos.xlsx",
    datas: "ingressos-datas.xlsx",
    colunas: "ingressos-colunas.xlsx",
    lotes: "ingressos-lotes.xlsx",
    "grupo-inexistente": "ingressos-grupos.xlsx",
    "sessao-inexistente": "ingressos-sessao-4.xlsx",
    "estoque-moeda": "ingressos-estoque.xlsx",
    varios: "ingressos-revisar.xlsx",
};

export function baixarPlanilha(cenario: CenarioPlanilha = "valida") {
    XLSX.writeFile(montarPlanilha(cenario), cenario === "valida" ? NOME_MODELO : NOMES_ARQUIVO[cenario]);
}

/** O mesmo arquivo como File, para o painel de simulação enviar direto. */
export function arquivoDeExemplo(cenario: CenarioPlanilha): File {
    const dados = XLSX.write(montarPlanilha(cenario), { type: "array", bookType: "xlsx" }) as ArrayBuffer;
    return new File([dados], NOMES_ARQUIVO[cenario], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

/* ------------------------------ Leitura ------------------------------ */

export type Gravidade = "erro" | "aviso";

export interface Problema {
    id: string;
    gravidade: Gravidade;
    aba: Aba;
    /** Tipo do problema: problemas iguais em várias linhas viram um item só na lista. */
    codigo: string;
    linha?: number;
    coluna?: string;
    /** Célula no formato da planilha, ex.: "J2". */
    celula?: string;
    titulo: string;
    comoCorrigir: string;
    /** O que está escrito na planilha hoje. */
    naPlanilha?: string;
}

export interface GrupoPrevia {
    /** Nome como está na planilha (é por ele que os ingressos apontam o grupo). */
    nome: string;
    /** Nome sem o "Sessão N - ", como aparece no evento. */
    exibicao: string;
    /** Sessão do prefixo "Sessão N - "; sem prefixo, o grupo entra em todas. */
    sessao: number | null;
    /** Linha na aba Grupos. */
    linha: number;
    /** Colunas opcionais da aba Grupos, mostradas na revisão. */
    detalhes: Partial<Record<CampoGrupoOpcional, string>>;
}

/** Colunas opcionais: lidas e mostradas na revisão, sem validação. Se elas serão aplicadas é decisão de produto. */
export const OPCIONAIS_GRUPO = { estoque: "estoque", acesso: "nome do acesso", tipo: "tipo" } as const;
export const OPCIONAIS_INGRESSO = {
    tipo: "tipo",
    produto: "item vendido",
    minimo: "quantidade minima por usuario",
    maximo: "quantidade maxima por usuario",
    taxas: "pagamento de taxas",
    transferencia: "transferencia",
    portador: "tipo do portador",
    descricao: "descricao",
} as const;
export type CampoGrupoOpcional = keyof typeof OPCIONAIS_GRUPO;
export type CampoIngressoOpcional = keyof typeof OPCIONAIS_INGRESSO;

export interface Previa {
    /** Na ordem de leitura da aba Sessões (linha por linha, da esquerda para a direita): Sessão 1, 2, 3… */
    sessoes: Array<{ data: string; hora: string; numero: number; linha: number; coluna: string; valida: boolean }>;
    grupos: GrupoPrevia[];
    ingressos: Array<Ingresso & { grupo: string; linha: number; detalhes: Partial<Record<CampoIngressoOpcional, string>> }>;
    /** A planilha trouxe colunas de regra (quantidade por usuário, tipo, transferência…) que não são lidas aqui. */
    colunasIgnoradas: string[];
}

export interface ResultadoLeitura {
    problemas: Problema[];
    previa: Previa;
    /** Montada só quando não há erro: grupos e ingressos repetidos em todas as sessões. */
    estrutura: Sessao[] | null;
}

export const LIMITE_BYTES = 5 * 1024 * 1024;

const normal = (t: unknown) =>
    String(t ?? "")
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .replace(/\s+/g, " ")
        .trim();

type Celula = XLSX.CellObject | undefined;

function linhas(ws: XLSX.WorkSheet): Celula[][] {
    if (!ws["!ref"]) return [];
    const r = XLSX.utils.decode_range(ws["!ref"]);
    const out: Celula[][] = [];
    for (let y = r.s.r; y <= r.e.r; y++) {
        const linha: Celula[] = [];
        for (let x = 0; x <= r.e.c; x++) linha.push(ws[XLSX.utils.encode_cell({ r: y, c: x })]);
        out.push(linha);
    }
    return out;
}

const texto = (c: Celula) => (c ? String(c.w ?? c.v ?? "").trim() : "");
/** O valor como a pessoa vê no Excel em português (moeda com vírgula). */
const comoAparece = (c: Celula) =>
    c && c.t === "n" && pareceMoeda(c) ? `R$ ${Number(c.v).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : texto(c);
const vazia = (c: Celula) => texto(c) === "";
const vaziaLinha = (l: Celula[]) => l.every(vazia);
const ref = (r: number, c: number) => XLSX.utils.encode_cell({ r, c });
const pad = (n: number) => String(n).padStart(2, "0");

function dataValida(d: number, m: number, a: number) {
    const dt = new Date(a, m - 1, d);
    return dt.getFullYear() === a && dt.getMonth() === m - 1 && dt.getDate() === d;
}

/** Aceita "18/12/2026" escrito ou uma célula de data do Excel. */
function lerData(c: Celula): string | null {
    if (!c) return null;
    if (c.t === "n" && typeof c.v === "number" && c.v > 1) {
        const p = XLSX.SSF.parse_date_code(c.v);
        return p ? `${pad(p.d)}/${pad(p.m)}/${p.y}` : null;
    }
    const m = String(c.v ?? "")
        .trim()
        .match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (!m || !dataValida(+m[1], +m[2], +m[3])) return null;
    return `${m[1]}/${m[2]}/${m[3]}`;
}

/** Aceita "10:00" escrito ou uma célula de horário do Excel. */
function lerHora(c: Celula): string | null {
    if (!c) return null;
    if (c.t === "n" && typeof c.v === "number" && c.v >= 0 && c.v < 1) {
        const min = Math.round(c.v * 24 * 60);
        return `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
    }
    const m = String(c.v ?? "")
        .trim()
        .match(/^(\d{1,2}):(\d{2})$/);
    if (!m || +m[1] > 23 || +m[2] > 59) return null;
    return `${pad(+m[1])}:${m[2]}`;
}

function lerDataHora(c: Celula): string | null {
    if (!c) return null;
    if (c.t === "n" && typeof c.v === "number" && c.v > 1) {
        const p = XLSX.SSF.parse_date_code(c.v);
        return p ? `${pad(p.d)}/${pad(p.m)}/${p.y} ${pad(p.H)}:${pad(p.M)}` : null;
    }
    const m = String(c.v ?? "")
        .trim()
        .match(/^(\d{2})\/(\d{2})\/(\d{4})\s+(\d{1,2}):(\d{2})$/);
    if (!m || !dataValida(+m[1], +m[2], +m[3]) || +m[4] > 23 || +m[5] > 59) return null;
    return `${m[1]}/${m[2]}/${m[3]} ${pad(+m[4])}:${m[5]}`;
}

const pareceMoeda = (c: Celula) => !!c && (/R\$|\$/.test(String(c.z ?? "")) || /R\$/.test(String(c.v ?? "")) || /R\$/.test(String(c.w ?? "")));

function lerInteiro(c: Celula): number | null {
    if (!c) return null;
    if (c.t === "n" && Number.isInteger(c.v)) return c.v as number;
    const t = String(c.v ?? "")
        .trim()
        .replace(/\./g, "");
    return /^\d+$/.test(t) ? Number(t) : null;
}

/** Aceita 80, 80,00, R$ 80,00, 1.234,56 e também o ponto como decimal (37.5, R$ 0.00), que aparece nas planilhas da operação. */
function lerValor(c: Celula): number | null {
    if (!c) return null;
    if (c.t === "n" && typeof c.v === "number") return c.v;
    const t = String(c.v ?? "")
        .replace(/R\$\s?/i, "")
        .trim();
    if (/^\d+$/.test(t)) return Number(t);
    if (/^\d{1,3}(\.\d{3})*,\d{1,2}$|^\d+,\d{1,2}$/.test(t)) return Number(t.replace(/\./g, "").replace(",", "."));
    if (/^\d+\.\d{1,2}$/.test(t)) return Number(t);
    if (/^\d{1,3}(\.\d{3})+$/.test(t)) return Number(t.replace(/\./g, ""));
    return null;
}

const valorEmData = (dataHora: string) => {
    const [d, h] = dataHora.split(" ");
    const [dd, mm, aa] = d.split("/");
    return `${aa}${mm}${dd}${h ?? ""}`;
};

/** Acha as colunas opcionais pelo nome (sem acento, sem "(opcional)"), fora das colunas já usadas. */
function opcionais<K extends string>(cab: Celula[], mapa: Record<K, string>, usadas: Array<number | undefined>): Partial<Record<K, number>> {
    const chaveCab = (t: string) =>
        normal(t)
            .replace(/\(opcional\)/g, "")
            .replace(/\s+/g, " ")
            .trim();
    const out: Partial<Record<K, number>> = {};
    for (const campo of Object.keys(mapa) as K[]) {
        const i = cab.findIndex((c, k) => !usadas.includes(k) && !Object.values(out).includes(k) && chaveCab(texto(c)) === mapa[campo]);
        if (i >= 0) out[campo] = i;
    }
    return out;
}

function lerOpcionais<K extends string>(l: Celula[], cols: Partial<Record<K, number>>): Partial<Record<K, string>> {
    const out: Partial<Record<K, string>> = {};
    for (const [campo, i] of Object.entries(cols) as Array<[K, number]>) {
        const v = texto(l[i]);
        if (v) out[campo] = v;
    }
    return out;
}

/** Lote com erro: entra no espelho com o que está escrito na planilha, para a pessoa ver o que corrigir. */
function loteBruto(n: number, cel: (c: CampoLote) => Celula): Ingresso["lotes"][number] {
    return {
        id: `l${n}`,
        nome: texto(cel("Nome do lote")) || "—",
        estoque: 0,
        valor: 0,
        dataLimite: texto(cel("Data limite")),
        bruto: {
            estoque: comoAparece(cel("Estoque")) || "—",
            // Valor que dá para ler aparece formatado; o que não dá, como está na planilha.
            valor: lerValor(cel("Valor")) !== null ? brl(lerValor(cel("Valor"))!) : comoAparece(cel("Valor")) || "—",
        },
    };
}

/** "A, B e C" */
const listaPt = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} e ${xs.at(-1)}`);

/** Corta textos longos da planilha (ex.: cabeçalho) para caber num título. */
const curtoTexto = (t: string, max = 25) => (t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t);

/** Lê o arquivo e valida tudo de uma vez, para a pessoa corrigir todos os pontos numa rodada só. */
export async function lerPlanilha(arquivo: File, existentes: Sessao[]): Promise<ResultadoLeitura> {
    const problemas: Problema[] = [];
    const previa: Previa = { sessoes: [], grupos: [], ingressos: [], colunasIgnoradas: [] };
    let seq = 0;
    const add = (p: Omit<Problema, "id">) => problemas.push({ ...p, id: `p${seq++}` });
    const fim = () => ({ problemas, previa, estrutura: null });

    let wb: XLSX.WorkBook;
    try {
        wb = XLSX.read(await arquivo.arrayBuffer(), { type: "array", cellNF: true, cellText: true });
    } catch {
        add({
            gravidade: "erro",
            aba: "Arquivo",
            codigo: "ilegivel",
            titulo: "Não conseguimos abrir a planilha",
            comoCorrigir: "O arquivo pode estar corrompido ou protegido por senha. Abra no Excel ou no Google Planilhas, salve de novo como .xlsx e envie.",
        });
        return fim();
    }

    /* Abas: pelo nome (sem acento, singular ou plural); se os nomes não baterem, pela ordem (1ª Sessões, 2ª Grupos, 3ª Ingressos). */
    const SINONIMOS_ABA: Record<(typeof ABAS)[number], string[]> = {
        Sessões: ["sessoes", "sessao"],
        Grupos: ["grupos", "grupo"],
        Ingressos: ["ingressos", "ingresso"],
    };
    const nomesAbas = wb.SheetNames;
    const porNome = new Map(nomesAbas.map((n) => [normal(n), n]));
    const achada = (a: (typeof ABAS)[number]) => SINONIMOS_ABA[a].map((x) => porNome.get(x)).find(Boolean);
    const antigas = ["sessions", "groups", "tickets", "tiers"].filter((n) => porNome.has(n));
    if (antigas.length >= 2) {
        add({
            gravidade: "erro",
            aba: "Arquivo",
            codigo: "modelo-antigo",
            titulo: "A planilha está no modelo antigo",
            comoCorrigir: "As abas estão em inglês (sessions, groups, tickets). Copie os dados para a planilha modelo e envie de novo.",
            naPlanilha: `Abas: ${nomesAbas.join(", ")}`,
        });
        return fim();
    }
    const nomeDaAba: Partial<Record<(typeof ABAS)[number], string>> = {};
    ABAS.forEach((a) => (nomeDaAba[a] = achada(a)));
    const faltando = ABAS.filter((a) => !nomeDaAba[a]);
    if (faltando.length) {
        // Nenhum nome bateu e há pelo menos 3 abas de dados: lê pela ordem, como a operação costuma mandar.
        const dados = nomesAbas.filter((n) => !/^leia/.test(normal(n)));
        if (faltando.length === ABAS.length && dados.length >= 3) {
            ABAS.forEach((a, k) => (nomeDaAba[a] = dados[k]));
            add({
                gravidade: "aviso",
                aba: "Arquivo",
                codigo: "abas-pela-ordem",
                titulo: "Abas lidas pela ordem",
                comoCorrigir: `Os nomes das abas (${listaPt(nomesAbas)}) são diferentes do modelo. Lemos a 1ª como Sessões, a 2ª como Grupos e a 3ª como Ingressos. Confira na revisão.`,
                naPlanilha: `Abas: ${nomesAbas.join(", ")}`,
            });
        } else {
            for (const a of faltando) {
                add({
                    gravidade: "erro",
                    aba: "Arquivo",
                    codigo: "aba-ausente",
                    titulo: `Falta a aba ${a}`,
                    comoCorrigir: `Encontramos só ${nomesAbas.length === 1 ? "a aba" : "as abas"} ${listaPt(nomesAbas)}. A planilha precisa de 3 abas, nesta ordem: Sessões, Grupos e Ingressos.`,
                    naPlanilha: `Abas: ${nomesAbas.join(", ")}`,
                });
            }
            return fim();
        }
    }
    const aba = (a: (typeof ABAS)[number]) => wb.Sheets[nomeDaAba[a]!];
    /** Cabeçalho sem acento, sem "(opcional)" e sem pontos, para comparar nomes de coluna. */
    const chave = (t: string) =>
        normal(t)
            .replace(/\(opcional\)/g, "")
            .replace(/\./g, "")
            .replace(/\s+/g, " ")
            .trim();

    /** Acha as colunas pelo nome; aponta coluna com nome diferente (apelido) ou ausente. */
    const mapearColunas = (abaNome: (typeof ABAS)[number], cab: Celula[], esperadas: readonly string[]) => {
        const idx: Record<string, number> = {};
        const usadas = new Set<number>();
        for (const col of esperadas) {
            const aceitos = [col, ...(SINONIMOS[col] ?? [])].map(chave);
            const i = cab.findIndex((c, k) => !usadas.has(k) && aceitos.includes(chave(texto(c))));
            if (i >= 0) {
                idx[col] = i;
                usadas.add(i);
            }
        }
        for (const col of esperadas) {
            if (idx[col] !== undefined) continue;
            const apelidos = (APELIDOS[col] ?? []).map(chave);
            const i = cab.findIndex((c, k) => !usadas.has(k) && apelidos.includes(chave(texto(c))));
            if (i >= 0) {
                idx[col] = i;
                usadas.add(i);
                add({
                    gravidade: "erro",
                    aba: abaNome,
                    codigo: "cabecalho",
                    linha: 1,
                    coluna: texto(cab[i]),
                    celula: ref(0, i),
                    titulo: `Coluna “${curtoTexto(texto(cab[i]))}” com nome diferente do modelo`,
                    comoCorrigir: `Na aba ${abaNome}, renomeie a coluna para “${col}”.`,
                    naPlanilha: texto(cab[i]),
                });
            } else {
                add({
                    gravidade: "erro",
                    aba: abaNome,
                    codigo: "coluna-ausente",
                    linha: 1,
                    coluna: col,
                    titulo: `Falta a coluna ${col} na aba ${abaNome}`,
                    comoCorrigir: `Inclua a coluna na linha 1 da aba ${abaNome}, com esse nome, como na planilha modelo.`,
                });
            }
        }
        return idx;
    };

    /* Sessões */
    const ls = linhas(aba("Sessões"));
    const cabS = ls[0] ?? [];
    const colS = mapearColunas("Sessões", cabS, ["Data"]);
    const colsHora = cabS.map((c, i) => ({ i, nome: texto(c) })).filter((c) => /^sessao\s*\d+$/.test(normal(c.nome)));
    if (!colsHora.length) {
        add({
            gravidade: "erro",
            aba: "Sessões",
            codigo: "coluna-ausente",
            linha: 1,
            coluna: "Sessão 1",
            titulo: "Falta a coluna Sessão 1 na aba Sessões",
            comoCorrigir: "Coloque os horários em colunas chamadas Sessão 1, Sessão 2 e assim por diante, ao lado da coluna Data.",
        });
    }
    const existentesChave = new Set(existentes.map(chaveSessao));
    let numeroSessao = 0;
    const vistas = new Set<string>();
    ls.slice(1).forEach((l, k) => {
        const r = k + 1;
        if (vaziaLinha(l)) return;
        const cData = colS.Data !== undefined ? l[colS.Data] : undefined;
        const data = lerData(cData);
        if (!data) {
            add({
                gravidade: "erro",
                aba: "Sessões",
                codigo: "data-formato",
                linha: r + 1,
                coluna: "Data",
                celula: colS.Data !== undefined ? ref(r, colS.Data) : undefined,
                titulo: vazia(cData) ? "Data em branco" : "Data fora do formato",
                comoCorrigir: "Use dd/mm/aaaa, como 18/12/2026.",
                naPlanilha: texto(cData) || undefined,
            });
        }
        for (const ch of colsHora) {
            const c = l[ch.i];
            if (vazia(c)) continue;
            const numero = ++numeroSessao;
            const hora = lerHora(c);
            if (!hora) {
                add({
                    gravidade: "erro",
                    aba: "Sessões",
                    codigo: "hora-formato",
                    linha: r + 1,
                    coluna: ch.nome,
                    celula: ref(r, ch.i),
                    titulo: "Horário fora do formato",
                    comoCorrigir: "Use hh:mm, como 11:30.",
                    naPlanilha: texto(c),
                });
            }
            // Toda sessão entra no espelho, inclusive a com erro (marcada), para o erro aparecer na linha dela.
            let valida = !!data && !!hora;
            const chave = `${data} ${hora}`;
            if (valida && vistas.has(chave)) {
                add({
                    gravidade: "erro",
                    aba: "Sessões",
                    codigo: "sessao-repetida",
                    linha: r + 1,
                    coluna: ch.nome,
                    celula: ref(r, ch.i),
                    titulo: "Sessão repetida na planilha",
                    comoCorrigir: `${data} às ${hora} aparece mais de uma vez. Deixe só uma.`,
                    naPlanilha: hora!,
                });
                valida = false;
            }
            if (valida) vistas.add(chave);
            if (valida && existentesChave.has(chave)) {
                add({
                    gravidade: "erro",
                    aba: "Sessões",
                    codigo: "sessao-existe",
                    linha: r + 1,
                    coluna: ch.nome,
                    celula: ref(r, ch.i),
                    titulo: "Essa sessão já existe no evento",
                    comoCorrigir: `${data} às ${hora} já está no evento. Tire essa sessão da planilha: a criação por planilha não altera o que já existe.`,
                    naPlanilha: hora!,
                });
                valida = false;
            }
            previa.sessoes.push({ data: data ?? (texto(cData) || "—"), hora: hora ?? texto(c), numero, linha: r + 1, coluna: ch.nome, valida });
        }
    });
    if (!previa.sessoes.some((x) => x.valida) && !problemas.some((p) => p.aba === "Sessões")) {
        add({
            gravidade: "erro",
            aba: "Sessões",
            codigo: "sem-linhas",
            titulo: "Nenhuma sessão preenchida",
            comoCorrigir: "Preencha pelo menos uma data com um horário na aba Sessões.",
        });
    }

    /* Grupos: só o nome. "Sessão N - X" põe o grupo só na sessão N; sem prefixo, em todas. Outras colunas são ignoradas. */
    const lg = linhas(aba("Grupos"));
    const colG = mapearColunas("Grupos", lg[0] ?? [], ["Nome do grupo"]);
    const opcionaisG = opcionais(lg[0] ?? [], OPCIONAIS_GRUPO, [colG["Nome do grupo"]]);
    const totalSessoes = numeroSessao;
    const sessoesOk = !problemas.some((p) => p.aba === "Sessões" && p.gravidade === "erro");
    if (colG["Nome do grupo"] !== undefined) {
        lg.slice(1).forEach((l, k) => {
            const c = l[colG["Nome do grupo"]];
            if (vazia(c)) return;
            const nome = texto(c);
            if (previa.grupos.some((g) => normal(g.nome) === normal(nome))) {
                add({
                    gravidade: "erro",
                    aba: "Grupos",
                    codigo: "grupo-repetido",
                    linha: k + 2,
                    coluna: "Nome do grupo",
                    celula: ref(k + 1, colG["Nome do grupo"]),
                    titulo: "Grupo repetido",
                    comoCorrigir: `“${nome}” aparece mais de uma vez. Deixe só uma linha para ele.`,
                    naPlanilha: nome,
                });
            }
            const m = nome.match(/^sess[aã]o\s*(\d+)\s*[-–—:]\s*(.+)$/i);
            const sessao = m ? Number(m[1]) : null;
            if (sessao !== null && sessoesOk && (sessao < 1 || sessao > totalSessoes)) {
                add({
                    gravidade: "erro",
                    aba: "Grupos",
                    codigo: "grupo-sessao-inexistente",
                    linha: k + 2,
                    coluna: "Nome do grupo",
                    celula: ref(k + 1, colG["Nome do grupo"]),
                    titulo: `Sessão ${sessao} não existe na aba Sessões`,
                    comoCorrigir: `A aba Sessões tem ${totalSessoes === 1 ? "1 sessão" : `${totalSessoes} sessões`}, contadas linha por linha, da esquerda para a direita. Corrija o número no nome do grupo ou inclua a sessão que falta.`,
                    naPlanilha: nome,
                });
            }
            previa.grupos.push({ nome, exibicao: m ? m[2].trim() : nome, sessao, linha: k + 2, detalhes: lerOpcionais(l, opcionaisG) });
        });
    }
    if (!previa.grupos.length && !problemas.some((p) => p.aba === "Grupos")) {
        add({
            gravidade: "erro",
            aba: "Grupos",
            codigo: "sem-linhas",
            titulo: "Nenhum grupo preenchido",
            comoCorrigir: "Preencha pelo menos um grupo na aba Grupos.",
        });
    }

    /* Ingressos */
    const li = linhas(aba("Ingressos"));
    const cabI = li[0] ?? [];
    const colI = mapearColunas("Ingressos", cabI, COLUNAS_INGRESSO);

    // Lotes, lado a lado: "Nome do lote · Estoque · Valor · Data limite (Opcional)", repetidos sem número (formato da operação),
    // ou "Lote N - Campo". Um lote novo começa no "Nome do lote" ou quando um campo se repete.
    type ColsLote = Partial<Record<CampoLote, number>> & { ordem: CampoLote[]; primeira: number };
    const lotes: ColsLote[] = [];
    const CAMPO_POR_CHAVE: Record<string, CampoLote> = {
        "nome do lote": "Nome do lote",
        nome: "Nome do lote",
        estoque: "Estoque",
        valor: "Valor",
        "data limite": "Data limite",
    };
    cabI.forEach((c, i) => {
        if (Object.values(colI).includes(i)) return;
        const m = chave(texto(c)).match(/^(?:lote\s*(\d+)\s*[-–—:]?\s*)?(nome do lote|nome|estoque|valor|data limite)$/);
        if (!m || (m[2] === "nome" && !m[1])) return;
        const campo = CAMPO_POR_CHAVE[m[2]];
        const numero = m[1] ? Number(m[1]) : null;
        let atual = numero !== null ? lotes[numero - 1] : lotes.at(-1);
        if (numero === null && (!atual || campo === "Nome do lote" || atual[campo] !== undefined)) atual = undefined;
        if (!atual) {
            atual = { ordem: [], primeira: i };
            if (numero !== null) lotes[numero - 1] = atual;
            else lotes.push(atual);
        }
        atual[campo] = i;
        atual.ordem.push(campo);
    });
    const colunaLote = (n: number, campo: CampoLote) => (campo === "Nome do lote" ? `Nome do lote ${n}` : `${campo} do lote ${n}`);
    const indicesLote = lotes.flatMap((x) => (x ? CAMPOS_LOTE.map((c) => x[c]).filter((i): i is number => i !== undefined) : []));
    const opcionaisI = opcionais(cabI, OPCIONAIS_INGRESSO, [...Object.values(colI), ...indicesLote]);
    // O que não é estrutura (quantidade por usuário, tipo, transferência…) fica de fora, sem erro.
    previa.colunasIgnoradas = cabI
        .map((c, i) => ({ t: texto(c), i }))
        .filter(({ t, i }) => t && !Object.values(colI).includes(i) && !indicesLote.includes(i) && !Object.values(opcionaisI).includes(i))
        .map(({ t }) => t);

    if (!lotes.length) {
        add({
            gravidade: "erro",
            aba: "Ingressos",
            codigo: "sem-lotes",
            linha: 1,
            titulo: "Faltam as colunas de lote na aba Ingressos",
            comoCorrigir: "Inclua as 4 colunas de cada lote, lado a lado: Nome do lote, Estoque, Valor e Data limite (Opcional).",
        });
    }
    lotes.forEach((l, k) => {
        const n = k + 1;
        if (!l) {
            add({
                gravidade: "erro",
                aba: "Ingressos",
                codigo: "lote-sequencia",
                linha: 1,
                coluna: `Lote ${n}`,
                titulo: `Falta o lote ${n} na aba Ingressos`,
                comoCorrigir: `Os lotes precisam seguir em sequência (1, 2, 3…). Inclua as colunas do lote ${n} ou renumere os lotes seguintes.`,
            });
            return;
        }
        for (const campo of ["Nome do lote", "Estoque", "Valor"] as const) {
            if (l[campo] === undefined) {
                add({
                    gravidade: "erro",
                    aba: "Ingressos",
                    codigo: "lote-coluna-ausente",
                    linha: 1,
                    coluna: colunaLote(n, campo),
                    titulo: `Falta a coluna ${campo} do lote ${n}`,
                    comoCorrigir: `Na aba Ingressos, inclua a coluna ${campo} junto das outras colunas do lote ${n}. Só a Data limite é opcional.`,
                });
            }
        }
        const esperado = CAMPOS_LOTE.filter((c) => l.ordem.includes(c));
        if (esperado.join() !== l.ordem.join()) {
            add({
                gravidade: "erro",
                aba: "Ingressos",
                codigo: "lote-ordem",
                linha: 1,
                coluna: `Lote ${n}`,
                celula: ref(0, l.primeira),
                titulo: `Colunas do lote ${n} fora de ordem`,
                comoCorrigir: `Na aba Ingressos, a ordem está ${l.ordem.join(", ")}. Deixe assim: Nome do lote, Estoque, Valor e Data limite.`,
                naPlanilha: l.ordem.join(", "),
            });
        }
    });

    const inicioSessao = new Map(previa.sessoes.filter((s) => s.valida).map((s) => [s.numero, valorEmData(`${s.data} ${s.hora}`)]));
    const primeiraSessao = [...inicioSessao.values()].sort()[0];
    const chavesIngresso = new Set<string>();
    const colGrupo = colI["Nome do Grupo"];
    const colNome = colI["Nome do Ingresso"];

    li.slice(1).forEach((l, k) => {
        const r = k + 1;
        const linha = r + 1;
        if (vaziaLinha(l)) return;
        // Linha só com colunas de regra (sem grupo, ingresso nem lote) é ignorada.
        const relevantes = [colGrupo, colNome, ...lotes.flatMap((x) => (x ? CAMPOS_LOTE.map((c) => x[c]) : []))].filter((i): i is number => i !== undefined);
        if (relevantes.every((i) => vazia(l[i]))) return;
        let ok = true;
        const erro = (codigo: string, coluna: string, i: number | undefined, titulo: string, comoCorrigir: string) => {
            ok = false;
            add({
                gravidade: "erro",
                aba: "Ingressos",
                codigo,
                linha,
                coluna,
                celula: i !== undefined ? ref(r, i) : undefined,
                titulo,
                comoCorrigir,
                naPlanilha: i !== undefined ? comoAparece(l[i]) || undefined : undefined,
            });
        };

        const nome = colNome !== undefined ? texto(l[colNome]) : "";
        if (colNome !== undefined && !nome)
            erro("obrigatorio", "Nome do Ingresso", colNome, "Nome do ingresso em branco", "Preencha o nome que aparece para quem compra.");

        const grupoTexto = colGrupo !== undefined ? texto(l[colGrupo]) : "";
        const grupo = previa.grupos.find((g) => normal(g.nome) === normal(grupoTexto));
        if (colGrupo !== undefined) {
            if (!grupoTexto) erro("obrigatorio", "Nome do Grupo", colGrupo, "Grupo em branco", "Preencha com um grupo da aba Grupos.");
            else if (previa.grupos.length && !grupo)
                erro(
                    "grupo-inexistente",
                    "Nome do Grupo",
                    colGrupo,
                    "Grupo não está na aba Grupos",
                    "Use o nome igual ao da aba Grupos, com o mesmo começo “Sessão N - ”, ou inclua o grupo lá.",
                );
        }
        // A data limite é comparada com a sessão do grupo (ou com a primeira, se o grupo vale para todas).
        const inicio = grupo?.sessao ? (inicioSessao.get(grupo.sessao) ?? primeiraSessao) : primeiraSessao;

        const lotesIngresso: Ingresso["lotes"] = [];
        lotes.forEach((cols, idx) => {
            const n = idx + 1;
            // Coluna do lote faltando já virou erro no cabeçalho: não repete o mesmo problema em cada linha.
            if (!cols || cols["Nome do lote"] === undefined || cols.Estoque === undefined || cols.Valor === undefined) return;
            const cel = (c: CampoLote) => (cols[c] !== undefined ? l[cols[c]!] : undefined);
            if (CAMPOS_LOTE.every((c) => vazia(cel(c)))) return;
            const faltam = (["Nome do lote", "Estoque", "Valor"] as const).filter((c) => vazia(cel(c)));
            if (faltam.length) {
                const nomes = faltam.map((f) => (f === "Nome do lote" ? "nome" : f.toLowerCase()));
                erro(
                    "lote-incompleto",
                    colunaLote(n, faltam[0]),
                    cols[faltam[0]],
                    `Lote ${n} incompleto`,
                    `${faltam.length > 1 ? "Faltam" : "Falta"} ${nomes.join(" e ")}. Preencha nome, estoque e valor do lote, ou apague as células dele nesta linha.`,
                );
                lotesIngresso.push(loteBruto(n, cel));
                return;
            }
            const cEst = cel("Estoque");
            let estoque: number | null = null;
            if (pareceMoeda(cEst)) {
                erro(
                    "estoque-moeda",
                    colunaLote(n, "Estoque"),
                    cols.Estoque,
                    "Estoque em formato de moeda",
                    "O estoque é uma quantidade. Tire o R$ e o formato de moeda da célula e use só números, como 500.",
                );
            } else {
                estoque = lerInteiro(cEst);
                if (estoque === null)
                    erro(
                        "estoque",
                        colunaLote(n, "Estoque"),
                        cols.Estoque,
                        "Estoque precisa ser um número inteiro",
                        "Use só números, sem R$ nem vírgula, como 500.",
                    );
            }
            const valor = lerValor(cel("Valor"));
            if (valor === null) erro("valor", colunaLote(n, "Valor"), cols.Valor, "Valor fora do formato", "Use um valor em reais, como 80 ou R$ 80,00.");
            let dataLimite = "";
            const cLim = cel("Data limite");
            if (!vazia(cLim)) {
                const d = lerDataHora(cLim);
                if (!d)
                    erro(
                        "data-limite",
                        colunaLote(n, "Data limite"),
                        cols["Data limite"],
                        "Data limite fora do formato",
                        "Use dd/mm/aaaa hh:mm, como 10/12/2026 23:59. Ou deixe em branco.",
                    );
                else {
                    dataLimite = d;
                    if (inicio && valorEmData(d) > inicio) {
                        add({
                            gravidade: "aviso",
                            aba: "Ingressos",
                            codigo: "data-limite-depois",
                            linha,
                            coluna: colunaLote(n, "Data limite"),
                            celula: ref(r, cols["Data limite"]!),
                            titulo: "Data limite depois do início da sessão",
                            comoCorrigir: "A data limite é depois do início da sessão. Confira se é isso mesmo.",
                            naPlanilha: d,
                        });
                    }
                }
            }
            if (estoque !== null && valor !== null) lotesIngresso.push({ id: `l${n}`, nome: texto(cel("Nome do lote")), estoque, valor, dataLimite });
            else lotesIngresso.push(loteBruto(n, cel));
        });
        if (lotes.length && !lotesIngresso.length && !problemas.some((p) => p.codigo === "lote-coluna-ausente"))
            erro("sem-lote", "Lotes", lotes[0]?.["Nome do lote"], "Ingresso sem lote", "Preencha pelo menos o lote 1 (nome, estoque e valor).");

        const chaveIngresso = `${normal(grupoTexto)}|${normal(nome)}`;
        if (nome && grupoTexto && chavesIngresso.has(chaveIngresso))
            erro(
                "ingresso-repetido",
                "Nome do Ingresso",
                colNome,
                "Ingresso repetido no mesmo grupo",
                `Já existe “${nome}” em ${grupoTexto}. Mude o nome ou tire a linha.`,
            );
        chavesIngresso.add(chaveIngresso);

        // Toda linha entra no espelho; as com erro ficam marcadas pelo problema da mesma linha.
        if (nome || grupoTexto)
            previa.ingressos.push({
                id: `i${r}`,
                nome: nome || "—",
                grupo: grupo?.nome ?? grupoTexto ?? "—",
                linha,
                lotes: lotesIngresso,
                detalhes: lerOpcionais(l, opcionaisI),
            });
    });
    if (li.slice(1).every(vaziaLinha) && !problemas.some((p) => p.aba === "Ingressos")) {
        add({
            gravidade: "erro",
            aba: "Ingressos",
            codigo: "sem-linhas",
            titulo: "Nenhum ingresso preenchido",
            comoCorrigir: "Preencha pelo menos um ingresso na aba Ingressos.",
        });
    }

    // Grupo sem ingresso: não bloqueia, mas é criado vazio.
    if (!problemas.some((p) => p.gravidade === "erro" && p.aba === "Ingressos")) {
        for (const g of previa.grupos) {
            if (previa.ingressos.some((i) => i.grupo === g.nome)) continue;
            add({
                gravidade: "aviso",
                aba: "Grupos",
                codigo: "grupo-vazio",
                linha: g.linha,
                coluna: "Nome do grupo",
                titulo: `${g.nome} sem ingressos`,
                comoCorrigir: "O grupo será criado vazio. Se não for isso, inclua ingressos para ele ou tire o grupo da planilha.",
                naPlanilha: g.nome,
            });
        }
    }

    const temErro = problemas.some((p) => p.gravidade === "erro");
    return { problemas, previa, estrutura: temErro ? null : montarEstrutura(previa) };
}

/** Cada sessão recebe os grupos dela ("Sessão N - X") e os grupos sem prefixo, com os ingressos e lotes de cada grupo. */
function montarEstrutura(previa: Previa): Sessao[] {
    const base = Date.now().toString(36);
    return previa.sessoes.map((s, si) => {
        const sid = `imp-${base}-s${si}`;
        return {
            id: sid,
            data: s.data,
            hora: s.hora,
            grupos: previa.grupos
                .filter((g) => g.sessao === null || g.sessao === s.numero)
                .map((g, gi): Grupo => {
                    const gid = `${sid}-g${gi}`;
                    return {
                        id: gid,
                        nome: g.exibicao,
                        acesso: g.detalhes.acesso,
                        ingressos: previa.ingressos
                            .filter((i) => i.grupo === g.nome)
                            .map(({ grupo: _grupo, linha: _linha, detalhes: _detalhes, ...i }, ii) => ({
                                ...i,
                                id: `${gid}-i${ii}`,
                                lotes: i.lotes.map((l, li) => ({ ...l, id: `${gid}-i${ii}-l${li}` })),
                            })),
                    };
                }),
        };
    });
}
