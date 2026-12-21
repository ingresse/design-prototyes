import { LinkExternal01 } from "@untitledui/icons";
import { Button as AriaButton } from "react-aria-components";
import { Dialog, Modal, ModalOverlay, SlideoutMenu } from "@/components/application/slideout-menus/slideout-menu";
import { Button } from "@/components/base/buttons/button";
import { DesenhoDoMapa } from "./desenho-do-mapa";

/**
 * A escolha do mapa de assentos num slideout (21/12/2026, pedido do Victor: "slideout de mapa de assento para
 * seleção", com a referência do Backstage de hoje): as miniaturas dos mapas publicados da organização, com o ID e o
 * nome, e "Criar mapa" no topo, que abre Mapas numa aba nova. Tocar num mapa escolhe e fecha.
 */
export function SeletorDeMapas({
    aberto,
    mapas,
    escolhido,
    onEscolher,
    onFechar,
}: {
    aberto: boolean;
    mapas: { id: string; label: string }[];
    escolhido: string;
    onEscolher: (id: string) => void;
    onFechar: () => void;
}) {
    return (
        <ModalOverlay isOpen={aberto} onOpenChange={(v) => !v && onFechar()} isDismissable>
            <Modal className="max-w-[720px]">
                <Dialog aria-label="Selecione um mapa">
                    <SlideoutMenu.Header onClose={onFechar} className="flex items-center justify-between gap-3 pr-14 pb-5 md:pr-16">
                        <h2 className="text-lg font-semibold text-primary">Selecione um mapa</h2>
                        <Button size="sm" color="secondary" iconLeading={LinkExternal01} href="/backstage/ajustes/mapas" target="_blank" rel="noopener">
                            Criar mapa
                        </Button>
                    </SlideoutMenu.Header>
                    <SlideoutMenu.Content className="pb-6">
                        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                            {mapas.map((m) => (
                                <li key={m.id}>
                                    <AriaButton
                                        onPress={() => onEscolher(m.id)}
                                        className="group flex w-full cursor-pointer flex-col gap-2 text-left outline-hidden"
                                    >
                                        {({ isFocusVisible }) => (
                                            <>
                                                <span
                                                    className={
                                                        "block overflow-hidden rounded-xl bg-secondary p-2 ring-1 transition duration-100 ease-linear ring-inset group-hover:ring-2 group-hover:ring-brand " +
                                                        (m.id === escolhido ? "ring-2 ring-brand" : "ring-secondary") +
                                                        (isFocusVisible ? " outline-2 outline-offset-2 outline-focus-ring" : "")
                                                    }
                                                >
                                                    <DesenhoDoMapa mapaId={m.id} miniatura />
                                                </span>
                                                <span className="flex min-w-0 flex-col">
                                                    <span className="truncate text-sm text-tertiary">ID {m.id}</span>
                                                    <span className="truncate text-sm font-semibold text-primary">{m.label}</span>
                                                </span>
                                            </>
                                        )}
                                    </AriaButton>
                                </li>
                            ))}
                        </ul>
                    </SlideoutMenu.Content>
                </Dialog>
            </Modal>
        </ModalOverlay>
    );
}
