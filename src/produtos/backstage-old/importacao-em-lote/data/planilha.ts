/**
 * Planilha da importação em lote: o modelo (gerado em .xlsx de verdade), as planilhas de exemplo
 * com erros e a leitura + validação do arquivo enviado. Nada aqui chama serviço; a validação roda
 * no navegador para o experimento, e as regras de verdade dependem da engenharia (ver rules.md).
 */

import * as XLSX from "xlsx";
import { chaveSessao, type Grupo, type Ingresso, type Sessao } from "./estrutura";

/* ------------------------------ Modelo ------------------------------ */

export const ABAS = ["Sessões", "Grupos", "Ingressos"] as const;
export type Aba = (typeof ABAS)[number] | "Arquivo";

const COLUNAS_INGRESSO = ["Nome do ingresso", "Grupo", "Tipo", "Modalidade", "Atribuição", "Transferência", "Mínimo por pessoa", "Máximo por pessoa"] as const;
const CAMPOS_LOTE = ["Nome", "Estoque", "Valor", "Data limite"] as const;

/** Opções aceitas: HIPÓTESE do experimento, a lista real vem da engenharia. */
export const OPCOES: Record<"Tipo" | "Modalidade" | "Atribuição" | "Transferência", string[]> = {
    Tipo: ["Inteira", "Meia-entrada", "Cortesia"],
    Modalidade: ["Pago", "Gratuito"],
    Atribuição: ["Na compra", "Depois da compra", "Não exige"],
    Transferência: ["Permitida", "Não permitida"],
};

/** Apelidos comuns de cada coluna: reconhecer o cabeçalho "quase certo" e dizer qual é o nome esperado. */
const APELIDOS: Record<string, string[]> = {
    "Nome do ingresso": ["ingresso", "nome", "ticket", "nome ingresso"],
    Grupo: ["grupos", "setor", "group"],
    Tipo: ["tipo de ingresso", "type"],
    Modalidade: ["modalidade de ingresso"],
    Atribuição: ["regra de atribuicao", "regras de atribuicao", "atribuir"],
    Transferência: ["regra de transferencia", "regras de transferencia", "transferir"],
    "Mínimo por pessoa": ["qtd min", "qtd minima", "quantidade minima", "minimo", "min", "minimo por usuario", "qtd. minima"],
    "Máximo por pessoa": ["qtd max", "qtd maxima", "quantidade maxima", "maximo", "max", "maximo por usuario", "qtd. maxima"],
    "Nome do grupo": ["grupo", "nome", "setor"],
    Data: ["dia", "date"],
};

export const NOME_MODELO = "modelo-ingressos-por-planilha.xlsx";

const SESSOES_BASE = [
    ["Data", "Sessão 1", "Sessão 2", "Sessão 3"],
    ["18/12/2026", "10:00", "11:30", "15:00"],
];
const GRUPOS_BASE = [["Nome do grupo"], ["Arquibancada"], ["Cadeira Inferior"]];

const cabecalhoIngressos = (lotes = 2) => [
    ...COLUNAS_INGRESSO,
    ...Array.from({ length: lotes }, (_, i) => CAMPOS_LOTE.map((c) => `Lote ${i + 1} - ${c}`)).flat(),
];

const INGRESSOS_BASE: (string | number)[][] = [
    cabecalhoIngressos(),
    ["Inteira", "Arquibancada", "Inteira", "Pago", "Na compra", "Permitida", 1, 4, "1º lote", 500, 80, "10/12/2026 23:59", "2º lote", 500, 100, ""],
    [
        "Meia-entrada",
        "Arquibancada",
        "Meia-entrada",
        "Pago",
        "Na compra",
        "Não permitida",
        1,
        2,
        "1º lote",
        300,
        40,
        "10/12/2026 23:59",
        "2º lote",
        300,
        50,
        "",
    ],
    ["Inteira", "Cadeira Inferior", "Inteira", "Pago", "Na compra", "Permitida", 1, 4, "1º lote", 400, 120, "10/12/2026 23:59", "2º lote", 400, 150, ""],
    [
        "Meia-entrada",
        "Cadeira Inferior",
        "Meia-entrada",
        "Pago",
        "Na compra",
        "Não permitida",
        1,
        2,
        "1º lote",
        200,
        60,
        "10/12/2026 23:59",
        "2º lote",
        200,
        75,
        "",
    ],
];

const LEIA_ANTES = [
    ["Como preencher"],
    [""],
    ["Sessões", "Uma linha por data. Os horários ficam nas colunas Sessão 1, Sessão 2 e assim por diante. Data em dd/mm/aaaa e horário em hh:mm."],
    ["Grupos", "Um grupo por linha, como Arquibancada ou Cadeira Inferior. Cada grupo é criado em todas as sessões."],
    [
        "Ingressos",
        "Um ingresso por linha, com o nome do grupo igual ao da aba Grupos. Os lotes ficam na mesma linha, lado a lado: nome, estoque, valor e data limite.",
    ],
    ["Lotes", "Para mais lotes, repita as 4 colunas com o número seguinte (Lote 3 - Nome, Lote 3 - Estoque…). Data limite é opcional."],
    ["Estoque", "Só números, sem R$ (ex.: 500)."],
    ["Valor", "Em reais, com ou sem R$ (ex.: 80 ou R$ 80,00)."],
    [""],
    ["Opções aceitas"],
    ...Object.entries(OPCOES).map(([coluna, opcoes]) => [coluna, opcoes.join(", ")]),
    [""],
    ["Importante", "Se a planilha tiver algum erro, nada é criado. Ela só cria itens novos: o que já existe no evento não é apagado nem alterado."],
];

export type CenarioPlanilha =
    "valida" | "com-aviso" | "modelo-antigo" | "aba-ausente" | "datas" | "colunas" | "lotes" | "minimo-maximo" | "estoque-moeda" | "varios";

export const CENARIOS_PLANILHA: Array<{ id: CenarioPlanilha; rotulo: string }> = [
    { id: "valida", rotulo: "Planilha certa (3 sessões, 2 grupos, 4 ingressos)" },
    { id: "com-aviso", rotulo: "Certa, com um aviso" },
    { id: "modelo-antigo", rotulo: "Modelo antigo (abas em inglês)" },
    { id: "aba-ausente", rotulo: "Sem a aba Grupos" },
    { id: "datas", rotulo: "Data e horário fora do formato" },
    { id: "colunas", rotulo: "Coluna faltando e cabeçalho diferente" },
    { id: "lotes", rotulo: "Lotes fora da estrutura" },
    { id: "minimo-maximo", rotulo: "Mínimo maior que o máximo" },
    { id: "estoque-moeda", rotulo: "Estoque em formato de moeda" },
    { id: "varios", rotulo: "Vários erros juntos" },
];

const copia = <T>(m: T[][]) => m.map((l) => [...l]);

/** Monta o arquivo do modelo ou de um dos exemplos. */
export function montarPlanilha(cenario: CenarioPlanilha = "valida"): XLSX.WorkBook {
    let sessoes = copia(SESSOES_BASE);
    const grupos = copia(GRUPOS_BASE);
    let ingressos = copia(INGRESSOS_BASE);
    let nomes: [string, string, string] = ["Sessões", "Grupos", "Ingressos"];
    let semGrupos = false;
    let moeda = false;

    switch (cenario) {
        case "com-aviso":
            ingressos[3][11] = "20/12/2026 23:59";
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
            // "Mínimo por pessoa" escrito de outro jeito e "Transferência" apagada.
            ingressos = ingressos.map((l) => l.filter((_, i) => i !== 5));
            ingressos[0][5] = "Qtd. mínima";
            break;
        case "lotes":
            // Estoque e valor do lote 2 trocados no cabeçalho + lote 2 sem estoque numa linha.
            ingressos[0][13] = "Lote 2 - Valor";
            ingressos[0][14] = "Lote 2 - Estoque";
            ingressos[2][14] = "";
            ingressos[2][13] = 50;
            break;
        case "minimo-maximo":
            ingressos[1][6] = 6;
            ingressos[1][7] = 4;
            break;
        case "estoque-moeda":
            moeda = true;
            break;
        case "varios":
            sessoes = [
                ["Data", "Sessão 1", "Sessão 2", "Sessão 3"],
                ["18/12/2026", "10:00", "11h30", "15:00"],
            ];
            ingressos[1][6] = 6;
            ingressos[1][7] = 4;
            ingressos[4][1] = "Cadeira Inferor";
            moeda = true;
            break;
    }

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(LEIA_ANTES), "Leia antes");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(sessoes), nomes[0]);
    if (!semGrupos) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(grupos), nomes[1]);
    const ws = XLSX.utils.aoa_to_sheet(ingressos);
    if (moeda) {
        // Estoque formatado como moeda: o número está certo, mas a célula diz R$ (caso real dos testes).
        for (let r = 1; r < ingressos.length; r++) {
            for (const c of [9, 13]) {
                const cel = ws[XLSX.utils.encode_cell({ r, c })];
                if (cel) {
                    cel.z = '"R$" #,##0.00';
                    cel.w = `R$ ${Number(cel.v).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;
                }
            }
        }
        ws[XLSX.utils.encode_cell({ r: 1, c: 9 })] = { t: "s", v: "R$ 500,00" };
    }
    XLSX.utils.book_append_sheet(wb, ws, nomes[2]);
    if (cenario === "modelo-antigo") XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["tier"]]), "tiers");
    return wb;
}

const NOMES_ARQUIVO: Record<CenarioPlanilha, string> = {
    valida: "ingressos-selecao-feminina.xlsx",
    "com-aviso": "ingressos-selecao-feminina-v2.xlsx",
    "modelo-antigo": "importacao_evento_futebol_modelo_AWA.xlsx",
    "aba-ausente": "ingressos-sem-grupos.xlsx",
    datas: "ingressos-datas.xlsx",
    colunas: "ingressos-colunas.xlsx",
    lotes: "ingressos-lotes.xlsx",
    "minimo-maximo": "ingressos-limites.xlsx",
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

export interface Previa {
    sessoes: Array<{ data: string; hora: string }>;
    grupos: string[];
    ingressos: Array<Ingresso & { grupo: string }>;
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

function lerValor(c: Celula): number | null {
    if (!c) return null;
    if (c.t === "n" && typeof c.v === "number") return c.v;
    const t = String(c.v ?? "")
        .replace(/R\$\s?/i, "")
        .trim();
    if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(t)) return null;
    return Number(t.replace(/\./g, "").replace(",", "."));
}

const valorEmData = (dataHora: string) => {
    const [d, h] = dataHora.split(" ");
    const [dd, mm, aa] = d.split("/");
    return `${aa}${mm}${dd}${h ?? ""}`;
};

/** Lê o arquivo e valida tudo de uma vez, para a pessoa corrigir todos os pontos numa rodada só. */
export async function lerPlanilha(arquivo: File, existentes: Sessao[]): Promise<ResultadoLeitura> {
    const problemas: Problema[] = [];
    const previa: Previa = { sessoes: [], grupos: [], ingressos: [] };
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

    /* Abas */
    const porNome = new Map(wb.SheetNames.map((n) => [normal(n), n]));
    const faltando = ABAS.filter((a) => !porNome.has(normal(a)));
    if (faltando.length) {
        const antigas = ["sessions", "groups", "tickets", "tiers"].filter((n) => porNome.has(n));
        if (antigas.length >= 2) {
            add({
                gravidade: "erro",
                aba: "Arquivo",
                codigo: "modelo-antigo",
                titulo: "Essa planilha segue o modelo antigo",
                comoCorrigir: "As abas estão em inglês (sessions, groups, tickets). Baixe o modelo novo, copie os dados para ele e envie de novo.",
                naPlanilha: `Abas: ${wb.SheetNames.join(", ")}`,
            });
        } else {
            for (const aba of faltando) {
                add({
                    gravidade: "erro",
                    aba: "Arquivo",
                    codigo: "aba-ausente",
                    titulo: `Falta a aba ${aba}`,
                    comoCorrigir: "A planilha precisa das abas Sessões, Grupos e Ingressos, com esses nomes. Confira no modelo.",
                    naPlanilha: `Abas: ${wb.SheetNames.join(", ")}`,
                });
            }
        }
        return fim();
    }
    const aba = (a: (typeof ABAS)[number]) => wb.Sheets[porNome.get(normal(a))!];

    /** Acha as colunas pelo nome; aponta coluna com nome diferente (apelido) ou ausente. */
    const mapearColunas = (abaNome: (typeof ABAS)[number], cab: Celula[], esperadas: readonly string[]) => {
        const idx: Record<string, number> = {};
        const usadas = new Set<number>();
        for (const col of esperadas) {
            const i = cab.findIndex((c, k) => !usadas.has(k) && normal(texto(c)) === normal(col));
            if (i >= 0) {
                idx[col] = i;
                usadas.add(i);
            }
        }
        for (const col of esperadas) {
            if (idx[col] !== undefined) continue;
            const apelidos = (APELIDOS[col] ?? []).map(normal);
            const i = cab.findIndex((c, k) => !usadas.has(k) && apelidos.includes(normal(texto(c)).replace(/\./g, "").replace(/\s+/g, " ")));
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
                    titulo: "Coluna com nome diferente do modelo",
                    comoCorrigir: `Renomeie para “${col}”.`,
                    naPlanilha: texto(cab[i]),
                });
            } else {
                add({
                    gravidade: "erro",
                    aba: abaNome,
                    codigo: "coluna-ausente",
                    linha: 1,
                    coluna: col,
                    titulo: `Falta a coluna ${col}`,
                    comoCorrigir: "Inclua a coluna na linha 1 da aba, com esse nome, como no modelo.",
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
            titulo: "Falta a coluna Sessão 1",
            comoCorrigir: "Os horários ficam em colunas chamadas Sessão 1, Sessão 2 e assim por diante.",
        });
    }
    const existentesChave = new Set(existentes.map(chaveSessao));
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
                continue;
            }
            if (!data) continue;
            const chave = `${data} ${hora}`;
            if (vistas.has(chave)) {
                add({
                    gravidade: "erro",
                    aba: "Sessões",
                    codigo: "sessao-repetida",
                    linha: r + 1,
                    coluna: ch.nome,
                    celula: ref(r, ch.i),
                    titulo: "Sessão repetida na planilha",
                    comoCorrigir: `${data} às ${hora} aparece mais de uma vez. Deixe só uma.`,
                    naPlanilha: hora,
                });
                continue;
            }
            vistas.add(chave);
            if (existentesChave.has(chave)) {
                add({
                    gravidade: "erro",
                    aba: "Sessões",
                    codigo: "sessao-existe",
                    linha: r + 1,
                    coluna: ch.nome,
                    celula: ref(r, ch.i),
                    titulo: "Essa sessão já existe no evento",
                    comoCorrigir: `${data} às ${hora} já está no evento. Tire essa sessão da planilha: a criação por planilha não altera o que já existe.`,
                    naPlanilha: hora,
                });
                continue;
            }
            previa.sessoes.push({ data, hora });
        }
    });
    if (!previa.sessoes.length && !problemas.some((p) => p.aba === "Sessões")) {
        add({
            gravidade: "erro",
            aba: "Sessões",
            codigo: "sem-linhas",
            titulo: "Nenhuma sessão preenchida",
            comoCorrigir: "Preencha pelo menos uma data com um horário na aba Sessões.",
        });
    }

    /* Grupos */
    const lg = linhas(aba("Grupos"));
    const colG = mapearColunas("Grupos", lg[0] ?? [], ["Nome do grupo"]);
    if (colG["Nome do grupo"] !== undefined) {
        lg.slice(1).forEach((l, k) => {
            const c = l[colG["Nome do grupo"]];
            if (vazia(c)) return;
            const nome = texto(c);
            if (previa.grupos.some((g) => normal(g) === normal(nome))) {
                add({
                    gravidade: "erro",
                    aba: "Grupos",
                    codigo: "grupo-repetido",
                    linha: k + 2,
                    coluna: "Nome do grupo",
                    celula: ref(k + 1, colG["Nome do grupo"]),
                    titulo: "Grupo repetido",
                    comoCorrigir: `“${nome}” aparece mais de uma vez. Cada grupo entra uma vez só e é criado em todas as sessões.`,
                    naPlanilha: nome,
                });
                return;
            }
            previa.grupos.push(nome);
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

    // Lotes: grupos de 4 colunas "Lote N - Campo", lado a lado e nesta ordem.
    const lotes = new Map<number, Partial<Record<(typeof CAMPOS_LOTE)[number], number>> & { ordem: string[]; primeira: number }>();
    cabI.forEach((c, i) => {
        const m = normal(texto(c)).match(/^lote\s*(\d+)\s*[-–—:]?\s*(nome|estoque|valor|data limite)$/);
        if (!m) return;
        const n = +m[1];
        const campo = CAMPOS_LOTE.find((x) => normal(x) === m[2])!;
        const l = lotes.get(n) ?? { ordem: [], primeira: i };
        l[campo] = i;
        l.ordem.push(campo);
        lotes.set(n, l);
    });
    const numeros = [...lotes.keys()].sort((a, b) => a - b);
    if (!numeros.length) {
        add({
            gravidade: "erro",
            aba: "Ingressos",
            codigo: "sem-lotes",
            linha: 1,
            titulo: "Faltam as colunas de lote",
            comoCorrigir: "Cada lote usa 4 colunas: Lote 1 - Nome, Lote 1 - Estoque, Lote 1 - Valor e Lote 1 - Data limite.",
        });
    }
    numeros.forEach((n, k) => {
        if (n !== k + 1) {
            add({
                gravidade: "erro",
                aba: "Ingressos",
                codigo: "lote-sequencia",
                linha: 1,
                coluna: `Lote ${n}`,
                titulo: `Falta o lote ${k + 1} antes do lote ${n}`,
                comoCorrigir: "Numere os lotes em sequência: 1, 2, 3…",
            });
        }
        const l = lotes.get(n)!;
        for (const campo of ["Nome", "Estoque", "Valor"] as const) {
            if (l[campo] === undefined) {
                add({
                    gravidade: "erro",
                    aba: "Ingressos",
                    codigo: "lote-coluna-ausente",
                    linha: 1,
                    coluna: `Lote ${n} - ${campo}`,
                    titulo: `Falta a coluna Lote ${n} - ${campo}`,
                    comoCorrigir: "Cada lote precisa das colunas de nome, estoque e valor. Data limite é opcional.",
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
                comoCorrigir: "Deixe as colunas de cada lote lado a lado, nesta ordem: nome, estoque, valor e data limite.",
                naPlanilha: l.ordem.join(", "),
            });
        }
    });

    const primeiraSessao = previa.sessoes.map((s) => valorEmData(`${s.data} ${s.hora}`)).sort()[0];
    const chavesIngresso = new Set<string>();

    li.slice(1).forEach((l, k) => {
        const r = k + 1;
        const linha = r + 1;
        if (vaziaLinha(l)) return;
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
        const val = (col: string) => (colI[col] !== undefined ? texto(l[colI[col]]) : "");

        const nome = val("Nome do ingresso");
        if (colI["Nome do ingresso"] !== undefined && !nome)
            erro("obrigatorio", "Nome do ingresso", colI["Nome do ingresso"], "Nome do ingresso em branco", "Preencha o nome que aparece para quem compra.");

        const grupo = val("Grupo");
        if (colI.Grupo !== undefined) {
            if (!grupo) erro("obrigatorio", "Grupo", colI.Grupo, "Grupo em branco", "Preencha com um grupo da aba Grupos.");
            else if (previa.grupos.length && !previa.grupos.some((g) => normal(g) === normal(grupo)))
                erro(
                    "grupo-inexistente",
                    "Grupo",
                    colI.Grupo,
                    "Grupo não está na aba Grupos",
                    `Use o nome igual ao da aba Grupos (${previa.grupos.join(", ")}) ou inclua o grupo lá.`,
                );
        }

        for (const col of ["Tipo", "Modalidade", "Atribuição", "Transferência"] as const) {
            if (colI[col] === undefined) continue;
            const v = val(col);
            if (!v) erro("obrigatorio", col, colI[col], `${col} em branco`, `Use uma destas opções: ${OPCOES[col].join(", ")}.`);
            else if (!OPCOES[col].some((o) => normal(o) === normal(v)))
                erro("opcao", col, colI[col], `${col} fora das opções`, `Use uma destas opções: ${OPCOES[col].join(", ")}.`);
        }

        const minimo = colI["Mínimo por pessoa"] !== undefined ? lerInteiro(l[colI["Mínimo por pessoa"]]) : null;
        const maximo = colI["Máximo por pessoa"] !== undefined ? lerInteiro(l[colI["Máximo por pessoa"]]) : null;
        for (const [col, v] of [
            ["Mínimo por pessoa", minimo],
            ["Máximo por pessoa", maximo],
        ] as const) {
            if (colI[col] !== undefined && (v === null || v < 1))
                erro("quantidade", col, colI[col], `${col} precisa ser 1 ou mais`, "Use um número inteiro, sem casas decimais, como 4.");
        }
        if (minimo !== null && maximo !== null && minimo > maximo) {
            erro(
                "minimo-maximo",
                "Mínimo por pessoa",
                colI["Mínimo por pessoa"],
                "Mínimo maior que o máximo por pessoa",
                `O mínimo (${minimo}) precisa ser igual ou menor que o máximo (${maximo}). Ajuste um dos dois.`,
            );
        }

        const lotesIngresso: Ingresso["lotes"] = [];
        for (const n of numeros) {
            const cols = lotes.get(n)!;
            const cel = (c: (typeof CAMPOS_LOTE)[number]) => (cols[c] !== undefined ? l[cols[c]!] : undefined);
            const usados = CAMPOS_LOTE.filter((c) => !vazia(cel(c)));
            if (!usados.length) continue;
            const faltam = (["Nome", "Estoque", "Valor"] as const).filter((c) => cols[c] !== undefined && vazia(cel(c)));
            if (faltam.length) {
                erro(
                    "lote-incompleto",
                    `Lote ${n} - ${faltam[0]}`,
                    cols[faltam[0]],
                    `Lote ${n} incompleto`,
                    `${faltam.length > 1 ? "Faltam" : "Falta"} ${faltam.map((f) => f.toLowerCase()).join(" e ")}. Preencha nome, estoque e valor do lote, ou apague as células dele nesta linha.`,
                );
                continue;
            }
            const cEst = cel("Estoque");
            let estoque: number | null = null;
            if (pareceMoeda(cEst)) {
                erro(
                    "estoque-moeda",
                    `Lote ${n} - Estoque`,
                    cols.Estoque,
                    "Estoque em formato de moeda",
                    "O estoque é uma quantidade. Tire o R$ e o formato de moeda da célula e use só números, como 500.",
                );
            } else {
                estoque = lerInteiro(cEst);
                if (estoque === null)
                    erro(
                        "estoque",
                        `Lote ${n} - Estoque`,
                        cols.Estoque,
                        "Estoque precisa ser um número inteiro",
                        "Use só números, sem R$ nem vírgula, como 500.",
                    );
            }
            const valor = lerValor(cel("Valor"));
            if (valor === null) erro("valor", `Lote ${n} - Valor`, cols.Valor, "Valor fora do formato", "Use um valor em reais, como 80 ou R$ 80,00.");
            let dataLimite = "";
            const cLim = cel("Data limite");
            if (!vazia(cLim)) {
                const d = lerDataHora(cLim);
                if (!d)
                    erro(
                        "data-limite",
                        `Lote ${n} - Data limite`,
                        cols["Data limite"],
                        "Data limite fora do formato",
                        "Use dd/mm/aaaa hh:mm, como 10/12/2026 23:59. Ou deixe em branco.",
                    );
                else {
                    dataLimite = d;
                    if (primeiraSessao && valorEmData(d) > primeiraSessao) {
                        add({
                            gravidade: "aviso",
                            aba: "Ingressos",
                            codigo: "data-limite-depois",
                            linha,
                            coluna: `Lote ${n} - Data limite`,
                            celula: ref(r, cols["Data limite"]!),
                            titulo: "Data limite depois da primeira sessão",
                            comoCorrigir: "Nessa sessão, o lote fica à venda até o horário dela. Se não for o que você quer, ajuste a data.",
                            naPlanilha: d,
                        });
                    }
                }
            }
            if (estoque !== null && valor !== null) lotesIngresso.push({ id: `l${n}`, nome: texto(cel("Nome")), estoque, valor, dataLimite });
        }
        if (numeros.length && !lotesIngresso.length && ok)
            erro("sem-lote", "Lote 1 - Nome", lotes.get(numeros[0])?.Nome, "Ingresso sem lote", "Preencha pelo menos o lote 1 (nome, estoque e valor).");

        const chave = `${normal(grupo)}|${normal(nome)}`;
        if (nome && grupo && chavesIngresso.has(chave))
            erro(
                "ingresso-repetido",
                "Nome do ingresso",
                colI["Nome do ingresso"],
                "Ingresso repetido no mesmo grupo",
                `Já existe “${nome}” em ${grupo}. Mude o nome ou tire a linha.`,
            );
        chavesIngresso.add(chave);

        if (ok) {
            previa.ingressos.push({
                id: `i${r}`,
                nome,
                grupo: previa.grupos.find((g) => normal(g) === normal(grupo)) ?? grupo,
                tipo: OPCOES.Tipo.find((o) => normal(o) === normal(val("Tipo"))) ?? val("Tipo"),
                modalidade: OPCOES.Modalidade.find((o) => normal(o) === normal(val("Modalidade"))) ?? val("Modalidade"),
                atribuicao: OPCOES.Atribuição.find((o) => normal(o) === normal(val("Atribuição"))) ?? val("Atribuição"),
                transferencia: OPCOES.Transferência.find((o) => normal(o) === normal(val("Transferência"))) ?? val("Transferência"),
                minimo: minimo ?? 1,
                maximo: maximo ?? 1,
                lotes: lotesIngresso,
            });
        }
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

    // Grupo sem ingresso: não bloqueia, mas vira grupo vazio em todas as sessões.
    for (const g of previa.grupos) {
        if (!previa.ingressos.some((i) => i.grupo === g) && !problemas.some((p) => p.gravidade === "erro" && p.aba === "Ingressos")) {
            add({
                gravidade: "aviso",
                aba: "Grupos",
                codigo: "grupo-vazio",
                coluna: "Nome do grupo",
                titulo: `${g} sem ingressos`,
                comoCorrigir: "O grupo será criado vazio em todas as sessões. Se não for isso, inclua ingressos para ele ou tire o grupo da planilha.",
                naPlanilha: g,
            });
        }
    }

    const temErro = problemas.some((p) => p.gravidade === "erro");
    return { problemas, previa, estrutura: temErro ? null : montarEstrutura(previa) };
}

/** Cada grupo da planilha é criado em todas as sessões, com os mesmos ingressos e lotes. */
function montarEstrutura(previa: Previa): Sessao[] {
    const base = Date.now().toString(36);
    return previa.sessoes.map((s, si) => {
        const sid = `imp-${base}-s${si}`;
        return {
            id: sid,
            data: s.data,
            hora: s.hora,
            grupos: previa.grupos.map((g, gi): Grupo => {
                const gid = `${sid}-g${gi}`;
                return {
                    id: gid,
                    nome: g,
                    ingressos: previa.ingressos
                        .filter((i) => i.grupo === g)
                        .map(({ grupo: _grupo, ...i }, ii) => ({
                            ...i,
                            id: `${gid}-i${ii}`,
                            lotes: i.lotes.map((l, li) => ({ ...l, id: `${gid}-i${ii}-l${li}` })),
                        })),
                };
            }),
        };
    });
}
