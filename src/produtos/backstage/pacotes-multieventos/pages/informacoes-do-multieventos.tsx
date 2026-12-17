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
import { Label } from "@/components/base/input/label";
import { TextArea } from "@/components/base/textarea/textarea";
import {
    criarMultieventos,
    dataLongaDoPacote,
    jogoDoPacote,
    jogoJaAconteceu,
    JOGOS_DOS_PACOTES,
    multieventosEncerrado,
    pacotesDoMultieventos,
    PROGRAMAS_DE_MEMBROS,
    salvarInformacoesDoMultieventos,
    type DadosDoMultieventos,
    type JogoDoPacote,
} from "@/plataforma";
import { CabecalhoDaPagina } from "../../components/cabecalho-da-pagina";
import { CampoNumero } from "../../components/campo-numero";
import { CheckboxSelect } from "../../components/CheckboxSelect";
import { Aviso } from "../components/aviso";
import { ListaDeJogos } from "../components/lista-de-jogos";
import { MolduraDoMultieventos } from "../components/moldura-do-multieventos";
import { imagemDoBanner } from "../components/poster-do-multieventos";
import { rotaDoMultieventos, useMultieventosDaRota } from "../data/plataforma";

/*
 * Informações do evento do pacote multieventos (PMV-10 a PMV-17). Criar abre por aqui: programas de
 * membros, nome, período (só leitura, sai dos jogos), limite por usuário, descrição, banner
 * (opcional) e, por último, os jogos. Criar leva aos Pacotes.
 */

const T = {
    tituloNovo: "Criar pacote multieventos",
    titulo: "Informações do evento",
    subtituloNovo: "Preencha as informações e escolha os jogos. Depois, você cria os pacotes que o torcedor compra.",
    jogos: "Jogos do pacote multieventos",
    usadoEmPacote: "Usado em pacote",
    encerrado: "Encerrado",
    programa: "Programa de membros",
    programaAjuda: "Escolha quais programas de sócios aparecem como opção nas aberturas de vendas deste pacote multieventos. Os sócios em si não são escolhidos aqui.",
    programaNenhum: "Nenhum programa",
    programasVarios: (n: number) => `${n} programas`,
    nome: "Nome do pacote multieventos",
    nomePlaceholder: "Ex.: Pacotes Brasileirão 2027",
    periodo: "Período",
    periodoAjuda: "O período vem dos jogos: começa no primeiro e termina no último. Quando você marca ou desmarca jogos, ele muda sozinho.",
    periodoTexto: (de: string, ate: string) => `De ${de} a ${ate}`,
    periodoDica: (primeiro: string, ultimo: string) => `Do primeiro jogo (${primeiro}) ao último (${ultimo}).`,
    moeda: "Moeda",
    real: "Real (R$)",
    limite: "Limite de compra por usuário",
    limiteAjuda: "Quantas compras um mesmo usuário pode fazer neste pacote multieventos, somando todos os pacotes dele.",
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
        limite: "Use um número de 1 a 20.",
    },
};

type Campo = "jogos" | "nome" | "limite";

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
        programasDeMembros: m?.programasDeMembros ?? [],
        limitePorUsuario: m?.limitePorUsuario ?? 4,
        descricao: m?.descricao ?? "",
        banner: m?.banner,
        bannerImagem: m?.bannerImagem,
    }));
    const [tentou, setTentou] = useState(false);
    const resumoRef = useRef<HTMLDivElement>(null);
    const mudar = <K extends keyof typeof dados>(k: K, v: (typeof dados)[K]) => setDados((d) => ({ ...d, [k]: v }));

    // Jogos usados em algum pacote não saem do pacote multieventos (PMV-12).
    const usados = useMemo(() => new Set(m ? pacotesDoMultieventos(E, m).flatMap((p) => p.jogos) : []), [E, m]);
    const travados = Object.fromEntries(disponiveis.filter((j) => encerrado || (usados.has(j.id) && jogos.includes(j.id))).map((j) => [j.id, encerrado ? T.encerrado : T.usadoEmPacote]));
    // Período (PMV-14): do primeiro ao último jogo marcado, recalculado a cada marcação.
    const marcadosEmOrdem = jogos
        .map(jogoDoPacote)
        .filter((j): j is JogoDoPacote => !!j)
        .sort((a, b) => +new Date(a.data) - +new Date(b.data));
    const primeiro = marcadosEmOrdem[0];
    const ultimo = marcadosEmOrdem.at(-1);

    const erros: Partial<Record<Campo, string>> = {};
    if (!dados.nome.trim()) erros.nome = T.erros.nome;
    if (!(dados.limitePorUsuario >= 1 && dados.limitePorUsuario <= 20)) erros.limite = T.erros.limite;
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
        const completos: DadosDoMultieventos = { ...dados, nome: dados.nome.trim(), jogos };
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
                <CheckboxSelect
                    label={`${T.programa} ${T.opcional}`}
                    tooltip={T.programaAjuda}
                    placeholder={T.programaNenhum}
                    options={PROGRAMAS_DE_MEMBROS.map((p) => ({ id: p, label: p }))}
                    selected={new Set(dados.programasDeMembros)}
                    onChange={(sel) => mudar("programasDeMembros", PROGRAMAS_DE_MEMBROS.filter((p) => sel.has(p)))}
                    resumoDeVarios={T.programasVarios}
                />
                <div id="campo-nome">
                    <Input label={T.nome} isRequired maxLength={80} placeholder={T.nomePlaceholder} value={dados.nome} onChange={(v) => mudar("nome", v)} isInvalid={!!ver("nome")} hint={ver("nome")} />
                </div>
                <div className="grid gap-5 md:grid-cols-2">
                    <Select label={T.moeda} isDisabled selectedKey="BRL" items={[{ id: "BRL", label: T.real }]}>
                        {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                    </Select>
                    <div id="campo-limite">
                        <CampoNumero label={T.limite} tooltip={T.limiteAjuda} isRequired valor={dados.limitePorUsuario} minimo={0} onChange={(v) => mudar("limitePorUsuario", v ?? 0)} isInvalid={!!ver("limite")} hint={ver("limite")} />
                    </div>
                </div>
                <TextArea label={`${T.descricao} ${T.opcional}`} rows={3} value={dados.descricao} onChange={(v: string) => mudar("descricao", v)} />
                <div className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium text-secondary">{`${T.banner} ${T.opcional}`}</span>
                    {dados.banner ? (
                        <div className="flex items-center gap-3 rounded-xl px-4 py-3 ring-1 ring-secondary">
                            {imagemDoBanner(dados) ? (
                                <img src={imagemDoBanner(dados)} alt="" className="h-16 w-12 shrink-0 rounded-md object-cover" />
                            ) : (
                                <Image01 className="size-5 text-fg-quaternary" aria-hidden="true" />
                            )}
                            <span className="min-w-0 flex-1 truncate text-sm text-primary">{dados.banner}</span>
                            <ButtonUtility
                                size="sm"
                                color="tertiary"
                                icon={Trash01}
                                tooltip={T.removerBanner}
                                onClick={() => setDados((d) => ({ ...d, banner: undefined, bannerImagem: undefined }))}
                            />
                        </div>
                    ) : (
                        <FileUpload.DropZone
                            accept="image/*"
                            allowsMultiple={false}
                            hint={T.bannerDica}
                            onDropFiles={(files) => {
                                const f = files[0];
                                if (!f) return;
                                mudar("banner", f.name);
                                reduzirImagem(f).then((url) => url && mudar("bannerImagem", url));
                            }}
                        />
                    )}
                </div>
            </section>

            <section id="campo-jogos" className="flex flex-col gap-3 rounded-2xl bg-primary p-5 ring-1 ring-secondary md:p-6">
                <h2 className="text-lg font-semibold text-primary">{T.jogos}</h2>
                <ListaDeJogos
                    jogos={disponiveis}
                    marcados={jogos}
                    travados={travados}
                    invalido={!!ver("jogos")}
                    onMudar={(id, on) => setJogos((js) => (on ? [...js, id] : js.filter((x) => x !== id)))}
                    onTodos={(_, proximos) => setJogos(proximos)}
                />
                <Surgir visivel={!!ver("jogos")}>
                    <p className="text-sm text-error-primary">{ver("jogos")}</p>
                </Surgir>
                {/* Período só leitura (PMV-14): sai do primeiro e do último jogo marcados e só aparece depois que há jogo marcado. */}
                <Surgir visivel={!!(primeiro && ultimo)}>
                    {primeiro && ultimo && (
                        <div className="flex flex-col gap-1.5 pt-2">
                            <Label tooltip={T.periodoAjuda}>{T.periodo}</Label>
                            <div aria-live="polite" className="flex flex-col gap-0.5 rounded-lg bg-secondary_subtle px-3.5 py-2.5 ring-1 ring-secondary ring-inset">
                                <span className="text-md font-medium text-primary">{T.periodoTexto(dataLongaDoPacote(primeiro.data), dataLongaDoPacote(ultimo.data))}</span>
                                <span className="text-sm text-tertiary">{T.periodoDica(primeiro.adversario, ultimo.adversario)}</span>
                            </div>
                        </div>
                    )}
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

/** Lê a imagem enviada e reduz para até 600 px de largura (JPEG), para caber no armazenamento do navegador. */
function reduzirImagem(arquivo: File): Promise<string | undefined> {
    return new Promise((resolver) => {
        const leitor = new FileReader();
        leitor.onerror = () => resolver(undefined);
        leitor.onload = () => {
            const img = new Image();
            img.onerror = () => resolver(undefined);
            img.onload = () => {
                const escala = Math.min(1, 600 / img.width);
                const tela = document.createElement("canvas");
                tela.width = Math.round(img.width * escala);
                tela.height = Math.round(img.height * escala);
                tela.getContext("2d")?.drawImage(img, 0, 0, tela.width, tela.height);
                resolver(tela.toDataURL("image/jpeg", 0.8));
            };
            img.src = String(leitor.result);
        };
        leitor.readAsDataURL(arquivo);
    });
}
