import { Copy01, Edit01, Trash01 } from "@untitledui/icons";
import { Dropdown } from "@/components/base/dropdown/dropdown";

/**
 * v0.98/v0.99 (SCE-396, SCE-398): ações de um item de lista num menu "⋮" (Editar, Duplicar, Excluir em vermelho),
 * no modelo do menu de cupons do AWA. Um desenho só para modalidades, categorias, perguntas e aberturas (UI-DS-003).
 */
export function MenuDeAcoes({ nome, onEditar, onDuplicar, onExcluir }: { nome: string; onEditar?: () => void; onDuplicar?: () => void; onExcluir: () => void }) {
    return (
        <Dropdown.Root>
            <Dropdown.DotsButton aria-label={`Ações de ${nome}`} />
            <Dropdown.Popover className="w-44" placement="bottom end">
                <Dropdown.Menu aria-label={`Ações de ${nome}`} onAction={(k) => (k === "editar" ? onEditar?.() : k === "duplicar" ? onDuplicar?.() : onExcluir())}>
                    {onEditar ? <Dropdown.Item id="editar" icon={Edit01} label="Editar" /> : null}
                    {onDuplicar ? <Dropdown.Item id="duplicar" icon={Copy01} label="Duplicar" /> : null}
                    <Dropdown.Item id="excluir" icon={Trash01} label="Excluir" className="[&_*]:!text-error-primary" />
                </Dropdown.Menu>
            </Dropdown.Popover>
        </Dropdown.Root>
    );
}
