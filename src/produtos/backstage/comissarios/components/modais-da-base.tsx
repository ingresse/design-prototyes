import { useState } from "react";
import { toast } from "sonner";
import { Download01, UploadCloud02 } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import { RadioButton, RadioGroup } from "@/components/base/radio-buttons/radio-buttons";
import { TextArea } from "@/components/base/textarea/textarea";
import { Toggle } from "@/components/base/toggle/toggle";
import { CascaDoModalDeMembros } from "../../components/CriarMembroModal";
import { mudarBase, mudarComissario, novoComissario, TIPOS_DE_EVENTO, type ComissarioDaBase, type TipoDeComissario } from "../data/base";

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface Casca {
    aberto: boolean;
    onFechar: () => void;
    orgId: string;
    base: ComissarioDaBase[];
}

export function CamposDeTipoENota({ tipo, onTipo, nota, onNota }: { tipo: TipoDeComissario; onTipo: (t: TipoDeComissario) => void; nota: boolean; onNota: (v: boolean) => void }) {
    return (
        <>
            <RadioGroup aria-label="Tipo de comissário" value={tipo} onChange={(v) => onTipo(v as TipoDeComissario)} className="gap-3">
                <RadioButton value="organizacao" label="Organização" hint="Tem equipe: o admin convida membros e aprova quem pede para entrar." />
                <RadioButton value="individual" label="Individual" hint="Vende sozinho: não convida nem recebe membros." />
            </RadioGroup>
            <Toggle className="w-full" label="Exigir nota fiscal" hint="O repasse só é registrado com o número da nota." isSelected={nota} onChange={onNota} />
        </>
    );
}

export function EscolhaDeTipos({ valor, onChange }: { valor: string[]; onChange: (v: string[]) => void }) {
    return (
        <fieldset className="flex flex-col gap-2">
            <legend className="mb-1.5 text-sm font-medium text-secondary">Tipos de evento</legend>
            <div className="flex flex-wrap gap-x-5 gap-y-3">
                {TIPOS_DE_EVENTO.map((t) => (
                    <Checkbox key={t} label={t} isSelected={valor.includes(t)} onChange={(v) => onChange(v ? [...valor, t] : valor.filter((x) => x !== t))} />
                ))}
            </div>
        </fieldset>
    );
}

const VAZIO = { nome: "", responsavel: "", email: "", telefone: "", cidade: "", anotacao: "", tipos: [] as string[], tipo: "organizacao" as TipoDeComissario, nota: false };

export function ModalAdicionarComissario({ aberto, onFechar, orgId, base }: Casca) {
    const [d, setD] = useState(VAZIO);
    const [tentou, setTentou] = useState(false);
    const campo = (k: keyof typeof VAZIO) => (v: unknown) => setD((x) => ({ ...x, [k]: v }));
    const email = d.email.trim().toLowerCase();
    const repetido = base.some((c) => c.responsavel.email.toLowerCase() === email);
    const erros = {
        nome: d.tipo === "organizacao" && !d.nome.trim() ? "Dê um nome à organização." : undefined,
        responsavel: !d.responsavel.trim() ? "Informe o nome." : undefined,
        email: repetido ? "Este e-mail já está na base." : !EMAIL.test(email) ? "Informe um e-mail válido." : undefined,
    };
    const fechar = () => {
        setD(VAZIO);
        setTentou(false);
        onFechar();
    };
    const salvar = () => {
        if (Object.values(erros).some(Boolean)) return setTentou(true);
        const novo = novoComissario(orgId, {
            nome: d.tipo === "individual" ? d.responsavel.trim() : d.nome.trim(),
            tipo: d.tipo,
            responsavel: { nome: d.responsavel.trim(), email, telefone: d.telefone.trim() || undefined },
            cidade: d.cidade.trim() || undefined,
            tiposDeEvento: d.tipos,
            anotacao: d.anotacao.trim() || undefined,
            emiteNotaFiscal: d.nota,
            criadoEm: new Date().toISOString(),
        });
        mudarBase(orgId, base, (l) => [novo, ...l]);
        toast.success(`${novo.nome} entrou na base.`);
        fechar();
    };
    const erro = (k: keyof typeof erros) => ({ isInvalid: tentou && !!erros[k], hint: tentou ? erros[k] : undefined });

    return (
        <CascaDoModalDeMembros
            isOpen={aberto}
            titulo="Adicionar comissário"
            alterado={!!(d.nome || d.responsavel || d.email)}
            onFechar={fechar}
            largura="sm:max-w-[640px]"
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
            <CamposDeTipoENota tipo={d.tipo} onTipo={campo("tipo")} nota={d.nota} onNota={campo("nota")} />
            {d.tipo === "organizacao" && <Input label="Nome da organização" isRequired placeholder="Ex.: Atlética de Engenharia" value={d.nome} onChange={campo("nome")} {...erro("nome")} />}
            <div className="grid gap-4 sm:grid-cols-2">
                <Input label={d.tipo === "organizacao" ? "Nome do admin" : "Nome"} isRequired value={d.responsavel} onChange={campo("responsavel")} {...erro("responsavel")} />
                <Input label="E-mail" type="email" isRequired value={d.email} onChange={campo("email")} isInvalid={(tentou && !!erros.email) || repetido} hint={tentou || repetido ? erros.email : undefined} />
                <Input label="Telefone" type="tel" value={d.telefone} onChange={campo("telefone")} />
                <Input label="Cidade" value={d.cidade} onChange={campo("cidade")} />
            </div>
            <EscolhaDeTipos valor={d.tipos} onChange={campo("tipos")} />
            <TextArea label="Anotação" hint="Só a sua organização vê." rows={2} value={d.anotacao} onChange={campo("anotacao")} />
        </CascaDoModalDeMembros>
    );
}

interface LinhaImportada {
    linha: number;
    nome: string;
    email: string;
    cidade: string;
    erro?: string;
}

const MODELO = "nome;email;cidade\nAtlética Modelo;admin@exemplo.com;Campinas\n";

function lerPlanilha(texto: string, base: ComissarioDaBase[]): LinhaImportada[] {
    const vistos = new Set(base.map((c) => c.responsavel.email.toLowerCase()));
    return texto
        .split(/\r?\n/)
        .map((l, i) => ({ l: l.trim(), linha: i + 1 }))
        .filter(({ l, linha }) => l && !(linha === 1 && /^nome\s*[;,\t]/i.test(l)))
        .map(({ l, linha }) => {
            const [nome = "", email = "", cidade = ""] = l.split(/[;,\t]/).map((x) => x.trim());
            const chave = email.toLowerCase();
            const erro = !nome ? "Sem nome" : !EMAIL.test(email) ? "E-mail inválido" : vistos.has(chave) ? "Já está na base ou repetido" : undefined;
            if (!erro) vistos.add(chave);
            return { linha, nome, email: chave, cidade, erro };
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
            novoComissario(orgId, { nome: l.nome, responsavel: { nome: l.nome, email: l.email }, cidade: l.cidade || undefined, origem: "planilha", tipo: "individual", criadoEm: new Date().toISOString() }),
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
            <p className="-mt-3 text-sm text-tertiary">Arquivo CSV com as colunas nome, e-mail e cidade. Cada linha entra como individual; dá para mudar no perfil.</p>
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
    const [nota, setNota] = useState(pedido.emiteNotaFiscal);
    const [motivo, setMotivo] = useState("");
    const [tentou, setTentou] = useState(false);
    const aprovar = decisao === "aprovar";
    const confirmar = () => {
        if (!aprovar && !motivo.trim()) return setTentou(true);
        mudarComissario(pedido, base, aprovar ? { status: "aprovado", tipo, emiteNotaFiscal: nota } : { status: "reprovado", motivoDaReprovacao: motivo.trim() });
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
                <CamposDeTipoENota tipo={tipo} onTipo={setTipo} nota={nota} onNota={setNota} />
            ) : (
                <TextArea label="Motivo" isRequired rows={3} value={motivo} onChange={setMotivo} isInvalid={tentou && !motivo.trim()} hint={tentou && !motivo.trim() ? "Escreva o motivo." : "Fica registrado na inscrição."} />
            )}
        </CascaDoModalDeMembros>
    );
}
