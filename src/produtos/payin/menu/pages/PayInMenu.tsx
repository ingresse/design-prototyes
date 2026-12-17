import { useNavigate } from "react-router";
import { ArrowLeft, ChevronRight } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";

interface PayInItem {
    id: string;
    name: string;
    description: string;
    to: string;
    gradient: string;
}

const PAGES: PayInItem[] = [
    {
        id: "suspensao-de-conta",
        name: "Suspensão de conta",
        description: "Antifraude: fila de análise e suspensão de conta",
        to: "/payin/suspensao-de-conta",
        gradient: "linear-gradient(135deg,#7f1d1d 0%,#dc2626 100%)",
    },
    {
        id: "teste-ab-protecao-de-compra",
        name: "Teste AB - Proteção de compra",
        description: "Variante B: modal de proteção sobre o checkout",
        to: "/payin/teste-ab-protecao-de-compra",
        gradient: "linear-gradient(135deg,#c81f14 0%,#ff7a70 100%)",
    },
    {
        id: "teste-b-protecao-de-compra",
        name: "Teste B - Proteção de compra",
        description: "Oferta de proteção dentro do checkout, antes do pagamento",
        to: "/payin/teste-b-protecao-de-compra",
        gradient: "linear-gradient(135deg,#1a1a1a 0%,#ff271a 100%)",
    },
    {
        id: "teste-c-protecao-de-compra",
        name: "Teste C - Proteção de compra",
        description: "Novo modal de proteção sobre o checkout, com entrada animada",
        to: "/payin/teste-c-protecao-de-compra",
        gradient: "linear-gradient(135deg,#ff271a 0%,#fff1f0 100%)",
    },
    {
        id: "protecao-de-compra-decreto",
        name: "Proteção de compra - Decreto",
        description: "Oferta na atribuição e escolha obrigatória no checkout",
        to: "/payin/protecao-de-compra-decreto",
        gradient: "linear-gradient(135deg,#3f4a1f 0%,#8a8d45 55%,#f0fdf4 100%)",
    },
];

export function PayInMenu() {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-primary px-4 py-12 md:px-6">
            <div className="mx-auto w-full max-w-3xl">
                <Button size="sm" color="link-gray" iconLeading={ArrowLeft} onClick={() => navigate("/")}>
                    Produtos
                </Button>

                <h1 className="mt-5 text-3xl font-bold text-primary">PayIn</h1>
                <p className="mt-1 text-md text-tertiary">Escolha um fluxo para visualizar.</p>

                <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2">
                    {PAGES.map((page) => (
                        <button
                            key={page.id}
                            type="button"
                            onClick={() => navigate(page.to)}
                            className="group flex flex-col overflow-hidden rounded-2xl text-left ring-1 ring-border-secondary transition duration-150 ease-linear hover:-translate-y-1 hover:ring-brand"
                        >
                            <div className="h-36" style={{ background: page.gradient }} />
                            <div className="flex items-center justify-between gap-2 border-t border-secondary bg-secondary/60 px-4 py-4">
                                <div className="min-w-0">
                                    <p className="text-md font-semibold text-primary">{page.name}</p>
                                    <p className="truncate text-sm text-tertiary">{page.description}</p>
                                </div>
                                <ChevronRight className="size-5 shrink-0 text-fg-quaternary transition group-hover:text-fg-secondary" />
                            </div>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}
