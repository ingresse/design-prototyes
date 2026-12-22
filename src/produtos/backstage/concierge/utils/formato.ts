/** Dinheiro em centavos, sem ",00" quando é redondo (UI-TXT-002). */
export const brl = (centavos: number) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }).replace(/,00$/, "");

export const dataCurta = (iso: string) =>
    new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" }).format(new Date(iso)).replace(" de ", " ").replace(".", "");

export const hora = (iso: string) =>
    new Intl.DateTimeFormat("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
    }).format(new Date(iso));

/** "24 dez às 18:00". */
export const dataEHora = (iso: string) => `${dataCurta(iso)} às ${hora(iso)}`;

export const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** Endereço completo de uma tela, para copiar e enviar. */
export const linkDe = (caminho: string) => `${window.location.origin}${caminho}`;

/** Concordância com o espaço: mesa é feminino, camarote é masculino. */
export const genero = (tipo: "mesa" | "camarote", raiz: string) => `${raiz}${tipo === "mesa" ? "a" : "o"}`;
