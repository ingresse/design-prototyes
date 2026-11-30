import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { FileIcon } from "@untitledui/file-icons";
import { AlertCircle, CheckCircle, Download01, XCircle } from "@untitledui/icons";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { FileUpload, getReadableFileSize } from "@/components/application/file-upload/file-upload-base";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { ProgressBarBase } from "@/components/base/progress-indicators/progress-indicators";
import { FeaturedIcon } from "@/components/foundations/featured-icon/featured-icon";
import { cx } from "@/utils/cx";
import { BackstageLayout } from "../../components/Backstage";
import { ListaDeProblemas } from "../components/lista-de-problemas";
import { pegarArquivoPendente, useSimulacao } from "../components/painel-simulacao";
import { Aviso, CabecalhoWizard, Cartao, Girando, ROTA_INGRESSOS, Stepper, TemaImportacao } from "../components/ui-importacao";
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

type Fase =
    | { tipo: "enviar" }
    | { tipo: "lendo"; arquivo: File }
    | { tipo: "problemas"; arquivo: File; resultado: ResultadoLeitura }
    | { tipo: "pronta"; arquivo: File; resultado: ResultadoLeitura }
    | { tipo: "revisar"; arquivo: File; resultado: ResultadoLeitura }
    | { tipo: "importando"; arquivo: File; resultado: ResultadoLeitura }
    | { tipo: "falhou"; arquivo: File; resultado: ResultadoLeitura };

const EASE = [0.22, 1, 0.36, 1] as const;

/** Mesmo formato do wizard das cotas ("Grupo · Itens · Cotas · Revisão"). */
const ETAPAS = ["Planilha", "Revisão"] as const;

const problemaDeArquivo = (titulo: string, comoCorrigir: string, naPlanilha?: string): ResultadoLeitura => ({
    problemas: [{ id: "arq", gravidade: "erro", aba: "Arquivo", codigo: "arquivo", titulo, comoCorrigir, naPlanilha }],
    previa: { sessoes: [], grupos: [], ingressos: [] },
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
    const topoRef = useRef<HTMLDivElement>(null);

    const sair = () => navigate(ROTA_INGRESSOS);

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
        topoRef.current?.scrollIntoView({ behavior: reduzir ? "auto" : "smooth", block: "start" });
    };

    // Arquivo enviado pelo painel de simulação.
    useEffect(() => {
        const f = pegarArquivoPendente();
        if (f) void ler(f);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [arquivoPendente]);

    const escolherOutro = () => inputRef.current?.click();

    const importar = () => {
        if (fase.tipo !== "revisar" && fase.tipo !== "falhou") return;
        setTentativa((t) => t + 1);
        setFase({ tipo: "importando", arquivo: fase.arquivo, resultado: fase.resultado });
    };

    const concluir = (arquivo: File, resultado: ResultadoLeitura) => {
        const resumo = contar(resultado.estrutura!);
        adicionarImportadas(resultado.estrutura!);
        navigate(ROTA_INGRESSOS, { state: { importado: { resumo, arquivo: arquivo.name } } satisfies EstadoRetorno });
    };

    const etapa = fase.tipo === "revisar" || fase.tipo === "importando" || fase.tipo === "falhou" ? 1 : 0;
    const paraEnvio = () => fase.tipo === "revisar" && setFase({ tipo: "pronta", arquivo: fase.arquivo, resultado: fase.resultado });
    // Como nas cotas: o voltar do cabeçalho volta uma etapa; na primeira, sai do fluxo.
    const voltar = () =>
        fase.tipo === "revisar"
            ? paraEnvio()
            : fase.tipo === "importando"
              ? undefined
              : fase.tipo === "falhou"
                ? setFase({ tipo: "revisar", arquivo: fase.arquivo, resultado: fase.resultado })
                : sair();
    const acao =
        etapa === 0
            ? {
                  label: "Continuar",
                  desabilitada: fase.tipo !== "pronta",
                  onClick: () => fase.tipo === "pronta" && setFase({ tipo: "revisar", arquivo: fase.arquivo, resultado: fase.resultado }),
              }
            : fase.tipo === "revisar"
              ? { label: "Criar ingressos", onClick: importar }
              : undefined;

    return (
        <BackstageLayout activeSection="itens" activeItem="catalogo-ingressos">
            <TemaImportacao>
                <CabecalhoWizard titulo="Criar ingressos automaticamente" onVoltar={voltar} acao={acao} />
                <main ref={topoRef} className="flex flex-1 flex-col items-center gap-12 px-6 pt-6 pb-16">
                    <Stepper etapas={ETAPAS} atual={etapa} onIr={(i) => i === 0 && paraEnvio()} />

                    {/* Input escondido para "Enviar planilha corrigida" e "Trocar arquivo" (o mesmo da área de envio). */}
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

                    <AnimatePresence mode="wait" initial={false}>
                        <motion.div
                            key={
                                fase.tipo === "lendo" || fase.tipo === "problemas" || fase.tipo === "pronta"
                                    ? "enviar"
                                    : fase.tipo === "falhou"
                                      ? "importando"
                                      : fase.tipo
                            }
                            initial={reduzir ? false : { opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={reduzir ? undefined : { opacity: 0, y: -8 }}
                            transition={{ duration: 0.22, ease: EASE }}
                            className="flex w-full max-w-[800px] flex-col gap-6"
                        >
                            {(fase.tipo === "enviar" || fase.tipo === "lendo" || fase.tipo === "problemas" || fase.tipo === "pronta") && (
                                <EtapaEnviar fase={fase} existentes={contar(existentes)} onArquivo={ler} onOutro={escolherOutro} />
                            )}
                            {fase.tipo === "revisar" && (
                                <EtapaRevisar arquivo={fase.arquivo} resultado={fase.resultado} existentes={contar(existentes)} onTrocar={escolherOutro} />
                            )}
                            {(fase.tipo === "importando" || fase.tipo === "falhou") && (
                                <Processando
                                    key={fase.tipo === "importando" ? `imp-${tentativa}` : "falhou"}
                                    falhou={fase.tipo === "falhou"}
                                    resumo={contar(fase.resultado.estrutura!)}
                                    falhar={falharImportacao}
                                    onFim={(ok) =>
                                        ok
                                            ? concluir(fase.arquivo, fase.resultado)
                                            : setFase({ tipo: "falhou", arquivo: fase.arquivo, resultado: fase.resultado })
                                    }
                                    onTentarDeNovo={importar}
                                    onRevisar={() => setFase({ tipo: "revisar", arquivo: fase.arquivo, resultado: fase.resultado })}
                                />
                            )}
                        </motion.div>
                    </AnimatePresence>
                </main>
            </TemaImportacao>
        </BackstageLayout>
    );
}

/* ------------------------------ Etapa 1: enviar ------------------------------ */

function EtapaEnviar({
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

            <Cartao
                titulo="Envie a planilha"
                apoio="Envie uma planilha e crie sessões, grupos, ingressos e lotes de uma vez."
                acoes={
                    // O modelo fica no próprio cartão de envio, no canto: as instruções estão na aba "Leia antes" dele.
                    <Button size="sm" color="secondary" iconLeading={Download01} onClick={() => baixarPlanilha()}>
                        Baixar planilha modelo
                    </Button>
                }
            >
                {fase.tipo === "enviar" ? (
                    // A área inteira abre a escolha do arquivo, não só o "Clique para enviar". O botão do DS continua sendo o alvo do teclado.
                    <div
                        className="cursor-pointer rounded-xl transition duration-100 ease-linear hover:[&_.zona-envio]:bg-secondary hover:[&_.zona-envio]:ring-border-primary"
                        onClick={(e) => {
                            const alvo = e.target as HTMLElement;
                            if (alvo.closest("button, label, input")) return;
                            e.currentTarget.querySelector<HTMLInputElement>('input[type="file"]')?.click();
                        }}
                    >
                        <FileUpload.DropZone
                            className="zona-envio"
                            accept=".xlsx"
                            allowsMultiple={false}
                            hint="Planilha .xlsx de até 5 MB"
                            onDropFiles={(files) => files[0] && onArquivo(files[0])}
                            onDropUnacceptedFiles={(files) => files[0] && onArquivo(files[0])}
                            onSizeLimitExceed={(files) => files[0] && onArquivo(files[0])}
                        />
                    </div>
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
                            (fase.tipo === "problemas" || fase.tipo === "pronta") && (
                                <Button size="sm" color="link-gray" onClick={onOutro}>
                                    Trocar arquivo
                                </Button>
                            )
                        }
                    />
                )}

                {fase.tipo === "problemas" && <Problemas problemas={fase.resultado.problemas} onOutro={onOutro} />}
            </Cartao>
        </>
    );
}

function Problemas({ problemas, onOutro }: { problemas: Problema[]; onOutro: () => void }) {
    const erros = problemas.filter((p) => p.gravidade === "erro");
    const avisos = problemas.filter((p) => p.gravidade === "aviso");
    return (
        <div className="mt-6 flex flex-col gap-6">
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

/* --------------------------- Etapa 2: revisar e importar --------------------------- */

function EtapaRevisar({
    arquivo,
    resultado,
    existentes,
    onTrocar,
}: {
    arquivo: File;
    resultado: ResultadoLeitura;
    existentes: ResumoEstrutura;
    onTrocar: () => void;
}) {
    const resumo = contar(resultado.estrutura!);
    const { previa } = resultado;
    const avisos = resultado.problemas.filter((p) => p.gravidade === "aviso");
    const comPrefixo = previa.grupos.filter((g) => g.sessao !== null);
    const emTodas = previa.grupos.filter((g) => g.sessao === null);
    // Textos de apoio por caso (agente de writing): todos com "Sessão N -", nenhum, ou misto.
    const caso = comPrefixo.length === 0 ? "todas" : emTodas.length === 0 ? "prefixo" : "misto";
    const lotesPorSessao = previa.ingressos.reduce((n, i) => n + i.lotes.length, 0);
    const metricas: Array<[string, number, string]> = [
        ["Sessões", resumo.sessoes, "Da aba Sessões"],
        [
            "Grupos",
            resumo.grupos,
            caso === "todas"
                ? `${plural(previa.grupos.length, "grupo", "grupos")} × ${plural(resumo.sessoes, "sessão", "sessões")}`
                : caso === "prefixo"
                  ? "Cada um na sua sessão"
                  : `${comPrefixo.length} em uma sessão + ${emTodas.length} × ${plural(resumo.sessoes, "sessão", "sessões")}`,
        ],
        [
            "Ingressos",
            resumo.ingressos,
            caso === "todas" ? `${plural(previa.ingressos.length, "ingresso", "ingressos")} em cada sessão` : "Somando todas as sessões",
        ],
        ["Lotes", resumo.lotes, caso === "todas" ? `${plural(lotesPorSessao, "lote", "lotes")} em cada sessão` : "Somando todas as sessões"],
    ];
    const apoioCriado =
        caso === "todas"
            ? "Cada grupo entra em todas as sessões, com os mesmos ingressos e lotes."
            : caso === "prefixo"
              ? "Cada grupo entra só na sessão indicada no nome dele."
              : "Grupos com “Sessão N -” no nome entram só nessa sessão. Os outros entram em todas.";

    return (
        <>
            <LinhaArquivo
                arquivo={arquivo}
                estado="ok"
                detalhe="Planilha sem erros"
                acao={
                    <Button size="sm" color="link-gray" onClick={onTrocar}>
                        Trocar arquivo
                    </Button>
                }
            />

            <Cartao titulo={`O que será criado em ${EVENTO_NOME}`} apoio={apoioCriado}>
                <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {metricas.map(([rotulo, n, apoio]) => (
                        <div key={rotulo} className="flex flex-col gap-1 rounded-xl bg-secondary p-4 ring-1 ring-border-secondary">
                            <dt className="text-sm text-tertiary">{rotulo}</dt>
                            <dd className="text-display-xs font-semibold text-primary tabular-nums">{n.toLocaleString("pt-BR")}</dd>
                            <dd className="text-xs text-tertiary">{apoio}</dd>
                        </div>
                    ))}
                </dl>
                {existentes.sessoes > 0 && (
                    <p className="mt-4 text-sm text-tertiary">Entra junto com o que o evento já tem ({frasePorExtenso(existentes)}), sem alterar nada.</p>
                )}
            </Cartao>

            {previa.colunasIgnoradas.length > 0 && (
                <Aviso titulo="Regras de compra, como quantidade por usuário e transferência, não são lidas da planilha.">
                    Ajuste depois em cada ingresso.
                </Aviso>
            )}

            {avisos.length > 0 && (
                <Cartao
                    titulo={avisos.length === 1 ? "Confira 1 aviso" : `Confira ${avisos.length} avisos`}
                    apoio="Não impedem a criação. Se algo estiver errado, corrija a planilha e envie de novo."
                >
                    <ListaDeProblemas problemas={avisos} gravidade="aviso" />
                </Cartao>
            )}

            <Cartao titulo="Sessões">
                <ul className="flex flex-wrap gap-2">
                    {previa.sessoes.map((s) => (
                        <li key={`${s.data}${s.hora}`} className="rounded-lg bg-secondary px-3 py-2 text-sm text-secondary ring-1 ring-border-secondary">
                            <span className="font-medium text-primary">
                                {s.data} às {s.hora}
                            </span>{" "}
                            <span className="text-tertiary">({diaDaSemana(s.data)})</span>
                        </li>
                    ))}
                </ul>
            </Cartao>

            <Cartao titulo="Ingressos e lotes" apoio="Confira nomes, valores e estoques de cada grupo.">
                <div className="flex flex-col gap-6">
                    {previa.grupos.map(({ nome: g }) => {
                        const ingressos = previa.ingressos.filter((i) => i.grupo === g);
                        return (
                            <section key={g} aria-label={g} className="flex flex-col gap-2">
                                <h3 className="text-sm font-semibold text-primary">
                                    {g} <span className="font-normal text-tertiary">· {plural(ingressos.length, "ingresso", "ingressos")}</span>
                                </h3>
                                {/* Uma linha por lote; o ingresso ocupa as linhas dos lotes dele, na mesma ordem da planilha. */}
                                <div className="overflow-x-auto rounded-xl ring-1 ring-border-secondary">
                                    <table className="w-full min-w-[560px] text-left text-sm">
                                        <thead className="bg-secondary text-xs text-tertiary">
                                            <tr>
                                                <th className="px-4 py-2.5 font-semibold">Ingresso</th>
                                                <th className="px-4 py-2.5 font-semibold">Lote</th>
                                                <th className="px-4 py-2.5 text-right font-semibold">Valor</th>
                                                <th className="px-4 py-2.5 text-right font-semibold">Estoque</th>
                                                <th className="px-4 py-2.5 font-semibold">Data limite</th>
                                            </tr>
                                        </thead>
                                        {ingressos.map((i) => (
                                            <tbody key={i.id} className="border-t border-secondary first-of-type:border-t-0">
                                                {i.lotes.map((l, k) => (
                                                    <tr key={l.id}>
                                                        {k === 0 && (
                                                            <td rowSpan={i.lotes.length} className="px-4 py-3 align-top font-medium text-primary">
                                                                {i.nome}
                                                            </td>
                                                        )}
                                                        <td className="px-4 py-3 text-secondary">{l.nome}</td>
                                                        <td className="px-4 py-3 text-right text-secondary tabular-nums">{brl(l.valor)}</td>
                                                        <td className="px-4 py-3 text-right text-secondary tabular-nums">
                                                            {l.estoque.toLocaleString("pt-BR")}
                                                        </td>
                                                        <td className="px-4 py-3 text-tertiary tabular-nums">
                                                            {l.dataLimite ? l.dataLimite.replace(" ", " às ") : "—"}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        ))}
                                    </table>
                                </div>
                            </section>
                        );
                    })}
                </div>
            </Cartao>
        </>
    );
}

/* ------------------------------ Processamento ------------------------------ */

const NIVEIS = [
    ["sessoes", "Sessões"],
    ["grupos", "Grupos"],
    ["ingressos", "Ingressos"],
    ["lotes", "Lotes"],
] as const;

function Processando({
    falhou,
    resumo,
    falhar,
    onFim,
    onTentarDeNovo,
    onRevisar,
}: {
    falhou: boolean;
    resumo: ResumoEstrutura;
    falhar: boolean;
    onFim: (ok: boolean) => void;
    onTentarDeNovo: () => void;
    onRevisar: () => void;
}) {
    const [passo, setPasso] = useState(0);
    const [feitos, setFeitos] = useState(0);

    // Sobe nível a nível; com a simulação de falha ligada, para no meio dos ingressos.
    useEffect(() => {
        if (falhou) return;
        let nivel = 0;
        let qtd = 0;
        const id = window.setInterval(() => {
            const alvo = resumo[NIVEIS[nivel][0]];
            qtd = Math.min(alvo, qtd + Math.max(1, Math.ceil(alvo / 6)));
            setPasso(nivel);
            setFeitos(qtd);
            if (falhar && nivel === 2 && qtd >= alvo / 2) {
                window.clearInterval(id);
                window.setTimeout(() => onFim(false), 400);
                return;
            }
            if (qtd >= alvo) {
                nivel++;
                qtd = 0;
                if (nivel === NIVEIS.length) {
                    window.clearInterval(id);
                    window.setTimeout(() => onFim(true), 500);
                }
            }
        }, 140);
        return () => window.clearInterval(id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (falhou) {
        return (
            <Cartao>
                <div className="flex flex-col items-start gap-4 sm:flex-row" role="alert">
                    <FeaturedIcon icon={AlertCircle} color="error" theme="outline" size="md" className="shrink-0" />
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <h2 className="text-md font-semibold text-primary">Não foi possível criar os ingressos</h2>
                        <p className="text-sm text-tertiary">
                            Algo falhou do nosso lado e nada foi criado no evento. Tente de novo: a planilha continua aqui e nada vai duplicar. Se acontecer de
                            novo, fale com o suporte.
                        </p>
                    </div>
                </div>
                <div className="mt-6 flex flex-wrap justify-end gap-3">
                    <Button size="md" color="secondary" onClick={onRevisar}>
                        Voltar para a revisão
                    </Button>
                    <Button size="md" color="primary" onClick={onTentarDeNovo}>
                        Tentar de novo
                    </Button>
                </div>
            </Cartao>
        );
    }

    const total = NIVEIS.reduce((n, [k]) => n + resumo[k], 0);
    const pronto = NIVEIS.slice(0, passo).reduce((n, [k]) => n + resumo[k], 0) + feitos;
    return (
        <Cartao>
            <div className="flex flex-col gap-1" aria-live="polite">
                <h2 className="text-md font-semibold text-primary">Criando ingressos…</h2>
                <p className="text-sm text-tertiary">Fique nesta página até terminar.</p>
            </div>
            <ProgressBarBase className="mt-5" value={Math.round((pronto / total) * 100)} />
            <ul className="mt-5 flex flex-col divide-y divide-border-secondary">
                {NIVEIS.map(([k, rotulo], i) => {
                    const estado = i < passo || (i === passo && feitos >= resumo[k]) ? "feito" : i === passo ? "agora" : "espera";
                    return (
                        <li key={k} className="flex items-center gap-3 py-3">
                            {estado === "feito" ? (
                                <CheckCircle className="size-5 text-fg-success-primary" aria-hidden="true" />
                            ) : estado === "agora" ? (
                                <Girando />
                            ) : (
                                <span className="size-5 rounded-full ring-1 ring-border-primary ring-inset" aria-hidden="true" />
                            )}
                            <span className={cx("flex-1 text-sm", estado === "espera" ? "text-tertiary" : "font-medium text-primary")}>{rotulo}</span>
                            <span className="text-sm text-tertiary tabular-nums">
                                {estado === "espera"
                                    ? "—"
                                    : `${(i < passo ? resumo[k] : feitos).toLocaleString("pt-BR")} de ${resumo[k].toLocaleString("pt-BR")}`}
                            </span>
                        </li>
                    );
                })}
            </ul>
            <Badge size="sm" type="modern" color="gray" className="mt-2">
                Se algo falhar, nada é criado
            </Badge>
        </Cartao>
    );
}
