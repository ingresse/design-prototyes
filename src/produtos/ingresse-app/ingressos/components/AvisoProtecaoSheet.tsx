import { ShieldTick } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { FeaturedIcon } from "@/components/foundations/featured-icon/featured-icon";
import { BottomSheet } from "../../components/BottomSheet";

/** Copy do agente de Writing (ux-copy), 17/12/2026. */
const TXT = {
    titulo: "Transferir este ingresso com Bolso Protegido?",
    descricao: "Este ingresso tem um seguro de celular no seu nome. Ao concluir a transferência, o seguro deste ingresso é cancelado e o valor pago é reembolsado. Quem receber pode contratar a própria proteção.",
    continuar: "Transferir mesmo assim",
    voltar: "Manter ingresso",
};

/**
 * Aviso antes de transferir um ingresso com Bolso Protegido ativo: a proteção é deste ingresso e não
 * vai junto. Informativo (ícone neutro, CTA primário padrão), não alarmista. Abrir ou fechar não
 * cancela nada: o cancelamento acontece só quando a transferência é concluída.
 */
export function AvisoProtecaoSheet({ isOpen, onVoltar, onContinuar }: { isOpen: boolean; onVoltar: () => void; onContinuar: () => void }) {
    return (
        <BottomSheet isOpen={isOpen} onClose={onVoltar}>
            <div className="flex flex-col">
                <FeaturedIcon icon={ShieldTick} color="gray" theme="modern" size="lg" />
                <h2 className="mt-4 text-lg font-bold text-primary">{TXT.titulo}</h2>
                <p className="mt-1 text-sm leading-relaxed text-tertiary">{TXT.descricao}</p>
                <div className="mt-6 flex flex-col gap-3">
                    <Button size="lg" className="w-full" onClick={onContinuar}>
                        {TXT.continuar}
                    </Button>
                    <Button size="lg" color="secondary" className="w-full" onClick={onVoltar}>
                        {TXT.voltar}
                    </Button>
                </div>
            </div>
        </BottomSheet>
    );
}
