import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { FileIcon } from "@untitledui/file-icons";
import { AlertCircle, CheckCircle, ChevronLeft, Download01, XCircle } from "@untitledui/icons";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { FileUpload, getReadableFileSize } from "@/components/application/file-upload/file-upload-base";
import { LoadingIndicator } from "@/components/application/loading-indicator/loading-indicator";
import { Dialog, Modal, ModalOverlay } from "@/components/application/modals/modal";
import { Tabs } from "@/components/application/tabs/tabs";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { ProgressBarBase } from "@/components/base/progress-indicators/progress-indicators";
import { FeaturedIcon } from "@/components/foundations/featured-icon/featured-icon";
import { cx } from "@/utils/cx";
import { BackstageLayout } from "../../components/Backstage";
import { EspelhoEmAbas } from "../components/espelho-em-abas";
import { ListaDeProblemas } from "../components/lista-de-problemas";
import { pegarArquivoPendente, useSimulacao } from "../components/painel-simulacao";
import { Aviso, Cartao, Girando, ROTA_INGRESSOS, TemaImportacao } from "../components/ui-importacao";
import {
    EVENTO_NOME,
    adicionarImportadas,
    brl,
    contar,
    diaDaSemana,
    frasePorExtenso,
    lerEstrutura,
    plural,
    useEstrutura,
    type ResumoEstrutura,
} from "../data/estrutura";
import { LIMITE_BYTES, baixarPlanilha, lerPlanilha, type Problema, type ResultadoLeitura } from "../data/planilha";
import type { EstadoRetorno } from "./ingressos";

/* Uma página só, sem wizard: envia a planilha e o espelho do que vai ser criado aparece logo abaixo, na largura
   toda da tela (referências: Pipedrive, Square, 7shifts e Remote no Mobbin). "Criar ingressos" fica no cabeçalho. */

type Fase =
    | { tipo: "enviar" }
    | { tipo: "lendo"; arquivo: File }
    | { tipo: "problemas"; arquivo: File; resultado: ResultadoLeitura }
    | { tipo: "pronta"; arquivo: File; resultado: ResultadoLeitura }
    | { tipo: "importando"; arquivo: File; resultado: ResultadoLeitura }
    | { tipo: "falhou"; arquivo: File; resultado: ResultadoLeitura };

const EASE = [0.22, 1, 0.36, 1] as const;

const problemaDeArquivo = (titulo: string, comoCorrigir: string, naPlanilha?: string): ResultadoLeitura => ({
    problemas: [{ id: "arq", gravidade: "erro", aba: "Arquivo", codigo: "arquivo", titulo, comoCorrigir, naPlanilha }],
    previa: { sessoes: [], grupos: [], ingressos: [], colunasIgnoradas: [] },
    estrutura: null,
});

export function ImportarPlanilha() {
    const navigate = useNavigate();
    const reduzir = useReducedMotion();
    const { sessoes: existentes } = useEstrutura();
    const { falharImportacao, arquivoPendente } = useSimulacao();
    const [fase, setFase] = useState<Fase>({ tipo: "enviar" });
    const [tentativa, setTentativa] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);

    const ler = async (arquivo: File) => {
        setFase({ tipo: "lendo", arquivo });
        const ext = arquivo.name.split(".").pop()?.toLowerCase();
        const espera = new Promise((r) => setTimeout(r, 900));
        let resultado: ResultadoLeitura;
        if (ext !== "xlsx") {
            resultado = problemaDeArquivo(
                "Esse arquivo não é uma planilha .xlsx",
                "Salve a planilha como .xlsx e envie de novo. No Excel: Arquivo › Salvar como. No Google Planilhas: Arquivo › Fazer download › Microsoft Excel.",
                arquivo.name,
            );
        } else if (arquivo.size > LIMITE_BYTES) {
            resultado = problemaDeArquivo(
                "A planilha passa de 5 MB",
                "Apague abas e linhas que não fazem parte da criação, como cálculos de apoio, e envie de novo.",
                getReadableFileSize(arquivo.size),
            );
        } else {
            resultado = await lerPlanilha(arquivo, lerEstrutura().sessoes);
        }
        await espera;
        setFase({ tipo: resultado.estrutura ? "pronta" : "problemas", arquivo, resultado });
    };

    // Arquivo enviado pelo painel de simulação.
    useEffect(() => {
        const f = pegarArquivoPendente();
        if (f) void ler(f);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [arquivoPendente]);

    const escolherOutro = () => inputRef.current?.click();

    const importar = () => {
        if (fase.tipo !== "pronta" && fase.tipo !== "falhou") return;
        setTentativa((t) => t + 1);
        setFase({ tipo: "importando", arquivo: fase.arquivo, resultado: fase.resultado });
    };

    const concluir = (arquivo: File, resultado: ResultadoLeitura) => {
        const resumo = contar(resultado.estrutura!);
        adicionarImportadas(resultado.estrutura!);
        navigate(ROTA_INGRESSOS, { state: { importado: { resumo, arquivo: arquivo.name } } satisfies EstadoRetorno });
    };

    const processando = fase.tipo === "importando" || fase.tipo === "falhou";

    return (
        <BackstageLayout activeSection="itens" activeItem="catalogo-ingressos">
            <TemaImportacao>
                <CabecalhoPagina
                    titulo="Criar ingressos automaticamente"
                    onVoltar={() => navigate(ROTA_INGRESSOS)}
                    acoes={
                        <>
                            <Button size="md" color="secondary" iconLeading={Download01} onClick={() => baixarPlanilha()}>
                                Baixar planilha modelo
                            </Button>
                            <Button
                                size="md"
                                color="primary"
                                isDisabled={fase.tipo !== "pronta"}
                                isLoading={fase.tipo === "importando"}
                                showTextWhileLoading
                                onClick={importar}
                            >
                                Criar ingressos
                            </Button>
                        </>
                    }
                />

                {/* Input escondido para "Enviar planilha corrigida" e "Trocar arquivo". */}
                <input
                    ref={inputRef}
                    type="file"
                    accept=".xlsx"
                    className="sr-only"
                    tabIndex={-1}
                    aria-hidden="true"
                    onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = "";
                        if (f) void ler(f);
                    }}
                />

                <main className="flex min-w-0 flex-1 flex-col gap-6 px-6 pt-2 pb-16">
                    <Planilha
                        fase={processando ? { tipo: "pronta", arquivo: fase.arquivo, resultado: fase.resultado } : fase}
                        existentes={contar(existentes)}
                        onArquivo={ler}
                        onOutro={escolherOutro}
                    />
                </main>

                {/* Criando: um modal com carregamento por cima do espelho; na falha, o mesmo modal explica e oferece tentar de novo. */}
                {processando && (
                    <ModalCriando
                        key={fase.tipo === "importando" ? `imp-${tentativa}` : "falhou"}
                        falhou={fase.tipo === "falhou"}
                        resumo={contar(fase.resultado.estrutura!)}
                        falhar={falharImportacao}
                        onFim={(ok) =>
                            ok ? concluir(fase.arquivo, fase.resultado) : setFase({ tipo: "falhou", arquivo: fase.arquivo, resultado: fase.resultado })
                        }
                        onTentarDeNovo={importar}
                        onFechar={() => setFase({ tipo: "pronta", arquivo: fase.arquivo, resultado: fase.resultado })}
                    />
                )}
            </TemaImportacao>
        </BackstageLayout>
    );
}

/** Cabeçalho da página, como o das listagens do Backstage: voltar e título à esquerda, ações à direita. Fica fixo ao rolar. */
function CabecalhoPagina({ titulo, onVoltar, acoes }: { titulo: string; onVoltar: () => void; acoes: React.ReactNode }) {
    const [rolou, setRolou] = useState(false);
    useEffect(() => {
        const onScroll = () => setRolou(window.scrollY > 8);
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);
    return (
        <header
            className={cx(
                "sticky top-0 z-30 flex flex-wrap items-center gap-3 border-b bg-[var(--importacao-fundo-pagina)] px-6 py-5 transition-colors duration-200 ease-out",
                rolou ? "border-secondary" : "border-transparent",
            )}
        >
            <ButtonUtility size="sm" color="secondary" icon={ChevronLeft} tooltip="Voltar para Ingressos" onClick={onVoltar} />
            <h1 className="min-w-0 flex-1 text-display-xs font-bold text-primary">{titulo}</h1>
            <div className="flex flex-wrap items-center gap-3">{acoes}</div>
        </header>
    );
}

/* ------------------------------ Planilha e espelho ------------------------------ */

function Planilha({
    fase,
    existentes,
    onArquivo,
    onOutro,
}: {
    fase: Extract<Fase, { tipo: "enviar" | "lendo" | "problemas" | "pronta" }>;
    existentes: ResumoEstrutura;
    onArquivo: (f: File) => void;
    onOutro: () => void;
}) {
    const erros = fase.tipo === "problemas" ? fase.resultado.problemas.filter((p) => p.gravidade === "erro") : [];
    return (
        <>
            {existentes.sessoes > 0 && (
                <Aviso titulo="Este evento já tem ingressos">
                    O evento já tem {frasePorExtenso(existentes)}. A planilha só cria itens novos: nada do que existe é apagado ou alterado. Se ela repetir uma
                    sessão do evento, a gente avisa antes de criar.
                </Aviso>
            )}

            {fase.tipo === "enviar" ? (
                <section aria-label="Envie a planilha" className="flex flex-col gap-3">
                    <p className="text-sm text-tertiary">Envie uma planilha e crie sessões, grupos, ingressos e lotes de uma vez.</p>
                    {/* A área inteira abre a escolha do arquivo, não só o "Clique para enviar". */}
                    <div
                        className="cursor-pointer rounded-xl transition duration-100 ease-linear hover:[&_.zona-envio]:bg-secondary hover:[&_.zona-envio]:ring-border-primary"
                        onClick={(e) => {
                            const alvo = e.target as HTMLElement;
                            if (alvo.closest("button, label, input")) return;
                            e.currentTarget.querySelector<HTMLInputElement>('input[type="file"]')?.click();
                        }}
                    >
                        <FileUpload.DropZone
                            className="zona-envio py-10"
                            accept=".xlsx"
                            allowsMultiple={false}
                            hint="Planilha .xlsx de até 5 MB"
                            onDropFiles={(files) => files[0] && onArquivo(files[0])}
                            onDropUnacceptedFiles={(files) => files[0] && onArquivo(files[0])}
                            onSizeLimitExceed={(files) => files[0] && onArquivo(files[0])}
                        />
                    </div>
                </section>
            ) : (
                <LinhaArquivo
                    arquivo={fase.arquivo}
                    estado={fase.tipo === "lendo" ? "lendo" : fase.tipo === "pronta" ? "ok" : "erro"}
                    detalhe={
                        fase.tipo === "lendo"
                            ? "Conferindo a planilha…"
                            : fase.tipo === "pronta"
                              ? "Planilha sem erros"
                              : erros.length === 1
                                ? "1 erro para corrigir"
                                : `${erros.length} erros para corrigir`
                    }
                    acao={
                        fase.tipo !== "lendo" && (
                            <Button size="sm" color="link-gray" onClick={onOutro}>
                                Trocar arquivo
                            </Button>
                        )
                    }
                />
            )}

            {fase.tipo === "problemas" && <Problemas problemas={fase.resultado.problemas} onOutro={onOutro} />}
            {fase.tipo === "pronta" && <Espelho resultado={fase.resultado} existentes={existentes} />}
        </>
    );
}

function Problemas({ problemas, onOutro }: { problemas: Problema[]; onOutro: () => void }) {
    const erros = problemas.filter((p) => p.gravidade === "erro");
    const avisos = problemas.filter((p) => p.gravidade === "aviso");
    return (
        <div className="flex flex-col gap-6">
            <Aviso
                cor="error"
                papel="alert"
                titulo={erros.length === 1 ? "A planilha tem 1 erro" : `A planilha tem ${erros.length} erros`}
                acoes={
                    <Button size="md" color="primary" onClick={onOutro}>
                        Enviar planilha corrigida
                    </Button>
                }
            >
                Nada foi criado no evento. Corrija os erros abaixo no Excel ou no Google Planilhas e envie a planilha de novo.
            </Aviso>
            <ListaDeProblemas problemas={problemas} gravidade="erro" />

            {avisos.length > 0 && (
                <div className="flex flex-col gap-3">
                    <p className="text-sm text-tertiary">Avisos: não impedem a criação, mas vale conferir.</p>
                    <ListaDeProblemas problemas={problemas} gravidade="aviso" />
                </div>
            )}
        </div>
    );
}

function LinhaArquivo({ arquivo, estado, detalhe, acao }: { arquivo: File; estado: "lendo" | "erro" | "ok"; detalhe: string; acao?: React.ReactNode }) {
    return (
        <div
            className={cx(
                "flex items-center gap-3 rounded-xl bg-primary p-4 ring-1 ring-border-secondary ring-inset",
                estado === "erro" && "ring-2 ring-border-error",
            )}
        >
            <FileIcon type="xlsx" theme="dark" className="size-10 shrink-0" />
            <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium text-primary">{arquivo.name}</span>
                <span className="flex items-center gap-1.5 text-sm text-tertiary" aria-live="polite">
                    {estado === "lendo" && <Girando />}
                    {estado === "erro" && <XCircle className="size-4 text-fg-error-primary" aria-hidden="true" />}
                    {estado === "ok" && <CheckCircle className="size-4 text-fg-success-primary" aria-hidden="true" />}
                    {getReadableFileSize(arquivo.size)} · {detalhe}
                </span>
            </div>
            {acao}
        </div>
    );
}

/* ------------------------------ Espelho da planilha ------------------------------ */

function Espelho({ resultado, existentes }: { resultado: ResultadoLeitura; existentes: ResumoEstrutura }) {
    const resumo = contar(resultado.estrutura!);
    const { previa } = resultado;
    const avisos = resultado.problemas.filter((p) => p.gravidade === "aviso");
    const pilulas = [
        plural(resumo.sessoes, "sessão", "sessões"),
        plural(resumo.grupos, "grupo", "grupos"),
        plural(resumo.ingressos, "ingresso", "ingressos"),
        plural(resumo.lotes, "lote", "lotes"),
    ];
    // Só as colunas opcionais que vieram preenchidas em algum ingresso.

    return (
        <>
            {/* Resumo solto, em linha: o que o evento vai ganhar. */}
            <section aria-label="Resumo" className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-secondary">O evento vai ganhar</span>
                    {pilulas.map((p) => (
                        <Badge key={p} size="lg" type="modern" color="gray" className="tabular-nums">
                            {p}
                        </Badge>
                    ))}
                </div>
                {existentes.sessoes > 0 && (
                    <p className="text-sm text-tertiary">Entra junto com o que o evento já tem ({frasePorExtenso(existentes)}), sem alterar nada.</p>
                )}
            </section>

            {avisos.length > 0 && (
                <section aria-label="Avisos" className="flex flex-col gap-3">
                    <div className="flex flex-col gap-1">
                        <h2 className="text-md font-semibold text-primary">{avisos.length === 1 ? "Confira 1 aviso" : `Confira ${avisos.length} avisos`}</h2>
                        <p className="text-sm text-tertiary">Não impedem a criação. Se algo estiver errado, corrija a planilha e envie de novo.</p>
                    </div>
                    <ListaDeProblemas problemas={avisos} gravidade="aviso" />
                </section>
            )}

            <EspelhoEmAbas previa={previa} avisos={avisos} />
        </>
    );
}

/* ------------------------------ Criando (modal) ------------------------------ */

const NIVEIS = [
    ["sessoes", "Sessões"],
    ["grupos", "Grupos"],
    ["ingressos", "Ingressos"],
    ["lotes", "Lotes"],
] as const;

function ModalCriando({
    falhou,
    resumo,
    falhar,
    onFim,
    onTentarDeNovo,
    onFechar,
}: {
    falhou: boolean;
    resumo: ResumoEstrutura;
    falhar: boolean;
    onFim: (ok: boolean) => void;
    onTentarDeNovo: () => void;
    onFechar: () => void;
}) {
    const reduzir = useReducedMotion();
    // Nível em andamento (0 a 3); 4 = tudo pronto.
    const [atual, setAtual] = useState(0);

    // Simulação: cada nível leva um instante e ganha o check; com a falha ligada, para nos ingressos.
    useEffect(() => {
        if (falhou) return;
        let nivel = 0;
        const id = window.setInterval(() => {
            if (falhar && nivel === 2) {
                window.clearInterval(id);
                onFim(false);
                return;
            }
            nivel++;
            setAtual(nivel);
            if (nivel === NIVEIS.length) {
                window.clearInterval(id);
                window.setTimeout(() => onFim(true), 700);
            }
        }, 750);
        return () => window.clearInterval(id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <ModalOverlay isOpen isDismissable={falhou} onOpenChange={(aberto) => !aberto && onFechar()}>
            <Modal className="max-w-[420px]">
                <Dialog aria-label={falhou ? "Não foi possível criar os ingressos" : "Criando ingressos"}>
                    <div className="tema-importacao w-full rounded-2xl bg-primary p-6 shadow-xl ring-1 ring-border-secondary">
                        {falhou ? (
                            <div className="flex flex-col gap-4" role="alert">
                                <FeaturedIcon icon={AlertCircle} color="error" theme="outline" size="md" />
                                <div className="flex flex-col gap-1">
                                    <h2 className="text-lg font-semibold text-primary">Não foi possível criar os ingressos</h2>
                                    <p className="text-sm text-tertiary">
                                        Algo falhou do nosso lado e nada foi criado no evento. Tente de novo: a planilha continua aqui e nada vai duplicar. Se
                                        acontecer de novo, fale com o suporte.
                                    </p>
                                </div>
                                <div className="mt-2 grid grid-cols-2 gap-3">
                                    <Button size="lg" color="secondary" onClick={onFechar}>
                                        Cancelar
                                    </Button>
                                    <Button size="lg" color="primary" onClick={onTentarDeNovo}>
                                        Tentar de novo
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <div className="flex flex-col gap-5" aria-live="polite">
                                <div className="flex flex-col gap-1">
                                    <h2 className="text-lg font-semibold text-primary">
                                        {atual === NIVEIS.length ? "Ingressos criados" : "Criando ingressos…"}
                                    </h2>
                                    <p className="text-sm text-tertiary">Fique nesta página até terminar.</p>
                                </div>
                                <ul className="flex flex-col gap-3">
                                    {NIVEIS.map(([k, rotulo], n) => {
                                        const feito = n < atual;
                                        const agora = n === atual;
                                        return (
                                            <li key={k} className="flex items-center gap-3">
                                                <span className="flex size-6 shrink-0 items-center justify-center">
                                                    <AnimatePresence mode="wait" initial={false}>
                                                        {feito ? (
                                                            <motion.span
                                                                key="ok"
                                                                initial={reduzir ? false : { scale: 0.4, opacity: 0 }}
                                                                animate={{ scale: 1, opacity: 1 }}
                                                                transition={{ type: "spring", stiffness: 520, damping: 22 }}
                                                            >
                                                                <CheckCircle className="size-6 text-fg-success-primary" aria-hidden="true" />
                                                            </motion.span>
                                                        ) : agora ? (
                                                            <motion.span key="girando" exit={{ opacity: 0 }}>
                                                                <span className="block size-5 animate-spin rounded-full border-2 border-secondary border-t-fg-brand-primary motion-reduce:animate-none" />
                                                            </motion.span>
                                                        ) : (
                                                            <span key="espera" className="block size-5 rounded-full ring-1 ring-border-primary ring-inset" />
                                                        )}
                                                    </AnimatePresence>
                                                </span>
                                                <span className={cx("flex-1 text-sm", feito || agora ? "font-medium text-primary" : "text-tertiary")}>
                                                    {rotulo}
                                                </span>
                                                <span
                                                    className={cx("text-sm tabular-nums transition-colors", feito ? "text-success-primary" : "text-quaternary")}
                                                >
                                                    {feito
                                                        ? `${resumo[k].toLocaleString("pt-BR")} ${k === "sessoes" ? (resumo[k] === 1 ? "criada" : "criadas") : resumo[k] === 1 ? "criado" : "criados"}`
                                                        : resumo[k].toLocaleString("pt-BR")}
                                                </span>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        )}
                    </div>
                </Dialog>
            </Modal>
        </ModalOverlay>
    );
}
