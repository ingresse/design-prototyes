import type { FC } from "react";
import { Calendar, CalendarCheck01, CalendarDate } from "@untitledui/icons";
import { RadioGroupIconSimple } from "@/components/base/radio-groups/radio-group-icon-simple";
import { cx } from "@/utils/cx";
import { Surgir } from "./movimento";

/*
 * Tipo de evento (EVT-213, pedido do Victor em 18/12/2026, no porte dos modelos do TicketFairy): três cartões que
 * dizem que evento é esse, com exemplos de evento, e não de data. É a escolha do tipo que decide como o campo de
 * data abre: uma data só, um período de dias seguidos ou uma lista de dias e horários. O produto já sabe que é
 * entretenimento; o que falta saber é isto. São três e só três: a lista do TicketFairy (club show, concert,
 * festival, conferência…) mistura tipo de evento com configuração de ingresso, e aqui cada cartão responde uma
 * pergunta só.
 *
 * Desde o mesmo dia, a pergunta é a das datas (copy do Victor): "Como serão as datas do seu evento?", com Data
 * única, Datas específicas e Temporada, cada uma com o que quer dizer e um exemplo. O exemplo é de evento, mas o
 * cartão nomeia a forma das datas. Os ícones viraram de calendário pelo mesmo motivo.
 */

/** Os três tipos. Os valores são os mesmos de `Formulario["formato"]`, para o resto da tela não ter outro nome. */
export type TipoDeEvento = "dia" | "continuo" | "sessoes";

/** A pergunta que os cartões respondem: título da seção e nome do grupo para o leitor de tela. */
export const PERGUNTA_DAS_DATAS = "Como serão as datas do seu evento?";

/*
 * Cada cartão abre o campo de data que a descrição promete: Data única é o dia com hora de começar e de terminar;
 * Datas específicas é o cronograma, em que cada data tem os seus ingressos e quem compra escolhe o dia; Temporada é
 * o período, do início ao fim. Datas específicas e Temporada trocaram de lugar em relação aos cartões anteriores.
 */
/*
 * Desde 20/12/2026 (EVT-216) cada opção tem uma frase só, que diz a forma das datas e o que o ingresso vale, sem o
 * exemplo: as três opções viraram o rádio do DS, uma por linha, e três parágrafos por opção eram o que fazia a
 * primeira parte parecer um questionário. Eram:
 *   Data única: "O evento acontece em um dia, com ingresso para essa data." / "Exemplo: um show em 15 de março."
 *   Datas específicas: "O público compra ingresso para o dia que quiser." / "Exemplo: um festival nos dias 10, 11
 *   e 12 de abril, com ingressos por dia."
 *   Temporada: "Ofereça ingressos para várias datas ao longo de um período." / "Exemplo: visitas a um museu durante
 *   o mês de julho."
 */
export const TIPOS_DE_EVENTO: { id: TipoDeEvento; titulo: string; descricao: string; icone: FC<{ className?: string }> }[] = [
    { id: "dia", titulo: "Data única", descricao: "Um dia, com hora para começar e terminar.", icone: CalendarDate },
    { id: "sessoes", titulo: "Datas específicas", descricao: "Dias escolhidos, com ingresso para cada dia.", icone: CalendarCheck01 },
    { id: "continuo", titulo: "Temporada", descricao: "Um período, com ingresso para qualquer dia dele.", icone: Calendar },
];

// Os cartões anteriores, que nomeavam o evento e não as datas (substituídos no mesmo dia, 18/12/2026):
// export const TIPOS_DE_EVENTO: { id: TipoDeEvento; titulo: string; exemplos: string; icone: FC<{ className?: string }> }[] = [
//     { id: "dia", titulo: "Show ou festa", exemplos: "Show, festa, peça ou stand-up", icone: Ticket02 },
//     { id: "continuo", titulo: "Festival ou congresso", exemplos: "Festival, feira, congresso ou convenção", icone: Building02 },
//     { id: "sessoes", titulo: "Exposição ou temporada", exemplos: "Exposição, visita, tour ou peça em cartaz", icone: Tv03 },
// ];

export const tipoDeEvento = (id: string) => TIPOS_DE_EVENTO.find((t) => t.id === id);

interface CampoTipoDeEventoProps {
    valor: TipoDeEvento | null;
    onChange: (valor: TipoDeEvento) => void;
    erro?: string;
    /** O rótulo visível da linha que mostra as opções (a ficha do evento, EVT-216). Sem ele, o nome é a pergunta. */
    rotuladoPor?: string;
}

/**
 * As três opções no rádio com ícone do DS (EVT-216), uma por linha: título, a frase e o check. A Data única chega
 * escolhida, então o Quando já está à vista. O título da escolhida viaja até o cartão do resumo na troca de tela
 * (EVT-213): o nome da transição vai por CSS, na página, porque o rádio do DS não deixa estilizar o título.
 */
export function CampoTipoDeEvento({ valor, onChange, erro, rotuladoPor }: CampoTipoDeEventoProps) {
    return (
        // Lado a lado quando a linha tem 42 rem ou mais (pedido do Victor no mesmo dia: "coloca o seletor de datas aos
        // lados"), cada opção com uns 220 px; abaixo disso, uma embaixo da outra. O rádio do DS é uma coluna, e a
        // grade vem pela classe dele.
        <div className="@container flex flex-col">
            <RadioGroupIconSimple
                className="grid gap-3 @2xl:grid-cols-3"
                aria-label={rotuladoPor ? undefined : PERGUNTA_DAS_DATAS}
                aria-labelledby={rotuladoPor}
                value={valor}
                onChange={(v) => onChange(v as TipoDeEvento)}
                isInvalid={!!erro}
                items={TIPOS_DE_EVENTO.map(({ id, titulo, descricao, icone }) => ({ value: id, title: titulo, secondaryTitle: "", description: descricao, icon: icone }))}
            />
            <Surgir visivel={!!erro} gap={12}>
                <p className="text-sm text-error-primary">{erro}</p>
            </Surgir>
        </div>
    );
}

/** Os cartões feitos à mão, em três colunas a partir de 768 px, até 20/12/2026 (EVT-216). */
export function CampoTipoDeEventoAntigo({ valor, onChange, erro }: CampoTipoDeEventoProps) {
    return (
        // A largura da própria seção decide as colunas: lado a lado, os três precisam de uns 260 px cada para a
        // descrição e o exemplo caberem sem virar uma tira; abaixo disso, um embaixo do outro.
        <section className="@container flex flex-col gap-3">
            {/* <h2 className="text-lg font-semibold text-primary">Tipo de evento</h2> */}
            <h2 className="text-lg font-semibold text-primary">{PERGUNTA_DAS_DATAS}</h2>
            <div role="radiogroup" aria-label={PERGUNTA_DAS_DATAS} className="grid gap-3 @3xl:grid-cols-3">
                {TIPOS_DE_EVENTO.map(({ id, titulo, descricao, icone: Icone }) => {
                    const ativo = valor === id;
                    return (
                        <button
                            key={id}
                            type="button"
                            role="radio"
                            aria-checked={ativo}
                            onClick={() => onChange(id)}
                            // O anel vai por dentro: a coluna do formulário corta o que passa da borda esquerda.
                            className={cx(
                                // Escolher anima o anel e o ícone em 150 ms, ease-out, a duração rápida do movimento da tela (EVT-214).
                                "flex items-start gap-3 rounded-xl bg-primary p-4 text-left outline-hidden ring-1 transition duration-150 ease-out ring-inset focus-visible:ring-2 focus-visible:ring-brand motion-reduce:transition-none",
                                ativo ? "ring-2 ring-brand" : "ring-secondary hover:ring-primary",
                            )}
                        >
                            <span className={cx("flex size-9 shrink-0 items-center justify-center rounded-lg transition duration-150 ease-out motion-reduce:transition-none", ativo ? "bg-brand-solid" : "bg-secondary")}>
                                <Icone className={cx("size-5 transition-colors duration-150 ease-out motion-reduce:transition-none", ativo ? "text-white" : "text-fg-quaternary")} aria-hidden="true" />
                            </span>
                            <span className="flex min-w-0 flex-col gap-1">
                                {/* O título do escolhido é o mesmo do resumo da abertura: a troca de tela o leva até lá (EVT-213). */}
                                <span className="w-fit text-sm font-semibold text-primary" style={ativo ? { viewTransitionName: "abertura-tipo" } : undefined}>
                                    {titulo}
                                </span>
                                {/* <span className="text-sm text-tertiary">{exemplos}</span> */}
                                <span className="text-sm text-tertiary">{descricao}</span>
                                {/* <span className="text-sm text-tertiary">{exemplo}</span> */}
                            </span>
                        </button>
                    );
                })}
            </div>
            {/* {erro && <p className="text-sm text-error-primary">{erro}</p>} */}
            {/* O erro entra deslizando e empurra o que vem embaixo devagar, em vez de aparecer de uma vez (EVT-214). */}
            <Surgir visivel={!!erro} gap={12}>
                <p className="text-sm text-error-primary">{erro}</p>
            </Surgir>
        </section>
    );
}
