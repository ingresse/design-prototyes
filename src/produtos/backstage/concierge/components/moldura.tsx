import { type ReactNode } from "react";
import { toast } from "sonner";
import { Tab, TabList, Tabs } from "@/components/application/tabs/tabs";
import { BadgeWithDot } from "@/components/base/badges/badges";
import { ButtonGroup, ButtonGroupItem } from "@/components/base/button-group/button-group";
import { BackstageLayout } from "../../components/Backstage";
import { CabecalhoDaPagina } from "../../components/cabecalho-da-pagina";
import { NOITES, type SituacaoDoEspaco, type SituacaoDoPedido } from "../data/concierge";
import { ROTULO_DA_SITUACAO } from "./mapa-da-noite";

export type AbaDoConcierge = "mapa" | "pedidos" | "operacao" | "espacos";

const ABAS: { id: AbaDoConcierge; label: string; href: string }[] = [
    { id: "mapa", label: "Mapa", href: "/backstage/concierge" },
    { id: "pedidos", label: "Pedidos", href: "/backstage/concierge/pedidos" },
    { id: "operacao", label: "Operação", href: "/backstage/concierge/operacao" },
    {
        id: "espacos",
        label: "Espaços",
        href: "/backstage/concierge/espacos",
    },
];

/** As quatro telas da equipe: mesmo cabeçalho e mesmas abas, cada aba com a própria rota. */
export function MolduraDoConcierge({ aba, children }: { aba: AbaDoConcierge; children: ReactNode }) {
    return (
        <BackstageLayout activeSection="concierge" activeItem="concierge" chaveDaTela="concierge">
            <div className="flex min-w-0 flex-1 flex-col gap-6 px-4 py-6 md:px-8">
                <CabecalhoDaPagina titulo="Mesas e camarotes" />
                <div className="overflow-x-auto">
                    <Tabs selectedKey={aba}>
                        <TabList type="underline" size="sm" aria-label="Mesas e camarotes">
                            {ABAS.map((a) => (
                                <Tab key={a.id} id={a.id} href={a.href} className="whitespace-nowrap">
                                    {a.label}
                                </Tab>
                            ))}
                        </TabList>
                    </Tabs>
                </div>
                {children}
            </div>
        </BackstageLayout>
    );
}

export function EscolhaDaNoite({ noiteId, onChange }: { noiteId: string; onChange: (id: string) => void }) {
    return (
        <ButtonGroup
            aria-label="Noite"
            selectedKeys={[noiteId]}
            disallowEmptySelection
            onSelectionChange={(chaves) => {
                const escolhida = [...chaves][0];
                if (escolhida) onChange(String(escolhida));
            }}
        >
            {NOITES.map((n) => (
                <ButtonGroupItem key={n.id} id={n.id}>
                    {n.rotulo}
                </ButtonGroupItem>
            ))}
        </ButtonGroup>
    );
}

const PEDIDO: Record<SituacaoDoPedido, { texto: string; cor: "gray" | "warning" | "success" | "error" | "brand" }> = {
    aguardando: { texto: "Aguardando pagamento", cor: "warning" },
    parcial: { texto: "Pago em parte", cor: "brand" },
    quitado: { texto: "Quitado", cor: "success" },
    vencido: { texto: "Prazo vencido", cor: "error" },
    expirado: { texto: "Expirou sem pagamento", cor: "gray" },
    cancelado: { texto: "Cancelado", cor: "gray" },
};

export function SeloDoPedido({ situacao }: { situacao: SituacaoDoPedido }) {
    return (
        <BadgeWithDot size="sm" type="pill-color" color={PEDIDO[situacao].cor}>
            {PEDIDO[situacao].texto}
        </BadgeWithDot>
    );
}

export function SeloDoEspaco({ situacao }: { situacao: SituacaoDoEspaco }) {
    const cor = {
        livre: "brand",
        reservado: "warning",
        vendido: "success",
        fora: "gray",
    } as const;
    return (
        <BadgeWithDot size="sm" type="pill-color" color={cor[situacao]}>
            {ROTULO_DA_SITUACAO[situacao]}
        </BadgeWithDot>
    );
}

export async function copiar(texto: string, aviso = "Link copiado.") {
    try {
        await navigator.clipboard.writeText(texto);
        toast.success(aviso);
    } catch {
        toast.error("Copie o link na barra de endereço.", { description: texto });
    }
}

/** Linha de resumo "rótulo · valor", sem caixa própria. */
export function Linha({ rotulo, children, forte = false }: { rotulo: string; children: ReactNode; forte?: boolean }) {
    return (
        <div className="flex items-baseline justify-between gap-4 text-sm">
            <dt className="text-tertiary">{rotulo}</dt>
            <dd className={forte ? "text-right font-semibold text-primary tabular-nums" : "text-right text-primary tabular-nums"}>{children}</dd>
        </div>
    );
}
