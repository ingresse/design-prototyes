import { useMemo, useState, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { Plus, Trash01 } from "@untitledui/icons";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import { RadioButton, RadioGroup } from "@/components/base/radio-buttons/radio-buttons";
import { Surgir } from "@/components/foundations/transicao";
import {
    brl as brlComCentavos,
    ingressoDoJogo,
    jogoDoPacote,
    jogoJaAconteceu,
    jogosDoMultieventos,
    lerPacotesMultieventos,
    pacotesDoMultieventos,
    precoNoPacote,
    PUBLICOS_DO_PACOTE,
    resumoDoDesconto,
    salvarPacoteDoMultieventos,
    setorDoEstadio,
    situacaoDoIngresso,
    situacaoDoPacote,
    ultimoJogo,
    dataLongaDoPacote,
    type DescontoDoPacote,
    type SituacaoDoIngresso,
    type IngressoDoJogo,
    type TipoDeDesconto,
} from "@/plataforma";
import { cx } from "@/utils/cx";
import { BackstageLayout } from "../../components/Backstage";
import { CampoNumero } from "../../components/campo-numero";
import { PainelDePassos } from "../../components/painel-de-passos";
import { useProtecaoDoPreenchido } from "../../components/painel-lateral";
import { Aviso } from "../components/aviso";
import { ListaDeJogos } from "../components/lista-de-jogos";
import { PassoIngressos } from "../components/passo-ingressos";
import { PreviaDePrecos } from "../components/previa-de-precos";
import { rotaDoMultieventos, rotaDoPacote, useMultieventosDaRota } from "../data/plataforma";

/*
 * Criar e editar pacote em cinco passos (PMV-20 a PMV-35): Jogos, Ingressos, Quantidade, Desconto,
 * Revisar e nomear. O pacote nasce dentro do pacote multieventos: o grupo de jogos não é escolhido
 * aqui. Cada passo valida antes de seguir. Editar abre no Revisar, com todos os passos liberados.
 */

const T = {
    novo: "Novo pacote",
    editar: "Editar pacote",
    passos: ["Jogos", "Ingressos", "Quantidade", "Desconto", "Revisar e nomear"],
    contexto: (nome: string, jogos: number, data: string) => `Em ${nome}, com ${jogos} jogos, vigente até ${data}. Cada ingresso vendido sai do jogo de origem.`,
    comVenda: "Este pacote já tem vendas. As mudanças valem para as próximas compras; os jogos com venda pelo pacote não saem.",
    resumoTitulo: "Seu pacote",
    alterar: "Alterar",
    cancelar: "Cancelar",
    voltar: "Voltar",
    continuar: (proximo: string) => `Continuar: ${proximo.toLowerCase()}`,
    criar: "Criar pacote",
    salvar: "Salvar alterações",
    corrija: "Corrija para continuar",
    descartar: "Sair sem salvar?",
    descartarDica: "O que você preencheu neste pacote será perdido.",
    jogos: { titulo: "Quais jogos entram no pacote?", dica: "Todos os jogos do pacote multieventos já vêm marcados. Desmarque os que não devem entrar.", comVenda: "Tem venda pelo pacote" },
    qtd: {
        titulo: "Quantos ingressos o torcedor leva?",
        dica: (n: number) => `Um ingresso por jogo. O pacote tem ${n} jogos.`,
        todos: "Todos obrigatórios",
        todosDica: (n: number) => `O torcedor não escolhe. Leva os ${n} jogos juntos, um ingresso de cada.`,
        escolhe: "O torcedor escolhe os jogos",
        escolheDica: (n: number) => `Você define o mínimo e o máximo de ingressos. Ex.: de 3 a ${n}.`,
        minimo: "Mínimo de ingressos",
        maximo: "Máximo de ingressos",
        dicaExata: (a: number, n: number) => `O torcedor escolhe exatamente ${a} dos ${n} jogos.`,
        dicaFaixa: (a: number, b: number, n: number) => `O torcedor escolhe de ${a} a ${b} dos ${n} jogos.`,
        dicaInvalida: (n: number) => `Use números de 1 a ${n}.`,
        restantes: "Continuar vendendo com os jogos que restam",
        restantesDica: "Quando um jogo acontece ou esgota, o pacote segue com os outros, em vez de parar.",
        pararAbaixo: "Parar de vender quando restarem menos de (jogos)",
    },
    desc: {
        titulo: "Tem desconto?",
        dica: "O desconto vale sobre o preço do lote vigente de cada ingresso, no jogo de origem.",
        tipos: {
            nenhum: ["Sem desconto", "O torcedor paga o preço de cada ingresso."],
            percentual: ["Percentual", "Ex.: 10% em cada ingresso."],
            valor: ["Valor fixo por ingresso", "Ex.: R$ 15 a menos em cada ingresso."],
        } satisfies Record<TipoDeDesconto, [string, string]>,
        unico: "Desconto em cada ingresso",
        porQuantidade: "Desconto por quantidade",
        porQuantidadeDica: "Quem leva mais ingressos ganha mais desconto. A faixa vale para todos os ingressos da compra.",
        levando: "Levando",
        ouMais: "ou mais, ganha",
        aPartirDe: (i: number) => `A partir de quantos ingressos (faixa ${i})`,
        valorDaFaixa: (i: number) => `Desconto da faixa ${i}`,
        remover: (i: number) => `Remover faixa ${i}`,
        adicionar: "Adicionar faixa",
        exemplo: (ingresso: string, preco: string) => `Exemplo com ${ingresso} (${preco}): `,
        meia: "Desconto em R$ com meia-entrada",
        meiaDica: "A meia precisa custar a metade da inteira. O mesmo valor em R$ nas duas quebra essa proporção. Prefira desconto em %.",
    },
    rev: {
        titulo: "Revise e dê um nome",
        nome: "Nome do pacote",
        nomeDica: "Aparece para o torcedor no site.",
        sugerido: "Sugerimos um nome. Você pode trocar.",
        jogosEIngressos: (jogos: number, ingressos: number) => `Jogos e ingressos (${jogos} jogos, ${ingressos} ingressos)`,
        alterarJogos: "Alterar jogos",
        alterarIngressos: "Alterar ingressos",
        quantidade: "Quantidade",
        desconto: "Desconto",
        previa: "Prévia de preços",
        previaDica: "Preço que o torcedor paga em cada jogo, com o lote vigente de hoje. Se o lote virar, o pacote acompanha nas próximas compras.",
    },
    erros: {
        jogos: "Deixe pelo menos 2 jogos marcados.",
        ingressos: "Escolha os ingressos do pacote. Dica: busque pelo nome, como Inteira.",
        jogosSemIngresso: (n: number, nomes: string) => `${n === 1 ? "1 jogo está" : `${n} jogos estão`} sem ingresso: ${nomes}. Escolha um ingresso nele ou volte e desmarque o jogo.`,
        minimo: "Informe o mínimo de ingressos (1 ou mais).",
        maximo: "Informe o máximo de ingressos.",
        maximoAcima: (n: number) => `O pacote tem ${n} jogos. O máximo vai até ${n}.`,
        minimoMaior: "O mínimo não pode ser maior que o máximo.",
        restantes: (n: number) => `Para de vender abaixo de quantos jogos? Use um número de 1 a ${n}.`,
        valor: (r: string) => `${r}informe o valor do desconto.`,
        pct100: (r: string) => `${r}o desconto em % precisa ser menor que 100.`,
        zera: (r: string, v: number, ingresso: string, preco: string) => `${r}R$ ${v} zera o ingresso mais barato (${ingresso}, ${preco}). Use um valor menor ou %.`,
        faixaFora: (r: string, a: number, b: number) => `${r}a faixa precisa começar entre ${a} e ${b} ingressos.`,
        faixaRepetida: (r: string, a: number) => `${r}já existe uma faixa começando em ${a}.`,
        ordem: "Quem leva mais ingressos precisa ter desconto maior. Confira a ordem das faixas.",
        nome: "Dê um nome ao pacote. É o que o torcedor vê no site.",
        nomeRepetido: "Já existe um pacote com esse nome aqui. Use outro nome.",
    },
    criado: "Pacote criado",
    salvo: "Pacote salvo",
    jaVende: "Já está à venda.",
    semAbertura: "Para vender, inclua o pacote numa abertura de vendas.",
};

type Modo = "todos" | "escolhe";
interface FaixaNoFormulario {
    aPartirDe?: number;
    valor?: number;
}
interface Formulario {
    jogos: string[];
    ingressos: string[];
    modo: Modo;
    minimo?: number;
    maximo?: number;
    seguirComRestantes: boolean;
    minimoRestantes?: number;
    tipoDeDesconto: TipoDeDesconto;
    faixas: FaixaNoFormulario[];
    nome: string;
    nomeManual: boolean;
}

/** Preço sem ",00" (UI-TXT-002). */
const brl = (v: number) => brlComCentavos(v).replace(/,00$/, "");

const nomeDoIngresso = (x: IngressoDoJogo) => `${setorDoEstadio(x.setorId)?.nome} · ${x.nome}`;
/** dd/mm do jogo, para a linha do Revisar ("Atlético Serrano · Arquibancada Norte · Inteira (18/04)"). */
const diaEMesDoJogo = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

/** Etiqueta da situação do ingresso no jogo (PMV-24/PMV-32): a cor diz se vende ou por que não. */
const ETIQUETA: Record<string, { rotulo: string; cor: "success" | "error" | "warning" | "gray" }> = {
    Disponível: { rotulo: "Disponível", cor: "success" },
    "Ingresso esgotado no jogo": { rotulo: "Esgotado", cor: "error" },
    "Ingresso inativo no jogo": { rotulo: "Inativo", cor: "warning" },
    "Venda do jogo encerrada": { rotulo: "Encerrado", cor: "gray" },
};
const etiquetaDe = (s: SituacaoDoIngresso) => ETIQUETA[s.motivo] ?? { rotulo: s.motivo, cor: "gray" as const };

export function AssistenteDoPacote() {
    const { E, multieventos: m } = useMultieventosDaRota();
    const { pacoteId } = useParams();
    const navegar = useNavigate();
    const editando = pacoteId ? E.pacotes.find((p) => p.id === pacoteId) : undefined;

    const [F, setF] = useState<Formulario>(() => {
        if (editando) {
            const todos = editando.minimo === editando.maximo && editando.maximo === editando.jogos.length;
            return {
                jogos: editando.jogos,
                ingressos: editando.ingressos,
                modo: todos ? "todos" : "escolhe",
                minimo: editando.minimo,
                maximo: editando.maximo,
                seguirComRestantes: editando.seguirComRestantes,
                minimoRestantes: editando.minimoRestantes,
                tipoDeDesconto: editando.desconto.tipo,
                faixas: editando.desconto.faixas.length ? editando.desconto.faixas : [{}],
                nome: editando.nome,
                nomeManual: true,
            };
        }
        return {
            jogos: m ? m.jogos.filter((id) => !jogoJaAconteceu(jogoDoPacote(id)!)) : [],
            ingressos: [],
            modo: "todos",
            seguirComRestantes: false,
            minimoRestantes: 3,
            tipoDeDesconto: "nenhum",
            faixas: [{}],
            nome: "",
            nomeManual: false,
        };
    });
    const [passo, setPasso] = useState(editando ? 4 : 0);
    const [visitado, setVisitado] = useState(editando ? 4 : 0);
    const [erros, setErros] = useState<string[]>([]);
    const [alterado, setAlterado] = useState(false);
    const mudar = (parcial: Partial<Formulario>) => {
        setF((f) => ({ ...f, ...parcial }));
        setAlterado(true);
        setErros([]);
    };

    const voltarPara = m ? (editando ? rotaDoPacote(m.id, editando.id) : rotaDoMultieventos(m.id, "pacotes")) : "/backstage/pacotes";
    const protecao = useProtecaoDoPreenchido({ alterado, onFechar: () => navegar(voltarPara), titulo: T.descartar, descricao: T.descartarDica });

    const n = F.jogos.length;
    const qtd = F.modo === "todos" ? { minimo: n, maximo: n } : { minimo: F.minimo ?? 0, maximo: F.maximo ?? 0 };
    const itens = useMemo(() => F.ingressos.map(ingressoDoJogo).filter((x): x is IngressoDoJogo => !!x), [F.ingressos]);
    const travados = editando && editando.vendidos > 0 ? editando.jogos : [];
    const fixo = qtd.minimo === qtd.maximo;

    // Desconto como o pacote vai gravar: quantidade fixa tem uma faixa só, começando na quantidade (PMV-31).
    // A primeira faixa por quantidade começa no mínimo até a pessoa mudar (PMV-32).
    const faixasDoFormulario: FaixaNoFormulario[] = fixo ? [{ aPartirDe: qtd.minimo, valor: F.faixas[0]?.valor }] : F.faixas.map((f, i) => (i === 0 && !f.aPartirDe ? { ...f, aPartirDe: qtd.minimo } : f));
    const precoDe = (x: IngressoDoJogo) => situacaoDoIngresso(E, x).preco;
    const faixasValidas = (F.tipoDeDesconto === "nenhum" ? [] : faixasDoFormulario).map((f) => ({ aPartirDe: f.aPartirDe ?? 0, valor: f.valor ?? 0 }));
    const desconto: DescontoDoPacote = { tipo: F.tipoDeDesconto, faixas: F.tipoDeDesconto === "nenhum" ? [] : faixasValidas };

    const nomeSugerido = () => {
        const tipos = [...new Set(itens.map((x) => x.nome))];
        const publicos = [...new Set(itens.map((x) => x.publico))];
        const quem = tipos.length === 1 ? tipos[0] : publicos.length === 1 ? PUBLICOS_DO_PACOTE[publicos[0]] : "Misto";
        return `${F.modo === "todos" ? `${n} jogos` : fixo ? `${qtd.minimo} jogos` : "Monte seu pacote"} · ${quem}`;
    };
    const nome = F.nomeManual ? F.nome : nomeSugerido();

    function validar(k: number): string[] {
        const e: string[] = [];
        if (k === 0 && n < 2) e.push(T.erros.jogos);
        if (k === 1) {
            const sem = F.jogos.filter((jid) => !itens.some((x) => x.jogoId === jid));
            if (!itens.length) e.push(T.erros.ingressos);
            else if (sem.length) e.push(T.erros.jogosSemIngresso(sem.length, sem.map((x) => jogoDoPacote(x)!.adversario).join(", ")));
        }
        if (k === 2) {
            if (F.modo === "escolhe") {
                const mi = F.minimo ?? 0;
                const ma = F.maximo ?? 0;
                if (!(mi >= 1)) e.push(T.erros.minimo);
                if (!(ma >= 1)) e.push(T.erros.maximo);
                else if (ma > n) e.push(T.erros.maximoAcima(n));
                if (mi && ma && mi > ma) e.push(T.erros.minimoMaior);
            } else if (F.seguirComRestantes && (!((F.minimoRestantes ?? 0) >= 1) || (F.minimoRestantes ?? 0) > n)) e.push(T.erros.restantes(n));
        }
        if (k === 3 && F.tipoDeDesconto !== "nenhum") {
            const fs = faixasDoFormulario;
            const maisBarato = [...itens].sort((a, b) => precoDe(a) - precoDe(b))[0];
            fs.forEach((f, i) => {
                const v = f.valor ?? 0;
                const a = f.aPartirDe ?? 0;
                const r = fs.length > 1 ? `Faixa ${i + 1}: ` : "";
                if (!(v > 0)) e.push(T.erros.valor(r));
                else if (F.tipoDeDesconto === "percentual" && v >= 100) e.push(T.erros.pct100(r));
                else if (F.tipoDeDesconto === "valor" && maisBarato) {
                    const preco = precoDe(maisBarato);
                    if (v >= preco) e.push(T.erros.zera(r, v, nomeDoIngresso(maisBarato), brl(preco)));
                }
                if (!fixo && (!a || a < qtd.minimo || a > qtd.maximo)) e.push(T.erros.faixaFora(r, qtd.minimo, qtd.maximo));
                else if (!fixo && fs.slice(0, i).some((g) => g.aPartirDe === a)) e.push(T.erros.faixaRepetida(r, a));
            });
            const ordenadas = [...fs].sort((x, y) => (x.aPartirDe ?? 0) - (y.aPartirDe ?? 0));
            if (!fixo && F.tipoDeDesconto === "percentual" && ordenadas.some((f, i) => i > 0 && (f.valor ?? 0) <= (ordenadas[i - 1].valor ?? 0))) e.push(T.erros.ordem);
        }
        if (k === 4) {
            const limpo = nome.trim();
            if (!limpo) e.push(T.erros.nome);
            else if (m && pacotesDoMultieventos(E, m).some((p) => p.id !== editando?.id && p.nome.toLowerCase() === limpo.toLowerCase())) e.push(T.erros.nomeRepetido);
        }
        // Com uma faixa só, a mensagem não tem o prefixo "Faixa N: " e precisa começar em maiúscula.
        return e.map((x) => x.charAt(0).toUpperCase() + x.slice(1));
    }

    const irPara = (i: number) => {
        if (i > passo) {
            for (let k = passo; k < i; k++) {
                const e = validar(k);
                if (e.length) {
                    setPasso(k);
                    setErros(e);
                    return;
                }
            }
        }
        setErros([]);
        setPasso(i);
        setVisitado((v) => Math.max(v, i));
        window.scrollTo({ top: 0 });
    };

    const salvar = () => {
        for (let k = 0; k <= 4; k++) {
            const e = validar(k);
            if (e.length) {
                setPasso(k);
                setVisitado((v) => Math.max(v, k));
                setErros(e);
                return;
            }
        }
        if (!m) return;
        const p = salvarPacoteDoMultieventos(
            {
                multieventosId: m.id,
                nome: nome.trim(),
                jogos: F.jogos,
                ingressos: F.ingressos,
                minimo: qtd.minimo,
                maximo: qtd.maximo,
                seguirComRestantes: F.modo === "todos" && F.seguirComRestantes,
                minimoRestantes: F.minimoRestantes || 3,
                desconto,
            },
            editando?.id,
        );
        const s = situacaoDoPacote(lerPacotesMultieventos(), p);
        const titulo = editando ? T.salvo : T.criado;
        if (s.id === "a-venda") toast.success(titulo, { description: T.jaVende });
        else toast.warning(titulo, { description: s.id === "sem-abertura" ? T.semAbertura : s.motivo });
        setAlterado(false);
        // Criar volta para a tabela, com a linha nova em destaque (PMV-32); editar volta para o detalhe (PMV-33).
        if (editando) navegar(rotaDoPacote(m.id, p.id));
        else navegar(rotaDoMultieventos(m.id, "pacotes"), { state: { pacoteNovo: p.id } });
    };

    if (!m) return null;
    const ultimo = ultimoJogo(m);
    // O erro entra e sai deslizando: o conteúdo abaixo não pula (UI-VIS-008).
    const caixaDeErro = (
        <Surgir visivel={erros.length > 0} gap={16}>
            <Aviso tom="erro" titulo={erros.length === 1 ? erros[0] : T.corrija}>
                {erros.length > 1 && (
                    <ul className="list-disc pl-5">
                        {erros.map((e) => (
                            <li key={e}>{e}</li>
                        ))}
                    </ul>
                )}
            </Aviso>
        </Surgir>
    );

    const resumoDoPasso = (k: number): string => {
        if (k === 0) return n ? `${n} jogos` : "";
        if (k === 1) return itens.length ? `${itens.length} ingressos` : "";
        if (k === 2) return F.modo === "todos" ? (n ? `Todos obrigatórios (${n})` : "") : F.minimo && F.maximo ? (F.minimo === F.maximo ? `${F.minimo} ingressos` : `De ${F.minimo} a ${F.maximo}`) : "";
        if (k === 3) return F.tipoDeDesconto === "nenhum" ? "Sem desconto" : faixasValidas.some((f) => f.valor > 0) ? resumoDoDesconto({ desconto, minimo: qtd.minimo, maximo: qtd.maximo }) : T.desc.tipos[F.tipoDeDesconto][0];
        return nome;
    };

    const lateral = (
        <div className="flex flex-col gap-3 border-t border-secondary pt-4">
            <span className="text-xs font-semibold text-tertiary uppercase">{T.resumoTitulo}</span>
            <ul className="flex flex-col gap-2">
                {T.passos.map((rotulo, k) =>
                    k <= visitado && resumoDoPasso(k) ? (
                        <li key={rotulo} className="flex items-start justify-between gap-2 text-sm">
                            <div className="flex min-w-0 flex-col">
                                <span className="text-tertiary">{rotulo}</span>
                                <span className="truncate font-medium text-primary">{resumoDoPasso(k)}</span>
                            </div>
                            {k !== passo && (
                                <Button color="link-color" size="sm" onClick={() => irPara(k)}>
                                    {T.alterar}
                                </Button>
                            )}
                        </li>
                    ) : null,
                )}
            </ul>
        </div>
    );

    return (
        <BackstageLayout showEventContext={false} activeProducer="pacotes" recolherGuia>
            <PainelDePassos
                titulo={editando ? T.editar : T.novo}
                passos={T.passos}
                atual={passo}
                lateral={lateral}
                resumoNoCelular={<span className="text-sm text-tertiary">{`${n} jogos, ${itens.length} ingressos`}</span>}
                rodapeInicio={
                    <Button color="secondary" onClick={protecao.pedirParaFechar}>
                        {T.cancelar}
                    </Button>
                }
                rodapeFim={
                    <>
                        {passo > 0 && (
                            <Button color="secondary" onClick={() => irPara(passo - 1)}>
                                {T.voltar}
                            </Button>
                        )}
                        <Button onClick={() => (passo < 4 ? irPara(passo + 1) : salvar())}>{passo < 4 ? T.continuar(T.passos[passo + 1]) : editando ? T.salvar : T.criar}</Button>
                    </>
                }
            >
                {passo === 0 && <p className="text-sm text-tertiary">{ultimo && T.contexto(m.nome, m.jogos.length, dataLongaDoPacote(ultimo.data))}</p>}
                {editando && editando.vendidos > 0 && <Aviso tom="info">{T.comVenda}</Aviso>}

                {passo === 0 && (
                    <Cartao titulo={T.jogos.titulo} dica={T.jogos.dica}>
                        {caixaDeErro}
                        <ListaDeJogos
                            jogos={jogosDoMultieventos(m)}
                            marcados={F.jogos}
                            travados={Object.fromEntries(travados.map((id) => [id, T.jogos.comVenda]))}
                            onMudar={(id, on) =>
                                mudar({
                                    jogos: on ? [...F.jogos, id] : F.jogos.filter((x) => x !== id),
                                    ingressos: on ? F.ingressos : F.ingressos.filter((i) => ingressoDoJogo(i)?.jogoId !== id),
                                })
                            }
                            onTodos={(on) => {
                                const jogos = m.jogos.filter((id) => travados.includes(id) || (on && !jogoJaAconteceu(jogoDoPacote(id)!)));
                                mudar({ jogos, ingressos: F.ingressos.filter((i) => jogos.includes(ingressoDoJogo(i)?.jogoId ?? "")) });
                            }}
                        />
                    </Cartao>
                )}

                {passo === 1 && (
                    <PassoIngressos
                        E={E}
                        jogos={F.jogos}
                        marcados={F.ingressos}
                        erro={caixaDeErro}
                        onMarcar={(ids, on) => {
                            const s = new Set(F.ingressos);
                            ids.forEach((id) => (on ? s.add(id) : s.delete(id)));
                            mudar({ ingressos: [...s] });
                        }}
                    />
                )}

                {passo === 2 && (
                    <Cartao titulo={T.qtd.titulo} dica={T.qtd.dica(n)}>
                        {caixaDeErro}
                        <RadioGroup aria-label={T.qtd.titulo} value={F.modo} onChange={(v) => mudar({ modo: v as Modo })} className="grid gap-3 md:grid-cols-2">
                            <RadioButton value="todos" label={T.qtd.todos} hint={T.qtd.todosDica(n)} className={CARTAO_DE_OPCAO} />
                            <RadioButton value="escolhe" label={T.qtd.escolhe} hint={T.qtd.escolheDica(n)} className={CARTAO_DE_OPCAO} />
                        </RadioGroup>
                        {F.modo === "escolhe" ? (
                            <div className="flex flex-col gap-3">
                                <div className="grid max-w-md grid-cols-2 gap-4">
                                    <CampoNumero label={T.qtd.minimo} isRequired valor={F.minimo} vazio onChange={(v) => mudar({ minimo: v })} />
                                    <CampoNumero label={T.qtd.maximo} isRequired valor={F.maximo} vazio onChange={(v) => mudar({ maximo: v })} />
                                </div>
                                <p className="text-sm text-tertiary">
                                    {F.minimo && F.maximo && F.minimo <= F.maximo && F.maximo <= n ? (F.minimo === F.maximo ? T.qtd.dicaExata(F.minimo, n) : T.qtd.dicaFaixa(F.minimo, F.maximo, n)) : T.qtd.dicaInvalida(n)}
                                </p>
                            </div>
                        ) : (
                            <div className="flex flex-col gap-3 rounded-xl bg-secondary_subtle p-4">
                                <Checkbox isSelected={F.seguirComRestantes} onChange={(v) => mudar({ seguirComRestantes: v })} label={T.qtd.restantes} hint={T.qtd.restantesDica} />
                                <Surgir visivel={F.seguirComRestantes} gap={12}>
                                    <div className="max-w-xs pl-6">
                                        <CampoNumero label={T.qtd.pararAbaixo} valor={F.minimoRestantes} vazio onChange={(v) => mudar({ minimoRestantes: v })} />
                                    </div>
                                </Surgir>
                            </div>
                        )}
                    </Cartao>
                )}

                {passo === 3 && (
                    <Cartao titulo={T.desc.titulo} dica={T.desc.dica}>
                        {caixaDeErro}
                        <RadioGroup
                            aria-label={T.desc.titulo}
                            value={F.tipoDeDesconto}
                            onChange={(v) => mudar({ tipoDeDesconto: v as TipoDeDesconto, faixas: F.faixas.length ? F.faixas : [{}] })}
                            className="grid gap-3 md:grid-cols-3"
                        >
                            {(Object.keys(T.desc.tipos) as TipoDeDesconto[]).map((t) => (
                                <RadioButton key={t} value={t} label={T.desc.tipos[t][0]} hint={T.desc.tipos[t][1]} className={CARTAO_DE_OPCAO} />
                            ))}
                        </RadioGroup>
                        <Surgir visivel={F.tipoDeDesconto !== "nenhum"} gap={16}>
                            {F.tipoDeDesconto !== "nenhum" && (
                                <CamposDeDesconto tipo={F.tipoDeDesconto} fixo={fixo} faixas={faixasDoFormulario} onMudar={(faixas) => mudar({ faixas })} itens={itens} precoDe={precoDe} />
                            )}
                        </Surgir>
                    </Cartao>
                )}

                {passo === 4 && (
                    <>
                        <Cartao titulo={T.rev.titulo}>
                            {caixaDeErro}
                            <Input label={T.rev.nome} isRequired maxLength={60} value={nome} onChange={(v) => mudar({ nome: v, nomeManual: true })} hint={F.nomeManual ? T.rev.nomeDica : T.rev.sugerido} />
                            <dl className="divide-y divide-secondary rounded-xl ring-1 ring-secondary">
                                {/* Jogos e ingressos juntos (PMV-32): uma linha por jogo e ingresso, com a data do jogo e a situação em etiqueta colorida. */}
                                <div className="flex flex-col gap-2 px-4 py-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <dt className="text-sm text-tertiary">{T.rev.jogosEIngressos(n, itens.length)}</dt>
                                        <div className="flex gap-3">
                                            <Button color="link-color" size="sm" onClick={() => irPara(0)}>
                                                {T.rev.alterarJogos}
                                            </Button>
                                            <Button color="link-color" size="sm" onClick={() => irPara(1)}>
                                                {T.rev.alterarIngressos}
                                            </Button>
                                        </div>
                                    </div>
                                    <dd>
                                        <ul className="flex flex-col gap-1.5">
                                            {F.jogos.flatMap((jid) => {
                                                const j = jogoDoPacote(jid)!;
                                                return itens
                                                    .filter((x) => x.jogoId === jid)
                                                    .map((x) => {
                                                        const e = etiquetaDe(situacaoDoIngresso(E, x));
                                                        return (
                                                            <li key={x.id} className="flex items-center justify-between gap-3 text-sm">
                                                                <span className="min-w-0 text-primary">
                                                                    {`${j.adversario} · ${nomeDoIngresso(x)} `}
                                                                    <span className="text-tertiary">{`(${diaEMesDoJogo(j.data)})`}</span>
                                                                </span>
                                                                <Badge size="sm" type="pill-color" color={e.cor} className="shrink-0">
                                                                    {e.rotulo}
                                                                </Badge>
                                                            </li>
                                                        );
                                                    });
                                            })}
                                        </ul>
                                    </dd>
                                </div>
                                {[
                                    [
                                        2,
                                        T.rev.quantidade,
                                        F.modo === "todos"
                                            ? `Todos obrigatórios: ${n} ingressos${F.seguirComRestantes ? `, segue com os restantes até ${F.minimoRestantes} jogos` : ""}`
                                            : fixo
                                              ? `O torcedor escolhe ${qtd.minimo} jogos`
                                              : `O torcedor escolhe de ${qtd.minimo} a ${qtd.maximo} jogos`,
                                    ],
                                    [3, T.rev.desconto, resumoDoDesconto({ desconto, minimo: qtd.minimo, maximo: qtd.maximo })],
                                ].map(([k, rotulo, valor]) => (
                                    <div key={k} className="flex items-start gap-4 px-4 py-3">
                                        <div className="flex min-w-0 flex-1 flex-col">
                                            <dt className="text-sm text-tertiary">{rotulo}</dt>
                                            <dd className="text-sm text-primary">{valor}</dd>
                                        </div>
                                        <Button color="link-color" size="sm" onClick={() => irPara(k as number)}>
                                            {T.alterar}
                                        </Button>
                                    </div>
                                ))}
                            </dl>
                        </Cartao>
                        <Cartao titulo={T.rev.previa} dica={T.rev.previaDica}>
                            <PreviaDePrecos E={E} jogos={F.jogos} ingressos={F.ingressos} desconto={desconto} minimo={qtd.minimo} maximo={qtd.maximo} />
                        </Cartao>
                    </>
                )}
            </PainelDePassos>
            {protecao.confirmacao}
        </BackstageLayout>
    );
}

const CARTAO_DE_OPCAO = "items-start rounded-xl p-4 ring-1 ring-secondary data-[selected]:ring-2 data-[selected]:ring-brand";

function Cartao({ titulo, dica, children }: { titulo: string; dica?: string; children: ReactNode }) {
    return (
        <section className="flex flex-col gap-4 rounded-2xl bg-primary p-5 ring-1 ring-secondary md:p-6">
            <div>
                <h3 className="text-md font-semibold text-primary">{titulo}</h3>
                {dica && <p className="text-sm text-tertiary">{dica}</p>}
            </div>
            {children}
        </section>
    );
}

function CamposDeDesconto({
    tipo,
    fixo,
    faixas: lista,
    onMudar,
    itens,
    precoDe,
}: {
    tipo: Exclude<TipoDeDesconto, "nenhum">;
    fixo: boolean;
    /** Faixas já com a primeira começando no mínimo (ou a faixa única, na quantidade fixa). */
    faixas: FaixaNoFormulario[];
    onMudar: (f: FaixaNoFormulario[]) => void;
    itens: IngressoDoJogo[];
    precoDe: (x: IngressoDoJogo) => number;
}) {
    const unidade = tipo === "percentual" ? "%" : "R$";
    const mudarFaixa = (i: number, parcial: FaixaNoFormulario) => onMudar(lista.map((f, k) => (k === i ? { ...f, ...parcial } : f)));
    const maisCaro = [...itens].sort((a, b) => precoDe(b) - precoDe(a))[0];
    const validas = lista.filter((f) => (f.valor ?? 0) > 0).sort((a, b) => (a.aPartirDe ?? 0) - (b.aPartirDe ?? 0));
    const temMeia = tipo === "valor" && itens.some((x) => x.tipo === "meia");

    const campoDeValor = (f: FaixaNoFormulario, i: number) => (
        <div className="flex w-fit items-center gap-2">
            {tipo === "valor" && <span className="text-sm text-tertiary">{unidade}</span>}
            {/* A unidade fica colada ao campo: o campo ocupa só a própria largura (antes o "%" ia para a borda do cartão). */}
            <div className="w-24 shrink-0">
                <CampoNumero aria-label={fixo ? T.desc.unico : T.desc.valorDaFaixa(i + 1)} valor={f.valor} vazio onChange={(v) => mudarFaixa(i, { valor: v })} />
            </div>
            {tipo === "percentual" && <span className="text-sm text-tertiary">{unidade}</span>}
        </div>
    );

    return (
        <div className="flex flex-col gap-4">
            {fixo ? (
                <div className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium text-secondary">{T.desc.unico}</span>
                    {campoDeValor(lista[0], 0)}
                </div>
            ) : (
                <div className="flex flex-col gap-3">
                    <div>
                        <span className="text-sm font-medium text-secondary">{T.desc.porQuantidade}</span>
                        <p className="text-sm text-tertiary">{T.desc.porQuantidadeDica}</p>
                    </div>
                    <ul className="flex flex-col gap-2">
                        {lista.map((f, i) => (
                            <li key={i} className="flex flex-wrap items-center gap-2 text-sm text-secondary">
                                <span>{T.desc.levando}</span>
                                <div className="w-20 shrink-0">
                                    <CampoNumero aria-label={T.desc.aPartirDe(i + 1)} valor={f.aPartirDe} vazio onChange={(v) => mudarFaixa(i, { aPartirDe: v })} />
                                </div>
                                <span>{T.desc.ouMais}</span>
                                {campoDeValor(f, i)}
                                {lista.length > 1 && <ButtonUtility size="sm" color="tertiary" icon={Trash01} tooltip={T.desc.remover(i + 1)} onClick={() => onMudar(lista.filter((_, k) => k !== i))} />}
                            </li>
                        ))}
                    </ul>
                    <div>
                        <Button size="sm" color="tertiary" iconLeading={Plus} onClick={() => onMudar([...lista, {}])}>
                            {T.desc.adicionar}
                        </Button>
                    </div>
                </div>
            )}
            {maisCaro && validas.length > 0 && (
                <p className={cx("rounded-lg bg-secondary_subtle px-3 py-2 text-sm text-secondary")}>
                    {T.desc.exemplo(nomeDoIngresso(maisCaro), brl(precoDe(maisCaro)))}
                    {validas.map((f, i) => (
                        <span key={i}>
                            {i > 0 && "; "}
                            {fixo ? "" : `levando ${f.aPartirDe} ou mais, `}
                            <strong className="font-semibold text-primary">{brl(precoNoPacote(precoDe(maisCaro), { valor: f.valor ?? 0 }, tipo))}</strong>
                        </span>
                    ))}
                </p>
            )}
            {temMeia && (
                <Aviso tom="alerta" titulo={T.desc.meia}>
                    {T.desc.meiaDica}
                </Aviso>
            )}
        </div>
    );
}
