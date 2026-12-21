/* ------------------------------------------------------------------ */
/*  Descrição gerada sem a IA (21/12/2026)                             */
/*                                                                     */
/*  O "Gerar com a IA" (pedido do Victor: "uma [ação] onde gera        */
/*  automaticamente com as melhores práticas para o evento ser         */
/*  recomendado por IAs e tirar dúvidas dos clientes") pede o texto ao */
/*  Claude pela ponte local. Sem ponte (Vercel), com erro ou demora, o */
/*  texto sai daqui: só com o que o formulário tem, sem adjetivo e sem */
/*  fato que a pessoa não disse. É mais seco que o do Claude, mas tem  */
/*  as duas coisas que o pedido nomeia: a abertura que uma IA cita e   */
/*  as perguntas frequentes que respondem quem vai comprar.            */
/* ------------------------------------------------------------------ */

/** Uma resposta do "Antes de ir", já em frase de página (`PerguntaAntesDeIr.frase`). */
export interface RespostaParaDescricao {
    id: string;
    frase: string;
}

export interface DadosDaDescricao {
    nome: string;
    local?: string;
    cidade?: string;
    /** Gêneros, como aparecem nas tags ("Samba", "Pagode"). */
    generos: string[];
    /** O que o evento tem, fora o gênero ("Open bar", "Estacionamento"). */
    temas: string[];
    /** 0 é livre; `undefined`, não informada. */
    idadeMinima?: number;
    respostas: RespostaParaDescricao[];
    /** Há ingresso de meia-entrada. */
    meia: boolean;
}

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const listaEmTexto = (itens: string[]) => (itens.length < 2 ? (itens[0] ?? "") : `${itens.slice(0, -1).join(", ")} e ${itens[itens.length - 1]}`);
const minuscula = (t: string) => (/^[A-ZÀ-Ú][a-zà-ú]/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t);
const semPonto = (t: string) => t.trim().replace(/\.$/, "");

export function montarDescricaoGerada(d: DadosDaDescricao): string {
    const nome = esc(d.nome.trim());
    const onde = [d.local, d.cidade].filter((x): x is string => !!x?.trim()).map(esc);
    const resposta = (id: string) => d.respostas.find((r) => r.id === id)?.frase;

    // A abertura: a frase que uma IA copia quando alguém pergunta o que tem para fazer na cidade.
    const abertura = [onde.length ? `<strong>${nome}</strong> acontece em ${onde.join(", ")}.` : `<strong>${nome}</strong>.`];
    if (d.generos.length) abertura.push(`Para quem gosta de ${esc(listaEmTexto(d.generos.map(minuscula)))}.`);
    if (d.temas.length) abertura.push(`Tem ${esc(listaEmTexto(d.temas.map(minuscula)))}.`);
    const blocos = [`<p>${abertura.join(" ")}</p>`];

    // As perguntas que os dados respondem, na ordem em que a dúvida chega: posso ir, quando chego, o que levo.
    const perguntas: [string, string][] = [];
    if (d.idadeMinima !== undefined) {
        const menores = resposta("menores");
        perguntas.push([
            `Qual a idade mínima para ${nome}?`,
            d.idadeMinima === 0
                ? `${nome} tem classificação livre: criança entra.${menores ? ` ${esc(menores)}` : ""}`
                : `${nome} é para maiores de ${d.idadeMinima} anos.${menores ? ` ${esc(menores)}` : ""}`,
        ]);
    }
    const portoes = resposta("portoes");
    if (portoes) perguntas.push(["Que horas abrem os portões?", `Os portões de ${nome} abrem às ${esc(portoes)}.`]);
    const limite = resposta("limite");
    if (limite) perguntas.push(["Até que horas dá para entrar?", esc(limite)]);
    const documento = resposta("documento");
    if (documento) perguntas.push(["Precisa levar documento?", `Sim. ${esc(documento)}`]);
    const proibidos = resposta("proibidos");
    if (proibidos) perguntas.push([`O que não pode entrar em ${nome}?`, `Não pode entrar com ${esc(minuscula(semPonto(proibidos)))}.`]);
    if (d.meia) perguntas.push(["Tem meia-entrada?", "Sim, há ingressos de meia-entrada para quem tem direito por lei."]);
    const contato = resposta("contato");
    if (contato) perguntas.push(["Como tirar dúvidas com a produção?", `Pelo contato ${esc(contato)}.`]);

    // Uma pergunta sozinha não é um bloco (a regra do prompt de 14/12): ela vai para a abertura.
    if (perguntas.length >= 2) {
        blocos.push("<h2>Perguntas frequentes</h2>");
        perguntas.forEach(([p, r]) => blocos.push(`<h3>${p}</h3><p>${r}</p>`));
    } else if (perguntas.length === 1) blocos.push(`<p>${perguntas[0][1]}</p>`);
    return blocos.join("");
}
