import { useEffect, useState } from "react";
// import { Edit05, XClose } from "@untitledui/icons"; (o XClose era dos assentos do painel de antes)
import { Edit05 } from "@untitledui/icons";
import { ButtonGroup, ButtonGroupItem } from "@/components/base/button-group/button-group";
// import { ToggleButton as AriaToggleButton } from "react-aria-components"; (painel de antes)
import { Dialog, Modal, ModalOverlay, SlideoutMenu } from "@/components/application/slideout-menus/slideout-menu";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
// import { Toggle } from "@/components/base/toggle/toggle"; (painel de antes)
// import { POR_FILA, detalheDosBloqueios, filasDoSetor, idDoAssento, resumoDosBloqueios, setoresDoMapa } from "../data/setores-do-mapa"; (painel de antes)
import { detalheDosBloqueios, resumoDosBloqueios } from "../data/setores-do-mapa";
import { cx } from "@/utils/cx";
// import { DesenhoDoMapa } from "./desenho-do-mapa"; (painel de antes)
import { MapaDeAssentos } from "./desenho-do-mapa";
import { Surgir } from "./movimento";

/**
 * O mapa de assentos por sessão (21/12/2026, pedido do Victor: "mapa de assento marcado por sessão, onde posso
 * editar o mapa para bloquear setores em sessões específicas"). Com um mapa de assentos escolhido e o evento em
 * sessões, uma caixa diz se o mesmo mapa vale em todas, marcada de saída: é o caso comum. Desmarcada, cada sessão
 * ganha o seu "Editar mapa", um botão terciário com ícone, que abre o mapa num slideout: toca-se no setor e ele fica
 * bloqueado ou liberado só naquela sessão.
 *
 * `bloqueios` guarda, por sessão (o início "AAAA-MM-DDTHH:MM"), os setores fora de venda.
 */
export function MapaPorSessao({
    mapaId,
    nomeDoMapa,
    sessoes,
    mesmoMapa,
    onMesmoMapa,
    bloqueios,
    onBloqueios,
}: {
    mapaId: string;
    nomeDoMapa: string;
    sessoes: string[];
    mesmoMapa: boolean;
    onMesmoMapa: (v: boolean) => void;
    bloqueios: Record<string, string[]>;
    onBloqueios: (v: Record<string, string[]>) => void;
}) {
    const [editando, setEditando] = useState<string | null>(null);
    const abrir = (s: string) => setEditando(s);

    return (
        <div className="flex flex-col">
            <Checkbox size="sm" label="Usar o mesmo mapa em todas as sessões" isSelected={mesmoMapa} onChange={onMesmoMapa} />
            <Surgir visivel={!mesmoMapa} gap={12}>
                <ul className="flex flex-col" aria-label="Mapa de cada sessão">
                    {sessoes.map((s) => {
                        return (
                            <li key={s} className="flex min-h-11 items-center gap-3">
                                <span className="min-w-0 flex-1 text-sm font-medium text-secondary">{sessaoPorExtenso(s)}</span>
                                <span className="text-sm text-tertiary">{resumoDosBloqueios(mapaId, bloqueios[s] ?? [])}</span>
                                <Button size="sm" color="tertiary" iconLeading={Edit05} aria-label={`Editar mapa da sessão de ${sessaoPorExtenso(s)}`} onClick={() => abrir(s)}>
                                    Editar mapa
                                </Button>
                            </li>
                        );
                    })}
                </ul>
            </Surgir>

            <EditorDeSetores
                aberto={editando !== null}
                titulo="Mapa da sessão"
                descricao={editando ? `${sessaoPorExtenso(editando)}, no mapa ${nomeDoMapa}. Clique num setor ou num assento para bloquear nesta sessão.` : ""}
                rotuloDoBloqueio="Bloqueado nesta sessão"
                salvar="Salvar mapa da sessão"
                mapaId={mapaId}
                bloqueados={editando ? (bloqueios[editando] ?? []) : []}
                onSalvar={(b) => {
                    if (editando) onBloqueios({ ...bloqueios, [editando]: b });
                    setEditando(null);
                }}
                onFechar={() => setEditando(null)}
            />
        </div>
    );
}

/**
 * O mapa num slideout, com os setores clicáveis (21/12/2026, pedido do Victor: "só abrir um slideout com a edição
 * também, onde eu clico no setor e posso definir como bloqueado ou não para a sessão"). Serve à sessão do
 * cronograma e, no evento recorrente, ao dia da semana. O que se marca é rascunho: só vale ao salvar.
 */
export function EditorDeSetores({
    aberto,
    titulo,
    descricao,
    rotuloDoBloqueio,
    salvar,
    mapaId,
    bloqueados,
    rotuloDeTodos,
    onSalvar,
    onFechar,
}: {
    aberto: boolean;
    titulo: string;
    descricao: string;
    rotuloDoBloqueio: string;
    salvar: string;
    mapaId: string;
    bloqueados: string[];
    /** Com rótulo, a caixa de usar o mesmo mapa nos outros dias, no rodapé (21/12/2026, Design Weekly). */
    rotuloDeTodos?: string;
    onSalvar: (bloqueados: string[], emTodos: boolean) => void;
    onFechar: () => void;
}) {
    const [rascunho, setRascunho] = useState<string[]>([]);
    const [emTodos, setEmTodos] = useState(false);
    // Cada abertura começa do que está salvo, e a caixa de usar em todos, desmarcada.
    useEffect(() => {
        if (!aberto) return;
        setRascunho(bloqueados);
        setEmTodos(false);
    }, [aberto]); // eslint-disable-line react-hooks/exhaustive-deps

    // z-50, como o painel "Ver no calendário": aberto de dentro dele (EVT-241), o editor vem por cima e não atrás.
    return (
        <ModalOverlay isOpen={aberto} onOpenChange={(a) => !a && onFechar()} isDismissable className="z-50">
            <Modal className="max-w-[1040px]">
                <Dialog aria-labelledby="titulo-editor-de-setores">
                    <SlideoutMenu.Header onClose={onFechar} className="flex flex-col gap-1 pr-14 pb-5 md:pr-16">
                        <h2 id="titulo-editor-de-setores" className="text-lg font-semibold text-primary">
                            {titulo}
                        </h2>
                        <p className="text-sm text-tertiary">{descricao}</p>
                    </SlideoutMenu.Header>
                    <SlideoutMenu.Content className="pb-6">
                        <PainelDeSetores mapaId={mapaId} bloqueados={rascunho} onChange={setRascunho} rotuloDoBloqueio={rotuloDoBloqueio} chave={aberto} />
                    </SlideoutMenu.Content>
                    {/* A caixa de usar em todos no rodapé, junto do salvar (21/12/2026, Design Weekly, Wander: "você pode pôr um
                        copiar para todos"). Era só `flex flex-col-reverse gap-3 sm:flex-row sm:justify-end` com os dois botões. */}
                    <SlideoutMenu.Footer className="mt-auto flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        {rotuloDeTodos ? <Checkbox size="sm" label={rotuloDeTodos} isSelected={emTodos} onChange={setEmTodos} /> : <span />}
                        <div className="flex flex-col-reverse gap-3 sm:flex-row">
                            <Button color="secondary" size="md" onClick={onFechar}>
                                Cancelar
                            </Button>
                            <Button color="primary" size="md" onClick={() => onSalvar(rascunho, emTodos)}>
                                {salvar}
                            </Button>
                        </div>
                    </SlideoutMenu.Footer>
                </Dialog>
            </Modal>
        </ModalOverlay>
    );
}

/**
 * O mapa desenhado, com zoom, em que se clica no setor para bloquear ele inteiro ou no assento para bloquear só ele, e
 * o resumo do que está fora de venda, com o "Liberar tudo" (21/12/2026, pedido do Victor: "o mapa de assento, permita
 * zoom e algo mais interativo, além de usar mais cores"). Controlado: quem usa guarda o rascunho.
 */
function PainelDeSetores({
    mapaId,
    bloqueados: rascunho,
    onChange,
}: {
    mapaId: string;
    bloqueados: string[];
    onChange: (b: string[]) => void;
    rotuloDoBloqueio?: string;
    chave?: unknown;
}) {
    return (
        <>
            <MapaDeAssentos mapaId={mapaId} bloqueados={rascunho} onChange={onChange} encher />
            <Surgir visivel={rascunho.length > 0}>
                <div className="flex items-start justify-between gap-4">
                    <p className="text-sm text-secondary">Fora de venda: {detalheDosBloqueios(mapaId, rascunho)}.</p>
                    <Button color="link-gray" size="sm" className="shrink-0" onClick={() => onChange([])}>
                        Liberar tudo
                    </Button>
                </div>
            </Surgir>
        </>
    );
}

// O painel de antes (setor escolhido com o "Bloqueado" e os assentos em filas de 12 embaixo do mapa), comentado desde
// 21/12/2026: o mapa desenhado, com o clique no setor ou no assento, o substituiu. Pendência em "Em aberto" no rules.md.
// /**
//  * O mapa com os setores clicáveis, o setor escolhido com o "bloqueado" e os assentos dele em filas, e o resumo do
//  * que está fora de venda. Controlado: quem usa guarda o rascunho. `chave` volta o setor escolhido a nenhum.
//  */
// function PainelDeSetores({
//     mapaId,
//     bloqueados: rascunho,
//     onChange,
//     rotuloDoBloqueio,
//     chave,
// }: {
//     mapaId: string;
//     bloqueados: string[];
//     onChange: (b: string[]) => void;
//     rotuloDoBloqueio: string;
//     chave?: unknown;
// }) {
//     const [setorAtual, setSetorAtual] = useState<string | null>(null);
//     const setores = setoresDoMapa(mapaId);
//     useEffect(() => setSetorAtual(null), [chave]);
//     return (
//         <>
//                         <div className="rounded-xl bg-secondary p-3">
//                             <DesenhoDoMapa mapaId={mapaId} bloqueados={rascunho} selecionado={setorAtual} onSelecionar={setSetorAtual} />
//                         </div>
//                         {(() => {
//                             const setor = setores.find((x) => x.id === setorAtual);
//                             if (!setor) return <p className="text-sm text-tertiary">Nenhum setor escolhido.</p>;
//                             const bloqueado = rascunho.includes(setor.id);
//                             return (
//                                 <div className="flex items-center justify-between gap-4">
//                                     <div className="flex min-w-0 flex-col">
//                                         <span className="text-md font-semibold text-primary">{setor.nome}</span>
//                                         <span className="text-sm text-tertiary">{setor.assentos.toLocaleString("pt-BR")} lugares</span>
//                                     </div>
//                                     <Toggle
//                                         size="sm"
//                                         label={rotuloDoBloqueio}
//                                         isSelected={bloqueado}
//                                         onChange={(v) => onChange(v ? [...rascunho, setor.id] : rascunho.filter((id) => id !== setor.id))}
//                                     />
//                                 </div>
//                             );
//                         })()}
//                         {(() => {
//                             // Os assentos do setor escolhido, para bloquear um a um (21/12/2026, pedido do Victor: "além de
//                             // bloquear setor, permita bloquear assento também"). Com o setor inteiro bloqueado, a grade some.
//                             const setor = setores.find((x) => x.id === setorAtual);
//                             if (!setor || rascunho.includes(setor.id)) return null;
//                             return (
//                                 <div className="flex flex-col gap-3">
//                                     <p className="text-sm text-tertiary">Ou toque nos assentos para bloquear só eles.</p>
//                                     <div role="group" aria-label={`Assentos de ${setor.nome}`} className="flex flex-col gap-1.5 overflow-x-auto pb-1">
//                                         {filasDoSetor(setor).map((fila) => (
//                                             <div key={fila} className="flex items-center gap-1.5">
//                                                 <span aria-hidden className="w-5 shrink-0 text-sm font-medium text-tertiary">
//                                                     {fila}
//                                                 </span>
//                                                 {Array.from({ length: POR_FILA }, (_, i) => {
//                                                     const id = idDoAssento(setor.id, fila, i + 1);
//                                                     const fora = rascunho.includes(id);
//                                                     return (
//                                                         <AriaToggleButton
//                                                             key={id}
//                                                             isSelected={fora}
//                                                             onChange={(v) => onChange(v ? [...rascunho, id] : rascunho.filter((x) => x !== id))}
//                                                             aria-label={`Fila ${fila}, assento ${i + 1}${fora ? ", bloqueado" : ""}`}
//                                                             className={cx(
//                                                                 "flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-sm font-medium outline-focus-ring transition duration-100 ease-linear focus-visible:outline-2 focus-visible:outline-offset-2",
//                                                                 fora
//                                                                     ? "border border-dashed border-primary bg-tertiary text-quaternary"
//                                                                     : "bg-brand-secondary text-brand-secondary hover:opacity-80",
//                                                             )}
//                                                         >
//                                                             {fora ? <XClose aria-hidden className="size-4" /> : i + 1}
//                                                         </AriaToggleButton>
//                                                     );
//                                                 })}
//                                             </div>
//                                         ))}
//                                     </div>
//                                 </div>
//                             );
//                         })()}
//                         {rascunho.length > 0 && <p className="text-sm text-secondary">Fora de venda: {detalheDosBloqueios(mapaId, rascunho)}.</p>}
//         </>
//     );
// }

/**
 * O mapa de um dia do cronograma (21/12/2026, pedido do Victor, com as referências do Fanbase e do Eventbrite: o
 * ajuste fica na própria data, e não numa lista à parte embaixo do mapa). Com mais de um horário no dia, os horários
 * em botões no topo escolhem a sessão; o rascunho é de todas as sessões do dia e vale junto, ao salvar.
 */
export function EditorDoDia({
    aberto,
    titulo,
    nomeDoMapa,
    mapaId,
    sessoes,
    todasAsSessoes = [],
    bloqueios,
    onSalvar,
    onFechar,
}: {
    aberto: boolean;
    titulo: string;
    nomeDoMapa: string;
    mapaId: string;
    /** As sessões do dia: a chave do bloqueio e a hora. */
    sessoes: { chave: string; hora: string }[];
    /** As chaves de todas as sessões do evento: com mais de um dia, o rodapé oferece usar o mapa em todas. */
    todasAsSessoes?: string[];
    bloqueios: Record<string, string[]>;
    onSalvar: (b: Record<string, string[]>) => void;
    onFechar: () => void;
}) {
    const [rascunho, setRascunho] = useState<Record<string, string[]>>({});
    const [atual, setAtual] = useState("");
    const [emTodas, setEmTodas] = useState(false);
    useEffect(() => {
        if (!aberto) return;
        setRascunho(Object.fromEntries(sessoes.map((x) => [x.chave, bloqueios[x.chave] ?? []])));
        setAtual(sessoes[0]?.chave ?? "");
        setEmTodas(false);
    }, [aberto]); // eslint-disable-line react-hooks/exhaustive-deps
    // Usar em todas: o que está na tela (a sessão escolhida) vale para cada sessão do evento (21/12/2026, Design Weekly).
    const outrasSessoes = todasAsSessoes.some((k) => !sessoes.some((x) => x.chave === k));
    const salvar = () =>
        onSalvar(emTodas ? { ...bloqueios, ...Object.fromEntries(todasAsSessoes.map((k) => [k, rascunho[atual] ?? []])) } : { ...bloqueios, ...rascunho });
    const varias = sessoes.length > 1;
    const hora = sessoes.find((x) => x.chave === atual)?.hora;

    return (
        <ModalOverlay isOpen={aberto} onOpenChange={(a) => !a && onFechar()} isDismissable>
            <Modal className="max-w-[1040px]">
                <Dialog aria-labelledby="titulo-editor-do-dia">
                    <SlideoutMenu.Header onClose={onFechar} className="flex flex-col gap-1 pr-14 pb-5 md:pr-16">
                        <h2 id="titulo-editor-do-dia" className="text-lg font-semibold text-primary">
                            {titulo}
                        </h2>
                        <p className="text-sm text-tertiary">{`No mapa ${nomeDoMapa}. Clique num setor ou num assento para bloquear${varias ? " na sessão escolhida" : ""}.`}</p>
                    </SlideoutMenu.Header>
                    <SlideoutMenu.Content className="pb-6">
                        {varias && (
                            <ButtonGroup size="sm" aria-label="Sessão" selectedKeys={new Set([atual])} onSelectionChange={(k) => k.size && setAtual(String([...k][0]))}>
                                {sessoes.map((x) => (
                                    <ButtonGroupItem key={x.chave} id={x.chave}>
                                        {`${x.hora}${(rascunho[x.chave] ?? []).length ? " (com bloqueio)" : ""}`}
                                    </ButtonGroupItem>
                                ))}
                            </ButtonGroup>
                        )}
                        {atual && (
                            <PainelDeSetores
                                mapaId={mapaId}
                                bloqueados={rascunho[atual] ?? []}
                                onChange={(b) => setRascunho((r) => ({ ...r, [atual]: b }))}
                                rotuloDoBloqueio={varias && hora ? `Bloqueado na sessão das ${hora}` : "Bloqueado nesta sessão"}
                                chave={atual}
                            />
                        )}
                    </SlideoutMenu.Content>
                    {/* Com o usar em todas as sessões no rodapé (21/12/2026, Design Weekly). Era só os dois botões, com
                        `flex flex-col-reverse gap-3 sm:flex-row sm:justify-end` e `onClick={() => onSalvar({ ...bloqueios, ...rascunho })}`. */}
                    <SlideoutMenu.Footer className="mt-auto flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        {outrasSessoes ? <Checkbox size="sm" label="Usar em todas as sessões" isSelected={emTodas} onChange={setEmTodas} /> : <span />}
                        <div className="flex flex-col-reverse gap-3 sm:flex-row">
                            <Button color="secondary" size="md" onClick={onFechar}>
                                Cancelar
                            </Button>
                            <Button color="primary" size="md" onClick={salvar}>
                                Salvar mapa do dia
                            </Button>
                        </div>
                    </SlideoutMenu.Footer>
                </Dialog>
            </Modal>
        </ModalOverlay>
    );
}

/** "sáb., 20 de mar., às 22:00". */
function sessaoPorExtenso(s: string) {
    const d = new Date(`${s.slice(0, 10)}T12:00`);
    const dia = new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "numeric", month: "short" }).format(d);
    return `${dia.charAt(0).toUpperCase()}${dia.slice(1)}, às ${s.slice(11, 16)}`;
}
