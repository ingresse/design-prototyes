import { useState } from "react";
import { Input } from "@/components/base/input/input";
import { Select } from "@/components/base/select/select";
import { Toggle } from "@/components/base/toggle/toggle";
import { Surgir } from "@/components/foundations/transicao";
import { ROTULO_CONTAGEM, transferenciasDaCortesia, type ContagemDaMeta, type RegrasDeMeta } from "@/plataforma/base-de-comissarios";
import type { IngressoPlano } from "@/plataforma/comissarios";

/* ------------------------------------------------------------------ */
/*  Editor de metas: mínimo de vendas para a comissão valer e cortesia */
/*  por quantidade vendida. As regras são do produtor (BAS-40).        */
/* ------------------------------------------------------------------ */

const inteiro = (t: string) => Number(t.replace(/\D/g, "").slice(0, 5)) || 0;

function CampoQuantidade({ label, valor, onChange, hint, isInvalid }: { label: string; valor: number; onChange: (v: number) => void; hint?: string; isInvalid?: boolean }) {
    return <Input label={label} isRequired inputMode="numeric" value={valor ? String(valor) : ""} onChange={(v) => onChange(inteiro(v))} hint={hint} isInvalid={isInvalid} />;
}

export function errosDasMetas(m: RegrasDeMeta) {
    return {
        minimo: m.minimo !== null && !(m.minimo > 0) ? "Informe quantos ingressos ou desligue o mínimo." : undefined,
        aCada: m.cortesia && !(m.cortesia.aCada > 0) ? "Informe a quantidade." : undefined,
        limite: m.cortesia && !(m.cortesia.limite > 0) ? "Informe o limite." : undefined,
        transferencias: m.cortesia?.transferencias === 0 || !m.cortesia || transferenciasDaCortesia(m) > 0 ? undefined : "Informe quantas vezes.",
    };
}

export const metasValidas = (m: RegrasDeMeta) => Object.values(errosDasMetas(m)).every((e) => !e);

export function EditorDeMetas({ valor, onChange, mostrarErros, ingressos }: { valor: RegrasDeMeta; onChange: (m: RegrasDeMeta) => void; mostrarErros: boolean; ingressos: IngressoPlano[] }) {
    const erros = errosDasMetas(valor);
    // Guarda o que foi digitado: desligar e ligar de novo não apaga.
    const [minimo] = useState(valor.minimo ?? 10);
    const [cortesia] = useState(valor.cortesia ?? { aCada: 10, limite: 1 });
    const vezes = transferenciasDaCortesia(valor);
    const mudarCortesia = (patch: Partial<NonNullable<RegrasDeMeta["cortesia"]>>) => onChange({ ...valor, cortesia: { aCada: 10, limite: 1, ...valor.cortesia, ...patch } });
    const erro = (k: keyof typeof erros) => ({ isInvalid: mostrarErros && !!erros[k], hint: mostrarErros ? erros[k] : undefined });
    return (
        <div className="flex flex-col gap-5">
            <Toggle
                className="w-full"
                label="Mínimo de vendas para ganhar comissão"
                hint="Abaixo do mínimo, as vendas não geram comissão."
                isSelected={valor.minimo !== null}
                onChange={(v) => onChange({ ...valor, minimo: v ? minimo : null })}
            />
            <Surgir visivel={valor.minimo !== null}>
                <div className="grid gap-4 md:grid-cols-2">
                    <CampoQuantidade label="Ingressos vendidos" valor={valor.minimo ?? 0} onChange={(v) => onChange({ ...valor, minimo: v })} {...erro("minimo")} />
                </div>
            </Surgir>
            <Toggle
                className="w-full"
                label="Cortesia por meta"
                hint="Quem vende ganha cortesia a cada quantidade vendida."
                isSelected={!!valor.cortesia}
                onChange={(v) => onChange({ ...valor, cortesia: v ? cortesia : null })}
            />
            <Surgir visivel={!!valor.cortesia}>
                <div className="grid gap-4 md:grid-cols-2">
                    <CampoQuantidade label="A cada quantos ingressos vendidos" valor={valor.cortesia?.aCada ?? 0} onChange={(aCada) => onChange({ ...valor, cortesia: { limite: 1, ...valor.cortesia, aCada } })} {...erro("aCada")} />
                    <CampoQuantidade label="Máximo de cortesias" valor={valor.cortesia?.limite ?? 0} onChange={(limite) => onChange({ ...valor, cortesia: { aCada: 10, ...valor.cortesia, limite } })} {...erro("limite")} />
                </div>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <Select
                        label="Ingresso da cortesia"
                        selectedKey={valor.cortesia?.ingressoId ?? ingressos[0]?.id ?? null}
                        onSelectionChange={(k) => k && mudarCortesia({ ingressoId: String(k) })}
                        items={ingressos.map((i) => ({ id: i.id, label: `${i.nome}, ${i.setor}` }))}
                    >
                        {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                    </Select>
                    <Select
                        label="Quem pode usar"
                        selectedKey={vezes === 0 ? "dono" : "adiante"}
                        onSelectionChange={(k) => k && mudarCortesia({ transferencias: k === "dono" ? 0 : 1 })}
                        items={[
                            { id: "dono", label: "Só quem ganhou" },
                            { id: "adiante", label: "Pode passar adiante" },
                        ]}
                    >
                        {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                    </Select>
                    {vezes !== 0 && (
                        <CampoQuantidade
                            label="Quantas vezes pode passar adiante"
                            valor={Math.max(0, vezes)}
                            // Campo vazio vira -1: continua "pode passar adiante", com erro até informar.
                            onChange={(n) => mudarCortesia({ transferencias: n > 0 ? Math.min(n, 10) : -1 })}
                            isInvalid={mostrarErros && !!erros.transferencias}
                            hint={mostrarErros && erros.transferencias ? erros.transferencias : "Enviar para alguém já conta como 1. Até 10."}
                        />
                    )}
                </div>
                <p className="mt-3 text-sm text-tertiary">Cortesia não pode ser vendida.</p>
            </Surgir>
            <Surgir visivel={valor.minimo !== null || !!valor.cortesia}>
                <div className="grid gap-4 md:grid-cols-2">
                    <Select
                        label="Como somar as vendas"
                        hint="Vale para o mínimo e para a cortesia."
                        selectedKey={valor.contagem}
                        onSelectionChange={(k) => k && onChange({ ...valor, contagem: String(k) as ContagemDaMeta })}
                        items={Object.entries(ROTULO_CONTAGEM).map(([id, label]) => ({ id, label }))}
                    >
                        {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                    </Select>
                </div>
            </Surgir>
        </div>
    );
}
