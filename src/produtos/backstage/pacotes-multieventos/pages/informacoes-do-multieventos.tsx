import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { Image01, Trash01 } from "@untitledui/icons";
import { FileUpload } from "@/components/application/file-upload/file-upload-base";
import { Button } from "@/components/base/buttons/button";
import { Surgir } from "@/components/foundations/transicao";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Input } from "@/components/base/input/input";
import { Select } from "@/components/base/select/select";
import { TextArea } from "@/components/base/textarea/textarea";
import {
    criarMultieventos,
    dataCurtaDoPacote,
    dataLongaDoPacote,
    jogoDoPacote,
    jogoJaAconteceu,
    JOGOS_DOS_PACOTES,
    multieventosEncerrado,
    pacotesDoMultieventos,
    salvarInformacoesDoMultieventos,
    type DadosDoMultieventos,
    type JogoDoPacote,
} from "@/plataforma";
import { CabecalhoDaPagina } from "../../components/cabecalho-da-pagina";
import { CampoNumero } from "../../components/campo-numero";
import { Aviso } from "../components/aviso";
import { CampoDataHora } from "../components/campo-data-hora";
import { ListaDeJogos } from "../components/lista-de-jogos";
import { MolduraDoMultieventos } from "../components/moldura-do-multieventos";
import { rotaDoMultieventos, useMultieventosDaRota } from "../data/plataforma";

/*
 * Informações do evento do pacote multieventos (PMV-10 a PMV-17). Criar abre por aqui: programa de
 * membros, nome, local, período, limite por CPF, descrição, banner e, por último, os jogos. Criar
 * leva aos Pacotes.
 */

const T = {
    tituloNovo: "Criar pacote multieventos",
    titulo: "Informações do evento",
    subtituloNovo: "Preencha as informações e escolha os jogos. Depois, você cria os pacotes que o torcedor compra.",
    jogos: "Jogos do pacote multieventos",
    jogosDica: "Os próximos jogos já vêm marcados. Desmarque os que não entram.",
    vigenteAte: (data: string) => ` · vigente até ${data} (último jogo)`,
    usadoEmPacote: "Usado em pacote",
    encerrado: "Encerrado",
    programa: "Programa de membros",
    programaDica: "Libera as aberturas para sócios (ex.: pré-venda Sócio Ouro).",
    programaNenhum: "Nenhum",
    nome: "Nome do pacote multieventos",
    nomePlaceholder: "Ex.: Pacotes Brasileirão 2027",
    local: "Local",
    localPlaceholder: "Ex.: Arena Azul",
    dataInicio: "Data de início",
    horaInicio: "Hora de início",
    dataFim: "Data de término",
    horaFim: "Hora de término",
    fimDica: (data: string, adv: string) => `Sugestão: ${data}, início do último jogo (${adv}).`,
    moeda: "Moeda",
    real: "Real (R$)",
    limite: "Limite de compras por CPF",
    limiteAjuda: "Quantas compras um mesmo CPF pode fazer neste pacote multieventos, somando todos os pacotes dele.",
    descricao: "Descrição",
    banner: "Banner",
    bannerDica: "JPG ou PNG, 1200 × 630 px. Aparece no site.",
    removerBanner: "Remover banner",
    opcional: "(opcional)",
    criar: "Criar e seguir para os pacotes",
    salvar: "Salvar",
    corrija: "Corrija para continuar",
    criado: "Pacote multieventos criado",
    criadoDica: "Agora crie os pacotes: escolha ingressos, quantidade e desconto.",
    salvo: "Informações salvas",
    erros: {
        jogos: "Deixe pelo menos 2 jogos marcados.",
        nome: "Digite o nome do pacote multieventos.",
        local: "Digite o local.",
        inicio: "Informe data e hora de início.",
        fim: "Informe data e hora de fim.",
        fimAntes: "O fim precisa ser depois do início.",
        fimDepois: (data: string) => `O fim passa do início do último jogo (${data}). Depois disso, nenhum pacote pode ser usado.`,
        limite: "Use um número de 1 a 20.",
        banner: "Envie o banner. Ele aparece no site.",
    },
};

type Campo = "jogos" | "nome" | "local" | "inicio" | "fim" | "limite" | "banner";

export function InformacoesDoMultieventos() {
    const { E, multieventos: m } = useMultieventosDaRota();
    const navegar = useNavigate();
    const encerrado = !!m && multieventosEncerrado(m);

    // Novo: os próximos jogos do clube, todos marcados (PMV-11). Editando: os do pacote e os próximos.
    const disponiveis = useMemo<JogoDoPacote[]>(() => {
        const proximos = JOGOS_DOS_PACOTES.filter((j) => !jogoJaAconteceu(j) && j.id.startsWith("e")).map((j) => j.id);
        const ids = new Set([...(m?.jogos ?? []), ...proximos]);
        return JOGOS_DOS_PACOTES.filter((j) => ids.has(j.id));
    }, [m]);

    const [jogos, setJogos] = useState<string[]>(() => m?.jogos ?? disponiveis.filter((j) => !jogoJaAconteceu(j)).map((j) => j.id));
    const [dados, setDados] = useState<Omit<DadosDoMultieventos, "jogos">>(() => ({
        nome: m?.nome ?? "",
        programaDeMembros: m ? m.programaDeMembros : "Sócio Azul",
        local: m?.local ?? "Arena Azul",
        inicio: m?.inicio ?? "",
        fim: m?.fim ?? "",
        limitePorCpf: m?.limitePorCpf ?? 4,
        descricao: m?.descricao ?? "",
        banner: m?.banner,
    }));
    const [tentou, setTentou] = useState(false);
    const resumoRef = useRef<HTMLDivElement>(null);
    const mudar = <K extends keyof typeof dados>(k: K, v: (typeof dados)[K]) => setDados((d) => ({ ...d, [k]: v }));

    // Jogos usados em algum pacote não saem do pacote multieventos (PMV-12).
    const usados = useMemo(() => new Set(m ? pacotesDoMultieventos(E, m).flatMap((p) => p.jogos) : []), [E, m]);
    const travados = Object.fromEntries(disponiveis.filter((j) => encerrado || (usados.has(j.id) && jogos.includes(j.id))).map((j) => [j.id, encerrado ? T.encerrado : T.usadoEmPacote]));
    const ultimo = jogos
        .map(jogoDoPacote)
        .filter((j): j is JogoDoPacote => !!j)
        .sort((a, b) => +new Date(b.data) - +new Date(a.data))[0];

    const erros: Partial<Record<Campo, string>> = {};
    if (!dados.nome.trim()) erros.nome = T.erros.nome;
    if (!dados.local.trim()) erros.local = T.erros.local;
    if (!dados.inicio) erros.inicio = T.erros.inicio;
    if (!dados.fim) erros.fim = T.erros.fim;
    else if (dados.inicio && new Date(dados.fim) <= new Date(dados.inicio)) erros.fim = T.erros.fimAntes;
    else if (ultimo && new Date(dados.fim) > new Date(ultimo.data)) erros.fim = T.erros.fimDepois(dataCurtaDoPacote(ultimo.data));
    if (!(dados.limitePorCpf >= 1 && dados.limitePorCpf <= 20)) erros.limite = T.erros.limite;
    if (!dados.banner) erros.banner = T.erros.banner;
    // Na ordem da tela: os jogos vêm por último.
    if (jogos.length < 2) erros.jogos = T.erros.jogos;
    const ver = (c: Campo) => (tentou ? erros[c] : undefined);
    const listaDeErros = Object.entries(erros) as [Campo, string][];

    const salvar = () => {
        setTentou(true);
        if (listaDeErros.length) {
            requestAnimationFrame(() => resumoRef.current?.scrollIntoView({ block: "center", behavior: "smooth" }));
            return;
        }
        const completos: DadosDoMultieventos = { ...dados, nome: dados.nome.trim(), local: dados.local.trim(), jogos };
        if (m) {
            salvarInformacoesDoMultieventos(m.id, completos);
            toast.success(T.salvo);
        } else {
            const novo = criarMultieventos(completos);
            toast.success(T.criado, { description: T.criadoDica });
            navegar(rotaDoMultieventos(novo.id, "pacotes"));
        }
    };

    return (
        <MolduraDoMultieventos multieventos={m} atual="informacoes">
            <CabecalhoDaPagina titulo={m ? T.titulo : T.tituloNovo} subtitulo={m ? undefined : T.subtituloNovo} />

            <Surgir visivel={tentou && listaDeErros.length > 0}>
                <div ref={resumoRef}>
                    <Aviso tom="erro" titulo={T.corrija}>
                        <ul className="list-disc pl-5">
                            {listaDeErros.map(([campo, msg]) => (
                                <li key={campo}>
                                    <a href={`#campo-${campo}`} className="underline underline-offset-2">
                                        {msg}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </Aviso>
                </div>
            </Surgir>

            <section className="flex flex-col gap-5 rounded-2xl bg-primary p-5 ring-1 ring-secondary md:p-6">
                <Select
                    label={`${T.programa} ${T.opcional}`}
                    hint={T.programaDica}
                    selectedKey={dados.programaDeMembros ? "socio-azul" : "nenhum"}
                    onSelectionChange={(k) => mudar("programaDeMembros", k === "socio-azul" ? "Sócio Azul" : undefined)}
                    items={[
                        { id: "socio-azul", label: "Sócio Azul" },
                        { id: "nenhum", label: T.programaNenhum },
                    ]}
                >
                    {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                </Select>
                <div id="campo-nome">
                    <Input label={T.nome} isRequired maxLength={80} placeholder={T.nomePlaceholder} value={dados.nome} onChange={(v) => mudar("nome", v)} isInvalid={!!ver("nome")} hint={ver("nome")} />
                </div>
                <div id="campo-local">
                    <Input label={T.local} isRequired placeholder={T.localPlaceholder} value={dados.local} onChange={(v) => mudar("local", v)} isInvalid={!!ver("local")} hint={ver("local")} />
                </div>
                <div className="grid gap-5 md:grid-cols-2">
                    <div id="campo-inicio">
                        <CampoDataHora rotuloData={T.dataInicio} rotuloHora={T.horaInicio} valor={dados.inicio} onChange={(v) => mudar("inicio", v)} erro={ver("inicio")} />
                    </div>
                    <div id="campo-fim">
                        <CampoDataHora
                            rotuloData={T.dataFim}
                            rotuloHora={T.horaFim}
                            valor={dados.fim}
                            onChange={(v) => mudar("fim", v)}
                            erro={ver("fim")}
                            sugestao={ultimo?.data.slice(0, 16)}
                            dica={ultimo ? T.fimDica(dataCurtaDoPacote(ultimo.data), ultimo.adversario) : undefined}
                        />
                    </div>
                </div>
                <div className="grid gap-5 md:grid-cols-2">
                    <Select label={T.moeda} isDisabled selectedKey="BRL" items={[{ id: "BRL", label: T.real }]}>
                        {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                    </Select>
                    <div id="campo-limite">
                        <CampoNumero label={T.limite} tooltip={T.limiteAjuda} isRequired valor={dados.limitePorCpf} minimo={0} onChange={(v) => mudar("limitePorCpf", v ?? 0)} isInvalid={!!ver("limite")} hint={ver("limite")} />
                    </div>
                </div>
                <TextArea label={`${T.descricao} ${T.opcional}`} rows={3} value={dados.descricao} onChange={(v: string) => mudar("descricao", v)} />
                <div id="campo-banner" className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium text-secondary">
                        {T.banner}
                        <span className="text-brand-tertiary">*</span>
                    </span>
                    {dados.banner ? (
                        <div className="flex items-center gap-3 rounded-xl px-4 py-3 ring-1 ring-secondary">
                            <Image01 className="size-5 text-fg-quaternary" aria-hidden="true" />
                            <span className="min-w-0 flex-1 truncate text-sm text-primary">{dados.banner}</span>
                            <ButtonUtility size="sm" color="tertiary" icon={Trash01} tooltip={T.removerBanner} onClick={() => mudar("banner", undefined)} />
                        </div>
                    ) : (
                        <FileUpload.DropZone
                            accept="image/*"
                            allowsMultiple={false}
                            hint={T.bannerDica}
                            onDropFiles={(files) => files[0] && mudar("banner", files[0].name)}
                            className={ver("banner") ? "ring-2 ring-error" : undefined}
                        />
                    )}
                    {ver("banner") && <p className="text-sm text-error-primary">{ver("banner")}</p>}
                </div>
            </section>

            <section id="campo-jogos" className="flex flex-col gap-3 rounded-2xl bg-primary p-5 ring-1 ring-secondary md:p-6">
                <div>
                    <h2 className="text-lg font-semibold text-primary">{T.jogos}</h2>
                    <p className="text-sm text-tertiary">{T.jogosDica}</p>
                </div>
                <ListaDeJogos
                    jogos={disponiveis}
                    marcados={jogos}
                    travados={travados}
                    invalido={!!ver("jogos")}
                    resumo={ultimo ? T.vigenteAte(dataLongaDoPacote(ultimo.data)) : undefined}
                    onMudar={(id, on) => setJogos((js) => (on ? [...js, id] : js.filter((x) => x !== id)))}
                    onTodos={(on) => setJogos(on ? disponiveis.filter((j) => !jogoJaAconteceu(j) || jogos.includes(j.id)).map((j) => j.id) : jogos.filter((id) => !!travados[id]))}
                />
                <Surgir visivel={!!ver("jogos")}>
                    <p className="text-sm text-error-primary">{ver("jogos")}</p>
                </Surgir>
            </section>

            <div className="flex justify-end">
                <Button size="lg" onClick={salvar}>
                    {m ? T.salvar : T.criar}
                </Button>
            </div>
        </MolduraDoMultieventos>
    );
}
