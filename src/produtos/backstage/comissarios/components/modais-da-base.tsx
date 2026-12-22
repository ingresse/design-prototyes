import { useState } from "react";
import { toast } from "sonner";
import { Download01, UploadCloud02 } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { useColecao } from "@/plataforma";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import { Select } from "@/components/base/select/select";
import { Tag, TagGroup, TagList } from "@/components/base/tags/tags";
import { MultiSelect } from "@/components/base/select/multi-select";
import { TextArea } from "@/components/base/textarea/textarea";
import { Toggle } from "@/components/base/toggle/toggle";
import { CascaDoModalDeMembros } from "../../components/CriarMembroModal";
import { EditorDeCondicoes, validarCondicoes } from "./condicoes";
import type { Condicoes } from "../data/comissarios";
import { EscolhaDeInteresses, type OpcaoDeInteresse } from "./interesses";
import { mudarBase, mudarComissario, novoComissario, nomesDosGeneros, OPCOES_DE_CATEGORIA, OPCOES_DE_GENERO, temGenero, type ComissarioDaBase, type Interesse, type TipoDeComissario, type FormaDePagamento, ROTULO_PAGAMENTO } from "../data/base";

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface Casca {
    aberto: boolean;
    onFechar: () => void;
    orgId: string;
    base: ComissarioDaBase[];
}

/** O comissário é uma pessoa (BAS-10). Ter equipe é uma opção de quem convida membros. */
export function CampoDeEquipe({ tipo, onTipo }: { tipo: TipoDeComissario; onTipo: (t: TipoDeComissario) => void }) {
    return <Toggle className="w-full" label="Pode ter equipe" hint="A pessoa convida quem vende junto e aprova quem pede para entrar." isSelected={tipo === "organizacao"} onChange={(v) => onTipo(v ? "organizacao" : "individual")} />;
}

interface EscolhaDeCategoriasProps {
    categorias: string[];
    generos: string[];
    onCategorias: (v: string[]) => void;
    onGeneros: (v: string[]) => void;
}

/** Categorias de evento e, quando há categoria de música, os gêneros (os mesmos do cadastro de eventos). */
export function EscolhaDeCategorias({ categorias, generos, onCategorias, onGeneros }: EscolhaDeCategoriasProps) {
    return (
        <>
            <fieldset className="flex flex-col gap-2">
                <legend className="mb-1.5 text-sm font-medium text-secondary">Categorias de evento</legend>
                <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                    {OPCOES_DE_CATEGORIA.map(({ id, label }) => (
                        <Checkbox key={id} label={label} isSelected={categorias.includes(id)} onChange={(v) => onCategorias(v ? [...categorias, id] : categorias.filter((x) => x !== id))} />
                    ))}
                </div>
            </fieldset>
            {temGenero(categorias) && (
                <div className="flex flex-col gap-3">
                    <MultiSelect
                        label="Gênero musical"
                        placeholder="Escolha os gêneros"
                        items={OPCOES_DE_GENERO}
                        selectedKeys={new Set(generos)}
                        onSelectionChange={(k) => onGeneros(k === "all" ? OPCOES_DE_GENERO.map((o) => o.id) : [...k].map(String))}
                        selectedCountFormatter={(n) => (n === 1 ? nomesDosGeneros(generos)[0] : `${n} gêneros`)}
                        showSearch={false}
                        showFooter={false}
                    >
                        {(item) => (
                            <MultiSelect.Item id={item.id} selectionIndicator="checkbox" selectionIndicatorAlign="left">
                                {item.label}
                            </MultiSelect.Item>
                        )}
                    </MultiSelect>
                    {generos.length > 0 && (
                        // Cada gênero escolhido sai no x da própria tag, sem reabrir a lista (BAS-07).
                        <TagGroup label="Gêneros escolhidos" size="md" onRemove={(k) => onGeneros(generos.filter((g) => !k.has(g)))}>
                            <TagList className="flex flex-wrap gap-2">
                                {OPCOES_DE_GENERO.filter((o) => generos.includes(o.id)).map((o) => (
                                    <Tag key={o.id} id={o.id}>
                                        {o.label}
                                    </Tag>
                                ))}
                            </TagList>
                        </TagGroup>
                    )}
                </div>
            )}
        </>
    );
}

const VAZIO = { email: "", apelido: "", telefone: "" };

/** Cadastro por e-mail primeiro, como na transferência de ingresso (BAS-02): nunca bloqueia. */
export function ModalAdicionarComissario({ aberto, onFechar, orgId, base }: Casca) {
    const [d, setD] = useState(VAZIO);
    const [tentou, setTentou] = useState(false);
    const usuarios = useColecao("usuarios");
    const campo = (k: keyof typeof VAZIO) => (v: string) => setD((x) => ({ ...x, [k]: v }));
    const email = d.email.trim().toLowerCase();
    const valido = EMAIL.test(email);
    const repetido = base.find((c) => c.responsavel.email.toLowerCase() === email && c.status !== "reprovado");
    const conta = valido ? usuarios.find((u) => u.email.toLowerCase() === email) : undefined;
    const erroEmail = repetido ? `${repetido.nome} já está na sua base.` : !valido ? "Informe um e-mail válido." : undefined;
    const fechar = () => {
        setD(VAZIO);
        setTentou(false);
        onFechar();
    };
    const salvar = () => {
        if (erroEmail) return setTentou(true);
        const nome = d.apelido.trim() || conta?.nome || email.split("@")[0];
        const novo = novoComissario(orgId, {
            nome,
            tipo: "individual",
            responsavel: { nome: conta?.nome ?? nome, email, telefone: d.telefone.trim() || undefined },
            criadoEm: new Date().toISOString(),
        });
        mudarBase(orgId, base, (l) => [novo, ...l.filter((c) => c.id !== novo.id)]);
        toast.success(conta ? `${nome} entrou na base.` : `${nome} entrou na base. Enviamos o convite para criar a conta.`);
        fechar();
    };

    return (
        <CascaDoModalDeMembros
            isOpen={aberto}
            titulo="Adicionar comissário"
            alterado={!!(d.email || d.apelido || d.telefone)}
            onFechar={fechar}
            largura="sm:max-w-[520px]"
            rodape={(pedirParaFechar) => (
                <>
                    <Button size="lg" color="secondary" onClick={pedirParaFechar}>
                        Cancelar
                    </Button>
                    <Button size="lg" onClick={salvar}>
                        Adicionar à base
                    </Button>
                </>
            )}
        >
            <Input label="E-mail" type="email" inputMode="email" isRequired value={d.email} onChange={campo("email")} isInvalid={(tentou && !!erroEmail) || !!repetido} hint={tentou || repetido ? erroEmail : "Como na transferência de ingresso: comece pelo e-mail."} />
            {valido && !repetido && (
                <p role="status" className="rounded-xl bg-secondary p-4 text-sm text-secondary">
                    {conta ? `${conta.nome} já tem conta na Ingresse. Os dados do cadastro são aproveitados.` : "Vamos enviar um convite para este e-mail. A pessoa completa o próprio cadastro."}
                </p>
            )}
            <Input label="Nome de apresentação (opcional)" hint="Como a pessoa é conhecida. Ex.: Duda da Atlética." value={d.apelido} onChange={campo("apelido")} />
            <Input label="WhatsApp (opcional)" type="tel" hint="Se não souber, a pessoa informa ao aceitar." value={d.telefone} onChange={campo("telefone")} />
        </CascaDoModalDeMembros>
    );
}

interface LinhaImportada {
    linha: number;
    nome: string;
    email: string;
    telefone: string;
    erro?: string;
}

const MODELO = "email;nome;whatsapp\nadmin@exemplo.com;Duda Modelo;(11) 90000-0000\n";

function lerPlanilha(texto: string, base: ComissarioDaBase[]): LinhaImportada[] {
    const vistos = new Set(base.map((c) => c.responsavel.email.toLowerCase()));
    return texto
        .split(/\r?\n/)
        .map((l, i) => ({ l: l.trim(), linha: i + 1 }))
        .filter(({ l, linha }) => l && !(linha === 1 && /^e-?mail\s*[;,\t]?/i.test(l)))
        .map(({ l, linha }) => {
            const [email = "", nome = "", telefone = ""] = l.split(/[;,\t]/).map((x) => x.trim());
            const chave = email.toLowerCase();
            const erro = !EMAIL.test(email) ? "E-mail inválido" : vistos.has(chave) ? "Já está na base ou repetido" : undefined;
            if (!erro) vistos.add(chave);
            return { linha, nome: nome || chave.split("@")[0], email: chave, telefone, erro };
        });
}

export function ModalImportarPlanilha({ aberto, onFechar, orgId, base }: Casca) {
    const [linhas, setLinhas] = useState<LinhaImportada[] | null>(null);
    const [arquivo, setArquivo] = useState("");
    const [falhou, setFalhou] = useState(false);
    const boas = linhas?.filter((l) => !l.erro) ?? [];
    const ruins = linhas?.filter((l) => l.erro) ?? [];
    const fechar = () => {
        setLinhas(null);
        setArquivo("");
        setFalhou(false);
        onFechar();
    };
    const importar = () => {
        const novos = boas.map((l) =>
            novoComissario(orgId, { nome: l.nome, responsavel: { nome: l.nome, email: l.email, telefone: l.telefone || undefined }, origem: "planilha", tipo: "individual", criadoEm: new Date().toISOString() }),
        );
        mudarBase(orgId, base, (l) => [...novos, ...l]);
        toast.success(novos.length === 1 ? "1 comissário importado." : `${novos.length} comissários importados.`);
        fechar();
    };
    return (
        <CascaDoModalDeMembros
            isOpen={aberto}
            titulo="Importar planilha"
            alterado={!!linhas}
            onFechar={fechar}
            largura="sm:max-w-[640px]"
            rodape={(pedirParaFechar) => (
                <>
                    <Button size="lg" color="secondary" onClick={pedirParaFechar}>
                        Cancelar
                    </Button>
                    <Button size="lg" onClick={importar} isDisabled={boas.length === 0}>
                        {boas.length > 0 ? `Importar ${boas.length}` : "Importar"}
                    </Button>
                </>
            )}
        >
            <p className="-mt-3 text-sm text-tertiary">Arquivo CSV com as colunas e-mail, nome e WhatsApp. Só o e-mail é obrigatório; a pessoa completa o resto.</p>
            <div className="flex flex-wrap items-center gap-3">
                <label className="flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold break-all text-secondary ring-1 ring-primary ring-inset focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus-ring hover:bg-primary_hover">
                    <UploadCloud02 className="size-5 shrink-0 text-fg-quaternary" aria-hidden="true" />
                    {arquivo || "Escolher arquivo"}
                    <input
                        type="file"
                        accept=".csv,.txt,text/csv"
                        className="sr-only"
                        onChange={async (e) => {
                            const f = e.target.files?.[0];
                            e.target.value = "";
                            if (!f) return;
                            setArquivo(f.name);
                            setFalhou(false);
                            try {
                                setLinhas(lerPlanilha(await f.text(), base));
                            } catch {
                                setLinhas(null);
                                setFalhou(true);
                            }
                        }}
                    />
                </label>
                <Button color="link-color" size="md" iconLeading={Download01} href={`data:text/csv;charset=utf-8,${encodeURIComponent(MODELO)}`} download="modelo-comissarios.csv">
                    Baixar modelo
                </Button>
            </div>
            {falhou && (
                <p role="alert" className="text-sm text-error-primary">
                    Salve a planilha como CSV e escolha o arquivo de novo. Não foi possível ler este.
                </p>
            )}
            {linhas && (
                <div role="status" className="flex flex-col gap-2 text-sm">
                    <p className="font-semibold text-primary">{linhas.length === 0 ? "O arquivo está vazio." : `${boas.length} para importar, ${ruins.length} com problema`}</p>
                    {ruins.length > 0 && (
                        <ul className="flex max-h-48 flex-col gap-1 overflow-y-auto text-error-primary">
                            {ruins.map((l) => (
                                <li key={l.linha}>
                                    Linha {l.linha}: {l.erro}
                                    {l.email ? ` (${l.email})` : ""}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </CascaDoModalDeMembros>
    );
}

/** Aprovar um pedido de inscrição: o produtor decide o tipo e a nota fiscal. Reprovar pede o motivo. */
export function ModalDecidirInscricao({ pedido, decisao, onFechar, base }: { pedido: ComissarioDaBase; decisao: "aprovar" | "reprovar"; onFechar: () => void; base: ComissarioDaBase[] }) {
    const [tipo, setTipo] = useState<TipoDeComissario>(pedido.tipo);
    const [motivo, setMotivo] = useState("");
    const [tentou, setTentou] = useState(false);
    const aprovar = decisao === "aprovar";
    const confirmar = () => {
        if (!aprovar && !motivo.trim()) return setTentou(true);
        mudarComissario(pedido, base, aprovar ? { status: "aprovado", tipo } : { status: "reprovado", motivoDaReprovacao: motivo.trim() });
        toast.success(aprovar ? `${pedido.nome} aprovado.` : `Inscrição de ${pedido.nome} recusada.`);
        onFechar();
    };
    return (
        <CascaDoModalDeMembros
            isOpen
            titulo={aprovar ? `Aprovar ${pedido.nome}` : `Recusar ${pedido.nome}`}
            alterado={!!motivo}
            onFechar={onFechar}
            largura="sm:max-w-[520px]"
            rodape={(pedirParaFechar) => (
                <>
                    <Button size="lg" color="secondary" onClick={pedirParaFechar}>
                        Cancelar
                    </Button>
                    <Button size="lg" color={aprovar ? "primary" : "primary-destructive"} onClick={confirmar}>
                        {aprovar ? "Aprovar" : "Recusar"}
                    </Button>
                </>
            )}
        >
            {aprovar ? (
                <CampoDeEquipe tipo={tipo} onTipo={setTipo} />
            ) : (
                <TextArea label="Motivo" isRequired rows={3} value={motivo} onChange={setMotivo} isInvalid={tentou && !motivo.trim()} hint={tentou && !motivo.trim() ? "Escreva o motivo." : "Fica registrado na inscrição."} />
            )}
        </CascaDoModalDeMembros>
    );
}

/** Editar o que a pessoa vende, inclusive em cadastro importado (BAS-27). O consentimento com a Ingresse é só dela. */
export function ModalEditarPreferencias({ comissario: c, base, organizacao, eventos, onFechar }: { comissario: ComissarioDaBase; base: ComissarioDaBase[]; organizacao: string; eventos: { id: string; nome: string }[]; onFechar: () => void }) {
    const [d, setD] = useState({ categorias: c.categorias, generos: c.generos, interesses: c.interesses, evento: c.eventoDeInteresse ?? "" });
    const [tentou, setTentou] = useState(false);
    const querEvento = d.interesses.includes("evento");
    const opcoes: OpcaoDeInteresse[] = [
        { id: "evento", label: "Um evento específico" },
        { id: "categoria", label: "Eventos das categorias marcadas" },
        { id: "genero", label: "Eventos dos gêneros marcados" },
        { id: "produtora", label: `Todos os eventos da ${organizacao}` },
        { id: "ingresse", label: "Eventos de toda a Ingresse", hint: "Só a própria pessoa pode marcar, porque autoriza o uso dos dados dela.", travada: true },
    ];
    const salvar = () => {
        if (querEvento && !d.evento) return setTentou(true);
        mudarComissario(c, base, {
            categorias: d.categorias,
            generos: temGenero(d.categorias) ? d.generos : [],
            interesses: d.interesses as Interesse[],
            eventoDeInteresse: querEvento ? d.evento : undefined,
        });
        toast.success("Preferências salvas.");
        onFechar();
    };

    return (
        <CascaDoModalDeMembros
            isOpen
            titulo="O que vende"
            alterado={JSON.stringify([d.categorias, d.generos, d.interesses, d.evento]) !== JSON.stringify([c.categorias, c.generos, c.interesses, c.eventoDeInteresse ?? ""])}
            onFechar={onFechar}
            largura="sm:max-w-[640px]"
            rodape={(pedirParaFechar) => (
                <>
                    <Button size="lg" color="secondary" onClick={pedirParaFechar}>
                        Cancelar
                    </Button>
                    <Button size="lg" onClick={salvar}>
                        Salvar
                    </Button>
                </>
            )}
        >
            <EscolhaDeCategorias categorias={d.categorias} generos={d.generos} onCategorias={(categorias) => setD((x) => ({ ...x, categorias }))} onGeneros={(generos) => setD((x) => ({ ...x, generos }))} />
            <EscolhaDeInteresses opcoes={opcoes} valor={d.interesses} onChange={(interesses) => setD((x) => ({ ...x, interesses }))} />
            {querEvento && (
                <Select
                    label="Evento"
                    isRequired
                    placeholder="Escolha o evento"
                    selectedKey={d.evento || null}
                    onSelectionChange={(k) => setD((x) => ({ ...x, evento: String(k) }))}
                    items={eventos.map((e) => ({ id: e.id, label: e.nome }))}
                    isInvalid={tentou && !d.evento}
                    hint={tentou && !d.evento ? "Escolha o evento." : undefined}
                >
                    {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                </Select>
            )}
        </CascaDoModalDeMembros>
    );
}

/** Contrato, taxas, comissão e forma de pagamento combinados com a pessoa (BAS-63). Vêm preenchidos no evento. */
export function ModalDeCondicoes({ comissario: c, base, onFechar }: { comissario: ComissarioDaBase; base: ComissarioDaBase[]; onFechar: () => void }) {
    const inicial = { condicoes: c.acordo?.condicoes ?? ({ tipo: "percentual", comissao: 10, desconto: null } as Condicoes), pagamento: c.acordo?.pagamento ?? (["plataforma"] as FormaDePagamento[]), contrato: c.acordo?.contrato ?? "", taxas: c.acordo?.taxas ?? "" };
    const [d, setD] = useState(inicial);
    const [tentou, setTentou] = useState(false);
    const erros = validarCondicoes(d.condicoes);
    const salvar = () => {
        if (Object.keys(erros).length || d.pagamento.length === 0) return setTentou(true);
        mudarComissario(c, base, { acordo: { condicoes: d.condicoes, pagamento: d.pagamento, contrato: d.contrato || undefined, taxas: d.taxas.trim() || undefined } });
        toast.success("Condições salvas. Elas vêm preenchidas no próximo evento.");
        onFechar();
    };
    return (
        <CascaDoModalDeMembros
            isOpen
            titulo="Condições"
            alterado={JSON.stringify(d) !== JSON.stringify(inicial)}
            onFechar={onFechar}
            largura="sm:max-w-[640px]"
            rodape={(pedirParaFechar) => (
                <>
                    <Button size="lg" color="secondary" onClick={pedirParaFechar}>
                        Cancelar
                    </Button>
                    <Button size="lg" onClick={salvar}>
                        Salvar
                    </Button>
                </>
            )}
        >
            <EditorDeCondicoes valor={d.condicoes} onChange={(condicoes) => setD((x) => ({ ...x, condicoes }))} erros={erros} mostrarErros={tentou} />
            <fieldset className="flex flex-col gap-3">
                <legend className="mb-1.5 text-sm font-medium text-secondary">Formas de pagamento</legend>
                {(Object.keys(ROTULO_PAGAMENTO) as FormaDePagamento[]).map((f) => (
                    <Checkbox key={f} label={ROTULO_PAGAMENTO[f]} isSelected={d.pagamento.includes(f)} onChange={(v) => setD((x) => ({ ...x, pagamento: v ? [...x.pagamento, f] : x.pagamento.filter((p) => p !== f) }))} />
                ))}
                {tentou && d.pagamento.length === 0 && <p className="text-sm text-error-primary">Marque ao menos uma forma de pagamento.</p>}
            </fieldset>
            <label className="flex cursor-pointer items-center gap-2 self-start rounded-lg px-3 py-2 text-sm font-semibold break-all text-secondary ring-1 ring-primary ring-inset focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus-ring hover:bg-primary_hover">
                <UploadCloud02 className="size-4 shrink-0 text-fg-quaternary" aria-hidden="true" />
                {d.contrato || "Anexar contrato (opcional)"}
                <input type="file" accept=".pdf,image/*" className="sr-only" onChange={(e) => setD((x) => ({ ...x, contrato: e.target.files?.[0]?.name ?? x.contrato }))} />
            </label>
            <TextArea label="Taxas e outras combinações (opcional)" rows={2} value={d.taxas} onChange={(taxas) => setD((x) => ({ ...x, taxas }))} />
        </CascaDoModalDeMembros>
    );
}
