/**
 * Endereço de quem compra o Bolso Protegido (exigência do seguro), numa resposta de texto curto,
 * como as perguntas do formulário de inscrição. Guardado só nesta sessão do protótipo.
 */
const CHAVE = "servicos-adicionais:endereco";

export function lerEndereco(): string {
    try {
        return sessionStorage.getItem(CHAVE) ?? "";
    } catch {
        return "";
    }
}

export function salvarEndereco(endereco: string) {
    try {
        sessionStorage.setItem(CHAVE, endereco);
    } catch {
        /* sem sessão, segue sem guardar */
    }
}

/** Endereço completo o bastante: tem algum número (o da casa ou o CEP) e uma parte além da rua. */
export const enderecoCompleto = (v: string) => /\d/.test(v) && v.trim().split(/[,\n-]/).filter((p) => p.trim()).length >= 2;
