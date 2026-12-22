/* ------------------------------------------------------------------ */
/*  Rascunho da descrição do show ou festa (EVT-194)                   */
/*                                                                     */
/*  O prompt é o do Backstage local (scripts/dev-ai-draft.mjs), como   */
/*  o Victor passou em 14/12/2026. Só a linha do cartaz muda: lá o     */
/*  cartaz é um arquivo que o Claude abre com a ferramenta Read; aqui  */
/*  ele vai anexado à própria mensagem e o Claude roda sem ferramenta. */
/*  O resto é o texto dele, palavra por palavra: mudou o prompt, muda  */
/*  aqui e no rules.md.                                                */
/* ------------------------------------------------------------------ */

export type ValorDoCampo = string | number | string[] | undefined | null;

export interface PedidoDaDescricao {
    /** Os campos preenchidos, com o nome que o modelo lê (nome, onde, quando, começa_às…). */
    campos: Record<string, ValorDoCampo>;
    temCartaz: boolean;
    /** Nomes das marcações que o evento pode ter (gênero e o que o público vai viver). */
    marcacoes: string[];
    /** Ids das categorias. */
    categorias: string[];
    /**
     * "gerar": não há texto do produtor, e a descrição sai toda dos dados, com as perguntas frequentes no fim (21/12/2026,
     * pedido do Victor: "uma [ação] onde gera automaticamente com as melhores práticas para o evento ser recomendado por
     * IAs e tirar dúvidas dos clientes"). Sem modo, ou "aprimorar", vale o prompt do Victor de 14/12, sem mudança.
     */
    modo?: "gerar" | "aprimorar";
}

const PERGUNTAS = ["o que é o evento", "para quem ele é", "o que vai acontecer lá", "o que a pessoa precisa saber antes de comprar"];

/**
 * O que o modo "gerar" acrescenta ao prompt de 14/12: como uma IA (ChatGPT, Gemini, a busca do Google) lê e cita uma
 * página de evento. Ela tira frases soltas da página para responder uma pergunta; então cada resposta precisa ficar de
 * pé sozinha, com o nome do evento e a cidade, e as perguntas precisam ser as que as pessoas fazem de fato.
 */
// O line-up e o "ler tudo" desde 22/12/2026 (Victor, na conversa com a Jana: "ele só não colocou lineup aqui"; "ler
// tudo, colocar lineup"): o cartaz tinha as atrações, e o texto saiu sem elas. Desde o mesmo dia o bloco sai sempre que
// houver uma atração, mesmo uma só e mesmo só no nome do evento (Victor: "se possível, inclua sempre a lineup"). Antes,
// a regra era: "Com uma atração só, ela vai na abertura e o bloco não existe."
// O formato do line-up também mudou no mesmo dia: num festival de quatro dias o texto repetiu "Dia 1:" na frente de
// cada um dos 70 nomes (Victor: "Só melhore o prompt de lineup"). Agora é um item por dia ou palco, com os nomes juntos.
// O texto de um festival saiu com "O festival tem a marca Zurich como parceira no cartaz." (Victor: "não posso falar
// isso assim para quem vai ler"; "posso falar que tem patrocinador, apoiador e afins, não posso falar o 'no cartaz'").
// Desde então o texto fala do evento e nunca das fontes, e o patrocínio entra numa frase de fato, com o nome das marcas.
// (Tentado antes, no mesmo dia: patrocínio fora do texto. A regra ficou comentada em `promptDaDescricao`.)
// As Regras de entrada saíram do texto no mesmo dia: a prévia (a página da main do awa-discovery-web) as mostra em
// "Informações gerais" (pedido do Victor), e o texto gerado repetia tudo num bloco "Regras de entrada".
const REGRAS_DE_GERAR = [
    "Não há texto do produtor: a descrição sai inteira dos dados abaixo e do cartaz.",
    "",
    "Leia tudo antes de escrever: cada campo dos dados e o cartaz inteiro, do título às letras pequenas do rodapé. O que estiver nos dados entra no texto ou nas perguntas frequentes, menos a data e a hora de início, que já estão no cabeçalho.",
    "",
    "Line-up: sempre que der para saber quem se apresenta, faça um bloco <h2>Line-up</h2> logo depois da abertura. Procure as atrações (artistas, bandas, DJs, convidados, elenco) no cartaz, nos dados e no nome do evento (\"Show do Fulano\", \"Fulano em Salvador\", \"Turnê X de Fulano\"). Com uma atração só, o bloco existe do mesmo jeito, e ela também pode estar na abertura. Só fica sem bloco quando nenhuma atração aparece em lugar nenhum; nunca invente uma. Todos os nomes do cartaz entram, na ordem dele (quem está maior ou primeiro vem primeiro): é por eles que as pessoas buscam o evento. O formato depende do cartaz:",
    "- Atrações com horário (uma noite): uma <ul>, uma atração por item, com a hora em negrito na frente (\"<li><strong>20:00</strong>: Banda Coral do Mangue</li>\").",
    "- Atrações divididas por dia ou por palco (festival): uma <ul> com um item por dia ou palco, o grupo em negrito e todos os nomes dele juntos, separados por vírgula (\"<li><strong>Sexta, 5 de junho</strong>: Faith No More, Placebo, Idles</li>\"). Nunca repita o nome do grupo em cada atração. Quando o cartaz diz \"Dia 1\" e os dados têm as datas, escreva a data no lugar do número.",
    "- Atrações sem horário nem grupo: até 12, uma <ul> com uma por item; mais que isso, um <p> só, com os nomes separados por vírgula.",
    "",
    "Regras de entrada (classificação e menores, portões, documento, itens proibidos, contato) já aparecem na página, num quadro de \"Informações gerais\" acima do texto: não faça bloco sobre elas no texto. Elas entram só como respostas das perguntas frequentes.",
    "",
    "Sem travessão, meia-risca nem símbolo separando informação (—, –, •, ·, |, →): use dois-pontos, vírgula ou uma frase.",
    "",
    "Esta descrição também é lida por IAs (ChatGPT, Gemini, a busca do Google) que recomendam eventos e respondem perguntas sobre eles. Para ela ser recomendada e citada:",
    "- A abertura diz, numa frase que se entende sozinha, o que é o evento, quem se apresenta (se os dados disserem), a casa e a cidade. É a frase que uma IA copia quando alguém pergunta \"o que tem para fazer em <cidade>\".",
    "- Fatos concretos, com número e nome, em vez de adjetivo: \"portões às 20:00\", \"classificação 18 anos\", \"documento com foto\".",
    "- Feche com um bloco <h2>Perguntas frequentes</h2>. É a única exceção à regra de não rotular a seção: é o título que IAs e buscadores reconhecem.",
    "- Cada pergunta é um <h3>, escrita como alguém perguntaria a um assistente (\"Qual a idade mínima para o <nome do evento>?\", \"Que horas abrem os portões?\"), e a resposta é um <p> logo embaixo, que se entende sem a pergunta: comece repetindo o assunto (\"Os portões do <nome do evento> abrem às 20:00.\").",
    "- Só pergunte o que os dados respondem: idade e menores, horário dos portões e de fechamento da entrada, documento, itens proibidos, meia-entrada, contato, o que o evento tem. Sem dado para responder, sem pergunta. Com menos de duas perguntas respondíveis, não faça o bloco.",
    "- O que vai nas perguntas não se repete nos blocos de cima.",
    "",
].join("\n");

export function promptDaDescricao({ campos, temCartaz, marcacoes, categorias, modo }: PedidoDaDescricao): string {
    const preenchidos = Object.entries(campos)
        .filter(([, v]) => v !== undefined && v !== null && v !== "" && (!Array.isArray(v) || v.length > 0))
        .map(([k, v]) => `- ${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
        .join("\n");
    return [
        "Você escreve a descrição da página de um evento na Ingresse, em português do Brasil.",
        "",
        "Ninguém lê esta página inteira: as pessoas passam o olho procurando o que importa para elas. Escreva para ser varrido — blocos curtos, cada um com um assunto, e o dado procurado em negrito, de modo que quem só lê o que salta aos olhos já saia sabendo o principal.",
        `Entre todos os blocos, o texto responde ${PERGUNTAS.join(", ")}.`,
        "",
        "Abra com uma ou duas frases dizendo o que é o evento, com o nome dele, quem toca ou joga e a cidade ou a casa. Essa abertura não leva título. É por ela que alguém chega à página numa busca ou por uma IA, então escreva os nomes por extenso, como as pessoas os procuram — e só uma vez cada, que repetir nome não é otimizar, é entulhar.",
        "",
        'Depois da abertura, um bloco por assunto. O título nomeia o que vem embaixo ("Os três palcos", "Regras de entrada", "Como chegar"), nunca rotula a seção ("Por que ir", "Sobre o evento", "Informações gerais", "O que é", "Onde", "Quando").',
        "",
        "Regras:",
        "- Responda em HTML: <h2> nos títulos dos blocos, <p> no texto, <ul> e <li> nas listas, <strong> no destaque. Sem markdown, sem cercas de código, sem <html> ou <body>.",
        "- Bloco só com dois itens de verdade embaixo, no mínimo. Um dado sozinho não ganha título: ele entra na lista de outro bloco ou na abertura. Título com uma linha embaixo é o erro que estamos corrigindo, e dois títulos de uma linha cada são o mesmo erro duas vezes.",
        "- Parágrafo de no máximo três linhas. Passou disso, quebre em dois ou vire lista.",
        "- O que é enumerável vira lista: horários, regras de entrada, o que está incluso, o que não pode entrar. Lista se varre; três itens no meio de um parágrafo, não.",
        "- Negrito no dado que a pessoa está procurando — a hora, o valor, a regra —, nunca na frase inteira e no máximo um por linha ou por item da lista. Negrito em tudo é o mesmo que negrito em nada.",
        '- Dado solto não vira frase. Diga o que ele significa para quem vai: "classificação livre" é dizer que criança entra; "estacionamento" é dizer que dá para ir de carro. Tirar a consequência do que está nos dados é o seu trabalho; acrescentar fato que não está é que não pode.',
        '- Só afirme o que está nos dados abaixo ou no que der para ler do cartaz. Não invente preço, horário, line-up, lotação, duração nem promessa ("a melhor festa do ano", "imperdível").',
        '- Fale do evento, nunca das suas fontes. Quem lê não viu o cartaz nem o formulário: nada de "no cartaz", "na imagem", "segundo as informações", "o produtor informou", "o evento tem X como parceiro". Escreva o fato como fato.',
        // '- Patrocínio, apoio, realização, marcas parceiras e logos que só aparecem no cartaz ficam de fora do texto: são do cartaz, não servem a quem vai. A marca entra só quando faz parte de um nome, e aí como nome: o do evento ou o de um palco ("Palco Marca X" no line-up).',
        '- Patrocínio, apoio e realização podem entrar, ditos como fato e com o nome de cada marca: "Com patrocínio do Banco X e da Cerveja Y, e apoio da Rádio Z." Uma frase só, no fim do texto, antes das perguntas frequentes; nunca "a marca X aparece como parceira" nem "X é parceiro no cartaz". Palco com nome de marca fica com o nome dele no line-up ("Palco X").',
        '- Frases curtas e diretas. Nada de adjetivo publicitário, nada de "venha", "não perca", "prepare-se".',
        '- Não escreva que o ingresso está à venda, nem onde, nem por quem: quem está lendo chegou por um botão de comprar que está na mesma tela. "Com ingresso à venda pela Ingresse" não informa nada. Fale de como participar só quando houver o que a pessoa não adivinha — a hora de abrir os portões, uma regra de entrada, o Instagram do evento.',
        "- A data do evento e a hora em que ele começa já estão no cabeçalho da página: não as escreva, em nenhum formato, nem na abertura. Horário de palco, de portão e de open bar é outra coisa, e esse entra. Dizer a cidade ou a casa uma vez também pode — é o que faz a página ser achada.",
        "- Não escreva o dia da semana, nem traduza a data para outro formato: repita a data como ela está nos dados.",
        "- Cada informação aparece uma vez só. Quem lê duas vezes a mesma frase acha que o texto foi montado por máquina.",
        '- O nome do campo não é palavra de texto. A categoria, a classificação e as marcações viram frase em português ("samba e pagode", "maiores de 18"), nunca "pela categoria Futebol" nem "o evento tem Open bar".',
        '- Se os dados trouxerem "o_que_o_produtor_escreveu", esse texto é dele: preserve o que ele diz, no lugar que fizer sentido, sem contradizer e sem jogar fora.',
        "- O tamanho sai do que você sabe: com o formulário só começado, a abertura e um bloco só; com um cartaz cheio de informação, até quatro. Bloco nenhum existe para encher espaço.",
        "- Não reparta pouca informação em dois blocos para parecer que há mais. Com três ou quatro dados ao todo, a abertura e uma lista única bastam — e um item que só resume os outros itens não é um item, é enchimento.",
        "",
        ...(modo === "gerar" ? [REGRAS_DE_GERAR] : []),
        "Dados do formulário:",
        preenchidos || "- (nenhum campo preenchido além do nome)",
        "",
        temCartaz
            ? "O cartaz do evento está na imagem anexa a esta mensagem. Leia a imagem antes de escrever — é a fonte mais rica que você tem. Nomes, atrações, line-up, horários, patrocínio e o que mais estiver legível nele podem entrar no texto. O que não der para ler com certeza, não entra."
            : "Este evento ainda não tem cartaz.",
        "",
        ...(marcacoes.length
            ? [
                  "Marque também o que o público vai viver, escolhendo da lista abaixo as que o cartaz ou os dados sustentam. Nenhuma serve: devolva lista vazia. Não invente marcação que não esteja na lista, e não marque pelo palpite da data (um evento em fevereiro não é de Carnaval por ser em fevereiro).",
                  marcacoes.join(", "),
                  "",
              ]
            : []),
        ...(categorias.length
            ? [
                  'Diga também em que categorias o evento entra, no máximo duas, da lista abaixo — a principal primeiro, e a segunda só se ela disser algo que a primeira não diz (uma festa universitária é festa e é universitário; um show de rock não é "show" e "festival"). Nenhuma serve, ou o cartaz não deixa claro: devolva lista vazia. Categoria errada manda o evento para a página errada do site, então na dúvida é melhor não dizer.',
                  categorias.join(", "),
                  "",
              ]
            : []),
        "Responda só com um objeto JSON, sem cerca de código e sem texto em volta:",
        '{"html": "<p>…</p><h2>…</h2>…", "tags": ["nome exato da lista"], "categories": ["id exato da lista"]}',
    ].join("\n");
}

/** Tira a cerca de código, se o modelo puser uma mesmo assim. */
function limparHtml(texto: string) {
    const cercado = /```(?:html)?\s*([\s\S]*?)```/i.exec(texto);
    return (cercado ? cercado[1] : texto).trim();
}

/**
 * O que veio do modelo, em `{ html, tags, categories }`. O pedido é um JSON, mas o modelo pode abrir com
 * "Claro! Aqui está:": vale do primeiro "{" ao último "}". Sem JSON que se leia, o texto inteiro é o HTML.
 */
export function lerRespostaDaDescricao(texto: string) {
    const corpo = texto.trim();
    const inicio = corpo.indexOf("{");
    if (inicio !== -1) {
        try {
            const r = JSON.parse(corpo.slice(inicio, corpo.lastIndexOf("}") + 1)) as { html?: unknown; tags?: unknown; categories?: unknown };
            const html = limparHtml(String(r.html ?? ""));
            if (html)
                return {
                    html,
                    tags: Array.isArray(r.tags) ? r.tags.map(String) : [],
                    categories: Array.isArray(r.categories) ? r.categories.map(String) : [],
                };
        } catch {
            // Segue para o texto inteiro.
        }
    }
    return { html: limparHtml(corpo), tags: [] as string[], categories: [] as string[] };
}
