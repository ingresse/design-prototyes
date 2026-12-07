import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useParams, useSearchParams } from "react-router";
import { toast } from "sonner";
import { AlertCircle, ArrowLeft, CheckCircle, InfoCircle, Ticket01 } from "@untitledui/icons";
import { ButtonGroup, ButtonGroupItem } from "@/components/base/button-group/button-group";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { RadioButton, RadioGroup } from "@/components/base/radio-buttons/radio-buttons";
import { NativeSelect } from "@/components/base/select/select-native";
import {
    aberturaVigente,
    brl as brlComCentavos,
    diaDoJogo,
    faixaPara,
    horaDoJogo,
    ingressoDoJogo,
    jogoDoPacote,
    jogosNoPacote,
    limitesEfetivos,
    pacotesDaAberturaPara,
    precoNoPacote,
    PUBLICOS_DO_PACOTE,
    registrarCompraDePacote,
    localDoMultieventos,
    restaurarPacotesMultieventos,
    setorDoEstadio,
    situacaoDoIngresso,
    situacaoDoPacote,
    usePacotesMultieventos,
    type IngressoDoJogo,
    type PacoteDoMultieventos,
    type PublicoDoPacote,
} from "@/plataforma";
import { cx } from "@/utils/cx";
import { MapaDeCadeiras, estadoDaCadeira, todasAsCadeiras } from "../components/mapa-de-cadeiras";

/*
 * Compra de pacotes pelo torcedor (PMC): a vitrine mostra só os pacotes à venda na abertura vigente
 * do público dele; ele escolhe os jogos, o setor e o ingresso (igual em todos ou jogo a jogo), a
 * cadeira (a mesma em todos os jogos do setor) e paga. Cada ingresso sai no jogo de origem.
 * Ferramentas de protótipo no topo: perfil do torcedor, simular esgotar e restaurar os dados.
 */

/** Preço sem ",00" (UI-TXT-002): "R$ 243" e "R$ 348,50". */
const brl = (v: number) => brlComCentavos(v).replace(/,00$/, "");

type Etapa = "pacotes" | "jogos" | "ingressos" | "cadeiras" | "resumo" | "pronto";

const T = {
    prototipo: "Protótipo",
    backstage: "Backstage",
    perfil: "Perfil:",
    simular: "Simular esgotar",
    simularDica: "Na hora de pagar, um ingresso esgota",
    restaurar: "Restaurar dados",
    restaurado: "Dados restaurados ao exemplo inicial.",
    marca: "ingresse",
    clube: "Clube Azul",
    ola: (p: string) => `Olá, torcedor · ${p}`,
    comoFunciona: "Como funciona",
    comoFuncionaDica: "Você escolhe o pacote, os jogos e o lugar. Cada ingresso sai no jogo dele e fica na sua carteira.",
    limite: (n: number) => `Você chegou ao limite de ${n} pacotes`,
    limiteDica: "Esse é o máximo por CPF neste evento.",
    jaComprou: (n: number, resta: number) => `Você já comprou ${n} pacote. Pode comprar mais ${resta}.`,
    jogosFixos: (n: number, reduzido: boolean) => `${n} jogos${reduzido ? " (os jogos que restam)" : ""}`,
    jogosFaixa: (a: number, b: number) => `Você escolhe de ${a} a ${b} jogos`,
    faixa: (fixo: boolean, a: number, rotulo: string) => `${fixo ? "" : `${a}+ jogos `}${rotulo}`,
    aPartir: "A partir de",
    escolher: "Escolher este pacote",
    nenhum: (p: string) => `Nenhum pacote à venda para ${p} agora.`,
    nenhumDica: "Volte na próxima abertura.",
    passo: (n: number) => `Passo ${n} de 4`,
    voltarPacotes: "Pacotes",
    voltarJogos: "Jogos",
    voltarIngresso: "Setor e ingresso",
    voltar: "Voltar",
    tituloTodos: (n: number) => `Os ${n} jogos do pacote`,
    tituloExatos: (n: number) => `Escolha ${n} jogos`,
    tituloFaixa: (a: number, b: number) => `Escolha de ${a} a ${b} jogos`,
    todosInclusos: "Este pacote inclui todos os jogos que ainda estão à venda.",
    foraDeVenda: (n: number) => (n === 1 ? "1 jogo do pacote já está fora de venda e não aparece aqui." : `${n} jogos do pacote já estão fora de venda e não aparecem aqui.`),
    jaTemSocio: "Você já tem ingresso de sócio para este jogo. O limite é 1 por jogo.",
    limiteDeJogos: (n: number) => `Limite de ${n} jogos atingido`,
    jaEscolheu: (n: number) => `Você já escolheu ${n} jogos`,
    jaEscolheuDica: "Desmarque um jogo para trocar.",
    contagem: (n: number, max: number, min: number) => `${n} de ${max} jogos${min !== max ? ` (mínimo ${min})` : ""}`,
    faltam: (n: number) => `Escolha mais ${n} para continuar`,
    desconto: (tipo: string, v: number) => (tipo === "valor" ? `−${brl(v)} por ingresso` : `${v}% de desconto`),
    proxima: (faltam: number, rotulo: string) => ` · mais ${faltam} e ganha ${rotulo}`,
    continuar: "Continuar",
    tituloIngresso: "Escolha o setor e o ingresso",
    comoEscolher: "Como escolher",
    igual: "Igual em todos os jogos",
    jogoAJogo: "Escolher jogo a jogo",
    igualDica: (n: number) => `Escolha uma vez e aplicamos em todos os ${n} jogos.`,
    disponivelEmTodos: (n: number) => `Disponível nos ${n} jogos`,
    disponivelEmAlguns: (a: number, b: number) => `Disponível em ${a} de ${b} jogos`,
    comCadeira: " · cadeira marcada",
    semCadeira: " · sem cadeira marcada",
    seusJogos: "Seus jogos",
    naoTem: "Este jogo não tem esse ingresso. Escolha outro só para ele:",
    escolhaSetor: "Escolha o setor e o ingresso",
    ingressoPara: (j: string) => `Ingresso para ${j}`,
    falta: (n: number) => `Falta escolher em ${n} ${n === 1 ? "jogo" : "jogos"}`,
    faltaDica: "Todos os jogos precisam de ingresso",
    tudo: "Tudo escolhido",
    nJogos: (n: number) => `${n} jogos`,
    escolherCadeira: "Escolher cadeira",
    revisar: "Revisar compra",
    tituloCadeira: "Escolha sua cadeira",
    mesmaCadeira: "A mesma cadeira em todos os seus jogos",
    mesmaCadeiraDica: "Só aparecem livres as cadeiras livres em todos os jogos que você escolheu.",
    valePara: (n: number, adv: string, livres: number) => `Vale para ${n} ${n === 1 ? "jogo" : "jogos"}: ${adv} · ${livres} cadeiras livres em todos`,
    reservada: (c: string, n: number) => `Cadeira ${c} reservada nos ${n} jogos`,
    reservadaDica: "A reserva segura a cadeira enquanto você conclui a compra.",
    escolhaCadeira: "Escolha sua cadeira",
    cadeiraEscolhida: "Cadeira escolhida",
    reserva: "Reserva:",
    tituloResumo: "Confira e pague",
    esgotou: (ing: string, adv: string) => `${ing} esgotou no jogo contra ${adv} enquanto você escolhia.`,
    esgotouDica: "Os outros jogos continuam reservados. Troque só este para concluir.",
    trocar: "Trocar ingresso deste jogo",
    trocarToast: "Escolha outro ingresso para este jogo",
    cadeira: (c: string) => ` · Cadeira ${c}`,
    acesso: "Acesso",
    acessoDica: "Você recebe um ingresso por jogo na carteira.",
    pagamento: "Pagamento",
    pix: "Pix",
    pixDica: "À vista",
    cartao: "Cartão de crédito",
    parcelas: "Parcelas",
    parcela: (n: number, v: string, juros: boolean) => `${n}x de ${v}${n > 1 ? (juros ? " com juros" : " sem juros") : ""}`,
    linhaIngressos: (n: number, nome: string) => `${n} ingressos, ${nome}`,
    descontoDoPacote: "Desconto do pacote",
    economiza: (v: string) => ` · você economiza ${v}`,
    total: "Total",
    notaJuridica: "Protótipo: a exibição do valor por jogo depende de validação jurídica. Aqui mostramos só o total e o desconto.",
    pagar: "Pagar",
    nIngressos: (n: number) => `${n} ingressos`,
    pronto: (n: number) => `Pronto! ${n} ingressos na sua carteira`,
    prontoDica: (nome: string, v: string) => `Pacote "${nome}": um ingresso em cada jogo. Pagamento: ${v}.`,
    voltarAosPacotes: "Voltar aos pacotes",
    naoEncontrado: "Pacote multieventos não encontrado.",
};

const PERFIS: PublicoDoPacote[] = ["geral", "ouro", "diamante"];
const nomeDoSetor = (id: string) => setorDoEstadio(id)?.nome ?? id;
const chave = (x: IngressoDoJogo) => `${x.setorId}|${x.tipo}`;

export function CompraDePacotes() {
    const E = usePacotesMultieventos();
    const { multieventosId } = useParams();
    const [params, setParams] = useSearchParams();
    const perfil: PublicoDoPacote = PERFIS.includes(params.get("perfil") as PublicoDoPacote) ? (params.get("perfil") as PublicoDoPacote) : "geral";
    const m = E.multieventos.find((x) => x.id === multieventosId) ?? E.multieventos.find((x) => x.status === "publicado");
    // Protótipo: o sócio Ouro já tem o avulso do jogo e3; o público geral já comprou 1 pacote (PMC-04, PMC-12).
    const jaTemSocio = perfil === "ouro" ? ["e3"] : [];
    const comprados = perfil === "geral" ? 1 : 0;

    const [etapa, setEtapa] = useState<Etapa>("pacotes");
    const [pacoteId, setPacoteId] = useState<string | null>(null);
    const [sel, setSel] = useState<string[]>([]);
    const [escolha, setEscolha] = useState<Record<string, string>>({});
    const [modo, setModo] = useState<"igual" | "jogo">("igual");
    const [cadeira, setCadeira] = useState<Record<string, string>>({});
    const [fimDaReserva, setFimDaReserva] = useState<number | null>(null);
    const [agora, setAgora] = useState(Date.now());
    const [erroJogo, setErroJogo] = useState<{ jogoId: string; msg: string } | null>(null);
    const [simular, setSimular] = useState(params.has("esgota"));
    const [pago, setPago] = useState<{ total: number; linhas: { jogoId: string; x: IngressoDoJogo; cadeira?: string }[] } | null>(null);
    const [metodo, setMetodo] = useState<"pix" | "cartao">("pix");

    useEffect(() => setSimular(params.has("esgota")), [params]);
    useEffect(() => {
        if (!fimDaReserva) return;
        const t = setInterval(() => setAgora(Date.now()), 1000);
        return () => clearInterval(t);
    }, [fimDaReserva]);
    const ir = (e: Etapa) => {
        setEtapa(e);
        window.scrollTo({ top: 0 });
    };

    const P = pacoteId ? E.pacotes.find((p) => p.id === pacoteId) : undefined;

    // Vitrine: só pacotes à venda, da abertura vigente do público (PMC-01, PMC-02).
    const visiveis = useMemo(() => {
        if (!m) return [];
        const ids = new Set(m.aberturas.filter(aberturaVigente).flatMap((a) => pacotesDaAberturaPara(a, perfil)));
        return E.pacotes.filter((p) => ids.has(p.id) && situacaoDoPacote(E, p).id === "a-venda");
    }, [E, m, perfil]);

    const itensDoPerfil = (p: PacoteDoMultieventos, jogoId: string) =>
        p.ingressos
            .map(ingressoDoJogo)
            .filter((x): x is IngressoDoJogo => !!x && x.jogoId === jogoId && x.publico === perfil && situacaoDoIngresso(E, x).ok);
    const jogosElegiveis = (p: PacoteDoMultieventos) => jogosNoPacote(E, p).filter((x) => x.ok && itensDoPerfil(p, x.jogo.id).length);
    /** Limite ajustado a este comprador: tira os jogos em que ele já tem ingresso de sócio (PMC-04). */
    const limiteDoComprador = (p: PacoteDoMultieventos) => {
        const lim = limitesEfetivos(E, p);
        const disp = jogosElegiveis(p).filter((x) => !jaTemSocio.includes(x.jogo.id)).length;
        return { ...lim, maximo: Math.min(lim.maximo, disp) };
    };
    const precoDe = (x: IngressoDoJogo) => situacaoDoIngresso(E, x).preco;
    const aPartirDe = (p: PacoteDoMultieventos) => {
        const n = limitesEfetivos(E, p).minimo;
        const baratos = jogosElegiveis(p)
            .map((x) => Math.min(...itensDoPerfil(p, x.jogo.id).map(precoDe)))
            .sort((a, b) => a - b)
            .slice(0, n);
        const f = faixaPara(E, p, n);
        return baratos.reduce((s, v) => s + precoNoPacote(v, f, p.desconto.tipo), 0);
    };

    if (!m) return <p className="p-8 text-primary">{T.naoEncontrado}</p>;
    const limiteAtingido = comprados >= m.limitePorCpf;

    const escolherPacote = (p: PacoteDoMultieventos) => {
        const lim = limitesEfetivos(E, p);
        const el = jogosElegiveis(p).filter((x) => !jaTemSocio.includes(x.jogo.id));
        // Todos obrigatórios: os jogos já vêm escolhidos (PMC-10).
        setSel(lim.minimo === lim.maximo && lim.maximo >= el.length ? el.map((x) => x.jogo.id) : []);
        setPacoteId(p.id);
        setEscolha({});
        setCadeira({});
        setErroJogo(null);
        ir("jogos");
    };

    /* ---------------- Barra fixa ---------------- */
    let barra: { info: ReactNode; rotulo: string; ok: boolean; acao: () => void } | null = null;
    let corpo: ReactNode = null;

    if (etapa === "pacotes") {
        corpo = (
            <>
                <div className="flex h-40 flex-col justify-end rounded-2xl bg-linear-to-br from-brand-600 to-brand-900 p-5 text-white">
                    <h1 className="text-display-xs font-bold">{m.nome}</h1>
                    <p className="text-sm opacity-85">{[localDoMultieventos(m), PUBLICOS_DO_PACOTE[perfil]].filter(Boolean).join(", ")}</p>
                </div>
                <Caixa tom="info" titulo={T.comoFunciona}>
                    {T.comoFuncionaDica}
                </Caixa>
                {limiteAtingido ? (
                    <Caixa tom="alerta" titulo={T.limite(m.limitePorCpf)}>
                        {T.limiteDica}
                    </Caixa>
                ) : comprados > 0 ? (
                    <p className="text-sm text-tertiary">{T.jaComprou(comprados, m.limitePorCpf - comprados)}</p>
                ) : null}
                {visiveis.length ? (
                    visiveis.map((p) => {
                        const lim = limiteDoComprador(p);
                        const fixo = lim.minimo === lim.maximo;
                        return (
                            <article key={p.id} className="flex flex-col gap-2 rounded-2xl bg-primary p-4 ring-1 ring-secondary">
                                <h2 className="text-md font-semibold text-primary">{p.nome}</h2>
                                <p className="text-sm text-tertiary">{fixo ? T.jogosFixos(lim.maximo, lim.reduzido) : T.jogosFaixa(lim.minimo, lim.maximo)}</p>
                                {p.desconto.tipo !== "nenhum" && (
                                    <div className="flex flex-wrap gap-1.5">
                                        {[...p.desconto.faixas]
                                            .sort((a, b) => a.aPartirDe - b.aPartirDe)
                                            .map((f) => (
                                                <span key={f.aPartirDe} className="rounded-full px-2.5 py-0.5 text-xs font-semibold text-secondary ring-1 ring-primary">
                                                    {T.faixa(fixo, f.aPartirDe, p.desconto.tipo === "valor" ? `−${brl(f.valor)}/ingresso` : `${f.valor}% de desconto`)}
                                                </span>
                                            ))}
                                    </div>
                                )}
                                <p className="text-sm text-tertiary">
                                    {T.aPartir} <span className="font-bold text-primary">{brl(aPartirDe(p))}</span>
                                </p>
                                <Button size="lg" className="w-full" isDisabled={limiteAtingido} onClick={() => escolherPacote(p)}>
                                    {T.escolher}
                                </Button>
                            </article>
                        );
                    })
                ) : (
                    <div className="rounded-2xl bg-primary p-4 ring-1 ring-secondary">
                        <p className="font-semibold text-primary">{T.nenhum(PUBLICOS_DO_PACOTE[perfil])}</p>
                        <p className="text-sm text-tertiary">{T.nenhumDica}</p>
                    </div>
                )}
            </>
        );
    } else if (P && etapa === "jogos") {
        const lim = limiteDoComprador(P);
        const elegiveis = jogosElegiveis(P);
        const todos = lim.minimo === lim.maximo && lim.maximo >= elegiveis.filter((x) => !jaTemSocio.includes(x.jogo.id)).length;
        const fora = jogosNoPacote(E, P).filter((x) => !x.ok).length;
        const n = sel.length;
        const f = faixaPara(E, P, n);
        const proxima = P.desconto.tipo !== "nenhum" ? [...P.desconto.faixas].sort((a, b) => a.aPartirDe - b.aPartirDe).find((x) => x.aPartirDe > n && x.aPartirDe <= lim.maximo) : undefined;
        corpo = (
            <>
                <Voltar rotulo={T.voltarPacotes} onClick={() => ir("pacotes")} />
                <Titulo passo={1} titulo={todos ? T.tituloTodos(lim.maximo) : lim.minimo === lim.maximo ? T.tituloExatos(lim.maximo) : T.tituloFaixa(lim.minimo, lim.maximo)} />
                {todos && <Caixa tom="info">{T.todosInclusos}</Caixa>}
                {fora > 0 && <p className="text-sm text-tertiary">{T.foraDeVenda(fora)}</p>}
                <ul className="flex flex-col gap-2">
                    {elegiveis.map(({ jogo: j }) => {
                        const bloqueado = jaTemSocio.includes(j.id);
                        const marcado = sel.includes(j.id);
                        const cheio = !marcado && n >= lim.maximo;
                        return (
                            <li key={j.id} className={cx("rounded-xl p-4 ring-1", marcado ? "bg-secondary ring-2 ring-brand" : "bg-primary ring-secondary", (bloqueado || todos) && "opacity-70")}>
                                <Checkbox
                                    size="md"
                                    isSelected={marcado}
                                    isDisabled={bloqueado || todos}
                                    onChange={(v) => {
                                        if (v && n >= lim.maximo) {
                                            toast.warning(T.jaEscolheu(lim.maximo), { description: T.jaEscolheuDica });
                                            return;
                                        }
                                        setSel(v ? [...sel, j.id] : sel.filter((x) => x !== j.id));
                                    }}
                                    label={j.nome}
                                    hint={
                                        <>
                                            {`${diaDoJogo(j.data)} · ${horaDoJogo(j.data)} · ${j.local}`}
                                            {bloqueado && <span className="block text-warning-primary">{T.jaTemSocio}</span>}
                                            {cheio && !bloqueado && <span className="block">{T.limiteDeJogos(lim.maximo)}</span>}
                                        </>
                                    }
                                />
                            </li>
                        );
                    })}
                </ul>
            </>
        );
        barra = {
            info: (
                <>
                    <b className="block text-md text-primary">{T.contagem(n, lim.maximo, lim.minimo)}</b>
                    {n < lim.minimo ? T.faltam(lim.minimo - n) : f ? <span className="font-semibold text-success-primary">{T.desconto(P.desconto.tipo, f.valor)}</span> : null}
                    {proxima && n >= lim.minimo && T.proxima(proxima.aPartirDe - n, P.desconto.tipo === "valor" ? `−${brl(proxima.valor)}` : `${proxima.valor}%`)}
                </>
            ),
            rotulo: T.continuar,
            ok: n >= lim.minimo && n <= lim.maximo,
            acao: () => {
                setSel(elegiveis.map((x) => x.jogo.id).filter((id) => sel.includes(id)));
                ir("ingressos");
            },
        };
    } else if (P && etapa === "ingressos") {
        const opcoes = (jid: string) => itensDoPerfil(P, jid);
        const todas = new Map<string, { x: IngressoDoJogo; jogos: number; min: number }>();
        sel.forEach((jid) =>
            opcoes(jid).forEach((x) => {
                const o = todas.get(chave(x)) ?? { x, jogos: 0, min: Infinity };
                o.jogos += 1;
                o.min = Math.min(o.min, precoDe(x));
                todas.set(chave(x), o);
            }),
        );
        const primeira = Object.values(escolha)[0];
        const atual = primeira ? chave(ingressoDoJogo(primeira)!) : "";
        const aplicarIgual = (k: string) => {
            const nova: Record<string, string> = {};
            sel.forEach((jid) => {
                const x = opcoes(jid).find((i) => chave(i) === k);
                if (x) nova[jid] = x.id;
            });
            setEscolha(nova);
            setCadeira({});
        };
        const seletor = (jid: string, valor: string, onMudar: (v: string) => void) => (
            <NativeSelect
                aria-label={T.ingressoPara(jogoDoPacote(jid)!.nome)}
                value={valor}
                onChange={(e) => onMudar(e.target.value)}
                options={[{ label: T.escolhaSetor, value: "" }, ...opcoes(jid).map((o) => ({ label: `${nomeDoSetor(o.setorId)} · ${o.nome}`, value: o.id }))]}
            />
        );
        corpo = (
            <>
                <Voltar rotulo={T.voltarJogos} onClick={() => ir("jogos")} />
                <Titulo passo={2} titulo={T.tituloIngresso} />
                <ButtonGroup
                    aria-label={T.comoEscolher}
                    selectedKeys={[modo]}
                    disallowEmptySelection
                    onSelectionChange={(keys) => {
                        const [k] = [...keys];
                        if (k) setModo(k as "igual" | "jogo");
                    }}
                    className="w-full"
                >
                    <ButtonGroupItem id="igual" className="flex-1 justify-center">
                        {T.igual}
                    </ButtonGroupItem>
                    <ButtonGroupItem id="jogo" className="flex-1 justify-center">
                        {T.jogoAJogo}
                    </ButtonGroupItem>
                </ButtonGroup>
                {modo === "igual" ? (
                    <>
                        <p className="text-sm text-tertiary">{T.igualDica(sel.length)}</p>
                        <RadioGroup aria-label={T.tituloIngresso} value={atual} onChange={aplicarIgual} className="gap-2">
                            {[...todas.entries()]
                                .sort((a, b) => a[1].min - b[1].min)
                                .map(([k, o]) => (
                                    <RadioButton
                                        key={k}
                                        value={k}
                                        size="md"
                                        className="rounded-xl bg-primary p-4 ring-1 ring-secondary data-[selected]:bg-secondary data-[selected]:ring-2 data-[selected]:ring-brand"
                                        label={`${nomeDoSetor(o.x.setorId)} · ${o.x.nome}`}
                                        hint={
                                            <>
                                                <span className={o.jogos === sel.length ? undefined : "text-warning-primary"}>{o.jogos === sel.length ? T.disponivelEmTodos(sel.length) : T.disponivelEmAlguns(o.jogos, sel.length)}</span>
                                                {setorDoEstadio(o.x.setorId)?.comCadeira ? T.comCadeira : T.semCadeira}
                                            </>
                                        }
                                    />
                                ))}
                        </RadioGroup>
                        {Object.keys(escolha).length > 0 && (
                            <section className="flex flex-col gap-2">
                                <h3 className="text-md font-semibold text-primary">{T.seusJogos}</h3>
                                <ul className="divide-y divide-secondary overflow-hidden rounded-xl ring-1 ring-secondary">
                                    {sel.map((jid) => {
                                        const j = jogoDoPacote(jid)!;
                                        const x = escolha[jid] ? ingressoDoJogo(escolha[jid]) : undefined;
                                        return (
                                            <li key={jid} className={cx("flex gap-3 px-4 py-3", x ? "bg-primary" : "bg-error-primary")}>
                                                {x ? <CheckCircle className="size-5 shrink-0 text-success-primary" aria-hidden="true" /> : <AlertCircle className="size-5 shrink-0 text-error-primary" aria-hidden="true" />}
                                                <div className="flex min-w-0 flex-1 flex-col gap-1">
                                                    <span className="text-sm font-semibold text-primary">{j.adversario}</span>
                                                    <span className="text-xs text-tertiary">{diaDoJogo(j.data)}</span>
                                                    {x ? (
                                                        <span className="text-xs text-tertiary">{`${nomeDoSetor(x.setorId)} · ${x.nome}`}</span>
                                                    ) : (
                                                        <>
                                                            <span className="text-xs font-semibold text-error-primary">{T.naoTem}</span>
                                                            {seletor(jid, "", (v) => setEscolha({ ...escolha, [jid]: v }))}
                                                        </>
                                                    )}
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </section>
                        )}
                    </>
                ) : (
                    <ul className="divide-y divide-secondary overflow-hidden rounded-xl ring-1 ring-secondary">
                        {sel.map((jid) => {
                            const j = jogoDoPacote(jid)!;
                            return (
                                <li key={jid} className="flex flex-col gap-1 bg-primary px-4 py-3">
                                    <span className="text-sm font-semibold text-primary">{j.adversario}</span>
                                    <span className="text-xs text-tertiary">{diaDoJogo(j.data)}</span>
                                    {seletor(jid, escolha[jid] ?? "", (v) => {
                                        const nova = { ...escolha };
                                        if (v) nova[jid] = v;
                                        else delete nova[jid];
                                        setEscolha(nova);
                                    })}
                                </li>
                            );
                        })}
                    </ul>
                )}
            </>
        );
        const falta = sel.filter((jid) => !escolha[jid]).length;
        const precisaMapa = sel.some((jid) => escolha[jid] && setorDoEstadio(ingressoDoJogo(escolha[jid])!.setorId)?.comCadeira);
        barra = {
            info: falta ? (
                <>
                    <b className="block text-md text-primary">{T.falta(falta)}</b>
                    {T.faltaDica}
                </>
            ) : (
                <>
                    <b className="block text-md text-primary">{T.tudo}</b>
                    {T.nJogos(sel.length)}
                </>
            ),
            rotulo: precisaMapa ? T.escolherCadeira : T.revisar,
            ok: !falta,
            acao: () => {
                if (precisaMapa) {
                    if (!fimDaReserva) setFimDaReserva(Date.now() + 10 * 60 * 1000);
                    ir("cadeiras");
                } else ir("resumo");
            },
        };
    } else if (P && etapa === "cadeiras") {
        const porSetor = new Map<string, string[]>();
        sel.forEach((jid) => {
            const x = ingressoDoJogo(escolha[jid])!;
            if (setorDoEstadio(x.setorId)?.comCadeira) porSetor.set(x.setorId, [...(porSetor.get(x.setorId) ?? []), jid]);
        });
        corpo = (
            <>
                <Voltar rotulo={T.voltarIngresso} onClick={() => ir("ingressos")} />
                <Titulo passo={3} titulo={T.tituloCadeira} />
                <Caixa tom="info" titulo={T.mesmaCadeira}>
                    {T.mesmaCadeiraDica}
                </Caixa>
                {[...porSetor.entries()].map(([setorId, jogos]) => {
                    const livres = todasAsCadeiras().filter((c) => estadoDaCadeira(E, jogos, setorId, c) === "livre").length;
                    return (
                        <section key={setorId} className="flex flex-col gap-2 rounded-2xl bg-primary p-4 ring-1 ring-secondary">
                            <h3 className="text-md font-semibold text-primary">{nomeDoSetor(setorId)}</h3>
                            <p className="text-sm text-tertiary">{T.valePara(jogos.length, jogos.map((j) => jogoDoPacote(j)!.adversario).join(", "), livres)}</p>
                            <MapaDeCadeiras E={E} jogos={jogos} setorId={setorId} escolhida={cadeira[setorId]} onEscolher={(c) => setCadeira({ ...cadeira, [setorId]: c })} />
                            {cadeira[setorId] && (
                                <Caixa tom="sucesso" titulo={T.reservada(cadeira[setorId], jogos.length)}>
                                    {T.reservadaDica}
                                </Caixa>
                            )}
                        </section>
                    );
                })}
            </>
        );
        const falta = [...porSetor.keys()].filter((s) => !cadeira[s]).length;
        const s = Math.max(0, Math.round(((fimDaReserva ?? agora) - agora) / 1000));
        barra = {
            info: (
                <>
                    <b className="block text-md text-primary">{falta ? T.escolhaCadeira : T.cadeiraEscolhida}</b>
                    {T.reserva} <span className="font-bold tabular-nums">{`${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`}</span>
                </>
            ),
            rotulo: T.revisar,
            ok: !falta,
            acao: () => ir("resumo"),
        };
    } else if (P && etapa === "resumo") {
        const f = faixaPara(E, P, sel.length);
        const cheio = sel.reduce((s, jid) => s + precoDe(ingressoDoJogo(escolha[jid])!), 0);
        const total = sel.reduce((s, jid) => s + precoNoPacote(precoDe(ingressoDoJogo(escolha[jid])!), f, P.desconto.tipo), 0);
        const precisaMapa = sel.some((jid) => setorDoEstadio(ingressoDoJogo(escolha[jid])!.setorId)?.comCadeira);
        const parcelas = m.pagamento.cartao ? Array.from({ length: m.pagamento.parcelas }, (_, i) => i + 1) : [];
        const linhas = sel.map((jid) => {
            const x = ingressoDoJogo(escolha[jid])!;
            return { jogoId: jid, x, cadeira: setorDoEstadio(x.setorId)?.comCadeira ? cadeira[x.setorId] : undefined };
        });
        const pagar = () => {
            // Protótipo: simula o ingresso esgotar no meio da compra; o torcedor troca só esse jogo (PMC-40).
            if (simular) {
                setSimular(false);
                const jid = sel[1] ?? sel[0];
                const x = ingressoDoJogo(escolha[jid])!;
                setErroJogo({ jogoId: jid, msg: T.esgotou(`${nomeDoSetor(x.setorId)} · ${x.nome}`, jogoDoPacote(jid)!.adversario) });
                return;
            }
            registrarCompraDePacote(P.id, escolha, cadeira);
            setPago({ total, linhas });
            setFimDaReserva(null);
            ir("pronto");
        };
        corpo = (
            <>
                <Voltar rotulo={T.voltar} onClick={() => ir(precisaMapa ? "cadeiras" : "ingressos")} />
                <Titulo passo={4} titulo={T.tituloResumo} />
                {erroJogo && (
                    <Caixa tom="erro" titulo={erroJogo.msg}>
                        {T.esgotouDica}
                    </Caixa>
                )}
                <ul className="divide-y divide-secondary overflow-hidden rounded-xl ring-1 ring-secondary">
                    {linhas.map(({ jogoId, x, cadeira: c }) => {
                        const j = jogoDoPacote(jogoId)!;
                        const ruim = erroJogo?.jogoId === jogoId;
                        return (
                            <li key={jogoId} className={cx("flex flex-col gap-0.5 px-4 py-3", ruim ? "bg-error-primary" : "bg-primary")}>
                                <span className="text-sm font-semibold text-primary">{j.nome}</span>
                                <span className="text-xs text-tertiary">{`${diaDoJogo(j.data)} · ${nomeDoSetor(x.setorId)} · ${x.nome}${c ? T.cadeira(c) : ""}`}</span>
                                {ruim && (
                                    <div>
                                        <Button
                                            color="link-color"
                                            size="sm"
                                            onClick={() => {
                                                setErroJogo(null);
                                                setModo("jogo");
                                                const nova = { ...escolha };
                                                delete nova[jogoId];
                                                setEscolha(nova);
                                                ir("ingressos");
                                                toast.warning(T.trocarToast, { description: j.nome });
                                            }}
                                        >
                                            {T.trocar}
                                        </Button>
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ul>
                <section className="flex gap-3 rounded-2xl bg-primary p-4 ring-1 ring-secondary">
                    <Ticket01 className="size-5 shrink-0 text-fg-quaternary" aria-hidden="true" />
                    <div>
                        <p className="text-sm font-semibold text-primary">{T.acesso}</p>
                        <p className="text-sm text-tertiary">{T.acessoDica}</p>
                    </div>
                </section>
                <section className="flex flex-col gap-3 rounded-2xl bg-primary p-4 ring-1 ring-secondary">
                    <p className="text-sm font-semibold text-primary">{T.pagamento}</p>
                    <RadioGroup aria-label={T.pagamento} value={metodo} onChange={(v) => setMetodo(v as "pix" | "cartao")} className="gap-2">
                        {m.pagamento.pix && <RadioButton value="pix" label={T.pix} hint={T.pixDica} className="rounded-xl p-3 ring-1 ring-secondary data-[selected]:ring-2 data-[selected]:ring-brand" />}
                        {m.pagamento.cartao && <RadioButton value="cartao" label={T.cartao} className="rounded-xl p-3 ring-1 ring-secondary data-[selected]:ring-2 data-[selected]:ring-brand" />}
                    </RadioGroup>
                    {metodo === "cartao" && (
                        <NativeSelect aria-label={T.parcelas} options={parcelas.map((n) => ({ value: String(n), label: T.parcela(n, brl(total / n), m.pagamento.juros !== "organizador") }))} />
                    )}
                </section>
                <section className="flex flex-col gap-1 rounded-2xl bg-primary p-4 text-sm ring-1 ring-secondary">
                    <div className="flex justify-between text-tertiary">
                        <span>{T.linhaIngressos(sel.length, P.nome)}</span>
                    </div>
                    {f && (
                        <div className="flex justify-between gap-3 text-tertiary">
                            <span>{T.descontoDoPacote}</span>
                            <span className="text-right font-semibold text-success-primary">
                                {P.desconto.tipo === "valor" ? `−${brl(f.valor)} por ingresso` : `${f.valor}%`}
                                {T.economiza(brl(cheio - total))}
                            </span>
                        </div>
                    )}
                    <div className="mt-2 flex justify-between border-t border-secondary pt-3 text-lg font-bold text-primary">
                        <span>{T.total}</span>
                        <span className="tabular-nums">{brl(total)}</span>
                    </div>
                </section>
                <p className="text-xs text-tertiary">{T.notaJuridica}</p>
            </>
        );
        barra = {
            info: (
                <>
                    <b className="block text-md text-primary">{brl(total)}</b>
                    {T.nIngressos(sel.length)}
                </>
            ),
            rotulo: T.pagar,
            ok: !erroJogo,
            acao: pagar,
        };
    } else if (P && etapa === "pronto" && pago) {
        corpo = (
            <>
                <section className="flex flex-col items-center gap-2 rounded-2xl bg-primary p-7 text-center ring-1 ring-secondary">
                    <CheckCircle className="size-10 text-success-primary" aria-hidden="true" />
                    <h1 className="text-xl font-semibold text-primary">{T.pronto(pago.linhas.length)}</h1>
                    <p className="text-sm text-tertiary">{T.prontoDica(P.nome, brl(pago.total))}</p>
                </section>
                <ul className="divide-y divide-secondary overflow-hidden rounded-xl ring-1 ring-secondary">
                    {pago.linhas.map(({ jogoId, x, cadeira: c }) => {
                        const j = jogoDoPacote(jogoId)!;
                        return (
                            <li key={jogoId} className="flex gap-3 bg-primary px-4 py-3">
                                <CheckCircle className="size-5 shrink-0 text-success-primary" aria-hidden="true" />
                                <div className="flex flex-col">
                                    <span className="text-sm font-semibold text-primary">{j.nome}</span>
                                    <span className="text-xs text-tertiary">{`${diaDoJogo(j.data)} · ${nomeDoSetor(x.setorId)} · ${x.nome}${c ? T.cadeira(c) : ""}`}</span>
                                </div>
                            </li>
                        );
                    })}
                </ul>
                <Button size="lg" color="secondary" className="w-full" onClick={() => ir("pacotes")}>
                    {T.voltarAosPacotes}
                </Button>
            </>
        );
    }

    const linkDoPerfil = (p: PublicoDoPacote) => {
        const n = new URLSearchParams();
        if (p !== "geral") n.set("perfil", p);
        return n;
    };

    return (
        <div className="min-h-screen bg-secondary_subtle pb-32">
            {/* Ferramentas de protótipo (fora da interface do torcedor). */}
            <div className="flex flex-wrap items-center gap-2 bg-gray-900 px-4 py-2 text-xs text-white">
                <span className="font-semibold opacity-70">{T.prototipo}</span>
                <a className="rounded-full px-2.5 py-1 font-semibold hover:bg-white/10" href={`/backstage/pacotes/${m.id}/pacotes`}>
                    {T.backstage}
                </a>
                <span className="opacity-70">{T.perfil}</span>
                {PERFIS.map((p) => (
                    <button
                        key={p}
                        type="button"
                        aria-pressed={p === perfil}
                        onClick={() => {
                            setParams(linkDoPerfil(p));
                            setEtapa("pacotes");
                        }}
                        className={cx("rounded-full px-2.5 py-1 font-semibold", p === perfil ? "bg-white text-gray-900" : "hover:bg-white/10")}
                    >
                        {PUBLICOS_DO_PACOTE[p]}
                    </button>
                ))}
                <button
                    type="button"
                    title={T.simularDica}
                    aria-pressed={simular}
                    onClick={() => {
                        const n = linkDoPerfil(perfil);
                        if (!simular) n.set("esgota", "1");
                        setParams(n);
                    }}
                    className={cx("rounded-full px-2.5 py-1 font-semibold", simular ? "bg-white text-gray-900" : "hover:bg-white/10")}
                >
                    {T.simular}
                </button>
                <button
                    type="button"
                    onClick={() => {
                        restaurarPacotesMultieventos();
                        setEtapa("pacotes");
                        toast.success(T.restaurado);
                    }}
                    className="ml-auto rounded-full px-2.5 py-1 font-semibold hover:bg-white/10"
                >
                    {T.restaurar}
                </button>
            </div>
            <header className="border-b border-secondary bg-primary">
                <div className="mx-auto flex max-w-160 items-center gap-2 px-4 py-3">
                    <span className="text-lg font-bold text-primary">{T.marca}</span>
                    <span className="text-xs text-tertiary">{T.clube}</span>
                    <span className="ml-auto text-sm text-tertiary">{T.ola(PUBLICOS_DO_PACOTE[perfil])}</span>
                </div>
            </header>
            <main className="mx-auto flex max-w-160 flex-col gap-4 px-4 py-5">{corpo}</main>
            {barra && (
                <div className="fixed inset-x-0 bottom-0 z-20 border-t border-secondary bg-primary pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
                    {/* Mesma coluna do conteúdo (max-w-160 com 16 px de cada lado): o total e o botão alinham com os cartões. */}
                    <div className="mx-auto flex max-w-160 items-center gap-3 px-4">
                        <div className="min-w-0 flex-1 text-sm text-tertiary" aria-live="polite">
                            {barra.info}
                        </div>
                        <Button size="lg" isDisabled={!barra.ok} onClick={barra.acao}>
                            {barra.rotulo}
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}

function Voltar({ rotulo, onClick }: { rotulo: string; onClick: () => void }) {
    return (
        <div>
            <Button color="tertiary" size="md" iconLeading={ArrowLeft} onClick={onClick} className="-ml-3">
                {rotulo}
            </Button>
        </div>
    );
}

function Titulo({ passo, titulo }: { passo: number; titulo: string }) {
    return (
        <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold tracking-wide text-tertiary uppercase">{T.passo(passo)}</span>
            <h1 className="text-xl font-semibold text-primary">{titulo}</h1>
        </div>
    );
}

function Caixa({ tom, titulo, children }: { tom: "info" | "alerta" | "erro" | "sucesso"; titulo?: string; children?: ReactNode }) {
    const estilos = {
        info: ["bg-secondary ring-1 ring-secondary", "text-primary", InfoCircle],
        alerta: ["bg-warning-primary", "text-warning-primary", AlertCircle],
        erro: ["bg-error-primary", "text-error-primary", AlertCircle],
        sucesso: ["bg-success-primary", "text-success-primary", CheckCircle],
    } as const;
    const [fundo, texto, Icone] = estilos[tom];
    return (
        <div role={tom === "erro" || tom === "alerta" ? "alert" : "status"} className={cx("flex gap-3 rounded-xl px-4 py-3 text-sm", fundo)}>
            <Icone className={cx("mt-0.5 size-5 shrink-0", texto)} aria-hidden="true" />
            <div className="flex flex-col gap-0.5">
                {titulo && <p className={cx("font-semibold", texto)}>{titulo}</p>}
                {children && <div className="text-secondary">{children}</div>}
            </div>
        </div>
    );
}
