/**
 * O que toda descrição de evento precisa responder (21/12/2026, pedido do Victor, a partir do documento "Descrição
 * eventos", o núcleo obrigatório). Cerca de 10% a 12% dos chamados do SAC são dúvidas sobre o próprio evento, e ainda
 * há evento publicado com a descrição vazia.
 *
 * O endereço fica de fora: vem do campo Onde. A conferência é por palavras, como um primeiro filtro: diz o que
 * provavelmente falta, não julga o texto.
 */
export interface ItemEssencial {
    id: string;
    /** Como aparece na confirmação, na voz de quem vai ao evento. */
    pergunta: string;
    termos: RegExp;
}

export const ITENS_ESSENCIAIS: ItemEssencial[] = [
    { id: "portoes", pergunta: "que horas os portões abrem e até que horas dá para entrar", termos: /port(ao|oes)|abertura|abre(m)? (as|a partir)|entrada (ate|a partir)/ },
    { id: "termino", pergunta: "que horas o evento termina", termos: /termin|encerr|acaba/ },
    { id: "acesso", pergunta: "como se entra: QR Code, facial ou pulseira", termos: /qr ?code|facial|biometria|pulseira/ },
    { id: "carteira", pergunta: "se quem tem ingresso na mesma carteira entra junto", termos: /carteira|transfer|acompanhante/ },
    { id: "menores", pergunta: "a idade mínima e a regra para menores", termos: /menor(es)?|anos|classificacao|faixa etaria/ },
    { id: "meia", pergunta: "quem tem direito à meia-entrada e com que documento", termos: /meia/ },
    { id: "proibidos", pergunta: "o que não pode entrar", termos: /proibid|nao (e |sao )?permitid|nao pode(m)? (entrar|levar)/ },
    { id: "documento", pergunta: "se precisa de documento com foto", termos: /documento|\brg\b|\bcnh\b|identidade/ },
    { id: "contato", pergunta: "onde tirar dúvidas com a organização", termos: /instagram|@\w|e-?mail|whats|contato|duvida/ },
];

/** Abaixo disso a descrição conta como curta, mesmo que cite tudo. */
export const DESCRICAO_CURTA = 280;

const normalizar = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");

/** O que a descrição ainda não responde. Vazia quando o texto cobre o núcleo e não é curto. */
export function faltasDaDescricao(texto: string): { curta: boolean; faltando: ItemEssencial[] } {
    const t = normalizar(texto);
    return { curta: t.trim().length < DESCRICAO_CURTA, faltando: ITENS_ESSENCIAIS.filter((i) => !i.termos.test(t)) };
}
