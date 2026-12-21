import { Fragment, useEffect, useMemo, useRef, useState, type DragEvent, type FC, type ReactNode, type SyntheticEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Crop01, Grid01, LinkExternal01, RefreshCw01, SearchLg, Trash01, UploadCloud02, XClose } from "@untitledui/icons";
import { toast } from "sonner";
import { Button as AriaButton, Heading as AriaHeading } from "react-aria-components";
import type { PercentCrop } from "react-image-crop";
import { Dialog, Modal, ModalOverlay } from "@/components/application/modals/modal";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { CloseButton } from "@/components/base/buttons/close-button";
import { ComboBox } from "@/components/base/select/combobox";
import { Select } from "@/components/base/select/select";
import { FeaturedIcon } from "@/components/foundations/featured-icon/featured-icon";
// import { Surgir } from "@/components/foundations/transicao";
import { CURVA, CURVA_CSS, DURACAO, Surgir, emSegundos } from "./movimento";
import { DesenhoDoMapa } from "./desenho-do-mapa";
import { Cropper } from "@/components/shared-assets/image-cropper/cropper";
import { cx } from "@/utils/cx";
import { ModalDeConfirmacao } from "../../components/modal-de-confirmacao";
import { ACEITA_IMAGEM, FORMATOS_DE_IMAGEM, TIPOS_DE_IMAGEM } from "./campo-banner";

/*
 * Mapa do evento (EVT-184; um quadro só desde 17/12/2026, EVT-203, reunião de 16/12 com a Viviane).
 *
 * Antes eram dois cartões soltos, de altura qualquer, e o produtor só descobria o tamanho do mapa depois de
 * mandar um que não coube. Agora o campo é um quadro só nos dois estados — vazio ele oferece as duas opções,
 * cheio ele mostra o mapa —, do mesmo tamanho, porque escolher não troca o quadro, só o que está dentro dele.
 *
 * Enviar uma imagem ("uma imagem, sem escolher lugar") ou escolher um mapa de assentos já publicado da
 * organização ("quem compra escolhe área ou assento"). A escolha do mapa de assentos vai abrir um slideout; até
 * ele existir, a opção fica bloqueada (14/12/2026, pedido do Victor). Evento que já tem mapa de assentos segue
 * mostrando a lista, fora do quadro: sem a gaveta, o que há para mostrar ali é um campo de escolha, não um mapa.
 */

export interface ImagemDoMapa {
    nome: string;
    url: string;
    dataUrl: string;
}

/**
 * Acima disto a lista de mapas de assentos ganha busca, como o programa de membros (critique de 20/12/2026,
 * UI-LST-001): uma organização com dezenas de mapas rolava uma lista longa.
 */
const LIMIAR_DA_BUSCA = 7;
/** Sem acento e em minúsculas, para "estadio" achar "Estádio". */
const paraBusca = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export interface MapaDeAssentos {
    id: string;
    label: string;
    supportingText?: string;
}

/** Onde se cadastram os mapas de assentos da organização. */
const ROTA_DOS_MAPAS = "/backstage/ajustes/mapas";

/** O que o arquivo precisa ser, dito na opção que pede arquivo: é ali que o produtor decide se o dele serve. */
const REQUISITOS_DO_MAPA = `Imagem a partir de 930 × 600 px. ${FORMATOS_DE_IMAGEM}.`;

/** Some junto com a opção; a linha é que fica, correndo para o lado vazio. */
const ESMAECER = { duration: emSegundos(DURACAO.rapida) };
/** O encolher da opção recusada, que é o que leva a linha para o lado. */
// No compasso da criação (EVT-214): quem sai é ease-in. Antes, 120 ms e 220 ms em easeInOut.
const ENCOLHER = { duration: emSegundos(DURACAO.base), ease: CURVA.saida };

/** O maior lado da imagem gravada: mapa de 8000 px vira um data URL que não cabe no banco do protótipo. */
const MAIOR_LADO = 2400;

/** A parte recortada do mapa. PNG continua PNG, porque mapa com fundo transparente vira fundo preto em JPEG. */
async function exportarCorte(origem: { url: string; mime: string }, r: PercentCrop): Promise<string> {
    const imagem = new Image();
    imagem.src = origem.url;
    await imagem.decode();
    const sx = (r.x / 100) * imagem.naturalWidth;
    const sy = (r.y / 100) * imagem.naturalHeight;
    const sw = Math.max(1, (r.width / 100) * imagem.naturalWidth);
    const sh = Math.max(1, (r.height / 100) * imagem.naturalHeight);
    const escala = Math.min(1, MAIOR_LADO / Math.max(sw, sh));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(sw * escala);
    canvas.height = Math.round(sh * escala);
    canvas.getContext("2d")?.drawImage(imagem, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    return origem.mime === "image/png" ? canvas.toDataURL("image/png") : canvas.toDataURL("image/jpeg", 0.9);
}

export function CampoDoMapa({
    tipo,
    imagem,
    mapaId,
    mapas,
    carregando,
    erro,
    onTipo,
    onImagem,
    onMapa,
    semRemover = false,
    onAbrirMapasDeAssentos,
}: {
    tipo: "imagem" | "assentos";
    imagem: ImagemDoMapa | null;
    mapaId: string;
    mapas: MapaDeAssentos[];
    carregando: boolean;
    erro?: string;
    onTipo: (tipo: "imagem" | "assentos") => void;
    onImagem: (imagem: ImagemDoMapa | null) => void;
    onMapa: (id: string) => void;
    /**
     * Sem o lixo no quadro do mapa. Fora de uso desde o mesmo dia em que nasceu (EVT-222): o Victor pediu o lixo de
     * volta, para quem quiser trocar a imagem pelo mapa de assentos, e ele passou a se chamar "Remover imagem".
     */
    semRemover?: boolean;
    /** Escolher "mapa de assentos" abre o slideout com as miniaturas (21/12/2026), em vez da lista no campo. */
    onAbrirMapasDeAssentos?: () => void;
}) {
    const entrada = useRef<HTMLInputElement>(null);
    const lista = useRef<HTMLDivElement>(null);
    // Só depois de clicar em "Escolha ou cadastre um mapa" o cursor vai para a lista; abrir a edição não rouba o foco.
    const focarLista = useRef(false);
    /**
     * O lado escolhido nesta sessão. Guardado no clique, e não deduzido do mapa que entrou: é ele que diz para
     * onde a linha corre enquanto as opções saem, e nessa hora o mapa ainda não chegou. Nulo num evento que já
     * abre com mapa — lá não houve escolha para animar.
     */
    const [escolha, setEscolha] = useState<"imagem" | "assentos" | null>(null);
    /**
     * Verdadeiro entre escolher um lado e as opções terminarem de sair.
     *
     * O mapa espera esse tempo para entrar: é o que põe uma coisa depois da outra — a opção recusada encolhe, a
     * linha corre para o lado dela e só então o mapa aparece no espaço aberto. Sem isso os dois acontecem juntos
     * e o mapa entra por cima das opções ainda saindo.
     */
    const [saindo, setSaindo] = useState(false);
    const [sobre, setSobre] = useState(false);
    /** A imagem recém-escolhida, esperando o enquadrar. O mapa do evento só existe depois de Concluir. */
    const [aRecortar, setARecortar] = useState<{ nome: string; url: string; mime: string } | null>(null);
    /** Remover o mapa pergunta antes, como a capa (EVT-141) e como o Backstage. */
    const [removendo, setRemovendo] = useState(false);

    const comBusca = mapas.length > LIMIAR_DA_BUSCA;
    const rotuloDe = (id: string) => mapas.find((m) => m.id === id)?.label ?? "";
    // O texto da busca começa com o mapa escolhido e volta para ele quando a escolha muda de fora (a edição carregando).
    const [busca, setBusca] = useState(() => rotuloDe(mapaId));
    useEffect(() => setBusca(rotuloDe(mapaId)), [mapaId, mapas.length]); // eslint-disable-line react-hooks/exhaustive-deps
    const mapasDaBusca = useMemo(() => {
        const t = paraBusca(busca.trim());
        // Com o nome do escolhido no campo, a lista mostra todos: abrir de novo é para trocar.
        if (!t || busca === rotuloDe(mapaId)) return mapas;
        return mapas.filter((m) => paraBusca(m.label).includes(t));
    }, [busca, mapas, mapaId]); // eslint-disable-line react-hooks/exhaustive-deps
    const semResultado = comBusca && !!busca.trim() && mapasDaBusca.length === 0;

    const semEscolha = tipo === "imagem" && !imagem;
    /** O mapa na tela, já sem as opções saindo: é quando o quadro toma o cartão. */
    const mostrarMapa = tipo === "imagem" && !!imagem && !saindo;
    /**
     * O mapa de assentos escolhido no slideout entra no mesmo quadro da imagem, com a miniatura, o nome e as
     * mesmas ações (21/12/2026, pedido do Victor: "tem que exibir a miniatura exatamente igual ao mapa de imagem").
     */
    const mostrarAssentos = tipo === "assentos" && !!mapaId && !!onAbrirMapasDeAssentos;

    /**
     * A imagem escolhida passa pelo enquadrar antes de virar o mapa do evento (17/12/2026), como no Backstage e
     * como a capa já fazia: mapa de casa vem de um PDF ou de um print, quase sempre com margem e legenda em volta.
     * Recorte livre, sem proporção travada, porque mapa não tem formato: cada casa é de um jeito.
     */
    const escolher = (file: File) => {
        if (!TIPOS_DE_IMAGEM.includes(file.type)) {
            toast.error(`Escolha uma imagem ${FORMATOS_DE_IMAGEM} para o mapa.`);
            return;
        }
        setARecortar({ nome: file.name, url: URL.createObjectURL(file), mime: file.type });
    };

    const fecharRecorte = () => {
        if (aRecortar) URL.revokeObjectURL(aRecortar.url);
        setARecortar(null);
    };

    const concluirRecorte = async (r: PercentCrop) => {
        if (!aRecortar) return;
        const dataUrl = await exportarCorte(aRecortar, r);
        // O recorte é a imagem: o objeto do arquivo aponta para o original inteiro e sai de cena aqui.
        onImagem({ nome: aRecortar.nome, url: dataUrl, dataUrl });
        fecharRecorte();
    };

    const abrirSeletor = () => entrada.current?.click();

    const aoEscolherLado = (lado: "imagem" | "assentos") => {
        // Com o slideout de mapas, a escolha acontece lá; o quadro só muda quando um mapa for escolhido (21/12/2026).
        if (lado === "assentos" && onAbrirMapasDeAssentos) {
            onAbrirMapasDeAssentos();
            return;
        }
        setEscolha(lado);
        setSaindo(true);
        if (lado === "assentos") {
            focarLista.current = true;
            onTipo("assentos");
            return;
        }
        abrirSeletor();
    };

    /* Arrastar uma imagem por cima do quadro é escolher o lado da imagem — inclusive para trocar a que já está
       lá. Com um mapa de assentos vinculado não há o que trocar por arraste. */
    const soltar = (e: DragEvent) => {
        e.preventDefault();
        setSobre(false);
        if (tipo === "assentos") return;
        const file = e.dataTransfer.files[0];
        if (!file) return;
        setEscolha("imagem");
        /* Arrastar por cima de um mapa que já está lá não tem opção saindo: ali a troca é direta, e esperar
           uma saída que não vem prenderia o mapa. */
        if (semEscolha) setSaindo(true);
        escolher(file);
    };

    useEffect(() => {
        if (tipo !== "assentos" || !focarLista.current) return;
        focarLista.current = false;
        // Com busca, o cursor vai para o texto, e a lista abre ao focar.
        lista.current?.querySelector<HTMLElement>(comBusca ? "input" : "button")?.focus();
    }, [tipo]);

    return (
        <div className="flex flex-col">
            <input
                ref={entrada}
                type="file"
                accept={ACEITA_IMAGEM}
                className="sr-only"
                tabIndex={-1}
                aria-hidden="true"
                onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) escolher(file);
                }}
            />

            {/* O quadro, o mesmo cheio ou vazio. No estreito as opções empilham e ele cresce com elas; a altura
                fixa só vale onde elas ficam lado a lado. Com mapa dentro, o `data-map-filled` faz o cartão da
                seção abrir mão do padding e os 24 px que saem viram altura e largura. */}
            {(tipo !== "assentos" || mostrarAssentos) && (
                <div
                    className={cx(
                        "relative flex w-full items-center justify-center overflow-hidden",
                        // O fundo do campo de texto, `bg-primary` (20/12/2026, pedido do Victor: "o fundo do mapa pode ter a
                        // mesma cor do fundo do input de texto"), como o local logo acima. Era `bg-secondary`.
                        "min-h-56 rounded-xl border bg-primary sm:h-44 sm:min-h-0",
                        "transition-[height] motion-reduce:transition-none",
                        semEscolha ? "border-dashed border-primary" : "border-solid border-primary",
                        // O quadro não muda de altura quando o mapa entra: a imagem é que se encaixa nele (EVT-209).
                        (mostrarMapa || mostrarAssentos) && "rounded-2xl",
                        sobre && "ring-2 ring-brand ring-inset",
                    )}
                    data-map-filled={mostrarMapa || mostrarAssentos || undefined}
                    // A altura no compasso da criação (EVT-214); antes, `duration-200` na curva padrão.
                    style={{ transitionDuration: `${DURACAO.base}ms`, transitionTimingFunction: CURVA_CSS.entrada }}
                    onDragOver={(e) => {
                        e.preventDefault();
                        setSobre(true);
                    }}
                    onDragLeave={() => setSobre(false)}
                    onDrop={soltar}
                >
                    <AnimatePresence initial={false} onExitComplete={() => setSaindo(false)}>
                        {semEscolha && <EscolhaDoMapa key="escolha" onEscolher={aoEscolherLado} escolha={escolha} />}
                    </AnimatePresence>

                    {mostrarMapa && (
                        <MapaEscolhido
                            imagem={imagem!}
                            aparecer={escolha !== null}
                            onTrocar={abrirSeletor}
                            onRemover={semRemover ? undefined : () => setRemovendo(true)}
                        />
                    )}

                    {mostrarAssentos && (
                        <MapaEscolhido
                            imagem={{ nome: rotuloDe(mapaId), url: "" }}
                            miniatura={<DesenhoDoMapa mapaId={mapaId} miniatura className="mx-auto h-full w-auto max-w-full p-3 sm:mx-0" />}
                            aparecer
                            onTrocar={onAbrirMapasDeAssentos!}
                            rotuloTrocar="Trocar mapa"
                            onRemover={() => {
                                onMapa("");
                                onTipo("imagem");
                                setEscolha(null);
                            }}
                            rotuloRemover="Remover mapa de assentos"
                        />
                    )}
                </div>
            )}

            {/* Mapa de assentos: os publicados da organização; cadastrar abre Mapas numa aba nova. */}
            <Surgir visivel={tipo === "assentos" && !onAbrirMapasDeAssentos}>
                <div className="flex flex-col gap-3">
                    <div className="flex items-start gap-2">
                        <div ref={lista} className="min-w-0 flex-1">
                            {comBusca ? (
                                <ComboBox
                                    label="Mapa de assentos"
                                    placeholder={carregando ? "Carregando…" : "Busque o mapa"}
                                    icon={SearchLg}
                                    shortcut={false}
                                    allowsEmptyCollection
                                    defaultFilter={() => true}
                                    inputValue={busca}
                                    onInputChange={setBusca}
                                    selectedKey={mapaId || null}
                                    onSelectionChange={(k) => {
                                        if (k == null) return;
                                        onMapa(String(k));
                                        setBusca(rotuloDe(String(k)));
                                    }}
                                    // Saiu sem escolher: volta para o mapa escolhido (ou vazio), sem texto solto no campo.
                                    onBlur={() => setBusca(rotuloDe(mapaId))}
                                    items={mapasDaBusca}
                                    status={semResultado ? "Nenhum mapa com esse nome" : undefined}
                                    isDisabled={carregando}
                                    isInvalid={!!erro}
                                    hint={erro}
                                >
                                    {(item) => (
                                        <Select.Item id={item.id} supportingText={item.supportingText}>
                                            {item.label}
                                        </Select.Item>
                                    )}
                                </ComboBox>
                            ) : (
                                <Select
                                    label="Mapa de assentos"
                                    placeholder={carregando ? "Carregando…" : "Escolha o mapa"}
                                    items={mapas}
                                    selectedKey={mapaId || null}
                                    onSelectionChange={(k) => k != null && onMapa(String(k))}
                                    isDisabled={carregando}
                                    isInvalid={!!erro}
                                    hint={erro ?? (mapas.length === 0 && !carregando ? "A organização ainda não tem mapa publicado." : undefined)}
                                >
                                    {(item) => (
                                        <Select.Item id={item.id} supportingText={item.supportingText}>
                                            {item.label}
                                        </Select.Item>
                                    )}
                                </Select>
                            )}
                        </div>
                        {/* Alinhado ao campo, abaixo do rótulo. */}
                        <ButtonUtility
                            icon={XClose}
                            color="tertiary"
                            size="sm"
                            tooltip="Voltar às opções do mapa"
                            className="mt-7"
                            onClick={() => {
                                onMapa("");
                                onTipo("imagem");
                                setEscolha(null);
                            }}
                        />
                    </div>
                    <Button color="link-color" size="sm" className="self-start" href={ROTA_DOS_MAPAS} target="_blank" rel="noreferrer" iconTrailing={LinkExternal01}>
                        Cadastrar um mapa
                    </Button>
                </div>
            </Surgir>

            {aRecortar && <ModalDeEnquadrarMapa foto={aRecortar} onCancelar={fecharRecorte} onConcluir={concluirRecorte} />}

            {/* Os textos são os do Backstage. Remover o mapa é um clique só, e sem mandar o arquivo de novo não
                há como desfazer: a pergunta é o que separa o clique do arrependimento. */}
            <ModalDeConfirmacao
                aberto={removendo}
                titulo="Remover mapa?"
                descricao="O mapa deixará de ser exibido neste evento. Você pode adicionar outro mapa depois."
                confirmar="Remover"
                destrutiva
                icone={Trash01}
                onConfirmar={() => {
                    onImagem(null);
                    setEscolha(null);
                    setRemovendo(false);
                }}
                onFechar={() => setRemovendo(false)}
            />
        </div>
    );
}

// A imagem diz tudo numa linha só desde 20/12/2026 (pedido do Victor: "troque 'Clique para enviar uma imagem. Uma
// imagem, sem escolher lugar' por 'Clique para enviar uma imagem, sem escolher lugar'", "só uma linha", e depois
// "Envie uma imagem, sem escolher lugar"). Era:
// { lado: "imagem" as const, icone: UploadCloud02, titulo: "Clique para enviar uma imagem", apoio: "Uma imagem, sem escolher lugar", medida: REQUISITOS_DO_MAPA },
const OPCOES: { lado: "imagem" | "assentos"; icone: typeof UploadCloud02; titulo: string; apoio?: string; medida: string | null; bloqueada?: boolean }[] = [
    { lado: "imagem", icone: UploadCloud02, titulo: "Envie uma imagem, sem escolher lugar", medida: REQUISITOS_DO_MAPA },
    // Liberada em 21/12/2026 para o mapa por sessão (pedido do Victor). Era `bloqueada: true`, à espera do slideout.
    { lado: "assentos", icone: Grid01, titulo: "Escolha ou cadastre um mapa", apoio: "Quem compra escolhe área ou assento", medida: null, bloqueada: false },
];

/**
 * O quadro vazio: a escolha entre uma imagem do espaço e um mapa com assentos, partida ao meio por um "ou".
 *
 * As duas à vista, do mesmo tamanho, porque a decisão não é de formato de arquivo — é decidir se quem compra vai
 * só olhar o espaço ou apontar onde quer sentar, e isso muda o que o evento vende. Cada lado tem ícone, o que
 * fazer e o que isso muda para quem compra; a segunda linha é a diferença de verdade entre as duas.
 *
 * Sair daqui é a primeira metade da troca: a opção recusada encolhe até sumir, a linha do meio corre para o lado
 * dela e só então o mapa aparece no quadro. É o caminho da escolha desenhado.
 */
function EscolhaDoMapa({ onEscolher, escolha }: { onEscolher: (lado: "imagem" | "assentos") => void; escolha: "imagem" | "assentos" | null }) {
    return (
        <div className="flex size-full flex-col items-center justify-center p-2">
            {/* Sem caixa nem contorno em cada opção: elas moram direto dentro do quadro, e o "ou" no meio já diz
                que são duas, sem precisar de moldura (UI-VIS-019). */}
            <div className="flex w-full flex-1 flex-col gap-2 sm:flex-row sm:items-stretch sm:gap-0">
                {OPCOES.map(({ lado, icone: Icone, titulo, apoio, medida, bloqueada }, i) => (
                    <Fragment key={lado}>
                        {/* Deitado enquanto as duas estão empilhadas; em pé quando ficam lado a lado. Na saída
                            ele é o último a sumir: a viagem dele é o que mostra qual lado ganhou. */}
                        {i > 0 && (
                            <motion.div
                                aria-hidden="true"
                                className="flex shrink-0 items-center justify-center gap-3 sm:flex-col sm:px-2"
                                exit={{ opacity: 0, transition: { duration: emSegundos(100), delay: escolha ? emSegundos(DURACAO.rapida) : 0 } }}
                            >
                                <span className="h-px flex-1 bg-border-secondary sm:h-auto sm:w-px" />
                                <span className="text-sm text-tertiary">ou</span>
                                <span className="h-px flex-1 bg-border-secondary sm:h-auto sm:w-px" />
                            </motion.div>
                        )}

                        {/* A vaga de cada opção, que é o que encolhe na saída: o `flexGrow` vai de 1 a 0 no lado
                            recusado, e é assim que a linha do meio corre para o lado dele — sem saber se está
                            deitada ou em pé, porque `grow` vale no eixo que o flex estiver usando. */}
                        <motion.div
                            className="flex min-h-0 min-w-0 flex-1 overflow-hidden"
                            exit={
                                escolha && escolha !== lado
                                    ? { opacity: 0, flexGrow: 0, transition: { opacity: ESMAECER, flexGrow: ENCOLHER } }
                                    : { opacity: 0, transition: ESMAECER }
                            }
                        >
                            <AriaButton
                                isDisabled={bloqueada}
                                onPress={() => onEscolher(lado)}
                                className={cx(
                                    "flex size-full cursor-pointer flex-col items-center justify-center gap-3 rounded-lg px-4 py-4 text-center sm:py-6",
                                    "outline-hidden transition-colors duration-100",
                                    // O hover é o passo do fundo do quadro, `bg-primary` (era `hover:bg-secondary_hover`, do
                                    // tempo do fundo `bg-secondary`).
                                    "hover:bg-primary_hover focus-visible:ring-2 focus-visible:ring-focus-ring",
                                    "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent",
                                )}
                            >
                                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary shadow-xs ring-1 ring-secondary ring-inset">
                                    <Icone className="size-5 text-fg-secondary" aria-hidden="true" />
                                </span>
                                {/* Só um dos dois diz o que o arquivo precisa ser; sem essa reserva o lado mais
                                    curto subiria e os dois ícones ficariam em alturas diferentes. */}
                                <span className="flex flex-col gap-1 sm:min-h-16">
                                    {/* `text-balance`: onde a metade do quadro não comporta a frase (edição, 1024 px), ela
                                        quebra em duas partes parecidas, e não com uma palavra sozinha embaixo (20/12/2026). */}
                                    <span className="text-sm font-semibold text-balance text-primary">{titulo}</span>
                                    {/* Sem apoio na imagem: o título já diz que é sem escolher lugar (20/12/2026). */}
                                    {apoio && <span className="text-sm text-tertiary">{apoio}</span>}
                                    {medida && <span className="text-sm text-quaternary">{medida}</span>}
                                </span>
                            </AriaButton>
                        </motion.div>
                    </Fragment>
                ))}
            </div>
        </div>
    );
}

/**
 * O mapa escolhido, dentro do mesmo quadro.
 *
 * O mapa ocupa a altura toda e guarda a proporção dele — recorte livre, sem travar proporção: travar obrigaria a
 * cortar um mapa pronto. Encostado nas bordas, sem respiro e sem raio próprio: quem arredonda o canto é o
 * `overflow-hidden` do quadro, e assim ele fica igual ao mapa da tela de compra, que também vai de ponta a ponta.
 *
 * Deitado, o nome e as ações ficam ao lado. Em pé não cabem: a imagem comeria a linha toda e sobraria uma tira
 * para o nome, então o mapa fica em cima, do que sobra de altura, e as informações embaixo. Desde 17/12/2026 a
 * camada fica em fluxo nos dois tamanhos, esticada na altura do quadro, que não muda quando o mapa entra: quem
 * se encaixa é a imagem, na proporção dela (EVT-209).
 */
function MapaEscolhido({
    imagem,
    aparecer,
    onTrocar,
    onRemover,
    miniatura,
    rotuloTrocar = "Trocar mapa",
    rotuloRemover = "Remover imagem",
}: {
    imagem: Pick<ImagemDoMapa, "nome" | "url">;
    aparecer: boolean;
    onTrocar: () => void;
    onRemover?: () => void;
    /** No lugar da imagem: o desenho do mapa de assentos (21/12/2026). */
    miniatura?: ReactNode;
    rotuloTrocar?: string;
    rotuloRemover?: string;
}) {
    return (
        <div
            className={cx(
                "flex w-full flex-col items-stretch self-stretch sm:flex-row sm:items-center",
                // O fade só roda quando o mapa acabou de ser escolhido: um evento que já abre com mapa mostra o
                // quadro pronto, sem nada piscando no carregamento.
                aparecer && "animate-in fade-in",
            )}
            style={aparecer ? { animationDuration: `${DURACAO.base}ms`, animationTimingFunction: CURVA_CSS.entrada } : undefined}
        >
            {/* A imagem se encaixa inteira no quadro, na proporção dela: no desktop toma a altura do quadro e no
                máximo 60% da largura, para o nome e as ações terem espaço ao lado; no celular, o que sobra de
                altura acima da faixa de informações (EVT-209). */}
            {miniatura ? (
                <div className="flex min-h-0 flex-1 items-center justify-center sm:h-full sm:max-w-[60%] sm:flex-none">{miniatura}</div>
            ) : (
                <img
                    src={imagem.url}
                    alt="Pré-visualização do mapa"
                    className="mx-auto min-h-0 w-auto max-w-full flex-1 object-contain sm:mx-0 sm:h-full sm:max-w-[60%] sm:flex-none"
                />
            )}
            <div className="flex w-full min-w-0 items-center gap-3 border-t border-secondary px-3 py-2 sm:w-auto sm:flex-1 sm:self-center sm:border-t-0 sm:px-4 sm:py-0">
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-primary">{imagem.nome}</span>
                <span className="flex shrink-0 items-center gap-1 sm:pr-2">
                    <ButtonUtility icon={RefreshCw01} color="tertiary" size="sm" tooltip={rotuloTrocar} onClick={onTrocar} />
                    {/* "Remover imagem", e não "Remover mapa" (20/12/2026): na ficha contínua o "Remover mapa do lugar" fecha o
                        bloco, e este tira só a imagem, para quem quiser trocá-la pelo mapa de assentos. */}
                    {onRemover && <ButtonUtility icon={Trash01} color="tertiary" size="sm" tooltip={rotuloRemover} onClick={onRemover} />}
                </span>
            </div>
        </div>
    );
}


/**
 * Enquadrar o mapa (17/12/2026), com a mesma casca do enquadrar da capa (EVT-191): mesmo cabeçalho, Cancelar e
 * Concluir, e o `Cropper` do DS de arrastar a área. A diferença é não travar proporção, que no Backstage é o
 * `aspectRatio={undefined}` do campo do mapa. Clicar fora não fecha, pelo mesmo motivo da capa: arrastar o
 * recorte até a borda e soltar fora descartava a imagem (EVT-141). Fecham Cancelar, X e Esc (EVT-81).
 */
function ModalDeEnquadrarMapa({
    foto,
    onCancelar,
    onConcluir,
}: {
    foto: { nome: string; url: string; mime: string };
    onCancelar: () => void;
    onConcluir: (recorte: PercentCrop) => Promise<void>;
}) {
    const [recorte, setRecorte] = useState<PercentCrop>();
    const [concluindo, setConcluindo] = useState(false);

    // Começa com a imagem inteira selecionada: quem só quer mandar o mapa como está aperta Concluir e pronto.
    const aoCarregar = (_e: SyntheticEvent<HTMLImageElement>) => setRecorte((r) => r ?? { unit: "%", x: 0, y: 0, width: 100, height: 100 });

    const concluir = async () => {
        setConcluindo(true);
        await onConcluir(recorte ?? { unit: "%", x: 0, y: 0, width: 100, height: 100 });
    };

    return (
        <ModalOverlay isOpen onOpenChange={(aberto) => !aberto && onCancelar()}>
            <Modal className="sm:max-w-140">
                <Dialog>
                    <div className="relative w-full overflow-hidden rounded-2xl bg-primary shadow-xl ring-1 ring-border-secondary">
                        <CloseButton theme="light" size="sm" label="Fechar" onPress={onCancelar} className="absolute top-3 right-3 sm:top-4 sm:right-4" />
                        <div className="flex gap-4 px-4 pt-5 sm:px-6 sm:pt-6">
                            <FeaturedIcon color="gray" size="md" theme="modern" icon={Crop01} className="max-sm:hidden" />
                            <div className="z-10 flex flex-col gap-0.5 pr-8">
                                <AriaHeading slot="title" className="text-md font-semibold text-primary">
                                    Enquadrar o mapa
                                </AriaHeading>
                                <p className="text-sm text-tertiary">Recorte livre, do tamanho que o mapa pedir.</p>
                            </div>
                        </div>
                        <div className="h-5 w-full" />
                        <div className="flex items-center justify-center px-4 sm:px-6">
                            <Cropper crop={recorte} keepSelection minWidth={40} onChange={(_pixel, percent) => setRecorte(percent)}>
                                <Cropper.Img src={foto.url} alt={foto.nome} onLoad={aoCarregar} className="max-h-[50vh] w-auto" />
                            </Cropper>
                        </div>
                        <div className="z-10 flex flex-col pt-6 pb-4 sm:pt-8 sm:pb-6">
                            <div className="w-full border-t border-secondary max-md:hidden" />
                            <div className="h-4 w-full max-md:hidden sm:h-6" />
                            <div className="flex flex-1 flex-col-reverse gap-3 px-4 sm:flex-row sm:justify-end sm:px-6">
                                <Button color="secondary" size="md" onClick={onCancelar} isDisabled={concluindo}>
                                    Cancelar
                                </Button>
                                <Button color="primary" size="md" isLoading={concluindo} showTextWhileLoading onClick={concluir}>
                                    Concluir
                                </Button>
                            </div>
                        </div>
                    </div>
                </Dialog>
            </Modal>
        </ModalOverlay>
    );
}
