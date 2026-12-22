import { useState } from "react";
import { UploadCloud02 } from "@untitledui/icons";
import { toast } from "sonner";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import { Select } from "@/components/base/select/select";
import { TextArea } from "@/components/base/textarea/textarea";
import type { ArquivoDeMaterial, MaterialDeDivulgacao } from "@/plataforma";
import { guardarArquivo, problemaDoArquivo, situacaoDoMaterial } from "@/plataforma/materiais-de-divulgacao";
import { CascaDoModalDeMembros } from "../../components/CriarMembroModal";

type Formato = "story" | "feed";
const FORMATOS: Array<{ id: Formato; rotulo: string }> = [
    { id: "story", rotulo: "Story (vertical)" },
    { id: "feed", rotulo: "Feed (quadrado ou horizontal)" },
];

const doisDigitos = (n: number) => String(n).padStart(2, "0");
const diaLocal = (d: Date) => `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`;
const horaLocal = (d: Date) => `${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}`;

/**
 * Publicar, editar ou substituir uma peça (MAT-02 a MAT-06). `substitui`: a peça antiga, que sai
 * de circulação quando a nova for salva.
 */
export function ModalDeMaterial({
    inicial,
    comunicado = false,
    substitui,
    grupos,
    onSalvar,
    onFechar,
}: {
    inicial?: MaterialDeDivulgacao;
    /** Recado só de texto: título e mensagem, sem peça (MAT-10). */
    comunicado?: boolean;
    substitui?: MaterialDeDivulgacao;
    grupos: Array<{ id: string; nome: string }>;
    onSalvar: (m: MaterialDeDivulgacao) => Promise<unknown>;
    onFechar: () => void;
}) {
    const base = inicial ?? substitui;
    const agendadoAntes = !!inicial && situacaoDoMaterial(inicial) === "agendado";
    const [titulo, setTitulo] = useState(base?.titulo ?? "");
    const [texto, setTexto] = useState(base?.texto ?? "");
    const [orientacao, setOrientacao] = useState(base?.orientacao ?? "");
    const [pecas, setPecas] = useState<Partial<Record<Formato, ArquivoDeMaterial | File>>>({ story: inicial?.story, feed: inicial?.feed });
    const [recusa, setRecusa] = useState<Partial<Record<Formato, string>>>({});
    const [publico, setPublico] = useState<"todos" | "alguns">(base?.grupos ? "alguns" : "todos");
    const [marcados, setMarcados] = useState<string[]>(base?.grupos ?? []);
    const [quando, setQuando] = useState<"agora" | "programar">(agendadoAntes ? "programar" : "agora");
    const amanha = new Date(Date.now() + 86_400_000);
    const [data, setData] = useState(agendadoAntes ? diaLocal(new Date(inicial.liberarEm)) : diaLocal(amanha));
    const [hora, setHora] = useState(agendadoAntes ? horaLocal(new Date(inicial.liberarEm)) : "10:00");
    const [tentou, setTentou] = useState(false);
    const [enviando, setEnviando] = useState(false);
    const [mexeu, setMexeu] = useState(false);

    const quandoProgramado = new Date(`${data}T${hora || "00:00"}`);
    const erros = {
        titulo: titulo.trim() ? undefined : comunicado ? "Dê um título ao comunicado." : "Dê um nome para achar a peça depois.",
        mensagem: !comunicado || texto.trim() ? undefined : "Escreva a mensagem.",
        peca: comunicado || pecas.story || pecas.feed ? undefined : "Envie ao menos uma peça, story ou feed.",
        grupos: publico === "alguns" && !marcados.length ? "Marque ao menos um grupo." : undefined,
        quando: quando === "programar" && !(quandoProgramado.getTime() > Date.now()) ? "Escolha uma data e hora que ainda não passaram." : undefined,
    };
    const erro = (k: "titulo" | "mensagem" | "quando") => (tentou ? erros[k] : undefined);

    const escolher = (formato: Formato, f: File | undefined) => {
        if (!f) return;
        const problema = problemaDoArquivo(f);
        setRecusa((r) => ({ ...r, [formato]: problema ?? undefined }));
        if (!problema) {
            setPecas((p) => ({ ...p, [formato]: f }));
            setMexeu(true);
        }
    };

    const salvar = async () => {
        if (Object.values(erros).some(Boolean)) return setTentou(true);
        setEnviando(true);
        try {
            const guardar = async (x: ArquivoDeMaterial | File | undefined) => (x instanceof File ? await guardarArquivo(x) : x);
            await onSalvar({
                id: inicial?.id ?? `mat_${crypto.randomUUID()}`,
                comunicado: comunicado || undefined,
                titulo: titulo.trim(),
                texto: texto.trim(),
                orientacao: orientacao.trim(),
                story: await guardar(pecas.story),
                feed: await guardar(pecas.feed),
                grupos: publico === "todos" ? null : marcados,
                liberarEm: quando === "programar" ? quandoProgramado.toISOString() : inicial && !agendadoAntes ? inicial.liberarEm : new Date().toISOString(),
                avisadoEm: inicial?.avisadoEm,
                substituidoEm: inicial?.substituidoEm,
                criadoEm: inicial?.criadoEm ?? new Date().toISOString(),
            });
            onFechar();
        } catch {
            setEnviando(false);
            toast.error("Não foi possível enviar o arquivo. O que você preencheu continua aqui: tente de novo.");
        }
    };

    return (
        <CascaDoModalDeMembros
            isOpen
            titulo={comunicado ? (inicial ? "Editar comunicado" : "Novo comunicado") : substitui ? "Publicar versão nova" : inicial ? "Editar material" : "Novo material"}
            alterado={mexeu}
            onFechar={onFechar}
            largura="sm:max-w-[640px]"
            rodape={(pedirParaFechar) => (
                <>
                    <Button size="lg" color="secondary" onClick={pedirParaFechar} isDisabled={enviando}>
                        Cancelar
                    </Button>
                    <Button size="lg" onClick={() => void salvar()} isLoading={enviando} showTextWhileLoading>
                        {quando === "programar" ? "Programar" : inicial ? "Salvar" : "Publicar"}
                    </Button>
                </>
            )}
        >
            {/* Qualquer digitação conta como mudança, para o fechar perguntar antes. */}
            <div className="flex flex-col gap-5" onInput={() => setMexeu(true)}>
                {substitui && <p className="text-sm text-tertiary">Ao salvar, “{substitui.titulo}” passa a aparecer como substituída para a rede.</p>}
                <Input label={comunicado ? "Título" : "Nome do material"} isRequired value={titulo} onChange={setTitulo} placeholder={comunicado ? "Ex.: Portões abrem mais cedo" : "Ex.: Virada para o 2º lote"} isInvalid={!!erro("titulo")} hint={erro("titulo")} />

                {comunicado ? (
                    <TextArea label="Mensagem" isRequired value={texto} onChange={setTexto} rows={4} isInvalid={!!erro("mensagem")} hint={erro("mensagem") ?? "É um recado para quem vende, não um texto para postar."} />
                ) : (
                    <>
                        <fieldset className="flex flex-col gap-2">
                            <legend className="mb-1.5 text-sm font-medium text-secondary">Peças</legend>
                            <div className="grid gap-3 sm:grid-cols-2">
                                {FORMATOS.map((f) => {
                                    const peca = pecas[f.id];
                                    return (
                                        <div key={f.id} className="flex flex-col gap-1.5">
                                            <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl p-3 text-center ring-1 ring-primary ring-inset focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus-ring hover:bg-primary_hover">
                                                <UploadCloud02 className="size-5 text-fg-quaternary" aria-hidden="true" />
                                                <span className="text-sm font-semibold text-secondary">{f.rotulo}</span>
                                                <span className="max-w-full truncate text-xs text-tertiary">{peca ? ("nome" in peca ? peca.nome : peca.name) : "Imagem ou vídeo, até 50 MB"}</span>
                                                <input type="file" accept="image/*,video/*" className="sr-only" onChange={(e) => escolher(f.id, e.target.files?.[0])} />
                                            </label>
                                            {recusa[f.id] && (
                                                <p role="alert" className="text-sm text-error-primary">
                                                    {recusa[f.id]}
                                                </p>
                                            )}
                                            {peca && (
                                                <Button size="sm" color="link-gray" className="self-start" onClick={() => (setPecas((p) => ({ ...p, [f.id]: undefined })), setMexeu(true))}>
                                                    Tirar {f.id}
                                                </Button>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                            {tentou && erros.peca && <p className="text-sm text-error-primary">{erros.peca}</p>}
                            <p className="text-sm text-tertiary">A arte vai como você enviou. Não coloque link nela: cada vendedor usa o próprio.</p>
                        </fieldset>

                        <TextArea label="Texto sugerido (opcional)" value={texto} onChange={setTexto} rows={3} hint="O link de cada vendedor entra depois do texto." />
                        <TextArea label="Orientação (opcional)" value={orientacao} onChange={setOrientacao} rows={3} placeholder="Onde postar, quem marcar e onde não divulgar" />
                    </>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                    <Select
                        label="Quem recebe"
                        selectedKey={publico}
                        onSelectionChange={(k) => k && (setPublico(k as "todos" | "alguns"), setMexeu(true))}
                        items={[
                            { id: "todos", label: "Todos os comissários" },
                            { id: "alguns", label: "Alguns grupos" },
                        ]}
                    >
                        {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                    </Select>
                    <Select
                        label="Quando a rede vê"
                        selectedKey={quando}
                        onSelectionChange={(k) => k && (setQuando(k as "agora" | "programar"), setMexeu(true))}
                        items={[
                            { id: "agora", label: "Assim que publicar" },
                            { id: "programar", label: "Em data e hora" },
                        ]}
                    >
                        {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                    </Select>
                </div>

                {publico === "alguns" && (
                    <fieldset className="flex flex-col gap-2">
                        <legend className="mb-1.5 text-sm font-medium text-secondary">Grupos</legend>
                        <div className="flex max-h-48 flex-col gap-3 overflow-y-auto">
                            {grupos.map((g) => (
                                <Checkbox
                                    key={g.id}
                                    label={g.nome}
                                    isSelected={marcados.includes(g.id)}
                                    onChange={(v) => (setMarcados((m) => (v ? [...m, g.id] : m.filter((x) => x !== g.id))), setMexeu(true))}
                                />
                            ))}
                        </div>
                        {!grupos.length && <p className="text-sm text-tertiary">Este evento ainda não tem comissário.</p>}
                        {tentou && erros.grupos && <p className="text-sm text-error-primary">{erros.grupos}</p>}
                    </fieldset>
                )}

                {quando === "programar" && (
                    <div className="grid grid-cols-2 gap-4">
                        <Input label="Data" type="date" isRequired value={data} onChange={setData} isInvalid={!!erro("quando")} hint={erro("quando")} />
                        <Input label="Hora" type="time" isRequired value={hora} onChange={setHora} isInvalid={!!erro("quando")} />
                    </div>
                )}
            </div>
        </CascaDoModalDeMembros>
    );
}
