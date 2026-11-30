import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { Calendar, Ticket01 } from "@untitledui/icons";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { EmptyState } from "@/components/application/empty-state/empty-state";
import { Button } from "@/components/base/buttons/button";
import { CloseButton } from "@/components/base/buttons/close-button";
import { BackstageLayout } from "../../components/Backstage";
import { ArvoreIngressos } from "../components/arvore-ingressos";
import { Aviso, ROTA_IMPORTAR, TemaImportacao } from "../components/ui-importacao";
import { frasePorExtenso, useEstrutura, type ResumoEstrutura } from "../data/estrutura";

export interface EstadoRetorno {
    importado?: { resumo: ResumoEstrutura; arquivo: string };
}

/** Tela de Ingressos do evento (desenho de 30/10) com o acesso à importação por planilha. */
export function IngressosImportacao() {
    const navigate = useNavigate();
    const location = useLocation();
    const { sessoes } = useEstrutura();
    const [importado, setImportado] = useState((location.state as EstadoRetorno | null)?.importado ?? null);

    // O resultado vale para esta visita: ao recarregar, a tela volta ao normal.
    useEffect(() => {
        if (location.state) navigate(location.pathname, { replace: true, state: null });
    }, [location.pathname, location.state, navigate]);

    const vazio = sessoes.length === 0;
    const foraDoExperimento = (acao: string) => toast(`${acao} fica fora deste experimento`);

    return (
        <BackstageLayout activeSection="itens" activeItem="catalogo-ingressos">
            <TemaImportacao>
                <div className="flex min-w-0 flex-1 flex-col px-4 py-6 md:px-6">
                    <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <h1 className="text-display-xs font-bold text-primary">Ingressos</h1>
                        {!vazio && (
                            <div className="flex flex-wrap items-center gap-3">
                                <Button size="md" color="secondary" iconLeading={Calendar} onClick={() => foraDoExperimento("Filtrar por data")}>
                                    Filtrar por data
                                </Button>
                                <Button size="md" color="secondary" onClick={() => foraDoExperimento("Ajustar abertura de vendas")}>
                                    Ajustar abertura de vendas
                                </Button>
                                <Button size="md" color="secondary" onClick={() => navigate(ROTA_IMPORTAR)}>
                                    Importar planilha
                                </Button>
                                <Button size="md" color="primary" onClick={() => foraDoExperimento("Editar grupos")}>
                                    Editar grupos
                                </Button>
                            </div>
                        )}
                    </header>

                    <AnimatePresence initial={false}>
                        {importado && (
                            <motion.div
                                key="importado"
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
                                className="overflow-hidden"
                            >
                                <Aviso
                                    cor="success"
                                    papel="status"
                                    className="mt-6"
                                    titulo="Importação concluída"
                                    acoes={<CloseButton size="sm" label="Fechar aviso" onPress={() => setImportado(null)} />}
                                >
                                    {frasePorExtenso(importado.resumo)} criados a partir de {importado.arquivo}. As sessões novas estão marcadas com “Importada
                                    agora”.
                                </Aviso>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {vazio ? (
                        <div className="mt-6 flex flex-1 items-center justify-center rounded-2xl bg-secondary px-4 py-16 ring-1 ring-border-secondary">
                            <EmptyState size="md">
                                <EmptyState.Header pattern="none">
                                    <EmptyState.FeaturedIcon icon={Ticket01} color="gray" theme="modern" />
                                </EmptyState.Header>
                                <EmptyState.Content>
                                    <EmptyState.Title>Este evento ainda não tem ingressos</EmptyState.Title>
                                    <EmptyState.Description>
                                        Crie sessões, grupos e ingressos um por um ou importe tudo de uma vez com uma planilha.
                                    </EmptyState.Description>
                                </EmptyState.Content>
                                <EmptyState.Footer>
                                    <Button size="md" color="secondary" onClick={() => foraDoExperimento("Criar manualmente")}>
                                        Criar manualmente
                                    </Button>
                                    <Button size="md" color="primary" onClick={() => navigate(ROTA_IMPORTAR)}>
                                        Importar planilha
                                    </Button>
                                </EmptyState.Footer>
                            </EmptyState>
                        </div>
                    ) : (
                        <div className="mt-6">
                            <ArvoreIngressos key={sessoes.map((s) => s.id).join()} sessoes={sessoes} />
                        </div>
                    )}
                </div>
            </TemaImportacao>
        </BackstageLayout>
    );
}
