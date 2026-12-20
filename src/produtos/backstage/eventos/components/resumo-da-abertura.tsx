import { Calendar, MarkerPin01, Users01 } from "@untitledui/icons";
import { tipoDeEvento } from "./tipo-de-evento";

/*
 * O resumo da abertura (EVT-213, mockup do Victor em 18/12/2026): rolada a primeira dobra, a abertura inteira
 * (nome, programa de membros, endereço e tipo de evento) se recolhe neste cartão, no alto da página e no fluxo
 * dela, e o Quando vem logo embaixo. O nome em destaque e, uma por linha, o tipo, o local e os programas, como
 * o cartão de evento do Backstage. Clicar no cartão, ou rolar para cima no topo da página, abre a abertura de
 * novo.
 *
 * Cada peça tem um `view-transition-name` com o mesmo nome da peça de lá (o nome, o título do tipo escolhido, o
 * local e os programas): a página troca as duas telas dentro de `document.startViewTransition`, e o navegador
 * leva cada uma do lugar e do tamanho de lá para o daqui, e de volta.
 */

interface ResumoDaAberturaProps {
    nome: string;
    /** O tipo de evento (`dia`, `continuo`, `sessoes`), ou nada no futebol, que não pergunta. */
    tipo: string | null;
    local: string;
    programa: string;
    onAbrir: () => void;
}

export function ResumoDaAbertura({ nome, tipo, local, programa, onAbrir }: ResumoDaAberturaProps) {
    const escolhido = tipo ? tipoDeEvento(tipo) : undefined;
    return (
        <button
            type="button"
            onClick={onAbrir}
            aria-label={`${nome.trim() || "Evento sem nome"}. Editar nome, local e tipo do evento`}
            className="flex w-full flex-col items-start gap-1.5 rounded-2xl bg-primary p-5 text-left ring-1 ring-secondary outline-hidden transition duration-150 ease-out hover:bg-primary_hover focus-visible:ring-2 focus-visible:ring-brand md:px-6"
            // O fundo do cartão não tem nome próprio na troca: com nome, o Chrome pintava o fundo por cima do nome e do
            // tipo enquanto eles viajavam (visto quadro a quadro em 20/12/2026). Ele entra e sai com o resto da página.
            // style={{ viewTransitionName: "abertura-cartao" }}
        >
            <span className="text-md font-semibold text-primary" style={{ viewTransitionName: "abertura-nome" }}>
                {nome.trim() || "Evento sem nome"}
            </span>
            {escolhido && (
                <span className="flex items-center gap-2 text-sm text-tertiary">
                    <Calendar className="size-4 shrink-0 text-fg-quaternary" aria-hidden="true" />
                    <span style={{ viewTransitionName: "abertura-tipo" }}>{escolhido.titulo}</span>
                </span>
            )}
            {local && (
                <span className="flex min-w-0 items-center gap-2 text-sm text-tertiary" style={{ viewTransitionName: "abertura-local" }}>
                    <MarkerPin01 className="size-4 shrink-0 text-fg-quaternary" aria-hidden="true" />
                    <span className="truncate">{local}</span>
                </span>
            )}
            {programa && (
                <span className="flex min-w-0 items-center gap-2 text-sm text-tertiary" style={{ viewTransitionName: "abertura-programa" }}>
                    <Users01 className="size-4 shrink-0 text-fg-quaternary" aria-hidden="true" />
                    <span className="truncate">{programa}</span>
                </span>
            )}
        </button>
    );
}

/*
 * A primeira versão do mesmo dia, substituída pelo cartão no fluxo do mockup: uma faixa grudada no topo, que o
 * título encolhendo com a rolagem alcançava. Fica comentada enquanto a decisão não fecha.
 */
// import { ChevronUp, MarkerPin01 } from "@untitledui/icons";
// import { cx } from "@/utils/cx";
// import { tipoDeEvento } from "./tipo-de-evento";
//
// /*
//  * O resumo da abertura (EVT-213, pedido do Victor em 18/12/2026): rolando a tela, os campos da primeira parte
//  * (nome, programa de membros, endereço e tipo de evento) encolhem numa faixa grudada no alto, já respondidos;
//  * voltando ao topo, eles abrem de novo no lugar. A faixa não ocupa espaço no fluxo (mora dentro de um bloco de
//  * altura zero): aparecer e sumir não pode empurrar a página enquanto a pessoa rola.
//  *
//  * Tudo segue `--abertura-p`, que a página escreve conforme o título voa até aqui (0 no lugar dele, 1 na faixa).
//  * O fundo da faixa se forma na segunda metade do voo; o nome dela só aparece no fim, no lugar e no tamanho em
//  * que o título chega, e assume no lugar dele; depois o tipo, o local e os programas entram, um de cada vez,
//  * deslizando de onde o nome está.
//  */
//
// /** Opacidade que vai de 0 a 1 entre dois pontos do voo. */
// const entre = (de: number, ate: number) => `calc((var(--abertura-p, 0) - ${de}) / ${ate - de})`;
// /** O deslize de quem entra depois do nome: vem 12 px da esquerda e assenta quando o voo termina. */
// const deslize = (de: number, ate: number) => ({
//     opacity: entre(de, ate),
//     transform: `translateX(calc((1 - min(1, max(0, ${entre(de, ate)}))) * -12px))`,
// });
//
// interface ResumoDaAberturaProps {
//     visivel: boolean;
//     nome: string;
//     tipo: string | null;
//     local: string;
//     programa: string;
//     /** Largura da coluna do pôster (medida CSS), para a faixa parar antes dela e não cobrir a capa. */
//     larguraDoPoster: string | null;
//     onVoltar: () => void;
// }
//
// export function ResumoDaAbertura({ visivel, nome, tipo, local, programa, larguraDoPoster, onVoltar }: ResumoDaAberturaProps) {
//     const escolhido = tipo ? tipoDeEvento(tipo) : undefined;
//     const Icone = escolhido?.icone;
//     return (
//         <div className="pointer-events-none sticky top-[var(--bs-header-offset,0px)] z-30 -mb-8 h-0">
//             <div
//                 className={cx("absolute inset-x-0 top-2", !visivel && "pointer-events-none")}
//                 aria-hidden={!visivel}
//                 style={{
//                     // A faixa mede a coluna do formulário: a do pôster fica livre, e a capa não some atrás dela.
//                     maxWidth: larguraDoPoster ? `calc(100% - (${larguraDoPoster}) - 2.25rem)` : undefined,
//                 }}
//             >
//                 <button
//                     type="button"
//                     onClick={onVoltar}
//                     aria-label="Voltar para o começo do formulário"
//                     className="relative flex w-full items-center gap-4 rounded-xl px-4 py-3 text-left outline-hidden focus-visible:ring-2 focus-visible:ring-brand"
//                 >
//                     {/* O fundo se forma por baixo, na segunda metade do voo. */}
//                     <span
//                         aria-hidden="true"
//                         className="absolute inset-0 rounded-xl bg-primary/85 shadow-xs ring-1 ring-secondary backdrop-blur-md"
//                         style={{ opacity: entre(0.45, 0.9) }}
//                     />
//                     {/* O nome assume quando o título chega: mesmo lugar, mesmo tamanho. */}
//                     <span className="relative min-w-0 shrink truncate text-md font-semibold text-primary" style={{ opacity: entre(0.8, 1) }}>
//                         {nome.trim() || "Evento sem nome"}
//                     </span>
//                     {escolhido && Icone && (
//                         <span className="relative flex shrink-0 items-center gap-1.5 text-sm text-tertiary" style={deslize(0.84, 1)}>
//                             <Icone className="size-4 text-fg-quaternary" aria-hidden="true" />
//                             {escolhido.titulo}
//                         </span>
//                     )}
//                     {local && (
//                         <span className="relative hidden min-w-0 shrink items-center gap-1.5 truncate text-sm text-tertiary md:flex" style={deslize(0.88, 1)}>
//                             <MarkerPin01 className="size-4 shrink-0 text-fg-quaternary" aria-hidden="true" />
//                             <span className="truncate">{local}</span>
//                         </span>
//                     )}
//                     {programa && (
//                         <span className="relative hidden shrink-0 truncate text-sm text-tertiary lg:block" style={deslize(0.92, 1)}>
//                             {programa}
//                         </span>
//                     )}
//                     <ChevronUp className="relative ml-auto size-4 shrink-0 text-fg-quaternary" style={{ opacity: entre(0.9, 1) }} aria-hidden="true" />
//                 </button>
//             </div>
//         </div>
//     );
// }
