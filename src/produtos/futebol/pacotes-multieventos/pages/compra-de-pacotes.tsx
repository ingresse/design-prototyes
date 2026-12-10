import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useParams, useSearchParams } from "react-router";
import { toast } from "sonner";
import { AlertCircle, CheckCircle, ChevronDown, ChevronRight, InfoCircle, Tag01 } from "@untitledui/icons";
import { AnimatePresence, motion } from "motion/react";
import { Badge } from "@/components/base/badges/badges";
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
    multieventosVende,
    type IngressoDoJogo,
    type PacoteDoMultieventos,
    type PublicoDoPacote,
} from "@/plataforma";
import { cx } from "@/utils/cx";
import { BarraTotal, type LinhaDoTotal } from "../../components/barra-total";
import { CheckoutIngresse } from "../../components/checkout-ingresse";
import { CupomModal } from "../../components/cupom-modal";
import { MapaDeCadeiras, estadoDaCadeira, todasAsCadeiras } from "../components/mapa-de-cadeiras";

/*
 * Compra de pacotes pelo torcedor (PMC), no desenho do link de compra real da Ingresse: mapa do
 * estádio à esquerda e, à direita, o painel com cabeçalho, "Adicionar código ou cupom", a etapa da
 * vez e o total. Etapas: pacote, jogos, setor e ingresso, cadeira, resumo e pronto. O pagamento é no
 * gateway, fora desta tela; aqui ele é simulado.
 * Ferramentas de protótipo no topo: perfil do torcedor, simular esgotar e restaurar os dados.
 */

/** Preço sem ",00" (UI-TXT-002): "R$ 243" e "R$ 348,50". */
const brl = (v: number) => brlComCentavos(v).replace(/,00$/, "");

type Etapa = "pacotes" | "jogos" | "ingressos" | "cadeiras" | "resumo" | "pronto";

/** Dado de exemplo: os acessos de cada setor, como no link de compra real (letras do mapa). */
const ACESSOS: Record<string, string> = { norte: "Q, S, U, W", leste: "L, P", gramado: "B, D, Y", gold: "A, N, T" };
/** Onde cada setor fica na imagem do mapa (% da largura e da altura), para o "Ver no mapa". */
const NO_MAPA: Record<string, [number, number]> = { norte: [55, 27], leste: [69, 51], gramado: [40, 45], gold: [34, 40] };
const MAPA = "/novo-site/assets/futebol/mapa/estadio-mapa.png";
const CAPA = "/novo-site/assets/futebol/estadios/arena-do-gremio-lg.jpg";

const T = {
    prototipo: "Protótipo",
    backstage: "Backstage",
    perfil: "Perfil:",
    simular: "Simular esgotar",
    simularDica: "Na hora de pagar, um ingresso esgota",
    restaurar: "Restaurar dados",
    restaurado: "Dados restaurados ao exemplo inicial.",
    usuario: "Maria Souza",
    cupom: "Adicionar código ou cupom",
    cupomInvalido: "Cupom inválido ou não encontrado.",
    verNoMapa: "Ver no mapa",
    mapa: "Mapa do estádio",
    acessos: (a: string) => `Acessos ${a}`,
    // Pacotes
    tituloPacotes: "Escolha seu pacote",
    limite: (n: number) => `Você já comprou ${n} pacotes, o máximo por usuário neste evento.`,
    jaComprou: (n: number, resta: number) => `Você já comprou ${n} ${n === 1 ? "pacote" : "pacotes"}. Pode comprar mais ${resta}.`,
    jogosFixos: (n: number) => `${n} jogos`,
    jogosFaixa: (a: number, b: number) => `De ${a} a ${b} jogos`,
    descontoFixo: (r: string) => r,
    descontoFaixa: (a: number, r: string) => `${r} com ${a} jogos ou mais`,
    aPartir: "a partir de",
    nenhum: "Nenhum pacote à venda para o seu perfil agora.",
    nenhumDica: "Volte na próxima abertura.",
    // Jogos
    tituloTodos: (n: number) => `Os ${n} jogos do pacote`,
    tituloExatos: (n: number) => `Escolha ${n} jogos`,
    tituloFaixa: (a: number, b: number) => `Escolha de ${a} a ${b} jogos`,
    todosInclusos: "O pacote inclui todos os jogos que ainda estão à venda.",
    foraDeVenda: (n: number) => (n === 1 ? "1 jogo do pacote já saiu de venda." : `${n} jogos do pacote já saíram de venda.`),
    jaTemSocio: "Você já tem ingresso de sócio para este jogo.",
    jaEscolheu: (n: number) => `Você já escolheu ${n} jogos`,
    jaEscolheuDica: "Desmarque um jogo para trocar.",
    contagem: (n: number, max: number) => `${n} de ${max} jogos escolhidos`,
    faltam: (n: number) => (n === 1 ? "Escolha mais 1 jogo para continuar." : `Escolha mais ${n} jogos para continuar.`),
    proxima: (faltam: number, rotulo: string) => (faltam === 1 ? `Com mais 1 jogo, o desconto vai para ${rotulo}.` : `Com mais ${faltam} jogos, o desconto vai para ${rotulo}.`),
    continuar: "Continuar",
    // Setor e ingresso
    nJogos: (n: number) => `${n} jogos`,
    tituloSetor: "Escolha o setor e o ingresso",
    nosJogos: (n: number) => `nos ${n} jogos`,
    emAlguns: (a: number, b: number) => `Em ${a} dos ${b} jogos`,
    naoTem: (ing: string, adv: string) => `${ing} não está à venda no jogo contra ${adv}. Escolha outro ingresso para esse jogo.`,
    escolhaIngresso: "Escolha o ingresso",
    ingressoPara: (j: string) => `Ingresso para ${j}`,
    jogoAJogo: "Escolher um ingresso diferente para cada jogo",
    igual: "Usar o mesmo ingresso em todos os jogos",
    falta: (n: number) => (n === 1 ? "Falta escolher o ingresso de 1 jogo." : `Falta escolher o ingresso de ${n} jogos.`),
    escolherCadeira: "Escolher cadeira",
    verResumo: "Ver resumo",
    // Cadeiras
    tituloCadeira: "Escolha sua cadeira",
    mesmaCadeira: "A cadeira vale para todos os seus jogos no setor. Só aparecem livres as que estão livres em todos eles.",
    valePara: (n: number) => (n === 1 ? "1 jogo" : `${n} jogos`),
    cadeira: (c: string) => `Cadeira ${c}`,
    semCadeira: "Escolha no mapa",
    livres: (n: number) => (n === 1 ? "1 cadeira livre" : `${n} cadeiras livres`),
    tempo: "Tempo para concluir a compra:",
    // Resumo
    tituloResumo: "Resumo da compra",
    esgotou: (adv: string) => `Troque o ingresso do jogo contra ${adv}`,
    esgotouDica: (ing: string) => `${ing} esgotou enquanto você escolhia. Os outros jogos continuam reservados.`,
    trocar: "Trocar ingresso",
    trocarToast: "Escolha outro ingresso para este jogo",
    acesso: "Você recebe um ingresso por jogo na sua carteira.",
    nIngressos: (n: number) => `${n} ingressos`,
    descontoDoPacote: "Desconto do pacote",
    notaJuridica: "Protótipo: o valor por jogo não aparece até a validação jurídica.",
    pagar: "Ir para o pagamento",
    // Pronto
    pronto: (n: number) => `Pronto! Seus ${n} ingressos estão na carteira`,
    prontoDica: (nome: string, v: string) => `Pacote ${nome}, um ingresso para cada jogo. Você pagou ${v}.`,
    voltarAosPacotes: "Voltar aos pacotes",
    naoEncontrado: "Pacote multieventos não encontrado.",
};

const PERFIS: PublicoDoPacote[] = ["geral", "ouro", "diamante"];
const nomeDoSetor = (id: string) => setorDoEstadio(id)?.nome ?? id;
const chave = (x: IngressoDoJogo) => `${x.setorId}|${x.tipo}`;
const rotuloDoDesconto = (tipo: string, v: number) => (tipo === "valor" ? `−${brl(v)} por ingresso` : `${v}% de desconto`);

export function CompraDePacotes() {
    const E = usePacotesMultieventos();
    const { multieventosId } = useParams();
    const [params, setParams] = useSearchParams();
    const perfil: PublicoDoPacote = PERFIS.includes(params.get("perfil") as PublicoDoPacote) ? (params.get("perfil") as PublicoDoPacote) : "geral";
    const m = E.multieventos.find((x) => x.id === multieventosId) ?? E.multieventos.find((x) => multieventosVende(x));
    // Protótipo: o sócio Ouro já tem o avulso do jogo e3; o público geral já comprou 1 pacote (PMC-04, PMC-11).
    const jaTemSocio = perfil === "ouro" ? ["e3"] : [];
    const comprados = perfil === "geral" ? 1 : 0;

    const [etapa, setEtapa] = useState<Etapa>("pacotes");
    const [pacoteId, setPacoteId] = useState<string | null>(null);
    const [sel, setSel] = useState<string[]>([]);
    const [escolha, setEscolha] = useState<Record<string, string>>({});
    const [modo, setModo] = useState<"igual" | "jogo">("igual");
    const [setorAberto, setSetorAberto] = useState<string | null>(null);
    const [foco, setFoco] = useState<string | null>(null);
    const [setorDoMapa, setSetorDoMapa] = useState<string | null>(null);
    const [cadeira, setCadeira] = useState<Record<string, string>>({});
    const [fimDaReserva, setFimDaReserva] = useState<number | null>(null);
    const [agora, setAgora] = useState(Date.now());
    const [erroJogo, setErroJogo] = useState<{ jogoId: string; ingresso: string } | null>(null);
    const [simular, setSimular] = useState(params.has("esgota"));
    const [pago, setPago] = useState<{ total: number; linhas: { jogoId: string; x: IngressoDoJogo; cadeira?: string }[] } | null>(null);
    const [cupomAberto, setCupomAberto] = useState(false);

    useEffect(() => setSimular(params.has("esgota")), [params]);
    useEffect(() => {
        if (!fimDaReserva) return;
        const t = setInterval(() => setAgora(Date.now()), 1000);
        return () => clearInterval(t);
    }, [fimDaReserva]);
    const ir = (e: Etapa) => {
        setEtapa(e);
        if (e !== "ingressos" && e !== "cadeiras") setFoco(null);
        document.getElementById("painel-da-compra")?.scrollTo({ top: 0 });
        document.querySelector("main")?.scrollTo({ top: 0 });
    };
    /** "Ver no mapa": destaca o setor; no celular, sobe até o mapa. */
    const verNoMapa = (setorId: string) => {
        setFoco(setorId);
        document.querySelector("main")?.scrollTo({ top: 0, behavior: "smooth" });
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
    /** Limite ajustado a este comprador: tira os jogos em que ele já tem ingresso de sócio (PMC-11). */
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
    const limiteAtingido = comprados >= m.limitePorUsuario;

    const escolherPacote = (p: PacoteDoMultieventos) => {
        const lim = limitesEfetivos(E, p);
        const el = jogosElegiveis(p).filter((x) => !jaTemSocio.includes(x.jogo.id));
        // Todos obrigatórios: os jogos já vêm escolhidos (PMC-10).
        setSel(lim.minimo === lim.maximo && lim.maximo >= el.length ? el.map((x) => x.jogo.id) : []);
        setPacoteId(p.id);
        setEscolha({});
        setCadeira({});
        setModo("igual");
        setSetorAberto(null);
        setErroJogo(null);
        ir("jogos");
    };

    /** Total com o desconto da faixa e o valor cheio, quando todos os jogos têm ingresso. */
    const valores = (p: PacoteDoMultieventos) => {
        if (!sel.length || sel.some((jid) => !escolha[jid])) return null;
        const f = faixaPara(E, p, sel.length);
        const cheio = sel.reduce((s, jid) => s + precoDe(ingressoDoJogo(escolha[jid])!), 0);
        const total = sel.reduce((s, jid) => s + precoNoPacote(precoDe(ingressoDoJogo(escolha[jid])!), f, p.desconto.tipo), 0);
        return { cheio, total };
    };
    const linhasDoTotal = (p: PacoteDoMultieventos): { linhas: LinhaDoTotal[]; total?: string } => {
        const v = valores(p);
        if (!v) return { linhas: [] };
        const linhas: LinhaDoTotal[] = [{ rotulo: T.nIngressos(sel.length), valor: brl(v.cheio) }];
        if (v.cheio > v.total) linhas.push({ rotulo: T.descontoDoPacote, valor: `−${brl(v.cheio - v.total)}`, destaque: true });
        return { linhas, total: brl(v.total) };
    };
    /** Setores com cadeira marcada entre os ingressos escolhidos, com os jogos de cada um (PMC-30). */
    const setoresComCadeira = () => {
        const porSetor = new Map<string, string[]>();
        sel.forEach((jid) => {
            const x = escolha[jid] ? ingressoDoJogo(escolha[jid]) : undefined;
            if (x && setorDoEstadio(x.setorId)?.comCadeira) porSetor.set(x.setorId, [...(porSetor.get(x.setorId) ?? []), jid]);
        });
        return porSetor;
    };

    /* ---------------- Painel da direita: cabeçalho, etapa e total ---------------- */
    let contexto: ReactNode = null;
    let titulo = "";
    let corpo: ReactNode = null;
    let barra: { apoio?: ReactNode; linhas?: LinhaDoTotal[]; total?: string; rotulo: string; ok: boolean; acao: () => void } | null = null;
    let esquerda: ReactNode = <MapaDoEstadio foco={foco} />;

    if (etapa === "pacotes") {
        const local = localDoMultieventos(m);
        contexto = PUBLICOS_DO_PACOTE[perfil];
        titulo = T.tituloPacotes;
        corpo = (
            <>
                {local && <p className="-mt-3 text-sm text-tertiary">{local}</p>}
                {limiteAtingido ? <Caixa tom="alerta" titulo={T.limite(m.limitePorUsuario)} /> : comprados > 0 ? <p className="text-sm text-tertiary">{T.jaComprou(comprados, m.limitePorUsuario - comprados)}</p> : null}
                {visiveis.length ? (
                    <ul className="flex flex-col gap-4">
                        {visiveis.map((p) => {
                            const lim = limiteDoComprador(p);
                            const fixo = lim.minimo === lim.maximo;
                            const faixas = p.desconto.tipo !== "nenhum" ? [...p.desconto.faixas].sort((a, b) => a.aPartirDe - b.aPartirDe) : [];
                            return (
                                <li key={p.id}>
                                    <button
                                        type="button"
                                        disabled={limiteAtingido}
                                        onClick={() => escolherPacote(p)}
                                        className="flex w-full items-start gap-4 rounded-2xl bg-primary p-5 text-left ring-1 ring-secondary transition duration-100 ease-linear outline-focus-ring hover:bg-primary_hover focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        <div className="flex min-w-0 flex-1 flex-col gap-3">
                                            <span className="text-lg font-semibold text-primary">{p.nome}</span>
                                            <div className="flex flex-wrap gap-2">
                                                <Chip>{fixo ? T.jogosFixos(lim.maximo) : T.jogosFaixa(lim.minimo, lim.maximo)}</Chip>
                                                {faixas.map((f) => (
                                                    <Chip key={f.aPartirDe} tom="sucesso">
                                                        {fixo ? T.descontoFixo(rotuloDoDesconto(p.desconto.tipo, f.valor)) : T.descontoFaixa(f.aPartirDe, rotuloDoDesconto(p.desconto.tipo, f.valor))}
                                                    </Chip>
                                                ))}
                                            </div>
                                            <span className="text-sm text-tertiary">
                                                {T.aPartir} <span className="text-md font-bold text-primary">{brl(aPartirDe(p))}</span>
                                            </span>
                                        </div>
                                        <ChevronRight className="mt-1 size-5 shrink-0 text-fg-quaternary" aria-hidden="true" />
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                ) : (
                    <div className="rounded-2xl bg-primary p-5 ring-1 ring-secondary">
                        <p className="font-semibold text-primary">{T.nenhum}</p>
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
        contexto = P.nome;
        titulo = todos ? T.tituloTodos(lim.maximo) : lim.minimo === lim.maximo ? T.tituloExatos(lim.maximo) : T.tituloFaixa(lim.minimo, lim.maximo);
        corpo = (
            <>
                {(todos || fora > 0) && (
                    <p className="-mt-3 text-sm text-tertiary">
                        {todos && T.todosInclusos} {fora > 0 && T.foraDeVenda(fora)}
                    </p>
                )}
                <ul className="flex flex-col gap-4">
                    {elegiveis.map(({ jogo: j }) => {
                        const bloqueado = jaTemSocio.includes(j.id);
                        const marcado = sel.includes(j.id);
                        return (
                            <li key={j.id} className={cx("rounded-2xl bg-primary p-5 ring-1 transition duration-100 ease-linear", marcado ? "ring-2 ring-brand" : "ring-secondary", bloqueado && "opacity-60")}>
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
                                    label={<span className="text-md font-semibold text-primary">{j.nome}</span>}
                                    hint={
                                        <span className="mt-2 flex flex-col gap-2">
                                            <span className="flex flex-wrap gap-2">
                                                <Chip>{diaDoJogo(j.data)}</Chip>
                                                <Chip>{horaDoJogo(j.data)}</Chip>
                                            </span>
                                            {bloqueado && <span className="text-sm text-warning-primary">{T.jaTemSocio}</span>}
                                        </span>
                                    }
                                />
                            </li>
                        );
                    })}
                </ul>
            </>
        );
        barra = {
            apoio: (
                <>
                    <b className="block text-md text-primary">{T.contagem(n, lim.maximo)}</b>
                    {n < lim.minimo ? T.faltam(lim.minimo - n) : f ? <span className="font-semibold text-success-primary">{rotuloDoDesconto(P.desconto.tipo, f.valor)}</span> : null}
                    {proxima && n >= lim.minimo && <span className="block">{T.proxima(proxima.aPartirDe - n, P.desconto.tipo === "valor" ? `−${brl(proxima.valor)}` : `${proxima.valor}%`)}</span>}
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
        const f = faixaPara(E, P, sel.length);
        // Ingressos possíveis, agrupados por setor (o card do setor, como no link de compra real).
        const porSetor = new Map<string, Map<string, { x: IngressoDoJogo; jogos: string[] }>>();
        sel.forEach((jid) =>
            opcoes(jid).forEach((x) => {
                const tipos = porSetor.get(x.setorId) ?? new Map();
                const o = tipos.get(chave(x)) ?? { x, jogos: [] };
                o.jogos.push(jid);
                tipos.set(chave(x), o);
                porSetor.set(x.setorId, tipos);
            }),
        );
        const primeira = Object.values(escolha)[0];
        const atual = modo === "igual" && primeira ? chave(ingressoDoJogo(primeira)!) : "";
        const aplicarIgual = (k: string) => {
            const nova: Record<string, string> = {};
            sel.forEach((jid) => {
                const x = opcoes(jid).find((i) => chave(i) === k);
                if (x) nova[jid] = x.id;
            });
            setEscolha(nova);
            setCadeira({});
        };
        /** Valor do ingresso no pacote, somado nos jogos escolhidos; só quando ele existe em todos. */
        const valorNosJogos = (o: { x: IngressoDoJogo; jogos: string[] }) =>
            o.jogos.length === sel.length
                ? sel.reduce((s, jid) => s + precoNoPacote(precoDe(opcoes(jid).find((i) => chave(i) === chave(o.x))!), f, P.desconto.tipo), 0)
                : undefined;
        const seletor = (jid: string, valor: string, onMudar: (v: string) => void) => (
            <NativeSelect
                aria-label={T.ingressoPara(jogoDoPacote(jid)!.nome)}
                value={valor}
                onChange={(e) => onMudar(e.target.value)}
                options={[{ label: T.escolhaIngresso, value: "" }, ...opcoes(jid).map((o) => ({ label: `${o.nome}, ${nomeDoSetor(o.setorId)}`, value: o.id }))]}
            />
        );
        contexto = T.nJogos(sel.length);
        titulo = T.tituloSetor;
        corpo =
            modo === "igual" ? (
                <>
                    <ul className="flex flex-col gap-4">
                        {[...porSetor.entries()].map(([setorId, tipos]) => {
                            const aberto = setorAberto === setorId;
                            const escolhidoAqui = atual.startsWith(`${setorId}|`);
                            const faltando = escolhidoAqui ? sel.filter((jid) => !escolha[jid]) : [];
                            return (
                                <li key={setorId} className={cx("rounded-2xl bg-primary ring-1 transition duration-100 ease-linear", escolhidoAqui ? "ring-2 ring-brand" : "ring-secondary")}>
                                    <div className="flex items-start gap-3 p-5">
                                        <button
                                            type="button"
                                            aria-expanded={aberto}
                                            onClick={() => {
                                                setSetorAberto(aberto ? null : setorId);
                                                if (!aberto) setFoco(setorId);
                                            }}
                                            className="flex min-w-0 flex-1 flex-col items-start gap-3 rounded-md text-left outline-focus-ring focus-visible:outline-2"
                                        >
                                            <span className="flex items-center gap-2 text-lg font-semibold text-primary">
                                                {nomeDoSetor(setorId)}
                                                <ChevronDown className={cx("size-5 text-fg-quaternary transition-transform duration-200", aberto && "rotate-180")} aria-hidden="true" />
                                            </span>
                                            {ACESSOS[setorId] && <Chip aria-label={T.acessos(ACESSOS[setorId])}>{ACESSOS[setorId].replace(/ /g, "")}</Chip>}
                                        </button>
                                        <Button color="link-color" size="md" onClick={() => verNoMapa(setorId)}>
                                            {T.verNoMapa}
                                        </Button>
                                    </div>
                                    <AnimatePresence initial={false}>
                                        {aberto && (
                                            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2, ease: "easeOut" }} className="overflow-hidden">
                                                <div className="flex flex-col gap-3 border-t border-secondary px-5 pt-4 pb-5">
                                                    <RadioGroup aria-label={nomeDoSetor(setorId)} value={atual} onChange={aplicarIgual} className="gap-2">
                                                        {[...tipos.entries()].map(([k, o]) => {
                                                            const valor = valorNosJogos(o);
                                                            return (
                                                                <RadioButton
                                                                    key={k}
                                                                    value={k}
                                                                    size="md"
                                                                    className="rounded-xl p-4 ring-1 ring-secondary data-[selected]:ring-2 data-[selected]:ring-brand"
                                                                    label={o.x.nome}
                                                                    hint={
                                                                        valor !== undefined ? (
                                                                            <>
                                                                                <span className="font-semibold text-primary tabular-nums">{brl(valor)}</span> {T.nosJogos(sel.length)}
                                                                            </>
                                                                        ) : (
                                                                            <span className="text-warning-primary">{T.emAlguns(o.jogos.length, sel.length)}</span>
                                                                        )
                                                                    }
                                                                />
                                                            );
                                                        })}
                                                    </RadioGroup>
                                                    {faltando.map((jid) => {
                                                        const j = jogoDoPacote(jid)!;
                                                        return (
                                                            <div key={jid} className="flex flex-col gap-2 rounded-xl bg-warning-primary p-4">
                                                                <span className="text-sm text-warning-primary">{T.naoTem(ingressoDoJogo(primeira!)!.nome, j.adversario)}</span>
                                                                {seletor(jid, "", (v) => setEscolha({ ...escolha, [jid]: v }))}
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </li>
                            );
                        })}
                    </ul>
                    <div>
                        <Button
                            color="link-color"
                            size="md"
                            onClick={() => {
                                setModo("jogo");
                                setFoco(null);
                            }}
                        >
                            {T.jogoAJogo}
                        </Button>
                    </div>
                </>
            ) : (
                <>
                    <ul className="flex flex-col gap-4">
                        {sel.map((jid) => {
                            const j = jogoDoPacote(jid)!;
                            const x = escolha[jid] ? ingressoDoJogo(escolha[jid]) : undefined;
                            return (
                                <li key={jid} className="flex flex-col gap-3 rounded-2xl bg-primary p-5 ring-1 ring-secondary">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex flex-col gap-2">
                                            <span className="text-md font-semibold text-primary">{j.nome}</span>
                                            <span className="flex flex-wrap gap-2">
                                                <Chip>{diaDoJogo(j.data)}</Chip>
                                                <Chip>{horaDoJogo(j.data)}</Chip>
                                            </span>
                                        </div>
                                        {x && (
                                            <Button color="link-color" size="md" onClick={() => verNoMapa(x.setorId)}>
                                                {T.verNoMapa}
                                            </Button>
                                        )}
                                    </div>
                                    {seletor(jid, escolha[jid] ?? "", (v) => {
                                        const nova = { ...escolha };
                                        if (v) nova[jid] = v;
                                        else delete nova[jid];
                                        setEscolha(nova);
                                        setCadeira({});
                                    })}
                                </li>
                            );
                        })}
                    </ul>
                    <div>
                        <Button
                            color="link-color"
                            size="md"
                            onClick={() => {
                                setModo("igual");
                                setEscolha({});
                                setCadeira({});
                            }}
                        >
                            {T.igual}
                        </Button>
                    </div>
                </>
            );
        const falta = sel.filter((jid) => !escolha[jid]).length;
        const precisaMapa = setoresComCadeira().size > 0;
        barra = {
            apoio: falta ? T.falta(falta) : undefined,
            ...linhasDoTotal(P),
            rotulo: falta ? T.continuar : precisaMapa ? T.escolherCadeira : T.verResumo,
            ok: !falta,
            acao: () => {
                if (precisaMapa) {
                    if (!fimDaReserva) setFimDaReserva(Date.now() + 10 * 60 * 1000);
                    setSetorDoMapa([...setoresComCadeira().keys()][0]);
                    ir("cadeiras");
                } else ir("resumo");
            },
        };
    } else if (P && etapa === "cadeiras") {
        const porSetor = setoresComCadeira();
        const ativo = setorDoMapa && porSetor.has(setorDoMapa) ? setorDoMapa : [...porSetor.keys()][0];
        const jogosDoAtivo = porSetor.get(ativo) ?? [];
        contexto = nomeDoSetor(ativo);
        titulo = T.tituloCadeira;
        esquerda = (
            <div className="flex h-full flex-col gap-3 bg-primary p-4 lg:overflow-auto lg:rounded-2xl lg:p-6 lg:ring-1 lg:ring-secondary">
                <h2 className="text-md font-semibold text-primary">{nomeDoSetor(ativo)}</h2>
                <div className="flex flex-1 items-center justify-center">
                    <MapaDeCadeiras E={E} jogos={jogosDoAtivo} setorId={ativo} escolhida={cadeira[ativo]} onEscolher={(c) => setCadeira({ ...cadeira, [ativo]: c })} />
                </div>
            </div>
        );
        corpo = (
            <>
                <p className="-mt-3 text-sm text-tertiary">{T.mesmaCadeira}</p>
                <ul className="flex flex-col gap-4">
                    {[...porSetor.entries()].map(([setorId, jogos]) => {
                        const livres = todasAsCadeiras().filter((c) => estadoDaCadeira(E, jogos, setorId, c) === "livre").length;
                        return (
                            <li key={setorId} className={cx("flex items-start gap-3 rounded-2xl bg-primary p-5 ring-1", setorId === ativo ? "ring-2 ring-brand" : "ring-secondary")}>
                                <div className="flex min-w-0 flex-1 flex-col gap-3">
                                    <span className="text-lg font-semibold text-primary">{nomeDoSetor(setorId)}</span>
                                    <span className="flex flex-wrap gap-2">
                                        <Chip>{T.valePara(jogos.length)}</Chip>
                                        {cadeira[setorId] ? <Chip tom="sucesso">{T.cadeira(cadeira[setorId])}</Chip> : <Chip>{T.livres(livres)}</Chip>}
                                    </span>
                                    {!cadeira[setorId] && <span className="text-sm text-tertiary">{T.semCadeira}</span>}
                                </div>
                                {porSetor.size > 1 && setorId !== ativo && (
                                    <Button
                                        color="link-color"
                                        size="md"
                                        onClick={() => {
                                            setSetorDoMapa(setorId);
                                            document.querySelector("main")?.scrollTo({ top: 0, behavior: "smooth" });
                                        }}
                                    >
                                        {T.verNoMapa}
                                    </Button>
                                )}
                            </li>
                        );
                    })}
                </ul>
            </>
        );
        const falta = [...porSetor.keys()].filter((s) => !cadeira[s]).length;
        const s = Math.max(0, Math.round(((fimDaReserva ?? agora) - agora) / 1000));
        barra = {
            apoio: (
                <>
                    {T.tempo} <span className="font-bold text-primary tabular-nums">{`${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`}</span>
                </>
            ),
            ...linhasDoTotal(P),
            rotulo: T.verResumo,
            ok: !falta,
            acao: () => ir("resumo"),
        };
    } else if (P && etapa === "resumo") {
        const v = valores(P)!;
        const linhas = sel.map((jid) => {
            const x = ingressoDoJogo(escolha[jid])!;
            return { jogoId: jid, x, cadeira: setorDoEstadio(x.setorId)?.comCadeira ? cadeira[x.setorId] : undefined };
        });
        const pagar = () => {
            // Protótipo: simula o ingresso esgotar no meio da compra; o torcedor troca só esse jogo (PMC-41).
            if (simular) {
                setSimular(false);
                const jid = sel[1] ?? sel[0];
                setErroJogo({ jogoId: jid, ingresso: ingressoDoJogo(escolha[jid])!.nome });
                return;
            }
            registrarCompraDePacote(P.id, escolha, cadeira);
            setPago({ total: v.total, linhas });
            setFimDaReserva(null);
            ir("pronto");
        };
        contexto = P.nome;
        titulo = T.tituloResumo;
        corpo = (
            <>
                {erroJogo && <Caixa tom="erro" titulo={T.esgotou(jogoDoPacote(erroJogo.jogoId)!.adversario)}>{T.esgotouDica(erroJogo.ingresso)}</Caixa>}
                <ul className="flex flex-col gap-4">
                    {linhas.map(({ jogoId, x, cadeira: c }) => {
                        const j = jogoDoPacote(jogoId)!;
                        const ruim = erroJogo?.jogoId === jogoId;
                        return (
                            <li key={jogoId} className={cx("flex flex-col gap-3 rounded-2xl bg-primary p-5 ring-1", ruim ? "ring-2 ring-error" : "ring-secondary")}>
                                <span className="text-md font-semibold text-primary">{j.nome}</span>
                                <span className="flex flex-wrap gap-2">
                                    <Chip>{diaDoJogo(j.data)}</Chip>
                                    <Chip>{horaDoJogo(j.data)}</Chip>
                                    <Chip>{nomeDoSetor(x.setorId)}</Chip>
                                    <Chip>{x.nome}</Chip>
                                    {c && <Chip>{T.cadeira(c)}</Chip>}
                                </span>
                                {ruim && (
                                    <div>
                                        <Button
                                            color="secondary"
                                            size="md"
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
                <p className="flex items-center gap-2 text-sm text-tertiary">
                    <InfoCircle className="size-4 shrink-0 text-fg-quaternary" aria-hidden="true" />
                    {T.acesso}
                </p>
                <p className="text-xs text-quaternary">{T.notaJuridica}</p>
            </>
        );
        barra = { ...linhasDoTotal(P), rotulo: T.pagar, ok: !erroJogo, acao: pagar };
    } else if (P && etapa === "pronto" && pago) {
        corpo = (
            <>
                <section className="flex flex-col items-center gap-2 rounded-2xl bg-primary p-7 text-center ring-1 ring-secondary">
                    <CheckCircle className="size-10 text-success-primary" aria-hidden="true" />
                    <h2 className="text-xl font-bold text-primary">{T.pronto(pago.linhas.length)}</h2>
                    <p className="text-sm text-tertiary">{T.prontoDica(P.nome, brl(pago.total))}</p>
                </section>
                <ul className="flex flex-col gap-4">
                    {pago.linhas.map(({ jogoId, x, cadeira: c }) => {
                        const j = jogoDoPacote(jogoId)!;
                        return (
                            <li key={jogoId} className="flex flex-col gap-3 rounded-2xl bg-primary p-5 ring-1 ring-secondary">
                                <span className="text-md font-semibold text-primary">{j.nome}</span>
                                <span className="flex flex-wrap gap-2">
                                    <Chip>{diaDoJogo(j.data)}</Chip>
                                    <Chip>{nomeDoSetor(x.setorId)}</Chip>
                                    <Chip>{x.nome}</Chip>
                                    {c && <Chip>{T.cadeira(c)}</Chip>}
                                </span>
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

    // Voltar, na seta da barra do evento (como no link de compra real).
    const anterior: Partial<Record<Etapa, Etapa>> = {
        jogos: "pacotes",
        ingressos: "jogos",
        cadeiras: "ingressos",
        resumo: setoresComCadeira().size > 0 ? "cadeiras" : "ingressos",
    };
    const voltar = anterior[etapa];

    const ferramentas = (
        // Ferramentas de protótipo (fora da interface do torcedor).
        <div className="flex shrink-0 flex-wrap items-center gap-2 bg-gray-900 px-4 py-2 text-xs text-white">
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
    );

    return (
        <CheckoutIngresse titulo={m.nome} usuario={T.usuario} capa={CAPA} ferramentas={ferramentas} onVoltar={voltar ? () => ir(voltar) : undefined}>
            <div className="grid w-full grid-cols-1 lg:h-full lg:grid-cols-[1fr_640px] lg:gap-6 lg:p-6">
                <div className="min-h-0 lg:h-full">{esquerda}</div>
                <section className="flex flex-col bg-primary lg:min-h-0 lg:overflow-hidden lg:rounded-2xl lg:ring-1 lg:ring-secondary">
                    <div id="painel-da-compra" className="flex flex-col gap-6 px-4 pt-6 pb-6 md:px-6 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
                        {titulo && (
                            <div className="flex flex-wrap items-start justify-between gap-4">
                                <div className="flex min-w-0 flex-col gap-1">
                                    {contexto && <span className="text-sm text-tertiary">{contexto}</span>}
                                    <h2 className="text-xl font-bold text-primary md:text-display-xs">{titulo}</h2>
                                </div>
                                {etapa !== "resumo" && (
                                    <Button color="secondary" size="md" iconLeading={Tag01} onClick={() => setCupomAberto(true)}>
                                        {T.cupom}
                                    </Button>
                                )}
                            </div>
                        )}
                        {corpo}
                    </div>
                    {barra && (
                        <div className="hidden lg:block">
                            <BarraTotal variante="painel" apoio={barra.apoio} linhas={barra.linhas} total={barra.total} rotulo={barra.rotulo} ok={barra.ok} onAvancar={barra.acao} />
                        </div>
                    )}
                </section>
            </div>
            {barra && (
                <>
                    <div className="h-48 lg:hidden" aria-hidden="true" />
                    <div className="fixed inset-x-0 bottom-0 z-20 lg:hidden">
                        <BarraTotal variante="rodape" apoio={barra.apoio} linhas={barra.linhas} total={barra.total} rotulo={barra.rotulo} ok={barra.ok} onAvancar={barra.acao} />
                    </div>
                </>
            )}
            <CupomModal isOpen={cupomAberto} onClose={() => setCupomAberto(false)} onAplicar={() => T.cupomInvalido} />
        </CheckoutIngresse>
    );
}

/** Mapa do estádio; "Ver no mapa" destaca o setor com um anel e o nome dele. */
function MapaDoEstadio({ foco }: { foco: string | null }) {
    const pos = foco ? NO_MAPA[foco] : undefined;
    return (
        <div className="flex h-[280px] items-center justify-center overflow-hidden bg-secondary sm:h-[360px] lg:h-full">
            <div className="relative aspect-[1698/1384] h-full max-w-full">
                <img src={MAPA} alt={T.mapa} className="size-full object-contain" />
                <AnimatePresence>
                    {pos && foco && (
                        <motion.div
                            key={foco}
                            initial={{ opacity: 0, scale: 0.6 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.6 }}
                            transition={{ duration: 0.2, ease: "easeOut" }}
                            className="pointer-events-none absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1"
                            style={{ left: `${pos[0]}%`, top: `${pos[1]}%` }}
                        >
                            <span className="relative flex size-8">
                                <span className="absolute inset-0 animate-ping rounded-full bg-brand-solid opacity-40 motion-reduce:animate-none" />
                                <span className="relative m-auto size-4 rounded-full bg-brand-solid ring-4 ring-white" />
                            </span>
                            <span className="rounded-md bg-primary-solid px-2 py-1 text-xs font-semibold whitespace-nowrap text-white shadow-md">{nomeDoSetor(foco)}</span>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}

function Chip({ children, tom = "neutro", ...rest }: { children: ReactNode; tom?: "neutro" | "sucesso"; "aria-label"?: string }) {
    return (
        <Badge size="md" type="color" color={tom === "sucesso" ? "success" : "gray"} {...rest}>
            {children}
        </Badge>
    );
}

function Caixa({ tom, titulo, children }: { tom: "info" | "alerta" | "erro"; titulo?: string; children?: ReactNode }) {
    const estilos = {
        info: ["bg-secondary ring-1 ring-secondary", "text-primary", InfoCircle],
        alerta: ["bg-warning-primary", "text-warning-primary", AlertCircle],
        erro: ["bg-error-primary", "text-error-primary", AlertCircle],
    } as const;
    const [fundo, texto, Icone] = estilos[tom];
    return (
        <div role={tom === "info" ? "status" : "alert"} className={cx("flex gap-3 rounded-xl px-4 py-3 text-sm", fundo)}>
            <Icone className={cx("mt-0.5 size-5 shrink-0", texto)} aria-hidden="true" />
            <div className="flex flex-col gap-0.5">
                {titulo && <p className={cx("font-semibold", texto)}>{titulo}</p>}
                {children && <div className="text-secondary">{children}</div>}
            </div>
        </div>
    );
}
