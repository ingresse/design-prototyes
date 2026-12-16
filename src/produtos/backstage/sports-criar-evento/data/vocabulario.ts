import { useSyncExternalStore } from "react";

/* ------------------------------------------------------------------ */
/*  Vocabulário dos dois níveis do catálogo (SCE-80 a SCE-84)          */
/*                                                                     */
/*  A nomenclatura está em definição: o protótipo troca os nomes dos   */
/*  níveis sem mudar a estrutura, para o teste com produtores e o time */
/*  TS. Toda frase que cita um nível sai daqui, inteira, com artigo,   */
/*  gênero e plural do substantivo da variante (como o                 */
/*  textos-criar-evento do AWA). Nenhuma tela escreve "modalidade" ou  */
/*  "categoria" por conta própria.                                     */
/*                                                                     */
/*  Nível 1: o agrupador (no código, `Modalidade`).                    */
/*  Nível 2: o que o atleta compra, com regras e lotes (`Categoria`).  */
/* ------------------------------------------------------------------ */

export type VarianteDeNomes = "modalidade-categoria" | "prova-categoria" | "percurso-categoria" | "categoria-modalidade";

export const VARIANTE_PADRAO: VarianteDeNomes = "modalidade-categoria";

interface Substantivo {
    um: string;
    muitos: string;
    genero: "f" | "m";
}

const MODALIDADE: Substantivo = { um: "modalidade", muitos: "modalidades", genero: "f" };
const CATEGORIA: Substantivo = { um: "categoria", muitos: "categorias", genero: "f" };
const PROVA: Substantivo = { um: "prova", muitos: "provas", genero: "f" };
const PERCURSO: Substantivo = { um: "percurso", muitos: "percursos", genero: "m" };

const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Palavras que concordam com o gênero do substantivo. */
const concordancia = (g: "f" | "m") =>
    g === "f"
        ? { a: "a", as: "as", da: "da", das: "das", na: "na", nas: "nas", uma: "uma", nenhuma: "nenhuma", nesta: "nesta", desta: "desta", esta: "esta", outra: "outra", outras: "outras", nova: "nova", toda: "toda", todas: "todas", algumas: "algumas", primeira: "primeira", ela: "ela", removida: "removida", duplicada: "duplicada", criada: "criada", esgotada: "esgotada" }
        : { a: "o", as: "os", da: "do", das: "dos", na: "no", nas: "nos", uma: "um", nenhuma: "nenhum", nesta: "neste", desta: "deste", esta: "este", outra: "outro", outras: "outros", nova: "novo", toda: "todo", todas: "todos", algumas: "alguns", primeira: "primeiro", ela: "ele", removida: "removido", duplicada: "duplicado", criada: "criado", esgotada: "esgotado" };

/** Frases que mudam de sentido por variante (no legado, o 1º nível é o agrupador e o 2º é o que se compra). */
interface Explicacoes {
    subtituloDaSecao: string;
    ajudaDoTipo: string;
    placeholderNivel1: string;
    placeholderNivel2: string;
    /** Linha curta do seletor de protótipo. */
    descricaoDaVariante: string;
    /** Tour (RN-11): o que é cada nível, com exemplo. */
    tourNivel1: string;
    tourNivel2: string;
}

const montar = (n1: Substantivo, n2: Substantivo, ex: Explicacoes) => {
    const a1 = concordancia(n1.genero);
    const a2 = concordancia(n2.genero);
    const conta = (n: number, s: Substantivo) => (n === 1 ? `1 ${s.um}` : `${n} ${s.muitos}`);
    return {
        nivel1: { um: n1.um, muitos: n1.muitos, Um: maiuscula(n1.um), Muitos: maiuscula(n1.muitos), genero: n1.genero },
        nivel2: { um: n2.um, muitos: n2.muitos, Um: maiuscula(n2.um), Muitos: maiuscula(n2.muitos), genero: n2.genero },
        ...ex,

        /* Seção e passo */
        tituloDaSecao: `${maiuscula(n1.muitos)} e ${n2.muitos}`,
        tituloDosCartoes: maiuscula(n1.muitos),

        /* Nível 1 */
        vazioNivel1: `${maiuscula(a1.nenhuma)} ${n1.um} ainda`,
        // v0.83 (validação Unlimited, 07/12): deixar claro o que é cada nível (criaram "Age Group" como modalidade).
        vazioNivel1Descricao: `Ex.: 5 km, 10 km. Faixa etária e PCD são ${n2.muitos}, dentro ${a1.da} ${n1.um}.`,
        adicionarNivel1: `Adicionar ${n1.um}`,
        nivel1N: (i: number) => `${maiuscula(n1.um)} ${i}`,
        nivel1SemNome: `${maiuscula(n1.um)} sem nome`,
        nivel1Nome: (nome: string) => `${maiuscula(n1.um)} ${nome}`,
        nivel1Removida: (nome: string) => `${nome} ${a1.removida}`,
        nivel1Duplicada: (nome: string, qtdNivel2: number) => `${nome} ${a1.duplicada} com ${conta(qtdNivel2, n2)}`,
        removerNivel1: `Remover ${n1.um}`,
        duplicarNivel1: `Duplicar ${n1.um}`,
        tipoDoNivel1: `Tipo de ${n1.um}`,
        vagasDoNivel1: `Vagas ${a1.da} ${n1.um}`,
        /* v0.70 (SCE-341): quantidade do lote opcional, com as vagas do nível 1 como teto. */
        vagaNoNivel1: `vaga ${a1.na} ${n1.um}`,
        vagasDisponiveisNoNivel1: `vagas disponíveis ${a1.na} ${n1.um}`,
        asVagasDoNivel1: `as vagas ${a1.da} ${n1.um}`,
        ajudaVagasNivel1: `Total de inscrições ${a1.nesta} ${n1.um}, somando ${a2.as} ${n2.muitos}.`,

        novaNivel1: `${maiuscula(a1.nova)} ${n1.um}`,
        /* v0.5: editar no cartão, duplicar com escolha, ordem por arraste */
        editarNivel1: `Editar ${n1.um}`,
        confirmarAlteracoesNivel1: `Confirmar alterações ${a1.da} ${n1.um}?`,
        confirmarAlteracoesDescricao: (nome: string) => `O que muda em ${nome}:`,
        alteracoesSalvas: (nome: string) => `Alterações salvas em ${nome}`,
        duplicarNivel1Titulo: (nome: string) => `Duplicar ${n1.um} ${nome}`,
        duplicarNivel1Descricao: `Marque ${a2.as} ${n2.muitos} que vão para a cópia.`,
        oQueLevar: "O que levar",
        somenteNivel2: `Somente ${a2.as} ${n2.muitos}`,
        somenteNivel2Dica: "",
        nivel2EFormulario: `${maiuscula(n2.muitos)} e formulário de inscrição`,
        nivel2EFormularioDicaDuplicar: "Com as mesmas perguntas.",
        nivel2EFormularioDicaCopiar: "Com as perguntas do evento.",
        nivel2Marcadas: (marcadas: number, total: number) => `${marcadas} de ${total} ${total === 1 ? n2.um : n2.muitos}`,
        ordemNivel1Titulo: "Mudar a ordem?",
        ordemNivel1Texto: (nome: string) => `${nome} muda de posição no evento.`,
        ordemNivel2Titulo: "Mudar a ordem?",
        ordemNivel2Texto: (nome: string, nomeNivel1: string) => `${nome} muda de posição em ${nomeNivel1}.`,
        criarNivel1: `Criar ${n1.um}`,
        // v0.4: ${n1.um} nova nasce sem ${n2.muitos} (a "Geral" automática saiu, RN-10 revogada).
        nivel1Criada: (nome: string) => `${nome} ${a1.criada}`,
        criarNivel1Descricao: `Ex.: 5 km, 10 km. Faixa etária e PCD são ${n2.muitos}, criad${a2.as} depois.`,

        /* Nível 2 */
        listaNivel2: maiuscula(n2.muitos),
        nivel2De: (nomeNivel1: string) => `${maiuscula(n2.muitos)} de ${nomeNivel1}`,
        adicionarNivel2: `Adicionar ${n2.um}`,
        vazioNivel2: `${maiuscula(a2.nenhuma)} ${n2.um} ${a1.nesta} ${n1.um}`,
        vazioNivel2Descricao: "Ex.: Geral, 60+, PCD.",
        criarPrimeiraNivel2: `Criar ${a2.a} ${a2.primeira} ${n2.um} ${a1.desta} ${n1.um}`,
        nivel2SemNome: `${maiuscula(n2.um)} sem nome`,
        nivel2Nome: (nome: string) => `${maiuscula(n2.um)} ${nome}`,
        novaNivel2: `${maiuscula(a2.nova)} ${n2.um}`,
        nivel2Removida: (nome: string) => `${nome} ${a2.removida}`,
        removerNivel2: `Remover ${n2.um}`,
        duplicarNivel2: `Duplicar ${n2.um}`,
        editarNivel2: (nome: string) => `Editar ${nome}`,
        nomeDoNivel2: `Nome ${a2.da} ${n2.um}`,
        nomeDoNivel1: `Nome ${a1.da} ${n1.um}`,
        /* v0.7: cópia guiada (SCE-180 a SCE-184) */
        guiadaEscolherTitulo: "Escolher o que trazer",
        guiadaEscolherDescricao: "Desmarque o que não entra neste evento.",
        guiadaRevisarTitulo: `Revisar ${n1.muitos}, ${n2.muitos} e lotes`,
        guiadaRevisarDescricao: "Confira os lotes copiados.",
        guiadaRevisarNivel2: `Revisar ${a2.a} ${n2.um} e os lotes`,
        guiadaConfirmarTitulo: "Confirmar alterações?",
        guiadaConfirmarDescricao: "O que mudou em relação à cópia:",
        guiadaConcluida: `${maiuscula(n1.muitos)} e ${n2.muitos} conferid${a1.as}`,
        duplicarNivel2Titulo: (nome: string) => `Duplicar ${n2.um} ${nome}`,
        duplicarNivel1EscolherDescricao: `Marque ${a2.as} ${n2.muitos} que vão para a cópia.`,
        copiarNivel1EscolherDescricao: "Escolha o evento e marque o que trazer.",
        desfazerCopia: "Desfazer a cópia",
        copiaDesfeita: "Cópia desfeita",
        ajustar: "Revisar",
        lotesParaRevisar: (n: number) => (n === 1 ? "1 lote para revisar" : `${n} lotes para revisar`),
        camposEmBranco: (n: number) => (n === 1 ? "1 campo em branco" : `${n} campos em branco`),
        vagasDoNivel2: `Vagas ${a2.da} ${n2.um}`,
        ajudaVagasNivel2: `Limite só ${a2.desta} ${n2.um}.`,
        ajudaIdadeMinima: `Vale para ${a2.todas} ${a2.as} ${n2.muitos}.`,
        ajudaFaixaEtaria: "Em branco, sem limite.",
        dicaMaximoPorPedido: `Quantas inscrições ${a2.desta} ${n2.um} cabem num pedido.`,
        faltamAjustes: (n: number) => (n === 1 ? `Falta 1 ajuste ${a2.nesta} ${n2.um}` : `Faltam ${n} ajustes ${a2.nesta} ${n2.um}`),

        colunaNivel2: maiuscula(n2.um),
        voltarParaNivel1: (nome: string) => `Voltar para ${nome}`,
        concluirNivel2: `Concluir ${n2.um}`,
        // v0.17 (SCE-228): criação de categoria com salvar explícito e confirmação ao sair sem salvar.
        salvarNivel2: `Salvar ${n2.um}`,
        nivel2Salva: (nome: string) => `${maiuscula(n2.um)} ${nome} ${a2.criada}`,
        sairSemSalvarTitulo: "Sair sem salvar?",
        sairSemSalvarTexto: "O que você preencheu será perdido.",
        preenchaObrigatorios: (n: number) => (n === 1 ? "Preencha 1 campo obrigatório para salvar" : `Preencha ${n} campos obrigatórios para salvar`),
        informacoesDoNivel2: `Informações ${a2.da} ${n2.um}`,
        menuInscricoes: "Inscrições",

        /* Mensagens de erro (dizem o motivo e como corrigir) */
        msgNomeNivel1: `Informe o nome ${a1.da} ${n1.um}`,
        msgNivel1Repetida: `Já existe ${a1.uma} ${n1.um} com esse nome`,
        msgTipoNivel1: `Escolha o tipo de ${n1.um}`,
        msgSemNivel1: `Adicione ao menos ${a1.uma} ${n1.um}`,
        msgNomeNivel2: `Informe o nome ${a2.da} ${n2.um}`,
        msgNivel2Repetida: `Já existe ${a2.uma} ${n2.um} com esse nome ${a1.nesta} ${n1.um}`,
        msgSemNivel2: `Adicione ao menos ${a2.uma} ${n2.um} ${a1.nesta} ${n1.um}`,
        msgSemLote: `Adicione ao menos um lote ${a2.nesta} ${n2.um}`,

        /* Contexto das pendências */
        contextoNivel1: (nome: string) => `${maiuscula(n1.um)} ${nome}`,
        contextoNivel2: (nomeNivel1: string, nomeNivel2: string) => `${nomeNivel1}, ${n2.um} ${nomeNivel2}`,

        /* Revisão, sucesso e início */
        semNivel2: `Sem ${n2.muitos}`,
        listaDeNivel2: (n: number, nomes: string) => `${n === 1 ? maiuscula(n2.um) : maiuscula(n2.muitos)}: ${nomes}`,
        sucesso: (evento: string, qtd1: number, qtd2: number) => `${evento} está no ar, com ${conta(qtd1, n1)} e ${conta(qtd2, n2)}.`,
        /* Copiar ${n1.muitos} de outro evento (v0.4, SCE-159) */
        copiarNivel1DeOutroEvento: `Copiar ${n1.muitos} de outro evento`,
        copiarNivel1Titulo: `Copiar ${n1.muitos} de outro evento`,
        copiarNivel1Descricao: "Escolha o evento e marque o que trazer.",
        copiarNivel1Escolha: `${maiuscula(n1.muitos)} e ${n2.muitos} para copiar`,
        copiarNivel1Botao: (n: number) => `Copiar ${conta(n, n1)}`,
        copiarNivel1Copiadas: (n: number, qtdNivel2: number, evento: string) =>
            `${n === 1 ? `1 ${n1.um} copiad${a1.a}` : `${n} ${n1.muitos} copiad${a1.as}`} de ${evento}, com ${conta(qtdNivel2, n2)}`,
        copiarNivel1NadaMarcado: `Marque ao menos ${a1.uma} ${n1.um} para copiar`,
        copiarNivel1SemNivel2: `Sem ${n2.muitos} marcad${a2.as}, entra vazi${a1.a}.`,
        copiarNivel1Contagem: (marcadas: number, total: number) => `${marcadas} de ${total} ${total === 1 ? n2.um : n2.muitos}`,
        copiarNivel1Traz: "Com regras, vagas e lotes.",
        // v0.16 (SCE-216, SCE-218): copiar só categorias de outro evento para dentro de uma modalidade; duplicar categoria em outra modalidade.
        guiadaNadaTrazido: `${maiuscula(a1.nenhuma)} ${n1.um} copiad${a1.a}.`,
        copiarNivel2DeOutroEvento: `Copiar ${n2.muitos} de outro evento`,
        copiarNivel2Titulo: (destino: string) => `Copiar ${n2.muitos} de outro evento para ${destino}`,
        copiarNivel2EscolherDescricao: (destino: string) =>
            `Escolha o evento e marque o que trazer para ${destino}.`,
        copiarNivel2Escolha: `${maiuscula(n2.muitos)} para copiar`,
        copiarNivel2NadaMarcado: `Marque ao menos ${a2.uma} ${n2.um} para copiar`,
        duplicarNivel2EmQual: `Duplicar em qual ${n1.um}?`,
        duplicarNivel2EmQualDescricao: (nome: string) => `A cópia de ${nome} vai com regras, vagas e lotes.`,
        duplicarNivel2Atual: `${maiuscula(n1.um)}`,
        pendenciasDoNivel2: (n: number) => (n === 1 ? `${maiuscula(a2.esta)} ${n2.um} tem 1 pendência` : `${maiuscula(a2.esta)} ${n2.um} tem ${n} pendências`),
        pendenciasDoNivel2Descricao: "Corrija os campos marcados.",
        copiarNivel1NaoTraz: "Inscritos, cupons e datas de venda.",
        marcarNivel1: (nome: string) => `Copiar ${n1.um} ${nome}`,
        oQueACopiaTraz: "Inscritos, cupons e datas de venda não vêm na cópia.",

        /* Formulário de inscrição (perguntas) */
        todasAsDuas: `${maiuscula(a1.todas)} ${a1.as} ${n1.muitos} e ${n2.muitos}`,
        soEmAlgumas: `Só em ${a2.algumas} ${n2.muitos}`,
        ondeAparece: "Onde aparece",
        resumoDoVinculo: (qtd: number) => (qtd === 0 ? `Não aparece em ${a2.nenhuma} ${n2.um}` : `Em ${conta(qtd, n2)}`),
        marcarNivel1Inteira: (nome: string) => `${nome}: marcar ${a1.toda} ${a1.a} ${n1.um}`,
        perguntasDaNivel2: `Perguntas do formulário ${a2.desta} ${n2.um}`,
        perguntasDaNivel2Descricao: "",
        verComoAtleta: "Ver formulário como atleta de",
        escolhaNivel2DaPrevia: `${maiuscula(n1.um)} e ${n2.um}`,
        opcaoDaPrevia: (nomeNivel1: string, nomeNivel2: string) => `${nomeNivel1}, ${nomeNivel2}`,
        semPerguntasNaPrevia: "Nenhuma pergunta.",
        /* v0.5: formulário em linhas recolhidas (SCE-170) */
        todasNivel2: `${maiuscula(a2.todas)} ${a2.as} ${n2.muitos}`,
        ajudaDoFormulario: "O que o atleta responde ao se inscrever.",
        vinculoResumo: (qtdNivel2: number, qtdNivel1: number) => (qtdNivel2 === 0 ? `${maiuscula(a2.nenhuma)} ${n2.um}` : `${conta(qtdNivel2, n2)} em ${conta(qtdNivel1, n1)}`),
        nivel2Vinculadas: `${maiuscula(n2.muitos)} vinculad${a2.as}`,
        nivel2VinculadasDica: "Onde a pergunta aparece.",
        colunaNivel1: maiuscula(n1.um),
        /* Duplicar de outra categoria (SCE-173) */
        duplicarDeOutraNivel2: `Duplicar de outr${a2.a} ${n2.um}`,
        duplicarDeOutraNivel2Descricao: `As perguntas passam a aparecer também ${a2.nas} ${n2.muitos} de destino.`,
        nivel2DeOrigem: `${maiuscula(n2.um)} de origem`,
        nivel2DeDestino: `Vincular ${a2.as === "as" ? "às" : "aos"} ${n2.muitos}`,
        semPerguntasNaOrigem: `Nenhuma pergunta ${a2.nesta} ${n2.um}. Escolha outr${a2.a}.`,
        semOutraNivel2: `Não há outr${a2.a} ${n2.um} neste evento.`,
        msgEscolhaOrigem: `Escolha ${a2.a} ${n2.um} de origem`,
        msgEscolhaDestino: `Marque ao menos ${a2.uma} ${n2.um} de destino`,
        msgEscolhaPergunta: "Marque ao menos uma pergunta",
        perguntasVinculadas: (qtdPerguntas: number, qtdNivel2: number) =>
            `${qtdPerguntas === 1 ? "1 pergunta vinculada" : `${qtdPerguntas} perguntas vinculadas`} a ${conta(qtdNivel2, n2)}`,
        /* Quantidade disponível a revisar (SCE-172) */
        revisarQuantidade: "Revisar quantidade disponível",
        alertaRevisarQuantidade: (n: number) =>
            `${n === 1 ? "1 pergunta precisa" : `${n} perguntas precisam`} de quantidade nas opções.`,
        avisoRevisarQuantidade: "Defina a quantidade de cada opção",
        opcoesSemQuantidade: (n: number, total: number) => `${n} de ${total} ${total === 1 ? "opção" : "opções"} sem quantidade definida.`,

        /* Tour (RN-11) */
        // v0.27 (SCE-258, teste com a Maria Bruna): frase completa, dizendo o que se faz.
        // v0.62 (SCE-331): tour do fluxo de hoje, frases curtas.
        tourIntro: "5 passos. Tudo salva sozinho.",
        tourNiveis: `${maiuscula(n1.um)}: 5 km, 10 km. ${maiuscula(n2.um)}: Geral, 60+, PCD.`,
        tourLote: "Preço e vagas. O próximo lote abre quando o anterior acaba.",
        tourFormulario: "O que o atleta responde, como equipe ou contato de emergência.",
        tourVendas: "Quando, para quem e por onde vender.",

        /* v0.51 (SCE-306 a SCE-310): aberturas de vendas */
        vendaCampoCategorias: `${maiuscula(n1.muitos)} e ${n2.muitos}`,
        vendaSelecionadas: (n: number) => (n === 1 ? `1 ${n2.um} selecionad${a2.a}` : `${n} ${n2.muitos} selecionad${a2.as}`),
        vendaTodasAsCategorias: (n: number) => `${maiuscula(a2.todas)} ${a2.as} ${n2.muitos} (${n})`,
        vendaSemNivel2: `Crie ${a2.as} ${n2.muitos} antes de programar as vendas.`,
        // v0.57: mensagens que citam o nível vêm daqui (SCE-82).
        vendaNenhumaCategoria: `Escolha ao menos ${a2.uma} ${n2.um}`,
        vendaRepetida: `${maiuscula(n2.muitos)} repetid${a2.as} em outra configuração. Tire de uma delas`,

        /* Avisos que não impedem publicar */
        avisoNivel2SemPergunta: "Nenhuma pergunta no formulário",
        // v0.17 (SCE-227): formulário vazio. Não impede publicar.
        avisoFormularioVazio: "Formulário sem perguntas",
        avisoPerguntaSemVinculo: `Escolha onde a pergunta aparece`,
        avisoQuantidade: (soma: number, capacidade: number) =>
            `${soma.toLocaleString("pt-BR")} opções para ${capacidade.toLocaleString("pt-BR")} vagas`,
        avisoQuantidadeSemLimite: "Opções limitadas e vagas sem limite",

        /* RN-12: nome que sugere uma regra não configurada */
        alertaIdade: "O nome sugere idade, mas não há faixa etária.",
        alertaSexo: (sexo: string) => `O nome sugere ${sexo}, mas aceita qualquer sexo.`,
        alertaPcd: "O nome sugere PCD, mas aceita qualquer atleta.",
    };
};

export type Vocabulario = ReturnType<typeof montar>;

const AJUDA_DO_TIPO = "Usado para organizar os resultados.";

export const VARIANTES: Record<VarianteDeNomes, { rotulo: string; t: Vocabulario }> = {
    "modalidade-categoria": {
        rotulo: "Modalidade e categoria (padrão)",
        t: montar(MODALIDADE, CATEGORIA, {
            subtituloDaSecao: "",
            ajudaDoTipo: AJUDA_DO_TIPO,
            placeholderNivel1: "Ex.: 10 km",
            placeholderNivel2: "Ex.: Geral, 60+, Feminino 18–29",
            descricaoDaVariante: "Modalidade é a prova (5 km, 10 km); categoria é o público e as regras (Geral, 60+).",
            tourNivel1: "Modalidade é a prova que o atleta corre. Ex.: Corrida 5 km, Corrida 10 km.",
            tourNivel2: "Categoria divide os atletas de uma modalidade, com regras e lotes próprios. Ex.: Geral, 60+, PCD.",
        }),
    },
    "prova-categoria": {
        rotulo: "Prova e categoria",
        t: montar(PROVA, CATEGORIA, {
            subtituloDaSecao: "",
            ajudaDoTipo: AJUDA_DO_TIPO,
            placeholderNivel1: "Ex.: 10 km",
            placeholderNivel2: "Ex.: Geral, 60+, Feminino 18–29",
            descricaoDaVariante: "Prova é a distância (5 km, 10 km); categoria é o público e as regras.",
            tourNivel1: "Prova é a distância que o atleta corre. Ex.: Corrida 5 km, Corrida 10 km.",
            tourNivel2: "Categoria divide os atletas de uma prova, com regras e lotes próprios. Ex.: Geral, 60+, PCD.",
        }),
    },
    "percurso-categoria": {
        rotulo: "Percurso e categoria",
        t: montar(PERCURSO, CATEGORIA, {
            subtituloDaSecao: "",
            ajudaDoTipo: AJUDA_DO_TIPO,
            placeholderNivel1: "Ex.: 10 km",
            placeholderNivel2: "Ex.: Geral, 60+, Feminino 18–29",
            descricaoDaVariante: "Percurso é a distância (5 km, 10 km); categoria é o público e as regras.",
            tourNivel1: "Percurso é a distância que o atleta corre. Ex.: Corrida 5 km, Corrida 10 km.",
            tourNivel2: "Categoria divide os atletas de um percurso, com regras e lotes próprios. Ex.: Geral, 60+, PCD.",
        }),
    },
    "categoria-modalidade": {
        rotulo: "Categoria e modalidade (legado TS)",
        t: montar(CATEGORIA, MODALIDADE, {
            subtituloDaSecao: "",
            ajudaDoTipo: AJUDA_DO_TIPO,
            placeholderNivel1: "Ex.: 10 km",
            placeholderNivel2: "Ex.: Geral, 60+, Feminino 18–29",
            descricaoDaVariante: "Como no painel legado: categoria agrupa (10 km); modalidade é o que o atleta compra, com as regras (Geral, 60+).",
            tourNivel1: "Categoria agrupa o que se vende de uma prova. Ex.: Corrida 5 km, Corrida 10 km.",
            tourNivel2: "Modalidade é o que o atleta compra dentro da categoria, com regras e lotes próprios. Ex.: Geral, 60+, PCD.",
        }),
    },
};

export const ehVariante = (v: string | null | undefined): v is VarianteDeNomes => !!v && Object.prototype.hasOwnProperty.call(VARIANTES, v);

/* Escolha da variante: fica no navegador (localStorage) e vale para o rascunho e as duas versões. */

const CHAVE = "sports-criar-evento-nomes";

const lerVariante = (): VarianteDeNomes => {
    try {
        const v = localStorage.getItem(CHAVE);
        return ehVariante(v) ? v : VARIANTE_PADRAO;
    } catch {
        return VARIANTE_PADRAO;
    }
};

let variante: VarianteDeNomes = typeof window === "undefined" ? VARIANTE_PADRAO : lerVariante();
const ouvintes = new Set<() => void>();

export function escolherVariante(v: VarianteDeNomes) {
    if (v === variante) return;
    variante = v;
    try {
        localStorage.setItem(CHAVE, v);
    } catch {
        /* sem armazenamento: vale só nesta aba */
    }
    ouvintes.forEach((o) => o());
}

const assinar = (o: () => void) => {
    ouvintes.add(o);
    return () => ouvintes.delete(o);
};

/** Variante escolhida e as frases dela. */
export function useVocabulario() {
    const v = useSyncExternalStore(assinar, () => variante, () => variante);
    return { variante: v, t: VARIANTES[v].t };
}
