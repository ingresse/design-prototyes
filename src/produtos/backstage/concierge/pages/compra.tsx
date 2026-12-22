import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { MotionConfig, motion } from "motion/react";
import { Copy01 } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { RadioButton, RadioGroup } from "@/components/base/radio-buttons/radio-buttons";
import { NativeSelect } from "@/components/base/select/select-native";
import { cx } from "@/utils/cx";
import { FormaDePagamento, TelaDoCelular, usePagamento } from "../components/celular";
import { Legenda, MapaDaNoite, rotuloParaComprador } from "../components/mapa-da-noite";
import { copiar, EscolhaDaNoite, Linha } from "../components/moldura";
import {
    criarPedido,
    dividir,
    MINUTOS_DE_HOLD,
    NOITES,
    pagarCota,
    recebido,
    segurar,
    simularOutraPessoa,
    situacaoDoEspaco,
    soltar,
    useConcierge,
    type Cota,
    type Espaco,
    type Meio,
} from "../data/concierge";
import { genero, brl, dataCurta, linkDe, plural } from "../utils/formato";

/*
 * Compra pelo mapa, sem vendedor (CNC-20 a CNC-29): escolher o espaço, informar o titular, escolher
 * quanto pagar agora e pagar. Passos: mapa, dados e pagamento; o fim tem rota própria, para o teste.
 */

type Plano = "total" | "sinal" | "dividir";

/** Um identificador por aba, para o espaço segurado continuar meu ao recarregar. */
function meuIdentificador() {
    const chave = "concierge-comprador";
    let id = sessionStorage.getItem(chave);
    if (!id) {
        id = Math.random().toString(36).slice(2);
        sessionStorage.setItem(chave, id);
    }
    return id;
}

/** Vencimento do que ficar em aberto: os dias do espaço antes da noite, nunca menos de 24 h a partir de agora. */
function prazoDoSaldo(noiteId: string, diasAntes: number) {
    const noite = NOITES.find((n) => n.id === noiteId)!;
    return new Date(Math.max(Date.now() + 24 * 3_600_000, Date.parse(noite.data) - diasAntes * 86_400_000)).toISOString();
}

function Contador({ ate, aoAcabar }: { ate: string; aoAcabar: () => void }) {
    const [agora, setAgora] = useState(Date.now());
    useEffect(() => {
        const t = window.setInterval(() => setAgora(Date.now()), 1000);
        return () => window.clearInterval(t);
    }, []);
    const resta = Math.max(0, Math.floor((Date.parse(ate) - agora) / 1000));
    useEffect(() => {
        if (resta === 0) aoAcabar();
    }, [resta, aoAcabar]);
    return (
        <p className="text-sm text-tertiary">
            Guardamos o espaço para você por{" "}
            <span className="font-semibold text-primary tabular-nums">
                {Math.floor(resta / 60)}:{String(resta % 60).padStart(2, "0")}
            </span>
        </p>
    );
}

export function CompraPeloMapa() {
    const estado = useConcierge();
    const navigate = useNavigate();
    const [dono] = useState(meuIdentificador);
    const [noiteId, setNoiteId] = useState(NOITES[0].id);
    const [espacoId, setEspacoId] = useState<string | null>(null);
    const [passo, setPasso] = useState<"mapa" | "dados" | "pagar">("mapa");
    const [ate, setAte] = useState("");
    const [aviso, setAviso] = useState("");
    const [nome, setNome] = useState("");
    const [celular, setCelular] = useState("");
    const [tentou, setTentou] = useState(false);
    const [plano, setPlano] = useState<Plano>("total");
    const [pessoasEscolhidas, setPessoas] = useState(2);
    const [meio, setMeio] = useState<Meio>("pix");
    const pagamento = usePagamento();

    const espaco = estado.espacos.find((e) => e.id === espacoId) ?? null;
    const condicao = espaco?.condicoes[noiteId];
    const noite = NOITES.find((n) => n.id === noiteId)!;

    const voltarAoMapa = (mensagem = "") => {
        soltar(dono);
        setPasso("mapa");
        setEspacoId(null);
        setAviso(mensagem);
    };

    const continuar = () => {
        const limite = segurar(noiteId, espaco!.id, dono);
        if (!limite) return voltarAoMapa(`Escolha outro espaço: ${espaco!.nome} acabou de ser ${genero(espaco!.tipo, "reservad")}.`);
        setAte(limite);
        setAviso("");
        setPasso("dados");
    };

    // Trocar para um espaço menor não pode manter a divisão maior que ele.
    const pessoas = Math.min(pessoasEscolhidas, espaco?.capacidade ?? pessoasEscolhidas);

    const errosDoTitular = {
        nome: !nome.trim() && "Informe seu nome completo.",
        celular: celular.replace(/\D/g, "").length < 10 && "Informe o celular com DDD.",
    };

    const valores = condicao
        ? plano === "total"
            ? [condicao.preco]
            : plano === "sinal"
              ? [condicao.sinal, condicao.preco - condicao.sinal]
              : dividir(condicao.preco, pessoas)
        : [];
    const agora = valores[0] ?? 0;
    const vence = condicao ? prazoDoSaldo(noiteId, condicao.saldoDiasAntes) : "";

    const pagar = () =>
        pagamento.pagar(() => {
            const cotas: Cota[] = valores
                .filter((v) => v > 0)
                .map((valor, i) => ({
                    id: `q${i + 1}`,
                    valor,
                    nome: i === 0 || plano === "sinal" ? nome.trim() : "",
                    paga: false,
                }));
            const id = criarPedido(
                {
                    noiteId,
                    espacoId: espaco!.id,
                    caminho: "mapa",
                    titular: { nome: nome.trim(), celular },
                    vendedor: { tipo: "nenhum", nome: "Compra pelo mapa" },
                    desconto: null,
                    comissaoPct: 0,
                    prazo: vence,
                    cotas,
                },
                dono,
            );
            if (!id) return voltarAoMapa(`Escolha outro espaço: ${espaco!.nome} acabou de ser ${genero(espaco!.tipo, "reservad")}. Nada foi cobrado.`);
            pagarCota(id, cotas[0].id, meio);
            navigate(`/concierge/comprar/pronto/${id}`);
        });

    const ferramentas = (
        <>
            {espaco && (
                <Button size="xs" color="tertiary" onClick={() => simularOutraPessoa(noiteId, espaco.id)}>
                    Outra pessoa pega este
                </Button>
            )}
            <Button size="xs" color="tertiary" isDisabled={pagamento.recusaArmada} onClick={pagamento.forcarRecusa}>
                Recusar próximo pagamento
            </Button>
        </>
    );

    if (passo === "mapa" || !espaco || !condicao) {
        const livre = espaco && situacaoDoEspaco(estado, noiteId, espaco, dono) === "livre";
        const livres = estado.espacos.filter((e) => situacaoDoEspaco(estado, noiteId, e, dono) === "livre");
        return (
            <TelaDoCelular
                titulo="Escolha sua mesa ou camarote"
                apoio="O preço é do espaço inteiro e vale para o grupo."
                ferramentas={ferramentas}
                rodape={
                    espaco &&
                    condicao && (
                        <MotionConfig reducedMotion="user" key={espaco.id}>
                            <motion.div
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.2 }}
                                className="flex flex-col gap-3"
                            >
                                <div className="flex items-start justify-between gap-4">
                                    <div className="flex flex-col">
                                        <p className="text-md font-semibold">
                                            {espaco.nome}, até {plural(espaco.capacidade, "pessoa", "pessoas")}
                                        </p>
                                        <p className="text-sm text-tertiary">{espaco.inclui}</p>
                                    </div>
                                    <div className="flex flex-col items-end">
                                        <p className="text-md font-semibold whitespace-nowrap tabular-nums">{brl(condicao.preco)}</p>
                                        <p className="text-sm whitespace-nowrap text-tertiary">sinal {brl(condicao.sinal)}</p>
                                    </div>
                                </div>
                                <Button size="lg" isDisabled={!livre} onClick={continuar}>
                                    {livre ? `Continuar com ${espaco.nome}` : "Este espaço não está mais disponível"}
                                </Button>
                            </motion.div>
                        </MotionConfig>
                    )
                }
            >
                <EscolhaDaNoite noiteId={noiteId} onChange={(id) => (setNoiteId(id), setEspacoId(null), setAviso(""))} />
                {aviso && (
                    <p role="alert" className="text-sm text-error-primary">
                        {aviso}
                    </p>
                )}
                {livres.length === 0 && (
                    <p role="status" className="text-sm font-semibold">
                        Escolha outra noite: os espaços de {noite.rotulo} esgotaram.
                    </p>
                )}
                <div className="flex flex-col gap-3">
                    <Legenda publico="comprador" />
                    <MapaDaNoite
                        noiteId={noiteId}
                        publico="comprador"
                        meuHold={dono}
                        selecionado={espacoId}
                        aoEscolher={(e: Espaco) => (setEspacoId(e.id), setAviso(""))}
                    />
                </div>
                <section className="flex flex-col gap-2">
                    <h2 className="text-lg font-semibold">Lista de espaços</h2>
                    <ul className="flex flex-col divide-y divide-secondary">
                        {estado.espacos.map((e) => {
                            const s = situacaoDoEspaco(estado, noiteId, e, dono);
                            return (
                                <li key={e.id}>
                                    <button
                                        type="button"
                                        disabled={s !== "livre"}
                                        aria-pressed={e.id === espacoId}
                                        onClick={() => (setEspacoId(e.id), setAviso(""))}
                                        className={cx(
                                            "flex min-h-14 w-full cursor-pointer items-center justify-between gap-4 rounded-lg px-2 py-2 text-left outline-focus-ring focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-50",
                                            e.id === espacoId && "bg-secondary",
                                        )}
                                    >
                                        <span className="flex flex-col">
                                            <span className="text-sm font-semibold">{e.nome}</span>
                                            <span className="text-sm text-tertiary">
                                                Até {plural(e.capacidade, "pessoa", "pessoas")}, {e.setor.toLowerCase()}
                                            </span>
                                        </span>
                                        <span className="text-sm font-semibold tabular-nums">
                                            {s === "livre" ? brl(e.condicoes[noiteId].preco) : rotuloParaComprador(s)}
                                        </span>
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                </section>
            </TelaDoCelular>
        );
    }

    const acabou = () => voltarAoMapa(`Escolha o espaço de novo: os ${MINUTOS_DE_HOLD} minutos acabaram. Nada foi cobrado.`);

    if (passo === "dados") {
        return (
            <TelaDoCelular
                titulo="Quem é o titular?"
                apoio={`${espaco.nome}, ${noite.rotulo}. O titular responde pelo total e entra na lista.`}
                ferramentas={ferramentas}
                rodape={
                    <>
                        <Contador ate={ate} aoAcabar={acabou} />
                        <Button
                            size="lg"
                            onClick={() => {
                                setTentou(true);
                                if (!errosDoTitular.nome && !errosDoTitular.celular) setPasso("pagar");
                            }}
                        >
                            Ir para o pagamento
                        </Button>
                        <Button size="lg" color="tertiary" onClick={() => voltarAoMapa()}>
                            Trocar de espaço
                        </Button>
                    </>
                }
            >
                <Input
                    size="md"
                    label="Nome completo"
                    autoComplete="name"
                    isRequired
                    value={nome}
                    onChange={setNome}
                    isInvalid={tentou && !!errosDoTitular.nome}
                    hint={(tentou && errosDoTitular.nome) || undefined}
                />
                <Input
                    size="md"
                    label="Celular com DDD"
                    type="tel"
                    autoComplete="tel"
                    isRequired
                    value={celular}
                    onChange={setCelular}
                    isInvalid={tentou && !!errosDoTitular.celular}
                    hint={(tentou && errosDoTitular.celular) || "Para avisar sobre o pagamento."}
                />
            </TelaDoCelular>
        );
    }

    return (
        <TelaDoCelular
            titulo="Quanto você paga agora?"
            apoio={`${espaco.nome}, ${noite.rotulo}, total de ${brl(condicao.preco)}.`}
            ferramentas={ferramentas}
            rodape={
                <>
                    <Contador ate={ate} aoAcabar={acabou} />
                    {pagamento.erro && (
                        <p role="alert" className="text-sm text-error-primary">
                            {pagamento.erro}
                        </p>
                    )}
                    <Button size="lg" isLoading={pagamento.processando} showTextWhileLoading onClick={pagar}>
                        {pagamento.processando ? "Confirmando o pagamento" : `Pagar ${brl(agora)}`}
                    </Button>
                    <Button size="lg" color="tertiary" isDisabled={pagamento.processando} onClick={() => setPasso("dados")}>
                        Voltar para o titular
                    </Button>
                </>
            }
        >
            <RadioGroup aria-label="Quanto pagar agora" value={plano} onChange={(v) => setPlano(v as Plano)} className="gap-4">
                <RadioButton value="total" label={`O total: ${brl(condicao.preco)}`} hint="O espaço fica quitado." />
                <RadioButton
                    value="sinal"
                    label={`O sinal: ${brl(condicao.sinal)}`}
                    hint={`Você paga ${brl(condicao.preco - condicao.sinal)} até ${dataCurta(vence)}.`}
                />
                <RadioButton value="dividir" label="Só a minha parte, dividindo com o grupo" hint="Você recebe um link para cada pessoa." />
            </RadioGroup>

            {plano === "dividir" && (
                <div className="flex flex-col gap-3 border-t border-secondary pt-4">
                    <NativeSelect
                        label="Quantas pessoas vão pagar, contando você"
                        value={String(pessoas)}
                        onChange={(e) => setPessoas(Number(e.target.value))}
                        options={Array.from({ length: espaco.capacidade - 1 }, (_, i) => ({
                            label: `${i + 2} pessoas`,
                            value: String(i + 2),
                        }))}
                    />
                    <dl className="flex flex-col gap-2">
                        <Linha rotulo="Sua parte, agora" forte>
                            {brl(valores[0])}
                        </Linha>
                        <Linha rotulo={`Outras ${plural(pessoas - 1, "parte", "partes")}, até ${dataCurta(vence)}`}>{brl(valores[1] ?? 0)} cada</Linha>
                    </dl>
                    <p className="text-sm text-tertiary">
                        Você é o titular: responde pelo total de {brl(condicao.preco)}. Os ingressos do grupo saem quando todas as partes forem pagas.
                    </p>
                </div>
            )}

            <section className="flex flex-col gap-3 border-t border-secondary pt-4">
                <h2 className="text-lg font-semibold">Forma de pagamento</h2>
                <FormaDePagamento meio={meio} onChange={setMeio} />
            </section>

            {plano !== "total" && (
                <p className="text-sm text-tertiary">
                    Se o total não for pago até {dataCurta(vence)}, a equipe do evento fala com você antes de qualquer cancelamento.
                </p>
            )}
        </TelaDoCelular>
    );
}

export function CompraPronta() {
    const { pedidoId } = useParams();
    const estado = useConcierge();
    const pedido = estado.pedidos.find((p) => p.id === pedidoId);
    const espaco = estado.espacos.find((e) => e.id === pedido?.espacoId);
    const navigate = useNavigate();

    if (!pedido || !espaco) {
        return (
            <TelaDoCelular titulo="Compra não encontrada" apoio="Confira o endereço ou escolha um espaço no mapa.">
                <Button size="lg" onClick={() => navigate("/concierge/comprar")}>
                    Abrir o mapa
                </Button>
            </TelaDoCelular>
        );
    }

    const noite = NOITES.find((n) => n.id === pedido.noiteId)!;
    const quitado = recebido(pedido) >= pedido.total;
    const abertas = pedido.cotas.filter((c) => !c.paga);
    const dividido = abertas.some((c) => !c.nome);

    return (
        <TelaDoCelular
            titulo={quitado ? `${espaco.nome} é ${espaco.tipo === "mesa" ? "sua" : "seu"}` : `${espaco.nome} está ${genero(espaco.tipo, "reservad")}`}
            apoio={
                quitado
                    ? `${noite.rotulo}. O total foi pago e os ingressos do grupo estão liberados.`
                    : `${noite.rotulo}. Os ingressos saem quando o total for pago, até ${dataCurta(pedido.prazo)}.`
            }
        >
            <dl className="flex flex-col gap-2">
                <Linha rotulo="Total">{brl(pedido.total)}</Linha>
                <Linha rotulo="Pago">{brl(recebido(pedido))}</Linha>
                <Linha rotulo="Falta" forte>
                    {brl(pedido.total - recebido(pedido))}
                </Linha>
            </dl>
            {!quitado && (
                <section className="flex flex-col gap-2 border-t border-secondary pt-4">
                    <h2 className="text-lg font-semibold">{dividido ? "Envie um link para cada pessoa" : "Pague o saldo quando quiser"}</h2>
                    <ul className="flex flex-col divide-y divide-secondary">
                        {pedido.cotas.map((c, i) => (
                            <li key={c.id} className="flex min-h-14 items-center justify-between gap-4 py-2">
                                <span className="flex flex-col">
                                    <span className="text-sm font-semibold tabular-nums">{brl(c.valor)}</span>
                                    <span className="text-sm text-tertiary">{c.paga ? `Pago por ${c.nome}` : c.nome || `Pessoa ${i + 1}, falta pagar`}</span>
                                </span>
                                {!c.paga && (
                                    <span className="flex gap-2">
                                        <Button size="sm" color="tertiary" onClick={() => navigate(`/concierge/cota/${pedido.id}/${c.id}`)}>
                                            Abrir
                                        </Button>
                                        <Button
                                            size="sm"
                                            color="secondary"
                                            iconLeading={Copy01}
                                            onClick={() => copiar(linkDe(`/concierge/cota/${pedido.id}/${c.id}`))}
                                        >
                                            Copiar link
                                        </Button>
                                    </span>
                                )}
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </TelaDoCelular>
    );
}
