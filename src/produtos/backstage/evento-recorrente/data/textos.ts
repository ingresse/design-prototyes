import { dataDoDia, DIAS_DA_SEMANA, diaDaSemana, hojeISO, somarDias } from "./recorrencia";

/* Datas e números do evento recorrente, sempre pelo Intl (UI-TXT-009). Sem símbolo separador (UI-TXT-010). */

const LOCALE = "pt-BR";
const mesCurto = new Intl.DateTimeFormat(LOCALE, { month: "short" });
const diaMesAno = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "short", year: "numeric" });
const mesAno = new Intl.DateTimeFormat(LOCALE, { month: "long", year: "numeric" });
const moeda = new Intl.NumberFormat(LOCALE, { style: "currency", currency: "BRL" });
const porcento = new Intl.NumberFormat(LOCALE, { style: "percent", maximumFractionDigits: 0 });

/** "15 de dez. de 2026". */
export const formatarDiaLongo = (iso: string) => (iso ? diaMesAno.format(dataDoDia(iso)) : "");

const curtoDoDia = (iso: string) => DIAS_DA_SEMANA.find((d) => d.id === diaDaSemana(iso))!.curto;

/** "Sáb, 19 de dez." e, fora do ano corrente, "Sáb, 19 de dez. de 2027". */
export function formatarDiaComSemana(iso: string) {
    const d = dataDoDia(iso);
    const ano = d.getFullYear() !== new Date().getFullYear() ? ` de ${d.getFullYear()}` : "";
    return `${curtoDoDia(iso)}, ${d.getDate()} de ${mesCurto.format(d)}${ano}`;
}

/** "Hoje", "Amanhã" ou "Sáb, 19 de dez.". */
export function formatarDiaRelativo(iso: string) {
    if (iso === hojeISO()) return "Hoje";
    if (iso === somarDias(hojeISO(), 1)) return "Amanhã";
    return formatarDiaComSemana(iso);
}

/** "dezembro de 2026". */
export const formatarMes = (iso: string) => mesAno.format(dataDoDia(iso));

/** "15 de dez. de 2026 às 12:00" (ISO local). */
export const formatarDataHora = (isoLocal: string) => `${formatarDiaLongo(isoLocal.slice(0, 10))} às ${isoLocal.slice(11, 16)}`;

/** "10:00 às 18:00". */
export const formatarHorario = (inicio: string, fim: string) => `${inicio.slice(11, 16)} às ${fim.slice(11, 16)}`;

export const formatarMoeda = (v: number) => moeda.format(v);
export const formatarPorcento = (v: number) => porcento.format(v);
export const formatarNumero = (v: number) => v.toLocaleString(LOCALE);
