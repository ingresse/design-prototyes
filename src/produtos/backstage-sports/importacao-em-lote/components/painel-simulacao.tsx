/* Painel de simulação (Shift+D): fora do fluxo da operação. Troca o cenário do evento,
   baixa ou envia as planilhas de exemplo e força a falha no processamento. */

import { useEffect, useState, useSyncExternalStore } from "react";
import { useLocation, useNavigate } from "react-router";
import { Download01, Upload01, XClose } from "@untitledui/icons";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Toggle } from "@/components/base/toggle/toggle";
import { cx } from "@/utils/cx";
import { definirCenario, useEstrutura, type Cenario } from "../data/estrutura";
import { CENARIOS_PLANILHA, arquivoDeExemplo, baixarPlanilha } from "../data/planilha";

/* --------------------------- Store da simulação --------------------------- */

let sim = { falharImportacao: false, arquivoPendente: null as File | null };
const ouvintes = new Set<() => void>();
const mudar = (parcial: Partial<typeof sim>) => {
    sim = { ...sim, ...parcial };
    ouvintes.forEach((o) => o());
};

export function useSimulacao() {
    return useSyncExternalStore(
        (o) => {
            ouvintes.add(o);
            return () => ouvintes.delete(o);
        },
        () => sim,
        () => sim,
    );
}

/** A tela de importação pega o arquivo enviado pelo painel (uma vez só). */
export function pegarArquivoPendente() {
    const f = sim.arquivoPendente;
    if (f) mudar({ arquivoPendente: null });
    return f;
}

/* --------------------------------- Painel --------------------------------- */

export function PainelSimulacao() {
    const [aberto, setAberto] = useState(false);
    const { cenario } = useEstrutura();
    const { falharImportacao } = useSimulacao();
    const navigate = useNavigate();
    const { pathname } = useLocation();

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const alvo = e.target as HTMLElement | null;
            if (alvo?.closest?.("input, textarea, [contenteditable=true]")) return;
            if (e.shiftKey && e.key.toLowerCase() === "d") setAberto((v) => !v);
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, []);

    if (!aberto) return null;

    const enviar = (id: (typeof CENARIOS_PLANILHA)[number]["id"]) => {
        mudar({ arquivoPendente: arquivoDeExemplo(id) });
        if (!pathname.endsWith("/importar")) navigate("/backstage-sports/importacao-em-lote/importar");
    };

    const trocarCenario = (c: Cenario) => {
        definirCenario(c);
        navigate("/backstage-sports/importacao-em-lote");
    };

    return (
        <aside
            aria-label="Simulação do experimento"
            className="fixed bottom-6 left-6 z-50 flex max-h-[80vh] w-[340px] flex-col overflow-hidden rounded-xl bg-primary shadow-xl ring-1 ring-border-secondary"
        >
            <header className="flex items-center justify-between gap-2 border-b border-secondary px-4 py-3">
                <div className="flex flex-col">
                    <span className="text-sm font-semibold text-primary">Simulação</span>
                    <span className="text-xs text-tertiary">Shift+D mostra ou esconde</span>
                </div>
                <ButtonUtility size="xs" color="tertiary" icon={XClose} tooltip="Fechar" onClick={() => setAberto(false)} />
            </header>
            <div className="flex flex-col gap-5 overflow-y-auto px-4 py-4">
                <section className="flex flex-col gap-2">
                    <span className="text-xs font-semibold text-tertiary">Evento</span>
                    <div className="grid grid-cols-2 gap-2">
                        {(
                            [
                                ["vazio", "Sem ingressos"],
                                ["com-estrutura", "Com ingressos"],
                            ] as const
                        ).map(([id, rotulo]) => (
                            <button
                                key={id}
                                type="button"
                                onClick={() => trocarCenario(id)}
                                className={cx(
                                    "rounded-lg px-3 py-2 text-sm font-medium ring-1 transition duration-100 ease-linear ring-inset",
                                    cenario === id
                                        ? "bg-secondary text-primary ring-border-primary"
                                        : "text-secondary ring-border-secondary hover:bg-secondary",
                                )}
                            >
                                {rotulo}
                            </button>
                        ))}
                    </div>
                </section>

                <section className="flex flex-col gap-1">
                    <span className="mb-1 text-xs font-semibold text-tertiary">Planilhas de exemplo</span>
                    {CENARIOS_PLANILHA.map((c) => (
                        <div key={c.id} className="flex items-center justify-between gap-2 rounded-lg py-1 pr-1 pl-2 hover:bg-secondary">
                            <span className="min-w-0 text-sm text-secondary">{c.rotulo}</span>
                            <span className="flex shrink-0 items-center">
                                <ButtonUtility size="xs" color="tertiary" icon={Upload01} tooltip="Enviar" onClick={() => enviar(c.id)} />
                                <ButtonUtility size="xs" color="tertiary" icon={Download01} tooltip="Baixar" onClick={() => baixarPlanilha(c.id)} />
                            </span>
                        </div>
                    ))}
                </section>

                <section className="flex flex-col gap-2">
                    <span className="text-xs font-semibold text-tertiary">Processamento</span>
                    <Toggle size="sm" label="Falhar ao importar" isSelected={falharImportacao} onChange={(v) => mudar({ falharImportacao: v })} />
                </section>
            </div>
        </aside>
    );
}
