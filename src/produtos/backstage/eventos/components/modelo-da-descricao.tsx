import type { TipoEvento } from "@/plataforma";

/*
 * O modelo da descrição (EVT-204, reunião de 16/12 com a Viviane), desenhado como dica do campo vazio.
 *
 * Ele existe porque a tela de hoje tem um problema de conteúdo, não de formulário: muito evento sobe sem
 * descrição, ou com uma linha só, e o que falta quase sempre é a mesma coisa — line-up, regra de entrada, o que
 * o VIP dá, como funciona o reembolso. Dizer isso antes de a pessoa começar custa menos do que cobrar depois.
 *
 * Dica, e nunca texto preenchido: um modelo que já viesse escrito seria publicável com um clique, e aí a página
 * do evento passaria a prometer "liste as atrações" para quem vai comprar.
 */

/**
 * As seções do modelo, na ordem em que uma descrição se lê.
 *
 * Line-up e área VIP são de show e festa: num jogo não há atração para listar nem camarote para descrever, e uma
 * dica pedindo o line-up de Flamengo x Vasco é a tela mostrando que não sabe que evento é esse.
 *
 * Reembolso fecha a lista e é a que faltava: é a pergunta que mais chega ao time de saque, e quem responde é o
 * produtor, não o suporte.
 */
const SECOES: { titulo: string; dica: string; soEntretenimento?: boolean }[] = [
    { titulo: "Line-up", dica: "Liste as atrações, por horário ou em ordem alfabética.", soEntretenimento: true },
    // Saiu em 21/12/2026 com o "Antes de ir" (EVT-223): idade, documento e itens proibidos viraram perguntas próprias,
    // e pedir de novo no texto abre espaço para o texto dizer uma coisa e a resposta outra. Era:
    // { titulo: "Regras de entrada", dica: "Idade mínima, documentos aceitos e o que não pode entrar." },
    { titulo: "Área VIP", dica: "O que o ingresso VIP dá, e o que ele não dá.", soEntretenimento: true },
    { titulo: "Reembolso", dica: "Até quando dá para pedir e como o dinheiro volta." },
];

/** A abertura, antes das seções: o que a descrição precisa dizer logo de cara. */
export const ABERTURA_DO_MODELO = "Conte o que vai rolar: a proposta, para quem é e o que está incluso.";

export function ModeloDaDescricao({ tipo }: { tipo: TipoEvento }) {
    // Entretenimento é show ou festa. Evento esportivo e futebol não têm line-up nem camarote para descrever.
    const entretenimento = tipo === "show";
    return (
        <div className="flex flex-col gap-3">
            <p className="text-md text-placeholder">{ABERTURA_DO_MODELO}</p>
            {SECOES.filter((s) => entretenimento || !s.soEntretenimento).map((s) => (
                <div key={s.titulo} className="flex flex-col gap-0.5">
                    <p className="text-md font-semibold text-placeholder">{s.titulo}</p>
                    <p className="text-sm text-placeholder">{s.dica}</p>
                </div>
            ))}
        </div>
    );
}
