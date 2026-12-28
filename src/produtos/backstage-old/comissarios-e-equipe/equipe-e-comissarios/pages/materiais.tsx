import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { Image01, MessageTextSquare01, Plus } from "@untitledui/icons";
import { toast } from "sonner";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { useBanco, useDoc, type MaterialDeDivulgacao } from "@/plataforma";
import { materiaisDoEvento, paraOGrupo, salvarMateriais, situacaoDoMaterial, type SituacaoDoMaterial } from "@/plataforma/materiais-de-divulgacao";
import { BackstageLayout } from "../../components/Backstage";
import { CabecalhoDaPagina } from "../../components/cabecalho-da-pagina";
import { CascaDoModalDeMembros } from "../../components/CriarMembroModal";
import { ModalDeConfirmacao } from "../../components/modal-de-confirmacao";
import { CarregandoTabela, VazioDaTabela } from "../../components/tabela";
import { useEventoAtual } from "../../eventos/data/eventos";
import { ModalDeMaterial } from "../components/modal-de-material";
import { Peca } from "../components/peca";
import { TemaCotas } from "../components/ui-cotas";
import { BASE, useEquipeDoEvento } from "../data/equipe";

/* ------------------------------------------------------------------ */
/*  Materiais de divulgação do evento (MAT-01 a MAT-09): a produtora   */
/*  publica, programa, substitui e avisa. A plataforma não dispara     */
/*  mensagem sozinha.                                                  */
/* ------------------------------------------------------------------ */

const SELO: Record<SituacaoDoMaterial, { texto: string; cor: "success" | "warning" | "gray" }> = {
    vigente: { texto: "Vigente", cor: "success" },
    agendado: { texto: "Programado", cor: "warning" },
    substituido: { texto: "Substituído", cor: "gray" },
};
const ORDEM: SituacaoDoMaterial[] = ["vigente", "agendado", "substituido"];

const quando = (iso: string) => new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(", ", " às ");

type Edicao = { inicial?: MaterialDeDivulgacao; substitui?: MaterialDeDivulgacao; comunicado?: boolean };

export function MateriaisDeDivulgacao() {
    const eventoId = useEventoAtual().id;
    const { modo } = useBanco();
    const evento = useDoc("eventos", eventoId);
    const { carregando, grupos } = useEquipeDoEvento();
    const [edicao, setEdicao] = useState<Edicao | null>(null);
    const [avisando, setAvisando] = useState<MaterialDeDivulgacao | null>(null);
    const [apagando, setApagando] = useState<MaterialDeDivulgacao | null>(null);

    // Vindo do relatório de vendas (BAS-75): rola até a peça e a destaca.
    const destaque = useSearchParams()[0].get("peca");
    const pronto = !carregando && modo !== "carregando";
    useEffect(() => {
        if (pronto && destaque) document.getElementById(`peca-${destaque}`)?.scrollIntoView({ block: "center" });
    }, [pronto, destaque]);

    const comissarios = grupos.filter((x) => x.comissario).map((x) => ({ id: x.grupo.id, nome: x.grupo.nome }));
    const materiais = materiaisDoEvento(evento);
    const lista = [...materiais].sort(
        (a, b) => ORDEM.indexOf(situacaoDoMaterial(a)) - ORDEM.indexOf(situacaoDoMaterial(b)) || b.liberarEm.localeCompare(a.liberarEm),
    );
    const gravar = (nova: MaterialDeDivulgacao[]) => salvarMateriais(eventoId, nova);

    const salvar = async (m: MaterialDeDivulgacao, substitui?: MaterialDeDivulgacao) => {
        const sem = materiais.filter((x) => x.id !== m.id);
        // A antiga sai quando a nova entra: programada, a antiga segue valendo até a hora.
        const resto = substitui ? sem.map((x) => (x.id === substitui.id ? { ...x, substituidoEm: m.liberarEm } : x)) : sem;
        await gravar([m, ...resto]);
        toast.success(situacaoDoMaterial(m) === "agendado" ? `Programado para ${quando(m.liberarEm)}.` : `${m.comunicado ? "Comunicado" : "Material"} salvo. A rede já pode ver.`);
    };
    const substituir = (m: MaterialDeDivulgacao, substituido: boolean) => {
        void gravar(materiais.map((x) => (x.id === m.id ? { ...x, substituidoEm: substituido ? new Date().toISOString() : undefined } : x)));
        toast.success(substituido ? `${m.titulo} ${m.comunicado ? "saiu do ar" : "marcado como substituído"}.` : `${m.titulo} voltou a valer.`);
    };
    const novo = (
        <div className="flex flex-wrap justify-center gap-3">
            <Button size="md" iconLeading={Plus} onClick={() => setEdicao({})}>
                Novo material
            </Button>
            <Button size="md" color="secondary" iconLeading={MessageTextSquare01} onClick={() => setEdicao({ comunicado: true })}>
                Novo comunicado
            </Button>
        </div>
    );

    return (
        <BackstageLayout activeSection="equipe-e-comissarios" activeItem="equipe-e-comissarios">
            <TemaCotas className="gap-6">
                <CabecalhoDaPagina
                    voltar={{ href: BASE, rotulo: "Equipe e comissários" }}
                    titulo="Materiais e comunicados"
                    subtitulo="Artes para postar e recados para os comissários deste evento. Cada um compartilha as artes com o próprio link."
                    acoes={materiais.length > 0 && novo}
                />

                {carregando || modo === "carregando" ? (
                    <CarregandoTabela linhas={3} rotulo="Carregando materiais e comunicados" />
                ) : !materiais.length ? (
                    <VazioDaTabela icone={Image01} titulo="Nada enviado à rede neste evento" texto="Publique a primeira peça ou um comunicado. Dá para programar e deixar tudo pronto antes de abrir a venda." acao={novo} />
                ) : (
                    <ul className="flex flex-col gap-4">
                        {lista.map((m) => {
                            const situacao = situacaoDoMaterial(m);
                            const paraQuem = !m.grupos ? "Todos os comissários" : comissarios.filter((g) => paraOGrupo(m, g.id)).map((g) => g.nome).join(", ") || "Nenhum grupo ativo";
                            return (
                                <li key={m.id} id={`peca-${m.id}`} className={`flex flex-col gap-4 rounded-2xl bg-primary p-5 sm:flex-row md:p-6 ${m.id === destaque ? "ring-2 ring-brand" : "ring-1 ring-secondary"}`}>
                                    {!m.comunicado && (
                                    <div className="flex shrink-0 gap-2">
                                        {m.story && <Peca arquivo={m.story} rotulo={`${m.titulo}, story`} className="h-40 w-[90px]" />}
                                        {m.feed && <Peca arquivo={m.feed} rotulo={`${m.titulo}, feed`} className="size-40" />}
                                    </div>
                                    )}
                                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h2 className="text-md font-semibold text-primary">{m.titulo}</h2>
                                            <Badge size="sm" type="pill-color" color={SELO[situacao].cor}>
                                                {m.comunicado && situacao === "substituido" ? "Fora do ar" : SELO[situacao].texto}
                                            </Badge>
                                            {m.comunicado && (
                                                <Badge size="sm" type="pill-color" color="gray">
                                                    Comunicado
                                                </Badge>
                                            )}
                                        </div>
                                        <p className="text-sm text-tertiary">
                                            {paraQuem}.{" "}
                                            {situacao === "agendado" ? `A rede vê em ${quando(m.liberarEm)}.` : situacao === "substituido" ? `Saiu de uso em ${quando(m.substituidoEm!)}.` : `No ar desde ${quando(m.liberarEm)}.`}
                                            {m.avisadoEm && situacao === "vigente" ? ` Aviso aberto em ${quando(m.avisadoEm)}.` : ""}
                                        </p>
                                        {m.texto && <p className={m.comunicado ? "max-w-[65ch] text-sm break-words whitespace-pre-line text-secondary" : "line-clamp-2 text-sm text-secondary"}>{m.texto}</p>}
                                        {m.orientacao && <p className="line-clamp-2 text-sm text-tertiary">{m.orientacao}</p>}
                                        <div className="mt-auto flex flex-wrap gap-3 pt-2">
                                            {situacao === "vigente" && (
                                                <>
                                                    <Button size="sm" onClick={() => setAvisando(m)}>
                                                        Avisar a rede
                                                    </Button>
                                                    {!m.comunicado && (
                                                        <Button size="sm" color="secondary" onClick={() => setEdicao({ substitui: m })}>
                                                            Publicar versão nova
                                                        </Button>
                                                    )}
                                                    <Button size="sm" color="tertiary" onClick={() => substituir(m, true)}>
                                                        {m.comunicado ? "Tirar do ar" : "Marcar como substituído"}
                                                    </Button>
                                                </>
                                            )}
                                            {situacao === "substituido" && (
                                                <Button size="sm" color="secondary" onClick={() => substituir(m, false)}>
                                                    Voltar a valer
                                                </Button>
                                            )}
                                            {situacao !== "substituido" && (
                                                <Button size="sm" color={situacao === "agendado" ? "secondary" : "tertiary"} onClick={() => setEdicao({ inicial: m, comunicado: m.comunicado })}>
                                                    Editar
                                                </Button>
                                            )}
                                            <Button size="sm" color="tertiary" onClick={() => setApagando(m)}>
                                                Apagar
                                            </Button>
                                        </div>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}

                {edicao && <ModalDeMaterial {...edicao} grupos={comissarios} onSalvar={(m) => salvar(m, edicao.substitui)} onFechar={() => setEdicao(null)} />}
                {avisando && (
                    <ModalDeAviso
                        material={avisando}
                        evento={evento?.nome ?? ""}
                        grupos={grupos.filter((x) => x.comissario && x.grupo.ativo && paraOGrupo(avisando, x.grupo.id)).map((x) => x.grupo.nome)}
                        onAvisou={() => void gravar(materiais.map((x) => (x.id === avisando.id ? { ...x, avisadoEm: new Date().toISOString() } : x)))}
                        onFechar={() => setAvisando(null)}
                    />
                )}
                <ModalDeConfirmacao
                    aberto={!!apagando}
                    titulo={`Apagar ${apagando?.titulo ?? ""}?`}
                    descricao={`Some para você e para os comissários. Para só tirar de uso, ${apagando?.comunicado ? "tire do ar" : "marque como substituído"}.`}
                    confirmar={apagando?.comunicado ? "Apagar comunicado" : "Apagar material"}
                    destrutiva
                    onFechar={() => setApagando(null)}
                    onConfirmar={() => {
                        void gravar(materiais.filter((x) => x.id !== apagando?.id));
                        setApagando(null);
                    }}
                />
            </TemaCotas>
        </BackstageLayout>
    );
}

/** A mensagem vai pelo WhatsApp da produtora: a plataforma só a deixa pronta (MAT-07). */
function ModalDeAviso({ material, evento, grupos, onAvisou, onFechar }: { material: MaterialDeDivulgacao; evento: string; grupos: string[]; onAvisou: () => void; onFechar: () => void }) {
    const onde = `${window.location.origin}/backstage-old/freepass/eventos`;
    const mensagem = material.comunicado
        ? `Comunicado de ${evento}: ${material.titulo}.\n\n${material.texto}\n\nVeja em: ${onde}`
        : `Tem material novo de ${evento}: ${material.titulo}. Baixe e compartilhe com o seu link: ${onde}`;
    return (
        <CascaDoModalDeMembros
            isOpen
            titulo="Avisar a rede"
            alterado={false}
            onFechar={onFechar}
            rodape={() => (
                <>
                    <Button
                        size="lg"
                        color="secondary"
                        onClick={() => {
                            navigator.clipboard?.writeText(mensagem).then(
                                () => {
                                    onAvisou();
                                    toast.success("Mensagem copiada. Cole no grupo do WhatsApp.");
                                    onFechar();
                                },
                                () => toast.error("Não foi possível copiar. Selecione a mensagem e copie."),
                            );
                        }}
                    >
                        Copiar mensagem
                    </Button>
                    <Button
                        size="lg"
                        onClick={() => {
                            window.open(`https://wa.me/?text=${encodeURIComponent(mensagem)}`, "_blank", "noopener");
                            onAvisou();
                            onFechar();
                        }}
                    >
                        Abrir no WhatsApp
                    </Button>
                </>
            )}
        >
            <p className="rounded-lg bg-secondary px-3 py-2.5 text-sm break-words whitespace-pre-line text-primary">{mensagem}</p>
            <p className="text-sm text-tertiary">{grupos.length ? `${material.comunicado ? "Este comunicado" : "Este material"} é para: ${grupos.join(", ")}.` : "Nenhum grupo ativo recebe este envio."} Você escolhe para quem mandar.</p>
        </CascaDoModalDeMembros>
    );
}
