import { useState } from "react";
import { toast } from "sonner";
import { Link01 } from "@untitledui/icons";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { useDoc } from "@/plataforma";
import { SEM_META, textoDasMetas, type RegrasDeMeta } from "@/plataforma/base-de-comissarios";
import { alterarGrupo, ingressosDoEvento } from "@/plataforma/comissarios";
import type { GrupoEquipe } from "@/plataforma/equipe";
import { CascaDoModalDeMembros } from "../../components/CriarMembroModal";
import { EditorDeMetas, metasValidas } from "../../comissarios/components/metas";
import { linkDoConvite } from "../../comissarios/data/base";

/** Convite do comissário e metas do grupo, na Configuração (BAS-45). */
export function ConviteEMetas({ grupo }: { grupo: GrupoEquipe }) {
    const [editando, setEditando] = useState<RegrasDeMeta | null>(null);
    const [tentou, setTentou] = useState(false);
    const link = linkDoConvite(grupo.id);
    const copiar = () => {
        navigator.clipboard?.writeText(link).catch(() => {});
        toast.success("Link do convite copiado.", { action: { label: "Abrir", onClick: () => window.open(link, "_blank") } });
    };
    const evento = useDoc("eventos", grupo.eventoId);
    const ingressos = evento ? ingressosDoEvento(evento) : [];
    const salvar = () => {
        if (!editando || !metasValidas(editando)) return setTentou(true);
        alterarGrupo(grupo.id, (g) => ({ ...g, metas: editando }));
        toast.success("Metas salvas.");
        setEditando(null);
    };
    return (
        <section className="flex flex-col divide-y divide-secondary rounded-2xl bg-primary ring-1 ring-secondary">
            <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between md:px-6">
                <div>
                    <h2 className="flex items-center gap-2 text-md font-semibold text-primary">
                        Convite
                        {/* Grupo anterior à base não recebeu convite: sem selo. */}
                        {(grupo.comissarioBaseId || grupo.conviteAceitoEm) && (
                            <Badge size="sm" type="pill-color" color={grupo.conviteAceitoEm ? "success" : "gray"}>
                                {grupo.conviteAceitoEm ? "Aceito" : "Sem resposta"}
                            </Badge>
                        )}
                    </h2>
                    <p className="text-sm text-tertiary">Com o link, o responsável vê as condições e aceita.</p>
                </div>
                <Button size="sm" color="secondary" iconLeading={Link01} onClick={copiar}>
                    Copiar link do convite
                </Button>
            </div>
            <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between md:px-6">
                <div>
                    <h2 className="text-md font-semibold text-primary">Metas</h2>
                    <p className="text-sm text-tertiary">{textoDasMetas(grupo.metas)}.</p>
                </div>
                <Button
                    size="sm"
                    color="secondary"
                    onClick={() => {
                        setTentou(false);
                        setEditando(grupo.metas ?? SEM_META);
                    }}
                >
                    Editar metas
                </Button>
            </div>
            {editando && (
                <CascaDoModalDeMembros
                    isOpen
                    titulo="Metas do grupo"
                    alterado={JSON.stringify(editando) !== JSON.stringify(grupo.metas ?? SEM_META)}
                    onFechar={() => setEditando(null)}
                    largura="sm:max-w-[640px]"
                    rodape={(pedirParaFechar) => (
                        <>
                            <Button size="lg" color="secondary" onClick={pedirParaFechar}>
                                Cancelar
                            </Button>
                            <Button size="lg" onClick={salvar}>
                                Salvar metas
                            </Button>
                        </>
                    )}
                >
                    <EditorDeMetas ingressos={ingressos} valor={editando} onChange={setEditando} mostrarErros={tentou} />
                </CascaDoModalDeMembros>
            )}
        </section>
    );
}
