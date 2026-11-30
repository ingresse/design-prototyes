import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { FileIcon } from "@untitledui/file-icons";
import { AlertCircle, CheckCircle, ChevronLeft, XCircle } from "@untitledui/icons";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { FileUpload, getReadableFileSize } from "@/components/application/file-upload/file-upload-base";
import { Progress } from "@/components/application/progress-steps/progress-steps";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { ProgressBarBase } from "@/components/base/progress-indicators/progress-indicators";
import { FeaturedIcon } from "@/components/foundations/featured-icon/featured-icon";
import { cx } from "@/utils/cx";
import { BackstageLayout } from "../../components/Backstage";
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

type Fase =
    | { tipo: "enviar" }
    | { tipo: "lendo"; arquivo: File }
    | { tipo: "problemas"; arquivo: File; resultado: ResultadoLeitura }
    | { tipo: "revisar"; arquivo: File; resultado: ResultadoLeitura }
    | { tipo: "importando"; arquivo: File; resultado: ResultadoLeitura }
    | { tipo: "falhou"; arquivo: File; resultado: ResultadoLeitura };

const EASE = [0.22, 1, 0.36, 1] as const;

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

    const voltar = () => navigate(ROTA_INGRESSOS);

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
                "Apague abas e linhas que não fazem parte da importação, como cálculos de apoio, e envie de novo.",
                getReadableFileSize(arquivo.size),
            );
        } else {
            resultado = await lerPlanilha(arquivo, lerEstrutura().sessoes);
        }
        await espera;
        setFase({ tipo: resultado.estrutura ? "revisar" : "problemas", arquivo, resultado });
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

    const etapa = fase.tipo === "revisar" || fase.tipo === "importando" || fase.tipo === "falhou" ? 2 : 1;

    return (
        <BackstageLayout activeSection="itens" activeItem="catalogo-ingressos">
            <TemaImportacao>
                <div ref={topoRef} className="mx-auto flex w-full max-w-[1040px] min-w-0 flex-1 flex-col px-4 py-6 md:px-6">
                    <header className="flex items-start gap-3">
                        <ButtonUtility size="sm" color="secondary" icon={ChevronLeft} tooltip="Voltar para Ingressos" onClick={voltar} className="mt-1" />
                        <div className="flex min-w-0 flex-col gap-1">
                            <h1 className="text-display-xs font-bold text-primary">Importar planilha</h1>
                            <p className="text-sm text-tertiary">Crie sessões, grupos, ingressos e lotes de uma vez em {EVENTO_NOME}.</p>
                        </div>
                    </header>

                    <Progress.TextWithLine
                        className="mt-6"
                        orientation="horizontal"
                        items={[
                            { title: "Enviar planilha", description: "Modelo e arquivo", status: etapa === 1 ? "current" : "complete" },
                            { title: "Revisar e importar", description: "Confira o que será criado", status: etapa === 2 ? "current" : "incomplete" },
                        ]}
                    />

                    {/* Input escondido para "Enviar nova versão" e "Trocar arquivo" (o mesmo da área de envio). */}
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
                            key={fase.tipo === "lendo" || fase.tipo === "problemas" ? "enviar" : fase.tipo === "falhou" ? "importando" : fase.tipo}
                            initial={reduzir ? false : { opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={reduzir ? undefined : { opacity: 0, y: -8 }}
                            transition={{ duration: 0.22, ease: EASE }}
                            className="mt-8 flex flex-col gap-6"
                        >
                            {(fase.tipo === "enviar" || fase.tipo === "lendo" || fase.tipo === "problemas") && (
                                <EtapaEnviar fase={fase} existentes={contar(existentes)} onArquivo={ler} onOutro={escolherOutro} onCancelar={voltar} />
                            )}
                            {fase.tipo === "revisar" && (
                                <EtapaRevisar
                                    arquivo={fase.arquivo}
                                    resultado={fase.resultado}
                                    existentes={contar(existentes)}
                                    onTrocar={escolherOutro}
                                    onVoltar={() => setFase({ tipo: "enviar" })}
                                    onImportar={importar}
                                />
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
                </div>
            </TemaImportacao>
        </BackstageLayout>
    );
}

/* ------------------------------ Etapa 1: enviar ------------------------------ */

const ORIENTACAO = [
    { aba: "Sessões", texto: "Uma linha por data, com os horários nas colunas Sessão 1, Sessão 2… Data em dd/mm/aaaa e horário em hh:mm." },
    { aba: "Grupos", texto: "Um grupo por linha, como Arquibancada. Cada grupo é criado em todas as sessões." },
    { aba: "Ingressos", texto: "Um ingresso por linha, com o grupo dele. Os lotes ficam lado a lado na mesma linha: nome, estoque, valor e data limite." },
];

function EtapaEnviar({
    fase,
    existentes,
    onArquivo,
    onOutro,
    onCancelar,
}: {
    fase: Extract<Fase, { tipo: "enviar" | "lendo" | "problemas" }>;
    existentes: ResumoEstrutura;
    onArquivo: (f: File) => void;
    onOutro: () => void;
    onCancelar: () => void;
}) {
    const erros = fase.tipo === "problemas" ? fase.resultado.problemas.filter((p) => p.gravidade === "erro") : [];
    return (
        <>
            {existentes.sessoes > 0 && (
                <Aviso titulo="Este evento já tem ingressos">
                    Hoje são {frasePorExtenso(existentes)}. A importação só adiciona o que estiver na planilha: nada do que já existe é apagado ou alterado. Se
                    a planilha repetir uma sessão do evento, você fica sabendo antes de importar.
                </Aviso>
            )}

            <Cartao
                titulo="Prepare a planilha"
                apoio="Use o modelo: ele já vem com as abas, as colunas e um exemplo preenchido."
                acoes={
                    <Button size="md" color="secondary" onClick={() => baixarPlanilha()}>
                        Baixar modelo
                    </Button>
                }
            >
                <ol className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    {ORIENTACAO.map((o, i) => (
                        <li key={o.aba} className="flex flex-col gap-1 rounded-xl bg-secondary p-4 ring-1 ring-border-secondary">
                            <span className="text-xs font-medium text-tertiary">Aba {i + 1}</span>
                            <span className="text-sm font-semibold text-primary">{o.aba}</span>
                            <span className="text-sm text-tertiary">{o.texto}</span>
                        </li>
                    ))}
                </ol>
                <p className="mt-4 text-sm text-tertiary">
                    Nada é criado se a planilha tiver algum erro. A lista do que corrigir aparece aqui, com aba, linha e coluna.
                </p>
            </Cartao>

            <Cartao titulo="Envie o arquivo">
                {fase.tipo === "enviar" ? (
                    <FileUpload.DropZone
                        className="zona-envio"
                        accept=".xlsx"
                        allowsMultiple={false}
                        hint="Planilha .xlsx de até 5 MB"
                        onDropFiles={(files) => files[0] && onArquivo(files[0])}
                        onDropUnacceptedFiles={(files) => files[0] && onArquivo(files[0])}
                        onSizeLimitExceed={(files) => files[0] && onArquivo(files[0])}
                    />
                ) : (
                    <LinhaArquivo
                        arquivo={fase.arquivo}
                        estado={fase.tipo === "lendo" ? "lendo" : "erro"}
                        detalhe={
                            fase.tipo === "lendo"
                                ? "Conferindo a planilha…"
                                : erros.length === 1
                                  ? "1 erro para corrigir"
                                  : `${erros.length} erros para corrigir`
                        }
                        acao={
                            fase.tipo === "problemas" && (
                                <Button size="sm" color="link-gray" onClick={onOutro}>
                                    Trocar arquivo
                                </Button>
                            )
                        }
                    />
                )}

                {fase.tipo === "problemas" && <Problemas problemas={fase.resultado.problemas} onOutro={onOutro} />}
            </Cartao>

            <div className="flex justify-end">
                <Button size="md" color="secondary" onClick={onCancelar}>
                    Cancelar
                </Button>
            </div>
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
                titulo={erros.length === 1 ? "Corrija 1 ponto e envie de novo" : `Corrija ${erros.length} pontos e envie de novo`}
                acoes={
                    <Button size="md" color="primary" onClick={onOutro}>
                        Enviar nova versão
                    </Button>
                }
            >
                Nada foi criado no evento. Ajuste a planilha no Excel ou no Google Planilhas, salve e envie a nova versão.
            </Aviso>
            <ListaDeProblemas problemas={problemas} gravidade="erro" />
            {avisos.length > 0 && (
                <div className="flex flex-col gap-3">
                    <p className="text-sm text-tertiary">Também vale conferir. Estes pontos não impedem a importação:</p>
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
    onVoltar,
    onImportar,
}: {
    arquivo: File;
    resultado: ResultadoLeitura;
    existentes: ResumoEstrutura;
    onTrocar: () => void;
    onVoltar: () => void;
    onImportar: () => void;
}) {
    const resumo = contar(resultado.estrutura!);
    const { previa } = resultado;
    const avisos = resultado.problemas.filter((p) => p.gravidade === "aviso");
    const metricas: Array<[string, number, string]> = [
        ["Sessões", resumo.sessoes, "Da aba Sessões"],
        ["Grupos", resumo.grupos, `${plural(previa.grupos.length, "grupo", "grupos")} × ${plural(resumo.sessoes, "sessão", "sessões")}`],
        ["Ingressos", resumo.ingressos, `${plural(previa.ingressos.length, "ingresso", "ingressos")} em cada sessão`],
        [
            "Lotes",
            resumo.lotes,
            `${plural(
                previa.ingressos.reduce((n, i) => n + i.lotes.length, 0),
                "lote",
                "lotes",
            )} em cada sessão`,
        ],
    ];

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

            <Cartao titulo="O que será criado" apoio="Cada grupo da planilha é criado em todas as sessões, com os mesmos ingressos e lotes.">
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
                    <p className="mt-4 text-sm text-tertiary">
                        Vai entrar junto com o que o evento já tem ({frasePorExtenso(existentes)}), sem mudar nada disso.
                    </p>
                )}
            </Cartao>

            {avisos.length > 0 && (
                <Cartao
                    titulo={avisos.length === 1 ? "Confira 1 aviso" : `Confira ${avisos.length} avisos`}
                    apoio="Não impedem a importação. Se algo não estiver certo, corrija e envie de novo."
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

            <Cartao titulo="Ingressos e lotes" apoio="Iguais em todas as sessões. Confira valores, estoques e regras.">
                <div className="flex flex-col gap-6">
                    {previa.grupos.map((g) => {
                        const ingressos = previa.ingressos.filter((i) => i.grupo === g);
                        return (
                            <section key={g} aria-label={g} className="flex flex-col gap-2">
                                <h3 className="text-sm font-semibold text-primary">
                                    {g} <span className="font-normal text-tertiary">· {plural(ingressos.length, "ingresso", "ingressos")}</span>
                                </h3>
                                <div className="overflow-x-auto rounded-xl ring-1 ring-border-secondary">
                                    <table className="w-full min-w-[720px] text-left text-sm">
                                        <thead className="bg-secondary text-xs text-tertiary">
                                            <tr>
                                                <th className="px-4 py-2.5 font-semibold">Ingresso</th>
                                                <th className="px-4 py-2.5 font-semibold">Regras</th>
                                                <th className="px-4 py-2.5 font-semibold">Lotes</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border-secondary">
                                            {ingressos.map((i) => (
                                                <tr key={i.id} className="align-top">
                                                    <td className="px-4 py-3">
                                                        <span className="block font-medium text-primary">{i.nome}</span>
                                                        <span className="text-tertiary">
                                                            {i.tipo} · {i.modalidade}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-tertiary">
                                                        <span className="block">
                                                            {i.minimo === i.maximo ? `${i.minimo} por pessoa` : `De ${i.minimo} a ${i.maximo} por pessoa`}
                                                        </span>
                                                        <span className="block">Atribuição: {i.atribuicao.toLowerCase()}</span>
                                                        <span className="block">Transferência: {i.transferencia.toLowerCase()}</span>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <ul className="flex flex-col gap-1">
                                                            {i.lotes.map((l) => (
                                                                <li key={l.id} className="flex flex-wrap gap-x-2 text-tertiary">
                                                                    <span className="font-medium text-secondary">{l.nome}</span>
                                                                    <span className="tabular-nums">{brl(l.valor)}</span>
                                                                    <span>· {plural(l.estoque, "unidade", "unidades")}</span>
                                                                    <span>
                                                                        · {l.dataLimite ? `até ${l.dataLimite.replace(" ", " às ")}` : "sem data limite"}
                                                                    </span>
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </section>
                        );
                    })}
                </div>
            </Cartao>

            {/* Barra de ação fixa no rodapé: o resumo do que acontece ao importar fica junto do botão. */}
            <div className="sticky bottom-0 z-20 -mx-4 border-t border-secondary bg-[var(--importacao-fundo-pagina)] px-4 py-4 md:-mx-6 md:px-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-tertiary">
                        {frasePorExtenso(resumo)} serão criados em {EVENTO_NOME}.
                    </p>
                    <div className="flex shrink-0 gap-3">
                        <Button size="md" color="secondary" onClick={onVoltar}>
                            Voltar
                        </Button>
                        <Button size="md" color="primary" onClick={onImportar}>
                            Importar
                        </Button>
                    </div>
                </div>
            </div>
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
                        <h2 className="text-md font-semibold text-primary">Não foi possível importar</h2>
                        <p className="text-sm text-tertiary">
                            Algo falhou do nosso lado e nada foi criado no evento. Dá para tentar de novo sem risco de duplicar: a planilha continua aqui. Se
                            repetir, fale com o suporte.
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
                <h2 className="text-md font-semibold text-primary">Importando…</h2>
                <p className="text-sm text-tertiary">Fique nesta página até terminar. Leva poucos segundos.</p>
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
                Tudo ou nada: se algo falhar, nada é criado
            </Badge>
        </Cartao>
    );
}
