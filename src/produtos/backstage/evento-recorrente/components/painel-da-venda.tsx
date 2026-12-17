import { useMemo, useState } from "react";
import { toast } from "sonner";
import { SlideoutMenu } from "@/components/application/slideout-menus/slideout-menu";
import { Button } from "@/components/base/buttons/button";
import { Label } from "@/components/base/input/label";
import { RadioButton, RadioGroup } from "@/components/base/radio-buttons/radio-buttons";
import { Toggle } from "@/components/base/toggle/toggle";
import { Surgir } from "@/components/foundations/transicao";
import type { Evento, Recorrencia, VendaDaRecorrencia } from "@/plataforma";
import { CampoData, CampoHora } from "../../components/campos-de-data-e-hora";
import { CampoNumero } from "../../components/campo-numero";
import { PainelLateral, useProtecaoDoPreenchido } from "../../components/painel-lateral";
import { gravarRecorrencia } from "../data/acoes";
import { aberturaDaSessao, hojeISO, novaTarefa, plural, todasAsSessoes } from "../data/recorrencia";
import { formatarDataHora, formatarDiaLongo, formatarNumero } from "../data/textos";

/*
 * Venda das sessões (REC-25): uma data de início para todas e, se o produtor quiser, a janela que abre
 * cada sessão N dias antes dela. Programar roda em segundo plano (REC-40), porque são centenas de
 * sessões. Data e hora em campos separados, como em todo o Backstage.
 */

const proximaHoraCheia = () => {
    const d = new Date();
    d.setHours(d.getHours() + 1, 0, 0, 0);
    return `${String(d.getHours()).padStart(2, "0")}:00`;
};

const JANELA_PADRAO = 60;

export function PainelDaVenda({ evento, recorrencia: r, agora, onFechar }: { evento: Evento; recorrencia: Recorrencia; agora: string; onFechar: () => void }) {
    const atual = r.venda;
    const [dia, setDia] = useState(atual?.inicio.slice(0, 10) ?? hojeISO());
    const [hora, setHora] = useState(atual?.inicio.slice(11, 16) ?? proximaHoraCheia());
    const [comJanela, setComJanela] = useState(!!atual?.diasAntes);
    const [diasAntes, setDiasAntes] = useState<number | undefined>(atual?.diasAntes ?? JANELA_PADRAO);
    const [ate, setAte] = useState<VendaDaRecorrencia["ate"]>(atual?.ate ?? "inicio");
    const [tentou, setTentou] = useState(false);
    const [gravando, setGravando] = useState(false);

    const venda: VendaDaRecorrencia = { inicio: `${dia}T${hora}`, diasAntes: comJanela ? (diasAntes ?? null) : null, ate };
    const alterado = JSON.stringify(venda) !== JSON.stringify(atual ?? null) && !!atual;
    const protecao = useProtecaoDoPreenchido({ alterado, onFechar });

    const erroDia = !/^\d{4}-\d\d-\d\d$/.test(dia) ? "Escolha o dia." : undefined;
    const erroHora = !/^\d\d:\d\d$/.test(hora) ? "Escolha a hora." : undefined;
    const erroJanela = comJanela && !diasAntes ? "Diga quantos dias antes cada sessão abre." : undefined;
    const valido = !erroDia && !erroHora && !erroJanela;

    // O que a regra faz com as sessões que ainda vão acontecer, antes de salvar.
    const previa = useMemo(() => {
        if (!valido) return null;
        const futuras = todasAsSessoes(evento.id, r).filter((s) => s.inicio > agora);
        if (!futuras.length) return { futuras: 0, abertas: 0, ultima: "" };
        let abertas = 0;
        let ultima = "";
        for (const s of futuras) {
            const abre = aberturaDaSessao(venda, s);
            if (abre <= agora) abertas++;
            if (abre > ultima) ultima = abre;
        }
        return { futuras: futuras.length, abertas, ultima, exemplo: futuras.at(-1)! };
    }, [valido, evento.id, r, agora, venda.inicio, venda.diasAntes]);

    const salvar = async () => {
        setTentou(true);
        if (!valido || !previa) return;
        setGravando(true);
        try {
            const tarefa = previa.futuras ? novaTarefa("abrir-vendas", previa.futuras, `Venda programada para ${plural(previa.futuras, "sessão", "sessões")}.`) : undefined;
            await gravarRecorrencia(evento.id, (x) => ({ ...x, venda }), tarefa);
            if (!tarefa) toast.success("Venda salva.");
            onFechar();
        } catch {
            toast.error("Não foi possível programar a venda. Tente de novo.");
        } finally {
            setGravando(false);
        }
    };

    return (
        <PainelLateral
            titulo={atual ? "Alterar venda das sessões" : "Programar vendas"}
            subtitulo="Vale para todas as sessões que ainda vão acontecer."
            aoFechar={protecao.pedirParaFechar}
            fechaClicandoFora={protecao.fechaClicandoFora}
        >
            <SlideoutMenu.Content>
                <div className="flex flex-col gap-6">
                    <div className="flex flex-col gap-1.5">
                        <Label isRequired>Início das vendas</Label>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <CampoData label="Dia" valor={dia} onChange={setDia} isRequired isInvalid={tentou && !!erroDia} hint={tentou ? erroDia : undefined} />
                            <CampoHora label="Hora" valor={hora} onChange={setHora} isRequired isInvalid={tentou && !!erroHora} hint={tentou ? erroHora : undefined} />
                        </div>
                        {valido && venda.inicio <= agora && <p className="text-sm text-tertiary">Já passou: as sessões abrem assim que você salvar.</p>}
                    </div>

                    <div className="flex flex-col gap-3">
                        <Toggle
                            size="sm"
                            label="Abrir cada sessão alguns dias antes"
                            hint="Sem isso, todas as sessões abrem juntas no início das vendas."
                            isSelected={comJanela}
                            onChange={setComJanela}
                        />
                        <Surgir visivel={comJanela}>
                            <div className="pl-11 sm:max-w-64">
                                <CampoNumero
                                    label="Dias antes da sessão"
                                    isRequired
                                    minimo={1}
                                    valor={diasAntes}
                                    onChange={setDiasAntes}
                                    isInvalid={tentou && !!erroJanela}
                                    hint={(tentou && erroJanela) || undefined}
                                />
                            </div>
                        </Surgir>
                    </div>

                    <div className="flex flex-col gap-3">
                        <Label>Cada sessão vende até</Label>
                        <RadioGroup value={ate} onChange={(v) => setAte(v as VendaDaRecorrencia["ate"])} aria-label="Cada sessão vende até">
                            <RadioButton value="inicio" label="O início da sessão" />
                            <RadioButton value="fim" label="O fim da sessão" hint="Para quem chega no meio, como num parque ou numa exposição." />
                        </RadioGroup>
                    </div>

                    {previa && previa.futuras > 0 && (
                        <div role="status" className="flex flex-col gap-1 rounded-xl bg-secondary p-4 text-sm text-secondary">
                            <p className="font-semibold text-primary">
                                {previa.abertas === previa.futuras
                                    ? `As ${plural(previa.futuras, "sessão abre", "sessões abrem")} ao salvar.`
                                    : previa.abertas
                                      ? `${plural(previa.abertas, "sessão abre", "sessões abrem")} ao salvar e ${formatarNumero(previa.futuras - previa.abertas)} depois.`
                                      : `${plural(previa.futuras, "sessão abre", "sessões abrem")} a partir de ${formatarDataHora(venda.inicio)}.`}
                            </p>
                            {comJanela && previa.exemplo && (
                                <p>
                                    A última, de {formatarDiaLongo(previa.exemplo.dia)}, abre em {formatarDataHora(previa.ultima)}.
                                </p>
                            )}
                            {evento.status === "rascunho" && <p>O evento está em rascunho: as vendas começam quando você publicar.</p>}
                        </div>
                    )}
                </div>
            </SlideoutMenu.Content>
            <SlideoutMenu.Footer className="mt-auto flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <Button color="secondary" size="md" onClick={protecao.pedirParaFechar}>
                    Cancelar
                </Button>
                <Button size="md" onClick={() => void salvar()} isLoading={gravando} showTextWhileLoading>
                    {atual ? "Salvar venda" : "Programar vendas"}
                </Button>
            </SlideoutMenu.Footer>
            {protecao.confirmacao}
        </PainelLateral>
    );
}
