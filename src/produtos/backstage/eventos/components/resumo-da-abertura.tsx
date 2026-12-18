import { ChevronUp, MarkerPin01 } from "@untitledui/icons";
import { cx } from "@/utils/cx";
import { tipoDeEvento } from "./tipo-de-evento";

/*
 * O resumo da abertura (EVT-213, pedido do Victor em 18/12/2026): rolando a tela, os campos da primeira parte
 * (nome, programa de membros, endereço e tipo de evento) encolhem numa faixa grudada no alto, já respondidos;
 * voltando ao topo, eles abrem de novo no lugar. A faixa não ocupa espaço no fluxo (mora dentro de um bloco de
 * altura zero): aparecer e sumir não pode empurrar a página enquanto a pessoa rola.
 *
 * Tudo segue `--abertura-p`, que a página escreve conforme o título voa até aqui (0 no lugar dele, 1 na faixa).
 * O fundo da faixa se forma na segunda metade do voo; o nome dela só aparece no fim, no lugar e no tamanho em
 * que o título chega, e assume no lugar dele; depois o tipo, o local e os programas entram, um de cada vez,
 * deslizando de onde o nome está.
 */

/** Opacidade que vai de 0 a 1 entre dois pontos do voo. */
const entre = (de: number, ate: number) => `calc((var(--abertura-p, 0) - ${de}) / ${ate - de})`;
/** O deslize de quem entra depois do nome: vem 12 px da esquerda e assenta quando o voo termina. */
const deslize = (de: number, ate: number) => ({
    opacity: entre(de, ate),
    transform: `translateX(calc((1 - min(1, max(0, ${entre(de, ate)}))) * -12px))`,
});

interface ResumoDaAberturaProps {
    visivel: boolean;
    nome: string;
    tipo: string | null;
    local: string;
    programa: string;
    /** Largura da coluna do pôster (medida CSS), para a faixa parar antes dela e não cobrir a capa. */
    larguraDoPoster: string | null;
    onVoltar: () => void;
}

export function ResumoDaAbertura({ visivel, nome, tipo, local, programa, larguraDoPoster, onVoltar }: ResumoDaAberturaProps) {
    const escolhido = tipo ? tipoDeEvento(tipo) : undefined;
    const Icone = escolhido?.icone;
    return (
        <div className="pointer-events-none sticky top-[var(--bs-header-offset,0px)] z-30 -mb-8 h-0">
            <div
                className={cx("absolute inset-x-0 top-2", !visivel && "pointer-events-none")}
                aria-hidden={!visivel}
                style={{
                    // A faixa mede a coluna do formulário: a do pôster fica livre, e a capa não some atrás dela.
                    maxWidth: larguraDoPoster ? `calc(100% - (${larguraDoPoster}) - 2.25rem)` : undefined,
                }}
            >
                <button
                    type="button"
                    onClick={onVoltar}
                    aria-label="Voltar para o começo do formulário"
                    className="relative flex w-full items-center gap-4 rounded-xl px-4 py-3 text-left outline-hidden focus-visible:ring-2 focus-visible:ring-brand"
                >
                    {/* O fundo se forma por baixo, na segunda metade do voo. */}
                    <span
                        aria-hidden="true"
                        className="absolute inset-0 rounded-xl bg-primary/85 shadow-xs ring-1 ring-secondary backdrop-blur-md"
                        style={{ opacity: entre(0.45, 0.9) }}
                    />
                    {/* O nome assume quando o título chega: mesmo lugar, mesmo tamanho. */}
                    <span className="relative min-w-0 shrink truncate text-md font-semibold text-primary" style={{ opacity: entre(0.8, 1) }}>
                        {nome.trim() || "Evento sem nome"}
                    </span>
                    {escolhido && Icone && (
                        <span className="relative flex shrink-0 items-center gap-1.5 text-sm text-tertiary" style={deslize(0.84, 1)}>
                            <Icone className="size-4 text-fg-quaternary" aria-hidden="true" />
                            {escolhido.titulo}
                        </span>
                    )}
                    {local && (
                        <span className="relative hidden min-w-0 shrink items-center gap-1.5 truncate text-sm text-tertiary md:flex" style={deslize(0.88, 1)}>
                            <MarkerPin01 className="size-4 shrink-0 text-fg-quaternary" aria-hidden="true" />
                            <span className="truncate">{local}</span>
                        </span>
                    )}
                    {programa && (
                        <span className="relative hidden shrink-0 truncate text-sm text-tertiary lg:block" style={deslize(0.92, 1)}>
                            {programa}
                        </span>
                    )}
                    <ChevronUp className="relative ml-auto size-4 shrink-0 text-fg-quaternary" style={{ opacity: entre(0.9, 1) }} aria-hidden="true" />
                </button>
            </div>
        </div>
    );
}
