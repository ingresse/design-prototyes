import { Image01 } from "@untitledui/icons";
import { useArquivo } from "@/plataforma/materiais-de-divulgacao";
import type { ArquivoDeMaterial } from "@/plataforma";
import { cx } from "@/utils/cx";

/** Miniatura de uma peça (imagem ou vídeo), sem cortar nem alterar a arte. */
export function Peca({ arquivo, rotulo, className }: { arquivo: ArquivoDeMaterial; rotulo: string; className?: string }) {
    const url = useArquivo(arquivo);
    const caixa = cx("flex items-center justify-center overflow-hidden rounded-lg bg-secondary", className);
    if (url === undefined) return <span role="status" aria-label={`Carregando ${rotulo}`} className={cx(caixa, "animate-pulse motion-reduce:animate-none")} />;
    if (url === null)
        return (
            <span className={cx(caixa, "flex-col gap-1 p-2 text-center text-xs text-tertiary")}>
                <Image01 className="size-5 text-fg-quaternary" aria-hidden="true" />
                Arquivo não está neste navegador
            </span>
        );
    return (
        <span className={caixa}>
            {arquivo.tipo.startsWith("video/") ? (
                <video src={url} aria-label={rotulo} controls muted className="max-h-full max-w-full" />
            ) : (
                <img src={url} alt={rotulo} className="max-h-full max-w-full object-contain" />
            )}
        </span>
    );
}
