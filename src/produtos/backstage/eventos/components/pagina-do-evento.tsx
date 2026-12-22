import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, ChevronDown, MarkerPin01, SearchLg, Share01, Ticket01 } from "@untitledui/icons";
import { cx } from "@/utils/cx";
import { CLASSIFICACOES } from "./classificacao-indicativa";

/*
 * A página do evento do site, como está na main do awa-discovery-web (src/features/event, commit 9e3da19 de
 * 22/12/2026), desenhada aqui a partir do formulário (pedido do Victor em 22/12/2026: "melhorar o preview, tira a
 * engrenagem e usar o layout da main do awa-discovery-web, herdando o banner/capa que foi subida para o evento").
 *
 * O que é do site e vem igual: o herói escuro com o título, o "Quando" e o "Onde"; o cartão de compra à direita, preso
 * no alto, com a capa em 3:4; "Datas e horários" (sete dias por vez); "Sobre o evento" com "Informações gerais" e a
 * descrição; "Ingressos" (Decreto 13.108); "Local · como chegar"; "O que rola"; a faixa preta que desce quando o herói
 * sai da tela e, no celular, a barra de compra no pé. Os textos são os do site (src/i18n/messages/pt-BR.ts).
 *
 * O que é daqui:
 * - "Informações gerais" também lista as Regras de entrada (portões, documento, itens proibidos, contato) e diz o que
 *   vale para os menores na Classificação (pedido do Victor no mesmo dia: "até as informações novas de entrada e afins
 *   devem aparecer na página de detalhes do evento, no bloco de informações gerais"). A main ainda não tem essas linhas.
 * - As quebras do site são por largura de janela; aqui são por largura do quadro (container queries), para o
 *   Computador e o Celular da prévia mostrarem cada um o seu desenho.
 * - O fundo do herói fica liso: as partículas do site são o enfeite que ele mesmo tira com o movimento reduzido.
 * - Os botões de compra não compram: é uma prévia.
 * - As cores são as do site, que só tem tema claro: o tema escuro do Backstage não muda a página.
 */

export interface SessaoDaPagina {
    /** ISO local `AAAA-MM-DDTHH:mm`. */
    inicio: string;
    fim?: string;
}

export interface LinhaDasRegras {
    id: string;
    titulo: string;
    frase: string;
}

export interface DadosDaPagina {
    nome: string;
    /** A capa recortada (data URL). Sem ela, o lugar dela fica cinza, como o do site sem banner. */
    capa?: string;
    altDaCapa?: string;
    local: string;
    cidade?: string;
    /** Em ordem. Vazio: a página fica sem o "Quando" e sem os "Horários". */
    sessoes: SessaoDaPagina[];
    /** O fim previsto do evento (a última sessão termina aqui). */
    fim?: string;
    descricaoHtml?: string;
    /** `"0"` é Livre; vazio, a linha não aparece. */
    idadeMinima: string;
    /** As Regras de entrada já em frase, na ordem do formulário (`itensDaPagina`). */
    regras: LinhaDasRegras[];
    meiaEntrada: boolean;
    /** Decreto 13.108: `null` fora dele; sem o total, "não informado". */
    ingressos: { total: number; meias: number } | "nao-informado" | null;
    categorias: string[];
}

/* ---------------- datas, como o site escreve (src/utils/format.ts) ---------------- */

const DIA_MS = 24 * 60 * 60 * 1000;
const pad = (n: number) => String(n).padStart(2, "0");
const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const data = (iso: string) => new Date(iso);
const valida = (iso?: string): iso is string => !!iso && !Number.isNaN(new Date(iso).getTime());

function partes(iso: string) {
    const d = data(iso);
    const nome = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("pt-BR", o).format(d).replace(".", "");
    return { semana: nome({ weekday: "short" }), dia: String(d.getDate()), mes: nome({ month: "short" }), ano: String(d.getFullYear()) };
}

/** "21h" ou "21h30". */
const hora = (iso: string) => {
    const d = data(iso);
    return d.getMinutes() ? `${pad(d.getHours())}h${pad(d.getMinutes())}` : `${pad(d.getHours())}h`;
};
/** "Sáb 30 jan". */
const diaCurto = (iso: string) => {
    const p = partes(iso);
    return `${maiuscula(p.semana)} ${p.dia} ${p.mes}`;
};
/** "sáb 30 jan", dentro da frase. */
const diaNaFrase = (iso: string) => {
    const t = diaCurto(iso);
    return t.charAt(0).toLowerCase() + t.slice(1);
};
const duraDias = (inicio: string, fim?: string) => valida(fim) && data(fim).getTime() - data(inicio).getTime() >= DIA_MS;

/** O "Quando" do herói: "Sáb 30 jan 2027 · 20h", ou "Seg 21 dez 2026 a ter 5 jan 2027". */
function quando(inicio: string, fim?: string) {
    if (!duraDias(inicio, fim)) return `${diaCurto(inicio)} ${partes(inicio).ano} · ${hora(inicio)}`;
    const mesmoAno = partes(inicio).ano === partes(fim!).ano;
    return `${diaCurto(inicio)}${mesmoAno ? "" : ` ${partes(inicio).ano}`} a ${diaNaFrase(fim!)} ${partes(fim!).ano}`;
}
/** O da barra do celular, sem o ano. */
function quandoCurto(inicio: string, fim?: string) {
    return duraDias(inicio, fim) ? `${diaCurto(inicio)} a ${diaNaFrase(fim!)}` : diaCurto(inicio);
}
/** A linha "Horários" de "Informações gerais". */
function horarios(inicio: string, fim?: string) {
    if (duraDias(inicio, fim)) return `Início ${diaNaFrase(inicio)} às ${hora(inicio)} · fim previsto ${diaNaFrase(fim!)} às ${hora(fim!)}`;
    return valida(fim) ? `Início às ${hora(inicio)} · fim previsto às ${hora(fim)}` : `Início às ${hora(inicio)}`;
}

interface DiaDasSessoes {
    chave: string;
    semana: string;
    dia: string;
    titulo: string;
    horas: string[];
}

/** "Datas e horários": por mês e por dia, cada dia uma vez com todas as horas. Só com duas sessões ou mais. */
function mesesDasSessoes(sessoes: SessaoDaPagina[]) {
    const dias = new Map<string, DiaDasSessoes & { mes: string }>();
    for (const s of sessoes) {
        if (!valida(s.inicio)) continue;
        const chave = s.inicio.slice(0, 10);
        const atual = dias.get(chave);
        if (atual) atual.horas.push(hora(s.inicio));
        else {
            const p = partes(s.inicio);
            const mes = maiuscula(new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(data(s.inicio)));
            dias.set(chave, { chave, mes, semana: maiuscula(p.semana), dia: p.dia, titulo: `${p.dia} ${p.mes}`, horas: [hora(s.inicio)] });
        }
    }
    return [...dias.values()];
}

/* ---------------- descrição, como o site limpa (_utils/sanitize-description.ts) ---------------- */

const TAGS_DA_DESCRICAO = new Set(["P", "BR", "STRONG", "B", "EM", "I", "U", "S", "UL", "OL", "LI", "A", "H2", "H3", "H4"]);

function limparDescricao(html: string): string {
    const doc = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
    const raiz = doc.body.firstElementChild;
    if (!raiz) return "";
    const limpar = (no: Element) => {
        for (const filho of [...no.childNodes]) {
            if (filho.nodeType === Node.TEXT_NODE) continue;
            if (filho.nodeType !== Node.ELEMENT_NODE) {
                filho.remove();
                continue;
            }
            const el = filho as Element;
            limpar(el);
            if (!TAGS_DA_DESCRICAO.has(el.tagName)) {
                el.replaceWith(...el.childNodes);
                continue;
            }
            for (const a of [...el.attributes]) if (!(el.tagName === "A" && a.name === "href")) el.removeAttribute(a.name);
            if (el.tagName === "A") {
                if (!/^(https?:|mailto:|tel:)/i.test(el.getAttribute("href") ?? "")) el.removeAttribute("href");
                el.setAttribute("target", "_blank");
                el.setAttribute("rel", "noopener noreferrer nofollow");
            }
            if (el.tagName === "P" && !el.textContent?.trim() && !el.querySelector("br")) el.remove();
        }
    };
    limpar(raiz);
    return raiz.innerHTML;
}

const temPalavras = (html?: string) => !!html && /[\p{L}\p{N}]/u.test(new DOMParser().parseFromString(html, "text/html").body.textContent ?? "");

/* ---------------- tamanhos do site (global.css), medidos pela largura do quadro ---------------- */

const TEXTO_HERO = "text-[clamp(2.75rem,1.9143rem+3.4286cqw,5rem)] leading-[1.02] tracking-[-0.035em]";
const TEXTO_TITULO_2 = "text-[clamp(1.75rem,1.4714rem+1.1429cqw,2.5rem)] leading-[1.15] tracking-[-0.02em]";
const TEXTO_TITULO_4 = "text-[clamp(1.25rem,1.2036rem+0.1905cqw,1.375rem)] leading-[1.3]";

const TITULO_DA_SECAO = "mb-3 text-sm leading-[1.4] font-semibold tracking-[0.08em] text-neutral-600 uppercase";
const CARTAO = "relative overflow-hidden rounded-lg border border-neutral-200 bg-white @max-[767px]:border-transparent";
/** O secundário do site: 2 px de tinta, fundo branco. */
const BOTAO_SECUNDARIO = "inline-flex items-center justify-center rounded-lg bg-white font-semibold text-neutral-950 ring-2 ring-neutral-950";
/** O primário do site: o vermelho da marca, com borda de 2 px da mesma cor. */
const BOTAO_PRIMARIO =
    "inline-flex items-center justify-center gap-2 rounded-lg border-2 border-(--site-marca) bg-(--site-marca) text-center font-semibold text-balance text-(--site-branco)";

/**
 * A descrição como o site a mostra: a primeira linha maior, o negrito em tinta, as listas com marcador. Os títulos (h2,
 * h3) passam pela limpeza, mas o site não dá estilo a eles: saem do tamanho do texto, e aqui também.
 */
const CLASSES_DA_DESCRICAO = cx(
    "flex flex-col gap-4 text-lg text-neutral-700 [&>*]:max-w-[42rem]",
    "[&_b]:font-semibold [&_b]:text-neutral-950 [&_strong]:font-semibold [&_strong]:text-neutral-950",
    "[&>p:first-child]:text-[clamp(1.25rem,1.2036rem+0.1905cqw,1.375rem)] [&>p:first-child]:leading-[1.3] [&>p:first-child]:font-semibold [&>p:first-child]:text-neutral-950",
    "[&_a]:underline [&_a]:underline-offset-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6",
);

/** Os dias em grupos de mês, na ordem. */
function porMes(dias: (DiaDasSessoes & { mes: string })[]) {
    const meses = new Map<string, (DiaDasSessoes & { mes: string })[]>();
    for (const d of dias) meses.set(d.mes, [...(meses.get(d.mes) ?? []), d]);
    return [...meses.entries()];
}

/** Quantos dias "Datas e horários" mostra por vez (session-window.ts). */
const DIAS_POR_VEZ = 7;
/** No celular, as primeiras horas do dia e um "+N" para o resto. */
const HORAS_NO_CELULAR = 3;

export function PaginaDoEvento({ dados }: { dados: DadosDaPagina }) {
    const rolagem = useRef<HTMLDivElement>(null);
    const heroi = useRef<HTMLElement>(null);
    const [barraAberta, setBarraAberta] = useState(false);
    const [diasVisiveis, setDiasVisiveis] = useState(DIAS_POR_VEZ);

    // A faixa preta com o nome desce embaixo do cabeçalho quando o herói sai da tela (event-page/index.astro).
    useEffect(() => {
        const raiz = rolagem.current;
        const alvo = heroi.current;
        if (!raiz || !alvo) return;
        const observador = new IntersectionObserver(([e]) => setBarraAberta(!e.isIntersecting && e.boundingClientRect.top < (e.rootBounds?.top ?? 0) + 72), {
            root: raiz,
            rootMargin: "-72px 0px 0px 0px",
        });
        observador.observe(alvo);
        return () => observador.disconnect();
    }, []);

    const sessoes = dados.sessoes.filter((s) => valida(s.inicio));
    const inicio = sessoes[0]?.inicio;
    const fim = valida(dados.fim) ? dados.fim : sessoes.at(-1)?.fim;
    const dias = useMemo(() => (sessoes.length > 1 ? mesesDasSessoes(sessoes) : []), [sessoes]);
    const descricao = useMemo(() => (temPalavras(dados.descricaoHtml) ? limparDescricao(dados.descricaoHtml!) : ""), [dados.descricaoHtml]);
    const lugar = dados.local || dados.cidade || "";
    // A cidade depois do local só quando o nome do local não a diz.
    const cidadeDepois = dados.cidade && dados.local && !dados.local.toLowerCase().includes(dados.cidade.split(",")[0].toLowerCase()) ? dados.cidade : "";
    const textoQuando = inicio ? quando(inicio, fim) : "";
    const detalhesDaBarra = [textoQuando, [dados.local, cidadeDepois].filter(Boolean).join(", ")].filter(Boolean).join(" · ");
    const metaDoPe = [inicio ? quandoCurto(inicio, fim) : "", dados.local].filter(Boolean).join(" · ");
    const mapa = lugar ? `https://maps.google.com/maps?q=${encodeURIComponent([dados.local, dados.cidade].filter(Boolean).join(", "))}&z=16&hl=pt-BR&output=embed` : "";

    const menores = dados.regras.find((r) => r.id === "menores");
    const classificacao = CLASSIFICACOES[dados.idadeMinima];
    // A Classificação vem antes dos Horários (pedido do Victor, 22/12/2026); na main, os Horários abrem o quadro. Ela
    // ocupa a linha inteira: na metade, sobrava um buraco ao lado, porque os Horários sempre pegam a linha toda.
    // Antes: ...(inicio ? [{ termo: "Horários", ... }] : []), e então a Classificação, larga só com a frase dos menores.
    const linhas: { termo: string; valor: string; larga?: boolean; caixa?: typeof classificacao }[] = [
        ...(classificacao
            ? [
                  {
                      termo: "Classificação",
                      valor: dados.idadeMinima === "0" ? "Livre para todos os públicos." : [`${dados.idadeMinima} anos.`, menores?.frase].filter(Boolean).join(" "),
                      caixa: classificacao,
                      // larga: !!menores && dados.idadeMinima !== "0",
                      larga: true,
                  },
              ]
            : []),
        ...(inicio ? [{ termo: "Horários", valor: horarios(inicio, fim), larga: true }] : []),
        ...(dados.meiaEntrada ? [{ termo: "Meia-entrada", valor: "Com comprovante na entrada." }] : []),
        ...dados.regras.filter((r) => r.id !== "menores").map((r) => ({ termo: r.titulo, valor: r.frase, larga: r.frase.length > 60 })),
    ];

    const capa = dados.capa ? (
        <img src={dados.capa} alt={dados.altDaCapa || dados.nome} className="absolute inset-0 block size-full object-cover" />
    ) : (
        <span className="absolute inset-0 bg-neutral-200" aria-hidden="true" />
    );

    return (
        <div ref={rolagem} className="@container h-full overflow-y-auto overscroll-contain bg-neutral-100">
            <div
                data-barra={barraAberta ? "aberta" : undefined}
                className={cx(
                    "group/site min-h-full bg-neutral-100 text-neutral-950 [font-family:Elza,var(--font-body)]",
                    // As cores do site que o Untitled não tem (global.css do awa-discovery-web). O branco também: aqui o
                    // `text-white` do AFTER DS vira preto no tema escuro, e o site não tem tema escuro.
                    "[--site-carvao:#121212] [--site-marca:#e52619] [--site-branco:#fff]",
                    // O espaço fluido da página e a geometria do cartão de compra (event-page/styles).
                    "[--margem:1.5rem] @min-[768px]:[--margem:2.5rem] @min-[1024px]:[--margem:3rem]",
                    "[--heroi-y:clamp(2.5rem,1.9429rem+2.2857cqw,4rem)] [--topo:clamp(2.5rem,1.9429rem+2.2857cqw,4rem)]",
                    "[--pilha:clamp(2.5rem,2.1286rem+1.5238cqw,3.5rem)] [--secao:clamp(4rem,3.2571rem+3.0476cqw,6rem)]",
                    "[--cartao-pad:clamp(1.5rem,1.3143rem+0.7619cqw,2rem)] [--cabecalho:65px] [--cartao-margem:calc((var(--topo)-0.5rem)/2)]",
                    // A altura da janela é a do quadro da prévia (`--janela`), não a do navegador.
                    "[--lateral:clamp(280px,calc((var(--janela,100svh)-var(--cabecalho)-2*var(--cartao-margem)-10.375rem-var(--cartao-pad))*0.75+4px),416px)]",
                )}
            >
                {/* Cabeçalho do site, com a faixa do evento embaixo. */}
                <div className="sticky top-0 z-[100]">
                    <header className="border-b border-neutral-200 bg-white">
                        <div className="mx-auto flex h-16 w-full max-w-[calc(82rem+2*var(--margem))] items-center gap-4 px-(--margem) @min-[768px]:gap-6 @max-[640px]:h-[72px] @max-[640px]:gap-1">
                            <span className="flex min-h-12 shrink-0 items-center @max-[640px]:w-11">
                                <img src="/backstage/site/ingresse-wordmark.svg" alt="Ingresse" width={167} height={28} className="h-7 w-auto max-w-none brightness-0 @max-[640px]:hidden" />
                                <img src="/backstage/site/ingresse-glyph.svg" alt="Ingresse" width={42} height={32} className="hidden h-6 w-auto max-w-none brightness-0 @max-[640px]:block" />
                            </span>
                            {dados.categorias[0] && (
                                <span className="flex h-11 min-w-0 items-center gap-1.5 rounded-lg px-3 text-md font-semibold text-neutral-950">
                                    {/* O site esconde o nome no celular e fica com o ícone da categoria; sem ícone aqui, o nome fica. */}
                                    <span className="truncate">{dados.categorias[0]}</span>
                                    <ChevronDown className="size-5 shrink-0" aria-hidden="true" />
                                </span>
                            )}
                            <span className="ml-auto flex shrink-0 items-center gap-2 @max-[640px]:gap-1">
                                <span className={cx(BOTAO_SECUNDARIO, "size-12 ring-1")} aria-hidden="true">
                                    <SearchLg className="size-6" />
                                </span>
                                <span className={cx(BOTAO_SECUNDARIO, "h-12 gap-2 px-4 text-lg ring-1 @max-[767px]:hidden")}>
                                    <MarkerPin01 className="size-5" aria-hidden="true" />
                                    Brasil
                                    <ChevronDown className="size-5" aria-hidden="true" />
                                </span>
                                <span className={cx(BOTAO_SECUNDARIO, "h-12 gap-2 px-4 text-lg ring-1 @max-[1023px]:hidden")}>
                                    <Ticket01 className="size-5" aria-hidden="true" />
                                    Revenda
                                    <ArrowUpRight className="size-5" aria-hidden="true" />
                                </span>
                                <span className="inline-flex h-12 items-center rounded-lg bg-neutral-950 px-5 text-lg font-semibold text-(--site-branco)">Acessar</span>
                            </span>
                        </div>
                    </header>
                    <div
                        aria-hidden="true"
                        className="grid grid-rows-[0fr] bg-neutral-950 text-(--site-branco) transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] group-data-[barra=aberta]/site:grid-rows-[1fr] motion-reduce:transition-none"
                    >
                        <div className="mx-auto flex min-h-0 w-full max-w-[1280px] items-center gap-3 overflow-hidden px-6 @max-[767px]:px-4">
                            {dados.capa && <img src={dados.capa} alt="" className="my-2 size-8 shrink-0 rounded-lg object-cover @max-[767px]:hidden" />}
                            <p className="flex min-w-0 items-baseline gap-3 whitespace-nowrap @max-[767px]:flex-1 @max-[767px]:gap-2 @max-[767px]:py-2">
                                <strong className="min-w-0 shrink truncate text-md leading-[1.55] font-semibold text-(--site-branco) @max-[767px]:flex-1 @max-[767px]:text-sm">{dados.nome}</strong>
                                <span className="min-w-0 shrink truncate text-sm leading-[1.55] text-neutral-300 @max-[767px]:max-w-[45%] @max-[767px]:shrink-0">{detalhesDaBarra}</span>
                            </p>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-[minmax(var(--margem),1fr)_minmax(0,82rem)_minmax(var(--margem),1fr)] @min-[1024px]:grid-cols-[minmax(var(--margem),1fr)_minmax(0,calc(82rem-4rem-var(--lateral)))_4rem_var(--lateral)_minmax(var(--margem),1fr)] @min-[1024px]:pb-(--secao)">
                    <div className="col-span-full row-start-1 bg-(--site-carvao)" aria-hidden="true" />
                    <section
                        ref={heroi}
                        aria-labelledby="pagina-titulo"
                        className="relative z-1 col-start-2 row-start-1 flex items-center justify-center gap-16 py-(--heroi-y) text-neutral-50 @min-[761px]:justify-start @min-[1024px]:col-end-4 @min-[1024px]:min-h-[22rem] @min-[1024px]:items-end @min-[1024px]:pr-12"
                    >
                        <div className="w-[min(360px,72%)] shrink-0 @min-[761px]:w-[min(360px,32cqw)] @min-[1024px]:hidden">
                            <div className="relative aspect-[3/4] overflow-hidden rounded-lg border border-neutral-500">{capa}</div>
                        </div>
                        <div className="hidden min-w-0 flex-1 flex-col gap-6 @min-[761px]:flex">
                            <h1 id="pagina-titulo" className={cx("max-w-[14em] font-semibold text-balance text-neutral-50", TEXTO_HERO)}>
                                {dados.nome}
                            </h1>
                            <div className="flex flex-wrap gap-x-8 gap-y-4">
                                {textoQuando && <Fato rotulo="Quando">{textoQuando}</Fato>}
                                {lugar && (
                                    <Fato rotulo="Onde">
                                        <span className="text-(--site-branco) underline decoration-2 underline-offset-4">{lugar}</span>
                                        {cidadeDepois && ` · ${cidadeDepois}`}
                                    </Fato>
                                )}
                            </div>
                            <div className="flex @min-[1024px]:hidden">
                                <span className={cx(BOTAO_PRIMARIO, "min-h-14 px-8 text-xl leading-[1.15]")}>
                                    <Ticket01 className="size-8" aria-hidden="true" />
                                    Escolher ingressos
                                </span>
                            </div>
                        </div>
                    </section>

                    <main className="col-start-2 row-start-2 flex flex-col gap-(--pilha) pt-(--topo)">
                        <div className="@min-[761px]:hidden">
                            <h2 className={cx("mt-4 mb-3 font-bold text-balance text-neutral-950", TEXTO_HERO)}>{dados.nome}</h2>
                            <p className="mb-3 text-lg text-neutral-700">
                                {[lugar && <span key="l" className="underline underline-offset-4">{lugar}</span>, textoQuando].filter(Boolean).reduce<ReactNode[]>((a, b, i) => (i ? [...a, " · ", b] : [b]), [])}
                            </p>
                        </div>

                        {dias.length > 0 && (
                            <section aria-labelledby="pagina-sessoes">
                                <h2 id="pagina-sessoes" className={TITULO_DA_SECAO}>
                                    Datas e horários
                                </h2>
                                <div className={CARTAO}>
                                    {porMes(dias.slice(0, diasVisiveis)).map(([mes, doMes]) => (
                                        <section key={mes} aria-label={mes}>
                                            <h3 className="bg-neutral-100 px-6 py-3 text-md font-semibold text-neutral-700">{mes}</h3>
                                            <ul className="divide-y divide-neutral-200">
                                                {doMes.map((d) => (
                                                    <li key={d.chave} className="flex items-center gap-4 px-6 py-4 @max-[767px]:gap-3 @max-[767px]:px-4">
                                                        <span className="flex w-14 shrink-0 flex-col items-center rounded-md bg-neutral-100 py-1 leading-none" aria-hidden="true">
                                                            <span className="text-sm text-neutral-700">{d.semana}</span>
                                                            <span className={cx("mt-1 font-semibold text-neutral-950", TEXTO_TITULO_4)}>{d.dia}</span>
                                                        </span>
                                                        <span className="flex min-w-0 flex-1 flex-col gap-2">
                                                            <span className="flex flex-wrap items-baseline gap-x-2 text-lg font-semibold text-neutral-950">
                                                                {d.titulo}
                                                                {d.horas.length > 1 && <span className="text-sm font-normal text-neutral-500">{d.horas.length} sessões</span>}
                                                            </span>
                                                            <span className="flex flex-wrap gap-1.5 @max-[767px]:gap-1">
                                                                {d.horas.map((h, i) => (
                                                                    <span key={h} className={cx(i >= HORAS_NO_CELULAR && "@max-[767px]:sr-only")}>
                                                                        <Etiqueta>{h}</Etiqueta>
                                                                    </span>
                                                                ))}
                                                                {d.horas.length > HORAS_NO_CELULAR && (
                                                                    <span className="@min-[768px]:hidden" aria-hidden="true">
                                                                        <Etiqueta>+{d.horas.length - HORAS_NO_CELULAR}</Etiqueta>
                                                                    </span>
                                                                )}
                                                            </span>
                                                        </span>
                                                        <span className={cx(BOTAO_SECUNDARIO, "ml-auto h-11 shrink-0 px-5 text-md")}>Escolher</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </section>
                                    ))}
                                    {dias.length > DIAS_POR_VEZ && (
                                        <div className="flex divide-x divide-neutral-200 border-t border-neutral-200">
                                            {diasVisiveis < dias.length && (
                                                <BotaoDasDatas onPress={() => setDiasVisiveis((n) => n + DIAS_POR_VEZ)}>Ver próximas datas</BotaoDasDatas>
                                            )}
                                            {diasVisiveis > DIAS_POR_VEZ && (
                                                <BotaoDasDatas aberto onPress={() => setDiasVisiveis(DIAS_POR_VEZ)}>
                                                    Ocultar próximas datas
                                                </BotaoDasDatas>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </section>
                        )}

                        <section aria-labelledby="pagina-sobre">
                            <h2 id="pagina-sobre" className={TITULO_DA_SECAO}>
                                Sobre o evento
                            </h2>
                            <div className={cx(CARTAO, "flex flex-col gap-4 p-8 @max-[639px]:p-6")}>
                                {linhas.length > 0 && (
                                    <>
                                        <h3 className={cx("font-semibold text-neutral-600 uppercase", TEXTO_TITULO_4)}>Informações gerais</h3>
                                        <dl className="grid grid-cols-1 gap-x-8 gap-y-6 @min-[640px]:grid-cols-2">
                                            {linhas.map((l) => (
                                                <div key={l.termo} className={cx(l.larga && "@min-[640px]:col-span-2")}>
                                                    <dt className="mb-1 text-md leading-[1.55] font-semibold text-neutral-950">{l.termo}</dt>
                                                    <dd className={cx("text-md leading-6 text-neutral-700", l.caixa && "flex items-start gap-2")}>
                                                        {l.caixa && (
                                                            <span
                                                                aria-hidden="true"
                                                                className="inline-flex size-6 shrink-0 items-center justify-center rounded-[4px] text-sm leading-none font-bold"
                                                                style={{ backgroundColor: l.caixa.fundo, color: l.caixa.texto }}
                                                            >
                                                                {l.caixa.sigla}
                                                            </span>
                                                        )}
                                                        <span>{l.valor}</span>
                                                    </dd>
                                                </div>
                                            ))}
                                        </dl>
                                    </>
                                )}
                                {descricao ? (
                                    <div className={cx(CLASSES_DA_DESCRICAO, linhas.length > 0 && "mt-4 border-t border-neutral-200 pt-6")} dangerouslySetInnerHTML={{ __html: descricao }} />
                                ) : (
                                    <div className={cx(CLASSES_DA_DESCRICAO, linhas.length > 0 && "mt-4 border-t border-neutral-200 pt-6")}>
                                        <p>{lugar ? `${dados.nome}, em ${lugar}.` : dados.nome}</p>
                                    </div>
                                )}
                            </div>
                        </section>

                        {dados.ingressos && (
                            <section aria-labelledby="pagina-ingressos">
                                <h2 id="pagina-ingressos" className={TITULO_DA_SECAO}>
                                    Ingressos
                                </h2>
                                {dados.ingressos === "nao-informado" ? (
                                    <p className={cx(CARTAO, "p-8 text-lg font-medium text-error-primary @max-[639px]:p-6")}>Total de ingressos não informado.</p>
                                ) : (
                                    <dl className={cx(CARTAO, "grid grid-cols-1 gap-x-8 gap-y-6 p-8 @min-[640px]:grid-cols-2 @max-[639px]:p-6")}>
                                        {[
                                            ["Ingressos no total", dados.ingressos.total],
                                            ["Meia-entrada", dados.ingressos.meias],
                                        ].map(([rotulo, valor]) => (
                                            <div key={rotulo} className="flex flex-col-reverse">
                                                <dt className="text-lg text-neutral-700">{rotulo}</dt>
                                                <dd className={cx("font-semibold text-neutral-950", TEXTO_TITULO_2)}>{new Intl.NumberFormat("pt-BR").format(Number(valor))}</dd>
                                            </div>
                                        ))}
                                    </dl>
                                )}
                            </section>
                        )}

                        {lugar && (
                            <section aria-labelledby="pagina-local">
                                <h2 id="pagina-local" className={TITULO_DA_SECAO}>
                                    Local · como chegar
                                </h2>
                                <div className={cx(CARTAO, "flex flex-wrap")}>
                                    <div className="relative min-h-[280px] flex-[2_1_320px] overflow-hidden rounded-lg bg-neutral-100">
                                        <iframe
                                            src={mapa}
                                            title={`Mapa: ${lugar}`}
                                            loading="lazy"
                                            referrerPolicy="no-referrer-when-downgrade"
                                            className="absolute inset-0 size-full rounded-lg border-0 [filter:grayscale(1)_contrast(1.05)]"
                                        />
                                        <span className={cx(BOTAO_SECUNDARIO, "absolute bottom-4 left-4 h-12 gap-2 px-[26px] text-lg leading-[1.15]")}>
                                            Abrir no mapa
                                            <ArrowUpRight className="size-6" aria-hidden="true" />
                                        </span>
                                    </div>
                                    <div className="flex min-w-0 flex-[1_1_240px] flex-col p-6">
                                        <p className={cx("font-bold text-neutral-950", TEXTO_TITULO_4)}>{lugar}</p>
                                        {dados.cidade && dados.local && <p className="mt-1 mb-4 text-md leading-6 text-neutral-600">{dados.cidade}</p>}
                                    </div>
                                </div>
                            </section>
                        )}

                        {dados.categorias.length > 0 && (
                            <section aria-labelledby="pagina-categorias">
                                <h2 id="pagina-categorias" className={TITULO_DA_SECAO}>
                                    O que rola
                                </h2>
                                <div className="flex flex-wrap gap-2">
                                    {dados.categorias.map((c) => (
                                        <span key={c} className="inline-flex h-12 items-center rounded-lg border border-neutral-500 bg-white px-6 text-md leading-none font-semibold text-neutral-950">
                                            {c}
                                        </span>
                                    ))}
                                </div>
                            </section>
                        )}
                    </main>

                    <aside
                        aria-label="Escolher ingressos"
                        className="relative z-10 col-start-2 row-start-3 mt-(--pilha) mb-(--secao) @min-[1024px]:col-start-4 @min-[1024px]:row-span-2 @min-[1024px]:row-start-1 @min-[1024px]:my-0 @min-[1024px]:pt-(--cartao-margem)"
                    >
                        <div className="relative z-20 flex flex-col overflow-hidden rounded-lg border-2 border-neutral-950 bg-white p-(--cartao-pad) transition-[top] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] @min-[1024px]:sticky @min-[1024px]:top-[calc(var(--cabecalho)+var(--cartao-margem))] @min-[1024px]:group-data-[barra=aberta]/site:top-[calc(var(--cabecalho)+var(--cartao-margem)+3rem)]">
                            <div className="relative hidden aspect-[3/4] overflow-hidden bg-neutral-200 @min-[1024px]:mx-[calc(var(--cartao-pad)*-1)] @min-[1024px]:mt-[calc(var(--cartao-pad)*-1)] @min-[1024px]:mb-6 @min-[1024px]:block @min-[1024px]:w-[calc(100%+2*var(--cartao-pad))] @min-[1024px]:max-w-none @min-[1024px]:rounded-t-[6px]">
                                {capa}
                            </div>
                            <div className="flex shrink-0 flex-col gap-3 pt-[18px] @min-[1024px]:pt-[22px]">
                                <span className={cx(BOTAO_PRIMARIO, "min-h-14 w-full px-8 text-xl leading-[1.15] @min-[1024px]:text-md @min-[1024px]:whitespace-nowrap")}>
                                    <Ticket01 className="size-8" aria-hidden="true" />
                                    Escolher ingressos
                                </span>
                                <span className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border-2 border-neutral-950 bg-neutral-950 px-6 text-lg leading-[1.15] font-semibold text-(--site-branco) @min-[1024px]:text-md">
                                    <Share01 className="size-6" aria-hidden="true" />
                                    Chamar a galera
                                </span>
                            </div>
                        </div>
                    </aside>
                </div>

                {/* A barra de compra do celular, até 1023 px. */}
                <div className="sticky bottom-0 z-30 flex flex-wrap items-center gap-4 border-t border-neutral-200 bg-white px-(--margem) py-3 @min-[1024px]:hidden">
                    <p className="min-w-36 flex-[1_1_9rem] truncate text-md leading-6 text-neutral-600">{metaDoPe}</p>
                    <span className={cx(BOTAO_PRIMARIO, "min-h-12 flex-[1_1_auto] px-4 text-lg leading-[1.15]")}>
                        <Ticket01 className="size-6" aria-hidden="true" />
                        Escolher ingressos
                    </span>
                </div>

                <footer className="bg-neutral-950 text-neutral-300">
                    <div className="mx-auto flex w-full max-w-[calc(82rem+2*var(--margem))] flex-col gap-8 px-(--margem) py-12">
                        <div className="flex items-center justify-between gap-4 border-b border-neutral-800 pb-8">
                            <img src="/backstage/site/ingresse-wordmark.svg" alt="Ingresse" width={167} height={28} className="h-7 w-auto brightness-0 invert" />
                            <span className="flex items-center gap-2 text-md text-(--site-branco)">
                                Português (Brasil)
                                <ChevronDown className="size-5" aria-hidden="true" />
                            </span>
                        </div>
                        <div className="grid grid-cols-1 gap-8 @min-[640px]:grid-cols-3">
                            {[
                                ["A Ingresse", ["Sobre a Ingresse", "Marca", "Para produtores"]],
                                ["Seus direitos aqui", ["Lei da Meia-Entrada", "Segurança", "Termos de serviço", "Política de privacidade"]],
                                ["Outras marcas da Ingresse", ["Blacktag", "Blacktag Formaturas"]],
                            ].map(([titulo, itens]) => (
                                <div key={titulo as string} className="flex flex-col gap-3">
                                    <p className="text-md font-semibold text-(--site-branco)">{titulo}</p>
                                    {(itens as string[]).map((i) => (
                                        <p key={i} className="text-md">
                                            {i}
                                        </p>
                                    ))}
                                </div>
                            ))}
                        </div>
                    </div>
                </footer>
            </div>
        </div>
    );
}

function Fato({ rotulo, children }: { rotulo: string; children: ReactNode }) {
    return (
        <div className="flex flex-col gap-0.5">
            <span className="block text-sm leading-[1.55] font-semibold tracking-[0.08em] text-neutral-400 uppercase">{rotulo}</span>
            <span className={cx("block font-semibold text-neutral-50", TEXTO_TITULO_4)}>{children}</span>
        </div>
    );
}

function Etiqueta({ children }: { children: ReactNode }) {
    return <span className="inline-flex rounded-md bg-neutral-50 px-2 py-0.5 text-sm font-medium text-neutral-700 ring-1 ring-neutral-200 ring-inset">{children}</span>;
}

function BotaoDasDatas({ children, aberto, onPress }: { children: ReactNode; aberto?: boolean; onPress: () => void }) {
    return (
        <button
            type="button"
            onClick={onPress}
            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 px-6 py-3 text-md font-semibold text-neutral-700 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-neutral-950 @max-[767px]:px-4"
        >
            {children}
            <ChevronDown className={cx("size-5 shrink-0", aberto && "rotate-180")} aria-hidden="true" />
        </button>
    );
}
