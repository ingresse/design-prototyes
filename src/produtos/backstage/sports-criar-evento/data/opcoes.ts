import type { Transferencia } from "@/plataforma";
import type { Vocabulario } from "./vocabulario";
import type { DescontoLegal, IdadeCalculadaEm, Presenca, SecaoId, Sexo, TipoDeResposta } from "./tipos";

/* ------------------------------------------------------------------ */
/*  Opções, ajudas (?) e mensagens da criação de evento esportivo      */
/*  Vocabulário: evento, inscrição, atleta, lote; os nomes dos níveis  */
/*  vêm de data/vocabulario.ts. Nunca ingresso, portador ou setor.     */
/* ------------------------------------------------------------------ */

export interface Opcao<T extends string = string> {
    id: T;
    label: string;
}

/** v0.68 (SCE-337): moedas do AWA (Criar evento › Moeda), com o Real brasileiro como padrão. */
export const MOEDA_PADRAO = "BRL";
export const MOEDAS: Opcao[] = [
    { id: "USD", label: "Dólar americano (US$)" },
    { id: "BRL", label: "Real brasileiro (R$)" },
    { id: "EUR", label: "Euro (€)" },
    { id: "MXN", label: "Peso mexicano (MX$)" },
    { id: "UYU", label: "Peso uruguaio ($U)" },
    { id: "GBP", label: "Libra esterlina (£)" },
];

export const ESPORTES: Opcao[] = [
    { id: "corrida-de-rua", label: "Corrida de rua" },
    { id: "trail-run", label: "Trail run" },
    { id: "ciclismo-de-estrada", label: "Ciclismo de estrada" },
    { id: "mtb", label: "MTB" },
    { id: "triatlo", label: "Triatlo" },
    { id: "natacao", label: "Natação" },
    { id: "duatlo", label: "Duatlo" },
    { id: "caminhada", label: "Caminhada" },
    { id: "outro", label: "Outro" },
];

export const TIPOS_DE_MODALIDADE: Opcao[] = [
    // v0.29: lista maior, com busca por proximidade no campo (exemplos do protótipo).
    { id: "1k", label: "1K" },
    { id: "3k", label: "3K" },
    { id: "5k", label: "5K" },
    { id: "6k", label: "6K" },
    { id: "7k", label: "7K" },
    { id: "8k", label: "8K" },
    { id: "10k", label: "10K" },
    { id: "12k", label: "12K" },
    { id: "15k", label: "15K" },
    { id: "21k", label: "21K – Meia maratona" },
    { id: "25k", label: "25K" },
    { id: "42k", label: "42K – Maratona" },
    { id: "ultra-50k", label: "50K – Ultramaratona" },
    { id: "revezamento", label: "Corrida de revezamento" },
    { id: "obstaculos", label: "Corrida de obstáculos" },
    { id: "duatlo", label: "Duatlo" },
    { id: "aquatlo", label: "Aquatlo" },
    { id: "triatlo-sprint", label: "Triatlo sprint" },
    { id: "triatlo-olimpico", label: "Triatlo olímpico" },
    { id: "trail-curto", label: "Trail curto" },
    { id: "trail-longo", label: "Trail longo" },
    { id: "mtb-xco", label: "MTB XCO" },
    { id: "mtb-maratona", label: "MTB maratona" },
    { id: "ciclismo-estrada", label: "Ciclismo de estrada" },
    { id: "cross-country", label: "Cross country" },
    { id: "aguas-abertas", label: "Natação águas abertas" },
    { id: "kids", label: "Kids" },
    { id: "caminhada", label: "Caminhada" },
    { id: "outro", label: "Outro" },
];

export const SEXOS: Opcao<Sexo>[] = [
    { id: "todos", label: "Todos" },
    { id: "feminino", label: "Feminino" },
    { id: "masculino", label: "Masculino" },
];

/** RN-03: o padrão é o final do ano do evento, como nas federações. */
export const IDADE_CALCULADA_EM: Opcao<IdadeCalculadaEm>[] = [
    { id: "fim-do-ano", label: "Final do ano do evento" },
    { id: "dia-do-evento", label: "Dia do evento" },
    { id: "dia-da-compra", label: "Dia da compra" },
];

export const DESCONTOS: Opcao<DescontoLegal>[] = [
    { id: "nenhum", label: "Nenhum" },
    { id: "idoso", label: "Idoso 50%" },
    { id: "pcd", label: "PCD 40%" },
];

export const TRANSFERENCIAS: Opcao<Transferencia>[] = [
    { id: "sempre", label: "Sempre" },
    { id: "compra", label: "Só na compra" },
    { id: "nunca", label: "Nunca" },
];

export const TIPOS_DE_RESPOSTA: Opcao<TipoDeResposta>[] = [
    { id: "texto-curto", label: "Texto curto" },
    { id: "texto-longo", label: "Texto longo" },
    { id: "selecao-unica", label: "Seleção única" },
    { id: "lista-suspensa", label: "Lista suspensa" },
    { id: "multipla", label: "Múltipla escolha" },
    { id: "data", label: "Data" },
    { id: "numero", label: "Número" },
];

export const PRESENCAS: Opcao<Presenca | "nao">[] = [
    { id: "obrigatoria", label: "Obrigatória" },
    { id: "opcional", label: "Opcional" },
    { id: "nao", label: "Não aparece" },
];

/** Seções na ordem da tela (v0.2: sem "Kit e produtos"). O título da seção dos níveis vem do vocabulário. */
export const IDS_DAS_SECOES: SecaoId[] = ["evento", "modalidades", "inscricao", "vendas"];

export const TITULO_VENDAS = "Aberturas de vendas";

export const TITULO_FORMULARIO = "Formulário de inscrição";

export const secoes = (t: Vocabulario): { id: SecaoId; titulo: string }[] => [
    { id: "evento", titulo: "Evento" },
    { id: "modalidades", titulo: t.tituloDaSecao },
    { id: "inscricao", titulo: TITULO_FORMULARIO },
    { id: "vendas", titulo: TITULO_VENDAS },
];

export const labelDe = <T extends string>(opcoes: Opcao<T>[], id: string) => opcoes.find((o) => o.id === id)?.label ?? "";

/** Ajudas do ícone (?) que não citam os níveis (as que citam ficam em data/vocabulario.ts). */
/** v0.19 (SCE-238): regras da inscrição do evento. */
export const SIM_NAO: Opcao<"sim" | "nao">[] = [
    { id: "nao", label: "Não" },
    { id: "sim", label: "Sim" },
];

/** v0.18 (SCE-234): quem pode ser o atleta da inscrição (atribuição). */
export const ATRIBUICOES: Opcao<"qualquer" | "comprador">[] = [
    { id: "qualquer", label: "Quem compra ou outra pessoa" },
    { id: "comprador", label: "Somente quem compra" },
];

export const AJUDA = {
    pcd: "PCD é uma lista de documentos aprovados. O atleta pede a participação pelo formulário de participação do evento, com laudo; depois da aprovação, o documento entra na lista e ele pode se inscrever nesta categoria.",
    sexo: "Quem pode se inscrever pelo sexo do cadastro do atleta. Com idade definida, o atleta precisa atender às duas regras.",
    atleta:
        "Outra pessoa pode ter conta ou não: na compra, quem não tem conta é cadastrado como dependente de quem compra. Com \"Somente quem compra\", cada pedido tem 1 inscrição, para o próprio comprador.",
    idadeCalculadaEm:
        "Data usada para calcular a idade do atleta. Federações costumam usar o final do ano do evento (31/12): quem faz 18 até 31/12 já conta como 18.",
    descontoLegal: "Desconto previsto em lei (idoso 50%, PCD 40%). A taxa de serviço é cobrada proporcionalmente. Não soma com cupom: vale o maior.",
    transferencia: "Define se o atleta pode passar a inscrição para outra pessoa: sempre, só durante a compra ou nunca.",
};

/** Mensagens de erro que não citam os níveis: dizem o motivo e como corrigir (HintText do campo). */
export const MSG = {
    /* v0.51 (SCE-307): aberturas de vendas */
    semAbertura: "Crie uma abertura de vendas: sem ela, as inscrições não abrem",
    aberturaNome: "Dê um nome à abertura",
    aberturaInicio: "Informe quando as vendas começam",
    aberturaFim: "Informe quando as vendas terminam",
    aberturaFimAntes: "O fim precisa ser depois do início",
    cfgPublico: "Escolha para quem vender",
    cfgCanais: "Escolha ao menos um canal",
    nomeDoEvento: "Informe o nome do evento",
    esporte: "Escolha o esporte",
    dataInvalida: "Informe uma data válida",
    dataPassada: "A data precisa ser futura",
    descricaoLonga: "Passou do limite. Use até 30.000 caracteres na descrição",
    terminoVazio: "Informe quando a prova termina",
    terminoAntes: "O término precisa ser depois da largada",
    idadeAbaixoDoEvento: (min: number) => `A idade mínima do evento é ${min} anos. Ajuste a faixa etária para começar em ${min} ou mais`,
    localVazio: "Busque e escolha o local da largada",
    localFalhou: "Não foi possível buscar agora. Tente de novo em instantes",
    maiorQueZero: "Informe um número maior que zero",
    /** v0.15: vagas da modalidade são obrigatórias (sem "Sem limite"). */
    vagasDaModalidade: "Informe as vagas da modalidade",
    faixaEtaria: "A idade mínima precisa ser menor ou igual à máxima",
    umOuMais: "Informe 1 ou mais",
    nomeDoLote: "Informe o nome do lote",
    valorInvalido: "Informe um valor válido",
    dataLimitePassada: "A data limite precisa ser futura",
    // v0.70 (SCE-341, SCE-342)
    dataLimiteObrigatoria: "Informe a quantidade ou a data limite: sem uma delas, o próximo lote não começa",
    ultimoLoteAntesDoFim: "O último lote termina antes do fim das vendas: depois dessa data, esta inscrição para de vender",
    dataLimiteForaDeOrdem: "Escolha uma data depois da data limite do lote anterior",
    loteAcimaDaModalidade: (vagas: number, nome: string) => `Informe até ${vagas.toLocaleString("pt-BR")}: são as vagas de ${nome}`,
    /** v0.8: lote copiado ou duplicado que ainda não foi revisado. Não impede publicar. */
    loteARevisar: "Lote copiado: confira quantidade, valor e data limite",
    faltaPreencher: "Falta preencher",
    textoDaPergunta: "Escreva a pergunta",
    opcaoVazia: "Dê um nome à opção",
    semOpcao: "Adicione ao menos uma opção",
    opcoesEsgotadas: "Todas as opções estão com quantidade 0. Aumente a quantidade ou deixe a pergunta opcional",
    revisarData: "Revise esta data",
    /** v0.16 (SCE-215): data que não vem na cópia do evento. */
    insiraData: "Insira a data",
    /** v0.19 (SCE-239): limite da categoria acima do limite do evento. */
    limiteAcimaDoEvento: (n: number) => `Use um número de 1 a ${n}, o limite do evento`,
    limiteDoEvento: "Informe quantas inscrições cada comprador pode fazer no evento",
    /** v0.20 (SCE-242): inscrição única por atleta + sem compra para outro atleta = limite 1. */
    limiteUnico:
        "O limite precisa ser 1: cada atleta só pode ter uma inscrição no evento e a compra para terceiros está desligada, então cada comprador só consegue inscrever a si mesmo, uma vez",
    trocaInicioVazio: "Informe quando a troca de titularidade começa",
    trocaFimVazio: "Informe até quando a troca de titularidade é permitida",
    trocaFimAntes: "O fim precisa ser depois do início",
    trocaDepoisDaLargada: "A troca precisa terminar até a largada do evento",
    /** v0.73 (SCE-352): o início da troca, quando informado, não pode ser no passado. */
    trocaInicioPassado: "Escolha uma data a partir de agora ou deixe em branco para valer desde a compra",
    /** v0.18 (SCE-236): categoria só para PCD num evento com o formulário de participação desativado. */
    formularioPcdInativo: "Ative o formulário de participação do evento: sem ele, ninguém consegue pedir para participar como PCD",
};

export const LIMITE_NOME = 70;
/** Texto dos itens fora do escopo do protótipo (menus do AWA). */
export const FORA_DO_ESCOPO = "Fora do escopo do protótipo";

