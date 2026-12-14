import { localDoMultieventos, primeiroJogo, ultimoJogo, type PacoteMultieventos } from "@/plataforma";
import posterTaca from "@/assets/gremio-poster-taca.jpeg";
import posterTour from "@/assets/gremio-poster-tour.jpeg";
import { cx } from "@/utils/cx";

/** Banners de exemplo dos pacotes multieventos que já vêm no protótipo (imagens do Grêmio). */
const BANNERS_DE_EXEMPLO: Record<string, string> = {
    "banner-brasileirao-2027.jpg": posterTaca,
    "banner-estadual-2027.jpg": posterTour,
};

/** Imagem da capa: o banner enviado no upload; sem banner, a capa é gerada. */
export const imagemDoBanner = (m?: Pick<PacoteMultieventos, "banner" | "bannerImagem">) => m?.bannerImagem ?? (m?.banner ? BANNERS_DE_EXEMPLO[m.banner] : undefined);

/*
 * Capa do pacote multieventos: o banner do upload, quando há. Sem banner, capa gerada: "Pacotes", o nome, quantos
 * jogos, do primeiro ao último jogo e o local, sobre um degradê dos tokens de fundo. O texto usa os
 * tokens de texto do tema: no Backstage escuro, `text-white` virava preto sobre o cinza (contraste
 * de 1,1:1). Encerrado fica mais apagado.
 */

const FUNDOS = ["from-(--color-bg-quaternary) to-(--color-bg-secondary)", "from-(--color-bg-tertiary) to-(--color-bg-primary)", "from-(--color-bg-quaternary) to-(--color-bg-primary)"];
const ddmm = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

export function PosterDoMultieventos({ multieventos, indice = 0, encerrado = false, className }: { multieventos?: PacoteMultieventos; indice?: number; encerrado?: boolean; className?: string }) {
    const primeiro = multieventos && primeiroJogo(multieventos);
    const ultimo = multieventos && ultimoJogo(multieventos);
    const imagem = imagemDoBanner(multieventos);
    if (imagem)
        return <img src={imagem} alt="" aria-hidden="true" className={cx("size-full object-cover", encerrado && "opacity-60 grayscale", className)} />;
    return (
        <div
            aria-hidden="true"
            className={cx(
                "flex size-full flex-col justify-between bg-linear-to-br p-4",
                encerrado ? "from-(--color-bg-tertiary) to-(--color-bg-secondary) text-tertiary" : cx(FUNDOS[indice % FUNDOS.length], "text-primary"),
                className,
            )}
        >
            <span className="text-xs font-semibold tracking-widest text-secondary">PACOTES</span>
            <div className="flex flex-col gap-1">
                <span className="line-clamp-3 text-xl leading-tight font-bold">{multieventos?.nome || "Novo pacote multieventos"}</span>
                {multieventos && <span className="text-sm text-secondary">{multieventos.jogos.length} jogos</span>}
                {primeiro && ultimo && (
                    <span className="text-sm font-semibold tabular-nums">
                        {ddmm(primeiro.data)} a {ddmm(ultimo.data)}
                    </span>
                )}
            </div>
            <span className="text-xs text-secondary">{multieventos ? (localDoMultieventos(multieventos) ?? "") : ""}</span>
        </div>
    );
}
