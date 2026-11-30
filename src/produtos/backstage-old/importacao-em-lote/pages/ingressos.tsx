import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { Calendar } from "@untitledui/icons";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { Button } from "@/components/base/buttons/button";
import { CloseButton } from "@/components/base/buttons/close-button";
import { BackstageLayout } from "../../components/Backstage";
import { ListaIngressos } from "../components/lista-ingressos";
import { paraTela } from "../data/tela-ingressos";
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
                        {/* Com o evento vazio não há o que filtrar nem editar: as ações ficam só no vazio. */}
                        {!vazio && (
                            <div className="flex flex-wrap items-center gap-3">
                                <Button size="md" color="secondary" iconLeading={Calendar} onClick={() => foraDoExperimento("Filtrar por data")}>
                                    Filtrar por data
                                </Button>
                                <Button size="md" color="secondary" onClick={() => foraDoExperimento("Ajustar abertura de vendas")}>
                                    Ajustar abertura de vendas
                                </Button>
                                <Button size="md" color="secondary" onClick={() => navigate(ROTA_IMPORTAR)}>
                                    Criar por planilha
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
                                    titulo="Ingressos criados"
                                    acoes={<CloseButton size="sm" label="Fechar aviso" onPress={() => setImportado(null)} />}
                                >
                                    {frasePorExtenso(importado.resumo)} criados a partir de {importado.arquivo}. As sessões novas estão marcadas com “Criada
                                    agora”.
                                </Aviso>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {vazio ? (
                        <EstadoSemIngressos onPlanilha={() => navigate(ROTA_IMPORTAR)} onManual={() => foraDoExperimento("Criar manualmente")} />
                    ) : (
                        <div className="mt-6">
                            <ListaIngressos key={sessoes.map((s) => s.id).join()} sessoesIniciais={paraTela(sessoes)} />
                        </div>
                    )}
                </div>
            </TemaImportacao>
        </BackstageLayout>
    );
}

/* --------------------------- Estado vazio --------------------------- */

/** Textos do vazio (definidos com o agente de writing). */
const VAZIO = {
    linha1: "Crie os ingressos e deixe",
    linha2: "o evento pronto para venda",
    legenda: "Comece pelos grupos e depois crie os ingressos.",
    planilha: "Criar automaticamente",
    manual: "Criar manualmente",
};

/** Vazio no padrão do Backstage (o mesmo do Gerenciamento de cotas): duas linhas grandes que se sobrepõem,
 *  legenda com o que dá para fazer aqui e as duas formas de criar. "Criar manualmente" fica em cima: aparece em todo evento novo,
 *  e muitos produtores têm poucas sessões e nenhuma planilha pronta. */
const EstadoSemIngressos = ({ onPlanilha, onManual }: { onPlanilha: () => void; onManual: () => void }) => (
    <main className="relative flex flex-1 flex-col items-center justify-center overflow-hidden py-16">
        <div className="z-10 flex flex-col items-center gap-6 text-center">
            <div className="flex flex-col items-center gap-4">
                {/* As duas linhas se sobrepõem 12px, como no Figma das cotas. A primeira é Inter Italic. */}
                <div className="flex flex-col items-center -space-y-3">
                    <p className="font-body text-[48px] leading-none tracking-[-0.025em] text-tertiary italic">{VAZIO.linha1}</p>
                    <h2 className="text-[60px] leading-[72px] font-semibold tracking-[-0.02em] text-primary">{VAZIO.linha2}</h2>
                </div>
                <p className="max-w-[520px] text-sm text-tertiary">{VAZIO.legenda}</p>
            </div>
            {/* Um embaixo do outro, mesma largura e mesmo peso (os dois secundários): são duas formas de criar, nenhuma é a principal. */}
            <div className="flex w-full max-w-[320px] flex-col gap-3">
                <Button size="lg" color="secondary" className="w-full" onClick={onManual}>
                    {VAZIO.manual}
                </Button>
                <Button size="lg" color="secondary" className="w-full" onClick={onPlanilha}>
                    {VAZIO.planilha}
                </Button>
            </div>
        </div>
    </main>
);
