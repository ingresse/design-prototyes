import { Fragment } from "react";
import { brl as brlComCentavos, dataCurtaDoPacote, ingressoDoJogo, jogoDoPacote, precoNoPacote, setorDoEstadio, situacaoDoIngresso, type DescontoDoPacote, type EstadoDosPacotes, type IngressoDoJogo } from "@/plataforma";
import { cx } from "@/utils/cx";

/*
 * Prévia de preços (PMV-30): por jogo, cada ingresso com a situação, o preço avulso de hoje (lote
 * vigente) e uma coluna por faixa de desconto. Preço que zera aparece em vermelho.
 */

/** Preço sem ",00" (UI-TXT-002). */
const brl = (v: number) => brlComCentavos(v).replace(/,00$/, "");

const T = {
    vazia: "A prévia aparece quando você escolher os ingressos.",
    semDesconto: "Sem desconto: o torcedor paga o preço avulso de cada ingresso.",
    situacao: "Situação",
    ingresso: "Ingresso",
    avulso: "Avulso agora",
    categoria: "Cat. {c}",
    jogo: (nome: string, data: string, c: string) => `${nome}, ${data}, categoria ${c}`,
    ingressoDoJogo: (setor: string, nome: string) => `${setor}, ${nome}`,
    avulsoNoCelular: (v: string) => `Avulso ${v}`,
};

export function PreviaDePrecos({ E, jogos, ingressos, desconto, minimo, maximo }: { E: EstadoDosPacotes; jogos: string[]; ingressos: string[]; desconto: DescontoDoPacote; minimo: number; maximo: number }) {
    const faixas = desconto.tipo === "nenhum" ? [] : desconto.faixas.filter((f) => f.aPartirDe > 0 && f.valor > 0).sort((a, b) => a.aPartirDe - b.aPartirDe);
    if (!ingressos.length) return <p className="text-sm text-tertiary">{T.vazia}</p>;
    const rotulo = (v: number) => (desconto.tipo === "valor" ? `−${brl(v)}` : `−${v}%`);
    const coluna = (f: { aPartirDe: number; valor: number }) => (minimo === maximo ? `Pacote (${rotulo(f.valor)})` : `${f.aPartirDe}+ ingressos (${rotulo(f.valor)})`);
    const itens = ingressos.map(ingressoDoJogo).filter((x): x is IngressoDoJogo => !!x);
    return (
        <div className="flex flex-col gap-3">
            {/* Celular: uma lista por jogo, sem rolagem de lado (UI-MOB-004): ingresso e situação à esquerda, preço no pacote à direita. */}
            <ul className="flex flex-col gap-3 md:hidden">
                {jogos.map((jid) => {
                    const doJogo = itens.filter((x) => x.jogoId === jid);
                    if (!doJogo.length) return null;
                    const j = jogoDoPacote(jid)!;
                    return (
                        <li key={jid} className="overflow-hidden rounded-xl ring-1 ring-secondary">
                            <p className="bg-secondary_subtle px-4 py-2 text-xs font-semibold text-secondary">{T.jogo(j.nome, dataCurtaDoPacote(j.data), j.categoria)}</p>
                            <ul className="divide-y divide-secondary">
                                {doJogo.map((x) => {
                                    const s = situacaoDoIngresso(E, x);
                                    return (
                                        <li key={x.id} className={cx("flex items-start gap-3 px-4 py-3 text-sm", !s.ok && "text-quaternary")}>
                                            <div className="flex min-w-0 flex-1 flex-col">
                                                <span className={s.ok ? "text-primary" : undefined}>{T.ingressoDoJogo(setorDoEstadio(x.setorId)?.nome ?? "", x.nome)}</span>
                                                <span className="text-xs text-tertiary">{`${s.lote.nome}. ${s.motivo}`}</span>
                                            </div>
                                            <div className="flex shrink-0 flex-col items-end tabular-nums">
                                                {faixas.map((f) => {
                                                    const v = precoNoPacote(s.preco, f, desconto.tipo);
                                                    return (
                                                        <span key={f.aPartirDe} className={cx("text-primary", v <= 0 && "font-semibold text-error-primary")}>
                                                            {faixas.length > 1 ? `${f.aPartirDe}+: ${brl(v)}` : brl(v)}
                                                        </span>
                                                    );
                                                })}
                                                <span className="text-xs text-tertiary">{T.avulsoNoCelular(brl(s.preco))}</span>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        </li>
                    );
                })}
            </ul>
            <div className="overflow-x-auto rounded-xl ring-1 ring-secondary max-md:hidden">
                <table className="w-full min-w-[560px] text-sm">
                    <thead className="bg-secondary_subtle text-left text-tertiary">
                        <tr>
                            <th className="px-4 py-2.5 font-medium">{T.situacao}</th>
                            <th className="px-4 py-2.5 font-medium">{T.ingresso}</th>
                            <th className="px-4 py-2.5 text-right font-medium">{T.avulso}</th>
                            {faixas.map((f) => (
                                <th key={f.aPartirDe} className="px-4 py-2.5 text-right font-medium">
                                    {coluna(f)}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-secondary">
                        {jogos.map((jid) => {
                            const doJogo = itens.filter((x) => x.jogoId === jid);
                            if (!doJogo.length) return null;
                            const j = jogoDoPacote(jid)!;
                            return (
                                <Fragment key={jid}>
                                    <tr className="bg-secondary_subtle">
                                        <td colSpan={3 + faixas.length} className="px-4 py-2 text-xs font-semibold text-secondary">
                                            {T.jogo(j.nome, dataCurtaDoPacote(j.data), j.categoria)}
                                        </td>
                                    </tr>
                                    {doJogo.map((x) => {
                                        const s = situacaoDoIngresso(E, x);
                                        const apagado = !s.ok && "text-quaternary";
                                        return (
                                            <tr key={x.id}>
                                                <td className={cx("px-4 py-2.5 text-tertiary", apagado)}>{s.motivo}</td>
                                                <td className={cx("px-4 py-2.5 text-primary", apagado)}>
                                                    {setorDoEstadio(x.setorId)?.nome} · {x.nome} <span className="text-xs text-tertiary">{s.lote.nome}</span>
                                                </td>
                                                <td className={cx("px-4 py-2.5 text-right tabular-nums text-primary", apagado)}>{brl(s.preco)}</td>
                                                {faixas.map((f) => {
                                                    const v = precoNoPacote(s.preco, f, desconto.tipo);
                                                    return (
                                                        <td key={f.aPartirDe} className={cx("px-4 py-2.5 text-right tabular-nums text-primary", apagado, v <= 0 && "font-semibold text-error-primary")}>
                                                            {brl(v)}
                                                        </td>
                                                    );
                                                })}
                                            </tr>
                                        );
                                    })}
                                </Fragment>
                            );
                        })}
                    </tbody>
                </table>
            </div>
            {!faixas.length && <p className="text-sm text-tertiary">{T.semDesconto}</p>}
        </div>
    );
}
