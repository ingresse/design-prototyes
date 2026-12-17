import { useMemo, useState } from "react";
import { toast } from "sonner";
import { SlideoutMenu } from "@/components/application/slideout-menus/slideout-menu";
import { Button } from "@/components/base/buttons/button";
import { ProgressBarBase } from "@/components/base/progress-indicators/progress-indicators";
import { Toggle } from "@/components/base/toggle/toggle";
import type { AjusteDaSessao, AjusteDoIngresso, Evento, Recorrencia } from "@/plataforma";
import { CampoNumero } from "../../components/campo-numero";
import { PainelLateral, useProtecaoDoPreenchido } from "../../components/painel-lateral";
import { CampoPreco } from "../../itens/components/comuns";
import { gravarRecorrencia } from "../data/acoes";
import { encerramentoDaSessao, ingressosDoModelo, resumirSessao, type SessaoRecorrente } from "../data/recorrencia";
import { formatarDataHora, formatarDiaComSemana, formatarHorario, formatarNumero, formatarPorcento } from "../data/textos";
import { EstadoDaSessaoBadge } from "./estado-da-sessao";

/*
 * Uma sessão (REC-24): o que vendeu e o que dá para ajustar só nela (preço, estoque, venda de cada
 * ingresso e a pausa da sessão). O que fica igual ao modelo não é guardado como ajuste: a sessão volta a
 * seguir o modelo sozinha. Estoque nunca abaixo do vendido. Sessão realizada é só leitura.
 */

type Valores = Record<string, { preco: number; estoque: number; ativo: boolean }>;

export function PainelDaSessao({ evento, recorrencia: r, sessao, agora, onFechar }: { evento: Evento; recorrencia: Recorrencia; sessao: SessaoRecorrente; agora: string; onFechar: () => void }) {
    const resumo = useMemo(() => resumirSessao(evento, sessao, agora), [evento, sessao, agora]);
    const realizada = resumo.estado === "realizada";
    const iniciais = useMemo<Valores>(() => Object.fromEntries(resumo.ingressos.map((t) => [t.id, { preco: t.preco, estoque: t.estoque, ativo: t.ativo }])), [resumo.ingressos]);
    const [valores, setValores] = useState<Valores>(iniciais);
    const [pausada, setPausada] = useState(!!r.ajustes[sessao.id]?.pausada);
    const [gravando, setGravando] = useState(false);
    const alterado = JSON.stringify(valores) !== JSON.stringify(iniciais) || pausada !== !!r.ajustes[sessao.id]?.pausada;
    const protecao = useProtecaoDoPreenchido({ alterado, onFechar });
    const modelo = new Map(ingressosDoModelo(r.modelo).map((t) => [t.id, t]));
    const origens = new Map(resumo.ingressos.map((t) => [t.id, t.origem]));
    const mudar = (id: string, m: Partial<Valores[string]>) => setValores((v) => ({ ...v, [id]: { ...v[id], ...m } }));

    /** Só o que difere do modelo vira ajuste da sessão. */
    const ajusteDe = (valoresDaSessao: Valores, pausa: boolean): AjusteDaSessao => {
        const ingressos: Record<string, AjusteDoIngresso> = {};
        for (const [id, v] of Object.entries(valoresDaSessao)) {
            const base = modelo.get(id);
            if (!base) continue;
            const a: AjusteDoIngresso = {};
            if (v.preco !== base.preco) a.preco = v.preco;
            if (v.estoque !== base.estoque) a.estoque = v.estoque;
            if (v.ativo !== base.ativo) a.ativo = v.ativo;
            // O que ficou do modelo anterior e não foi mexido continua marcado assim (REC-22).
            const intocado = origens.get(id) === "modelo-anterior" && JSON.stringify(v) === JSON.stringify(iniciais[id]);
            if (Object.keys(a).length) ingressos[id] = { ...a, origem: intocado ? "modelo-anterior" : "sessao" };
        }
        return { ...(pausa ? { pausada: true } : {}), ...(Object.keys(ingressos).length ? { ingressos } : {}) };
    };

    const gravar = async (ajuste: AjusteDaSessao, mensagem: string) => {
        setGravando(true);
        try {
            await gravarRecorrencia(evento.id, (x) => {
                const ajustes = { ...x.ajustes };
                if (Object.keys(ajuste).length) ajustes[sessao.id] = ajuste;
                else delete ajustes[sessao.id];
                return { ...x, ajustes };
            });
            toast.success(mensagem);
            onFechar();
        } catch {
            toast.error("Não foi possível salvar a sessão. Tente de novo.");
        } finally {
            setGravando(false);
        }
    };

    const voltarAoModelo = () => {
        // O estoque do modelo não fica abaixo do vendido.
        const v: Valores = Object.fromEntries(
            resumo.ingressos.map((t) => {
                const base = modelo.get(t.id)!;
                return [t.id, { preco: base.preco, estoque: Math.max(base.estoque, resumo.vendidos.get(t.id) ?? 0), ativo: base.ativo }];
            }),
        );
        void gravar(ajusteDe(v, pausada), "A sessão voltou ao modelo.");
    };

    const temAjuste = resumo.personalizada || resumo.modeloAnterior;

    return (
        <PainelLateral
            titulo={`${formatarDiaComSemana(sessao.dia)}, ${formatarHorario(sessao.inicio, sessao.fim)}`}
            subtitulo={<EstadoDaSessaoBadge estado={resumo.estado} />}
            aoFechar={protecao.pedirParaFechar}
            fechaClicandoFora={protecao.fechaClicandoFora}
            largura="md:max-w-[720px]"
        >
            <SlideoutMenu.Content>
                <div className="flex flex-col gap-6">
                    <div className="flex flex-col gap-2">
                        <div className="flex items-baseline justify-between gap-3">
                            <p className="text-md font-semibold text-primary tabular-nums">
                                {formatarNumero(resumo.totalVendido)} de {formatarNumero(resumo.capacidade)} vendidos
                            </p>
                            <span className="text-sm text-secondary tabular-nums">{formatarPorcento(resumo.ocupacao)}</span>
                        </div>
                        <ProgressBarBase value={resumo.ocupacao * 100} progressClassName={resumo.estado === "esgotada" ? "bg-fg-error-primary" : undefined} />
                        <p className="text-sm text-tertiary">
                            {resumo.estado === "agendada" && resumo.abreEm
                                ? `Abre em ${formatarDataHora(resumo.abreEm)}.`
                                : realizada
                                  ? "Sessão realizada: não muda mais."
                                  : r.venda
                                    ? `Vende até ${formatarDataHora(encerramentoDaSessao(r.venda, sessao))}.`
                                    : "A venda das sessões ainda não foi programada."}
                            {resumo.modeloAnterior && " Ficou com o modelo anterior porque já tinha vendas quando o modelo mudou."}
                        </p>
                    </div>

                    {!realizada && (
                        <Toggle
                            size="sm"
                            label="Venda pausada nesta sessão"
                            hint="Quem já comprou não é afetado."
                            isSelected={pausada}
                            onChange={setPausada}
                        />
                    )}

                    {r.modelo.map((g) => (
                    <section key={g.id} aria-label={g.nome} className="flex flex-col">
                    {r.modelo.length > 1 && <h3 className="border-b border-secondary pb-2 text-sm font-medium text-tertiary">{g.nome}</h3>}
                    <ul className="flex flex-col divide-y divide-secondary border-b border-secondary">
                        {resumo.ingressos.filter((t) => t.grupoId === g.id).map((t) => {
                            const v = valores[t.id];
                            const vendido = resumo.vendidos.get(t.id) ?? 0;
                            const base = modelo.get(t.id)!;
                            const igualAoModelo = v.preco === base.preco && v.estoque === base.estoque && v.ativo === base.ativo;
                            return (
                                <li key={t.id} className="flex flex-col gap-4 py-4">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex min-w-0 flex-col">
                                            <span className="text-sm font-semibold text-primary">{t.nome}</span>
                                            <span className="text-sm text-tertiary">
                                                {formatarNumero(vendido)} vendidos.{" "}
                                                {igualAoModelo ? "Igual ao modelo." : t.origem === "modelo-anterior" && JSON.stringify(v) === JSON.stringify(iniciais[t.id]) ? "Com o modelo anterior." : "Ajustado nesta sessão."}
                                            </span>
                                        </div>
                                        <Toggle size="sm" aria-label={`${t.nome} à venda nesta sessão`} isSelected={v.ativo} isDisabled={realizada} onChange={(on) => mudar(t.id, { ativo: on })} />
                                    </div>
                                    {realizada ? (
                                        <dl className="grid grid-cols-2 gap-4 text-sm">
                                            <div>
                                                <dt className="text-tertiary">Preço</dt>
                                                <dd className="text-primary">{v.preco.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</dd>
                                            </div>
                                            <div>
                                                <dt className="text-tertiary">Estoque</dt>
                                                <dd className="text-primary tabular-nums">{formatarNumero(v.estoque)}</dd>
                                            </div>
                                        </dl>
                                    ) : (
                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <CampoPreco label="Preço" valor={v.preco} onChange={(p) => mudar(t.id, { preco: p })} hint={v.preco !== base.preco ? `No modelo: ${base.preco.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}` : undefined} />
                                        <CampoNumero
                                            label="Estoque"
                                            valor={v.estoque}
                                            minimo={vendido}
                                            onChange={(n) => mudar(t.id, { estoque: Math.max(vendido, n ?? vendido) })}
                                            hint={vendido ? `Não fica abaixo dos ${formatarNumero(vendido)} vendidos.` : v.estoque !== base.estoque ? `No modelo: ${formatarNumero(base.estoque)}` : undefined}
                                        />
                                    </div>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                    </section>
                    ))}
                </div>
            </SlideoutMenu.Content>
            <SlideoutMenu.Footer className="mt-auto flex flex-col gap-3 sm:flex-row sm:items-center">
                {!realizada && temAjuste && (
                    <Button color="link-color" size="md" className="sm:mr-auto" onClick={voltarAoModelo} isDisabled={gravando}>
                        Voltar ao modelo
                    </Button>
                )}
                <div className="flex flex-col-reverse gap-3 sm:ml-auto sm:flex-row">
                    <Button color="secondary" size="md" onClick={protecao.pedirParaFechar}>
                        {realizada ? "Fechar" : "Cancelar"}
                    </Button>
                    {!realizada && (
                        <Button size="md" isDisabled={!alterado} isLoading={gravando} showTextWhileLoading onClick={() => void gravar(ajusteDe(valores, pausada), "Sessão salva.")}>
                            Salvar sessão
                        </Button>
                    )}
                </div>
            </SlideoutMenu.Footer>
            {protecao.confirmacao}
        </PainelLateral>
    );
}
