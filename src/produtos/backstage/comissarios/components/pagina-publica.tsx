import type { ReactNode } from "react";

/** Moldura das páginas públicas do comissário (inscrição e convite): uma coluna, pensada no celular. */
export function PaginaPublica({ titulo, texto, carregando, children }: { titulo: string; texto?: string; carregando?: boolean; children?: ReactNode }) {
    return (
        <main className="min-h-dvh bg-primary px-4 py-8 text-primary md:py-16">
            <div className="mx-auto flex w-full max-w-md flex-col gap-6">
                {carregando ? (
                    <div role="status" aria-label="Carregando" className="flex flex-col gap-3">
                        {[0, 1, 2].map((i) => (
                            <span key={i} className="h-16 animate-pulse rounded-xl bg-secondary motion-reduce:animate-none" />
                        ))}
                    </div>
                ) : (
                    <>
                        <header className="flex flex-col gap-1">
                            <h1 className="text-display-xs font-semibold text-primary">{titulo}</h1>
                            {texto && <p className="text-md text-tertiary">{texto}</p>}
                        </header>
                        {children}
                    </>
                )}
            </div>
        </main>
    );
}
