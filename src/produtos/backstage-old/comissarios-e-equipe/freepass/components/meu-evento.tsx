import { useColecao } from "@/plataforma";
import { type ReactNode, useState } from "react";
import { toast } from "sonner";
import { Link01, Mail01 } from "@untitledui/icons";
import { TabList, Tabs } from "@/components/application/tabs/tabs";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { contaNaMeta, cortesiasGanhas, grupoDoComissario, mudarComissario, DICA_CONTAGEM, ROTULO_CONTAGEM, somaPorRecorte, temMeta, useBaseDeComissarios, type ComissarioDaBase } from "@/plataforma/base-de-comissarios";
import { alterarGrupo, diasDosIngressos } from "@/plataforma/comissarios";
import { ModalDeDecisaoDeMembro } from "./modal-de-membro";
import type { Participacao } from "../data/minhas-vendas";
import { dia, moeda, numero, plural } from "../utils/formato";

/* ------------------------------------------------------------------ */
/*  Peças de "Minhas vendas" do comissário (FCO-90 a FCO-99): convite, */
/*  quanto falta, vendas por dia e setor e a equipe do grupo.          */
/* ------------------------------------------------------------------ */

const Cartao = ({ titulo, apoio, acao, children }: { titulo: string; apoio?: ReactNode; acao?: ReactNode; children: ReactNode }) => (
    <section className="flex flex-col gap-4 rounded-2xl bg-primary p-5 ring-1 ring-secondary md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-0.5">
                <h2 className="text-lg font-semibold text-primary">{titulo}</h2>
                {apoio && <p className="text-sm text-tertiary">{apoio}</p>}
            </div>
            {acao}
        </div>
        {children}
    </section>
);

/** Convite ainda sem resposta e nota fiscal exigida: o que o comissário precisa resolver. */
export function AvisosDoEvento({ p }: { p: Participacao }) {
    const orgs = useColecao("organizacoes");
    const base = useBaseDeComissarios(p.grupo.organizacaoId);
    const troca = p.grupo.trocaDeProposta;
    const avisoDaTroca = troca && (troca.pausarVendas || (p.papel === "responsavel" && !troca.recusadaEm)) && (
        <section className="flex flex-col gap-3 rounded-2xl bg-secondary p-5 ring-1 ring-primary sm:flex-row sm:items-center sm:justify-between">
            <div>
                <h2 className="text-md font-semibold text-primary">{troca.pausarVendas ? "Suas vendas estão pausadas" : `${p.organizacao} mudou sua proposta`}</h2>
                <p className="text-sm text-secondary">
                    {troca.pausarVendas
                        ? troca.recusadaEm
                            ? `A nova proposta foi recusada. Fale com ${p.organizacao}.`
                            : `${p.organizacao} mudou a proposta. As vendas voltam com o aceite.`
                        : "Até o aceite, vale a proposta atual."}
                </p>
            </div>
            {p.papel === "responsavel" && !troca.recusadaEm && (
                <Button size="md" href={`/backstage-old/comissarios/convite/${p.grupo.id}`}>
                    Ver o que muda
                </Button>
            )}
        </section>
    );
    if (p.papel !== "responsavel") return <>{avisoDaTroca}</>;
    const convite = !!p.grupo.comissarioBaseId && !p.grupo.conviteAceitoEm;
    const naBase = base.find((c) => grupoDoComissario(p.grupo, c));
    const nota = !!orgs.find((o) => o.id === p.grupo.organizacaoId)?.comissariosExigemNota && !naBase?.documento;
    if (!convite && !nota && !troca) return null;
    return (
        <>
            {avisoDaTroca}
            {convite && (
                <section className="flex flex-col gap-3 rounded-2xl bg-secondary p-5 ring-1 ring-primary sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="text-md font-semibold text-primary">{p.organizacao} convidou você</h2>
                        <p className="text-sm text-secondary">Veja as condições e aceite o convite.</p>
                    </div>
                    <Button size="md" href={`/backstage-old/comissarios/convite/${p.grupo.id}`}>
                        Ver convite
                    </Button>
                </section>
            )}
            {nota && (
                <p className="rounded-xl bg-secondary px-4 py-3 text-sm text-secondary">
                    {p.organizacao} exige nota fiscal. Informe o documento de quem emite antes de vender.
                </p>
            )}
        </>
    );
}

/** Quanto falta para o mínimo (vendas do grupo) e para a próxima cortesia (vendas da própria pessoa). */
export function QuantoFalta({ p }: { p: Participacao }) {
    const metas = p.grupo.metas;
    if (!temMeta(metas)) return null;
    const dias = diasDosIngressos(p.evento);
    const responsavel = p.papel === "responsavel";
    const doGrupo = somaPorRecorte(p.vendas, metas.contagem, dias);
    const minhas = somaPorRecorte(p.vendas.filter((v) => v.vendedor === p.nome), metas.contagem, dias);
    const recortes = [...new Set([...(responsavel ? doGrupo.keys() : []), ...minhas.keys()])].sort((a, b) => a.localeCompare(b, "pt-BR"));
    const lista = recortes.length ? recortes : [metas.contagem === "evento" ? "Evento todo" : "Nenhuma venda ainda"];
    return (
        <Cartao titulo="Quanto falta" apoio={`Regras de ${p.organizacao} para este evento, contando ${ROTULO_CONTAGEM[metas.contagem].toLowerCase()}. ${DICA_CONTAGEM[metas.contagem]} Cortesias e pedidos cancelados não contam.`}>
            {metas.minimo !== null && !responsavel && (
                <p className="text-sm text-secondary">A comissão vale a partir de {plural(metas.minimo, "ingresso vendido", "ingressos vendidos")} pelo grupo todo.</p>
            )}
            <ul className="flex flex-col divide-y divide-secondary">
                {lista.map((r) => {
                    const meu = minhas.get(r) ?? 0;
                    const grupo = doGrupo.get(r) ?? 0;
                    const ganhas = cortesiasGanhas(meu, metas);
                    return (
                        <li key={r} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
                            <span className="text-sm font-semibold text-primary">{r}</span>
                            {metas.minimo !== null && responsavel && (
                                <Barra
                                    feito={grupo}
                                    total={metas.minimo}
                                    texto={grupo >= metas.minimo ? "Mínimo atingido: as vendas geram comissão." : `Faltam ${plural(metas.minimo - grupo, "ingresso", "ingressos")} para ganhar comissão.`}
                                />
                            )}
                            {metas.cortesia && (
                                <Barra
                                    feito={ganhas >= metas.cortesia.limite ? metas.cortesia.aCada : meu % metas.cortesia.aCada}
                                    total={metas.cortesia.aCada}
                                    texto={
                                        ganhas >= metas.cortesia.limite
                                            ? `Você ganhou ${plural(ganhas, "cortesia", "cortesias")}, o máximo.`
                                            : `${ganhas > 0 ? `Você ganhou ${plural(ganhas, "cortesia", "cortesias")}. ` : ""}Faltam ${plural(metas.cortesia.aCada - (meu % metas.cortesia.aCada), "venda sua", "vendas suas")} para a próxima cortesia.`
                                    }
                                />
                            )}
                        </li>
                    );
                })}
            </ul>
        </Cartao>
    );
}

function Barra({ feito, total, texto }: { feito: number; total: number; texto: string }) {
    return (
        <div className="flex flex-col gap-1">
            <div role="progressbar" aria-label={texto} aria-valuemin={0} aria-valuemax={total} aria-valuenow={Math.min(feito, total)} className="h-2 overflow-hidden rounded-full bg-quaternary">
                <span className="block h-full rounded-full bg-brand-solid" style={{ width: `${Math.min(100, (feito / total) * 100)}%` }} />
            </div>
            <p className="text-sm text-tertiary">{texto}</p>
        </div>
    );
}

/** Ingressos e valor por dia da venda ou por setor. */
export function ResumoDasVendas({ p }: { p: Participacao }) {
    const [por, setPor] = useState<"dia" | "setor">("dia");
    const linhas = new Map<string, { ordem: string; quantidade: number; valor: number }>();
    for (const v of p.vendas.filter(contaNaMeta)) {
        const chave = por === "dia" ? dia(v.data) : v.setor || "Sem setor";
        const x = linhas.get(chave) ?? { ordem: por === "dia" ? v.data.slice(0, 10) : chave, quantidade: 0, valor: 0 };
        x.quantidade += v.quantidade;
        x.valor += v.face * v.quantidade;
        linhas.set(chave, x);
    }
    if (linhas.size === 0) return null;
    const ordenadas = [...linhas].sort((a, b) => (por === "dia" ? b[1].ordem.localeCompare(a[1].ordem) : b[1].quantidade - a[1].quantidade)).slice(0, 10);
    return (
        <Cartao
            titulo="Resumo"
            apoio={por === "dia" && linhas.size > 10 ? "Os 10 dias mais recentes com venda." : por === "setor" && linhas.size > 10 ? "Os 10 setores que mais venderam." : undefined}
            acao={
                <Tabs selectedKey={por} onSelectionChange={(k) => setPor(k as "dia" | "setor")} className="w-auto">
                    <TabList
                        type="button-minimal"
                        size="sm"
                        aria-label="Agrupar vendas"
                        items={[
                            { id: "dia", label: "Por dia" },
                            { id: "setor", label: "Por setor" },
                        ]}
                    />
                </Tabs>
            }
        >
            <ul className="flex flex-col divide-y divide-secondary">
                {ordenadas.map(([chave, x]) => (
                    <li key={chave} className="flex items-center justify-between gap-3 py-2.5 text-sm first:pt-0 last:pb-0">
                        <span className="min-w-0 truncate font-medium text-primary">{chave}</span>
                        <span className="shrink-0 text-right tabular-nums">
                            <span className="font-semibold text-primary">{moeda(x.valor)}</span>
                            <span className="text-tertiary">, {plural(x.quantidade, "ingresso", "ingressos")}</span>
                        </span>
                    </li>
                ))}
            </ul>
        </Cartao>
    );
}

/** Equipe do grupo, só para o admin: vendas de cada um, pedidos para entrar e convite. */
export function EquipeDoGrupo({ p }: { p: Participacao }) {
    const base = useBaseDeComissarios(p.grupo.organizacaoId);
    const c = base.find((x) => grupoDoComissario(p.grupo, x));
    const [convidando, setConvidando] = useState(false);
    const [recusando, setRecusando] = useState<ComissarioDaBase["membros"][number] | null>(null);
    if (p.papel !== "responsavel") return null;

    const pessoas = p.comissario.pessoas.map((x) => ({
        ...x,
        vendidos: p.vendas.filter((v) => v.vendedor === x.nome && contaNaMeta(v)).reduce((s, v) => s + v.quantidade, 0),
    }));
    const pedidos = c?.membros.filter((m) => m.status === "pediu-entrada") ?? [];
    const convidados = c?.membros.filter((m) => m.status === "convidado") ?? [];
    const individual = c?.tipo === "individual";

    const aprovar = (email: string, nome: string) => {
        if (!c) return;
        mudarComissario(c, base, { membros: c.membros.map((m) => (m.email === email ? { ...m, status: "ativo" as const } : m)) });
        // Quem entra passa a vender também neste evento, com código próprio.
        alterarGrupo(p.grupo.id, (g) =>
            g.operadores.includes(email) ? g : { ...g, operadores: [...g.operadores, email], emailsAvulsos: [...g.emailsAvulsos, email], nomes: { ...g.nomes, [email]: nome } },
        );
        toast.success(`${nome} entrou na sua equipe.`);
    };

    return (
        <Cartao
            titulo="Sua equipe"
            apoio={individual ? `Você vende sozinho: ${p.organizacao} cadastrou você como individual.` : "Quem vende pelo grupo neste evento e quanto cada um vendeu."}
            acao={
                c &&
                !individual && (
                    <Button size="sm" color="secondary" iconLeading={Mail01} onClick={() => setConvidando(true)}>
                        Convidar
                    </Button>
                )
            }
        >
            {pedidos.length > 0 && (
                <ul className="flex flex-col divide-y divide-secondary rounded-xl bg-secondary_subtle px-4">
                    {pedidos.map((m) => (
                        <li key={m.email} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                            <span className="min-w-0">
                                <span className="block truncate text-sm font-semibold text-primary">{m.nome} quer entrar</span>
                                <span className="block text-sm break-words text-tertiary">
                                    {m.email}, pediu em {dia(m.desde)}
                                </span>
                            </span>
                            <span className="flex gap-3">
                                <Button size="sm" onClick={() => aprovar(m.email, m.nome)}>
                                    Aprovar
                                </Button>
                                <Button size="sm" color="secondary" onClick={() => setRecusando(m)}>
                                    Recusar
                                </Button>
                            </span>
                        </li>
                    ))}
                </ul>
            )}
            <ul className="flex flex-col divide-y divide-secondary">
                {pessoas.map((x) => (
                    <li key={x.email} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                        <span className="min-w-0">
                            <span className="block truncate text-sm font-medium text-primary">
                                {x.nome}
                                {x.papel === "responsavel" ? " (você)" : ""}
                            </span>
                            <span className="block truncate text-sm text-tertiary">Código {x.codigo ?? p.comissario.codigo}</span>
                        </span>
                        <span className={`shrink-0 text-sm tabular-nums ${x.vendidos ? "font-semibold text-primary" : "text-tertiary"}`}>
                            {x.vendidos ? `${numero(x.vendidos)} ${x.vendidos === 1 ? "ingresso" : "ingressos"}` : "Nenhuma venda"}
                        </span>
                    </li>
                ))}
                {convidados.map((m) => (
                    <li key={m.email} className="flex items-center justify-between gap-3 py-2.5">
                        <span className="min-w-0">
                            <span className="block truncate text-sm font-medium text-primary">{m.nome}</span>
                            <span className="block truncate text-sm text-tertiary">{m.email}</span>
                        </span>
                        <span className="flex shrink-0 items-center gap-2">
                            <Badge size="sm" type="pill-color" color="gray">
                                Convidado
                            </Badge>
                            <Button
                                size="sm"
                                color="link-color"
                                iconLeading={Link01}
                                onClick={() => {
                                    navigator.clipboard?.writeText(`${window.location.origin}/backstage-old/comissarios/convite-membro/${encodeURIComponent(c!.id)}`).catch(() => {});
                                    toast.success("Link do convite copiado.");
                                }}
                            >
                                Copiar link
                            </Button>
                        </span>
                    </li>
                ))}
            </ul>
            {convidando && c && <ModalConvidar c={c} base={base} onFechar={() => setConvidando(false)} />}
            {c && recusando && (
                <ModalDeDecisaoDeMembro
                    nome={recusando.nome}
                    onFechar={() => setRecusando(null)}
                    onConfirmar={() => {
                        mudarComissario(c, base, { membros: c.membros.filter((m) => m.email !== recusando.email) });
                        toast.success(`Pedido de ${recusando.nome} recusado.`);
                        setRecusando(null);
                    }}
                />
            )}
        </Cartao>
    );
}

function ModalConvidar({ c, base, onFechar }: { c: ComissarioDaBase; base: ComissarioDaBase[]; onFechar: () => void }) {
    const [nome, setNome] = useState("");
    const [email, setEmail] = useState("");
    const [tentou, setTentou] = useState(false);
    const e = email.trim().toLowerCase();
    const repetido = e === c.responsavel.email.toLowerCase() || c.membros.some((m) => m.email.toLowerCase() === e);
    const erroEmail = repetido ? "Essa pessoa já está na equipe." : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? "Informe um e-mail válido." : undefined;
    const convidar = () => {
        if (!nome.trim() || erroEmail) return setTentou(true);
        mudarComissario(c, base, { membros: [...c.membros, { email: e, nome: nome.trim(), status: "convidado", desde: new Date().toISOString() }] });
        toast.success(`Convite criado para ${nome.trim()}. Copie o link e envie.`);
        onFechar();
    };
    return (
        <ModalDeDecisaoDeMembro titulo="Convidar para a equipe" acao="Criar convite" onFechar={onFechar} onConfirmar={convidar}>
            <Input label="Nome" isRequired value={nome} onChange={setNome} isInvalid={tentou && !nome.trim()} hint={tentou && !nome.trim() ? "Informe o nome." : undefined} />
            <Input label="E-mail" type="email" isRequired value={email} onChange={setEmail} isInvalid={(tentou && !!erroEmail) || repetido} hint={tentou || repetido ? erroEmail : undefined} />
        </ModalDeDecisaoDeMembro>
    );
}
