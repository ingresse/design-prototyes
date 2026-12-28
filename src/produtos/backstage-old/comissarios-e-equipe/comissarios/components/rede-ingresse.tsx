import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { TextArea } from "@/components/base/textarea/textarea";
import { lerDoc, salvar } from "@/plataforma";
import { CascaDoModalDeMembros } from "../../components/CriarMembroModal";

/* ------------------------------------------------------------------ */
/*  "Buscar comissários na Ingresse" (BAS-90): fake door. A busca não  */
/*  existe; o que se mede é o clique, o interesse e o comentário.      */
/* ------------------------------------------------------------------ */

const gravar = (orgId: string, mudar: (r: { cliques: number; respostas: { data: string; interesse: boolean; comentario?: string }[] }) => void) => {
    const doc = lerDoc("organizacoes", orgId);
    if (!doc) return;
    const rede = { cliques: doc.redeIngresse?.cliques ?? 0, respostas: [...(doc.redeIngresse?.respostas ?? [])] };
    mudar(rede);
    void salvar("organizacoes", { ...doc, redeIngresse: rede });
};

export function ModalDaRedeIngresse({ orgId, onFechar }: { orgId: string; onFechar: () => void }) {
    const [interesse, setInteresse] = useState(false);
    const [comentario, setComentario] = useState("");

    // Cada abertura conta um clique.
    useEffect(() => gravar(orgId, (r) => void r.cliques++), [orgId]);

    const enviar = () => {
        gravar(orgId, (r) => void r.respostas.push({ data: new Date().toISOString(), interesse, comentario: comentario.trim() || undefined }));
        toast.success("Resposta registrada. Obrigado por ajudar a decidir.");
        onFechar();
    };

    return (
        <CascaDoModalDeMembros
            isOpen
            titulo="Esta busca ainda não existe"
            alterado={false}
            onFechar={onFechar}
            largura="sm:max-w-[560px]"
            rodape={(fechar) => (
                <>
                    <Button size="lg" color="secondary" onClick={fechar}>
                        Agora não
                    </Button>
                    <Button size="lg" isDisabled={!interesse && !comentario.trim()} onClick={enviar}>
                        Enviar resposta
                    </Button>
                </>
            )}
        >
            <p className="text-sm text-secondary">
                Este é um experimento: queremos saber se vale criar uma rede de comissários de toda a Ingresse, para você encontrar gente para vender além da sua base. Nada muda nos seus eventos por enquanto.
            </p>
            <Checkbox label="Tenho interesse nessa rede" hint="A resposta fica registrada em nome da sua organização." isSelected={interesse} onChange={setInteresse} />
            <TextArea label="Comentário (opcional)" placeholder="O que você buscaria nessa rede? O que te preocupa?" rows={4} value={comentario} onChange={setComentario} />
        </CascaDoModalDeMembros>
    );
}
