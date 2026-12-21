import { useState } from "react";
import { Edit05 } from "@untitledui/icons";
import { Dialog, Modal, ModalOverlay, SlideoutMenu } from "@/components/application/slideout-menus/slideout-menu";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Toggle } from "@/components/base/toggle/toggle";
import { setoresDoMapa } from "../data/setores-do-mapa";
import { DesenhoDoMapa } from "./desenho-do-mapa";
import { Surgir } from "./movimento";

/**
 * O mapa de assentos por sessão (21/12/2026, pedido do Victor: "mapa de assento marcado por sessão, onde posso
 * editar o mapa para bloquear setores em sessões específicas"). Com um mapa de assentos escolhido e o evento em
 * sessões, uma caixa diz se o mesmo mapa vale em todas, marcada de saída: é o caso comum. Desmarcada, cada sessão
 * ganha o seu "Editar mapa", um botão terciário com ícone, que abre o mapa num slideout: toca-se no setor e ele fica
 * bloqueado ou liberado só naquela sessão.
 *
 * `bloqueios` guarda, por sessão (o início "AAAA-MM-DDTHH:MM"), os setores fora de venda.
 */
export function MapaPorSessao({
    mapaId,
    nomeDoMapa,
    sessoes,
    mesmoMapa,
    onMesmoMapa,
    bloqueios,
    onBloqueios,
}: {
    mapaId: string;
    nomeDoMapa: string;
    sessoes: string[];
    mesmoMapa: boolean;
    onMesmoMapa: (v: boolean) => void;
    bloqueios: Record<string, string[]>;
    onBloqueios: (v: Record<string, string[]>) => void;
}) {
    const [editando, setEditando] = useState<string | null>(null);
    const [rascunho, setRascunho] = useState<string[]>([]);
    const [setorAtual, setSetorAtual] = useState<string | null>(null);
    const setores = setoresDoMapa(mapaId);
    const abrir = (s: string) => {
        setRascunho(bloqueios[s] ?? []);
        setSetorAtual(null);
        setEditando(s);
    };

    return (
        <div className="flex flex-col">
            <Checkbox size="sm" label="Usar o mesmo mapa em todas as sessões" isSelected={mesmoMapa} onChange={onMesmoMapa} />
            <Surgir visivel={!mesmoMapa} gap={12}>
                <ul className="flex flex-col" aria-label="Mapa de cada sessão">
                    {sessoes.map((s) => {
                        const n = (bloqueios[s] ?? []).length;
                        return (
                            <li key={s} className="flex min-h-11 items-center gap-3">
                                <span className="min-w-0 flex-1 text-sm font-medium text-secondary">{sessaoPorExtenso(s)}</span>
                                <span className="text-sm text-tertiary">{n === 0 ? "Todos os setores" : `${n} ${n === 1 ? "setor bloqueado" : "setores bloqueados"}`}</span>
                                <Button size="sm" color="tertiary" iconLeading={Edit05} aria-label={`Editar mapa da sessão de ${sessaoPorExtenso(s)}`} onClick={() => abrir(s)}>
                                    Editar mapa
                                </Button>
                            </li>
                        );
                    })}
                </ul>
            </Surgir>

            {/* O editor do mapa da sessão num slideout (21/12/2026, pedido do Victor: "só abrir um slideout com a edição
                também, onde eu clico no setor e posso definir como bloqueado ou não para a sessão"). Antes era um modal
                com a lista de setores em interruptores. */}
            <ModalOverlay isOpen={editando !== null} onOpenChange={(aberto) => !aberto && setEditando(null)} isDismissable>
                <Modal className="max-w-[760px]">
                    <Dialog aria-labelledby="titulo-mapa-da-sessao">
                        <SlideoutMenu.Header onClose={() => setEditando(null)} className="flex flex-col gap-1 pr-14 pb-5 md:pr-16">
                            <h2 id="titulo-mapa-da-sessao" className="text-lg font-semibold text-primary">
                                Mapa da sessão
                            </h2>
                            <p className="text-sm text-tertiary">{editando && `${sessaoPorExtenso(editando)}, no mapa ${nomeDoMapa}. Toque num setor para bloquear ou liberar nesta sessão.`}</p>
                        </SlideoutMenu.Header>
                        <SlideoutMenu.Content className="pb-6">
                            <div className="rounded-xl bg-secondary p-3">
                                <DesenhoDoMapa mapaId={mapaId} bloqueados={rascunho} selecionado={setorAtual} onSelecionar={setSetorAtual} />
                            </div>
                            {(() => {
                                const setor = setores.find((x) => x.id === setorAtual);
                                if (!setor) return <p className="text-sm text-tertiary">Nenhum setor escolhido.</p>;
                                const bloqueado = rascunho.includes(setor.id);
                                return (
                                    <div className="flex items-center justify-between gap-4">
                                        <div className="flex min-w-0 flex-col">
                                            <span className="text-md font-semibold text-primary">{setor.nome}</span>
                                            <span className="text-sm text-tertiary">{setor.assentos.toLocaleString("pt-BR")} lugares</span>
                                        </div>
                                        <Toggle
                                            size="sm"
                                            label="Bloqueado nesta sessão"
                                            isSelected={bloqueado}
                                            onChange={(v) => setRascunho((r) => (v ? [...r, setor.id] : r.filter((id) => id !== setor.id)))}
                                        />
                                    </div>
                                );
                            })()}
                            {rascunho.length > 0 && (
                                <p className="text-sm text-secondary">
                                    {rascunho.length === 1 ? "1 setor bloqueado" : `${rascunho.length} setores bloqueados`}:{" "}
                                    {setores.filter((x) => rascunho.includes(x.id)).map((x) => x.nome).join(", ")}.
                                </p>
                            )}
                        </SlideoutMenu.Content>
                        <SlideoutMenu.Footer className="mt-auto flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                            <Button color="secondary" size="md" onClick={() => setEditando(null)}>
                                Cancelar
                            </Button>
                            <Button
                                color="primary"
                                size="md"
                                onClick={() => {
                                    if (editando) onBloqueios({ ...bloqueios, [editando]: rascunho });
                                    setEditando(null);
                                }}
                            >
                                Salvar mapa da sessão
                            </Button>
                        </SlideoutMenu.Footer>
                    </Dialog>
                </Modal>
            </ModalOverlay>
        </div>
    );
}

/** "sáb., 20 de mar., às 22:00". */
function sessaoPorExtenso(s: string) {
    const d = new Date(`${s.slice(0, 10)}T12:00`);
    const dia = new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "numeric", month: "short" }).format(d);
    return `${dia.charAt(0).toUpperCase()}${dia.slice(1)}, às ${s.slice(11, 16)}`;
}
