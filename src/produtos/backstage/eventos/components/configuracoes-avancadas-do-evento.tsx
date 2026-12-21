import { useRef, type MouseEvent, type ReactNode } from "react";
import { AccordionComponent as Accordion } from "@/components/application/accordion/accordion";
import { ButtonGroup, ButtonGroupItem } from "@/components/base/button-group/button-group";
import { Select } from "@/components/base/select/select";
import { Toggle } from "@/components/base/toggle/toggle";
import { cx } from "@/utils/cx";
import type { ConfiguracoesAvancadas } from "@/plataforma";
import { useOpcoesEvento } from "../data/opcoes-evento";

/*
 * As configurações avançadas do evento, em linhas (EVT-59).
 *
 * Moram em dois lugares, com as mesmas palavras: no accordion "Configurações avançadas" do Criar evento, onde
 * nascem junto com o evento, e em Itens › Configurações de ingressos (ITM-66), onde se trocam depois. É por isso
 * que as linhas ficam aqui e não em nenhuma das duas telas: uma palavra que muda, muda nas duas.
 *
 * Quem grava é quem chama: na criação cada mudança só desce para o formulário e o "Criar evento" conclui; em
 * Itens, cada mudança grava na hora.
 */

interface Opcao {
    id: string;
    label: string;
}

export const LinhaDeConfiguracao = ({ titulo, descricao, children }: { titulo: string; descricao?: string; children: ReactNode }) => (
    <Linha titulo={titulo} descricao={descricao}>
        {children}
    </Linha>
);

const Linha = ({ titulo, descricao, children }: { titulo: string; descricao?: string; children: ReactNode }) => (
    <div className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 @2xl:flex-row @2xl:items-center @2xl:justify-between @2xl:gap-8">
        <div className="flex min-w-0 flex-col gap-0.5 @2xl:max-w-md">
            <span className="text-sm font-semibold text-primary">{titulo}</span>
            {descricao && <span className="text-sm text-tertiary">{descricao}</span>}
        </div>
        <div className="shrink-0">{children}</div>
    </div>
);

/** Dois ou três caminhos, lado a lado. No celular dividem a largura e o texto quebra linha: nada de rolagem lateral (UI-MOB-005). */
export const Escolha = ({ rotulo, valor, opcoes, onChange }: { rotulo: string; valor: string; opcoes: Opcao[]; onChange: (v: string) => void }) => (
    <ButtonGroup
        size="sm"
        className="w-full @2xl:w-max"
        aria-label={rotulo}
        selectedKeys={new Set([valor])}
        onSelectionChange={(keys) => {
            const v = [...keys][0];
            if (v && v !== valor) onChange(String(v));
        }}
        disallowEmptySelection
    >
        {opcoes.map((o) => (
            <ButtonGroupItem key={o.id} id={o.id} className="min-w-0 flex-1 justify-center text-center whitespace-normal @2xl:flex-none @2xl:whitespace-nowrap">
                {o.label}
            </ButtonGroupItem>
        ))}
    </ButtonGroup>
);

const Lista = ({ rotulo, valor, opcoes, carregando, onChange }: { rotulo: string; valor: string; opcoes: Opcao[]; carregando: boolean; onChange: (v: string) => void }) =>
    // Carregando: esqueleto no lugar do campo, não o texto "Carregando…" dentro dele (UI-EST-007).
    carregando ? (
        <span role="status" aria-label={`Carregando ${rotulo}`} className="block h-9 w-full animate-pulse rounded-lg bg-secondary motion-reduce:animate-none @2xl:w-72" />
    ) : (
        <Select
            aria-label={rotulo}
            size="sm"
            className="w-full @2xl:w-72"
            placeholder="Selecione"
            items={opcoes}
            selectedKey={valor || null}
            onSelectionChange={(k) => k != null && String(k) !== valor && onChange(String(k))}
        >
            {(o) => <Select.Item id={o.id}>{o.label}</Select.Item>}
        </Select>
    );

export function LinhasDasAvancadas({
    valor,
    onMudar,
    futebol,
    assentoMarcado,
    extras,
}: {
    /** Linhas da criação que moram aqui antes das do ingresso (a Moeda, desde EVT-222). */
    extras?: ReactNode;
    valor: ConfiguracoesAvancadas;
    onMudar: <K extends keyof ConfiguracoesAvancadas>(campo: K, novo: ConfiguracoesAvancadas[K]) => void;
    /** Acesso por face só existe no futebol (ITM-88). */
    futebol: boolean;
    /** Troca de setor só existe no futebol com assento marcado (ITM-88). */
    assentoMarcado: boolean;
}) {
    const opcoes = useOpcoesEvento();
    const carregando = opcoes.status === "carregando";

    // As linhas se viram pela largura do cartão (@container), não pela da janela: no Criar evento o cartão divide
    // espaço com a coluna do banner, e um breakpoint de janela as deixaria lado a lado num espaço que não dá.
    return (
        <div className="@container flex flex-col divide-y divide-secondary">
            {extras}
            <Linha titulo="Compras em diferentes grupos de ingressos" descricao="Um mesmo pedido pode ter ingressos de grupos diferentes.">
                <Escolha
                    rotulo="Compras em diferentes grupos de ingressos"
                    valor={valor.comprasEntreGrupos ? "sim" : "nao"}
                    opcoes={[
                        { id: "sim", label: "Permitir" },
                        { id: "nao", label: "Proibir" },
                    ]}
                    onChange={(v) => onMudar("comprasEntreGrupos", v === "sim")}
                />
            </Linha>
            <Linha
                titulo="Estoque devolvido de lotes esgotados"
                descricao="Quando um pedido não pago libera estoque de um lote já esgotado. Realocar soma a quantidade ao lote ativo, vendida pelo preço atual; o lote de origem continua esgotado."
            >
                <Escolha
                    rotulo="Estoque devolvido de lotes esgotados"
                    valor={valor.estoqueDevolvido}
                    opcoes={[
                        { id: "lote-origem", label: "Manter no lote de origem" },
                        { id: "lote-ativo", label: "Realocar para o lote ativo" },
                    ]}
                    onChange={(v) => onMudar("estoqueDevolvido", v as ConfiguracoesAvancadas["estoqueDevolvido"])}
                />
            </Linha>
            {assentoMarcado && (
                <Linha titulo="Permitir troca de setor">
                    <Toggle aria-label="Permitir troca de setor" isSelected={valor.trocaDeSetor} onChange={(v) => onMudar("trocaDeSetor", v)} />
                </Linha>
            )}
            <Linha titulo="Reserva de ingressos na compra">
                <Toggle aria-label="Reserva de ingressos na compra" isSelected={valor.reservaNaCompra} onChange={(v) => onMudar("reservaNaCompra", v)} />
            </Linha>
            <Linha titulo="Limite por comprador na Bilheteria online">
                <Escolha
                    rotulo="Limite por comprador na Bilheteria online"
                    valor={valor.limiteBilheteriaOnline}
                    opcoes={[
                        { id: "sem-limite", label: "Sem limite" },
                        { id: "aplicar", label: "Aplicar limites" },
                    ]}
                    onChange={(v) => onMudar("limiteBilheteriaOnline", v as ConfiguracoesAvancadas["limiteBilheteriaOnline"])}
                />
            </Linha>
            <Linha titulo="Política">
                <Lista rotulo="Política" valor={valor.politicaId ?? ""} opcoes={opcoes.dados?.politicas ?? []} carregando={carregando} onChange={(v) => onMudar("politicaId", v)} />
            </Linha>
            {futebol && (
                <Linha titulo="Acesso por face" descricao="Serviço de gestão facial.">
                    <Lista
                        rotulo="Acesso por face"
                        valor={valor.acessoFacialId ?? ""}
                        opcoes={opcoes.dados?.acessoFacial ?? []}
                        carregando={carregando}
                        onChange={(v) => onMudar("acessoFacialId", v)}
                    />
                </Linha>
            )}
            <Linha titulo="QR code no e-mail de confirmação">
                <Escolha
                    rotulo="QR code no e-mail de confirmação"
                    valor={valor.qrCodeNoEmail ? "sim" : "nao"}
                    opcoes={[
                        { id: "sim", label: "Incluir" },
                        { id: "nao", label: "Não incluir" },
                    ]}
                    onChange={(v) => onMudar("qrCodeNoEmail", v === "sim")}
                />
            </Linha>
        </div>
    );
}

/**
 * O bloco "Configurações avançadas" do Criar evento: um accordion fechado, no fim da página (EVT-206).
 *
 * Abrir desliza a altura e revela o conteúdo em 200 ms, como tudo que aparece no protótipo (UI-VIS-008, o
 * Accordion do DS já faz isso). Meio segundo depois, com a altura toda aberta, a página rola até o bloco: ele é
 * o último da tela e o que ele abre nasce abaixo da dobra, então sem a rolagem o clique parece não ter feito
 * nada. Fechar não rola. Com "reduzir movimento", a rolagem é instantânea, como a altura.
 */
/*
 * `container` (20/12/2026, pedido do Victor: "Sobre o evento, Venda e Configurações também tem que ter o fundo"): sem a
 * caixa de antes, mas com o fundo do container da ficha do Criar evento (`CONTAINER_DA_FICHA`: cantos de 16 px, branco
 * a 5% no escuro e branco no claro; no claro foi preto a 5% por algumas horas do mesmo dia), e o título e as linhas
 * com o mesmo respiro dele, 16 px (20 no desktop).
 */
export function AccordionDasAvancadas({
    semCaixa = false,
    container = false,
    ...props
}: Parameters<typeof LinhasDasAvancadas>[0] & { semCaixa?: boolean; container?: boolean }) {
    const caixa = useRef<HTMLElement>(null);

    const aoClicar = (e: MouseEvent<HTMLElement>) => {
        // Só o gatilho do accordion rola a página; clique num toggle ou numa lista lá dentro, não.
        const gatilho = (e.target as HTMLElement).closest("button[aria-expanded]");
        if (!gatilho || !caixa.current?.contains(gatilho)) return;
        window.setTimeout(() => {
            if (caixa.current?.querySelector("button[aria-expanded]")?.getAttribute("aria-expanded") !== "true") return;
            const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            caixa.current.scrollIntoView({ block: "end", behavior: reduzir ? "auto" : "smooth" });
        }, 500);
    };

    return (
        // `scroll-mb-24`: a barra fixa de ações não cobre o fim do bloco quando a página rola até ele.
        // Sem caixa na criação desde EVT-222: as seções de lá não têm cartão, e um só no fim parecia rodapé.
        <section
            ref={caixa}
            onClick={aoClicar}
            className={cx("scroll-mb-24", !semCaixa && "rounded-2xl bg-primary ring-1 ring-secondary", semCaixa && container && "rounded-2xl bg-primary dark:bg-alpha-black/5")}
        >
            <Accordion>
                {/* O gatilho do Accordion tem 16 px de recuo: com 4 px (8 px no desktop) a mais, o título alinha
                    com o das outras seções. */}
                <Accordion.Item
                    value="avancadas"
                    // Sem caixa (EVT-222), o título encosta na margem como o das outras seções, sem fundo no hover, e o
                    // painel perde o recuo, o fundo e a linha de cima: as linhas de dentro ficam soltas na página.
                    className={cx(
                        "rounded-2xl border-0",
                        semCaixa
                            ? "rounded-none bg-transparent [&>button]:px-0 [&>button]:hover:bg-transparent [&_[role=region]]:border-t-0 [&_[role=region]]:bg-transparent [&_[role=region]]:px-0"
                            : "bg-primary",
                        // No container, o gatilho e o painel voltam a ter recuo: 12 px do gatilho e 4 do título dão os 16 px do
                        // container (20 no desktop), e o painel fecha com o mesmo respiro embaixo.
                        semCaixa &&
                            container &&
                            "rounded-2xl [&_[role=region]]:px-4 [&_[role=region]]:pb-4 md:[&_[role=region]]:px-5 md:[&_[role=region]]:pb-5 [&>button]:px-4 md:[&>button]:px-5 md:[&>button]:py-4",
                    )}
                    // Com a linha que diz por que estão fechadas (critique de 20/12/2026, UI-FRM-006): o opcional e raro
                    // recolhido diz que já vem preenchido. Era só o título.
                    trigger={
                        <span className={cx("flex flex-col gap-0.5 py-1 text-left", !semCaixa && "pl-1 md:pl-2")}>
                            <span className="text-lg font-semibold text-primary">Configurações avançadas</span>
                            <span className="text-sm text-tertiary">Já vêm preenchidas. Mude só se precisar.</span>
                        </span>
                    }
                >
                    <div className={cx(!semCaixa && "px-1 md:px-2")}>
                        <LinhasDasAvancadas {...props} />
                    </div>
                </Accordion.Item>
            </Accordion>
        </section>
    );
}
