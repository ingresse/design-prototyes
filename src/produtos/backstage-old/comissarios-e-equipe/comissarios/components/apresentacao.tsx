import { useState, type ReactNode } from "react";
import { Check, File06, Link01, LinkExternal01, Plus, Users01, XClose } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { FeaturedIcon } from "@/components/foundations/featured-icon/featured-icon";
import { CascaDoModalDeMembros } from "../../components/CriarMembroModal";

/* ------------------------------------------------------------------ */
/*  O que são o link de inscrição e os modelos de proposta, e o que a  */
/*  produtora faz com cada um (BAS-89). O mesmo texto na tela e no     */
/*  onboarding.                                                        */
/* ------------------------------------------------------------------ */

const PASSOS = [
    {
        id: "link",
        icone: Link01,
        titulo: "Link de inscrição",
        texto: "Uma página pública para quem quer vender os seus eventos se cadastrar por conta própria.",
        pode: ["Divulgar o link nas redes e nos grupos.", "Aprovar ou recusar cada inscrição.", "Escolher em que eventos a pessoa aprovada vende."],
    },
    {
        id: "modelos",
        icone: File06,
        titulo: "Modelos de proposta",
        texto: "O acordo pronto que você oferece a quem vende: comissão, desconto para quem compra, formas de pagamento e metas.",
        pode: ["Criar vários e marcar um como padrão.", "Escolher o modelo ao incluir comissários num evento.", "Mudar sem afetar o que já foi aplicado. Modelo com venda é duplicado antes."],
    },
    {
        id: "eventos",
        icone: Users01,
        titulo: "Quem vende em cada evento",
        texto: "A base é a sua lista de contatos. Ninguém vende só por estar nela.",
        pode: ["Abrir Equipe e comissários no evento.", "Escolher as pessoas da base e o modelo de cada uma.", "Acompanhar as vendas em Relatórios."],
    },
];

const Possibilidades = ({ itens }: { itens: string[] }) => (
    <ul className="flex flex-col gap-1.5">
        {itens.map((t) => (
            <li key={t} className="flex gap-2 text-sm text-tertiary">
                <Check className="mt-0.5 size-4 shrink-0 text-fg-quaternary" aria-hidden="true" />
                {t}
            </li>
        ))}
    </ul>
);

export type Explicacao = "link" | "modelos";

const CHAVE = "backstage-old:comissarios-explicacoes-fechadas";

/** Explicações que a pessoa fechou: não voltam neste navegador (BAS-92). */
export function useExplicacoesFechadas() {
    const [fechadas, setFechadas] = useState<Explicacao[]>(() => {
        try {
            return JSON.parse(localStorage.getItem(CHAVE) ?? "[]");
        } catch {
            return [];
        }
    });
    const gravar = (v: Explicacao[]) => {
        localStorage.setItem(CHAVE, JSON.stringify(v));
        setFechadas(v);
    };
    return { fechadas, fechar: (e: Explicacao) => gravar([...fechadas, e]), reabrir: () => gravar([]) };
}

const Cartao = ({ passo, onFechar, children }: { passo: (typeof PASSOS)[number]; onFechar: () => void; children?: ReactNode }) => (
    <section className="flex flex-col gap-3 rounded-2xl bg-primary p-5 ring-1 ring-secondary ring-inset">
        <div className="flex items-center gap-3">
            <FeaturedIcon icon={passo.icone} color="gray" theme="modern" size="md" />
            <h2 className="flex-1 text-md font-semibold text-primary">{passo.titulo}</h2>
            <ButtonUtility size="xs" color="tertiary" icon={XClose} tooltip="Fechar e não mostrar de novo" onClick={onFechar} />
        </div>
        <p className="text-sm text-secondary">{passo.texto}</p>
        <Possibilidades itens={passo.pode} />
        {children && <div className="mt-auto flex flex-wrap gap-3 pt-2">{children}</div>}
    </section>
);

/** Os dois cartões da aba Base. */
export function CartoesDeExplicacao({
    link,
    onCopiar,
    onCriarModelo,
    onVerModelos,
    modelos,
    fechadas,
    onFechar,
}: {
    link: string;
    onCopiar: () => void;
    onCriarModelo: () => void;
    onVerModelos: () => void;
    modelos: number;
    fechadas: Explicacao[];
    onFechar: (e: Explicacao) => void;
}) {
    const temLink = !fechadas.includes("link");
    const temModelos = !fechadas.includes("modelos");
    if (!temLink && !temModelos) return null;
    return (
        <div className={temLink && temModelos ? "grid gap-4 lg:grid-cols-2" : "grid gap-4"}>
            {temLink && <Cartao passo={PASSOS[0]} onFechar={() => onFechar("link")}>
                <Button size="sm" color="secondary" iconLeading={Link01} onClick={onCopiar}>
                    Copiar link
                </Button>
                <Button size="sm" color="link-gray" iconTrailing={LinkExternal01} onClick={() => window.open(link, "_blank")}>
                    Ver a página
                </Button>
            </Cartao>}
            {temModelos && <Cartao passo={PASSOS[1]} onFechar={() => onFechar("modelos")}>
                <Button size="sm" color="secondary" iconLeading={Plus} onClick={onCriarModelo}>
                    Criar modelo
                </Button>
                {modelos > 0 && (
                    <Button size="sm" color="link-gray" onClick={onVerModelos}>
                        Ver modelos ({modelos})
                    </Button>
                )}
            </Cartao>}
        </div>
    );
}

/** Onboarding: os três passos de uma vez, na primeira visita e em "Como funciona". */
export function ModalDeApresentacao({ onFechar }: { onFechar: () => void }) {
    return (
        <CascaDoModalDeMembros
            isOpen
            titulo="Como funcionam os comissários"
            alterado={false}
            onFechar={onFechar}
            largura="sm:max-w-[640px]"
            rodape={(fechar) => (
                <Button size="lg" onClick={fechar}>
                    Entendi
                </Button>
            )}
        >
            <ol className="flex flex-col gap-5">
                {PASSOS.map((p, i) => (
                    <li key={p.id} className="flex gap-3">
                        <FeaturedIcon icon={p.icone} color="gray" theme="modern" size="md" />
                        <div className="flex flex-col gap-1.5">
                            <h3 className="text-md font-semibold text-primary">
                                {i + 1}. {p.titulo}
                            </h3>
                            <p className="text-sm text-secondary">{p.texto}</p>
                            <Possibilidades itens={p.pode} />
                        </div>
                    </li>
                ))}
            </ol>
        </CascaDoModalDeMembros>
    );
}
