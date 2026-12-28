import { useState } from "react";
import { Settings01, XClose } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Toggle } from "@/components/base/toggle/toggle";

/* ------------------------------------------------------------------ */
/*  Configuração de dev (BAS-91): só para quem testa o protótipo.      */
/* ------------------------------------------------------------------ */

const CHAVE = "backstage-old:comissarios-tela-vazia";

/** Ids escondidos pela simulação. O que for criado depois aparece; nada é apagado. */
export function useTelaVazia() {
    const [ocultos, setOcultos] = useState<string[] | null>(() => {
        try {
            return JSON.parse(sessionStorage.getItem(CHAVE) ?? "null");
        } catch {
            return null;
        }
    });
    const simular = (ids: string[] | null) => {
        if (ids) sessionStorage.setItem(CHAVE, JSON.stringify(ids));
        else sessionStorage.removeItem(CHAVE);
        setOcultos(ids);
    };
    return { ocultos: ocultos ? new Set(ocultos) : null, simular };
}

export function PainelDeDev({
    vazia,
    onVazia,
    onApresentacao,
    onReabrirExplicacoes,
    respostas,
    cliques,
}: {
    vazia: boolean;
    onVazia: (v: boolean) => void;
    onApresentacao: () => void;
    /** Só quando há explicação fechada. */
    onReabrirExplicacoes?: () => void;
    cliques: number;
    respostas: { data: string; interesse: boolean; comentario?: string }[];
}) {
    const [aberto, setAberto] = useState(false);
    return (
        <div className="fixed right-4 bottom-24 z-40 flex flex-col items-end gap-2 md:bottom-4">
            {aberto && (
                <section aria-label="Configuração de dev" className="flex max-h-[70vh] w-80 flex-col gap-4 overflow-y-auto rounded-2xl bg-primary p-4 shadow-xl ring-1 ring-secondary">
                    <div className="flex items-center justify-between">
                        <h2 className="text-sm font-semibold text-primary">Configuração de dev</h2>
                        <ButtonUtility size="xs" color="tertiary" icon={XClose} tooltip="Fechar" onClick={() => setAberto(false)} />
                    </div>
                    <Toggle label="Simular tela vazia" hint="Só esconde. Nenhum dado é apagado." isSelected={vazia} onChange={onVazia} />
                    <Button size="sm" color="secondary" onClick={onApresentacao}>
                        Rever o onboarding
                    </Button>
                    {onReabrirExplicacoes && (
                        <Button size="sm" color="secondary" onClick={onReabrirExplicacoes}>
                            Trazer as explicações de volta
                        </Button>
                    )}
                    <div className="flex flex-col gap-2 border-t border-secondary pt-3">
                        <p className="text-sm font-medium text-secondary">
                            Busca na Ingresse: {cliques} {cliques === 1 ? "clique" : "cliques"}, {respostas.length} {respostas.length === 1 ? "resposta" : "respostas"}
                        </p>
                        {respostas.map((r) => (
                            <p key={r.data} className="rounded-lg bg-secondary px-3 py-2 text-xs text-secondary">
                                <span className="font-semibold">{r.interesse ? "Tem interesse" : "Só comentou"}</span>
                                {r.comentario && `: ${r.comentario}`}
                            </p>
                        ))}
                    </div>
                </section>
            )}
            <Button size="sm" color="secondary" iconLeading={Settings01} onClick={() => setAberto((a) => !a)} aria-expanded={aberto}>
                Dev
            </Button>
        </div>
    );
}
