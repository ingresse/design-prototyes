import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { Power01 } from "@untitledui/icons";
import { aberturasDoPacote, duplicarPacote, ligarPacote, lerPacotesMultieventos, situacaoDoPacote, type PacoteDoMultieventos } from "@/plataforma";
import { ModalDeConfirmacao } from "../../components/modal-de-confirmacao";
import { rotaDoPacote } from "../data/plataforma";

/*
 * Ligar, desligar e duplicar um pacote (PMV-05, PMV-06). Desligar sempre pergunta antes, dizendo
 * de quais aberturas ele sai; ligar avisa se ele já vende ou o que falta; duplicar abre a cópia,
 * desligada e fora das aberturas, para editar.
 */

const T = {
    titulo: (nome: string) => `Desligar "${nome}"?`,
    descricao: (aberturas: string[]) =>
        `O pacote para de vender na hora${aberturas.length ? `, inclusive ${aberturas.length === 1 ? "na abertura" : "nas aberturas"} ${aberturas.join(", ")}` : ""}. Quem já comprou continua com os ingressos. Você pode ligar de novo depois.`,
    confirmar: "Desligar",
    cancelar: "Voltar",
    desligado: "Pacote desligado",
    desligadoDica: "Ele parou de vender em todas as aberturas.",
    ligado: "Pacote ligado",
    vendendo: "Ele já está vendendo.",
    duplicado: "Pacote duplicado",
    duplicadoDica: "A cópia está desligada e fora das aberturas. Ajuste nome e quantidade e salve.",
};

export function useAcoesDoPacote() {
    const navegar = useNavigate();
    const [desligando, setDesligando] = useState<PacoteDoMultieventos | null>(null);

    const ligar = (p: PacoteDoMultieventos) => {
        ligarPacote(p.id, true);
        const E = lerPacotesMultieventos();
        const s = situacaoDoPacote(E, E.pacotes.find((x) => x.id === p.id)!);
        if (s.id === "a-venda") toast.success(T.ligado, { description: T.vendendo });
        else toast.warning(T.ligado, { description: s.motivo });
    };

    const duplicar = (p: PacoteDoMultieventos) => {
        const copia = duplicarPacote(p.id);
        if (!copia) return;
        toast.success(T.duplicado, { description: T.duplicadoDica });
        navegar(`${rotaDoPacote(copia.multieventosId, copia.id)}/editar`);
    };

    const aberturas = desligando ? aberturasDoPacote(lerPacotesMultieventos(), desligando).map((x) => x.abertura.nome) : [];
    const modal = (
        <ModalDeConfirmacao
            aberto={!!desligando}
            titulo={desligando ? T.titulo(desligando.nome) : ""}
            descricao={T.descricao(aberturas)}
            confirmar={T.confirmar}
            cancelar={T.cancelar}
            destrutiva
            icone={Power01}
            onConfirmar={() => {
                if (desligando) ligarPacote(desligando.id, false);
                setDesligando(null);
                toast.success(T.desligado, { description: T.desligadoDica });
            }}
            onFechar={() => setDesligando(null)}
        />
    );

    return { pedirParaDesligar: setDesligando, ligar, duplicar, modal };
}
