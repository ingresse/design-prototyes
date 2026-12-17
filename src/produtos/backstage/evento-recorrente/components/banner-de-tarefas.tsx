import { AnimatePresence, motion } from "motion/react";
import { Loading02 } from "@untitledui/icons";
import { ProgressBarBase } from "@/components/base/progress-indicators/progress-indicators";
import { useTransicao } from "@/components/foundations/transicao";
import type { TarefaDaRecorrencia, TipoDeTarefa } from "@/plataforma";
import { plural, processadasDaTarefa, progressoDaTarefa } from "../data/recorrencia";
import { formatarNumero, formatarPorcento } from "../data/textos";

/*
 * Tarefas em segundo plano (REC-40): gerar as sessões, aplicar o modelo, editar em massa e programar a
 * venda rodam fora da tela, com o progresso aqui e o aviso ao terminar em qualquer tela (REC-41). O
 * produtor não precisa esperar parado: a mensagem diz que pode sair.
 */

const TITULO: Record<TipoDeTarefa, (n: number) => string> = {
    "gerar-sessoes": (n) => `Gerando ${plural(n, "sessão", "sessões")}`,
    "aplicar-modelo": (n) => `Aplicando o modelo em ${plural(n, "sessão", "sessões")}`,
    "editar-em-massa": (n) => `Editando ${plural(n, "sessão", "sessões")}`,
    "abrir-vendas": (n) => `Programando a venda de ${plural(n, "sessão", "sessões")}`,
};

export const tituloDaTarefa = (t: TarefaDaRecorrencia) => TITULO[t.tipo](t.total);

export function BannerDeTarefas({ tarefas, agoraMs }: { tarefas: TarefaDaRecorrencia[]; agoraMs: number }) {
    const transicao = useTransicao();
    return (
        <AnimatePresence initial={false}>
            {tarefas.map((t) => {
                const feitas = processadasDaTarefa(t, agoraMs);
                const progresso = progressoDaTarefa(t, agoraMs);
                return (
                    <motion.div
                        key={t.id}
                        layout
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={transicao}
                        className="overflow-hidden"
                    >
                        {/* Leitor de tela: anuncia o começo; o número que corre não é lido a cada passo. */}
                        <div className="flex flex-col gap-3 rounded-xl bg-primary p-4 ring-1 ring-secondary">
                            <div className="flex items-start gap-3">
                                <Loading02 aria-hidden="true" className="mt-0.5 size-5 shrink-0 animate-spin text-fg-brand-primary motion-reduce:animate-none" />
                                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                                    <p role="status" className="text-sm font-semibold text-primary">
                                        {tituloDaTarefa(t)}
                                    </p>
                                    <p className="text-sm text-tertiary">
                                        <span className="tabular-nums">
                                            {formatarNumero(feitas)} de {formatarNumero(t.total)}.
                                        </span>{" "}
                                        Pode sair desta tela: avisamos quando terminar.
                                    </p>
                                </div>
                                <span className="text-sm font-medium text-secondary tabular-nums">{formatarPorcento(progresso)}</span>
                            </div>
                            <ProgressBarBase value={progresso * 100} />
                        </div>
                    </motion.div>
                );
            })}
        </AnimatePresence>
    );
}
