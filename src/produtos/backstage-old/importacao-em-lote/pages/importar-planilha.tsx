import { Children, useEffect, useRef, useState, type FC } from "react";
import { useNavigate } from "react-router";
import { FileIcon } from "@untitledui/file-icons";
import {
    AlertCircle,
    AlertTriangle,
    CalendarDate,
    Check,
    CheckCircle,
    ChevronLeft,
    Download01,
    LayersThree01,
    LayoutGrid01,
    Ticket01,
    XCircle,
} from "@untitledui/icons";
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
import { CaixaProblema, EspelhoEmAbas } from "../components/espelho-em-abas";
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
                `A planilha tem ${getReadableFileSize(arquivo.size)}, acima do limite de 5 MB`,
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
    // Avisos de estrutura (ex.: abas lidas pela ordem): no cartão do arquivo, como os erros, com a borda amarela.
    const avisosGerais = fase.tipo === "pronta" ? fase.resultado.problemas.filter((p) => p.gravidade === "aviso" && foraDaLinha(p)) : [];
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
                    estado={fase.tipo === "lendo" ? "lendo" : fase.tipo === "pronta" ? (avisosGerais.length ? "aviso" : "ok") : "erro"}
                    detalhe={
                        fase.tipo === "lendo"
                            ? "Conferindo a planilha…"
                            : fase.tipo === "pronta"
                              ? avisosGerais.length
                                  ? `Sem erros · ${avisosGerais.length === 1 ? "1 ponto" : `${avisosGerais.length} pontos`} a conferir`
                                  : "Planilha sem erros"
                              : erros.length === 1
                                ? "1 ponto a corrigir"
                                : `${erros.length} pontos a corrigir`
                    }
                    acao={
                        fase.tipo === "problemas" ? (
                            <Button size="md" color="primary" onClick={onOutro}>
                                Enviar planilha corrigida
                            </Button>
                        ) : (
                            fase.tipo !== "lendo" && (
                                <Button size="sm" color="link-gray" onClick={onOutro}>
                                    Trocar arquivo
                                </Button>
                            )
                        )
                    }
                >
                    {fase.tipo === "problemas" && <ErrosDoArquivo resultado={fase.resultado} />}
                    {fase.tipo === "pronta" && avisosGerais.map((p) => <CaixaProblema key={p.id} problema={p} semOnde className="max-w-none" />)}
                </LinhaArquivo>
            )}

            {fase.tipo === "problemas" && <Problemas resultado={fase.resultado} />}
            {fase.tipo === "pronta" && <Espelho resultado={fase.resultado} existentes={existentes} />}
        </>
    );
}

/** Problema que não pertence a uma linha de dados (arquivo, aba, cabeçalho): fica na lista acima das abas. */
const foraDaLinha = (p: Problema) => p.aba === "Arquivo" || !p.linha || p.linha === 1;

/** Dentro do cartão do arquivo: o que aconteceu e os erros que não são de uma linha (arquivo, aba, cabeçalho), com todo o contexto. */
function ErrosDoArquivo({ resultado }: { resultado: ResultadoLeitura }) {
    const gerais = resultado.problemas.filter((p) => foraDaLinha(p) && p.gravidade === "erro");
    const temNasLinhas = resultado.problemas.some((p) => !foraDaLinha(p) && p.gravidade === "erro");
    return (
        <>
            <p className="text-sm text-tertiary">
                Nada foi criado no evento. Corrija a planilha e envie de novo.
                {temNasLinhas && " Os pontos de cada linha estão nas abas abaixo."}
            </p>
            {gerais.map((p) => (
                <CaixaProblema key={p.id} problema={p} semOnde className="max-w-none" />
            ))}
        </>
    );
}

/** Com erro: o espelho com cada ponto na própria linha (o resumo e os erros gerais ficam no cartão do arquivo). */
function Problemas({ resultado }: { resultado: ResultadoLeitura }) {
    const { problemas, previa } = resultado;
    const temEspelho = previa.sessoes.length + previa.grupos.length + previa.ingressos.length > 0;
    if (!temEspelho) return null;
    return <EspelhoEmAbas previa={previa} problemas={problemas.filter((p) => !foraDaLinha(p))} />;
}

/** Cartão do arquivo enviado. Com erro, é o mesmo componente que explica o que fazer: resumo, erros da planilha
 *  inteira (aba, linha, coluna) e um único botão para enviar a planilha corrigida. Fundo preto; a borda indica o erro. */
function LinhaArquivo({
    arquivo,
    estado,
    detalhe,
    acao,
    children,
}: {
    arquivo: File;
    estado: "lendo" | "erro" | "aviso" | "ok";
    detalhe: string;
    acao?: React.ReactNode;
    children?: React.ReactNode;
}) {
    return (
        <div
            className={cx(
                "flex flex-col overflow-hidden rounded-xl border",
                estado === "erro"
                    ? "border-2 border-error bg-[var(--importacao-fundo-pagina)]"
                    : estado === "aviso"
                      ? "border-secondary bg-[var(--importacao-fundo-pagina)]"
                      : "border-secondary bg-primary",
            )}
        >
            <div className="flex items-center gap-3 p-4">
                <FileIcon type="xlsx" theme="dark" className="size-10 shrink-0" />
                <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-medium text-primary">{arquivo.name}</span>
                    <span className="flex items-center gap-1.5 text-sm text-tertiary" aria-live="polite">
                        {estado === "lendo" && <Girando />}
                        {estado === "erro" && <XCircle className="size-4 text-fg-error-primary" aria-hidden="true" />}
                        {estado === "aviso" && <AlertTriangle className="size-4 text-fg-warning-primary" aria-hidden="true" />}
                        {estado === "ok" && <CheckCircle className="size-4 text-fg-success-primary" aria-hidden="true" />}
                        {getReadableFileSize(arquivo.size)} · {detalhe}
                    </span>
                </div>
                {acao}
            </div>
            {/* Só abre a parte de baixo (com o divisor) quando há o que mostrar: sem erro nem aviso, o cartão é só a linha do arquivo. */}
            {Children.toArray(children).length > 0 && <div className="flex flex-col gap-4 border-t border-secondary px-4 pt-4 pb-4">{children}</div>}
        </div>
    );
}

/* ------------------------------ Espelho da planilha ------------------------------ */

function Espelho({ resultado, existentes }: { resultado: ResultadoLeitura; existentes: ResumoEstrutura }) {
    const resumo = contar(resultado.estrutura!);
    const { previa } = resultado;
    const avisos = resultado.problemas.filter((p) => p.gravidade === "aviso");
    // Só as colunas opcionais que vieram preenchidas em algum ingresso.

    return (
        <>
            {/* Resumo solto, em linha: o que o evento vai ganhar. */}
            {existentes.sessoes > 0 && (
                <p className="text-sm text-tertiary">Entra junto com o que o evento já tem ({frasePorExtenso(existentes)}), sem alterar nada.</p>
            )}

            <EspelhoEmAbas previa={previa} problemas={avisos.filter((p) => !foraDaLinha(p))} />
        </>
    );
}

/* ------------------------------ Criando (modal) ------------------------------ */

/** Etapas da criação, na ordem da estrutura. Texto de cada uma: TXT_CRIANDO (agente de writing). */
const NIVEIS = [
    { k: "sessoes", icone: CalendarDate },
    { k: "grupos", icone: LayoutGrid01 },
    { k: "ingressos", icone: Ticket01 },
    { k: "lotes", icone: LayersThree01 },
] as const;

const TXT_CRIANDO = {
    sessoes: (n: number) => (n === 1 ? "Criando 1 sessão…" : `Criando ${n.toLocaleString("pt-BR")} sessões…`),
    grupos: (n: number) => (n === 1 ? "Criando 1 grupo…" : `Criando ${n.toLocaleString("pt-BR")} grupos…`),
    ingressos: (n: number) => (n === 1 ? "Criando 1 ingresso…" : `Criando ${n.toLocaleString("pt-BR")} ingressos…`),
    lotes: (n: number) => (n === 1 ? "Criando 1 lote…" : `Criando ${n.toLocaleString("pt-BR")} lotes…`),
    fim: "Ingressos criados",
    apoio: "Fique nesta página até terminar.",
    voltando: "Voltando para Ingressos…",
};

/** Anel de progresso em SVG: preenche por etapa, com o ícone da etapa no centro; no fim vira um check. */
function AnelEtapas({ etapa, total, Icone, pronto }: { etapa: number; total: number; Icone: FC<{ className?: string }>; pronto: boolean }) {
    const reduzir = useReducedMotion();
    const R = 34;
    const C = 2 * Math.PI * R;
    const fracao = pronto ? 1 : (etapa + 0.5) / total;
    return (
        <div className="relative size-24">
            <svg viewBox="0 0 80 80" className="size-full -rotate-90" aria-hidden="true">
                <circle cx="40" cy="40" r={R} fill="none" strokeWidth="5" className="stroke-[var(--color-bg-tertiary)]" />
                <motion.circle
                    cx="40"
                    cy="40"
                    r={R}
                    fill="none"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray={C}
                    className={pronto ? "stroke-[var(--color-fg-success-primary)]" : "stroke-[var(--color-fg-brand-primary)]"}
                    initial={false}
                    animate={{ strokeDashoffset: C * (1 - fracao) }}
                    transition={{ duration: reduzir ? 0 : 0.6, ease: [0.22, 1, 0.36, 1] }}
                />
            </svg>
            {/* Brilho girando enquanto cria: mostra que está andando mesmo entre uma etapa e outra. */}
            {!pronto && !reduzir && (
                <motion.span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full"
                    style={{
                        background: "conic-gradient(from 0deg, transparent 0deg, transparent 300deg, rgb(255 255 255 / 0.18) 350deg, transparent 360deg)",
                    }}
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1.4, repeat: Infinity, ease: "linear" }}
                />
            )}
            <div className="absolute inset-0 flex items-center justify-center">
                <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                        key={pronto ? "ok" : etapa}
                        initial={reduzir ? false : { scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={reduzir ? undefined : { scale: 0.5, opacity: 0 }}
                        transition={pronto ? { type: "spring", stiffness: 480, damping: 20 } : { duration: 0.2 }}
                    >
                        {pronto ? (
                            <Check className="size-9 text-fg-success-primary" strokeWidth={2.5} aria-hidden="true" />
                        ) : (
                            <Icone className="size-8 text-fg-secondary" aria-hidden="true" />
                        )}
                    </motion.span>
                </AnimatePresence>
            </div>
        </div>
    );
}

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
    // Etapa em andamento (0 a 3); 4 = tudo pronto.
    const [atual, setAtual] = useState(0);
    const pronto = atual >= NIVEIS.length;
    const nivel = NIVEIS[Math.min(atual, NIVEIS.length - 1)];

    // Simulação: cada etapa leva um instante; com a falha ligada, para nos ingressos.
    useEffect(() => {
        if (falhou) return;
        let n = 0;
        const id = window.setInterval(() => {
            if (falhar && n === 2) {
                window.clearInterval(id);
                onFim(false);
                return;
            }
            n++;
            setAtual(n);
            if (n === NIVEIS.length) {
                window.clearInterval(id);
                window.setTimeout(() => onFim(true), 900);
            }
        }, 1000);
        return () => window.clearInterval(id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const frase = pronto ? TXT_CRIANDO.fim : TXT_CRIANDO[nivel.k](resumo[nivel.k]);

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
                            <div className="flex flex-col items-center gap-5 py-4 text-center">
                                <AnelEtapas etapa={Math.min(atual, NIVEIS.length - 1)} total={NIVEIS.length} Icone={nivel.icone} pronto={pronto} />
                                <div className="flex min-h-14 flex-col items-center gap-1">
                                    {/* A frase da etapa troca no lugar, subindo, como no Pix do Nubank. */}
                                    <div className="relative h-7 w-full overflow-hidden" aria-live="polite">
                                        <AnimatePresence mode="popLayout" initial={false}>
                                            <motion.p
                                                key={frase}
                                                className={cx("absolute inset-x-0 text-lg font-semibold", pronto ? "text-primary" : "text-primary")}
                                                initial={reduzir ? { opacity: 0 } : { y: 22, opacity: 0 }}
                                                animate={{ y: 0, opacity: 1 }}
                                                exit={reduzir ? { opacity: 0 } : { y: -22, opacity: 0 }}
                                                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                                            >
                                                {frase}
                                            </motion.p>
                                        </AnimatePresence>
                                    </div>
                                    <p className="text-sm text-tertiary">{pronto ? TXT_CRIANDO.voltando : TXT_CRIANDO.apoio}</p>
                                </div>
                                {/* Pontinhos das etapas. */}
                                <div className="flex items-center gap-1.5" aria-hidden="true">
                                    {NIVEIS.map((x, n) => (
                                        <motion.span
                                            key={x.k}
                                            className={cx(
                                                "h-1.5 rounded-full",
                                                n < atual
                                                    ? "bg-[var(--color-fg-success-primary)]"
                                                    : n === atual
                                                      ? "bg-[var(--color-fg-brand-primary)]"
                                                      : "bg-[var(--color-bg-tertiary)]",
                                            )}
                                            animate={{ width: n === atual && !pronto ? 20 : 6 }}
                                            transition={{ duration: 0.25 }}
                                        />
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </Dialog>
            </Modal>
        </ModalOverlay>
    );
}
