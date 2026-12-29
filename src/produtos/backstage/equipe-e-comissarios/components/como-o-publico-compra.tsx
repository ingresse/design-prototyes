import { toast } from "sonner";
import { Button } from "@/components/base/buttons/button";
import { Toggle } from "@/components/base/toggle/toggle";
import { salvar, useColecao } from "@/plataforma";
import { termosDoGrupo } from "@/plataforma/base-de-comissarios";
import { plural, type GrupoEquipe } from "../data/equipe";

/**
 * O que muda para quem compra (ECO-111): o link do comissário com o desconto do grupo e, se o produtor
 * ligar, a lista de comissários na página do evento, onde o comprador escolhe antes do ingresso.
 */
export function ComoOPublicoCompra({ eventoId, grupos, onTrocarProposta }: { eventoId: string; grupos: GrupoEquipe[]; onTrocarProposta: () => void }) {
    const evento = useColecao("eventos").find((e) => e.id === eventoId);
    // Só entra na lista quem está ativo e vende pelo link.
    const vendendo = grupos.filter((g) => g.ativo && g.canais.link?.ligado);
    const comDesconto = vendendo.filter((g) => !!termosDoGrupo(g).condicoes.desconto).length;
    const listados = !!evento?.listarComissarios;

    const mudar = (ligar: boolean, desfazendo = false) => {
        if (!evento) return;
        void salvar("eventos", { ...evento, listarComissarios: ligar });
        toast.success(
            ligar ? "Lista de comissários ligada." : "Lista de comissários desligada.",
            desfazendo ? undefined : { action: { label: "Desfazer", onClick: () => mudar(!ligar, true) } },
        );
    };

    return (
        <section aria-labelledby="como-o-publico-compra" className="flex flex-col rounded-xl bg-primary ring-1 ring-secondary ring-inset">
            <h2 id="como-o-publico-compra" className="px-5 pt-4 text-md font-semibold text-primary md:px-6">
                Como o público compra
            </h2>
            <div className="flex flex-col divide-y divide-secondary">
                <div className="flex flex-col items-start gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between md:px-6">
                    <div className="flex flex-col gap-0.5">
                        <p className="text-sm font-medium text-secondary">Link do comissário, com o desconto do grupo</p>
                        <p className="text-sm text-tertiary">
                            Quem compra pelo link já vê o desconto.{" "}
                            {vendendo.length === 0
                                ? "Nenhum comissário está vendendo pelo link."
                                : `${comDesconto} de ${plural(vendendo.length, "comissário dá", "comissários dão")} desconto.`}
                        </p>
                    </div>
                    <Button size="sm" color="secondary" onClick={onTrocarProposta}>
                        Trocar proposta
                    </Button>
                </div>
                <div className="px-5 py-4 md:px-6">
                    <Toggle
                        size="sm"
                        // O Toggle tem a largura do texto; aqui a dica é longa e precisa quebrar.
                        className="w-full [&>div]:shrink-0 [&>div:last-child]:min-w-0 [&>div:last-child]:shrink"
                        isSelected={listados}
                        isDisabled={!evento}
                        onChange={(v) => mudar(v)}
                        label="Listar comissários na página do evento"
                        hint={
                            listados
                                ? "Antes dos ingressos, o comprador pode escolher um comissário e vê os ingressos e o desconto dele. Quem chega por um link não precisa escolher."
                                : "Desligado: a venda só conta para um comissário quando o comprador usa o link ou o código dele."
                        }
                    />
                </div>
            </div>
        </section>
    );
}
