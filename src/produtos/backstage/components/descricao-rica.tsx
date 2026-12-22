import { useEffect, useRef, type ReactNode } from "react";
import { motion } from "motion/react";
import { Image01 } from "@untitledui/icons";
import { TextEditor, useEditorContext } from "@/components/base/text-editor/text-editor";
import { EditorButton } from "@/components/base/text-editor/text-editor-button";
import {
    TextEditorAlignCenter,
    TextEditorAlignLeft,
    TextEditorBold,
    TextEditorBulletList,
    TextEditorItalic,
    TextEditorUnderline,
} from "@/components/base/text-editor/text-editor-extensions";
import { Tooltip } from "@/components/base/tooltip/tooltip";
import { cx } from "@/utils/cx";

/*
 * Descrição em rich text do Backstage: o editor do DS com uma barra própria (negrito, itálico,
 * sublinhado, alinhamento, lista e imagem), sem cor nem fonte, porque a página do comprador usa as
 * cores e a tipografia da Ingresse. Usado no "Sobre o evento" (EVT-86) e na descrição do ingresso.
 */

const lerComoDataUrl = (file: File) =>
    new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result));
        r.onerror = reject;
        r.readAsDataURL(file);
    });

/** Parágrafos em texto puro de um HTML do editor (blocos e itens de lista viram um parágrafo cada). */
export function paragrafosDoHtml(html: string): string[] {
    if (!html) return [];
    const doc = new DOMParser().parseFromString(html, "text/html");
    const blocos = doc.body.querySelectorAll("p, li, h1, h2, h3, h4, blockquote");
    const textos = blocos.length ? [...blocos].map((b) => b.textContent ?? "") : [doc.body.textContent ?? ""];
    return textos.map((t) => t.trim()).filter(Boolean);
}

const Separador = () => (
    <div className="p-1.5" aria-hidden="true">
        <div className="h-full w-px rounded-full bg-border-primary" />
    </div>
);

/**
 * Imagem no meio da descrição. O botão do DS grava um endereço temporário do navegador, que some ao
 * recarregar; aqui a imagem entra como data URL, sem limite de tamanho (EVT-86).
 */
const InserirImagem = ({ descreverImagem }: { descreverImagem?: (dataUrl: string) => Promise<string | null> }) => {
    const { editor, isDisabled } = useEditorContext();
    const arquivo = useRef<HTMLInputElement>(null);
    return (
        <>
            <input
                ref={arquivo}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    const src = await lerComoDataUrl(file);
                    editor.chain().focus().setImage({ src, alt: "" }).run();
                    // A imagem entra na hora e a descrição chega depois, no alt dela (21/12/2026, pedido do Victor:
                    // "quando subir a imagem também pode preencher o texto alternativo"). Sem resposta, fica sem alt.
                    const alt = await descreverImagem?.(src);
                    if (!alt || editor.isDestroyed) return;
                    editor
                        .chain()
                        .command(({ tr }) => {
                            tr.doc.descendants((no, pos) => {
                                if (no.type.name === "image" && no.attrs.src === src && !no.attrs.alt) tr.setNodeMarkup(pos, undefined, { ...no.attrs, alt });
                            });
                            return true;
                        })
                        .run();
                    // A imagem com alças de redimensionar não relê o alt na tela; o HTML gravado já leva. Sincroniza a da
                    // tela para o leitor de tela de quem está editando ouvir o mesmo.
                    editor.view.dom.querySelectorAll("img").forEach((img) => {
                        if (img.getAttribute("src") === src && !img.alt) img.alt = alt;
                    });
                }}
            />
            <EditorButton aria-label="Inserir imagem" isDisabled={isDisabled} onClick={() => arquivo.current?.click()}>
                <Image01 className="size-5" />
            </EditorButton>
        </>
    );
};

/** Sem link, porque o editor pede a URL num prompt em inglês. */
const Barra = ({ descreverImagem }: { descreverImagem?: (dataUrl: string) => Promise<string | null> }) => (
    <div role="toolbar" aria-label="Formatação da descrição" className="flex w-max flex-wrap gap-0.5">
        <Tooltip title="Negrito ⌘B">
            <TextEditorBold />
        </Tooltip>
        <Tooltip title="Itálico ⌘I">
            <TextEditorItalic />
        </Tooltip>
        <Tooltip title="Sublinhado ⌘U">
            <TextEditorUnderline />
        </Tooltip>
        <Separador />
        <Tooltip title="Alinhar à esquerda">
            <TextEditorAlignLeft />
        </Tooltip>
        <Tooltip title="Centralizar">
            <TextEditorAlignCenter />
        </Tooltip>
        <Separador />
        <Tooltip title="Lista">
            <TextEditorBulletList />
        </Tooltip>
        <Separador />
        <Tooltip title="Inserir imagem">
            <InserirImagem descreverImagem={descreverImagem} />
        </Tooltip>
    </div>
);

/** O recuo do que está dentro da caixa enquanto o texto é reescrito (EVT-190): apagado e fora de foco. */
const RECUO = "transition-[opacity,filter] duration-500 ease-out";
const RECUADO = "opacity-30 blur-[4px]";

interface DescricaoRicaProps {
    label: string;
    /** O rótulo só para leitor de tela: a linha da ficha já diz o que é (EVT-222). */
    ocultarLabel?: boolean;
    /** HTML do editor; vazio quando não há texto. */
    valor: string;
    onChange: (html: string) => void;
    placeholder?: string;
    isRequired?: boolean;
    erro?: string;
    /** Texto de apoio abaixo do campo, quando não há erro. */
    hint?: string;
    className?: string;
    /**
     * Enquanto o texto é reescrito (EVT-190): a barra e o texto recuam, apagados e fora de foco, o rodapé some, e a
     * caixa não recebe clique nem foco. Até 20/12/2026 a caixa inteira recuava, borda junto; agora a borda fica nítida.
     * O texto de antes continua ali, só deixa de disputar a leitura com o aviso que vai por cima.
     */
    ocupado?: boolean;
    /**
     * Ocupada, se a barra e o texto recuam, apagados e fora de foco. Sem recuar, ficam nítidos e só deixam de receber
     * clique (os cartões da descrição do Criar evento, 22/12/2026, pedido do Victor: "quando tiver os cards, tire o blur
     * e esmaecimento"). Padrão: recuam, como sempre.
     */
    recuar?: boolean;
    /** O que fica por cima da caixa, dentro dela: o aviso do rascunho e o botão de refazer. */
    sobreACaixa?: ReactNode;
    /**
     * O modelo do que se espera ali, desenhado em cinza na caixa vazia (EVT-204). Dica, e nunca texto: ele some
     * na primeira letra e some de vez quando o `placeholder` de uma linha basta. A área de escrita ganha a altura
     * dele — a mesma cheia e vazia, senão a caixa encolheria embaixo de quem acabou de digitar.
     */
    modelo?: ReactNode;
    /** Ao montar, a caixa entra de apagada e fora de foco para nítida (texto novo chegando, EVT-190). */
    revelar?: boolean;
    /**
     * Ações dentro da caixa, no canto de baixo à direita, numa faixa só delas embaixo da área de texto (o aprimorar da
     * descrição, 20/12/2026). Na faixa, e não por cima do texto: não cobre a última linha nem a alça de redimensionar,
     * e não rola junto quando o texto passa dos 400 px.
     */
    rodape?: ReactNode;
    /** Escreve o texto alternativo de cada imagem que entra pela barra (o Criar evento usa o Claude da máquina). */
    descreverImagem?: (dataUrl: string) => Promise<string | null>;
}

export function DescricaoRica({
    label,
    ocultarLabel = false,
    valor,
    onChange,
    placeholder,
    isRequired,
    erro,
    hint,
    className,
    ocupado = false,
    recuar = true,
    sobreACaixa,
    modelo,
    revelar = false,
    rodape,
    descreverImagem,
}: DescricaoRicaProps) {
    // React 18 não tem a prop `inert`: vai por atributo. Bloqueia clique, foco e leitor de tela de uma vez.
    const caixaRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        caixaRef.current?.toggleAttribute("inert", ocupado);
    }, [ocupado]);
    return (
        <TextEditor.Root
            content={valor}
            onUpdate={({ editor }) => {
                const html = editor.getHTML();
                onChange(html === "<p></p>" ? "" : html);
            }}
            // Imagem redimensionável pelos cantos, mantendo a proporção (EVT-86). O editor do DS não expõe a
            // opção; ela é ligada antes de o editor montar, quando as visualizações dos nós ainda não existem.
            onBeforeCreate={({ editor }) => {
                // As opções são recalculadas a cada leitura (addOptions): troca a função, não o objeto.
                const imagem = editor.extensionManager.extensions.find((e) => e.name === "image");
                if (!imagem) return;
                const anteriores = imagem.options;
                imagem.config.addOptions = () => ({
                    ...anteriores,
                    resize: { enabled: true, alwaysPreserveAspectRatio: true, minWidth: 80, minHeight: 40, directions: ["top-left", "top-right", "bottom-left", "bottom-right"] },
                });
            }}
            // Com o modelo desenhado na caixa, a dica de uma linha sairia por baixo dele.
            placeholder={modelo ? "" : placeholder}
            className={cx("flex min-w-0 flex-1 flex-col gap-1.5", className)}
            inputClassName={cx(
                "min-h-40 resize-y rounded-none rounded-b-lg bg-transparent px-3.5 pt-2 pb-3 shadow-none ring-0 focus:ring-0",
                // A altura do modelo, cheia ou vazia: na altura de sempre ele aparecia pela metade, com barra de
                // rolagem numa caixa onde ainda não há o que rolar.
                // E fixa, não mínima (20/12/2026, pedido do Victor: "mantenha a altura constante do campo, não fique
                // variando quando entra no loading"): com `min-h-70` a caixa crescia com o texto até 400 px, e o texto
                // aprimorado, de outro tamanho, a fazia pular (de 489 para 369 px). Texto maior rola por dentro; a alça
                // ainda puxa até os 400 px. Era `modelo && "min-h-70"`.
                modelo && "h-70 min-h-70",
                // Só a área de texto tem teto, 400 px como no editor do Backstage local; passou disso, rola por dentro
                // e a barra de formatação fica parada em cima. Puxar a alça também para nos 400 px.
                "max-h-100 overflow-y-auto",
                // A seleção do DS é 10% da cor de marca, que neste tema é neutra e some no fundo. Fica a do navegador,
                // a mesma dos outros campos da página.
                "selection:bg-[color:Highlight] selection:text-[color:HighlightText]",
                // Parágrafo separado do seguinte por um respiro de 12 px; título de seção ("Para quem é") com mais
                // espaço antes, para abrir um bloco novo; itens de lista mais juntos.
                "[&>*+*]:mt-3 [&>*+h2]:mt-5 [&>*+h3]:mt-5 [&_li+li]:mt-1",
                // Mesmo visual do recorte do banner (Cropper do DS): contorno de 2 px em utility-brand-600 e alças
                // quadradas brancas de 12 px com borda de 2 px. Aparecem ao passar o mouse ou com a imagem selecionada.
                "[&_[data-resize-container]]:my-3 [&_[data-resize-wrapper]]:max-w-full [&_[data-resize-wrapper]_img]:h-auto! [&_[data-resize-wrapper]_img]:max-w-full",
                "[&_[data-resize-wrapper]]:outline-2 [&_[data-resize-wrapper]]:-outline-offset-2 [&_[data-resize-wrapper]]:outline-transparent [&_[data-resize-wrapper]]:transition-[outline-color] [&_[data-resize-wrapper]]:duration-100",
                "[&_[data-resize-container]:hover_[data-resize-wrapper]]:outline-utility-brand-600 [&_.ProseMirror-selectednode_[data-resize-wrapper]]:outline-utility-brand-600 [&_[data-resize-state=true]_[data-resize-wrapper]]:outline-utility-brand-600",
                "[&_[data-resize-handle]]:z-10 [&_[data-resize-handle]]:size-3 [&_[data-resize-handle]]:border-2 [&_[data-resize-handle]]:border-utility-brand-600 [&_[data-resize-handle]]:bg-white [&_[data-resize-handle]]:opacity-0 [&_[data-resize-handle]]:transition-opacity [&_[data-resize-handle]]:duration-100",
                "[&_[data-resize-container]:hover_[data-resize-handle]]:opacity-100 [&_.ProseMirror-selectednode_[data-resize-handle]]:opacity-100 [&_[data-resize-state=true]_[data-resize-handle]]:opacity-100",
                "[&_[data-resize-handle=top-left]]:-translate-1/2 [&_[data-resize-handle=top-left]]:cursor-nwse-resize [&_[data-resize-handle=bottom-right]]:translate-1/2 [&_[data-resize-handle=bottom-right]]:cursor-nwse-resize",
                "[&_[data-resize-handle=top-right]]:translate-x-1/2 [&_[data-resize-handle=top-right]]:-translate-y-1/2 [&_[data-resize-handle=top-right]]:cursor-nesw-resize [&_[data-resize-handle=bottom-left]]:-translate-x-1/2 [&_[data-resize-handle=bottom-left]]:translate-y-1/2 [&_[data-resize-handle=bottom-left]]:cursor-nesw-resize",
            )}
        >
            {/* Na linha da ficha da criação (EVT-222) o rótulo visível é o da linha; este fica para o leitor de tela. */}
            <TextEditor.Label isRequired={isRequired} className={ocultarLabel ? "sr-only" : undefined}>
                {label}
            </TextEditor.Label>
            {/* A revelação pega a caixa inteira, a barra junto; o rótulo fica de fora. */}
            <div className="relative isolate">
                <motion.div
                    initial={revelar ? { opacity: 0.3, filter: "blur(8px)" } : false}
                    animate={{ opacity: 1, filter: "blur(0px)" }}
                    // Devagar de propósito: a troca rápida passa despercebida. Um segundo é o tempo de notar o texto novo.
                    transition={{ duration: 1.1, ease: "easeOut" }}
                >
                    {/* Quem recua é o que está dentro: a barra e o texto recuam, e o rodapé some. A moldura (a borda e o
                        fundo) fica nítida (20/12/2026, pedido do Victor: "durante o aprimoramento, não esconda a borda"):
                        a caixa continua ali, e o aviso por cima diz o que está acontecendo. Era a caixa inteira:
                        `cx("transition-[opacity,filter] duration-500 ease-out", ocupado && "opacity-30 blur-[4px]")`. */}
                    <div ref={caixaRef}>
                        <div
                            className={cx(
                                "flex flex-col overflow-hidden rounded-lg bg-primary shadow-xs ring-1 ring-primary transition duration-100 ease-linear ring-inset focus-within:ring-2 focus-within:ring-brand",
                                erro && "ring-error_subtle focus-within:ring-error",
                            )}
                        >
                            <div className={cx("border-b border-secondary px-2 py-1.5", RECUO, ocupado && recuar && RECUADO)}>
                                <Barra descreverImagem={descreverImagem} />
                            </div>
                            {/* O modelo é desenhado por baixo do texto, com o mesmo respiro da primeira linha:
                                dica, e não conteúdo. Sem clique e fora do leitor de tela, como qualquer dica. */}
                            <div className={cx("relative", RECUO, ocupado && recuar && RECUADO)}>
                                {modelo && (!valor.trim() || valor.trim() === "<p></p>") && (
                                    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 px-3.5 pt-2 pb-3">
                                        {modelo}
                                    </div>
                                )}
                                <TextEditor.Content />
                            </div>
                            {/* O rodapé some enquanto o texto é reescrito (20/12/2026, pedido do Victor: "esconda o botão durante o
                                loading"), mas guarda o lugar: a caixa não muda de altura no meio do aviso. */}
                            {rodape && (
                                <div
                                    aria-hidden={ocupado || undefined}
                                    className={cx("flex flex-wrap items-center justify-end gap-x-3 gap-y-2 px-2.5 pb-2.5", RECUO, ocupado && "opacity-0")}
                                >
                                    {rodape}
                                </div>
                            )}
                        </div>
                    </div>
                </motion.div>
                {sobreACaixa}
            </div>
            {erro ? <p className="text-sm text-error-primary">{erro}</p> : hint ? <p className="text-sm text-tertiary">{hint}</p> : null}
        </TextEditor.Root>
    );
}
