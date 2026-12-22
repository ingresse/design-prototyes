import { comProposta, termosDoGrupo, termosDoModelo, useModelosDeProposta } from "@/plataforma/base-de-comissarios";
import { Hipotese, ListaDeMudancas, ModalDeConfirmarTroca, ModalDeProposta, mudancasDaProposta, SeloDaProposta, useSituacaoDaProposta, type AlvoDaTroca } from "../../comissarios/components/proposta";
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
    const modelos = useModelosDeProposta(grupo.organizacaoId);
    const [ajustando, setAjustando] = useState(false);
    const [trocando, setTrocando] = useState<AlvoDaTroca | null>(null);
    const { vendeu, exigeAceite } = useSituacaoDaProposta()(grupo);
    const troca = grupo.trocaDeProposta;
    // Com venda ou aceite em evento à venda, mudar só pela proposta, que pede confirmação (BAS-70).
    const travado = vendeu || exigeAceite;
    const copiarAviso = () => {
        void navigator.clipboard?.writeText(`Mudei a sua proposta${evento ? ` em ${evento.nome}` : ""}. Veja o que muda e responda: ${link}`);
        toast.success("Mensagem copiada. Cole no WhatsApp.");
    };
    // Grupo anterior aos modelos: compara com o primeiro e mantém o que ele já tem.
    const atual = termosDoGrupo(grupo);
    const aplicada = grupo.proposta ?? (modelos[0] && { modeloId: modelos[0].id, modeloNome: modelos[0].nome, original: termosDoModelo(modelos[0]) });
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
            {aplicada && (
                <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between md:px-6">
                    <div>
                        <h2 className="text-md font-semibold text-primary">Proposta</h2>
                        {grupo.proposta ? <SeloDaProposta nome={aplicada.modeloNome} original={aplicada.original} atual={atual} /> : <p className="text-sm text-tertiary">Sem modelo aplicado.</p>}
                    </div>
                    {!troca && (
                        <Button size="sm" color="secondary" onClick={() => setAjustando(true)}>
                            {grupo.proposta ? "Ajustar proposta" : "Aplicar modelo"}
                        </Button>
                    )}
                </div>
            )}
            {troca && (
                <div className="flex flex-col gap-3 bg-secondary p-5 md:px-6">
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-primary">{troca.recusadaEm ? "Troca recusada" : "Troca aguardando aceite"}</h3>
                        {troca.pausarVendas && (
                            <Badge size="sm" type="pill-color" color="error">
                                Vendas pausadas
                            </Badge>
                        )}
                        {troca.recusadaEm && <Hipotese />}
                    </div>
                    <p className="text-sm text-secondary">
                        {troca.pausarVendas
                            ? troca.recusadaEm
                                ? "As vendas seguem paradas. Cancele a troca para voltar a vender com a proposta atual."
                                : "As vendas voltam quando o comissário aceitar."
                            : troca.recusadaEm
                              ? "Continua valendo a proposta atual."
                              : "Até o aceite, vale a proposta atual."}
                    </p>
                    <ListaDeMudancas mudancas={mudancasDaProposta(atual, troca.termos)} />
                    <div className="flex flex-wrap gap-3">
                        {!troca.recusadaEm && (
                            <Button size="sm" iconLeading={Link01} onClick={copiarAviso}>
                                Copiar mensagem com o link
                            </Button>
                        )}
                        <Button
                            size="sm"
                            color="secondary"
                            onClick={() => {
                                alterarGrupo(grupo.id, (g) => ({ ...g, trocaDeProposta: undefined }));
                                toast.success("Troca cancelada. Vale a proposta atual.");
                            }}
                        >
                            Cancelar a troca
                        </Button>
                    </div>
                </div>
            )}
            {trocando && <ModalDeConfirmarTroca alvos={[trocando]} onFechar={() => setTrocando(null)} onFeito={() => setTrocando(null)} />}
            {ajustando && aplicada && (
                <ModalDeProposta
                    nome={grupo.nome}
                    inicial={{ ...aplicada, atual: grupo.proposta ? atual : aplicada.original }}
                    modelos={modelos}
                    aplicar={termosDoModelo}
                    ingressos={ingressos}
                    onFechar={() => setAjustando(false)}
                    onSalvar={(p) => {
                        setAjustando(false);
                        const proposta = { modeloId: p.modeloId, modeloNome: p.modeloNome, original: p.original };
                        if (mudancasDaProposta(atual, p.atual).length > 0) return setTrocando({ grupo, termos: p.atual, proposta });
                        alterarGrupo(grupo.id, (g) => comProposta(g, p.atual, proposta));
                        toast.success("Proposta salva.");
                    }}
                />
            )}
            <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between md:px-6">
                <div>
                    <h2 className="text-md font-semibold text-primary">Metas</h2>
                    <p className="text-sm text-tertiary">{textoDasMetas(grupo.metas)}.</p>
                    {travado && !troca && <p className="text-sm text-tertiary">Para mudar, use Ajustar proposta.</p>}
                </div>
                <Button
                    className={travado ? "hidden" : undefined}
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
