import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { UploadCloud02 } from "@untitledui/icons";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import { Select } from "@/components/base/select/select";
import { Toggle } from "@/components/base/toggle/toggle";
import { TextArea } from "@/components/base/textarea/textarea";
import { comProposta, gravarModelos, temVendaNoGrupo, termosDoGrupo, DICA_PAGAMENTO, ROTULO_PAGAMENTO, SEM_META, temMeta, textoDasMetas, termosDoModelo, diferencasDoModelo, type FormaDePagamento, type ModeloDeProposta, type PropostaNoGrupo, type TermosDaProposta } from "@/plataforma/base-de-comissarios";
import { alterarGrupo, useEstadoComissarios, type IngressoPlano } from "@/plataforma/comissarios";
import type { GrupoEquipe } from "@/plataforma/equipe";
import { useColecao } from "@/plataforma";
import { RadioButton, RadioGroup } from "@/components/base/radio-buttons/radio-buttons";
import { CampoPreco } from "../../itens/components/comuns";
import { CascaDoModalDeMembros } from "../../components/CriarMembroModal";
import { textoComissao, textoDesconto } from "./comuns";
import { CampoPercentual, EditorDeCondicoes, validarCondicoes } from "./condicoes";
import { EditorDeMetas, metasValidas } from "./metas";

/* ------------------------------------------------------------------ */
/*  Proposta a quem vende (BAS-63): o modelo da organização, o mesmo   */
/*  editor no evento e a exceção de cada comissário.                   */
/* ------------------------------------------------------------------ */

export const termosValidos = (t: TermosDaProposta) => Object.keys(validarCondicoes(t.condicoes)).length === 0 && t.pagamento.length > 0 && metasValidas(t.metas);

export const linhasDaProposta = (t: TermosDaProposta): [string, string][] => [
    ["Comissão", textoComissao(t.condicoes)],
    ...(Object.keys(t.condicoes.porSetor ?? {}).length
        ? ([["Comissão por setor", Object.entries(t.condicoes.porSetor!).map(([setor, v]) => `${setor}: ${textoComissao({ tipo: t.condicoes.tipo, comissao: v })}`).join("; ")]] as [string, string][])
        : []),
    ["Desconto para quem compra", textoDesconto(t.condicoes)],
    ...(Object.keys(t.condicoes.descontoPorSetor ?? {}).length
        ? ([["Desconto por setor", Object.entries(t.condicoes.descontoPorSetor!).map(([setor, v]) => `${setor}: ${String(v).replace(".", ",")}%`).join("; ")]] as [string, string][])
        : []),
    ["O que conta para a comissão", t.condicoes.categorias ? `Só ${new Intl.ListFormat("pt-BR").format(t.condicoes.categorias)}. Produtos e combos não contam.` : "Todos os ingressos. Produtos e combos não contam."],
    ["Formas de pagamento", t.pagamento.map((f) => ROTULO_PAGAMENTO[f]).join(", ") || "A combinar"],
    ["Contrato", t.contrato || "Sem contrato"],
    ["Taxas e combinações", t.taxas || "Nenhuma"],
    ["Metas", textoDasMetas(t.metas)],
    ["Se a proposta mudar", textoDoAceite(t.aceiteObrigatorio)],
];

export function ResumoDaProposta({ termos }: { termos: TermosDaProposta }) {
    return (
        <dl className="grid gap-4 sm:grid-cols-2">
            {linhasDaProposta(termos).map(([rotulo, valor]) => (
                <div key={rotulo} className="min-w-0">
                    <dt className="text-sm text-tertiary">{rotulo}</dt>
                    <dd className="text-sm font-medium break-words text-primary">{valor}</dd>
                </div>
            ))}
        </dl>
    );
}

/** "Modelo Padrão" ou o selo da exceção com o que mudou. */
export function SeloDaProposta({ nome, original, atual }: { nome: string; original: TermosDaProposta; atual: TermosDaProposta }) {
    const difere = diferencasDoModelo(original, atual);
    if (difere.length === 0) return <span className="text-sm text-tertiary">Modelo {nome}</span>;
    return (
        <span className="flex flex-wrap items-center gap-2 text-sm text-tertiary">
            <Badge size="sm" type="pill-color" color="warning">
                Exceção
            </Badge>
            Difere do modelo {nome} em {new Intl.ListFormat("pt-BR").format(difere)}.
        </span>
    );
}

export function EditorDeTermos({ valor, onChange, mostrarErros, ingressos }: { valor: TermosDaProposta; onChange: (t: TermosDaProposta) => void; mostrarErros: boolean; ingressos: IngressoPlano[] }) {
    return (
        <div className="flex flex-col gap-5">
            <EditorDeCondicoes valor={valor.condicoes} onChange={(condicoes) => onChange({ ...valor, condicoes })} erros={validarCondicoes(valor.condicoes)} mostrarErros={mostrarErros} />
            <ComissaoPorSetor valor={valor} onChange={onChange} setores={[...new Set(ingressos.map((i) => i.setor))]} />
            <DescontoPorSetor valor={valor} onChange={onChange} setores={[...new Set(ingressos.map((i) => i.setor))]} />
            <CategoriasQueContam valor={valor} onChange={onChange} categorias={[...new Set(ingressos.map((i) => i.nome))]} />
            <fieldset className="flex flex-col gap-3 border-t border-secondary pt-5">
                <legend className="float-left mb-1.5 w-full text-sm font-medium text-secondary">Formas de pagamento</legend>
                {(Object.keys(ROTULO_PAGAMENTO) as FormaDePagamento[]).map((f) => (
                    <Checkbox key={f} label={ROTULO_PAGAMENTO[f]} hint={DICA_PAGAMENTO[f]} isSelected={valor.pagamento.includes(f)} onChange={(v) => onChange({ ...valor, pagamento: v ? [...valor.pagamento, f] : valor.pagamento.filter((p) => p !== f) })} />
                ))}
                {mostrarErros && valor.pagamento.length === 0 && <p className="text-sm text-error-primary">Marque ao menos uma forma de pagamento.</p>}
            </fieldset>
            <label className="flex cursor-pointer items-center gap-2 self-start rounded-lg px-3 py-2 text-sm font-semibold break-all text-secondary ring-1 ring-primary ring-inset focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus-ring hover:bg-primary_hover">
                <UploadCloud02 className="size-4 shrink-0 text-fg-quaternary" aria-hidden="true" />
                {valor.contrato || "Anexar contrato (opcional)"}
                <input type="file" accept=".pdf,image/*" className="sr-only" onChange={(e) => onChange({ ...valor, contrato: e.target.files?.[0]?.name ?? valor.contrato })} />
            </label>
            <TextArea label="Taxas e outras combinações (opcional)" rows={2} value={valor.taxas ?? ""} onChange={(taxas) => onChange({ ...valor, taxas: taxas || undefined })} />
            <Toggle
                label="Exigir o aceite para mudar esta proposta"
                hint="Vale em evento à venda. O comissário vê isso no convite."
                isSelected={valor.aceiteObrigatorio ?? true}
                onChange={(aceiteObrigatorio) => onChange({ ...valor, aceiteObrigatorio })}
            />
            <div className="border-t border-secondary pt-5">
                <EditorDeMetas ingressos={ingressos} valor={valor.metas} onChange={(metas) => onChange({ ...valor, metas })} mostrarErros={mostrarErros} />
                {temMeta(valor.metas) && <p className="mt-3 text-sm text-tertiary">{textoDasMetas(valor.metas)}.</p>}
            </div>
        </div>
    );
}

/** Condição que varia por setor do evento: hipótese a testar (BAS-73). */
function ComissaoPorSetor({ valor, onChange, setores }: { valor: TermosDaProposta; onChange: (t: TermosDaProposta) => void; setores: string[] }) {
    const c = valor.condicoes;
    const [ligado, setLigado] = useState(!!c.porSetor);
    if (setores.length < 2) return null;
    const mudar = (porSetor: Record<string, number> | undefined) => onChange({ ...valor, condicoes: { ...c, porSetor: porSetor && Object.keys(porSetor).length ? porSetor : undefined } });
    return (
        <div className="flex flex-col gap-4 border-t border-secondary pt-5">
            <div className="flex flex-wrap items-center gap-2">
                <Toggle
                    label="Comissão diferente por setor"
                    hint="Setor em branco usa a comissão acima."
                    isSelected={ligado}
                    onChange={(v) => {
                        setLigado(v);
                        if (!v) mudar(undefined);
                    }}
                />
                <Hipotese />
            </div>
            {ligado && (
                <div className="grid gap-4 md:grid-cols-2">
                    {setores.map((s) => {
                        const onSetor = (v: number) => {
                            const { [s]: _, ...resto } = c.porSetor ?? {};
                            mudar(v > 0 ? { ...resto, [s]: v } : resto);
                        };
                        return c.tipo === "percentual" ? (
                            <CampoPercentual key={s} label={s} valor={c.porSetor?.[s] ?? null} onChange={onSetor} />
                        ) : (
                            <CampoPreco key={s} label={s} valor={c.porSetor?.[s] ?? 0} onChange={onSetor} />
                        );
                    })}
                </div>
            )}
        </div>
    );
}

/** Desconto de quem compra, diferente em cada setor do evento (BAS-78). */
function DescontoPorSetor({ valor, onChange, setores }: { valor: TermosDaProposta; onChange: (t: TermosDaProposta) => void; setores: string[] }) {
    const c = valor.condicoes;
    const [ligado, setLigado] = useState(!!c.descontoPorSetor);
    if (setores.length < 2 || c.desconto === null || c.tipo === "acrescimo") return null;
    const mudar = (porSetor: Record<string, number> | undefined) => onChange({ ...valor, condicoes: { ...c, descontoPorSetor: porSetor && Object.keys(porSetor).length ? porSetor : undefined } });
    return (
        <div className="flex flex-col gap-4 border-t border-secondary pt-5">
            <Toggle
                label="Desconto diferente por setor"
                hint="Setor em branco usa o desconto acima."
                isSelected={ligado}
                onChange={(v) => {
                    setLigado(v);
                    if (!v) mudar(undefined);
                }}
            />
            {ligado && (
                <div className="grid gap-4 md:grid-cols-2">
                    {setores.map((s) => (
                        <CampoPercentual
                            key={s}
                            label={`Desconto, ${s}`}
                            valor={c.descontoPorSetor?.[s] ?? null}
                            onChange={(v) => {
                                const { [s]: _, ...resto } = c.descontoPorSetor ?? {};
                                mudar(v > 0 && v < 100 ? { ...resto, [s]: v } : resto);
                            }}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

/** Quais categorias de ingresso geram comissão. O modelo não tem evento: escolhe ao aplicar (BAS-77). */
function CategoriasQueContam({ valor, onChange, categorias }: { valor: TermosDaProposta; onChange: (t: TermosDaProposta) => void; categorias: string[] }) {
    const c = valor.condicoes;
    const marcadas = c.categorias ?? categorias;
    return (
        <fieldset className="flex flex-col gap-3 border-t border-secondary pt-5">
            <legend className="float-left mb-1.5 w-full text-sm font-medium text-secondary">Categorias que contam para a comissão</legend>
            {categorias.map((nome) => (
                <Checkbox
                    key={nome}
                    label={nome}
                    isSelected={marcadas.includes(nome)}
                    // A última marcada não sai: sem categoria não haveria comissão.
                    isDisabled={marcadas.length === 1 && marcadas[0] === nome}
                    onChange={(v) => {
                        const novas = v ? [...marcadas, nome] : marcadas.filter((x) => x !== nome);
                        onChange({ ...valor, condicoes: { ...c, categorias: categorias.every((x) => novas.includes(x)) ? undefined : novas } });
                    }}
                />
            ))}
            <p className="text-sm text-tertiary">{categorias.length ? "Produtos e combos não geram comissão." : "Ao ajustar a proposta num evento, você escolhe as categorias de ingresso. Produtos e combos não geram comissão."}</p>
        </fieldset>
    );
}

export const Hipotese = () => (
    <Badge size="sm" type="pill-color" color="warning">
        Hipótese em teste
    </Badge>
);

function Casca({ titulo, alterado, onFechar, onSalvar, extra, children }: { titulo: string; alterado: boolean; onFechar: () => void; onSalvar: () => void; extra?: ReactNode; children: ReactNode }) {
    return (
        <CascaDoModalDeMembros
            isOpen
            titulo={titulo}
            alterado={alterado}
            onFechar={onFechar}
            largura="sm:max-w-[640px]"
            rodape={(pedirParaFechar) => (
                <>
                    {extra}
                    <Button size="lg" color="secondary" onClick={pedirParaFechar}>
                        Cancelar
                    </Button>
                    <Button size="lg" onClick={onSalvar}>
                        Salvar
                    </Button>
                </>
            )}
        >
            {children}
        </CascaDoModalDeMembros>
    );
}

/** Criar ou editar um modelo da organização. */
export function ModalDeModelo({ organizacaoId, modelo, travado, onFechar }: { organizacaoId: string; modelo: ModeloDeProposta | null; travado?: boolean; onFechar: () => void }) {
    // Depois de duplicar, o mesmo modal passa a editar a cópia.
    const [copia, setCopia] = useState<ModeloDeProposta | null>(null);
    if (travado && modelo && !copia)
        return (
            <CascaDoModalDeMembros
                isOpen
                titulo={modelo.nome}
                alterado={false}
                onFechar={onFechar}
                largura="sm:max-w-[640px]"
                rodape={(pedirParaFechar) => (
                    <>
                        <Button size="lg" color="secondary" onClick={pedirParaFechar}>
                            Fechar
                        </Button>
                        <Button
                            size="lg"
                            onClick={() => {
                                const nova = { ...modelo, id: `modelo-${Date.now().toString(36)}`, nome: `${modelo.nome} (cópia)` };
                                gravarModelos(organizacaoId, (ms) => [...ms, nova]);
                                setCopia(nova);
                                toast.success("Modelo duplicado. Faça as mudanças na cópia.");
                            }}
                        >
                            Duplicar
                        </Button>
                    </>
                )}
            >
                <p className="rounded-xl bg-secondary px-4 py-3 text-sm text-secondary">Já há venda com este modelo, por isso ele não pode ser editado. Duplique, mude a cópia e vincule a quem precisar.</p>
                <ResumoDaProposta termos={modelo} />
            </CascaDoModalDeMembros>
        );
    return <FormularioDoModelo key={copia?.id} organizacaoId={organizacaoId} modelo={copia ?? modelo} onFechar={onFechar} />;
}

function FormularioDoModelo({ organizacaoId, modelo, onFechar }: { organizacaoId: string; modelo: ModeloDeProposta | null; onFechar: () => void }) {
    const inicial: ModeloDeProposta = modelo ?? { id: "", nome: "", condicoes: { tipo: "percentual", comissao: 10, desconto: null }, pagamento: ["plataforma"], metas: SEM_META };
    const [d, setD] = useState(inicial);
    const [tentou, setTentou] = useState(false);
    const salvar = () => {
        if (!d.nome.trim() || !termosValidos(d)) return setTentou(true);
        const pronto = { ...d, nome: d.nome.trim(), id: d.id || `modelo-${Date.now().toString(36)}` };
        // Só um modelo é o padrão (BAS-80).
        gravarModelos(organizacaoId, (ms) => (modelo ? ms.map((m) => (m.id === pronto.id ? pronto : m)) : [...ms, pronto]).map((m) => (pronto.padrao && m.id !== pronto.id ? { ...m, padrao: undefined } : m)));
        toast.success(modelo ? "Modelo salvo. Os eventos em que ele já foi aplicado não mudam." : "Modelo criado.");
        onFechar();
    };
    const excluir = () => {
        gravarModelos(organizacaoId, (ms) => ms.filter((m) => m.id !== d.id));
        toast.success("Modelo excluído. Os eventos em que ele já foi aplicado não mudam.");
        onFechar();
    };
    return (
        <Casca
            titulo={modelo ? "Editar modelo" : "Novo modelo de proposta"}
            alterado={JSON.stringify(d) !== JSON.stringify(inicial)}
            onFechar={onFechar}
            onSalvar={salvar}
            extra={
                modelo && (
                    <Button size="lg" color="tertiary-destructive" onClick={excluir}>
                        Excluir
                    </Button>
                )
            }
        >
            <Input label="Nome do modelo" isRequired value={d.nome} onChange={(nome) => setD((x) => ({ ...x, nome }))} isInvalid={tentou && !d.nome.trim()} hint={tentou && !d.nome.trim() ? "Dê um nome ao modelo." : "Só você vê o nome. O comissário vê as condições."} />
            <Toggle label="Modelo padrão" hint="Vem escolhido ao incluir comissários. Um evento pode usar outro." isSelected={!!d.padrao} onChange={(v) => setD((x) => ({ ...x, padrao: v || undefined }))} />
            <EditorDeTermos valor={d} onChange={(t) => setD((x) => ({ ...x, ...t }))} mostrarErros={tentou} ingressos={[]} />
        </Casca>
    );
}

export interface PropostaEscolhida {
    modeloId: string;
    modeloNome: string;
    original: TermosDaProposta;
    atual: TermosDaProposta;
}

/** A proposta de um comissário no evento: trocar de modelo, ajustar ou voltar ao modelo. */
export function ModalDeProposta({
    nome,
    inicial,
    modelos,
    aplicar,
    ingressos,
    onSalvar,
    onFechar,
}: {
    nome: string;
    inicial: PropostaEscolhida;
    modelos: ModeloDeProposta[];
    /** O modelo como vale neste evento (com as metas do evento). */
    aplicar: (m: ModeloDeProposta) => TermosDaProposta;
    ingressos: IngressoPlano[];
    onSalvar: (p: PropostaEscolhida) => void;
    onFechar: () => void;
}) {
    const [d, setD] = useState(inicial);
    const [tentou, setTentou] = useState(false);
    const opcoes = modelos.map((m) => ({ id: m.id, label: m.nome }));
    if (!opcoes.some((o) => o.id === inicial.modeloId)) opcoes.unshift({ id: inicial.modeloId, label: inicial.modeloNome });
    const trocar = (id: string) => {
        const m = modelos.find((x) => x.id === id);
        const original = m ? aplicar(m) : inicial.original;
        setD({ modeloId: id, modeloNome: m?.nome ?? inicial.modeloNome, original, atual: original });
    };
    return (
        <Casca
            titulo={`Proposta de ${nome}`}
            alterado={JSON.stringify(d) !== JSON.stringify(inicial)}
            onFechar={onFechar}
            onSalvar={() => (termosValidos(d.atual) ? onSalvar(d) : setTentou(true))}
        >
            <Select label="Modelo" selectedKey={d.modeloId} onSelectionChange={(k) => k && trocar(String(k))} items={opcoes}>
                {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
            </Select>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <SeloDaProposta nome={d.modeloNome} original={d.original} atual={d.atual} />
                {diferencasDoModelo(d.original, d.atual).length > 0 && (
                    <Button size="sm" color="link-color" onClick={() => setD((x) => ({ ...x, atual: termosDoModelo(x.original) }))}>
                        Voltar ao modelo
                    </Button>
                )}
            </div>
            <EditorDeTermos valor={d.atual} onChange={(atual) => setD((x) => ({ ...x, atual }))} mostrarErros={tentou} ingressos={ingressos} />
        </Casca>
    );
}

/** Onde a troca precisa de confirmação e aceite: evento à venda, com venda feita ou convite já aceito (BAS-71). */
export function useSituacaoDaProposta() {
    const { vendas } = useEstadoComissarios();
    const eventos = useColecao("eventos");
    return (g: GrupoEquipe) => {
        const status = eventos.find((e) => e.id === g.eventoId)?.status;
        const vendeu = temVendaNoGrupo(vendas, g);
        const aVenda = status === "publicado" || status === "privado";
        return { vendeu, exigeAceite: aVenda && (vendeu || !!g.conviteAceitoEm) };
    };
}

/** O que muda, linha a linha: [rótulo, antes, depois]. */
export function mudancasDaProposta(antes: TermosDaProposta, depois: TermosDaProposta): [string, string, string][] {
    const de = new Map(linhasDaProposta(antes));
    const para = new Map(linhasDaProposta(depois));
    return [...new Set([...de.keys(), ...para.keys()])].filter((r) => de.get(r) !== para.get(r)).map((r) => [r, de.get(r) ?? "Não há", para.get(r) ?? "Não há"]);
}

export function ListaDeMudancas({ mudancas }: { mudancas: [string, string, string][] }) {
    return (
        <dl className="flex flex-col gap-2">
            {mudancas.map(([rotulo, de, para]) => (
                <div key={rotulo} className="text-sm">
                    <dt className="text-tertiary">{rotulo}</dt>
                    <dd className="font-medium break-words text-primary">
                        <span className="text-tertiary line-through">{de}</span> <span aria-label="passa a ser">→</span> {para}
                    </dd>
                </div>
            ))}
        </dl>
    );
}

export interface AlvoDaTroca {
    grupo: GrupoEquipe;
    proposta: PropostaNoGrupo;
    termos: TermosDaProposta;
}

/** A produtora confere o que muda e decide o aceite e a pausa das vendas (BAS-71, BAS-72). */
export function ModalDeConfirmarTroca({ alvos, onFechar, onFeito }: { alvos: AlvoDaTroca[]; onFechar: () => void; onFeito: () => void }) {
    const situacao = useSituacaoDaProposta();
    const [vendas, setVendas] = useState("seguem");
    // Quem manda é a proposta em vigor, a que o comissário viu no convite (BAS-71).
    const precisaDeAceite = (a: AlvoDaTroca) => situacao(a.grupo).exigeAceite && (a.grupo.aceiteObrigatorio ?? true);
    const comAceite = alvos.filter(precisaDeAceite);
    const semAceite = alvos.filter((a) => situacao(a.grupo).exigeAceite && !precisaDeAceite(a));
    const confirmar = () => {
        for (const a of alvos) {
            alterarGrupo(a.grupo.id, (g) => (precisaDeAceite(a) ? { ...g, trocaDeProposta: { proposta: a.proposta, termos: a.termos, pedidaEm: new Date().toISOString(), pausarVendas: vendas === "param" } } : comProposta(g, a.termos, a.proposta)));
        }
        toast.success(comAceite.length ? "Troca pedida. Avise quem precisa aceitar pelo link do convite." : "Proposta trocada. Vale para as próximas vendas.");
        onFeito();
    };
    return (
        <CascaDoModalDeMembros
            isOpen
            titulo="Confirmar a troca"
            alterado={false}
            onFechar={onFechar}
            largura="sm:max-w-[640px]"
            rodape={(pedirParaFechar) => (
                <>
                    <Button size="lg" color="secondary" onClick={pedirParaFechar}>
                        Cancelar
                    </Button>
                    <Button size="lg" onClick={confirmar}>
                        Confirmar troca
                    </Button>
                </>
            )}
        >
            <ul className="flex flex-col divide-y divide-secondary">
                {alvos.map((a) => (
                    <li key={a.grupo.id} className="flex flex-col gap-2 py-3">
                        <p className="text-sm font-semibold text-primary">{a.grupo.nome}</p>
                        <ListaDeMudancas mudancas={mudancasDaProposta(termosDoGrupo(a.grupo), a.termos)} />
                    </li>
                ))}
            </ul>
            {alvos.some((a) => situacao(a.grupo).vendeu) && <p className="text-sm text-secondary">Cada um fica com a própria cópia da proposta: o modelo não muda, e as vendas feitas mantêm as condições da época.</p>}
            {semAceite.length > 0 && (
                <p className="text-sm text-secondary">
                    {semAceite.map((a) => a.grupo.nome).join(", ")}: a proposta atual não exige aceite, a nova vale na hora.
                </p>
            )}
            {comAceite.length > 0 && (
                <div className="flex flex-col gap-4 border-t border-secondary pt-5">
                    <p className="text-sm text-secondary">
                        {comAceite.length === 1 ? `${comAceite[0].grupo.nome} precisa aceitar a mudança.` : `${comAceite.length} comissários precisam aceitar a mudança.`}
                    </p>
                    <RadioGroup aria-label="Enquanto o aceite não chega" value={vendas} onChange={setVendas} className="gap-3">
                        <RadioButton value="seguem" label="Seguir vendendo" hint="Vale a proposta atual até o aceite." />
                        <RadioButton value="param" label="Parar as vendas" hint="Só deste comissário. Voltam com o aceite; se recusar, seguem paradas." />
                    </RadioGroup>
                </div>
            )}
        </CascaDoModalDeMembros>
    );
}

/** Trocar o modelo de vários comissários do evento de uma vez (BAS-74). */
export function ModalTrocarEmVarios({ grupos, modelos, onFechar }: { grupos: GrupoEquipe[]; modelos: ModeloDeProposta[]; onFechar: () => void }) {
    const disponiveis = grupos.filter((g) => !g.trocaDeProposta || g.trocaDeProposta.recusadaEm);
    const [modeloId, setModeloId] = useState(modelos[0]?.id ?? "");
    const [marcados, setMarcados] = useState<string[]>([]);
    const [confirmando, setConfirmando] = useState<AlvoDaTroca[] | null>(null);
    const modelo = modelos.find((m) => m.id === modeloId);
    if (confirmando) return <ModalDeConfirmarTroca alvos={confirmando} onFechar={() => setConfirmando(null)} onFeito={onFechar} />;
    const continuar = () => {
        if (!modelo) return;
        const termos = termosDoModelo(modelo);
        setConfirmando(disponiveis.filter((g) => marcados.includes(g.id)).map((grupo) => ({ grupo, termos, proposta: { modeloId: modelo.id, modeloNome: modelo.nome, original: termos } })));
    };
    return (
        <CascaDoModalDeMembros
            isOpen
            titulo="Trocar proposta de vários"
            alterado={marcados.length > 0}
            onFechar={onFechar}
            largura="sm:max-w-[640px]"
            rodape={(pedirParaFechar) => (
                <>
                    <Button size="lg" color="secondary" onClick={pedirParaFechar}>
                        Cancelar
                    </Button>
                    <Button size="lg" onClick={continuar} isDisabled={!modelo || marcados.length === 0}>
                        Continuar
                    </Button>
                </>
            )}
        >
            <Select label="Modelo" selectedKey={modeloId} onSelectionChange={(k) => k && setModeloId(String(k))} items={modelos.map((m) => ({ id: m.id, label: m.nome }))}>
                {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
            </Select>
            <div className="flex flex-col gap-3">
                <Checkbox
                    label={`Selecionar os ${disponiveis.length} comissários`}
                    isSelected={disponiveis.length > 0 && marcados.length === disponiveis.length}
                    isIndeterminate={marcados.length > 0 && marcados.length < disponiveis.length}
                    onChange={(v) => setMarcados(v ? disponiveis.map((g) => g.id) : [])}
                />
                <ul className="flex flex-col gap-3 border-t border-secondary pt-3">
                    {disponiveis.map((g) => (
                        <li key={g.id}>
                            <Checkbox label={g.nome} hint={g.condicoes ? textoComissao(g.condicoes) : undefined} isSelected={marcados.includes(g.id)} onChange={(v) => setMarcados((m) => (v ? [...m, g.id] : m.filter((x) => x !== g.id)))} />
                        </li>
                    ))}
                </ul>
            </div>
        </CascaDoModalDeMembros>
    );
}

export const textoDoAceite = (obrigatorio?: boolean) => ((obrigatorio ?? true) ? "Precisa do aceite do comissário" : "Vale sem o aceite do comissário");
