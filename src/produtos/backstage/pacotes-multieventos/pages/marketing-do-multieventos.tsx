import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { salvarPixelDoMultieventos } from "@/plataforma";
import { CabecalhoDaPagina } from "../../components/cabecalho-da-pagina";
import { MolduraDoMultieventos } from "../components/moldura-do-multieventos";
import { useMultieventosDaRota } from "../data/plataforma";

/* Marketing do pacote multieventos (PMV-62): o pixel que registra visitas e compras de pacotes. */

const T = {
    titulo: "Marketing",
    subtitulo: "Acompanhe visitas e compras dos pacotes nas suas ferramentas de anúncio.",
    pixel: "ID do pixel (opcional)",
    placeholder: "Ex.: 123456789012345",
    dica: "Meta, Google ou TikTok. Registra visitas e compras de pacotes.",
    erro: "O ID tem só números (10 a 20 dígitos).",
    salvar: "Salvar",
    salvo: "Pixel salvo",
};

export function MarketingDoMultieventos() {
    const { multieventos: m } = useMultieventosDaRota();
    const [pixel, setPixel] = useState(m?.pixel ?? "");
    const [tentou, setTentou] = useState(false);
    if (!m) return null;
    const valido = !pixel.trim() || /^\d{10,20}$/.test(pixel.trim());

    return (
        <MolduraDoMultieventos multieventos={m} atual="marketing">
            <CabecalhoDaPagina titulo={T.titulo} subtitulo={T.subtitulo} />
            <section className="flex max-w-xl flex-col gap-4 rounded-2xl bg-primary p-5 ring-1 ring-secondary md:p-6">
                <Input label={T.pixel} placeholder={T.placeholder} inputMode="numeric" value={pixel} onChange={setPixel} isInvalid={tentou && !valido} hint={tentou && !valido ? T.erro : T.dica} />
                <div>
                    <Button
                        onClick={() => {
                            setTentou(true);
                            if (!valido) return;
                            salvarPixelDoMultieventos(m.id, pixel.trim());
                            toast.success(T.salvo);
                        }}
                    >
                        {T.salvar}
                    </Button>
                </div>
            </section>
        </MolduraDoMultieventos>
    );
}
