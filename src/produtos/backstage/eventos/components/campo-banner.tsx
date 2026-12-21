import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type SyntheticEvent } from "react";
import { ChevronLeft, ChevronRight, Copy01, Crop01, Edit05, Eye, ImageUp, Lock01, PlayCircle, Plus, Trash01, XClose } from "@untitledui/icons";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Heading as AriaHeading } from "react-aria-components";
import { centerCrop, makeAspectCrop, type PercentCrop } from "react-image-crop";
import { Dialog, Modal, ModalOverlay } from "@/components/application/modals/modal";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { CloseButton } from "@/components/base/buttons/close-button";
import { Input } from "@/components/base/input/input";
import { FeaturedIcon } from "@/components/foundations/featured-icon/featured-icon";
import { descreverImagem } from "@/plataforma/categorias";
import { CURVA, DURACAO, emSegundos } from "./movimento";
// import { Surgir } from "@/components/foundations/transicao";
import { Surgir } from "./movimento";
import { Cropper } from "@/components/shared-assets/image-cropper/cropper";
import { cx } from "@/utils/cx";
import { toast } from "sonner";
import { CampoDeParticulas, useCorDeParticulas } from "../../components/campo-de-particulas";
import { ModalDeConfirmacao } from "../../components/modal-de-confirmacao";

/*
 * Banner e galeria "Fotos e vídeos" do evento (EVT-79 a EVT-82, EVT-185, EVT-191), copiados do Backstage local: a
 * capa e até oito fotos ou vídeos. Foto passa pelo enquadrar (o `Cropper` de shared-assets/image-cropper, no layout
 * do exemplo `image-crop-modal` do Untitled UI) com a proporção fixa do pôster, 3:4 (CEV-39); vídeo entra inteiro.
 */

/** Proporção do pôster: largura ÷ altura, 3:4 (1080 × 1440, CEV-39). Até 14/12/2026 era 4:5 (1080 × 1350). */
export const PROPORCAO_BANNER = 3 / 4;
const SAIDA = { largura: 1080, altura: 1440, qualidade: 0.85 };

/** Recorte da imagem inteira: é como os banners já gravados voltam para a edição. */
const ehInteiro = (r: Recorte) => r.x === 0 && r.y === 0 && r.width === 100 && r.height === 100;

export interface ImagemDoBanner {
    nome: string;
    url: string;
}

/** Recorte em % da imagem original (formato do react-image-crop, usado pelo Cropper do DS). */
export type Recorte = PercentCrop;

/** Desktop (a partir de 1024 px): o banner ocupa a coluna da esquerda da página do evento (EVT-79). */
const CONSULTA_DESKTOP = "(min-width: 1024px)";
export function useBannerNaColuna(): boolean {
    return useSyncExternalStore(
        (fn) => {
            const m = window.matchMedia(CONSULTA_DESKTOP);
            m.addEventListener("change", fn);
            return () => m.removeEventListener("change", fn);
        },
        () => window.matchMedia(CONSULTA_DESKTOP).matches,
        () => false,
    );
}

/** Gera o banner recortado (JPEG 1080 × 1440; as fotos da galeria, 720 × 960) para gravar no evento. */
export async function exportarRecorte(img: ImagemDoBanner, r: Recorte, saida: typeof SAIDA = SAIDA): Promise<string> {
    const imagem = new Image();
    imagem.src = img.url;
    await imagem.decode();
    const iw = imagem.naturalWidth;
    const ih = imagem.naturalHeight;
    let sx = (r.x / 100) * iw;
    let sy = (r.y / 100) * ih;
    let sw = (r.width / 100) * iw;
    let sh = (r.height / 100) * ih;
    // Recorte fora de 3:4 (um banner 4:5 de antes, voltando inteiro): centraliza um 3:4 dentro dele, sem esticar.
    if (Math.abs(sw / sh - PROPORCAO_BANNER) > 0.01) {
        if (sw / sh > PROPORCAO_BANNER) {
            const largura = sh * PROPORCAO_BANNER;
            sx += (sw - largura) / 2;
            sw = largura;
        } else {
            const altura = sw / PROPORCAO_BANNER;
            sy += (sh - altura) / 2;
            sh = altura;
        }
    }
    const canvas = document.createElement("canvas");
    canvas.width = saida.largura;
    canvas.height = saida.altura;
    canvas.getContext("2d")?.drawImage(imagem, sx, sy, sw, sh, 0, 0, saida.largura, saida.altura);
    return canvas.toDataURL("image/jpeg", saida.qualidade);
}

/**
 * A parte recortada, preenchendo uma moldura 3:4 (a moldura e o recorte têm a mesma proporção). A imagem
 * inteira de um banner já gravado, que pode ser 4:5, preenche a moldura centralizada, sem esticar.
 */
function ImagemRecortada({ imagem, recorte, className }: { imagem: ImagemDoBanner; recorte: Recorte; className?: string }) {
    return (
        <div className={cx("relative aspect-[3/4] overflow-hidden bg-primary_alt", className)}>
            {ehInteiro(recorte) ? (
                <img src={imagem.url} alt="" draggable={false} className="absolute inset-0 size-full object-cover" />
            ) : (
            <img
                src={imagem.url}
                alt=""
                draggable={false}
                className="absolute max-w-none"
                style={{
                    width: `${10000 / recorte.width}%`,
                    height: `${10000 / recorte.height}%`,
                    left: `${(-recorte.x / recorte.width) * 100}%`,
                    top: `${(-recorte.y / recorte.height) * 100}%`,
                }}
            />
            )}
        </div>
    );
}

/**
 * Uma peça do evento: a imagem enviada e a parte dela que vale (EVT-81). Na galeria "Fotos e vídeos" (EVT-191)
 * a peça também pode ser um vídeo, que entra inteiro: `imagem` guarda o nome e o endereço do arquivo.
 */
export interface BannerDoEvento {
    imagem: ImagemDoBanner;
    recorte: Recorte;
    video?: boolean;
    /**
     * O texto alternativo da peça, para quem usa leitor de tela (21/12/2026, critique do Wander: "precisa ter, que é
     * o texto alternativo dessa imagem para acessibilidade"). A leitura da imagem preenche; a pessoa edita no clique.
     */
    alt?: string;
}

/** Até 8 peças na galeria, além da capa, como no Backstage local (EVT-191). */
export const MAXIMO_NA_GALERIA = 8;
export const MAXIMO_DA_FOTO_MB = 10;
const MAXIMO_DO_VIDEO_MB = 100;

/** Formatos aceitos no banner e no mapa (EVT-63): PNG, JPG e WebP. */
export const TIPOS_DE_IMAGEM = ["image/png", "image/jpeg", "image/webp"];
export const ACEITA_IMAGEM = TIPOS_DE_IMAGEM.join(",");
export const FORMATOS_DE_IMAGEM = "PNG, JPG ou WebP";
/** O que a capa precisa ser, dito na tela antes do seletor abrir (EVT-197). */
export const REQUISITOS_DO_BANNER = `Proporção 3x4, a partir de 1080 × 1440 px. ${FORMATOS_DE_IMAGEM}, até ${MAXIMO_DA_FOTO_MB} MB.`;
/** Vídeos da galeria: MP4, WebM e MOV, como no Backstage local (EVT-191). */
const TIPOS_DE_VIDEO = ["video/mp4", "video/webm", "video/quicktime"];
const ACEITA_NA_GALERIA = [...TIPOS_DE_IMAGEM, ...TIPOS_DE_VIDEO].join(",");

/** O banco do protótipo vive no navegador: as fotos da galeria gravam menores que a capa (EVT-191). */
export const SAIDA_DA_GALERIA = { largura: 720, altura: 960, qualidade: 0.8 };

const RECORTE_INTEIRO: Recorte = { unit: "%", x: 0, y: 0, width: 100, height: 100 };

interface CampoBannerProps {
    /** O banner (capa) do evento: o que a leitura automática das tags olha. */
    capa: BannerDoEvento | null;
    onCapa: (capa: BannerDoEvento | null) => void;
    /** Fotos e vídeos depois da capa, na ordem (EVT-191). */
    galeria: BannerDoEvento[];
    onGaleria: (galeria: BannerDoEvento[]) => void;
    /** Recusa formatos fora de PNG, JPG e WebP na capa (EVT-63). */
    validar: (file: File) => boolean;
    /** Endereço da página do evento, sem o https (CEV-07): aparece em cima do pôster quando há nome e categoria. */
    endereco?: string;
    /** Abre a prévia da página do evento no site: o olho ao lado do link (21/12/2026). */
    onPrevia?: () => void;
    /** Abaixo do desktop (EVT-80): o pôster pequeno e centralizado, com a galeria embaixo na largura da coluna. */
    compacto?: boolean;
}

/** Peça escolhida e ainda não guardada: as fotos passam pelo enquadrar antes; vídeo entra direto. */
interface PecaNova {
    imagem: ImagemDoBanner;
    video?: boolean;
}
interface Pendente {
    destino: "capa" | "galeria";
    /** Na galeria: a posição da peça trocada; sem ela, as novas entram no fim. */
    troca?: number;
    pecas: PecaNova[];
}

/** O quadro passa de uma peça para outra deslizando, como no Backstage; com "reduzir movimento", só esmaece. */
const DESLIZE = {
    entra: (direcao: number) => ({ x: direcao < 0 ? "-100%" : "100%" }),
    centro: { x: "0%" },
    sai: (direcao: number) => ({ x: direcao < 0 ? "100%" : "-100%" }),
};
const ESMAECE = { entra: { opacity: 0 }, centro: { opacity: 1 }, sai: { opacity: 0 } };

/**
 * O pôster do evento copiado do Backstage local (EVT-79, EVT-80, EVT-185, EVT-191): o endereço da página em cima,
 * quando já existe (CEV-07), e o quadro 3:4. Vazio, o quadro inteiro é o botão de envio sobre as partículas.
 * Com capa, o quadro é prévia (não controle) e passa pelas peças com as setas; embaixo, o nome do arquivo com
 * trocar e remover, e a galeria "Fotos e vídeos", com a capa na frente.
 */
export function CampoBanner({ capa, onCapa, galeria, onGaleria, validar, endereco, onPrevia, compacto = false }: CampoBannerProps) {
    const reduzir = useReducedMotion();
    const pecas = capa ? [capa, ...galeria] : [];
    const [quadro, setQuadro] = useState(0);
    const [direcao, setDirecao] = useState(1);
    // Tirar a peça que estava no quadro volta para a última que sobrou.
    const atual = Math.min(quadro, Math.max(0, pecas.length - 1));
    const peca = pecas[atual];
    const ehCapa = atual === 0;
    const [pendente, setPendente] = useState<Pendente | null>(null);
    const [recusa, setRecusa] = useState<string | null>(null);
    const [removerCapa, setRemoverCapa] = useState(false);
    const [sobreOQuadro, setSobreOQuadro] = useState(false);
    const entradaDaCapa = useRef<HTMLInputElement>(null);
    const entradaDaGaleria = useRef<HTMLInputElement>(null);
    const trocando = useRef<number | undefined>(undefined);

    // O texto alternativo de cada foto vem da leitura da imagem (a mesma ponte que lê a capa para as tags), uma vez
    // por arquivo. Sem a ponte (na Vercel) a leitura volta vazia e a pessoa escreve. Vídeo não tem leitura.
    const [lendoAlt, setLendoAlt] = useState<string[]>([]);
    const pedidosDeAlt = useRef(new Set<string>());
    const ultimo = useRef({ capa, galeria, onCapa, onGaleria });
    ultimo.current = { capa, galeria, onCapa, onGaleria };
    const guardarAlt = useCallback((url: string, alt: string) => {
        const { capa: c, galeria: g, onCapa: setCapa, onGaleria: setGaleria } = ultimo.current;
        if (c?.imagem.url === url) setCapa({ ...c, alt });
        else if (g.some((p) => p.imagem.url === url)) setGaleria(g.map((p) => (p.imagem.url === url ? { ...p, alt } : p)));
    }, []);
    useEffect(() => {
        for (const p of pecas) {
            const url = p.imagem.url;
            if (p.video || p.alt !== undefined || pedidosDeAlt.current.has(url)) continue;
            pedidosDeAlt.current.add(url);
            setLendoAlt((l) => [...l, url]);
            void exportarRecorte(p.imagem, p.recorte)
                // Pedido próprio de alt desde o mesmo dia; antes, `lerBanner`, a leitura que descreve o evento.
                .then(descreverImagem, () => null)
                .then((descricao) => {
                    setLendoAlt((l) => l.filter((u) => u !== url));
                    if (descricao) guardarAlt(url, descricao.trim());
                });
        }
    }, [pecas, guardarAlt]);

    const irPara = (i: number) => {
        if (i === atual) return;
        setDirecao(i > atual ? 1 : -1);
        setQuadro(i);
    };
    const passar = (passo: number) => {
        setDirecao(passo);
        setQuadro(atual + passo);
    };
    // O vídeo no quadro toca mudo e em loop, com os controles do navegador; com "reduzir movimento", parado.
    const tocar = useCallback(
        (v: HTMLVideoElement | null) => {
            if (!v) return;
            v.muted = true;
            if (!reduzir) void v.play().catch(() => {});
        },
        [reduzir],
    );

    const receberCapa = (file: File) => {
        if (!validar(file)) return;
        setPendente({ destino: "capa", pecas: [{ imagem: { nome: file.name, url: URL.createObjectURL(file) } }] });
    };
    const guardarNaGaleria = (prontas: BannerDoEvento[], troca?: number) => {
        if (troca !== undefined) {
            onGaleria(galeria.map((g, i) => (i === troca ? prontas[0] : g)));
            return;
        }
        onGaleria([...galeria, ...prontas]);
        irPara(1 + galeria.length);
    };
    // Trocando, cabe uma; somando, o que falta para as oito. A primeira recusa vira a linha embaixo da galeria.
    const receberNaGaleria = (files: FileList | File[]) => {
        const troca = trocando.current;
        trocando.current = undefined;
        const espaco = troca !== undefined ? 1 : MAXIMO_NA_GALERIA - galeria.length;
        const novas: PecaNova[] = [];
        let primeiraRecusa: string | null = null;
        for (const file of Array.from(files)) {
            const foto = TIPOS_DE_IMAGEM.includes(file.type);
            const video = TIPOS_DE_VIDEO.includes(file.type);
            let motivo: string | null = null;
            if (novas.length >= espaco) motivo = `Cabem oito peças. ${file.name} ficou de fora.`;
            else if (!foto && !video) motivo = `${file.name} não é foto nem vídeo.`;
            else if (file.size > (video ? MAXIMO_DO_VIDEO_MB : MAXIMO_DA_FOTO_MB) * 1024 * 1024) motivo = `${file.name} passou do tamanho máximo.`;
            if (motivo) {
                primeiraRecusa ??= motivo;
                continue;
            }
            novas.push({ imagem: { nome: file.name, url: URL.createObjectURL(file) }, video: video || undefined });
        }
        setRecusa(primeiraRecusa);
        if (novas.length === 0) return;
        if (novas.some((n) => !n.video)) setPendente({ destino: "galeria", troca, pecas: novas });
        else guardarNaGaleria(novas.map((n) => ({ ...n, recorte: RECORTE_INTEIRO })), troca);
    };
    const abrirGaleria = (troca?: number) => {
        trocando.current = troca;
        entradaDaGaleria.current?.click();
    };
    const trocar = () => (ehCapa ? entradaDaCapa.current?.click() : abrirGaleria(atual - 1));
    const remover = (i: number) => {
        if (i === 0) {
            setRemoverCapa(true);
            return;
        }
        onGaleria(galeria.filter((_, k) => k !== i - 1));
        setRecusa(null);
    };

    const fotosPendentes = pendente?.pecas.filter((n) => !n.video) ?? [];
    const modal = pendente && (
        <ModalDeEnquadrar
            key={fotosPendentes.map((n) => n.imagem.url).join()}
            fotos={fotosPendentes.map((n) => n.imagem)}
            titulo={pendente.destino === "capa" ? "Enquadrar o banner" : fotosPendentes.length > 1 ? "Enquadrar as fotos" : "Enquadrar a foto"}
            onCancelar={() => setPendente(null)}
            onConcluir={(recortes) => {
                let k = 0;
                const prontas = pendente.pecas.map((n) => ({ ...n, recorte: n.video ? RECORTE_INTEIRO : recortes[k++] }));
                if (pendente.destino === "capa") {
                    onCapa(prontas[0]);
                    setDirecao(-1);
                    setQuadro(0);
                } else guardarNaGaleria(prontas, pendente.troca);
                setPendente(null);
            }}
        />
    );

    const nomeNoQuadro = ehCapa ? "Remover banner" : peca?.video ? "Remover vídeo" : "Remover imagem";

    return (
        <div className="flex flex-col gap-3">
            {/* Sem rótulo visível na coluna: o quadro já diz o que é; o nome fica para leitor de tela. */}
            <span className="sr-only" id="banner-rotulo">
                Banner
            </span>
            <input
                ref={entradaDaCapa}
                type="file"
                accept={ACEITA_IMAGEM}
                className="sr-only"
                tabIndex={-1}
                aria-hidden="true"
                onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) receberCapa(file);
                    e.target.value = "";
                }}
            />
            <input
                ref={entradaDaGaleria}
                type="file"
                multiple
                accept={ACEITA_NA_GALERIA}
                className="sr-only"
                tabIndex={-1}
                aria-hidden="true"
                onChange={(e) => {
                    if (e.target.files?.length) receberNaGaleria(e.target.files);
                    e.target.value = "";
                }}
            />
            <div className={cx("flex flex-col gap-3", compacto && "mx-auto w-full max-w-45")}>
                <div className="flex flex-col overflow-hidden rounded-2xl bg-primary_alt ring-1 ring-secondary ring-inset">
                    <Surgir visivel={!!endereco}>{endereco && <EnderecoDaPagina endereco={endereco} onPrevia={onPrevia} />}</Surgir>
                    {peca ? (
                        // Soltar uma imagem no quadro troca o banner, como no Backstage.
                        <div
                            className={cx("relative aspect-[3/4] overflow-hidden", sobreOQuadro && "ring-2 ring-brand ring-inset")}
                            onDragOver={(e) => {
                                e.preventDefault();
                                setSobreOQuadro(true);
                            }}
                            onDragLeave={() => setSobreOQuadro(false)}
                            onDrop={(e) => {
                                e.preventDefault();
                                setSobreOQuadro(false);
                                const file = e.dataTransfer.files[0];
                                if (file) receberCapa(file);
                            }}
                        >
                            <AnimatePresence initial={false} custom={direcao}>
                                <motion.div
                                    key={peca.imagem.url}
                                    custom={direcao}
                                    variants={reduzir ? ESMAECE : DESLIZE}
                                    initial="entra"
                                    animate="centro"
                                    exit="sai"
                                    // A troca de peça no compasso da criação (EVT-214); antes, 220 ms numa curva própria.
                                    transition={{ duration: emSegundos(DURACAO.base), ease: CURVA.entrada }}
                                    className="absolute inset-0"
                                >
                                    {peca.video ? (
                                        <video ref={tocar} src={peca.imagem.url} className="size-full object-cover" controls loop muted playsInline />
                                    ) : (
                                        <ImagemRecortada imagem={peca.imagem} recorte={peca.recorte} />
                                    )}
                                </motion.div>
                            </AnimatePresence>
                            {pecas.length > 1 && (
                                <>
                                    <SetaDoQuadro lado="esquerda" onClick={() => passar(-1)} isDisabled={atual === 0} />
                                    <SetaDoQuadro lado="direita" onClick={() => passar(1)} isDisabled={atual === pecas.length - 1} />
                                    <span className="pointer-events-none absolute top-2 right-2 z-10 rounded-full bg-primary/80 px-2 py-0.5 text-sm font-medium text-secondary tabular-nums ring-1 ring-secondary backdrop-blur-sm">
                                        {atual + 1} de {pecas.length}
                                    </span>
                                </>
                            )}
                        </div>
                    ) : (
                        <AreaDeEnvio compacto={compacto} onClique={() => entradaDaCapa.current?.click()} onSoltar={receberCapa} />
                    )}
                </div>
                {/* Uma linha: o texto alternativo e as duas ações da peça que está no quadro. Era o nome do arquivo
                    (`<span … title={peca.imagem.nome}>{peca.imagem.nome}</span>`), que não diz nada a ninguém (21/12/2026,
                    critique do Wander: "esse nome da imagem .webp aí é totalmente desnecessário"). */}
                {peca && (
                    <div className="flex min-w-0 items-center gap-1">
                        <TextoAlternativo
                            key={peca.imagem.url}
                            valor={peca.alt}
                            lendo={lendoAlt.includes(peca.imagem.url)}
                            video={!!peca.video}
                            onChange={(alt) => guardarAlt(peca.imagem.url, alt)}
                        />
                        <div className="flex shrink-0 items-center">
                            <ButtonUtility
                                size="xs"
                                color="tertiary"
                                icon={ImageUp}
                                tooltip={ehCapa ? "Trocar banner" : peca.video ? "Trocar vídeo" : "Trocar imagem"}
                                onClick={trocar}
                            />
                            <ButtonUtility size="xs" color="tertiary" icon={Trash01} tooltip={nomeNoQuadro} onClick={() => remover(atual)} />
                        </div>
                    </div>
                )}
            </div>

            {/* A galeria: o que vem depois da capa na página do evento. Só com capa, porque sem ela não há página a completar. */}
            {capa && (
                <section aria-labelledby="galeria-titulo" className="flex flex-col gap-2">
                    <div className="flex items-baseline justify-between gap-2">
                        <h3 id="galeria-titulo" className="text-sm font-semibold text-primary">
                            Fotos e vídeos
                        </h3>
                        <span className="text-sm text-quaternary tabular-nums">
                            {galeria.length}/{MAXIMO_NA_GALERIA}
                        </span>
                    </div>
                    <ul className="grid grid-cols-4 gap-2">
                        {pecas.map((p, i) => (
                            <li key={`${p.imagem.url}-${i}`} className="group/peca relative aspect-square min-w-0">
                                <button
                                    type="button"
                                    onClick={() => irPara(i)}
                                    aria-current={i === atual}
                                    aria-label={`Ver ${p.imagem.nome} no quadro`}
                                    className={cx(
                                        "relative block size-full cursor-pointer overflow-hidden rounded-lg ring-1 ring-secondary transition-shadow duration-100 hover:ring-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
                                        i === atual && "ring-2 ring-brand",
                                    )}
                                >
                                    {p.video ? (
                                        <>
                                            <video src={p.imagem.url} className="size-full object-cover" muted playsInline preload="metadata" />
                                            <PlayCircle className="pointer-events-none absolute top-1/2 left-1/2 size-6 -translate-x-1/2 -translate-y-1/2 text-base-white drop-shadow-md" aria-hidden="true" />
                                        </>
                                    ) : (
                                        <ImagemRecortada imagem={p.imagem} recorte={p.recorte} className="absolute inset-x-0 top-1/2 -translate-y-1/2" />
                                    )}
                                    {/* Qual delas é a capa: a única que não conta para as oito. */}
                                    {i === 0 && (
                                        <span className="absolute inset-x-0 bottom-0 bg-primary/80 text-center text-sm leading-5 font-medium text-secondary backdrop-blur-sm">
                                            Capa
                                        </span>
                                    )}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => remover(i)}
                                    aria-label={i === 0 ? "Remover banner" : `Remover ${p.imagem.nome}`}
                                    className="absolute -top-1.5 -right-1.5 grid size-5 cursor-pointer place-items-center rounded-full bg-primary text-fg-secondary opacity-0 ring-1 ring-secondary transition-opacity duration-100 group-hover/peca:opacity-100 hover:text-fg-error-primary focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring [@media(hover:none)]:opacity-100"
                                >
                                    <XClose className="size-3" aria-hidden="true" />
                                </button>
                            </li>
                        ))}
                        {galeria.length < MAXIMO_NA_GALERIA && (
                            <li className="aspect-square min-w-0">
                                <BotaoDeSomar onClique={() => abrirGaleria()} onSoltar={receberNaGaleria} />
                            </li>
                        )}
                    </ul>
                    {/* Os tetos ficam numa linha (o mínimo de texto aqui é 14 px); uma recusa toma o lugar dela. */}
                    <p id="galeria-dica" aria-live="polite" className={cx("text-sm", recusa ? "text-error-primary" : "text-tertiary")}>
                        {recusa ?? `Fotos até ${MAXIMO_DA_FOTO_MB} MB e vídeos até ${MAXIMO_DO_VIDEO_MB} MB.`}
                    </p>
                </section>
            )}
            {modal}
            <ModalDeConfirmacao
                aberto={removerCapa}
                titulo="Remover banner?"
                descricao="O banner deixará de ser exibido neste evento. Você pode adicionar outro depois."
                confirmar="Remover"
                destrutiva
                icone={Trash01}
                onConfirmar={() => {
                    onCapa(null);
                    setQuadro(0);
                    setRemoverCapa(false);
                }}
                onFechar={() => setRemoverCapa(false)}
            />
        </div>
    );
}

/**
 * O texto alternativo da peça no quadro: lido, com o lápis na frente; no clique vira campo (Enter ou sair grava, Esc
 * desiste). Enquanto a leitura roda, diz isso; sem texto, convida a escrever.
 */
function TextoAlternativo({ valor, lendo, video, onChange }: { valor?: string; lendo: boolean; video: boolean; onChange: (alt: string) => void }) {
    const [editando, setEditando] = useState(false);
    const [rascunho, setRascunho] = useState(valor ?? "");
    const rotulo = video ? "Descrição do vídeo" : "Descrição da imagem";
    if (editando) {
        const gravar = () => {
            onChange(rascunho.trim());
            setEditando(false);
        };
        return (
            <Input
                aria-label={rotulo}
                placeholder={video ? "O que o vídeo mostra" : "O que a imagem mostra"}
                size="sm"
                autoFocus
                value={rascunho}
                onChange={setRascunho}
                onBlur={gravar}
                onKeyDown={(e) => {
                    if (e.key === "Enter") gravar();
                    if (e.key === "Escape") setEditando(false);
                }}
                className="min-w-0 flex-1"
            />
        );
    }
    return (
        <button
            type="button"
            disabled={lendo}
            onClick={() => {
                setRascunho(valor ?? "");
                setEditando(true);
            }}
            aria-label={valor ? `${rotulo}: ${valor}. Editar` : `Escrever a ${rotulo.toLowerCase()}`}
            title={valor || undefined}
            className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 rounded-md text-left text-sm text-tertiary transition duration-100 ease-linear outline-hidden hover:text-tertiary_hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:cursor-default"
        >
            <Edit05 aria-hidden="true" className="size-4 shrink-0 text-fg-quaternary" />
            <span className={cx("min-w-0 truncate", !valor && "text-quaternary", lendo && "animate-pulse motion-reduce:animate-none")}>
                {lendo ? "Descrevendo a imagem…" : valor || rotulo}
            </span>
        </button>
    );
}

/** As setas do quadro, sobre a imagem, como no Backstage; somem na primeira e na última peça. */
function SetaDoQuadro({ lado, onClick, isDisabled }: { lado: "esquerda" | "direita"; onClick: () => void; isDisabled: boolean }) {
    const Icone = lado === "esquerda" ? ChevronLeft : ChevronRight;
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={isDisabled}
            aria-label={lado === "esquerda" ? "Imagem anterior" : "Próxima imagem"}
            className={cx(
                "absolute top-1/2 z-10 grid size-7 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-primary/80 text-fg-secondary ring-1 ring-secondary backdrop-blur-sm transition-opacity duration-100 hover:bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:pointer-events-none disabled:opacity-0",
                lado === "esquerda" ? "left-2" : "right-2",
            )}
        >
            <Icone className="size-4" aria-hidden="true" />
        </button>
    );
}

/** A célula de somar da galeria: abre o seletor (várias de uma vez) e aceita arrastar. */
function BotaoDeSomar({ onClique, onSoltar }: { onClique: () => void; onSoltar: (files: FileList) => void }) {
    const [sobre, setSobre] = useState(false);
    return (
        <button
            type="button"
            onClick={onClique}
            onDragOver={(e) => {
                e.preventDefault();
                setSobre(true);
            }}
            onDragLeave={() => setSobre(false)}
            onDrop={(e) => {
                e.preventDefault();
                setSobre(false);
                if (e.dataTransfer.files.length) onSoltar(e.dataTransfer.files);
            }}
            aria-label="Adicionar foto ou vídeo"
            aria-describedby="galeria-dica"
            className={cx(
                "flex size-full cursor-pointer items-center justify-center rounded-lg border border-dashed border-secondary bg-secondary text-fg-quaternary transition-colors duration-100 hover:border-brand hover:bg-secondary_hover hover:text-fg-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
                sobre && "border-brand bg-secondary_hover text-fg-brand-primary",
            )}
        >
            <Plus className="size-4" aria-hidden="true" />
        </button>
    );
}

/** O endereço que a pessoa vai divulgar, só leitura, com Ver e Copiar (CEV-07). */
function EnderecoDaPagina({ endereco, onPrevia }: { endereco: string; onPrevia?: () => void }) {
    const corte = endereco.lastIndexOf("/") + 1;
    const copiar = () => {
        navigator.clipboard
            .writeText(`https://${endereco}`)
            .then(() => toast.success("Link copiado."))
            .catch(() => toast.error("Não deu para copiar. Selecione o endereço e copie."));
    };
    return (
        <div className="flex h-10 items-center gap-2 border-b border-secondary bg-primary pr-1 pl-3">
            <Lock01 className="size-4 shrink-0 text-fg-quaternary" aria-hidden="true" />
            <p className="min-w-0 flex-1 truncate text-sm text-tertiary" title={`https://${endereco}`}>
                <span className="sr-only">Endereço da página: </span>
                {endereco.slice(0, corte)}
                <span className="font-medium text-primary">{endereco.slice(corte)}</span>
            </p>
            {/* O olho abre a página que este link vai mostrar, como está agora (21/12/2026, pedido do Victor). */}
            {onPrevia && <ButtonUtility icon={Eye} color="tertiary" size="sm" tooltip="Ver a página do evento" onClick={onPrevia} />}
            <ButtonUtility icon={Copy01} color="tertiary" size="sm" tooltip="Copiar link" onClick={copiar} />
        </div>
    );
}

/**
 * Estado vazio: o pôster inteiro é o botão de envio, sobre o campo de partículas, e aceita arrastar. No
 * compacto, só o ícone e o convite, como no celular da especificação.
 */
function AreaDeEnvio({ compacto, onClique, onSoltar }: { compacto: boolean; onClique: () => void; onSoltar: (file: File) => void }) {
    const [sobre, setSobre] = useState(false);
    const [emFoco, setEmFoco] = useState(false);
    // 40% menos opacas que o valor anterior do banner (0,22 e 0,2), para o texto ler melhor.
    const corPadrao = useCorDeParticulas({ escuro: 0.132, claro: 0.12 });
    // No hover, as partículas ficam no vermelho da marca. Os tokens `brand` deste tema são neutros, então vai o
    // valor do sólido de marca do AFTER DS (#ff271a), o mesmo que a proteção de compra usa.
    const cor = emFoco || sobre ? "#ff271a" : corPadrao;

    return (
        <button
            type="button"
            onClick={onClique}
            onPointerEnter={() => setEmFoco(true)}
            onPointerLeave={() => setEmFoco(false)}
            onDragOver={(e) => {
                e.preventDefault();
                setSobre(true);
            }}
            onDragLeave={() => setSobre(false)}
            onDrop={(e) => {
                e.preventDefault();
                setSobre(false);
                const file = e.dataTransfer.files[0];
                if (file) onSoltar(file);
            }}
            aria-labelledby="banner-rotulo"
            aria-describedby="banner-dica"
            className={cx(
                "group relative isolate flex aspect-[3/4] w-full cursor-pointer flex-col items-center justify-center overflow-hidden text-center transition-colors duration-250 ease-out motion-reduce:transition-none",
                compacto ? "gap-2 p-4" : "gap-3 p-6",
                "hover:bg-primary_hover/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus-ring",
                sobre && "bg-primary_hover/10 ring-2 ring-brand ring-inset",
            )}
        >
            <CampoDeParticulas cor={cor} densidade={1.5} escala={2} className="absolute inset-0 -z-10 size-full" />
            <span className="flex size-10 items-center justify-center rounded-full bg-primary shadow-xs ring-1 ring-secondary ring-inset">
                <ImageUp className="size-5 text-fg-secondary" aria-hidden="true" />
            </span>
            <span className="flex flex-col gap-1">
                <span className="text-sm font-semibold text-primary">Clique para adicionar um banner</span>
                {!compacto && <span className="text-sm text-tertiary">ou arraste a imagem para cá</span>}
            </span>
            {/* O que o arquivo precisa ser, antes de abrir o seletor: é aqui que o produtor decide se o dele
                serve (reunião de 16/12 com a Viviane). A medida mínima vem da capa gravada, 1080 × 1440. */}
            <span id="banner-dica" className={cx("text-sm text-tertiary", compacto && "sr-only")}>
                {REQUISITOS_DO_BANNER}
            </span>
        </button>
    );
}

/** O maior recorte 3:4 possível, centralizado: o ponto de partida de cada foto. */
function recorteCentral(largura: number, altura: number): Recorte {
    return centerCrop(makeAspectCrop({ unit: "%", width: 100 }, PROPORCAO_BANNER, largura, altura), largura, altura);
}

/**
 * Enquadrar, com os textos do Backstage local (EVT-191): "Enquadrar o banner", "Enquadrar a foto" ou "Enquadrar as
 * fotos" quando vêm várias de uma vez. Cada foto guarda o próprio recorte 3:4 (o recorte do DS, de arrastar a
 * área; o zoom e o giro do Backstage ficaram de fora). Com várias, as setas e as miniaturas levam de uma à outra,
 * e Concluir guarda todas; a que não foi aberta fica com o recorte central.
 */
function ModalDeEnquadrar({
    fotos,
    titulo,
    onCancelar,
    onConcluir,
}: {
    fotos: ImagemDoBanner[];
    titulo: string;
    onCancelar: () => void;
    onConcluir: (recortes: Recorte[]) => void;
}) {
    const [recortes, setRecortes] = useState<(Recorte | undefined)[]>(() => fotos.map(() => undefined));
    const [i, setI] = useState(0);
    const [concluindo, setConcluindo] = useState(false);
    const foto = fotos[i];
    const varias = fotos.length > 1;
    const mudar = (r: Recorte) => setRecortes((a) => a.map((x, k) => (k === i ? r : x)));

    const aoCarregar = (e: SyntheticEvent<HTMLImageElement>) => {
        if (recortes[i]) return;
        const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
        mudar(recorteCentral(w, h));
    };
    const concluir = async () => {
        setConcluindo(true);
        const prontos = await Promise.all(
            fotos.map(async (f, k) => {
                const r = recortes[k];
                if (r) return r;
                const img = new Image();
                img.src = f.url;
                await img.decode();
                return recorteCentral(img.naturalWidth, img.naturalHeight);
            }),
        );
        onConcluir(prontos);
    };

    return (
        // Clicar fora não fecha: arrastar o recorte até a borda e soltar fora descartava a imagem (EVT-141, T6).
        // Fecham Cancelar, X e Esc (EVT-81).
        <ModalOverlay isOpen onOpenChange={(aberto) => !aberto && onCancelar()}>
            <Modal className="sm:max-w-140">
                <Dialog>
                    <div className="relative w-full overflow-hidden rounded-2xl bg-primary shadow-xl ring-1 ring-border-secondary">
                        <CloseButton theme="light" size="sm" label="Fechar" onPress={onCancelar} className="absolute top-3 right-3 sm:top-4 sm:right-4" />
                        <div className="flex gap-4 px-4 pt-5 sm:px-6 sm:pt-6">
                            <FeaturedIcon color="gray" size="md" theme="modern" icon={Crop01} className="max-sm:hidden" />
                            <div className="z-10 flex flex-col gap-0.5 pr-8">
                                <AriaHeading slot="title" className="text-md font-semibold text-primary">
                                    {titulo}
                                </AriaHeading>
                                <p className="flex gap-3 text-sm text-tertiary">
                                    <span>Proporção 3:4</span>
                                    {varias && (
                                        <span className="tabular-nums">
                                            {i + 1} de {fotos.length}
                                        </span>
                                    )}
                                </p>
                            </div>
                        </div>
                        <div className="h-5 w-full" />
                        <div className="flex items-center justify-center gap-2 px-4 sm:px-6">
                            {varias && <ButtonUtility icon={ChevronLeft} color="tertiary" size="sm" tooltip="Foto anterior" isDisabled={i === 0} onClick={() => setI(i - 1)} />}
                            <Cropper key={foto.url} aspect={PROPORCAO_BANNER} crop={recortes[i]} keepSelection minWidth={40} onChange={(_pixel, percent) => mudar(percent)}>
                                <Cropper.Img src={foto.url} alt={foto.nome} onLoad={aoCarregar} className="max-h-[50vh] w-auto" />
                            </Cropper>
                            {varias && (
                                <ButtonUtility icon={ChevronRight} color="tertiary" size="sm" tooltip="Próxima foto" isDisabled={i === fotos.length - 1} onClick={() => setI(i + 1)} />
                            )}
                        </div>
                        {varias && (
                            <div className="flex flex-wrap justify-center gap-2 px-4 pt-4 sm:px-6">
                                {fotos.map((f, k) => (
                                    <button
                                        key={f.url}
                                        type="button"
                                        onClick={() => setI(k)}
                                        aria-label={`Ir para ${f.nome}`}
                                        aria-current={k === i}
                                        className={cx(
                                            "w-10 shrink-0 cursor-pointer overflow-hidden rounded-md ring-1 ring-secondary transition-shadow duration-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
                                            k === i ? "ring-2 ring-brand" : "opacity-70 hover:opacity-100",
                                        )}
                                    >
                                        <img src={f.url} alt="" className="aspect-[3/4] size-full object-cover" />
                                    </button>
                                ))}
                            </div>
                        )}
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
