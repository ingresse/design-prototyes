import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, type FC, type ReactNode } from "react";
import { useMapasDaOrganizacao } from "../../components/mapas-da-organizacao";
import { flushSync } from "react-dom";
import { Navigate, useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";
import { AnimatePresence, motion } from "motion/react";
import {
    Button as AriaButton,
    ButtonContext as AriaButtonContext,
    ComboBox as AriaComboBox,
    Input as AriaInput,
    ListBox as AriaListBox,
    TextArea as AriaTextArea,
    ToggleButton as AriaToggleButton,
    TextField as AriaTextField,
} from "react-aria-components";
import {
    AlignLeft,
    ArrowRight,
    AtSign,
    Calendar,
    CheckCircle,
    ChevronDown,
    ChevronRight,
    Clock,
    // LinkExternal01,  (era do "Ver no mapa", que saiu em 20/12/2026)
    // Loading01,  (o giro do carregando da descrição; desde 21/12/2026 são os PontosQueGrudam)
    // MagicWand02,  (era do botão de aprimorar; desde 20/12/2026 o ícone mora no BotaoDeAprimorar)
    Map01,
    MarkerPin01,
    MarkerPin02,
    MusicNote01,
    Plus,
    // Eye, (era do "Ver na página" do Antes de ir, que saiu em 22/12/2026)
    SearchLg,
    SwitchHorizontal01,
    ShoppingCart01,
    Stars02,
    Tag01,
    Ticket01,
    Trash01,
    UserCheck01,
    Users01,
    XClose,
} from "@untitledui/icons";
import { AlertFloating } from "@/components/application/alerts/alerts";
import { Tab, TabList, Tabs } from "@/components/application/tabs/tabs";
import { Dialog, Modal, ModalOverlay } from "@/components/application/modals/modal";
import { Dropdown } from "@/components/base/dropdown/dropdown";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Input, InputBase } from "@/components/base/input/input";
import { Label } from "@/components/base/input/label";
import { InputGroup } from "@/components/base/input/input-group";
import { ComboBox } from "@/components/base/select/combobox";
import { MultiSelect } from "@/components/base/select/multi-select";
import { Select } from "@/components/base/select/select";
import { TagCloseX } from "@/components/base/tags/base-components/tag-close-x";
import { Popover } from "@/components/base/select/popover";
import { Toggle } from "@/components/base/toggle/toggle";
// import { Surgir, useTransicao } from "@/components/foundations/transicao";
import { atualizarEvento, useColecao, useDoc, type AntesDeIr, type RespostaAntesDeIr, type CategoriaLimite, type ConfiguracoesAvancadas, type EntradaDoLocal, type Evento as EventoDoBanco, type Modalidade, type TipoEvento } from "@/plataforma";
import { categoriaDoEvento, descreverImagem, doMapa, LE_IMAGENS, registrarCriacao, TAG_POR_ID, TAGS, tagsValidas } from "@/plataforma/categorias";
import { cx } from "@/utils/cx";
import { BackstageLayout, prepararGuiaDoEventoNovo } from "../../components/Backstage";
import { DescricaoRica, paragrafosDoHtml } from "../../components/descricao-rica";
// import { DividirEmSessoes, OpcaoDasSessoes } from "../components/dividir-em-sessoes";  (o checkbox saiu em EVT-235)
import { OpcaoDasSessoes } from "../components/dividir-em-sessoes";
import { BotaoDeAprimorar } from "../components/botao-de-aprimorar";
import { PontosQueGrudam } from "../components/pontos-que-grudam";
import { useOrganizacaoAtual } from "../../organizacoes/data/organizacao-atual";
import { AVANCADO_PADRAO } from "../data/configuracoes-avancadas";
import { CampoDeParticulas } from "../../components/campo-de-particulas";
import { AccordionDasAvancadas, LinhaDeConfiguracao } from "../components/configuracoes-avancadas-do-evento";
// O `CampoDeQuantidade` (o limite com menos e mais) saiu da página no mesmo dia do EVT-222: ver o Limite por usuário.
import { classeDaPilula, EscolhaDeIdade, GRUPO_DE_PILULAS, PilulasDeEscolha, PilulasDeVarias } from "../components/escolhas-da-ficha";
import { ModalDeConfirmacao } from "../../components/modal-de-confirmacao";
import { CronogramaDeSessoes, type SessaoExtra } from "../components/cronograma-de-sessoes";
// import { SemanaAgrupada } from "../components/semana-agrupada"; // os dias agrupados (EVT-237), trocados em EVT-238
import { HorariosDaSemana } from "../components/horarios-da-semana";
import { CURVA, CURVA_CSS, DURACAO, Surgir, TextoQueTroca, emSegundos, useTransicao } from "../components/movimento";
import { ResumoDaAbertura, textoDoQuando } from "../components/resumo-da-abertura";
import { CampoTipoDeEvento, type TipoDeEvento } from "../components/tipo-de-evento";
import { fimEfetivo, horaFimSugerida, type LinhaDosPortoes, PeriodoDoEvento } from "../components/periodo-do-evento";
import { IDADES_COM_CLASSIFICACAO } from "../components/classificacao-indicativa";
// `gravarPreviaDoEvento` saiu do uso em 22/12/2026: a prévia desenha a página aqui (components/pagina-do-evento.tsx).
import { criarEvento, /* gravarPreviaDoEvento, */ useEventoAtual } from "../data/eventos";
import { PreviaDaPagina } from "../components/previa-da-pagina";
import type { DadosDaPagina, SessaoDaPagina } from "../components/pagina-do-evento";
import { useTagsDoEvento } from "../data/tags-do-evento";
import { pedirRascunhoAoModelo, type CamposDoRascunho, type RascunhoDoModelo } from "../data/descricao-do-modelo";
import { montarDescricaoGerada, type DadosDaDescricao } from "../data/descricao-gerada";
import { CartoesDaDescricao } from "../components/escolha-da-descricao";
// import { BotoesDaDescricao } from "../components/escolha-da-descricao";  (os dois botões por cima da caixa, de manhã em 22/12/2026)
// import { EscolhaDaDescricao } from "../components/escolha-da-descricao";  (os dois cartões no lugar da caixa, até 22/12/2026)
import { CATEGORIAS_DO_FORMULARIO, CATEGORIAS_SAZONAIS, GRUPO_DA_TAG, iconeDaTag, NENHUMA_SUBCATEGORIA, TAGS_SO_DE_ESPORTE } from "../data/icones-do-evento";
import { CATEGORIAS } from "@/plataforma/categorias-catalogo";
import { CampoSugerindo } from "../components/campo-sugerindo";
import { CampoDeBrasas } from "../components/campo-de-brasas";
import { ModeloDaDescricao } from "../components/modelo-da-descricao";
import { CampoBanner, exportarRecorte, FORMATOS_DE_IMAGEM, MAXIMO_DA_FOTO_MB, MAXIMO_NA_GALERIA, SAIDA_DA_GALERIA, TIPOS_DE_IMAGEM, useBannerNaColuna, type BannerDoEvento, type ImagemDoBanner, type Recorte } from "../components/campo-banner";
import { CampoDoMapa } from "../components/campo-do-mapa";
import { faltasDaDescricao } from "../data/descricao-essencial";
import { incompletas, itensDaPagina, NAO_INFORMAR, perguntasQueValem, respostaOuPadrao, rotuloDaPergunta } from "../data/antes-de-ir";
import { PreviaAntesDeIr, RespostaDaPergunta, type DerivadosDoBloco } from "../components/antes-de-ir";
import { EditorDeSetores, EditorDoDia, MapaPorSessao } from "../components/mapa-por-sessao";
import { SeletorDeMapas } from "../components/seletor-de-mapas";
import { CampoSefaz, localEmSalvador } from "../components/campo-sefaz";
import { entradasParaGravar } from "../components/campo-entradas";
import { lerVideo } from "../data/video-do-evento";
import { lerInstagram } from "../data/instagram-do-evento";
import { buscarLocais, useOpcoesEvento, type LocalEncontrado, type Opcao } from "../data/opcoes-evento";
import { CampoOpcaoDaOrganizacao, CONTORNO_DE_ERRO } from "../components/campo-opcao-da-organizacao";
import { TIPOS_DE_EVENTO, tipoDeEvento } from "../data/tipos-evento";
import { formatar, useTextos, vocabularioDe } from "../data/textos-criar-evento";
import { CabecalhoDaPagina } from "../../components/cabecalho-da-pagina";
import { protegerTrocaDeEvento } from "../../components/troca-de-evento";
import { vendasDoEvento } from "../data/vendas";
import {
    avisoDosDiasDaRegra,
    CampoRecorrencia,
    diasDaRegraMudados,
    erroDoFormulario,
    formularioDaRegra,
    REGRA_INICIAL,
    regraDoFormulario,
    semanaCom,
    semanaIntocada,
    type RegraNoFormulario,
} from "../../evento-recorrente/components/campo-recorrencia";
import { contarSessoes, novaTarefa, pontasDaAgenda, textoDaDuracao, textoDaSemana, todasAsSessoes } from "../../evento-recorrente/data/recorrencia";
import { PainelDeHorarios, ResumoDosHorarios } from "../../evento-recorrente/components/painel-de-horarios";
import { formatarDiaLongo } from "../../evento-recorrente/data/textos";

/* ------------------------------------------------------------------ */
/*  Criar evento por tipo (EVT-50 a EVT-66)                            */
/*                                                                     */
/*  O tipo vem do menu "Criar evento" em Eventos (`?tipo=`). Tela      */
/*  cheia: são ~20 campos. Só Partida (futebol) e Modalidade           */
/*  (esportivo) mudam os campos, e o esportivo troca o vocabulário     */
/*  (inscrição, participante, largada).                                */
/*  Descrições na tela só dizem o que a especificação diz: regra de    */
/*  negócio não confirmada não aparece como texto de ajuda.            */
/* ------------------------------------------------------------------ */

const MODALIDADES: Opcao[] = [
    { id: "corrida", label: "Corrida" },
    { id: "natacao", label: "Natação" },
    { id: "trilha", label: "Trilha" },
    { id: "ciclismo", label: "Ciclismo" },
];

/** Idade mínima com as caixas da classificação indicativa (EVT-94). */
const IDADES: Opcao[] = IDADES_COM_CLASSIFICACAO;



interface Imagem {
    nome: string;
    url: string;
    dataUrl: string;
}

/** Evento recorrente (REC-10): período, horários de cada dia da semana, duração da sessão e datas especiais (não usam `inicio` e `fim`). */
interface Formulario extends RegraNoFormulario {
    /** Recorrente: os horários já passaram pelo painel. Depois dos dias, configurar é obrigatório (REC-18). */
    horariosConfigurados: boolean;
    tipo: TipoEvento;
    campeonatoId: string;
    mandanteId: string;
    visitanteId: string;
    /** Programas de membros, vários (EVT-188). */
    programasMembrosIds: string[];
    modalidade: Modalidade | "";
    /** Show ou festa: categoria escolhida no dropdown (EVT-97). */
    categoriaId: string;
    /** Show ou festa: subcategoria opcional, da mesma lista e diferente da principal (EVT-172). */
    subcategoriaId: string;
    /** Código SEFAZ, só para quem vende em Salvador (EVT-202). */
    codigoSefaz: string;
    /** Show ou festa: o que a pessoa escreveu sobre o evento, no campo aberto. As tags saem daqui (EVT-97). */
    categoriaEscrito: string;
    /** Tags tiradas pelo X no campo: somem até a próxima busca e, sem busca nova, não são gravadas. */
    tagsRemovidas: string[];
    /** Edição (EVT-127): tags do evento, escolhidas na busca do catálogo ou adicionadas pela leitura automática. */
    tagsEscolhidas: string[];
    /** Das escolhidas, as que a leitura automática adicionou (mostram o ícone de automática). */
    tagsAutomaticas: string[];
    nome: string;
    /** O nome foi digitado: para de seguir a sugestão "Mandante x Visitante". */
    nomeEditado: boolean;
    /** Local escolhido na busca de endereço (nome e cidade vêm da API) e o nome que a pessoa deu a ele (Renomear, EVT-179). */
    local: (LocalEncontrado & { apelido?: string }) | null;
    /** ISO local `AAAA-MM-DDTHH:mm`. */
    inicio: string;
    fim: string;
    /** O fim ainda é a sugestão (início + 4 h, ou 2 h no futebol) e segue o início. A primeira vez que a pessoa escreve o fim, deixa de ser (EVT-174). */
    fimSugerido: boolean;
    /** Sessões além da primeira (a primeira é o início). O id dá a cada linha uma chave estável para animar a saída. */
    /** Sessões criadas pela pessoa (dia, início e fim); vazio = uma sessão só, no início do evento (EVT-89). */
    sessoesExtras: SessaoExtra[];
    /**
     * Como o evento acontece (EVT-98, EVT-213): um dia (uma data só, com hora de começar e de terminar), um período
     * (início e fim em dias diferentes), várias datas (o cronograma de sessões) ou, no show ou festa, recorrente
     * (a regra do calendário, EVT-171). O futebol é sempre de um dia.
     */
    formato: "dia" | "continuo" | "sessoes" | "recorrente";
    /** A pessoa já escolheu o tipo de evento (EVT-213): antes disso o formulário não passa da primeira parte. */
    tipoDefinido: boolean;
    moeda: string;
    idadeMinima: string;
    descricao: string;
    /** As respostas do "Antes de ir" (EVT-223), pelo id da pergunta. */
    antesDeIr: AntesDeIr;
    /** Ingressos colocados à venda e meias (Decreto 13.108), como digitados. Só show ou festa (EVT-173). */
    quantidadeTotal: string;
    quantidadeMeias: string;
    /** Limite de itens por comprador, obrigatório (EVT-178), e os limites por tipo de ingresso de "Mais opções". */
    limitePorUsuario: string;
    limitesPorTipo: Partial<Record<CategoriaLimite, string>>;
    banner: ImagemDoBanner | null;
    /** Parte da imagem que vira o banner (EVT-81). */
    recorteBanner: Recorte | null;
    /** Descrição da capa para quem usa leitor de tela, lida da imagem e editável (21/12/2026, critique do Wander). */
    altBanner?: string;
    /** Galeria "Fotos e vídeos" depois da capa, na ordem (EVT-191). A capa são `banner` e `recorteBanner`, que a leitura das tags usa. */
    bannersExtras: BannerDoEvento[];
    /** Link do vídeo opcional, como a pessoa colou (EVT-165). */
    video: string;
    /** Instagram do evento, como a pessoa escreveu (@perfil ou link), opcional (EVT-168). */
    instagram: string;
    /** Entradas (portões) do local (EVT-166). Saíram do formulário em 14/12/2026: só passam adiante as que o evento já tinha. */
    entradas: EntradaDoLocal[];
    mapaTipo: "imagem" | "assentos";
    mapaImagem: Imagem | null;
    mapaId: string;
    avancado: ConfiguracoesAvancadas;
}

const INICIAL: Omit<Formulario, "tipo"> = {
    campeonatoId: "",
    mandanteId: "",
    visitanteId: "",
    programasMembrosIds: [],
    modalidade: "",
    categoriaId: "",
    subcategoriaId: "",
    codigoSefaz: "",
    categoriaEscrito: "",
    tagsRemovidas: [],
    tagsEscolhidas: [],
    tagsAutomaticas: [],
    nome: "",
    nomeEditado: false,
    local: null,
    inicio: "",
    fim: "",
    fimSugerido: true,
    sessoesExtras: [],
    // Data única chega escolhida desde 20/12/2026 (EVT-216): o Quando fica à vista desde o começo, e é a forma de
    // datas mais comum no mercado (Eventbrite, Posh, Ticket Tailor e Meetup abrem nela). Era
    // `formato: "continuo", tipoDefinido: false`, com a escolha obrigatória de EVT-213.
    // formato: "dia",
    // Desde EVT-217 (20/12/2026) não há escolha de datas: todo evento tem início e fim, com data e hora, num dia ou em
    // vários, e as sessões entram pelo "Dividir em sessões". "dia" ficou só para o futebol, que é de um dia.
    // formato: "continuo",
    // Sem o "Dividir em sessões" desde EVT-235 (28/12/2026): todo evento nasce em sessões, e a primeira é o início.
    formato: "sessoes",
    tipoDefinido: true,
    moeda: "BRL",
    idadeMinima: "0",
    descricao: "",
    antesDeIr: {},
    quantidadeTotal: "",
    quantidadeMeias: "",
    limitePorUsuario: "",
    limitesPorTipo: {},
    banner: null,
    recorteBanner: null,
    bannersExtras: [],
    video: "",
    instagram: "",
    entradas: [],
    mapaTipo: "imagem",
    mapaImagem: null,
    mapaId: "",
    avancado: AVANCADO_PADRAO,
    ...REGRA_INICIAL,
    horariosConfigurados: false,
};

/** Tipo com Categoria no dropdown (EVT-97): show ou festa, inclusive o recorrente (exposição, parque, passeio). */
const comCategoria = (tipo: TipoEvento) => tipo === "show";
/** Show ou festa recorrente: a agenda sai da regra do calendário (EVT-171, REC-10 a REC-13). */
const ehRecorrente = (f: Pick<Formulario, "tipo" | "formato">) => f.tipo === "show" && f.formato === "recorrente";
/** Quantidade de ingressos do Decreto 13.108: show ou festa (EVT-173). */
const comQuantidade = (tipo: TipoEvento) => tipo === "show";
/** Limite por comprador na criação: show ou festa e futebol (EVT-178). O esportivo segue como antes (EVT-57). */
const comLimite = (tipo: TipoEvento) => tipo === "show" || tipo === "futebol";
/** Limites por tipo de ingresso em "Mais opções" (EVT-178). Sócio-torcedor só no futebol. */
const TIPOS_DE_LIMITE: { id: CategoriaLimite; label: string; soFutebol?: boolean }[] = [
    { id: "inteira", label: "Inteira" },
    { id: "meia-entrada", label: "Meia-entrada" },
    { id: "gratuidade", label: "Gratuidade" },
    { id: "socio-torcedor", label: "Sócio-torcedor", soFutebol: true },
];
const horaDe = (iso: string) => iso.slice(11, 16);
const inteiroPositivo = (v: string) => /^\d+$/.test(v.trim()) && Number(v) > 0;
/* Quantidade com ponto de milhar enquanto se digita (EVT-212): 8.000 se confere de relance, 8000 se conta
   dígito a dígito. O formulário continua guardando só os números; o ponto é da tela. */
const comMilhar = (digitos: string) => (digitos ? Number(digitos).toLocaleString("pt-BR") : "");
const hojeLocal = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}T${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};



type Erros = Partial<
    Record<"mandante" | "visitante" | "campeonato" | "programa" | "modalidade" | "categoria" | "nome" | "local" | "inicio" | "fim" | "descricao" | "quantidade" | "meias" | "limite" | "video" | "instagram" | "sessoes" | "mapa" | "recorrencia" | "tipoDeEvento" | "antesDeIr", string>
>;

/**
 * O que a primeira parte pergunta (EVT-215): o nome (ou os times), a modalidade, o local, como serão as datas e as
 * próprias datas. O Continuar confere só estes; as sessões ficam com a segunda parte.
 */
// As sessões entraram na primeira parte em 20/12/2026: o cronograma abre embaixo do Início e do Fim. Era sem "sessoes".
const CAMPOS_DA_ABERTURA: (keyof Erros)[] = ["nome", "mandante", "visitante", "campeonato", "modalidade", "local", "tipoDeEvento", "inicio", "fim", "sessoes", "recorrencia"];
const daAbertura = (e: Erros): Erros => Object.fromEntries(Object.entries(e).filter(([k]) => CAMPOS_DA_ABERTURA.includes(k as keyof Erros))) as Erros;

/**
 * A categoria que cada forma de data palpita (EVT-213), a do exemplo do cartão: Datas específicas (o festival)
 * põe Festivais, Temporada (o museu) põe Feiras e exposições. Data única não palpita: o show do exemplo é um entre
 * muitos eventos de um dia. Antes, com os cartões que nomeavam o evento:
 * `{ dia: "", continuo: "festivais", sessoes: "feiras-e-exposicoes" }`.
 */
const CATEGORIA_DO_TIPO: Record<TipoDeEvento, string> = { dia: "", continuo: "feiras-e-exposicoes", sessoes: "festivais" };

/**
 * A criação em duas partes (EVT-213 a EVT-219): a abertura, que terminava no Continuar e se recolhia num cartão, e a
 * parte 2 em `?etapa=2`. Desde 20/12/2026 (EVT-220) a criação é uma página só, como a edição: nada da parte 2 muda
 * com o que a abertura responde (pergunta do Victor: "independente da configuração da primeira, não gera
 * consequência para a segunda"), e etapas só se pagam quando uma resposta muda a seguinte (NN/g, wizards). O código
 * das duas partes continua aqui; `true` volta com ele.
 */
const EM_DUAS_PARTES = false;

/**
 * Ficha contínua (EVT-222, 20/12/2026): Sobre o evento e Venda em linhas da ficha, sem cartão e sem divisor, com o
 * opcional atrás de um "+" e a moeda nas configurações avançadas. Desligada, volta o desenho em cartões de EVT-199.
 */
const FICHA_CONTINUA = true;

/**
 * A categoria secundária num campo à parte, atrás de "+ Categoria secundária". Desligada desde 20/12/2026 (pedido do
 * Victor: "em Categoria, remova o categoria secundária, permita selecionar até duas"): as duas saem das mesmas pílulas.
 */
const SECUNDARIA_A_PARTE = false;

/**
 * O container da ficha (20/12/2026, pedido do Victor: "o agrupamento dos campos em containers [...] branco com 5% de
 * opacidade"): o Onde e o Quando juntos, e Sobre o evento, Venda e Configurações avançadas, cada um no seu, com o
 * título dentro. Branco a 5% no escuro pelo `alpha-black`, que o DS inverte no tema escuro; no claro, branco desde o mesmo dia (pedido do Victor: "o fundo na versão light, tem que ter a cor branca"),
 * o `bg-primary`. Era `bg-alpha-black/5` nos dois temas, preto a 5% no claro.
 * As Configurações avançadas e o rail da organização repetem estas cores.
 */
// const CONTAINER_DA_FICHA = "rounded-2xl bg-alpha-black/5 p-4 md:p-5";
const CONTAINER_DA_FICHA = "rounded-2xl bg-primary p-4 md:p-5 dark:bg-alpha-black/5";

/** Quanto o fim da abertura precisa subir além da dobra para ela se recolher no cartão (EVT-213). */
const MARGEM_PARA_RECOLHER = 120;
/** Quanto dura a troca entre a abertura e o cartão, em ms (o CSS da transição usa o mesmo número). Era 550 até o
    movimento da tela virar uma linguagem só (EVT-214). */
// const DURACAO_DA_TROCA = 550;
const DURACAO_DA_TROCA = DURACAO.troca;
/** O máximo que a trava da rolagem pode durar depois da troca, mesmo com giros chegando sem parar. */
const TETO_DA_TRAVA = 1400;
// Da faixa grudada, substituída no mesmo dia:
// /** Onde o nome gruda, em px abaixo do topo: a altura do nome dentro da faixa (EVT-213). */
// const TOPO_DO_NOME = 22;
// /** O menor caminho do título até a faixa, para a passagem não virar um salto quando o nome já está no alto. */
// const PASSAGEM_MINIMA = 80;

/** A primeira sessão é a data e a hora de início do evento (EVT-98). Sem hora ainda, o cronograma nasce vazio. */
const primeiraSessaoDe = (f: Formulario): SessaoExtra[] =>
    f.sessoesExtras.length === 0 && /^\d{2}:\d{2}$/.test(f.inicio.slice(11, 16)) ? [{ id: Date.now(), valor: f.inicio.slice(0, 16), fim: "" }] : f.sessoesExtras;

/**
 * As sessões quando o início ou o fim mudam (EVT-235). A sessão que nasceu do início (a única, no início de antes)
 * acompanha o início novo; com a lista vazia, o início dito, com data e hora, faz nascer a primeira sessão. Só quando o
 * início muda: tirar o dia do início pela lixeira e mexer no fim não traz a sessão de volta. Com o intervalo inteiro e
 * em ordem, as sessões fora dele saem (EVT-215: enquanto o ano do fim é digitado, ele passa por 0002 e 0202).
 */
const sessoesDoIntervalo = (sessoes: SessaoExtra[], inicio: string, fim: string, inicioAnterior: string): SessaoExtra[] => {
    let novas = sessoes;
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(inicio) && inicio.slice(0, 16) !== inicioAnterior.slice(0, 16)) {
        if (sessoes.length === 1 && sessoes[0].valor === inicioAnterior.slice(0, 16)) novas = [{ ...sessoes[0], valor: inicio.slice(0, 16) }];
        else if (sessoes.length === 0) novas = [{ id: Date.now(), valor: inicio.slice(0, 16), fim: "" }];
    }
    const [d1, d2] = [inicio.slice(0, 10), fim.slice(0, 10)];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d1) || !/^\d{4}-\d{2}-\d{2}$/.test(d2) || d2 < d1) return novas;
    return novas.filter((x) => x.valor.slice(0, 10) >= d1 && x.valor.slice(0, 10) <= d2);
};

/**
 * Ao dividir em sessões, cada dia do período nasce com uma sessão na hora de início de cima (21/12/2026, critique do
 * Wander: "a pessoa já preencheu, você só replica o que tá em cima"; Victor: "a informação não é perdida"). Só uma
 * vez, no clique, e só sem sessões: não é o efeito que recriava a sessão tirada (o de 20/12/2026, comentado abaixo).
 */
const sessoesHerdadas = (f: Formulario): SessaoExtra[] => {
    const hora = f.inicio.slice(11, 16);
    if (f.sessoesExtras.length > 0 || !/^\d{2}:\d{2}$/.test(hora) || !/^\d{4}-\d{2}-\d{2}$/.test(f.inicio.slice(0, 10))) return f.sessoesExtras;
    const dia = new Date(`${f.inicio.slice(0, 10)}T12:00`);
    const ultimo = new Date(`${(f.fim || f.inicio).slice(0, 10)}T12:00`);
    // Fim de madrugada (22:00 às 04:00): o último dia é só a virada da noite anterior, sem sessão própria.
    const horaDoFim = f.fim.slice(11, 16);
    if (ultimo > dia && /^\d{2}:\d{2}$/.test(horaDoFim) && horaDoFim < hora) ultimo.setDate(ultimo.getDate() - 1);
    const sessoes: SessaoExtra[] = [];
    for (let i = 0; dia <= ultimo && i < LIMITE_DO_CRONOGRAMA; i++, dia.setDate(dia.getDate() + 1)) {
        const d = `${dia.getFullYear()}-${String(dia.getMonth() + 1).padStart(2, "0")}-${String(dia.getDate()).padStart(2, "0")}`;
        sessoes.push({ id: Date.now() + i, valor: `${d}T${hora}`, fim: "" });
    }
    return sessoes;
};

/**
 * Uma sessão só, na data e na hora do início: é o evento de um horário (28/12/2026, EVT-235). Sem o "Dividir em
 * sessões", todo evento mostra a lista de dias, que nasce com essa sessão; ela vale como o evento contínuo de antes,
 * com o fim de cima, na validação, na prévia e no que se grava.
 */
const umHorarioSo = (f: Formulario) => f.formato === "sessoes" && f.sessoesExtras.length === 1 && f.sessoesExtras[0].valor === f.inicio.slice(0, 16);

/** Evento em sessões (num dia só ou em vários): vale o horário das sessões, não o geral (EVT-98). */
// Desde EVT-221 o futebol também se divide em sessões. Era `... && f.formato === "sessoes" && f.tipo !== "futebol"`.
// Desde EVT-235, a sessão única no início não conta como sessões (`umHorarioSo`). Era `... && f.formato === "sessoes"`.
const emSessoes = (f: Formulario) => !!f.inicio && !!f.fim && f.formato === "sessoes" && !umHorarioSo(f);

/** Índices das sessões com problema (vazia ou fora dos dias do evento). */
const sessoesInvalidas = (f: Formulario) =>
    new Set(
        emSessoes(f)
            ? f.sessoesExtras.flatMap(({ valor: s }, i) => (!s || s.slice(0, 10) < f.inicio.slice(0, 10) || s.slice(0, 10) > f.fim.slice(0, 10) ? [i] : []))
            : [],
    );

/** Fim de uma sessão em ISO local: no mesmo dia, ou no seguinte se o horário de fim é antes do início. */
const fimDaSessao = (s: SessaoExtra) => {
    if (!s.fim) return s.valor;
    if (s.fim > s.valor.slice(11, 16)) return `${s.valor.slice(0, 10)}T${s.fim}`;
    const d = new Date(`${s.valor.slice(0, 10)}T12:00`);
    d.setDate(d.getDate() + 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}T${s.fim}`;
};

/** O "Antes de ir" é de show, festa e futebol: na corrida, portões e itens proibidos são outra conversa (EVT-223). */
const comAntesDeIr = (tipo: TipoEvento) => tipo !== "esportivo";

/**
 * Validação da criação e da edição (EVT-60, EVT-61). Na edição, data e hora no passado só contam se a pessoa
 * mexeu nelas: evento antigo não fica refém da própria data (CEV-16).
 */
function validar(f: Formulario, inicial?: Formulario): Erros {
    const e: Erros = {};
    if (f.tipo === "futebol") {
        if (!f.mandanteId) e.mandante = "Escolha o time mandante.";
        if (!f.visitanteId) e.visitante = "Escolha o time visitante.";
        else if (f.visitanteId === f.mandanteId) e.visitante = "Escolha outro time: o visitante não pode ser o mandante.";
    }
    if (f.tipo === "esportivo" && !f.modalidade) e.modalidade = "Escolha a modalidade.";
    if (comCategoria(f.tipo) && !f.categoriaId) e.categoria = "Escolha a categoria do evento.";
    // No futebol o nome chega escrito pelo confronto (EVT-200); sem time escolhido ainda, quem falta são os times,
    // e cobrar o nome ali seria cobrar o que o formulário mesmo vai preencher.
    if (!f.nome.trim() && (f.tipo !== "futebol" || (f.mandanteId && f.visitanteId))) e.nome = "Dê um nome ao evento.";
    if (!f.local) e.local = "Busque e escolha o local do evento.";
    // Na ficha contínua o Instagram saiu do formulário (EVT-222): sem o campo, um perfil inválido gravado antes travaria
    // o salvar sem ter onde corrigir. Era sem a condição `!FICHA_CONTINUA`.
    if (!FICHA_CONTINUA && f.instagram.trim() && !lerInstagram(f.instagram)) e.instagram = "Use o @ do perfil ou o link do Instagram.";
    if (!paragrafosDoHtml(f.descricao).length) e.descricao = "Conte o que vai acontecer no evento.";
    // O "Antes de ir" é opcional desde o critique de 21/12/2026 (Victor e Wander: "deixar em branco e não informar é a
    // mesma coisa"): só trava o que foi começado e está errado, na criação e na edição. Até então pedia todas as
    // respostas na criação (EVT-223, Fran: "ele tenha que passar por todos os campos"), com
    // `faltamResponder(f.antesDeIr, …)` e "Faltam N respostas no Antes de ir.".
    if (comAntesDeIr(f.tipo) && incompletas(f.antesDeIr, { idadeMinima: f.idadeMinima }).length) {
        e.antesDeIr = "Corrija a resposta marcada em vermelho.";
    }
    if (f.mapaTipo === "assentos" && !f.mapaId) e.mapa = "Escolha o mapa de assentos ou envie uma imagem.";
    // Decreto 13.108 (EVT-173): quantos foram colocados à venda e quantos são meia; meias não passam do total.
    if (comQuantidade(f.tipo)) {
        if (!f.quantidadeTotal.trim()) e.quantidade = "Informe quantos ingressos serão colocados à venda.";
        else if (!inteiroPositivo(f.quantidadeTotal)) e.quantidade = "Use um número inteiro maior que zero.";
        if (!f.quantidadeMeias.trim()) e.meias = "Informe quantos são meia-entrada. Sem meias, use 0.";
        else if (!/^\d+$/.test(f.quantidadeMeias.trim())) e.meias = "Use um número inteiro.";
        else if (inteiroPositivo(f.quantidadeTotal) && Number(f.quantidadeMeias) > Number(f.quantidadeTotal)) e.meias = "As meias não podem passar do total.";
    }
    // Sem limite, um robô leva o lote inteiro na abertura de vendas (EVT-178).
    if (comLimite(f.tipo)) {
        if (!f.limitePorUsuario.trim()) e.limite = "Defina o limite de itens por comprador.";
        else if (!inteiroPositivo(f.limitePorUsuario)) e.limite = "Use um limite maior que zero.";
        else if (Object.values(f.limitesPorTipo).some((v) => v?.trim() && !inteiroPositivo(v))) e.limite = "Os limites por tipo de ingresso precisam ser maiores que zero.";
    }
    // Recorrente: a agenda sai da regra (período, dias, horários), não do início e fim gerais (REC-10 a REC-13).
    if (ehRecorrente(f)) {
        // Primeiro os dias; com eles, os horários são obrigatórios antes de qualquer outro problema da regra.
        const problema = erroDoFormulario(f);
        if (problema?.campo === "periodo") e.recorrencia = problema.texto;
        else if (!f.horariosConfigurados) e.recorrencia = "Configure os horários das sessões.";
        else if (problema) e.recorrencia = problema.texto;
        return e;
    }
    // Sem tipo de evento não há campo de data desenhado (EVT-213); o futebol não pergunta.
    // Antes "Escolha o tipo de evento.", com os cartões que nomeavam o evento.
    // Saiu em EVT-217 com a escolha de datas, para um rascunho antigo não ficar preso nela:
    // if (!f.tipoDefinido && f.tipo !== "futebol") e.tipoDeEvento = "Escolha como serão as datas do evento.";
    // if (!f.inicio) e.inicio = f.tipo === "futebol" ? "Escolha o dia do jogo." : "Escolha quando o evento começa.";
    // O futebol tem início e fim com data desde EVT-221: o jogo começa, como o evento.
    if (!f.inicio) e.inicio = f.tipo === "futebol" ? "Escolha quando o jogo começa." : "Escolha quando o evento começa.";
    // Em sessões não há horário geral: o que vale é ter ao menos uma sessão (EVT-98).
    if (f.inicio && !emSessoes(f)) {
        const mexeu = !inicial || f.inicio !== inicial.inicio;
        if (!horaDe(f.inicio)) e.inicio = "Escolha quando o evento começa.";
        // Data ou hora que já passou, cada uma com a sua mensagem (CEV-16).
        else if (mexeu && f.inicio.slice(0, 10) < hojeLocal().slice(0, 10)) e.inicio = "A data de início já passou.";
        else if (mexeu && f.inicio < hojeLocal()) e.inicio = "O horário de início já passou.";
        if (!horaDe(f.fim)) e.fim = "Informe quando o evento termina.";
        // Num dia só, fim antes do início termina no dia seguinte (EVT-129); igual ao início, não.
        // else if (horaDe(f.inicio) && fimEfetivo(f.inicio, f.fim) <= f.inicio) e.fim = "Escolha um fim depois do início.";
        // Com a data de fim escrita (EVT-217), vale o que está nos campos: 22:00 às 03:30 do mesmo dia termina antes de
        // começar, e a mensagem diz o caminho. Só no futebol, que tem um dia, a hora antes do início é no dia seguinte.
        // Desde EVT-221 o futebol também escreve a data do fim. Era
        // `(f.tipo === "futebol" ? fimEfetivo(f.inicio, f.fim) : f.fim) <= f.inicio` e `f.tipo !== "futebol" && ...`.
        else if (horaDe(f.inicio) && f.fim <= f.inicio)
            e.fim =
                f.fim.slice(0, 10) === f.inicio.slice(0, 10)
                    ? "O fim está antes do início. Se vai até a madrugada, escolha o dia seguinte."
                    : "Escolha um fim depois do início.";
    }
    const ruins = sessoesInvalidas(f);
    // O erro pede o horário, e não a sessão: o dia já está na lista e a lixeira não o tira (30/12/2026, EVT-246, pedido
    // do Victor: "a mensagem de erro deveria ser para adicionar um horário, porque sessão já tem"). Era:
    // if (emSessoes(f) && f.sessoesExtras.length === 0) e.sessoes = f.tipo === "esportivo" ? "Adicione ao menos uma largada." : "Adicione ao menos uma sessão.";
    if (emSessoes(f) && f.sessoesExtras.length === 0) e.sessoes = "Adicione ao menos um horário.";
    else if (ruins.size > 0) {
        e.sessoes = f.sessoesExtras.some((s) => !s.valor)
            ? "Preencha a data das sessões destacadas ou remova as vazias."
            : "Mova as sessões destacadas para dentro do período do evento.";
    } else if (emSessoes(f) && new Set(f.sessoesExtras.map((s) => s.valor)).size < f.sessoesExtras.length) {
        // Duas sessões no mesmo dia e horário (EVT-219): o cronograma marca os campos, e o Continuar não passa.
        e.sessoes = f.tipo === "esportivo" ? "Tire as largadas repetidas." : "Tire as sessões repetidas.";
    }
    return e;
}

/**
 * As etapas do aprimoramento da descrição, com o texto e o tempo do Backstage (EVT-190). A primeira é sempre o
 * texto do produtor, porque é dele que tudo parte: aqui não se escreve descrição do nada, só se melhora a que já
 * existe (EVT-204). Sem banner não há cartaz de onde extrair texto. Depois da última, "Tudo pronto!" por 0,9 s e o
 * texto novo entra. Com o Claude ainda escrevendo (EVT-194), as etapas dão a volta a partir de "Destacando
 * diferenciais", como no Backstage: parada, a última etapa vira texto fixo numa espera longa, e texto fixo diz
 * "travou".
 */
const ETAPAS_DO_RASCUNHO: { texto: string; ms: number; comBanner?: boolean }[] = [
    { texto: "Lendo o que você escreveu…", ms: 1100 },
    { texto: "Extraindo texto da imagem do evento…", ms: 1200, comBanner: true },
    { texto: "Lendo as tags…", ms: 1100 },
    { texto: "Lendo o local e a data do evento…", ms: 1800 },
    { texto: "Destacando diferenciais do evento…", ms: 1300 },
    { texto: "Aprimorando a descrição…", ms: 1100 },
    // A frase que diz o objetivo fica mais tempo, para dar para ler (21/12/2026, critique do Wander: "esse é o principal
    // que precisa ficar pelo menos uns 2 segundos"). Era `{ texto: "Otimizando para busca e IA…", ms: 1600 }`.
    { texto: "Otimizando para IA e buscadores…", ms: 2400 },
];
/**
 * As etapas do "Gerar com a IA" (21/12/2026): as mesmas do aprimorar, mas lendo o formulário em vez do texto dela, e com
 * a etapa das perguntas frequentes, que é o que o gerar faz a mais.
 *
 * Mais curtas desde 22/12/2026 (Victor, na conversa com a Jana: "queria que fosse mais rapidinho"). O modelo leva de 7 a
 * 10 s (medido no mesmo dia; o Haiku e o esforço baixo não foram mais rápidos), e as etapas somavam 10,5 s antes do
 * "Tudo pronto!": o texto pronto esperava a fila acabar. Agora somam 6,6 s (7,6 s com banner), e a frase do objetivo
 * continua com 2 s (critique do Wander). Eram 1,1 s, 1,2 s, 1,8 s, 1,3 s, 1,1 s, 1,6 s e 2,4 s.
 */
const ETAPAS_DE_GERAR: { texto: string; ms: number; comBanner?: boolean }[] = [
    { texto: "Lendo o que você preencheu…", ms: 900 },
    { texto: "Extraindo texto da imagem do evento…", ms: 1000, comBanner: true },
    { texto: "Lendo o local e a data do evento…", ms: 900 },
    { texto: "Destacando diferenciais do evento…", ms: 900 },
    { texto: "Escrevendo a descrição…", ms: 900 },
    { texto: "Respondendo as dúvidas de quem compra…", ms: 1000 },
    { texto: "Otimizando para IA e buscadores…", ms: 2000 },
];
/** O "Tudo pronto!" do gerar, mais curto pelo mesmo motivo (22/12/2026). O do aprimorar segue com 0,9 s. */
const PRONTO_DO_GERAR_MS = 600;
const VOLTA_DO_RASCUNHO = "Destacando diferenciais do evento…";
const RASCUNHO_PRONTO = "Tudo pronto!";
const esperar = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/** Times: a lista abre com 2 letras e mostra até 10; texto solto não vale (EVT-176, CEV-05). */
const BUSCA_DE_TIME = { minimo: 2, maximo: 10 };

/**
 * A aba "Recorrente" fica fora do Criar evento por ora (17/12/2026, pedido do Victor). A regra inteira continua
 * no código: evento já gravado como recorrente abre e edita normalmente (REC-14), e basta voltar isto para true
 * para a aba reaparecer no show ou festa.
 */
const MOSTRAR_RECORRENTE = false;

/**
 * O "Compartilhar reservas de assentos entre sessões" fica fora por ora (22/12/2026, conversa do Victor com a Jana). A
 * opção continua no código: basta voltar isto para true.
 */
const COMPARTILHAR_RESERVAS = false;

/**
 * Evento recorrente pelas sessões (21/12/2026, pedido do Victor: "quando eu tiver um evento que dura mais de 8 dias,
 * tenho o modo de evento recorrente"). Com o "Dividir em sessões" marcado e mais de 8 dias entre o início e o fim, o
 * cronograma de um dia por linha vira a repetição por dia da semana, com o calendário do mês (a regra de REC-10 a
 * REC-13). Até 8 dias, o cronograma de sempre. Vale para show ou festa, o tipo que tem a regra recorrente.
 */
const LIMITE_DO_CRONOGRAMA = 8;
/** Para o título do mapa do dia, de domingo (0) a sábado (6). */
const DIAS_POR_EXTENSO = ["Domingos", "Segundas", "Terças", "Quartas", "Quintas", "Sextas", "Sábados"];
const diasDoPeriodo = (inicio: string, fim: string) =>
    inicio && fim ? Math.round((Date.parse(`${fim.slice(0, 10)}T12:00`) - Date.parse(`${inicio.slice(0, 10)}T12:00`)) / 86_400_000) + 1 : 0;

/*
 * TEXTO DA DESCRIÇÃO MONTADO NA PRÓPRIA PÁGINA (EVT-177), COMENTADO DESDE 17/12/2026.
 *
 * A reunião de 16/12 com a Viviane tirou a geração do nada: se o modelo não responde, o texto do produtor
 * fica como está (EVT-204). No Backstage a função equivalente foi apagada; aqui ela fica comentada, e não
 * apagada, porque o Victor não fechou a escolha entre a direção dele de 14/12 e a reunião. Ver "Em aberto"
 * no rules.md da feature.
 */
// const diaPorExtenso = (iso: string) => new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long" }).format(new Date(`${iso.slice(0, 10)}T12:00`));
//
// /**
//  * Rascunho da descrição montado na própria página (EVT-177): quem, quando e onde na primeira linha; a categoria e
//  * o gênero na segunda; o que a pessoa escreveu; e "Para quem é", "Por que ir" e "Como participar".
//  *
//  * FORA DE USO desde 17/12/2026 (EVT-204): montar um texto a partir dos campos é escrever a descrição, e escrever
//  * a descrição não é mais o que este campo faz — se o modelo não responde, o texto do produtor fica como está. No
//  * Backstage a função equivalente foi apagada; aqui ela fica parada até o Victor confirmar que a reunião de 16/12
//  * substitui mesmo a direção dele de 14/12 (ver "Em aberto" no rules.md). Nada chama esta função.
//  */
// function montarDescricao(f: Formulario, categoria?: string, escrito = "") {
//     const nome = f.nome.trim();
//     if (!nome) return "";
//     const recorrente = ehRecorrente(f);
//     const d1 = recorrente ? f.periodoInicio : f.inicio.slice(0, 10);
//     const d2 = recorrente ? f.periodoFim : f.fim.slice(0, 10);
//     const primeiraSessao = [...f.sessoesExtras].sort((a, b) => a.valor.localeCompare(b.valor))[0];
//     const hora = f.formato === "sessoes" ? primeiraSessao?.valor.slice(11, 16) : recorrente ? "" : f.inicio.slice(11, 16);
//     // No mesmo mês, "de 19 a 20 de dezembro".
//     const quando = d1 ? (d2 && d2 !== d1 ? ` de ${d1.slice(0, 7) === d2.slice(0, 7) ? Number(d1.slice(8, 10)) : diaPorExtenso(d1)} a ${diaPorExtenso(d2)}` : ` em ${diaPorExtenso(d1)}`) : "";
//     const local = f.local ? ` no ${escaparHtml(f.local.apelido?.trim() || f.local.nome)}` : "";
//     const linha1 = quando || local ? `<strong>${escaparHtml(nome)}</strong> acontece${quando}${hora ? `, a partir das ${hora}` : ""}${local}.` : `<strong>${escaparHtml(nome)}</strong>.`;
//     const generos = f.tagsEscolhidas.map((id) => TAG_POR_ID.get(id)).filter((t) => t?.grupo === "genero").map((t) => t!.nome);
//     const genero = generos.length > 1 ? `${generos.slice(0, -1).join(", ")} e ${generos.at(-1)}` : generos[0];
//     const linha2 = categoria ? `Evento de ${escaparHtml(categoria)}${genero ? ` com ${escaparHtml(genero)}` : ""}.` : "";
//     const publico = f.tagsEscolhidas.map((id) => TAG_POR_ID.get(id)).filter((t) => t && t.grupo !== "genero");
//     const classificacao = IDADES.find((i) => i.id === f.idadeMinima)?.label ?? "Livre";
//     return [
//         `<p>${linha1}</p>`,
//         linha2 && `<p>${linha2}</p>`,
//         ...escrito.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean).map((p) => `<p>${escaparHtml(p)}</p>`),
//         `<h2>Para quem é</h2><p>Classificação: ${classificacao}.</p>`,
//         publico.length > 0 && `<h2>Por que ir</h2><ul>${publico.map((t) => `<li><p>${escaparHtml(t!.nome)}</p></li>`).join("")}</ul>`,
//         `<h2>Como participar</h2><p>Ingressos por esta página.</p>`,
//     ]
//         .filter(Boolean)
//         .join("");
// }

const dataCurta = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

/**
 * O que o Claude lê do formulário para escrever o rascunho (EVT-194), com os nomes do Backstage: só o que está
 * preenchido chega ao prompt. A data vai como está; o prompt manda não escrevê-la, ela já está no cabeçalho.
 */
/** Os horários das sessões por dia, para a descrição: "07/01 às 17:00 e 20:00; 08/01 às 17:00". */
function horariosDasSessoes(f: Formulario): string | undefined {
    const porDia = new Map<string, string[]>();
    for (const s of [...f.sessoesExtras].sort((a, b) => a.valor.localeCompare(b.valor))) {
        if (!/T\d{2}:\d{2}/.test(s.valor)) continue;
        const dia = s.valor.slice(0, 10);
        porDia.set(dia, [...(porDia.get(dia) ?? []), s.valor.slice(11, 16)]);
    }
    const lista = (h: string[]) => (h.length < 2 ? h[0] : `${h.slice(0, -1).join(", ")} e ${h.at(-1)}`);
    return [...porDia].map(([dia, horas]) => `${dia.slice(8, 10)}/${dia.slice(5, 7)} às ${lista(horas)}`).join("; ") || undefined;
}

function camposDoRascunho(f: Formulario, categoria: string | undefined, escrito: string, subcategoria?: string): CamposDoRascunho {
    const recorrente = ehRecorrente(f);
    const d1 = recorrente ? f.periodoInicio : f.inicio.slice(0, 10);
    const d2 = recorrente ? f.periodoFim : f.fim.slice(0, 10);
    const primeiraSessao = [...f.sessoesExtras].sort((a, b) => a.valor.localeCompare(b.valor))[0];
    const tags = f.tagsEscolhidas.map((id) => TAG_POR_ID.get(id)).filter((t) => !!t);
    return {
        nome: f.nome.trim(),
        onde: f.local ? [f.local.apelido?.trim() || f.local.nome, f.local.cidade].filter(Boolean).join(", ") : undefined,
        quando: d1 ? (d2 && d2 !== d1 ? `${dataCurta(d1)} a ${dataCurta(d2)}` : dataCurta(d1)) : undefined,
        // Com a sessão única no início valendo como horário só (EVT-235), o fim vai também. Era `f.formato === "sessoes"` no
        // começo e nas sessões, e `f.formato === "continuo" || f.formato === "dia"` no fim.
        começa_às: (emSessoes(f) ? primeiraSessao?.valor.slice(11, 16) : recorrente ? undefined : f.inicio.slice(11, 16)) || undefined,
        termina_às: (!emSessoes(f) && !recorrente ? f.fim.slice(11, 16) : undefined) || undefined,
        sessões: emSessoes(f) && f.sessoesExtras.length ? f.sessoesExtras.length : undefined,
        // "Ler tudo" (22/12/2026, Victor, na conversa com a Jana): o que o formulário tem e não ia para o modelo. Os horários
        // de cada sessão (ou da semana, no recorrente), a segunda categoria, o limite por pessoa e o lugar marcado.
        horários_das_sessões: emSessoes(f) ? horariosDasSessoes(f) : recorrente ? [...textoDaSemana(regraDoFormulario(f)), textoDaDuracao(f.duracao, f.intervalo)].join(" ") : undefined,
        categoria,
        segunda_categoria: subcategoria,
        limite_por_pessoa: Number(f.limitePorUsuario) > 0 ? `até ${f.limitePorUsuario} ingressos por pessoa` : undefined,
        lugar: f.mapaTipo === "assentos" && f.mapaId ? "assentos marcados: cada ingresso tem o seu lugar no mapa" : undefined,
        classificação: IDADES.find((i) => i.id === f.idadeMinima)?.label,
        gêneros: tags.filter((t) => t.grupo === "genero").map((t) => t.nome),
        o_evento_tem: tags.filter((t) => t.grupo !== "genero").map((t) => t.nome),
        instagram: lerInstagram(f.instagram) ?? undefined,
        // O "Antes de ir" e a meia-entrada desde 21/12/2026: são as respostas das perguntas frequentes do "Gerar com a IA".
        antes_de_ir: respostasParaDescricao(f).map((r) => `${r.rotulo}: ${r.frase}`),
        meia_entrada: comQuantidade(f.tipo) && Number(f.quantidadeMeias) > 0 ? "há ingressos de meia-entrada" : undefined,
        o_que_o_produtor_escreveu: escrito.trim() || undefined,
    };
}

/** As respostas do "Antes de ir" em frase de página, para a descrição (21/12/2026). */
function respostasParaDescricao(f: Formulario) {
    if (!comAntesDeIr(f.tipo)) return [];
    const ctx = { idadeMinima: f.idadeMinima, inicio: f.inicio.slice(11, 16) || undefined };
    return perguntasQueValem(ctx).flatMap((p) => {
        // O padrão do branco também vai para a IA (os menores, 22/12/2026). Era `f.antesDeIr?.[p.id]`.
        const r = respostaOuPadrao(p, f.antesDeIr?.[p.id]);
        if (!r || r.opcoes.includes(NAO_INFORMAR)) return [];
        const frase = p.frase(r, ctx);
        return frase ? [{ id: p.id, rotulo: rotuloDaPergunta(p, ctx), frase }] : [];
    });
}

/** O que a descrição gerada sem a IA usa (data/descricao-gerada.ts). */
function dadosDaDescricao(f: Formulario): DadosDaDescricao {
    const tags = f.tagsEscolhidas.map((id) => TAG_POR_ID.get(id)).filter((t) => !!t);
    return {
        nome: f.nome.trim(),
        local: f.local ? f.local.apelido?.trim() || f.local.nome : undefined,
        cidade: f.local?.cidade,
        generos: tags.filter((t) => t.grupo === "genero").map((t) => t.nome),
        temas: tags.filter((t) => t.grupo !== "genero").map((t) => t.nome),
        idadeMinima: f.idadeMinima === "" ? undefined : Number(f.idadeMinima) || 0,
        respostas: respostasParaDescricao(f),
        meia: comQuantidade(f.tipo) && Number(f.quantidadeMeias) > 0,
    };
}

/** Fim do evento em sessões: o fim da última; sessão nova grava só o início e conta a duração sugerida, 4 h (CEV-18). */
const fimDoCronograma = (ordenadas: SessaoExtra[]) =>
    ordenadas
        .map((s) => {
            if (s.fim) return fimDaSessao(s);
            const fim = horaFimSugerida(s.valor.slice(11, 16), 4);
            return fimEfetivo(s.valor, `${s.valor.slice(0, 10)}T${fim}`);
        })
        .sort()
        .at(-1)!;


/**
 * As categorias escolhidas, com a tag de cada sazonal junto (21/12/2026, Design Weekly, Wander: a sazonal vira
 * categoria "e deixa ela também considerando o que o público vai viver"). A tag entra com a categoria, até o máximo de
 * duas sazonais, e sai quando a categoria sai.
 */
function comTagsSazonais<T extends { categoriaId: string; subcategoriaId: string; tagsEscolhidas: string[]; tagsAutomaticas: string[] }>(a: T, ids: string[]): T {
    const antes = [a.categoriaId, a.subcategoriaId].filter((id) => CATEGORIAS_SAZONAIS.has(id));
    const agora = ids.filter((id) => CATEGORIAS_SAZONAIS.has(id));
    let tagsEscolhidas = a.tagsEscolhidas.filter((t) => !antes.includes(t) || agora.includes(t));
    for (const id of agora) {
        const sazonais = tagsEscolhidas.filter((t) => TAG_POR_ID.get(t)?.grupo === "sazonal").length;
        if (!tagsEscolhidas.includes(id) && sazonais < 2) tagsEscolhidas = [...tagsEscolhidas, id];
    }
    return { ...a, categoriaId: ids[0] ?? "", subcategoriaId: ids[1] ?? "", tagsEscolhidas, tagsAutomaticas: a.tagsAutomaticas.filter((t) => tagsEscolhidas.includes(t)) };
}

export function CriarEvento() {
    const [params] = useSearchParams();
    const tipo = tipoDeEvento(params.get("tipo"));
    // EVT-51: sem tipo válido não há o que criar; volta para Eventos, onde o menu escolhe o tipo.
    if (!tipo) return <Navigate to="/backstage/eventos" replace />;
    // O tipo se troca no próprio formulário, sem perder o que é comum (EVT-163): a URL só acompanha.
    return <FormularioDeEvento tipo={tipo.id} titulo={tipo.titulo} />;
}

/* ------------------------------------------------------------------ */
/*  Editar evento (EVT-120 a EVT-127): o mesmo formulário da criação,  */
/*  preenchido com o evento em contexto, em Informações do evento.     */
/* ------------------------------------------------------------------ */

/**
 * Largura da coluna do pôster na criação (EVT-185, EVT-191), como a coluna do Backstage local se mede: o pôster 3:4
 * e as linhas da galeria crescem com a largura (cada linha, um quarto dela), o resto (endereço, rodapé, títulos,
 * Instagram e a barra de ações) não. Sem capa não há galeria. `pecas` conta a capa e a galeria.
 */
function larguraDaColuna(pecas: number): string {
    const alturaUtil = "100dvh - var(--bs-header-offset, 0px)";
    if (pecas === 0) return `min(24vw, calc((${alturaUtil} - 15rem) * 0.75))`;
    const linhas = Math.ceil((pecas + (pecas - 1 < MAXIMO_NA_GALERIA ? 1 : 0)) / 4);
    // 19rem: o topo da coluna na linha do título (4 rem), a barra de ações (4 rem) com 1,5 rem de folga e, na coluna, o
    // endereço, o nome do arquivo, o título da galeria, a nota e os vãos (9,25 rem), medidos em 20/12/2026. Eram 22rem,
    // com o topo da coluna abaixo do cabeçalho, e com o endereço à vista a galeria passava por baixo da barra.
    // return `min(24vw, calc((${alturaUtil} - 22rem) / ${(4 / 3 + linhas / 4).toFixed(4)}))`;
    return `min(24vw, calc((${alturaUtil} - 19rem) / ${(4 / 3 + linhas / 4).toFixed(4)}))`;
}

/** Programas de membros gravados: a lista de hoje ou, num evento de antes de 14/12/2026, o único que havia (EVT-188). */
function programasDoEvento(e: EventoDoBanco): string[] {
    const lista = e.partida ? e.partida.programasMembrosIds ?? (e.partida.programaMembrosId ? [e.partida.programaMembrosId] : undefined) : undefined;
    return lista ?? e.programasMembrosIds ?? (e.programaMembrosId ? [e.programaMembrosId] : []);
}

/** Recorte da imagem inteira: a capa gravada já é o recorte 4:5 (EVT-81). */
const RECORTE_INTEIRO: Recorte = { unit: "%", x: 0, y: 0, width: 100, height: 100 };

/** O texto de um HTML sem espaço nenhum: compara o que se lê, não a marcação (o editor põe `<p>` dentro de `<li>`). */
const textoCorrido = (html: string) => (new DOMParser().parseFromString(html, "text/html").body.textContent ?? "").replace(/\s+/g, "");
const escaparHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * Num dia só, o formulário guarda o fim no mesmo dia e o mostra como "dia seguinte" quando é antes do
 * início (EVT-129). Evento gravado que termina na madrugada seguinte volta assim para o formulário.
 */
function fimNoFormulario(inicio: string, fim: string, varias: boolean) {
    if (varias || !inicio || !fim) return fim;
    const mesmoDia = `${inicio.slice(0, 10)}T${fim.slice(11, 16)}`;
    return fimEfetivo(inicio, mesmoDia) === fim && fim.slice(0, 10) !== inicio.slice(0, 10) ? mesmoDia : fim;
}

/** Formulário a partir do evento gravado (EVT-121). */
function formularioDoEvento(e: EventoDoBanco): Formulario {
    const sessoes = [...e.sessoes].sort((a, b) => a.inicio.localeCompare(b.inicio));
    const varias = sessoes.length > 1;
    const primeira = sessoes[0];
    const ultimaFim = sessoes.at(-1)?.fim;
    return {
        ...INICIAL,
        // Recorrente: a regra gravada volta para o formulário, só para leitura (REC-14).
        ...(e.recorrencia ? { ...formularioDaRegra(e.recorrencia), horariosConfigurados: true } : {}),
        tipo: e.tipo ?? "show",
        subcategoriaId: e.subcategoria ?? "",
        codigoSefaz: e.codigoSefaz ?? "",
        quantidadeTotal: e.quantidadeDeIngressos ? String(e.quantidadeDeIngressos.total) : "",
        quantidadeMeias: e.quantidadeDeIngressos ? String(e.quantidadeDeIngressos.meias) : "",
        limitePorUsuario: e.limites?.geral ? String(e.limites.geral) : "",
        limitesPorTipo: Object.fromEntries(Object.entries(e.limites?.porCategoria ?? {}).flatMap(([k, v]) => (v ? [[k, String(v)]] : []))),
        // Gravado, o fim e a descrição são da pessoa: nada segue sugestão nem rascunho.
        fimSugerido: false,
        campeonatoId: e.partida?.campeonatoId ?? "",
        mandanteId: e.partida?.mandanteId ?? "",
        visitanteId: e.partida?.visitanteId ?? "",
        // Evento gravado antes de 14/12/2026 tem um programa só (EVT-188).
        programasMembrosIds: programasDoEvento(e),
        modalidade: e.modalidade ?? "",
        categoriaId: e.categoria ?? "",
        categoriaEscrito: e.categoriaTexto ?? "",
        tagsEscolhidas: e.tags ?? [],
        nome: e.nome,
        nomeEditado: true,
        local: { id: `local-${e.id}`, nome: e.local, cidade: e.cidade ?? "" },
        inicio: primeira?.inicio ?? e.data.slice(0, 16),
        // fim: fimNoFormulario(primeira?.inicio ?? e.data.slice(0, 16), (e.fim ?? ultimaFim ?? primeira?.fim ?? "").slice(0, 16), varias),
        // formato: e.recorrencia ? "recorrente" : varias ? "sessoes" : (primeira?.inicio ?? e.data).slice(0, 10) === (e.fim ?? ultimaFim ?? primeira?.fim ?? e.data).slice(0, 10) ? "dia" : "continuo",
        // Desde EVT-217 só o futebol é de um dia: nos outros tipos o fim volta com a data dele, mesmo na madrugada seguinte.
        // fim: fimNoFormulario(primeira?.inicio ?? e.data.slice(0, 16), (e.fim ?? ultimaFim ?? primeira?.fim ?? "").slice(0, 16), varias || (e.tipo ?? "show") !== "futebol"),
        // formato: e.recorrencia ? "recorrente" : varias ? "sessoes" : (e.tipo ?? "show") === "futebol" ? "dia" : "continuo",
        // Desde EVT-221 o futebol também tem o fim com a data dele e pode ter sessões.
        fim: fimNoFormulario(primeira?.inicio ?? e.data.slice(0, 16), (e.fim ?? ultimaFim ?? primeira?.fim ?? "").slice(0, 16), true),
        // formato: e.recorrencia ? "recorrente" : varias ? "sessoes" : "continuo",
        // Desde EVT-235 o evento de um horário abre em sessões, com a única no início (vale como o contínuo de antes).
        formato: e.recorrencia ? "recorrente" : "sessoes",
        tipoDefinido: true,
        // sessoesExtras: varias ? sessoes.map((s, i) => ({ id: i + 1, valor: s.inicio.slice(0, 16), fim: s.fim?.slice(11, 16) ?? "" })) : [],
        sessoesExtras: varias
            ? sessoes.map((s, i) => ({ id: i + 1, valor: s.inicio.slice(0, 16), fim: s.fim?.slice(11, 16) ?? "" }))
            : e.recorrencia
              ? []
              : [{ id: 1, valor: (primeira?.inicio ?? e.data).slice(0, 16), fim: "" }],
        moeda: e.moeda ?? "BRL",
        idadeMinima: String(e.idadeMinima ?? 0),
        antesDeIr: e.antesDeIr ?? {},
        descricao: e.vitrine?.descricaoHtml ?? (e.vitrine?.descricao ?? []).map((p) => `<p>${escaparHtml(p)}</p>`).join(""),
        banner: e.capa ? { nome: "Capa atual", url: e.capa } : null,
        recorteBanner: e.capa ? RECORTE_INTEIRO : null,
        bannersExtras: (e.bannersAdicionais ?? []).map((url, i) => ({ imagem: { nome: `Banner ${i + 2} atual`, url }, recorte: RECORTE_INTEIRO })),
        video: e.video?.url ?? "",
        instagram: e.instagram ? `@${e.instagram}` : "",
        entradas: e.entradas ?? [],
        mapaTipo: e.mapa?.tipo ?? "imagem",
        mapaImagem: e.mapa?.tipo === "imagem" && e.mapa.url ? { nome: "Mapa atual", url: e.mapa.url, dataUrl: e.mapa.url } : null,
        mapaId: e.mapa?.tipo === "assentos" ? e.mapa.mapaId : "",
        avancado: e.avancado ?? AVANCADO_PADRAO,
    };
}

/**
 * Grava a edição no banco (EVT-122, EVT-124). As sessões do formulário ocupam as sessões gravadas na
 * ordem: cada uma guarda o id e o catálogo (grupos e ingressos) e só troca horário. Sessão a mais
 * nasce vazia; sessão a menos só sai se não tiver ingresso, senão a gravação para com um aviso.
 */
async function salvarEdicao({
    evento,
    f,
    ordenadas,
    inicioDoEvento,
    fimDoEvento,
    categoriaId,
    tagsDoEvento,
    inicial,
}: {
    evento: EventoDoBanco;
    f: Formulario;
    ordenadas: SessaoExtra[];
    inicioDoEvento: string;
    fimDoEvento: string;
    categoriaId?: string;
    tagsDoEvento?: string[];
    inicial: Formulario;
}) {
    // Recorrente: as sessões saem da regra, que não muda por aqui (REC-14); datas e sessões ficam como estão.
    const recorrente = !!evento.recorrencia;
    // Sessão nova grava só o início (EVT-175); a gravada antes com fim continua com ele.
    const horarios = ordenadas.length ? ordenadas.map((s) => ({ inicio: s.valor, fim: s.fim ? fimDaSessao(s) : undefined })) : [{ inicio: f.inicio, fim: fimEfetivo(f.inicio, f.fim) }];
    const gravadas = [...evento.sessoes].sort((a, b) => a.inicio.localeCompare(b.inicio));
    const sobrando = gravadas.slice(horarios.length);
    if (!recorrente && sobrando.some((s) => s.grupos.some((g) => g.ingressos.length > 0))) {
        toast.error("Não dá para tirar uma sessão que já tem ingressos. Mude o horário dela em vez de removê-la.");
        throw new Error("sessao-com-ingressos");
    }
    const sessoes = horarios.map((h, i) => {
        const atual = gravadas[i];
        return atual ? { ...atual, inicio: h.inicio.slice(0, 16), fim: h.fim?.slice(0, 16) } : { id: `${evento.id}-s${gravadas.length + i + 1}`, inicio: h.inicio.slice(0, 16), fim: h.fim?.slice(0, 16), grupos: [] };
    });
    // Capa só muda se a pessoa trocou a imagem ou o recorte (EVT-81).
    const capaMudou = f.banner?.url !== inicial.banner?.url || JSON.stringify(f.recorteBanner) !== JSON.stringify(inicial.recorteBanner);
    const capa = !capaMudou ? evento.capa : f.banner && f.recorteBanner ? await exportarRecorte(f.banner, f.recorteBanner) : undefined;
    // Banners já gravados (imagem inteira, sem novo recorte) voltam como estão; os outros viram o recorte (EVT-164).
    const gravados = new Set([evento.capa, ...(evento.bannersAdicionais ?? [])]);
    const bannersAdicionais = await Promise.all(
        // Os vídeos da galeria não gravam: o banco do protótipo vive no navegador (EVT-191).
        f.bannersExtras
            .filter((b) => !b.video)
            .map((b) => (gravados.has(b.imagem.url) && JSON.stringify(b.recorte) === JSON.stringify(RECORTE_INTEIRO) ? b.imagem.url : exportarRecorte(b.imagem, b.recorte, SAIDA_DA_GALERIA))),
    );
    await atualizarEvento(evento.id, {
        nome: f.nome.trim(),
        local: f.local!.apelido?.trim() || f.local!.nome,
        cidade: f.local!.cidade || undefined,
        capa,
        bannersAdicionais: bannersAdicionais.length ? bannersAdicionais : undefined,
        video: lerVideo(f.video) ?? undefined,
        instagram: lerInstagram(f.instagram) ?? undefined,
        entradas: entradasParaGravar(f.entradas).length ? entradasParaGravar(f.entradas) : undefined,
        ...(recorrente ? {} : { sessoes, fim: fimDoEvento, data: inicioDoEvento.slice(0, 16) }),
        modalidade: f.tipo === "esportivo" ? (f.modalidade as Modalidade) : undefined,
        categoria: categoriaId,
        subcategoria: comCategoria(f.tipo) ? f.subcategoriaId || undefined : undefined,
        // O código só é gravado onde a pergunta existe: fora de Salvador o campo nem aparece (EVT-202).
        codigoSefaz: localEmSalvador(f.local) ? f.codigoSefaz.trim() || undefined : undefined,
        // As tags da edição são as do campo Tags (EVT-127).
        tags: f.tipo === "show" ? f.tagsEscolhidas : tagsDoEvento,
        quantidadeDeIngressos: comQuantidade(f.tipo) ? { total: Number(f.quantidadeTotal), meias: Number(f.quantidadeMeias) } : evento.quantidadeDeIngressos,
        programaMembrosId: undefined,
        programasMembrosIds: f.tipo !== "futebol" && f.programasMembrosIds.length ? f.programasMembrosIds : undefined,
        limites: comLimite(f.tipo) ? limitesDoFormulario(f) : evento.limites,
        moeda: f.moeda,
        idadeMinima: Number(f.idadeMinima),
        mapa: f.mapaTipo === "assentos" ? { tipo: "assentos", mapaId: f.mapaId } : { tipo: "imagem", url: f.mapaImagem?.dataUrl },
        partida:
            f.tipo === "futebol"
                ? { campeonatoId: f.campeonatoId || undefined, mandanteId: f.mandanteId, visitanteId: f.visitanteId, programasMembrosIds: f.programasMembrosIds.length ? f.programasMembrosIds : undefined }
                : undefined,
        avancado: f.avancado,
        vitrine: { ...evento.vitrine, descricao: paragrafosDoHtml(f.descricao), descricaoHtml: f.descricao },
        antesDeIr: comAntesDeIr(f.tipo) ? f.antesDeIr : evento.antesDeIr,
    });
}

/** Limite por comprador e por tipo de ingresso, como o banco guarda (EVT-178). */
const limitesDoFormulario = (f: Formulario) => ({
    geral: inteiroPositivo(f.limitePorUsuario) ? Number(f.limitePorUsuario) : null,
    porCategoria: Object.fromEntries(Object.entries(f.limitesPorTipo).flatMap(([k, v]) => (v && inteiroPositivo(v) ? [[k, Number(v)]] : []))) as Partial<Record<CategoriaLimite, number | null>>,
});

/** Informações do evento: edita as informações básicas do evento em contexto (EVT-120). */
export function EditarEvento({ cabecalho }: { cabecalho?: ReactNode }) {
    const eventoAtual = useEventoAtual();
    const doc = useDoc("eventos", eventoAtual.id);
    if (!doc) return <BackstageLayout activeSection="informacoes-evento" activeItem="informacoes-gerais">{null}</BackstageLayout>;
    // Trocar de evento remonta o formulário com os dados do outro.
    return <FormularioDeEvento key={doc.id} tipo={doc.tipo ?? "show"} titulo="Informações do evento" evento={doc} cabecalho={cabecalho} />;
}

function FormularioDeEvento({ tipo, titulo, evento, cabecalho }: { tipo: TipoEvento; titulo: string; evento?: EventoDoBanco; cabecalho?: ReactNode }) {
    const navigate = useNavigate();
    const [paramsDaTela, setParams] = useSearchParams();
    const organizacao = useOrganizacaoAtual();
    const opcoes = useOpcoesEvento();
    // Mapas de assentos: os mapas interativos da organização, publicados e não arquivados (MAP-30).
    const mapasDaOrg = useMapasDaOrganizacao().mapas.filter((m) => m.status !== "rascunho").map((m) => ({ id: m.id, label: m.nome, supportingText: `${m.assentos.toLocaleString("pt-BR")} assentos` }));
    const editando = !!evento;
    // Na edição, a base é o evento gravado; depois de salvar, passa a ser o que foi salvo (EVT-123).
    const [inicial, setInicial] = useState<Formulario>(() => (evento ? formularioDoEvento(evento) : { ...INICIAL, tipo }));
    const [f, setF] = useState<Formulario>(inicial);
    const [tentou, setTentou] = useState(false);
    // Tentou continuar com algo faltando na primeira parte (EVT-215): os erros dela aparecem, os da segunda não. Só os
    // dos campos que estavam à vista no clique: as datas que surgem depois de escolher o cartão nascem sem erro.
    const [pendentesNoContinuar, setPendentesNoContinuar] = useState<(keyof Erros)[]>([]);
    const [confirmarSaida, setConfirmarSaida] = useState(false);
    // Para onde a pessoa ia quando a confirmação abriu (link do menu, por exemplo); sem destino, é o Cancelar/voltar.
    const [destinoDaSaida, setDestinoDaSaida] = useState<string | null>(null);
    // Já descartou e está saindo: a proteção não pergunta de novo.
    const saindo = useRef(false);
    // Troca de evento pela shell esperando a confirmação (EVT-149): descartar segue com ela.
    const [trocaPendente, setTrocaPendente] = useState<(() => void) | null>(null);
    // Salvar com vendas pede confirmação do efeito para quem já comprou (EVT-150).
    const [confirmarSalvar, setConfirmarSalvar] = useState(false);
    // Descrição curta ou sem o essencial pede confirmação antes de criar (21/12/2026, pedido do Victor).
    const [confirmarDescricao, setConfirmarDescricao] = useState(false);
    // A prévia do "Antes de ir" como a página do evento mostraria (EVT-223).
    const [verAntesDeIr, setVerAntesDeIr] = useState(false);
    // Mapa de assentos por sessão (21/12/2026, pedido do Victor): o mesmo em todas, de saída, e os setores bloqueados de cada uma.
    const [mesmoMapa, setMesmoMapa] = useState(true);
    const [bloqueiosDoMapa, setBloqueiosDoMapa] = useState<Record<string, string[]>>({});
    const [escolhendoMapa, setEscolhendoMapa] = useState(false);
    /** Reserva de assento valendo em todas as sessões (21/12/2026). Ainda não vai gravada no evento. */
    const [compartilharReservas, setCompartilharReservas] = useState(false);
    /** O dia da semana com o mapa aberto, no evento recorrente com mapa de lugar marcado (21/12/2026). */
    const [mapaDoDia, setMapaDoDia] = useState<number[] | null>(null);
    /** O dia do cronograma com o mapa aberto, no evento em sessões com mapa de lugar marcado (21/12/2026). */
    const [mapaDaData, setMapaDaData] = useState<string | null>(null);
    // Cronograma fechado até a pessoa pedir; com sessões já marcadas, fica aberto (EVT-89).
    const set = <K extends keyof Formulario>(k: K, v: Formulario[K]) => setF((atual) => ({ ...atual, [k]: v }));

    const { t, locale } = useTextos();
    // Vocabulário por tipo (Ingresse Sports: "largada" e "participante"; ver domain-context).
    const voc = vocabularioDe(t, f.tipo);
    const itemDoCronograma = f.tipo === "esportivo" ? "largada" : "sessão";
    // Campeonato digitado e não escolhido da lista (EVT-187): o campo é opcional, mas texto solto não vira opção
    // nem passa em branco; segura a criação como um erro. O programa de membros é seleção de vários, sem texto (EVT-188).
    const [campeonatoSolto, setCampeonatoSolto] = useState(false);
    // "Sobre o evento" (EVT-204, reunião de 16/12): o campo é o editor rico em todo tipo de evento, com o modelo
    // do que se espera desenhado em cinza na caixa vazia. Quem escreve a descrição é o produtor; o aprimorar só
    // melhora o que já está escrito.
    // A etapa do aviso enquanto a descrição é aprimorada (EVT-190); `null` fora dela.
    const [etapaDoRascunho, setEtapaDoRascunho] = useState<string | null>(null);
    const validarTudo = (x: Formulario): Erros => ({
        ...validar(x, editando ? inicial : undefined),
        ...(x.tipo === "futebol" && campeonatoSolto ? { campeonato: "Escolha um campeonato da lista." } : {}),
    });
    // const erros = useMemo(() => (tentou ? validarTudo(f) : {}), [f, tentou, campeonatoSolto]);
    const erros = useMemo(() => {
        if (tentou) return validarTudo(f);
        if (!pendentesNoContinuar.length) return {};
        const todos = validarTudo(f);
        return Object.fromEntries(pendentesNoContinuar.filter((k) => todos[k]).map((k) => [k, todos[k]])) as Erros;
    }, [f, tentou, pendentesNoContinuar, campeonatoSolto]);
    // Show ou festa: as 10 categorias do mapa do Grupo que o banco tem, na ordem dele, com o nome e o ícone do
    // Backstage (EVT-97, EVT-189).
    const todasAsCategorias = useColecao("categorias");
    // As sazonais (21/12/2026, Design Weekly) vêm do catálogo enquanto a coleção não as tem, sempre no fim. Era só
    // `[...doMapa(todasAsCategorias)]`, ordenada e com o nome e o ícone do formulário.
    const opcoesDeCategoria = useMemo<(Opcao & { sazonal?: boolean })[]>(() => {
        const doBanco = doMapa(todasAsCategorias);
        const sazonais = CATEGORIAS.filter((c) => c.sazonal && !doBanco.some((b) => b.id === c.id));
        return [...doBanco, ...sazonais]
            .sort((a, b) => a.ordem - b.ordem)
            .map((c) => {
                const doFormulario = CATEGORIAS_DO_FORMULARIO.find((x) => x.id === c.id);
                return { id: c.id, label: doFormulario?.label ?? c.nome, icon: doFormulario?.icon, sazonal: doFormulario?.sazonal };
            });
    }, [todasAsCategorias]);
    // Subcategoria: "Nenhuma" para voltar atrás e a mesma lista, sem a principal (EVT-172, EVT-189).
    const opcoesDeSubcategoria: Opcao[] = [NENHUMA_SUBCATEGORIA, ...opcoesDeCategoria.filter((c) => c.id !== f.categoriaId)];
    const [maisLimites, setMaisLimites] = useState(() => Object.values(inicial.limitesPorTipo).some(Boolean));
    // O que a pessoa abriu pelo "+" na ficha contínua (EVT-222).
    // Os portões abrem e fecham cada um por si desde 21/12/2026 (pedido do Victor: "não consigo fechar a abertura e
    // fechamento dos portões"). Era um `portoes: false` só, para os dois.
    const [abertos, setAbertos] = useState({ secundaria: false, instagram: false, programa: false, mapa: false, abertura: false, fechamento: false });
    // Remover o mapa do lugar com uma imagem enviada pergunta antes, como o lixo do quadro do mapa (EVT-141).
    const [removendoMapa, setRemovendoMapa] = useState(false);
    const meiasAcimaDoTotal = inteiroPositivo(f.quantidadeTotal) && /^\d+$/.test(f.quantidadeMeias) && Number(f.quantidadeMeias) > Number(f.quantidadeTotal);
    // Trocar o formato leva os dias escolhidos junto: do período para o recorrente e de volta (EVT-171).
    const trocarFormato = (formato: Formulario["formato"]) =>
        setF((a) => {
            if (formato === a.formato) return a;
            if (formato === "recorrente" && a.inicio && !a.periodoInicio) return diasDaRegraMudados({ ...a, formato }, a.inicio.slice(0, 10), (a.fim || a.inicio).slice(0, 10));
            if (a.formato === "recorrente" && a.periodoInicio && !a.inicio) return { ...a, formato, inicio: a.periodoInicio, fim: a.periodoFim || a.periodoInicio };
            return { ...a, formato };
        });
    // A data e a hora de começar já ditas: é o que faz nascer o quadro da primeira sessão.
    // Sem uso desde 20/12/2026, quando a primeira sessão deixou de nascer sozinha. Era:
    // const inicioCompleto = !!f.inicio.slice(0, 10) && /^\d{2}:\d{2}$/.test(f.inicio.slice(11, 16));
    // A primeira sessão é a data e a hora de início do evento, sempre (18/12/2026, pedido do Victor): dito o
    // começo, o cronograma nasce com ela e a pessoa só soma as outras. Entrou em sessões, não volta sozinho:
    // tirar a última sessão é decisão da pessoa, e o efeito não a recria.
    const abrirSessoes = () => setF((a) => ({ ...a, tipoDefinido: true, formato: "sessoes" as const, sessoesExtras: primeiraSessaoDe(a) }));
    /**
     * O "Dividir em sessões" (EVT-217). Marcado, o cronograma abre **sem nenhum horário** (20/12/2026, pedido do
     * Victor: "ao marcar em Dividir em sessões, não crie o primeiro horário automaticamente"): quem cria cada sessão
     * é a pessoa, no "Adicionar horário" do dia. Desmarcado, o evento tem um horário só. As sessões ficam guardadas
     * no formulário enquanto ele está desmarcado (marcar de novo as traz de volta), mas só são gravadas com ele
     * marcado. Antes, marcar criava a primeira sessão no início do evento:
     * `ligado ? { ...a, tipoDefinido: true, formato: "sessoes", sessoesExtras: primeiraSessaoDe(a) } : ...`.
     */
    // Com mais de 8 dias, marcar entra na recorrência; desmarcar a recorrência volta ao período, com as horas de antes
    // (21/12/2026, pedido do Victor). Era só `ligado ? { …, formato: "sessoes" } : { …, formato: "continuo" }`.
    // Sem uso desde EVT-235 (28/12/2026), com o "Dividir em sessões" fora: a lista e a recorrência abrem pelo intervalo.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const alternarSessoes = (ligado: boolean) =>
        setF((a) => {
            if (ligado && a.tipo === "show" && diasDoPeriodo(a.inicio, a.fim) > LIMITE_DO_CRONOGRAMA) {
                // A semana abre com o início e o fim de cima, se ainda é a de fábrica (critique de 21/12/2026). Antes
                // abria sempre das 10:00 às 18:00.
                const [hi, hf] = [a.inicio.slice(11, 16), a.fim.slice(11, 16)];
                const herdar = /^\d{2}:\d{2}$/.test(hi) && /^\d{2}:\d{2}$/.test(hf) && semanaIntocada(a.semana);
                return diasDaRegraMudados(
                    { ...a, tipoDefinido: true, formato: "recorrente" as const, horariosConfigurados: true, semana: herdar ? semanaCom({ inicio: hi, fim: hf }) : a.semana },
                    a.inicio.slice(0, 10),
                    a.fim.slice(0, 10),
                );
            }
            if (!ligado && a.formato === "recorrente")
                return { ...a, formato: "continuo" as const, inicio: `${a.periodoInicio}${a.inicio.slice(10)}`, fim: `${a.periodoFim}${a.fim.slice(10)}` };
            // Ligar traz uma sessão por dia na hora de início (critique de 21/12/2026). Era `{ ...a, tipoDefinido: true, formato: "sessoes" as const }`.
            return ligado ? { ...a, tipoDefinido: true, formato: "sessoes" as const, sessoesExtras: sessoesHerdadas(a) } : { ...a, formato: "continuo" as const };
        });
    // Já em sessões, esticar o fim para mais de 8 dias leva à recorrência; na recorrência, encurtar para 8 ou menos
    // volta ao cronograma. Só na criação: evento recorrente gravado continua recorrente na edição (REC-14).
    // Desde EVT-235 (28/12/2026) é só assim que se entra na recorrência: sem o "Dividir em sessões", todo evento está em
    // sessões, e passar de 8 dias entre o início e o fim já mostra os horários por dia da semana. A semana abre com o início
    // e o fim de cima, se ainda é a de fábrica, como o checkbox fazia (critique de 21/12/2026). Era
    // `setF((a) => diasDaRegraMudados({ ...a, formato: "recorrente" as const, horariosConfigurados: true }, …))`.
    useEffect(() => {
        if (editando || f.tipo !== "show") return;
        // A troca desenha outro campo de datas (sem as horas, ou com elas): o foco que estava nas datas volta para a data
        // do fim, onde a pessoa estava, em vez de se perder (EVT-235, agora que a troca é o caminho de todo evento longo).
        const voltarFoco = () => {
            if (!document.activeElement?.closest("#campo-quando")) return;
            requestAnimationFrame(() =>
                requestAnimationFrame(() => document.querySelectorAll<HTMLInputElement>('#campo-quando input[placeholder="DD/MM/AAAA"]')[1]?.focus({ preventScroll: true })),
            );
        };
        if (f.formato === "sessoes" && diasDoPeriodo(f.inicio, f.fim) > LIMITE_DO_CRONOGRAMA) {
            voltarFoco();
            setF((a) => {
                // A troca acontece quando a data do fim passa de 8 dias, quase sempre antes da hora do fim: sem ela, a
                // semana fecha 4 h depois do início, a sugestão do Fim.
                const hi = a.inicio.slice(11, 16);
                const hf = /^\d{2}:\d{2}$/.test(a.fim.slice(11, 16)) ? a.fim.slice(11, 16) : /^\d{2}:\d{2}$/.test(hi) ? horaFimSugerida(hi, 4) : "";
                const herdar = /^\d{2}:\d{2}$/.test(hi) && /^\d{2}:\d{2}$/.test(hf) && semanaIntocada(a.semana);
                return diasDaRegraMudados(
                    { ...a, formato: "recorrente" as const, horariosConfigurados: true, semana: herdar ? semanaCom({ inicio: hi, fim: hf }) : a.semana },
                    a.inicio.slice(0, 10),
                    a.fim.slice(0, 10),
                );
            });
        } else if (f.formato === "recorrente" && f.periodoInicio && f.periodoFim && diasDoPeriodo(f.periodoInicio, f.periodoFim) <= LIMITE_DO_CRONOGRAMA) {
            voltarFoco();
            // As sessões seguem o intervalo da volta, como no campo de datas: a do início anda com ele, a fora do intervalo
            // sai e, sem nenhuma, a primeira nasce no início (EVT-235). Era só `{ ...a, formato: "sessoes", inicio, fim }`.
            setF((a) => {
                const [inicio, fim] = [`${a.periodoInicio}${a.inicio.slice(10)}`, `${a.periodoFim}${a.fim.slice(10)}`];
                return { ...a, formato: "sessoes" as const, inicio, fim, sessoesExtras: sessoesDoIntervalo(a.sessoesExtras, inicio, fim, a.inicio) };
            });
        }
    }, [editando, f.tipo, f.formato, f.inicio, f.fim, f.periodoInicio, f.periodoFim]);
    // Um rascunho ou uma troca de tipo que traga o formato de antes ("continuo" ou "dia") entra em sessões, com a primeira
    // no início (EVT-235): sem o "Dividir em sessões", não há outro caminho até a lista.
    useEffect(() => {
        if (f.formato === "continuo" || f.formato === "dia") setF((a) => ({ ...a, formato: "sessoes" as const, sessoesExtras: primeiraSessaoDe(a) }));
    }, [f.formato]);
    // O último início com data e hora: apagar a hora para escrever outra passa por um início sem hora, e a sessão que
    // nasceu dele precisa continuar ligada a ele (EVT-235).
    const ultimoInicioComHora = useRef(f.inicio);
    useEffect(() => {
        if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(f.inicio)) ultimoInicioComHora.current = f.inicio;
    }, [f.inicio]);
    /**
     * Escolher o tipo de evento (EVT-213). É ele que diz como o campo de data abre: um dia (uma data e dois
     * horários), um período (início e fim) ou várias datas (o cronograma). Em "várias datas" a primeira sessão é o
     * próprio início, como já era; em "um dia" o fim vai para o mesmo dia do início.
     */
    const escolherTipoDeEvento = (escolhido: TipoDeEvento) => {
        // O tipo também palpita a categoria, a do exemplo do cartão (EVT-213). "Data única" não palpita. O palpite
        // vale enquanto o campo ainda é da máquina (EVT-189): a pessoa escolheu, ninguém mexe mais.
        const sugestao = CATEGORIA_DO_TIPO[escolhido];
        const palpitar = !!sugestao && comCategoria(f.tipo) && (!f.categoriaId || f.categoriaId === sugeridos.current.categorias[0]);
        if (palpitar) sugeridos.current.categorias = [sugestao, ...sugeridos.current.categorias.slice(1)];
        setF((a) => {
            // const b = { ...a, tipoDefinido: true, formato: escolhido, categoriaId: palpitar ? sugestao : a.categoriaId };
            // Saindo da Data única com o fim depois da meia-noite, o fim vira o do dia seguinte (EVT-216): na Data única
            // ele mora no mesmo dia, só com a hora, e no período 22:00 às 03:30 do mesmo dia acabaria antes de começar.
            const fim = a.formato === "dia" && escolhido !== "dia" ? fimEfetivo(a.inicio, a.fim) : a.fim;
            const b = { ...a, fim, tipoDefinido: true, formato: escolhido, categoriaId: palpitar ? sugestao : a.categoriaId };
            if (escolhido === "dia" && a.inicio && a.fim) return { ...b, fim: `${a.inicio.slice(0, 10)}${a.fim.slice(10)}` };
            if (escolhido === "sessoes") return { ...b, sessoesExtras: primeiraSessaoDe(a) };
            return b;
        });
    };
    // Em "várias datas", a primeira sessão era a data e a hora de início do evento, dita de uma vez ou mais tarde.
    // Saiu em 20/12/2026 com o pedido de não criar o primeiro horário sozinho: com ele, o cronograma vazio ganhava
    // a sessão de volta no mesmo instante, e tirar a última era impossível. Era:
    // useEffect(() => {
    //     if (f.formato !== "sessoes" || f.sessoesExtras.length > 0 || !inicioCompleto) return;
    //     setF((a) => ({ ...a, sessoesExtras: primeiraSessaoDe(a) }));
    //     // eslint-disable-next-line react-hooks/exhaustive-deps
    // }, [f.formato, f.tipo, f.sessoesExtras.length, inicioCompleto]);

    // A primeira parte respondida: o nome e o tipo de evento. Sem eles não há como desenhar o resto (EVT-213).
    const parte1Pronta = editando || (!!f.nome.trim() && (f.tipo === "futebol" || f.tipoDefinido));
    /*
     * A parte 2 é o formulário quase inteiro, e desenhá-la de uma vez travava um quadro de 70 ms logo depois do
     * clique no cartão (medido em 20/12/2026). Adiada, o React desenha o cartão escolhido primeiro e a parte 2
     * depois, aos pedaços entre os quadros. Ela nasce depois da dobra, então ninguém vê o atraso (EVT-214).
     */
    // const parte2Visivel = useDeferredValue(parte1Pronta);
    // A primeira parte inteira respondida, datas inclusive: é o que o Continuar exige (EVT-215).
    const parte1Valida = Object.keys(daAbertura(validarTudo(f))).length === 0;
    /*
     * A abertura se recolhe no cartão (EVT-213, mockup do Victor em 18/12/2026). Rolada a primeira dobra, a
     * abertura inteira dá lugar ao resumo no alto da página, a página volta ao topo e o Quando vem logo embaixo
     * do cartão. No topo, rolar para cima (roda, trackpad ou arrastar no celular), ou clicar no cartão, abre a
     * abertura de novo. A troca é feita dentro de `document.startViewTransition` (nativo do navegador): o nome, o
     * título do tipo, o local e os programas têm o mesmo `view-transition-name` nas duas telas, e cada um vai do
     * lugar e do tamanho de lá para os daqui. Sem a API, ou com "reduzir movimento", a troca é de uma vez.
     * Na edição não há abertura para recolher: o evento já respondeu a ela.
     */
    const colunaDaAbertura = useRef<HTMLDivElement>(null);
    const telaRef = useRef<HTMLDivElement>(null);
    const [recolhida, setRecolhida] = useState(false);
    // const mostrarResumo = recolhida && !editando && parte1Pronta;
    const mostrarResumo = EM_DUAS_PARTES && recolhida && !editando && parte1Pronta;
    // A segunda parte só existia depois do Continuar (EVT-215); na edição a tela abria inteira, e desde EVT-220 a
    // criação também.
    // const mostrarParte2 = editando || mostrarResumo;
    const mostrarParte2 = editando || !EM_DUAS_PARTES || mostrarResumo;
    // Os ouvintes de rolagem são montados uma vez só e leem o estado do momento por aqui.
    const estadoDaAbertura = useRef({ recolhida: mostrarResumo, pode: !editando && parte1Pronta, travadaAte: 0, travaLimite: 0 });
    estadoDaAbertura.current.recolhida = mostrarResumo;
    estadoDaAbertura.current.pode = !editando && parte1Pronta;
    /*
     * A troca é um degrau, e não uma rolagem (pedido do Victor: "se eu fizer um scroll forte eu passo pela
     * animação; trava nessa transição"). O gesto que pede a troca não rola a página, e durante a troca a rolagem
     * fica travada: cada giro que chega (a inércia do trackpad continua mandando giros por mais de um segundo)
     * estende a trava um pouco, até o gesto acabar, com um teto para ninguém ficar preso rolando sem parar.
     */
    // Começa a trava de uma troca: o teto conta a partir daqui e não anda mais.
    const travarRolagem = (ms: number) => {
        const estado = estadoDaAbertura.current;
        const agora = performance.now();
        estado.travadaAte = agora + ms;
        estado.travaLimite = agora + ms + TETO_DA_TRAVA;
    };
    const trocarAbertura = (recolher: boolean, depois?: () => void) => {
        const estado = estadoDaAbertura.current;
        if (estado.recolhida === recolher || (recolher && !estado.pode)) return;
        travarRolagem(DURACAO_DA_TROCA + 150);
        const aplicar = () => {
            flushSync(() => setRecolhida(recolher));
            window.scrollTo(0, 0);
            depois?.();
        };
        type Transicao = { ready: Promise<void>; finished: Promise<void>; updateCallbackDone: Promise<void> };
        const doc = document as Document & { startViewTransition?: (atualizar: () => void) => Transicao };
        if (doc.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            // Com a aba em segundo plano o navegador desiste da animação (a troca acontece mesmo assim) e rejeita
            // as promessas dela; sem o catch, isso vira erro no console.
            const t = doc.startViewTransition(aplicar);
            [t.ready, t.finished, t.updateCallbackDone].forEach((p) => p?.catch(() => {}));
        } else aplicar();
    };
    const trocarAberturaRef = useRef(trocarAbertura);
    trocarAberturaRef.current = trocarAbertura;
    /*
     * Desde 20/12/2026 (EVT-215) a rolagem não troca mais de tela: quem troca é o botão Continuar, no fim da
     * primeira parte, e o Editar do cartão. A rolagem que trocava a tela era scrolljacking (NN/g): nada dizia que
     * rolar avançava, o Espaço num botão focado disparava a troca e o foco caía no corpo da página. O degrau pela
     * rolagem, pelo arrastar e pelas teclas fica aqui, comentado, enquanto a decisão não fecha.
     */
    // useEffect(() => {
    //     const tela = telaRef.current;
    //     if (!tela) return;
    //     const estado = estadoDaAbertura.current;
    //     let pedido = 0;
    //     const travada = () => {
    //         const agora = performance.now();
    //         return agora < estado.travadaAte && agora < estado.travaLimite;
    //     };
    //     // A abertura terminou na tela: o fim dela já está à vista, e descer daqui é pedir a parte 2. Em tela baixa,
    //     // onde ela não cabe, a página rola por ela normalmente até o fim aparecer.
    //     const noFimDaAbertura = () => {
    //         const coluna = colunaDaAbertura.current;
    //         return !!coluna && coluna.getBoundingClientRect().bottom <= window.innerHeight + 1;
    //     };
    //     // Giro dentro de lista, calendário ou janela é deles, não da página.
    //     const eDeOutroLugar = (alvo: EventTarget | null) =>
    //         alvo instanceof Element && !!alvo.closest('[role="listbox"], [role="dialog"], [role="menu"], [role="grid"], [data-placement]');
    //     const pedir = (recolher: boolean, e: Event) => {
    //         e.preventDefault();
    //         trocarAberturaRef.current(recolher);
    //     };
    //     const medir = () => {
    //         pedido = 0;
    //         const coluna = colunaDaAbertura.current;
    //         if (!coluna || estado.recolhida) return;
    //         // Onde a abertura começa na página: ela vai dali até a dobra, e o resto só começa depois dela.
    //         tela.style.setProperty("--abertura-topo", `${Math.round(coluna.getBoundingClientRect().top + window.scrollY)}px`);
    //         // Rede de segurança para o que não é giro (a barra de rolagem arrastada, um "ir para" do navegador):
    //         // passou da dobra, recolhe.
    //         if (estado.pode && !travada() && coluna.getBoundingClientRect().bottom < window.innerHeight - MARGEM_PARA_RECOLHER) trocarAberturaRef.current(true);
    //     };
    //     const aoRolar = () => {
    //         if (!pedido) pedido = requestAnimationFrame(medir);
    //     };
    //     const aoGirar = (e: WheelEvent) => {
    //         if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || eDeOutroLugar(e.target)) return;
    //         // Em troca, ou ainda com a inércia do gesto que a pediu: o giro morre aqui e a trava se estende.
    //         if (travada()) {
    //             e.preventDefault();
    //             // Mais um giro da mesma inércia: a trava espera ele passar, sem mexer no teto.
    //             estado.travadaAte = Math.max(estado.travadaAte, performance.now() + 160);
    //             return;
    //         }
    //         if (!estado.recolhida && estado.pode && e.deltaY > 0 && noFimDaAbertura()) pedir(true, e);
    //         else if (estado.recolhida && e.deltaY < 0 && window.scrollY <= 0) pedir(false, e);
    //     };
    //     let toqueAnterior: number | null = null;
    //     const aoTocar = (e: TouchEvent) => {
    //         toqueAnterior = e.touches[0]?.clientY ?? null;
    //     };
    //     const aoArrastar = (e: TouchEvent) => {
    //         const y = e.touches[0]?.clientY;
    //         if (toqueAnterior === null || y === undefined || eDeOutroLugar(e.target)) return;
    //         const passo = toqueAnterior - y; // positivo: o dedo sobe, a página desceria
    //         if (travada()) {
    //             e.preventDefault();
    //             return;
    //         }
    //         if (Math.abs(passo) < 12) return;
    //         toqueAnterior = y;
    //         if (!estado.recolhida && estado.pode && passo > 0 && noFimDaAbertura()) pedir(true, e);
    //         else if (estado.recolhida && passo < 0 && window.scrollY <= 0) pedir(false, e);
    //     };
    //     // Teclado: as teclas que rolam a página fazem o mesmo degrau, fora de campo de digitar.
    //     const aoTeclar = (e: KeyboardEvent) => {
    //         const alvo = e.target as HTMLElement | null;
    //         if (alvo?.closest('input, textarea, select, [contenteditable="true"], [role="combobox"], [role="listbox"], [role="dialog"], [role="grid"]')) return;
    //         const desce = e.key === "PageDown" || e.key === "ArrowDown" || (e.key === " " && !e.shiftKey);
    //         const sobe = e.key === "PageUp" || e.key === "ArrowUp" || e.key === "Home" || (e.key === " " && e.shiftKey);
    //         if (!desce && !sobe) return;
    //         if (travada()) {
    //             e.preventDefault();
    //             return;
    //         }
    //         if (!estado.recolhida && estado.pode && desce && noFimDaAbertura()) pedir(true, e);
    //         else if (estado.recolhida && sobe && window.scrollY <= 0) pedir(false, e);
    //     };
    //     medir();
    //     window.addEventListener("scroll", aoRolar, { passive: true });
    //     window.addEventListener("resize", aoRolar);
    //     window.addEventListener("wheel", aoGirar, { passive: false });
    //     window.addEventListener("touchstart", aoTocar, { passive: true });
    //     window.addEventListener("touchmove", aoArrastar, { passive: false });
    //     window.addEventListener("keydown", aoTeclar);
    //     return () => {
    //         if (pedido) cancelAnimationFrame(pedido);
    //         window.removeEventListener("scroll", aoRolar);
    //         window.removeEventListener("resize", aoRolar);
    //         window.removeEventListener("wheel", aoGirar);
    //         window.removeEventListener("touchstart", aoTocar);
    //         window.removeEventListener("touchmove", aoArrastar);
    //         window.removeEventListener("keydown", aoTeclar);
    //     };
    // }, []);

    // A primeira versão do mesmo dia, substituída pelo cartão do mockup: o título grudava no alto e encolhia com
    // a rolagem até uma faixa fixa no topo. Fica comentada enquanto a decisão não fecha.
    // // Clicar na faixa volta para a abertura, como rolar até o topo faria.
    // const voltarAoTopo = () =>
    //     window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    // // A primeira parte respondida: o nome e o tipo de evento. Sem eles não há como desenhar o resto (EVT-213).
    // const parte1Pronta = editando || (!!f.nome.trim() && (f.tipo === "futebol" || f.tipoDefinido));
    // /*
    //  * O título voando para a faixa do topo (EVT-213), no jeito do título grande do iOS: a rolagem é que anima. O
    //  * nome é grudento; `--abertura-p` vai de 0, com ele no lugar dele, a 1, quando ele chega à altura da faixa. No
    //  * caminho ele diminui de 48 para 16 px e desliza para dentro dela; ao chegar, o nome da própria faixa assume
    //  * e as outras informações entram uma depois da outra. A variável é escrita direto no nó, sem passar pelo
    //  * React, para a conta não custar um render por quadro; só o "a faixa já responde ao clique" é estado.
    //  */
    // const marcoDoNome = useRef<HTMLDivElement>(null);
    // const colunaDaAbertura = useRef<HTMLDivElement>(null);
    // const telaRef = useRef<HTMLDivElement>(null);
    // const [aberturaFora, setAberturaFora] = useState(false);
    // useEffect(() => {
    //     const marco = marcoDoNome.current;
    //     const tela = telaRef.current;
    //     if (!marco || !tela) return;
    //     let pedido = 0;
    //     const menosMovimento = window.matchMedia("(prefers-reduced-motion: reduce)");
    //     const medir = () => {
    //         pedido = 0;
    //         const topo = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--bs-header-offset")) || 0;
    //         // Onde a abertura começa na página: ela vai dali até a dobra, e o resto só começa depois dela.
    //         const coluna = colunaDaAbertura.current;
    //         if (coluna) tela.style.setProperty("--abertura-topo", `${Math.round(coluna.getBoundingClientRect().top + window.scrollY)}px`);
    //         // O marco fica onde o nome estaria sem grudar. Do lugar dele na página até a altura da faixa é o caminho.
    //         const caminho = Math.max(PASSAGEM_MINIMA, marco.getBoundingClientRect().top + window.scrollY - (topo + TOPO_DO_NOME));
    //         const bruto = Math.min(1, Math.max(0, window.scrollY / caminho));
    //         // Quem pede menos movimento troca de uma vez, sem a passagem contínua.
    //         const p = menosMovimento.matches ? (bruto > 0.5 ? 1 : 0) : bruto;
    //         tela.style.setProperty("--abertura-p", p.toFixed(3));
    //         setAberturaFora((antes) => (p > (antes ? 0.35 : 0.65) ? true : false));
    //     };
    //     const aoRolar = () => {
    //         if (!pedido) pedido = requestAnimationFrame(medir);
    //     };
    //     medir();
    //     window.addEventListener("scroll", aoRolar, { passive: true });
    //     window.addEventListener("resize", aoRolar);
    //     return () => {
    //         if (pedido) cancelAnimationFrame(pedido);
    //         window.removeEventListener("scroll", aoRolar);
    //         window.removeEventListener("resize", aoRolar);
    //     };
    //     // Sem `bannerNaColuna` aqui: ela é declarada depois, e ler antes quebra a tela (TDZ). A virada de largura
    //     // já chega pelo "resize".
    // }, [parte1Pronta]);

    // A caixa das sessões não nasce aberta (18/12/2026, reunião com o Wander: "eu não colocaria de cara
    // porque a maioria dos eventos não tem sessões; eu deixaria um acionável aí para poder falar
    // 'adicionar sessões', e viria com isso daí após o clique; toma muito espaço da tela e talvez eu nem
    // precise dela"). Quem divide em sessões sabe que divide. Era um efeito que abria sozinho assim que o
    // início ficava completo:
    // useEffect(() => {
    //     if (editando || f.tipo === "futebol" || f.formato === "sessoes" || !inicioCompleto) return;
    //     abrirSessoes();
    // }, [editando, f.tipo, f.formato, inicioCompleto]);

    const descricaoEmTexto = useMemo(() => paragrafosDoHtml(f.descricao).join("\n\n"), [f.descricao]);
    // Categoria, subcategoria, gênero e o que o público vai viver se preenchem sozinhos a partir do nome e do
    // banner, como no Backstage (EVT-189). A leitura é a do show ou festa (EVT-97), sem campo aberto.
    const tags = useTagsDoEvento({
        ativo: f.tipo === "show",
        texto: "",
        nome: f.nome,
        // A descrição que o produtor escreveu (EVT-204): entra na próxima leitura, junto com o nome e a capa.
        descricao: descricaoEmTexto,
        banner: f.banner,
        recorte: f.recorteBanner,
        semTextoAberto: true,
    });
    // O nome espera a pessoa parar de digitar (0,9 s) e só lê com 3 letras ou mais: "Fe" não é evento nenhum
    // ainda. O banner não espera: o hook lê assim que ele muda. O texto vai pela ref do hook.
    const lerTagsRef = useRef(tags.ler);
    lerTagsRef.current = tags.ler;
    useEffect(() => {
        if (f.tipo !== "show" || f.nome.trim().length < 3) return;
        const espera = window.setTimeout(() => void lerTagsRef.current(), 900);
        return () => window.clearTimeout(espera);
    }, [f.tipo, f.nome]);
    // O que a leitura escreveu da última vez, por campo. Enquanto a tela mostra isso, o campo ainda é dela e
    // pode receber um palpite melhor; a pessoa mexeu, o campo é da pessoa e não recebe mais nada (EVT-189).
    const sugeridos = useRef({ categorias: [] as string[], genero: [] as string[], vivido: [] as string[] });
    const ehGenero = (id: string) => TAG_POR_ID.get(id)?.grupo === "genero";
    const generoNaTela = f.tagsEscolhidas.filter(ehGenero);
    const vividoNaTela = f.tagsEscolhidas.filter((id) => !ehGenero(id));
    // Enquanto a descrição é escrita, os campos que ainda são da leitura também esperam: a resposta pode mudá-los (EVT-196).
    const lendo = tags.estado.status === "lendo" || etapaDoRascunho !== null;
    // Quais campos vão mudar com a leitura em curso: campo que a pessoa mexeu não espera nada.
    const esperando = {
        categoria: lendo && (!f.categoriaId || f.categoriaId === sugeridos.current.categorias[0]),
        subcategoria: lendo && (!f.subcategoriaId || f.subcategoriaId === sugeridos.current.categorias[1]),
        genero: lendo && (generoNaTela.length === 0 || mesmoConjunto(generoNaTela, sugeridos.current.genero)),
        vivido: lendo && (vividoNaTela.length === 0 || mesmoConjunto(vividoNaTela, sugeridos.current.vivido)),
    };
    // O que os dois campos de tags do show ou festa dividem: a lista de escolhidas é uma só (EVT-180).
    const propsDasTags = {
        escolhidas: f.tagsEscolhidas,
        // Sazonais só na janela da data do evento (CAT-18); a categoria não filtra, como no Backstage (EVT-189).
        datas: { inicio: (ehRecorrente(f) ? f.periodoInicio : f.inicio) || undefined, fim: (ehRecorrente(f) ? f.periodoFim : f.fim) || undefined },
        onMudar: (tagsEscolhidas: string[]) => setF((a) => ({ ...a, tagsEscolhidas, tagsAutomaticas: a.tagsAutomaticas.filter((id) => tagsEscolhidas.includes(id)) })),
    };
    // Sugestão para os campos que a leitura preenche, venha ela da leitura das tags (EVT-97) ou do rascunho do
    // Claude (EVT-194): a regra de quem é dono de cada campo mora aqui só. Cada campo é julgado por conta própria.
    // A categoria principal e a subcategoria são duas posições; o gênero e o que o público vai viver, dois campos.
    // Grupo que a sugestão cobre e não preenche fica vazio, se o campo ainda for dela: o palpite de um nome velho
    // não sobrevive ao nome novo. Grupo que ela não cobre (`undefined`) fica como está. Devolve o formulário com
    // a sugestão aplicada.
    const fRef = useRef(f);
    fRef.current = f;
    const aplicarSugestao = (s: { categorias?: string[]; tags?: string[] }): Formulario => {
        const a = fRef.current;
        const meus = sugeridos.current;
        let { categoriaId, subcategoriaId, tagsEscolhidas } = a;
        if (s.categorias) {
            const naTela = [a.categoriaId, a.subcategoriaId];
            const categorias: string[] = [];
            for (const id of [0, 1].map((i) => (!naTela[i] || naTela[i] === meus.categorias[i] ? s.categorias![i] : naTela[i]))) if (id && !categorias.includes(id)) categorias.push(id);
            meus.categorias = categorias;
            categoriaId = categorias[0] ?? "";
            subcategoriaId = categorias[1] ?? "";
        }
        if (s.tags) {
            const genero = a.tagsEscolhidas.filter(ehGenero);
            const vivido = a.tagsEscolhidas.filter((id) => !ehGenero(id));
            const leva = (naTela: string[], deles: string[]) => naTela.length === 0 || mesmoConjunto(naTela, deles);
            tagsEscolhidas = [
                ...(leva(genero, meus.genero) ? (meus.genero = s.tags.filter(ehGenero)) : genero),
                ...(leva(vivido, meus.vivido) ? (meus.vivido = s.tags.filter((id) => !ehGenero(id))) : vivido),
            ];
        }
        const tagsAutomaticas = [...meus.genero, ...meus.vivido];
        setF((x) => ({ ...x, categoriaId, subcategoriaId, tagsEscolhidas, tagsAutomaticas }));
        return { ...a, categoriaId, subcategoriaId, tagsEscolhidas, tagsAutomaticas };
    };
    // A leitura das tags chegou: ela cobre os quatro campos.
    useEffect(() => {
        if (tags.estado.status !== "pronto") return;
        const resultado = tags.estado.resultado;
        aplicarSugestao({
            categorias: resultado.categoriasSugeridas ?? (resultado.categoriaSugerida ? [resultado.categoriaSugerida] : []),
            // Só tags que valem na data do evento (CAT-18); a categoria não filtra, como no Backstage.
            tags: tagsValidas(resultado.tags, propsDasTags.datas)
                .map((t) => t.id)
                .filter((id) => !TAGS_SO_DE_ESPORTE.has(id)),
        });
    }, [tags.estado]);
    const [criando, setCriando] = useState(false);
    // Recorrente: o painel de horários com a prévia da semana (REC-18).
    // O painel de horários: aberto pelo botão ou por um dia do calendário do resumo (abre nesse dia).
    const [horariosAbertos, setHorariosAbertos] = useState<{ dia?: string } | null>(null);
    const ruins = useMemo(() => (tentou ? sessoesInvalidas(f) : new Set<number>()), [f, tentou]);
    const times = opcoes.dados?.times ?? [];
    const nomeDoTime = (id: string) => times.find((t) => t.id === id)?.label;
    // Na criação, só trocar o tipo não conta como preenchido: o tipo veio do menu e não há o que perder (EVT-163).
    const preenchido = JSON.stringify(editando ? f : { ...f, tipo: inicial.tipo }) !== JSON.stringify(inicial);

    // EVT-163: o tipo é o primeiro campo da criação e se troca sem perder o que é comum. Os campos que só
    // existem num tipo ficam guardados no formulário (voltar ao tipo os traz de volta) e só o que vale para o
    // tipo escolhido é gravado. A URL acompanha (`?tipo=`), sem entrar no histórico.
    const trocarTipo = (para: TipoEvento) => {
        if (editando || para === f.tipo) return;
        setF((a) => {
            let b: Formulario = { ...a, tipo: para };
            // Recorrente é formato só do show ou festa: os dias voltam para um período.
            if (para !== "show" && a.formato === "recorrente") b = { ...b, formato: "continuo", inicio: a.inicio || a.periodoInicio, fim: a.fim || a.periodoFim };
            // Futebol é um dia só (EVT-174): fica o primeiro dia, com os horários que já havia.
            // Desde EVT-221 o futebol tem o mesmo horário dos outros tipos, e trocar de tipo não mexe nas datas. Era:
            // if (para === "futebol") b = { ...b, formato: "dia", fim: b.inicio && b.fim ? `${b.inicio.slice(0, 10)}${b.fim.slice(10)}` : b.fim };
            // // Saindo do futebol, o fim ganha a data dele (EVT-217): a madrugada vira o dia seguinte escrito.
            // else if (a.tipo === "futebol") b = { ...b, formato: "continuo", fim: fimEfetivo(b.inicio, b.fim) };
            // Um rascunho que ainda está no dia só do futebol de antes ganha a data do fim.
            if (b.formato === "dia") b = { ...b, formato: "continuo", fim: fimEfetivo(b.inicio, b.fim) };
            return b;
        });
        setParams({ tipo: para }, { replace: true });
    };
    // Tipo trocado pela URL (outro item do menu "Criar evento") segue o mesmo caminho, sem remontar.
    useEffect(() => {
        if (!editando && tipo !== f.tipo) trocarTipo(tipo);
    }, [tipo]);
    const tituloDaTela = editando ? titulo : (tipoDeEvento(f.tipo)?.titulo ?? titulo);
    // Próximo obrigatório que falta, na ordem em que aparece na tela (EVT-93). Calculado sempre, sem esperar o clique em Criar.
    const pendencias = validarTudo(f);
    // A ordem da tela (EVT-93, CEV-41): nome ou times, quando, local, sobre o evento, venda.
    // O programa de membros fica com os times no futebol e no fim da Venda nos outros tipos.
    const ORDEM: (keyof Erros)[] = [
        "nome", "mandante", "visitante", "campeonato", "modalidade", "local", "tipoDeEvento",
        "inicio", "fim", "sessoes", "recorrencia",
        "categoria", "descricao", "instagram", "antesDeIr", "quantidade", "meias", "limite", "mapa",
    ];
    const campoPendente = ORDEM.find((k) => pendencias[k]);
    const proximaPendencia = campoPendente
        ? {
              campo: campoPendente,
              // Futebol sem nenhum time: uma instrução só, como no Backstage real.
              texto: f.tipo === "futebol" && !f.mandanteId && !f.visitanteId && campoPendente === "mandante" ? "Escolha os times da partida." : pendencias[campoPendente]!,
          }
        : null;
    const irParaCampo = (campo: keyof Erros) => {
        const alvo: Partial<Record<keyof Erros, string>> = {
            nome: "nome-do-evento",
            mandante: "campo-mandante",
            visitante: "campo-visitante",
            campeonato: "campo-campeonato",
            categoria: "campo-categoria",
            tipoDeEvento: "campo-tipo-de-evento",
            inicio: "campo-quando",
            fim: "campo-quando",
            local: "campo-local",
            descricao: "campo-sobre",
            instagram: "campo-instagram",
            antesDeIr: "campo-antes-de-ir",
            // As sessões abriam a segunda parte desde EVT-215; desde 20/12/2026 ficam embaixo do Início e do Fim.
            sessoes: "campo-sessoes",
            recorrencia: "campo-quando",
            quantidade: "campo-quantidade",
            meias: "campo-meias",
            limite: "campo-limite",
        };
        // Campo da abertura com ela recolhida no cartão: abre antes de ir até ele (EVT-213).
        // const naAbertura: (keyof Erros)[] = ["nome", "mandante", "visitante", "campeonato", "modalidade", "local", "tipoDeEvento"];
        // As datas moram na primeira parte desde EVT-215.
        if (CAMPOS_DA_ABERTURA.includes(campo) && estadoDaAbertura.current.recolhida) {
            travarRolagem(600);
            flushSync(() => setRecolhida(false));
            setParams((p) => {
                const q = new URLSearchParams(p);
                q.delete("etapa");
                return q;
            }, { replace: true });
        }
        // No "Antes de ir", vai para a primeira resposta errada, onde quer que ela more (Quando, idade ou a seção).
        // Era a primeira sem resposta, com `faltamResponder`, enquanto todas eram obrigatórias.
        const primeiraSemResposta = campo === "antesDeIr" ? incompletas(f.antesDeIr, { idadeMinima: f.idadeMinima })[0] : undefined;
        const el = primeiraSemResposta ? document.getElementById(`pergunta-${primeiraSemResposta.id}`) : alvo[campo] ? document.getElementById(alvo[campo]!) : null;
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        (el?.matches("input, textarea, button") ? el : el?.querySelector<HTMLElement>("input, textarea, button"))?.focus({ preventScroll: true });
    };
    const transicao = useTransicao();

    /*
     * As duas partes são etapas de verdade (EVT-215): a segunda tem a sua entrada no histórico (`?etapa=2`), então o
     * voltar do navegador volta para a primeira, sem perder nada, e o avançar leva de novo à segunda. A URL é quem
     * manda; a troca de tela (com a animação de EVT-213 e EVT-214) acompanha a URL.
     */
    const etapaNaUrl = paramsDaTela.get("etapa") === "2";
    const parte2Ref = useRef<HTMLDivElement>(null);
    // Depois da troca, o foco vai para onde a pessoa continua: o começo da segunda parte ou o primeiro campo da
    // primeira. Sem isso o elemento focado sumia e o foco caía no corpo da página (critique de 20/12/2026).
    const focarDepoisDaTroca = (recolher: boolean) => () =>
        requestAnimationFrame(() => {
            if (recolher) return parte2Ref.current?.focus({ preventScroll: true });
            const primeiro = f.tipo === "futebol" ? document.getElementById("campo-mandante") : campoDoNome.current;
            (primeiro?.matches("input, textarea") ? primeiro : primeiro?.querySelector<HTMLElement>("input, textarea"))?.focus({ preventScroll: true });
        });
    useEffect(() => {
        if (editando) return;
        // Uma página só (EVT-220): um endereço antigo com `?etapa=2` perde a etapa e abre a página inteira.
        // Recarregou na segunda parte com a primeira em branco: volta para a primeira.
        if (etapaNaUrl && (!EM_DUAS_PARTES || !parte1Valida)) {
            setParams((p) => {
                const q = new URLSearchParams(p);
                q.delete("etapa");
                return q;
            }, { replace: true });
            return;
        }
        if (etapaNaUrl !== estadoDaAbertura.current.recolhida) trocarAbertura(etapaNaUrl, focarDepoisDaTroca(etapaNaUrl));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [etapaNaUrl]);
    /**
     * O Continuar (EVT-215): sempre habilitado. Com algo faltando na primeira parte, os erros dela aparecem e a
     * página vai até o primeiro; com tudo dito, a segunda parte entra.
     */
    const continuar = () => {
        const pendentes = daAbertura(validarTudo(f));
        // As datas só contam depois de escolhido o cartão que as desenha (no futebol, sempre).
        // const aVista = (k: keyof Erros) => !["inicio", "fim", "recorrencia"].includes(k) || f.tipo === "futebol" || f.tipoDefinido;
        // O Quando está sempre à vista desde EVT-217.
        const aVista = (k: keyof Erros) => !!k;
        const faltando = ORDEM.filter((k) => pendentes[k] && aVista(k));
        if (faltando.length) {
            setPendentesNoContinuar(faltando);
            irParaCampo(faltando[0]);
            return;
        }
        // A primeira sessão é o início do evento (EVT-98). Quem a criava era o "Dividir em sessões", no clique; sem
        // ele, o Continuar faz isso ao abrir a caixa das sessões, se ela ainda estiver vazia.
        if (f.formato === "sessoes" && f.sessoesExtras.length === 0) setF((a) => ({ ...a, sessoesExtras: primeiraSessaoDe(a) }));
        setParams((p) => {
            const q = new URLSearchParams(p);
            q.set("etapa", "2");
            return q;
        });
    };
    // O Editar do cartão: volta para a primeira parte, com uma entrada nova no histórico, como um link.
    const editarAbertura = () =>
        setParams((p) => {
            const q = new URLSearchParams(p);
            q.delete("etapa");
            return q;
        });
    // O botão diz o que vem depois (NN/g, wizards: rótulo descritivo, em vez de um "Próximo" genérico).
    // As sessões ficam na primeira parte desde 20/12/2026, então o que vem é sempre a descrição e a venda. Era:
    // f.tipo !== "futebol" && f.formato === "sessoes" ? (f.tipo === "esportivo" ? "Continuar para as largadas" : "Continuar para as sessões") : "Continuar para descrição e venda"
    const rotuloDoContinuar = "Continuar para descrição e venda";

    /**
     * O cursor está dentro do nome?
     *
     * Enquanto está, o campo vazio é alguém no meio de trocar o nome, e não um pedido de volta ao confronto:
     * reescrever ali apagaria o que a pessoa ainda nem terminou de digitar. Ela apagava "Palmeiras x Flamengo",
     * o confronto devolvia na mesma tecla e o que ela escrevia saía grudado no fim ("Palmeiras x FlamengoCamarote").
     * A composição volta quando ela sai deixando o campo vazio — por isso isto é estado, e não ref: a saída tem
     * de refazer a conta (reunião de 16/12 com a Viviane, EVT-200).
     */
    const [nomeFocado, setNomeFocado] = useState(false);
    /** O último nome que o confronto escreveu, para saber se o que está no campo ainda é dele. */
    const nomeComposto = useRef<string | null>(null);

    // EVT-200: no futebol o nome chega escrito pelo confronto ("Mandante x Visitante" e, com campeonato,
    // "Mandante x Visitante - Campeonato"), mas é um campo de digitar como o dos outros tipos: o mesmo confronto
    // pode ser o jogo, o feminino dele e o estacionamento, e a partir do instante em que alguém escreve ali o
    // confronto para de reescrever. Na edição, só recompõe se a pessoa trocar time ou campeonato.
    const campeonatos = opcoes.dados?.campeonatos ?? [];
    useEffect(() => {
        if (f.tipo !== "futebol") return;
        if (editando && f.mandanteId === inicial.mandanteId && f.visitanteId === inicial.visitanteId && f.campeonatoId === inicial.campeonatoId) return;
        const m = nomeDoTime(f.mandanteId);
        const v = nomeDoTime(f.visitanteId);
        // Com um time só não há confronto, e o nome que já estava fica: apagá-lo enquanto o outro time é
        // escolhido seria piscar o título por nada.
        if (!m || !v) return;
        const c = campeonatos.find((x) => x.id === f.campeonatoId)?.label;
        const nome = formatar(c ? t.nomeComCampeonato : t.sugestaoDeNome, { mandante: m, visitante: v, campeonato: c ?? "" });
        if (nome === f.nome) {
            nomeComposto.current = nome;
            return;
        }
        const atual = f.nome.trim();
        // Apagar tudo com o cursor ainda no campo é o começo de outro nome.
        if (!atual && nomeFocado) return;
        // Um nome que não é o que a composição deixou ali foi escrito por alguém: trocar de time muda o
        // confronto, não o nome do evento.
        if (atual && atual !== nomeComposto.current) return;
        nomeComposto.current = nome;
        set("nome", nome);
    }, [f.tipo, f.mandanteId, f.visitanteId, f.campeonatoId, f.nome, nomeFocado, times.length, campeonatos.length]);

    // Futebol: o nome já chega do confronto, então o cursor começa no time mandante, assim que a lista carrega (EVT-87).
    const focouNoMandante = useRef(false);
    useEffect(() => {
        if (editando || f.tipo !== "futebol" || opcoes.status !== "pronto" || focouNoMandante.current) return;
        focouNoMandante.current = true;
        requestAnimationFrame(() => document.querySelector<HTMLInputElement>("#campo-mandante input")?.focus());
    }, [opcoes.status, f.tipo]);

    // EVT-204 (reunião de 16/12): a ferramenta não escreve descrição do nada. Com texto escrito, o aprimorar
    // melhora o que está ali, cruzando com a capa e com o resto do formulário (EVT-194); as etapas contam o que
    // está sendo lido (EVT-190) e o texto novo entra revelado. O editor do DS não segue o conteúdo de fora:
    // cada texto novo remonta o editor.
    const [versaoDoRascunho, setVersaoDoRascunho] = useState(0);
    // Na IA grátis (EVT-243), o modelo da descrição não classifica: o texto que entrou (ou o que voltou) vai para a
    // leitura do embedding, que sugere categoria, gênero e o que o público vai viver pela regra de dono de cada campo.
    useEffect(() => {
        if (LE_IMAGENS || versaoDoRascunho === 0 || f.tipo !== "show") return;
        void lerTagsRef.current();
    }, [versaoDoRascunho]);
    // O último texto que saiu daqui e o que havia antes dele: um diz se o que está na tela ainda é nosso, o outro
    // é o caminho de volta.
    const ultimoRascunho = useRef<string | null>(null);
    const antesDoRascunho = useRef<string | null>(null);
    // Aprimorado agora, ainda sem mexida da pessoa: a linha de baixo diz de onde o texto veio.
    const [textoGerado, setTextoGerado] = useState(false);
    // O aprimorar não deu em nada: o texto continua o dela, e a tela tem de dizer por que nada mudou.
    const [aprimorarFalhou, setAprimorarFalhou] = useState(false);
    // A descrição começa por uma escolha, gerar ou escrever (21/12/2026, pedido do Victor: "melhorar a descrição para
    // ter duas ações, uma onde gera automaticamente com as melhores práticas para o evento ser recomendado por IAs e tirar
    // dúvidas dos clientes e outro para o proprio usuário escrever"). Com texto, a escolha já foi feita.
    const [escolhaDaDescricao, setEscolhaDaDescricao] = useState<"escolher" | "escrever">("escolher");
    // De onde veio o texto que está na tela, enquanto ninguém mexeu nele: decide o "de novo" do botão e o desfazer.
    const [modoDoTexto, setModoDoTexto] = useState<"gerar" | "aprimorar" | null>(null);
    // O gerar sem a IA (sem ponte, erro, demora): o texto saiu só dos campos, e a linha de baixo diz isso.
    const [textoMontado, setTextoMontado] = useState(false);
    // Gerar precisa do assunto: sem nome e local, o texto seria sobre nada (ou inventaria).
    const motivoSemGerar = !f.nome.trim() || !f.local ? "Preencha o nome e o local do evento para gerar." : undefined;
    // O que o Claude pode marcar: gênero, ocasião, sazonal da janela da data e comodidade, sem as de jogo.
    const marcacoesDoEvento = useMemo(
        () =>
            TAGS.filter((t) => ["genero", "ocasiao", "sazonal", "comodidade"].includes(t.grupo) && !TAGS_SO_DE_ESPORTE.has(t.id))
                .filter((t) => tagsValidas([{ id: t.id }], propsDasTags.datas).length > 0)
                .map((t) => ({ id: t.id, nome: t.nome })),
        [propsDasTags.datas.inicio, propsDasTags.datas.fim],
    );
    const rotuloDaCategoria = (id: string) => opcoesDeCategoria.find((c) => c.id === id)?.label;
    const pedidoDoRascunho = useRef<AbortController | null>(null);
    useEffect(() => () => pedidoDoRascunho.current?.abort(), []);
    const rodadaDoRascunho = useRef(0);
    /** O texto novo entra no lugar do dela, guardando o caminho de volta. */
    const entrarNoEditor = (html: string, antes: string) => {
        antesDoRascunho.current = antes;
        ultimoRascunho.current = html;
        setF((a) => ({ ...a, descricao: html }));
        setVersaoDoRascunho((n) => n + 1);
        setTextoGerado(true);
    };
    /**
     * "Aprimorar descrição": melhora o que já está escrito. Sem texto não há o que aprimorar, e o botão fica
     * desabilitado dizendo isso. O texto do produtor é o ponto de partida, e aprimorar o que já foi aprimorado
     * parte do texto aprimorado: é o que ela está lendo, e é sobre ele que ela clicou de novo.
     */
    // "Gerar com a IA" (21/12/2026) passa pelo mesmo caminho, sem texto dela e com o modo "gerar": o pedido escreve do
    // zero, com as perguntas frequentes, e sem a IA o texto sai dos campos (data/descricao-gerada.ts). Era
    // `const aprimorarDescricao = async () => {`, só com o aprimorar.
    const escreverComIa = async (modo: "gerar" | "aprimorar") => {
        const texto = modo === "gerar" ? "" : descricaoEmTexto.trim();
        if ((modo === "aprimorar" && !texto) || (modo === "gerar" && motivoSemGerar) || etapaDoRascunho) return;
        setEscolhaDaDescricao("escrever");
        const rodada = ++rodadaDoRascunho.current;
        const valendo = () => rodada === rodadaDoRascunho.current;
        pedidoDoRascunho.current?.abort();
        const pedido = new AbortController();
        pedidoDoRascunho.current = pedido;
        setAprimorarFalhou(false);
        const x = fRef.current;
        // O que estava escrito quando o aprimorar começou: é o caminho de volta, e é o que diz se a pessoa
        // escreveu no meio do caminho.
        const comecouCom = x.descricao;
        // O Claude começa a ler antes das etapas aparecerem: elas contam o que está sendo feito, não fazem a
        // espera durar. `undefined` é "ainda não respondeu"; `null`, "não vai responder" (sem ponte, erro, 2 min).
        let resposta: RascunhoDoModelo | null | undefined;
        void (async () => {
            const cartaz = x.banner && x.recorteBanner ? await exportarRecorte(x.banner, x.recorteBanner).catch(() => undefined) : undefined;
            const campos = camposDoRascunho(x, rotuloDaCategoria(x.categoriaId), texto, x.subcategoriaId ? rotuloDaCategoria(x.subcategoriaId) : undefined);
            return pedirRascunhoAoModelo({ campos, cartaz, marcacoes: marcacoesDoEvento, categorias: opcoesDeCategoria.map((c) => c.id), modo }, pedido.signal);
        })().then(
            (r) => (resposta = r),
            () => (resposta = null),
        );
        // Na IA grátis o cartaz não é lido (EVT-243): a etapa dele não aparece.
        const etapas = (modo === "gerar" ? ETAPAS_DE_GERAR : ETAPAS_DO_RASCUNHO).filter((e) => !e.comBanner || (x.banner && LE_IMAGENS));
        const volta = Math.max(0, etapas.findIndex((e) => e.texto === VOLTA_DO_RASCUNHO));
        for (let i = 0; ; i++) {
            if (!valendo()) return;
            const etapa = etapas[i < etapas.length ? i : volta + ((i - etapas.length) % (etapas.length - volta))];
            setEtapaDoRascunho(etapa.texto);
            await esperar(etapa.ms);
            if (resposta === undefined) continue;
            // Sem resposta do modelo não vem texto novo, e seguir mostrando etapas seria teatro: o fim desta
            // etapa já conta o que houve. No gerar vem, montado dos campos: a sequência vai até o fim.
            if (resposta === null && modo === "aprimorar") break;
            // Com texto a caminho, a sequência vai até o fim: ela explica o texto que vai entrar.
            if (i >= etapas.length - 1) break;
        }
        if (!valendo()) return;
        // Sem modelo (fora do ar, sem ponte, demora), o texto na tela continua o dela, intacto: montar um texto
        // a partir dos campos é escrever a descrição, e isso não é mais o que este campo faz (EVT-204).
        if (!resposta && modo === "aprimorar") {
            setEtapaDoRascunho(null);
            setAprimorarFalhou(true);
            return;
        }
        setEtapaDoRascunho(RASCUNHO_PRONTO);
        await esperar(modo === "gerar" ? PRONTO_DO_GERAR_MS : 900);
        if (!valendo()) return;
        setEtapaDoRascunho(null);
        // Escreveu enquanto o modelo lia? Então o texto na tela é dela, e um texto que chega atrasado por cima
        // disso apaga trabalho feito.
        if (fRef.current.descricao !== comecouCom) return;
        entrarNoEditor(resposta?.html ?? montarDescricaoGerada(dadosDaDescricao(fRef.current)), comecouCom);
        setModoDoTexto(modo);
        setTextoMontado(!resposta);
        // A resposta também classifica, a partir do texto dela e da capa, pela regra de dono de cada campo
        // (EVT-189): campo mexido à mão não muda. Grupo que veio vazio não mexe no campo. Só no show ou festa,
        // onde esses campos existem na tela. Na IA grátis (EVT-243) a resposta vem sem nada disso: quem classifica é o
        // embedding, com o texto novo.
        if (resposta && fRef.current.tipo === "show")
            aplicarSugestao({
                categorias: resposta.categorias.length ? resposta.categorias : undefined,
                tags: resposta.tags.length ? resposta.tags : undefined,
            });
    };
    /**
     * "Voltar ao que escrevi": substituir o texto da pessoa é o gesto mais destrutivo deste campo, e ele acontece
     * a pedido dela — mas "a pedido" não é "sem arrependimento". Enquanto o texto na tela for o que saiu daqui,
     * voltar devolve as palavras dela intactas.
     */
    const voltarAoQueEscrevi = () => {
        const antes = antesDoRascunho.current;
        if (antes === null) return;
        antesDoRascunho.current = null;
        ultimoRascunho.current = null;
        setF((a) => ({ ...a, descricao: antes }));
        setVersaoDoRascunho((n) => n + 1);
        setTextoGerado(false);
        setModoDoTexto(null);
        setTextoMontado(false);
        // Desfazer um texto gerado do zero volta para a escolha.
        if (!textoCorrido(antes).trim()) setEscolhaDaDescricao("escolher");
    };

    // EVT-64: com algo preenchido, sair pede confirmação. Na edição, "Descartar alterações" volta ao gravado (EVT-123).
    const sair = () => {
        setDestinoDaSaida(null);
        setTrocaPendente(null);
        if (preenchido) setConfirmarSaida(true);
        else if (!editando) navigate("/backstage/eventos");
    };
    const descartar = () => {
        setConfirmarSaida(false);
        if (trocaPendente) {
            // Troca de evento: o formulário remonta com o outro evento (EVT-149).
            const seguir = trocaPendente;
            setTrocaPendente(null);
            seguir();
        } else if (destinoDaSaida) {
            // Saída por um link (menu, rail): descarta e segue para onde a pessoa ia (EVT-138).
            saindo.current = true;
            navigate(destinoDaSaida);
        } else if (editando) {
            setF(inicial);
            setTentou(false);
        } else navigate("/backstage/eventos");
    };

    // EVT-138: o que foi preenchido também fica protegido fora do Cancelar. Links da tela (rail da organização,
    // menu do evento, gaveta do celular) pedem a mesma confirmação; recarregar ou fechar a aba, o aviso do navegador.
    const preenchidoRef = useRef(preenchido);
    preenchidoRef.current = preenchido;
    useEffect(() => {
        const aoClicar = (e: MouseEvent) => {
            if (!preenchidoRef.current || saindo.current || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            const link = (e.target as Element | null)?.closest?.("a[href]");
            if (!(link instanceof HTMLAnchorElement) || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
            const url = new URL(link.href, window.location.href);
            if (url.origin !== window.location.origin) return;
            const destino = `${url.pathname}${url.search}${url.hash}`;
            if (destino === `${window.location.pathname}${window.location.search}`) return;
            e.preventDefault();
            e.stopPropagation();
            setTrocaPendente(null);
            setDestinoDaSaida(destino);
            setConfirmarSaida(true);
        };
        const aoDescarregar = (e: BeforeUnloadEvent) => {
            if (!preenchidoRef.current || saindo.current) return;
            e.preventDefault();
            e.returnValue = "";
        };
        // Captura: chega antes do Link do router, que navegaria no próprio clique.
        document.addEventListener("click", aoClicar, true);
        window.addEventListener("beforeunload", aoDescarregar);
        return () => {
            document.removeEventListener("click", aoClicar, true);
            window.removeEventListener("beforeunload", aoDescarregar);
        };
    }, []);

    // EVT-149: trocar de evento pela shell (rail, barra do celular) com alteração pergunta antes, como os links.
    // Antes, o formulário remontava com o outro evento e as alterações sumiam sem aviso.
    useEffect(() => {
        if (!editando) return;
        return protegerTrocaDeEvento((seguir) => {
            if (!preenchidoRef.current) return false;
            setDestinoDaSaida(null);
            setTrocaPendente(() => seguir);
            setConfirmarSaida(true);
            return true;
        });
    }, [editando]);

    // EVT-150: evento com vendas avisa o efeito de mudar nome, data, local ou moeda para quem já comprou.
    const vendidos = useMemo(() => {
        const v = evento ? vendasDoEvento(evento.id) : null;
        return v ? v.sessoes.reduce((t, s) => t + s.vendas.ingresse + s.vendas.bilheteria + s.vendas.cortesia, 0) : 0;
    }, [evento?.id]);
    const nomeMudou = editando && f.nome.trim() !== inicial.nome.trim();
    const efeitosParaQuemComprou = !editando || vendidos === 0
        ? []
        : [
              nomeMudou && "O link de compra muda com o nome, e o link já divulgado para de funcionar.",
              (f.inicio !== inicial.inicio || f.fim !== inicial.fim || JSON.stringify(f.sessoesExtras) !== JSON.stringify(inicial.sessoesExtras)) &&
                  "A data e o horário mudam para quem já tem ingresso.",
              f.local?.nome !== inicial.local?.nome && "O local muda para quem já tem ingresso.",
              f.moeda !== inicial.moeda && "A moeda muda para as próximas vendas.",
          ].filter((e): e is string => !!e);
    const textoDeVendidos = vendidos === 1 ? "1 ingresso já foi vendido" : `${vendidos.toLocaleString("pt-BR")} ingressos já foram vendidos`;

    // Banner: sem limite de tamanho (o que vai para o evento é o recorte em 1080 × 1350, EVT-81). O recorte se faz no modal do DS.
    const bannerNaColuna = useBannerNaColuna();
    // Altura do nome (EVT-186): o navegador cresce o campo sozinho com `field-sizing: content`; onde ele não sabe
    // (Safari e Firefox), a altura acompanha o texto e a largura da tela.
    const campoDoNome = useRef<HTMLTextAreaElement>(null);
    useLayoutEffect(() => {
        const el = campoDoNome.current;
        if (!el || CSS.supports("field-sizing", "content")) return;
        const ajustar = () => {
            el.style.height = "auto";
            el.style.height = `${el.scrollHeight}px`;
        };
        ajustar();
        window.addEventListener("resize", ajustar);
        return () => window.removeEventListener("resize", ajustar);
    }, [f.nome, f.tipo]);
    // Prévia da página do evento no site (21/12/2026, pedido do Victor: "um olho ao lado do link para o usuário ver como
    // fica a página do evento dele no site"). O formulário vira um evento em rascunho, como o criar faria, mas só no
    // navegador: a página do site o lê pela ponte (data/eventos.ts `gravarPreviaDoEvento`). Tolera o formulário pela
    // metade, porque a prévia serve justamente enquanto ele é preenchido.
    const [previaAberta, setPreviaAberta] = useState(false);
    const [versaoDaPrevia, setVersaoDaPrevia] = useState(0);
    const [dadosDaPrevia, setDadosDaPrevia] = useState<DadosDaPagina | null>(null);
    // Desde 22/12/2026 a prévia é a página da main do awa-discovery-web, desenhada aqui com o formulário
    // (components/pagina-do-evento.tsx): a capa recortada, as sessões, a descrição e as Regras de entrada vão direto,
    // sem passar pelo navegador. O caminho de antes, pela ponte do novo site, fica comentado logo abaixo.
    const abrirPrevia = async () => {
        const x = fRef.current;
        let sessoesDaPagina: SessaoDaPagina[] = [];
        let fimDaPagina: string | undefined;
        try {
            if (ehRecorrente(x)) {
                sessoesDaPagina = todasAsSessoes("previa", regraDoFormulario(x)).map((s) => ({ inicio: s.inicio, fim: s.fim }));
                fimDaPagina = sessoesDaPagina.at(-1)?.fim;
            } else if (emSessoes(x) && x.sessoesExtras.length) {
                sessoesDaPagina = [...x.sessoesExtras].sort((a, b) => a.valor.localeCompare(b.valor)).map((s) => ({ inicio: s.valor }));
                fimDaPagina = x.fim || undefined;
            } else if (x.inicio) {
                fimDaPagina = x.fim ? fimEfetivo(x.inicio, x.fim) : undefined;
                sessoesDaPagina = [{ inicio: x.inicio, fim: fimDaPagina }];
            }
        } catch {
            // Datas pela metade: a página mostra o que der.
        }
        const capaDaPagina = x.banner && x.recorteBanner ? await exportarRecorte(x.banner, x.recorteBanner).catch(() => undefined) : undefined;
        const comQtd = comQuantidade(x.tipo);
        setDadosDaPrevia({
            nome: x.nome.trim() || "Nome do evento",
            capa: capaDaPagina,
            altDaCapa: x.altBanner,
            local: x.local ? x.local.apelido?.trim() || x.local.nome : "",
            cidade: x.local?.cidade,
            sessoes: sessoesDaPagina,
            fim: fimDaPagina,
            descricaoHtml: x.descricao || undefined,
            idadeMinima: x.idadeMinima,
            regras: comAntesDeIr(x.tipo) ? itensDaPagina(x.antesDeIr, { idadeMinima: x.idadeMinima || "0", inicio: x.inicio.slice(11, 16) || undefined }) : [],
            meiaEntrada: comQtd && Number(x.quantidadeMeias) > 0,
            ingressos: !comQtd ? null : x.quantidadeTotal.trim() ? { total: Number(x.quantidadeTotal) || 0, meias: Number(x.quantidadeMeias) || 0 } : "nao-informado",
            categorias:
                x.tipo === "futebol"
                    ? ["Futebol"]
                    : x.tipo === "show"
                      ? [x.categoriaId, x.subcategoriaId].map((id) => (id ? rotuloDaCategoria(id) : undefined)).filter((c): c is string => !!c)
                      : ["Esportes"],
        });
        setVersaoDaPrevia(Date.now());
        setPreviaAberta(true);
    };
    // A prévia pela ponte do novo site (21/12/2026 a 22/12/2026):
    /* const abrirPreviaNoNovoSite = async () => {
        const x = fRef.current;
        let inicio = x.inicio;
        let sessoes: string[] | undefined;
        let fimDasSessoes: Record<string, string> | undefined;
        try {
            if (ehRecorrente(x)) inicio = pontasDaAgenda(regraDoFormulario(x)).inicio;
            else if (emSessoes(x) && x.sessoesExtras.length) {
                sessoes = [...x.sessoesExtras].sort((a, b) => a.valor.localeCompare(b.valor)).map((s) => s.valor);
                inicio = sessoes[0];
            } else if (x.inicio) {
                sessoes = [x.inicio];
                if (x.fim) fimDasSessoes = { [x.inicio]: fimEfetivo(x.inicio, x.fim) };
            }
        } catch {
            // Datas pela metade: a página mostra o que der.
        }
        const iso = (v: string) => (v && !Number.isNaN(new Date(v).getTime()) ? new Date(v).toISOString() : "");
        const capa = x.banner && x.recorteBanner ? await exportarRecorte(x.banner, x.recorteBanner).catch(() => undefined) : undefined;
        const gravou = gravarPreviaDoEvento({
            nome: x.nome.trim() || "Nome do evento",
            // Sem data, a página fica sem o "Quando", em vez de mostrar hoje como se fosse a data do evento.
            data: iso(inicio),
            sessoes: sessoes?.map(iso).filter(Boolean),
            fimDasSessoes,
            local: x.local ? x.local.apelido?.trim() || x.local.nome : "",
            cidade: x.local?.cidade,
            produtor: organizacao?.nome ?? "",
            descricao: paragrafosDoHtml(x.descricao).join("\n\n") || undefined,
            capa,
            extras: {
                tipo: x.tipo,
                instagram: lerInstagram(x.instagram) ?? undefined,
                categoria: comCategoria(x.tipo) ? x.categoriaId || undefined : categoriaDoEvento({ tipo: x.tipo }),
                subcategoria: comCategoria(x.tipo) ? x.subcategoriaId || undefined : undefined,
                tags: x.tipo === "show" ? x.tagsEscolhidas : undefined,
                idadeMinima: x.idadeMinima ? Number(x.idadeMinima) : undefined,
                ...(x.descricao ? { vitrine: { descricao: paragrafosDoHtml(x.descricao), descricaoHtml: x.descricao } } : {}),
                antesDeIr: comAntesDeIr(x.tipo) ? x.antesDeIr : undefined,
            },
        });
        if (!gravou) {
            toast.error("Não deu para montar a prévia neste navegador.");
            return;
        }
        setVersaoDaPrevia(Date.now());
        setPreviaAberta(true);
    }; */
    // Endereço da página (CEV-07): ingresse.com/<categoria>/<apelido>, assim que há nome e categoria. No futebol a
    // categoria é "futebol"; no show ou festa, a categoria principal. O esportivo ainda não tem (segue como estava).
    const categoriaDoEndereco = f.tipo === "futebol" ? "futebol" : f.tipo === "show" ? opcoesDeCategoria.find((c) => c.id === f.categoriaId)?.label : undefined;
    const enderecoDaPagina = f.nome.trim() && categoriaDoEndereco ? `ingresse.com/${emSlug(categoriaDoEndereco)}/${emSlug(f.nome)}` : undefined;
    // A capa fica em `banner` e `recorteBanner` (a leitura das tags olha para ela); a galeria, em `bannersExtras` (EVT-191).
    const propsDoBanner = {
        // A descrição da capa mora em `altBanner`: sem ela aqui, a leitura da imagem chegava e se perdia na volta.
        capa: f.banner && f.recorteBanner ? { imagem: f.banner, recorte: f.recorteBanner, alt: f.altBanner } : null,
        onCapa: (capa: BannerDoEvento | null) =>
            setF((a) => ({ ...a, banner: capa?.imagem ?? null, recorteBanner: capa?.recorte ?? null, altBanner: capa?.alt })),
        galeria: f.bannersExtras,
        onGaleria: (galeria: BannerDoEvento[]) => setF((a) => ({ ...a, bannersExtras: galeria })),
        endereco: enderecoDaPagina,
        onPrevia: () => void abrirPrevia(),
        validar: (file: File) => {
            if (!TIPOS_DE_IMAGEM.includes(file.type)) {
                toast.error(`Escolha uma imagem ${FORMATOS_DE_IMAGEM} para o banner.`);
                return false;
            }
            // O quadro vazio promete "até 10 MB": o mesmo teto das fotos da galeria, e agora ele é verdade.
            if (file.size > MAXIMO_DA_FOTO_MB * 1024 * 1024) {
                toast.error(`${file.name} passou do tamanho máximo.`);
                return false;
            }
            return true;
        },
    };

    const criar = async (efeitoConfirmado = false, descricaoConfirmada = false) => {
        setTentou(true);
        const e = validarTudo(f);
        if (Object.keys(e).length > 0) {
            // Sem toast: os campos marcados e a instrução da barra já dizem o que falta (EVT-60, EVT-93).
            requestAnimationFrame(() => document.querySelector<HTMLElement>("[data-erro]")?.scrollIntoView({ behavior: "smooth", block: "center" }));
            return;
        }
        // Com vendas, mudar nome, data, local ou moeda pede confirmação do efeito (EVT-150).
        if (evento && !efeitoConfirmado && efeitosParaQuemComprou.length > 0) {
            setConfirmarSalvar(true);
            return;
        }
        // Na criação, descrição curta ou que não responde o essencial para quem vai ao evento pedia confirmação: dá para
        // voltar e completar ou criar assim mesmo (21/12/2026, pedido do Victor, com o documento "Descrição eventos").
        // Saiu no mesmo dia, com o "Antes de ir" (EVT-223): o essencial virou perguntas obrigatórias, e o aviso com
        // "Criar assim mesmo" se fecha com um clique (o Fran: "se deixarmos livre, ele não vai preencher"; no Chrome,
        // 70% passam por aviso de um clique, Google, "Alice in Warningland"). Era:
        // if (!evento && !descricaoConfirmada) {
        //     const { curta, faltando } = faltasDaDescricao(descricaoEmTexto);
        //     if (curta || faltando.length > 0) {
        //         setConfirmarDescricao(true);
        //         return;
        //     }
        // }
        void descricaoConfirmada;
        setConfirmarDescricao(false);
        setConfirmarSalvar(false);
        setCriando(true);
        // As tags são as do campo Tags (EVT-127). Na criação, a leitura ainda roda para guardar o vetor do
        // evento (registro para recalibrar as tags); ela não muda o que vai gravado.
        const leitura = f.tipo === "show" && !evento ? await tags.garantir() : null;
        // Futebol e esportivo nascem com a categoria deles; show ou festa vale a do dropdown.
        const categoriaId = comCategoria(f.tipo) ? f.categoriaId : categoriaDoEvento({ tipo: f.tipo });
        // Em sessões, o evento começa na primeira e termina no fim da última; direto, uma sessão só, no início (EVT-89, EVT-98).
        const ordenadas = emSessoes(f) ? [...f.sessoesExtras].sort((a, b) => a.valor.localeCompare(b.valor)) : [];
        const inicioDoEvento = ordenadas[0]?.valor ?? f.inicio;
        const fimDoEvento = ordenadas.length ? fimDoCronograma(ordenadas) : fimEfetivo(f.inicio, f.fim);
        const tagsDoEvento = f.tipo === "show" ? f.tagsEscolhidas : undefined;

        if (evento) {
            try {
                await salvarEdicao({ evento, f, ordenadas, inicioDoEvento, fimDoEvento, categoriaId, tagsDoEvento, inicial });
                setTentou(false);
                setInicial(f);
                toast.success("Informações do evento salvas.");
            } catch {
                /* o aviso já saiu (sessão com ingressos); o formulário fica como está para a pessoa ajustar */
            } finally {
                setCriando(false);
            }
            return;
        }
        // Recorrente (REC-15): grava a regra, o modelo vazio e a tarefa que gera as sessões em segundo plano.
        // O evento começa na primeira sessão da agenda e termina no fim da última.
        const regra = regraDoFormulario(f);
        const pontas = ehRecorrente(f) ? pontasDaAgenda(regra) : null;
        const totalDeSessoes = pontas ? contarSessoes(regra) : 0;
        const recorrencia = pontas
            ? {
                  ...regra,
                  modelo: [],
                  ajustes: {},
                  tarefas: [
                      novaTarefa(
                          "gerar-sessoes",
                          totalDeSessoes,
                          `${totalDeSessoes.toLocaleString("pt-BR")} sessões geradas, de ${formatarDiaLongo(regra.inicio)} a ${formatarDiaLongo(regra.fim)}. Agora crie o modelo de ingressos.`,
                      ),
                  ],
              }
            : undefined;
        const novo = criarEvento({
            nome: f.nome.trim(),
            data: new Date(pontas?.inicio ?? inicioDoEvento).toISOString(),
            sessoes: pontas ? undefined : (ordenadas.length ? ordenadas.map((s) => s.valor) : [f.inicio]).map((v) => new Date(v).toISOString()),
            // Um período grava o fim da sessão ("das 22:00 às 04:00", ITM-81); a sessão do cronograma grava só o início (EVT-175).
            fimDasSessoes: pontas ? undefined : ordenadas.length ? undefined : { [f.inicio]: fimEfetivo(f.inicio, f.fim) },
            // O nome que a pessoa deu ao local é o que fica gravado (EVT-179).
            local: f.local!.apelido?.trim() || f.local!.nome,
            cidade: f.local!.cidade,
            produtor: organizacao?.nome ?? "",
            // Texto puro em parágrafos para quem só lê `vitrine.descricao`; o rich text vai junto (EVT-86).
            descricao: paragrafosDoHtml(f.descricao).join("\n\n") || undefined,
            // A capa é o recorte, não a imagem enviada (EVT-81).
            capa: f.banner && f.recorteBanner ? await exportarRecorte(f.banner, f.recorteBanner) : undefined,
            extras: {
                tipo: f.tipo,
                // Os outros banners, recortados como o principal, na ordem (EVT-164).
                // Só as fotos: os vídeos da galeria não gravam no banco do protótipo (EVT-191).
                bannersAdicionais: f.bannersExtras.some((b) => !b.video)
                    ? await Promise.all(f.bannersExtras.filter((b) => !b.video).map((b) => exportarRecorte(b.imagem, b.recorte, SAIDA_DA_GALERIA)))
                    : undefined,
                video: lerVideo(f.video) ?? undefined,
                instagram: lerInstagram(f.instagram) ?? undefined,
                entradas: entradasParaGravar(f.entradas).length ? entradasParaGravar(f.entradas) : undefined,
                modalidade: f.tipo === "esportivo" ? (f.modalidade as Modalidade) : undefined,
                categoria: categoriaId,
                subcategoria: comCategoria(f.tipo) ? f.subcategoriaId || undefined : undefined,
        // O código só é gravado onde a pergunta existe: fora de Salvador o campo nem aparece (EVT-202).
        codigoSefaz: localEmSalvador(f.local) ? f.codigoSefaz.trim() || undefined : undefined,
                tags: tagsDoEvento,
                quantidadeDeIngressos: comQuantidade(f.tipo) ? { total: Number(f.quantidadeTotal), meias: Number(f.quantidadeMeias) } : undefined,
                programasMembrosIds: f.tipo !== "futebol" && f.programasMembrosIds.length ? f.programasMembrosIds : undefined,
                fim: pontas?.fim ?? fimDoEvento,
                recorrencia,
                moeda: f.moeda,
                // Limite por comprador na criação (EVT-178); o esportivo segue nascendo ilimitado (EVT-57).
                limites: comLimite(f.tipo) ? limitesDoFormulario(f) : { geral: null, porCategoria: {} },
                idadeMinima: Number(f.idadeMinima),
                mapa: f.mapaTipo === "assentos" ? { tipo: "assentos", mapaId: f.mapaId } : { tipo: "imagem", url: f.mapaImagem?.dataUrl },
                partida:
                    f.tipo === "futebol"
                        ? { campeonatoId: f.campeonatoId || undefined, mandanteId: f.mandanteId, visitanteId: f.visitanteId, programasMembrosIds: f.programasMembrosIds.length ? f.programasMembrosIds : undefined }
                        : undefined,
                avancado: f.avancado,
                ...(f.descricao ? { vitrine: { descricao: paragrafosDoHtml(f.descricao), descricaoHtml: f.descricao } } : {}),
                antesDeIr: comAntesDeIr(f.tipo) ? f.antesDeIr : undefined,
            },
        });
        // A criação fica guardada (texto, banner, vetor) para recalibrar as tags com eventos reais.
        if (f.tipo === "show")
            void registrarCriacao(
                { eventoId: novo.id, produtora: organizacao?.nome ?? "", nome: f.nome.trim(), texto: "", descricao: descricaoEmTexto, bannerDescricao: tags.bannerDescricao ?? undefined, categoriaId, tags: tagsDoEvento ?? [] },
                leitura?.vetor ?? null,
            );
        // Sem toast: quem anuncia o evento criado é o holofote do guia de configuração, que só toca aqui (EVT-10, GDC-14).
        prepararGuiaDoEventoNovo(novo.id);
        navigate("/backstage/catalogo/ingressos");
    };

    // Recorrente: o problema da regra, para marcar o campo de dias quando é o período (REC-16).
    const erroDaRegra = ehRecorrente(f) ? erroDoFormulario(f) : null;

    // Instagram do evento, opcional (EVT-168): embaixo do banner no desktop; no fim de "Sobre o evento" abaixo dele.
    // Na ficha contínua (EVT-222) o rótulo é o da linha, e o campo fica na largura de um @perfil.
    const campoDoInstagram = (naFicha: boolean) => (
        <div id="campo-instagram" data-erro={erros.instagram ? "" : undefined} className={naFicha ? "sm:max-w-sm" : undefined}>
            <Input
                label={naFicha ? undefined : "Instagram do evento (Opcional)"}
                aria-label={naFicha ? "Instagram do evento" : undefined}
                icon={AtSign}
                autoComplete="off"
                value={f.instagram}
                onChange={(v) => set("instagram", v)}
                placeholder="@perfil ou link do Instagram"
                isInvalid={!!erros.instagram}
                hint={erros.instagram ?? (lerInstagram(f.instagram) ? `@${lerInstagram(f.instagram)}. A página do evento no site convida a seguir esse perfil.` : undefined)}
            />
        </div>
    );
    const campoInstagram = campoDoInstagram(false);

    const carregando = opcoes.status === "carregando";
    const listaVazia = carregando ? "Carregando…" : "Selecione";
    // Listas da organização aceitam opção nova digitada (EVT-132).
    // Placeholder das listas da organização enquanto carregam; carregadas, cada campo diz o que buscar.
    const listaDaOrganizacao = "Carregando…";
    // Programa de membros: vem do back-end, seleção de vários como no Backstage local (EVT-188). No futebol fica
    // com os times; nos outros, na Venda. O campo diz a escolha: o nome de um, ou quantos.
    const programas = opcoes.dados?.programasMembros ?? [];
    const textoDosProgramas = carregando
        ? listaDaOrganizacao
        : f.programasMembrosIds.length === 0
          ? "Selecione um ou mais"
          : f.programasMembrosIds.length === 1
            ? (programas.find((p) => p.id === f.programasMembrosIds[0])?.label ?? f.programasMembrosIds[0])
            : `${f.programasMembrosIds.length} selecionados`;
    const campoProgramaDeMembros = (
        <div id="campo-programa" style={f.programasMembrosIds.length ? { viewTransitionName: "abertura-programa" } : undefined}>
            <MultiSelect
                label="Programa de membros (Opcional)"
                tooltip="Ao selecioná-los, os planos de cada programa poderão ser usados para configurar a visibilidade dos ingressos."
                placeholder={textoDosProgramas}
                items={programas.map((p) => ({ id: p.id, label: p.label }))}
                selectedKeys={new Set(f.programasMembrosIds)}
                onSelectionChange={(chaves) =>
                    set("programasMembrosIds", chaves === "all" ? programas.map((p) => p.id) : programas.map((p) => p.id).filter((id) => chaves.has(id)))
                }
                showFooter={false}
                showSearch={programas.length > 7}
                emptyStateTitle="Nenhum provedor de membros disponível"
                selectedCountFormatter={() => textoDosProgramas}
                isDisabled={carregando}
            >
                {/* Caixa de marcar à esquerda de cada programa (18/12/2026, pedido do Victor), como no relatório de
                    pedidos: a lista diz o que está marcado sem a pessoa precisar ler o campo de cima. */}
                {(item) => <MultiSelect.Item id={item.id} label={item.label} selectionIndicator="checkbox" selectionIndicatorAlign="left" />}
            </MultiSelect>
        </div>
    );

    // A escolha no lugar da caixa: sem texto, sem escolha feita e sem a IA escrevendo (21/12/2026).
    const escolhendoDescricao = escolhaDaDescricao === "escolher" && !descricaoEmTexto.trim() && !etapaDoRascunho;
    // A descrição com o aprimorar embaixo, no cartão (EVT-204) ou na linha da ficha (EVT-222), onde o rótulo é o da linha.
    const campoDescricao = (naFicha: boolean) => (
            <div id="campo-sobre" className="flex flex-col gap-1.5" data-erro={erros.descricao ? "" : undefined}>
                {/* O editor fica sempre na tela, e sem texto e sem escolha feita as duas ações vêm por cima dele, com a caixa
                    recuada como no gerar (22/12/2026, pedido do Victor: "para não ter mudança visual"). De 21/12/2026 até
                    aqui, as duas ações moravam no lugar da caixa e trocavam com ela:
                <Surgir visivel={escolhendoDescricao} troca>
                    {escolhendoDescricao && (
                    <EscolhaDaDescricao
                        onGerar={() => void escreverComIa("gerar")}
                        onEscrever={() => { setEscolhaDaDescricao("escrever"); (o foco no editor) }}
                        motivoSemGerar={motivoSemGerar}
                        erro={erros.descricao}
                    />
                    )}
                </Surgir>
                    e o editor vinha dentro de `<Surgir visivel={!escolhendoDescricao} troca>{!escolhendoDescricao && (…)}`. */}
                <DescricaoRica
                    key={versaoDoRascunho}
                    // Na ficha, o nome do editor é o rótulo da linha, "Descrição" (critique de 20/12/2026, WCAG 2.5.3):
                    // quem fala com o computador diz o que vê. Fora dela, a pergunta continua sendo o rótulo.
                    label={naFicha ? "Descrição" : "Como você descreveria seu evento?"}
                    descreverImagem={descreverImagem}
                ocultarLabel={naFicha}
                    valor={f.descricao}
                    onChange={(html) => {
                        setF((a) => ({ ...a, descricao: html }));
                        // O editor avisa ao montar de novo, com o mesmo texto normalizado: só mexida de verdade apaga a dica.
                        if (textoCorrido(html) !== textoCorrido(ultimoRascunho.current ?? "")) setTextoGerado(false);
                        // Texto novo é outro assunto: o aviso de que o aprimorar falhou não fica pendurado nele.
                        if (aprimorarFalhou) setAprimorarFalhou(false);
                    }}
                    // O modelo cinza fica escondido enquanto os cartões estão na caixa (22/12/2026): nítido atrás deles, só
                    // pedaços dele apareciam nas frestas. Volta quando a pessoa escolhe escrever. Era `<ModeloDaDescricao tipo={f.tipo} />`.
                    modelo={
                        <div className={cx("transition-opacity duration-300 ease-out", escolhendoDescricao && "opacity-0")}>
                            <ModeloDaDescricao tipo={f.tipo} />
                        </div>
                    }
                    erro={erros.descricao}
                    // Recuada também enquanto as duas ações estão por cima (22/12/2026): o modelo cinza não disputa com elas.
                    ocupado={!!etapaDoRascunho || escolhendoDescricao}
                    // Com os cartões, a caixa atrás fica nítida, sem desfoque nem esmaecimento (22/12/2026, pedido do
                    // Victor: "quando tiver os cards, tire o blur e esmaecimento"); só o gerar escrevendo recua. Era
                    // recuada também com os cartões (o `ocupado` sozinho).
                    recuar={!!etapaDoRascunho}
                    sobreACaixa={
                        <>
                            {/* Cartões desde 22/12/2026 (pedido do Victor: "aparência mais de card bem bonito e com efeito,
                                levando as pessoas a clicarem na geração automática"). Eram os `BotoesDaDescricao`, com as mesmas props. */}
                            <CartoesDaDescricao
                                visivel={escolhendoDescricao}
                                // Sem nome ou local, o cartão não fica apagado: o toque leva ao campo que falta, e a frase
                                // embaixo da caixa diz o porquê (22/12/2026). Apagado, o convite para gerar virava um cinza
                                // sem clique no meio da caixa. Era `gerarDesabilitado={!!motivoSemGerar}`.
                                onGerar={() =>
                                    motivoSemGerar
                                        ? irParaCampo(!f.nome.trim() ? (f.tipo === "futebol" ? "mandante" : "nome") : "local")
                                        : void escreverComIa("gerar")
                                }
                                // O porquê dentro do cartão, no lugar do texto dele (critique de 22/12/2026).
                                motivoSemGerar={motivoSemGerar}
                                onEscrever={() => {
                                    setEscolhaDaDescricao("escrever");
                                    requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector<HTMLElement>("#campo-sobre .ProseMirror")?.focus()));
                                }}
                            />
                            <AvisoDoRascunho etapa={etapaDoRascunho} />
                        </>
                    }
                    revelar={versaoDoRascunho > 0}
                    // O aprimorar mora dentro da caixa, no canto de baixo à direita (20/12/2026, pedido do Victor: "coloque o botão de aprimorar descrição dentro do campo de descrição no canto inferior direito"), numa faixa
                    // própria embaixo do texto (ver o `rodape` da DescricaoRica). O "Voltar ao que escrevi" vai junto: é o
                    // desfazer do aprimorar, e separado dele perderia o sentido.
                    rodape={
                        <>
                            {textoGerado && !aprimorarFalhou && antesDoRascunho.current !== null && (
                                <Button size="sm" color="link-gray" onClick={voltarAoQueEscrevi}>
                                    {/* Do texto gerado, voltar é desfazer: não havia o que ela escreveu (21/12/2026). */}
                                    {modoDoTexto === "gerar" ? "Desfazer" : "Voltar ao que escrevi"}
                                </Button>
                            )}
                            {/* Sem texto, o botão gera; com o texto dela, aprimora (21/12/2026). Era sempre o aprimorar,
                                desabilitado sem texto: `onPress={() => void aprimorarDescricao()}`,
                                `isDisabled={!descricaoEmTexto.trim() || !!etapaDoRascunho}` e
                                `{textoGerado ? "Aprimorar de novo" : "Aprimorar descrição"}`. */}
                            {!descricaoEmTexto.trim() || (textoGerado && modoDoTexto === "gerar") ? (
                                <BotaoDeAprimorar onPress={() => void escreverComIa("gerar")} isDisabled={!!motivoSemGerar || !!etapaDoRascunho}>
                                    {textoGerado ? "Gerar de novo" : "Gerar descrição"}
                                </BotaoDeAprimorar>
                            ) : (
                                <BotaoDeAprimorar onPress={() => void escreverComIa("aprimorar")} isDisabled={!!etapaDoRascunho}>
                                    {textoGerado ? "Aprimorar de novo" : "Aprimorar descrição"}
                                </BotaoDeAprimorar>
                            )}
                        </>
                    }
                />
                {/* Embaixo da caixa, só o que aconteceu com o texto. Até 20/12/2026 os botões moravam aqui também, à
                    direita, porque no canto de dentro cobririam a última linha e a alça de redimensionar; a faixa
                    própria dentro da caixa resolveu isso. Era `flex items-start justify-between gap-3`. */}
                <div className="flex items-start gap-3">
                    <p className="text-sm text-tertiary">
                        {/* Só o que aconteceu com o texto. O convite para escrever saiu (EVT-212): o
                            botão desabilitado ao lado já diz que falta escrever, e a frase enchia a
                            linha com o óbvio em todo evento novo. */}
                        {/* Só a falha (20/12/2026, pedido do Victor: "pode tirar o hint 'Aprimorado com o que você
                            escreveu. Edite à vontade.'"): o texto novo na caixa e o "Aprimorar de novo" já dizem que deu
                            certo. Era, depois da falha:
                            : textoGerado && !erros.descricao
                              ? "Aprimorado com o que você escreveu. Edite à vontade."
                              : null */}
                        {aprimorarFalhou
                            ? "Não deu para aprimorar agora. Seu texto continua como estava."
                            : // O gerar sem a IA avisa de onde o texto saiu (21/12/2026): mais seco, só com os campos.
                              textoGerado && textoMontado
                              ? "A IA não respondeu agora. O texto saiu só do que você preencheu."
                              : // Também com as duas ações por cima da caixa (22/12/2026): é ela que diz por que o gerar
                                // está desabilitado. Era só depois de escolher escrever (`&& escolhaDaDescricao === "escrever"`).
                                // Com os cartões, o porquê mora no cartão da IA (critique de 22/12/2026), e aqui não repete.
                                motivoSemGerar && !descricaoEmTexto.trim() && !escolhendoDescricao
                                ? motivoSemGerar
                                : null}
                    </p>
                    {/* Os dois botões foram para o `rodape` da caixa (20/12/2026). Eram:
                    <div className="flex shrink-0 items-center gap-1">
                        {textoGerado && !aprimorarFalhou && antesDoRascunho.current !== null && (
                            <Button size="sm" color="link-gray" onClick={voltarAoQueEscrevi}>
                                Voltar ao que escrevi
                            </Button>
                        )}
                        <Button
                            size="sm"
                            color="link-gray"
                            iconLeading={MagicWand02}
                            onClick={() => void aprimorarDescricao()}
                            isDisabled={!descricaoEmTexto.trim() || !!etapaDoRascunho}
                        >
                            {textoGerado ? "Aprimorar de novo" : "Aprimorar descrição"}
                        </Button>
                    </div> */}
                </div>
            </div>
    );

    // Ficha contínua (EVT-222): o opcional abre pelo "+". Com valor, o campo já nasce aberto: a edição, o rascunho e a
    // leitura automática mostram o que têm, e campo com erro não fica escondido.
    // A secundária não abre só porque a leitura está procurando: na edição a leitura roda ao abrir, e o campo abria e
    // fechava sem a pessoa fazer nada. Abre quando a leitura a preenche.
    const secundariaAberta = abertos.secundaria || !!f.subcategoriaId;
    // const instagramAberto = abertos.instagram || !!f.instagram || !!erros.instagram;  (o Instagram saiu, ver o Sobre)
    // O programa de membros fica sempre à vista, sem o "+" (30/12/2026, EVT-245, pedido do Victor: "Deixe o programa de
    // membros sempre visível, sem depender de clique"). Era:
    // const programaAberto = abertos.programa || f.programasMembrosIds.length > 0;
    const programaAberto = true;
    const mapaAberto = abertos.mapa || !!f.mapaImagem || !!f.mapaId || !!erros.mapa;
    // Esportivo não tem limite nem quantidade: fica sem a Venda.
    const temVenda = comLimite(f.tipo) || comQuantidade(f.tipo);
    // O "Antes de ir" (EVT-223): a idade muda as opções dos menores; endereço, término e faixa etária vêm do que já foi
    // preenchido e só aparecem na prévia, sem pergunta repetida (o selo e o texto se contradizendo, como no Eventbrite).
    // O início leva a lista de horas dos portões e do limite para perto dele (21/12/2026).
    const ctxAntesDeIr = { idadeMinima: f.idadeMinima, inicio: f.inicio.slice(11, 16) || undefined };
    // const faltamAntesDeIr = faltamResponder(f.antesDeIr, ctxAntesDeIr).length;  (o "Faltam N" do cabeçalho, até 21/12/2026)
    // A abertura dos portões e a entrada até no Quando, atrás do "+" (critique de 21/12/2026); abertas se já respondidas.
    const perguntasDoQuando = comAntesDeIr(f.tipo) ? perguntasQueValem(ctxAntesDeIr).filter((p) => p.lugar === "quando") : [];
    // Cada linha dos portões aparece aberta pelo "+" ou já respondida; o X tira a linha e a hora (ver `tirarPortao`).
    // Era `const portoesAbertos = abertos.portoes || perguntasDoQuando.some(...)`, as duas juntas.
    const respondida = (id: string) => (f.antesDeIr?.[id]?.opcoes ?? []).some((x) => x !== NAO_INFORMAR);
    const portaoAberto: Record<string, boolean> = { portoes: abertos.abertura || respondida("portoes"), limite: abertos.fechamento || respondida("limite") };
    const portoesFaltando = perguntasDoQuando.filter((p) => !portaoAberto[p.id]);
    const menoresDaIdade = comAntesDeIr(f.tipo) ? perguntasQueValem(ctxAntesDeIr).find((p) => p.lugar === "idade") : undefined;
    const respostaDoAntesDeIr = (p: { id: string }) => (r: RespostaAntesDeIr) => setF((a) => ({ ...a, antesDeIr: { ...a.antesDeIr, [p.id]: r } }));
    // Os portões na linha do tempo do Quando: a abertura antes do Início e o fechamento depois do Fim (21/12/2026, pedido
    // do Victor: "4 etapas com abertura dos portões, início, fim e fechamento dos portões").
    const linhaDoPortao = (id: string): LinhaDosPortoes | undefined => {
        const p = portaoAberto[id] ? perguntasDoQuando.find((x) => x.id === id) : undefined;
        if (!p) return undefined;
        return {
            // Rótulo curto, no molde do Início e do Fim; o campo continua se chamando "Abertura dos portões" para o leitor
            // de tela. Era `rotuloDaPergunta(p, ctxAntesDeIr)` na linha também.
            // "Horário de abertura" e "Horário de fechamento" desde o mesmo dia (pedido do Victor); eram "Abertura" e "Fechamento".
            rotulo: p.id === "portoes" ? "Horário de abertura" : "Horário de fechamento",
            idDoRotulo: `rotulo-${p.id}`,
            campo: (
                <div id={`pergunta-${p.id}`} className="flex min-w-0 items-start gap-1">
                    <RespostaDaPergunta
                        pergunta={p}
                        resposta={f.antesDeIr?.[p.id]}
                        ctx={ctxAntesDeIr}
                        mostrarErro={!!erros.antesDeIr}
                        rotuladoPor={`rotulo-${p.id}`}
                        onChange={respostaDoAntesDeIr(p)}
                    />
                    {/* O X na altura do campo, como o de tirar uma sessão. */}
                    <span className="flex h-10 items-center">
                        <ButtonUtility
                            size="sm"
                            color="tertiary"
                            icon={XClose}
                            tooltip={p.id === "portoes" ? "Tirar o horário de abertura" : "Tirar o horário de fechamento"}
                            onClick={() => tirarPortao(p.id)}
                        />
                    </span>
                </div>
            ),
        };
    };
    const portoes = { abertura: linhaDoPortao("portoes"), fechamento: linhaDoPortao("limite") };
    const flagDoPortao = (id: string) => (id === "portoes" ? "abertura" : "fechamento");
    // Tirar uma linha dos portões apaga a hora dela (em branco é não informar) e leva o foco para o "+", que reaparece.
    const tirarPortao = (id: string) => {
        setAbertos((a) => ({ ...a, [flagDoPortao(id)]: false }));
        setF((a) => ({ ...a, antesDeIr: { ...a.antesDeIr, [id]: { opcoes: [] } } }));
        requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector<HTMLElement>("#adicionar-portoes")?.focus({ preventScroll: true })));
    };
    // O "+" repõe o que falta: as duas linhas, ou só a que foi tirada.
    const abrirPortoes = () => {
        setAbertos((a) => ({ ...a, ...Object.fromEntries(portoesFaltando.map((p) => [flagDoPortao(p.id), true])) }));
        const primeiro = portoesFaltando[0];
        if (primeiro) requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector<HTMLElement>(`#pergunta-${primeiro.id} input`)?.focus({ preventScroll: true })));
    };
    const rotuloDoMaisPortoes =
        portoesFaltando.length > 1 ? "Adicionar horário dos portões" : portoesFaltando[0]?.id === "portoes" ? "Adicionar horário de abertura" : "Adicionar horário de fechamento";
    const derivadosDoBloco: DerivadosDoBloco = {
        endereco: f.local ? [f.local.apelido?.trim() || f.local.nome, f.local.cidade].filter(Boolean).join(", ") : undefined,
        termino: !emSessoes(f) && !ehRecorrente(f) && f.fim ? fimEfetivo(f.inicio, f.fim).slice(11, 16) || undefined : undefined,
        classificacao: IDADES.find((i) => i.id === f.idadeMinima)?.label ?? "Livre",
        // A meia-entrada saiu das perguntas (21/12/2026): a lei vale para todo evento; no show, só com meia à venda.
        meia: comQuantidade(f.tipo) ? /^\d+$/.test(f.quantidadeMeias.trim()) && Number(f.quantidadeMeias) > 0 : true,
    };
    const abrir = (qual: keyof typeof abertos, foco: string) => {
        setAbertos((a) => ({ ...a, [qual]: true }));
        // O foco vai para o campo que abriu, e não se perde com o botão que sumiu.
        requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector<HTMLElement>(foco)?.focus({ preventScroll: true })));
    };
    // Quanto do total as meias são: só informa (EVT-222). Sem sugestão de número: a regra dos 40% é controversa (parecer
    // do Procon-MG) e o teste de 17/12 usou 2.000 de 8.000.
    const parteDasMeias =
        inteiroPositivo(f.quantidadeTotal) && /^\d+$/.test(f.quantidadeMeias) && Number(f.quantidadeMeias) > 0 && !meiasAcimaDoTotal
            ? `${new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 }).format(Number(f.quantidadeMeias) / Number(f.quantidadeTotal))} do total`
            : undefined;
    /* ANTES (até o mesmo dia): o mapa aberto era uma linha da ficha logo depois do Onde, com ícone e o rótulo da linha.
    // Na ficha as linhas se separam pelo próprio respiro (`py-4`), e não por `gap`: ele vai dentro do que desliza.
    const linhaDoMapa = (
        <Surgir visivel={mapaAberto}>
            <div className="py-4">
            <LinhaDaFicha solta icone={Map01} rotulo="Mapa do lugar (Opcional)" id="rotulo-mapa">
                <div id="campo-mapa" data-erro={erros.mapa ? "" : undefined}>
                    <CampoDoMapa
                        tipo={f.mapaTipo}
                        imagem={f.mapaImagem}
                        mapaId={f.mapaId}
                        mapas={mapasDaOrg}
                        carregando={carregando}
                        erro={erros.mapa}
                        onTipo={(v) => set("mapaTipo", v)}
                        onImagem={(img) => set("mapaImagem", img)}
                        onMapa={(v) => set("mapaId", v)}
                    />
                </div>
            </LinhaDaFicha>
            </div>
        </Surgir>
    ); */
    // O mapa do lugar aberto (EVT-222, pedido do Victor no mesmo dia): parte do Onde, 16 px embaixo do local, com o rótulo
    // do campo e sem ícone ("não precisa do ícone ao lado do label"), e "Remover mapa do lugar" embaixo, que fecha o
    // bloco e desfaz o que foi escolhido. Com imagem enviada, pergunta antes.
    const fecharMapa = () => {
        setF((a) => ({ ...a, mapaTipo: "imagem", mapaImagem: null, mapaId: "" }));
        setAbertos((a) => ({ ...a, mapa: false }));
        setRemovendoMapa(false);
        // O foco volta para o "+", que reaparece no lugar do bloco.
        // Era pelo `aria-label="Adicionar o mapa do lugar"`, que saiu quando o texto passou a dizer o mesmo (20/12/2026).
        requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector<HTMLElement>("[data-botao-do-mapa]")?.focus({ preventScroll: true })));
    };
    const blocoDoMapa = (
        <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
                {/* O X no canto de cima à direita fecha o bloco e desfaz o que foi escolhido (22/12/2026, pedido do Victor:
                    "Quando abro o mapa do lugar, tenho que conseguir fechar a adição de mapa de lugar, pode colocar no canto
                    superior direito"). Com imagem enviada, pergunta antes, como o lixo do quadro. É o mesmo X de tirar o
                    horário dos portões. Era só o rótulo, e o bloco não fechava depois de aberto. */}
                {/* `pt-1`: a folga de cima do contorno de foco do X. */}
                <div className="flex items-center justify-between gap-3 pt-1">
                    <Label id="rotulo-mapa" elementType="span">
                        Mapa do lugar (Opcional)
                    </Label>
                    {/* Sem margem negativa: o bloco desliza com o conteúdo cortado nas bordas, e o X perdia o topo.
                        Era dentro de um `<span className="-my-1 flex">`, que tirava a altura dele da linha. */}
                    <ButtonUtility
                        size="xs"
                        color="tertiary"
                        icon={XClose}
                        tooltip="Fechar o mapa do lugar"
                        onClick={() => (f.mapaImagem ? setRemovendoMapa(true) : fecharMapa())}
                    />
                </div>
                <div id="campo-mapa" role="group" aria-labelledby="rotulo-mapa" data-erro={erros.mapa ? "" : undefined}>
                    <CampoDoMapa
                        tipo={f.mapaTipo}
                        imagem={f.mapaImagem}
                        mapaId={f.mapaId}
                        mapas={mapasDaOrg}
                        carregando={carregando}
                        erro={erros.mapa}
                        onTipo={(v) => set("mapaTipo", v)}
                        onImagem={(img) => set("mapaImagem", img)}
                        onMapa={(v) => set("mapaId", v)}
                        onAbrirMapasDeAssentos={() => setEscolhendoMapa(true)}
                        // O lixo do quadro voltou no mesmo dia (pedido do Victor: "coloca o botão para remover para quem quiser
                        // trocar a imagem pelo mapa"), como "Remover imagem". Era `semRemover`.
                    />
                </div>
            </div>
            <SeletorDeMapas
                aberto={escolhendoMapa}
                mapas={mapasDaOrg}
                escolhido={f.mapaId}
                onEscolher={(id) => {
                    setF((a) => ({ ...a, mapaTipo: "assentos" as const, mapaId: id }));
                    setEscolhendoMapa(false);
                }}
                onFechar={() => setEscolhendoMapa(false)}
            />
            {/* A lista de sessões com "Usar o mesmo mapa em todas as sessões" saiu daqui (21/12/2026, pedido do Victor: "só
                nessa versão que ficou horrível"): o mapa de cada sessão agora fica no próprio dia do cronograma, como no
                evento recorrente. Fica comentada enquanto a decisão não fecha. */}
            {false && f.mapaTipo === "assentos" && !!f.mapaId && emSessoes(f) && f.sessoesExtras.some((s) => /T\d{2}:\d{2}/.test(s.valor)) && (
                <MapaPorSessao
                    mapaId={f.mapaId}
                    nomeDoMapa={mapasDaOrg.find((m) => m.id === f.mapaId)?.label ?? "escolhido"}
                    sessoes={f.sessoesExtras.map((s) => s.valor).filter((v) => /T\d{2}:\d{2}/.test(v)).sort()}
                    mesmoMapa={mesmoMapa}
                    onMesmoMapa={setMesmoMapa}
                    bloqueios={bloqueiosDoMapa}
                    onBloqueios={setBloqueiosDoMapa}
                />
            )}
            {/* "Remover mapa do lugar" deu lugar ao compartilhar reservas (21/12/2026, pedido do Victor: "o botão 'remover
                mapa do lugar' pode dar lugar a um checkbox escrito algo como 'Compartilhar reservas de assentos entre
                sessões'"). Só faz sentido com mapa de lugar marcado e sessões. O mapa sai pelo lixo do quadro. Era:
            <div className="flex">
                <Button size="sm" color="link-gray" iconLeading={Trash01} onClick={() => (f.mapaImagem ? setRemovendoMapa(true) : fecharMapa())}>
                    Remover mapa do lugar
                </Button>
            </div> */}
            {/* O compartilhar reservas saiu do Onde para o fim das sessões (21/12/2026, Design Weekly, Wander e Juliana:
                "a pessoa já passou, ele não vai voltar ali em cima"; "a partir do momento que ele divide em sessões, isso
                vai ser uma opção de configuração dentro"). Ver `reservasEntreSessoes`. Era:
            {f.mapaTipo === "assentos" && !!f.mapaId && (emSessoes(f) || ehRecorrente(f)) && (
                <Checkbox
                    size="sm"
                    label="Compartilhar reservas de assentos entre sessões"
                    hint="O assento vendido numa sessão fica indisponível nas outras."
                    isSelected={compartilharReservas}
                    onChange={setCompartilharReservas}
                />
            )} */}
        </div>
    );
    // Logo abaixo do "Dividir em sessões", como opção dele (21/12/2026, pedido do Victor). Era depois da lista de sessões
    // ou dos horários da semana (Design Weekly do mesmo dia). Só com mapa de assentos: sem ele não há reserva a compartilhar.
    // Na grade do "Dividir em sessões", sem recuo, desde 21/12/2026 (pedido do Victor). Era o `Checkbox` do DS, com
    // `size="sm"`, `label`, `hint`, `isSelected={compartilharReservas}` e `onChange={setCompartilharReservas}`.
    // Fora por ora (22/12/2026, conversa do Victor com a Jana: "eu não vejo motivo para isso"; "vamos tirar por hora"): o
    // padrão já é um mapa por sessão, e o caso de uma reserva valer em todas volta quando alguém pedir. Era sem
    // `COMPARTILHAR_RESERVAS &&`.
    const reservasEntreSessoes = COMPARTILHAR_RESERVAS && f.mapaTipo === "assentos" && !!f.mapaId && (
        <OpcaoDasSessoes
            rotulo="Compartilhar reservas de assentos entre sessões"
            apoio="O assento vendido numa sessão fica indisponível nas outras."
            marcada={compartilharReservas}
            onMudar={setCompartilharReservas}
        />
    );
    // "Adicionar mapa do lugar" desde 20/12/2026 (pedido do Victor: "troque o 'Ver no mapa' por 'Adicionar mapa do
    // lugar'"): o texto diz a ação, então o `aria-label="Adicionar o mapa do lugar"` saiu. Era "Mapa do lugar".
    const botaoDoMapa = (
        <Button size="sm" color="link-gray" iconLeading={Plus} data-botao-do-mapa="" onClick={() => abrir("mapa", "#campo-mapa button, #campo-mapa input")}>
            Adicionar mapa do lugar
        </Button>
    );

    // A pergunta do "Remover mapa do lugar" com imagem enviada: os textos do lixo do quadro do mapa (EVT-141).
    const confirmacaoDoMapa = (
        <ModalDeConfirmacao
            aberto={removendoMapa}
            titulo="Remover mapa?"
            descricao="O mapa deixará de ser exibido neste evento. Você pode adicionar outro mapa depois."
            confirmar="Remover"
            destrutiva
            icone={Trash01}
            onConfirmar={fecharMapa}
            onFechar={() => setRemovendoMapa(false)}
        />
    );

    const conteudoDoLayout = editando
        ? { activeSection: "informacoes-evento" as const, activeItem: "informacoes-gerais" as const }
        : { activeProducer: "eventos", showEventContext: false };

    // O Quando (EVT-215): mora na primeira parte, logo abaixo de como serão as datas, e é o mesmo na edição.
    // A repetição e o calendário da recorrência (REC-10 a REC-13), dentro do "Dividir em sessões" quando o evento passa
    // de 8 dias (21/12/2026, pedido do Victor). Antes ficavam no campo do Quando, embaixo do período.
    const repeticaoDaAgenda = (
        <>
            {/* Os horários de cada dia da semana direto na ficha, com "Ver no calendário" para o mês inteiro (21/12/2026,
                pedido do Victor: "quando o usuário tem várias sessões (+8) é isso que vai aparecer, para ele configurar
                como as sessões se comportam, e também tem o botão para ver no calendário"). Antes ficava o resumo, que
                pedia "Configurar horários" para abrir o painel:
            <ResumoDosHorarios valor={f} configurado={f.horariosConfigurados} mostrarErros={tentou} onEditar={(dia) => setHorariosAbertos({ dia })} /> */}
            {/* Sem o total e o aviso de que as sessões se geram em segundo plano (21/12/2026, pedido do Victor). */}
            {/* Os dias com o mesmo horário numa linha só e as datas fora da regra (28/12/2026, EVT-237, direção A escolhida pelo
                Victor: "Esse layout para várias sessões pode ser otimizado [...] e também adicionar datas que fogem a regra
                geral"). Era uma linha por dia da semana, sem datas especiais:
            <CampoRecorrencia
                valor={f}
                onChange={(regra) => setF((a) => ({ ...a, ...regra, horariosConfigurados: true }))}
                mostrarErros={tentou}
                periodo={false}
                comTotal={false}
                semDatasEspeciais
                // Em que horas as sessões de cada dia começam (22/12/2026, conversa com a Jana: o fim do horário é o fim da
                // última sessão, e só o calendário mostrava quantas cabiam).
                sessoesEmCadaDia
                onMapaDoDia={f.mapaTipo === "assentos" && f.mapaId ? (d) => setMapaDoDia(d) : undefined}
                bloqueiosDoDia={Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, (bloqueiosDoMapa[`dia-${d}`] ?? []).length]))}
            /> */}
            {/* Os sete dias sempre, na vertical, com menos tinta (28/12/2026, EVT-238, direção 2 escolhida pelo Victor). Os dias
                agrupados confundiam os dois "adicionar" ("esses adicionar horários no mesmo dia e outro dia que confundem"):
            <SemanaAgrupada
                valor={f}
                onChange={(regra) => setF((a) => ({ ...a, ...regra, horariosConfigurados: true }))}
                mostrarErros={tentou}
                onMapaDosDias={f.mapaTipo === "assentos" && f.mapaId ? (dias) => setMapaDoDia(dias) : undefined}
                bloqueiosDoDia={Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, (bloqueiosDoMapa[`dia-${d}`] ?? []).length]))}
            /> */}
            <HorariosDaSemana
                valor={f}
                onChange={(regra) => setF((a) => ({ ...a, ...regra, horariosConfigurados: true }))}
                mostrarErros={tentou}
                onMapaDosDias={f.mapaTipo === "assentos" && f.mapaId ? (dias) => setMapaDoDia(dias) : undefined}
                bloqueiosDoDia={Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, (bloqueiosDoMapa[`dia-${d}`] ?? []).length]))}
            />
            <EditorDeSetores
                // Os dias de um horário de uma vez (EVT-237): o bloqueio vale para todos eles e abre com o do primeiro. Era um dia
                // só (`mapaDoDia: number`), uma linha por dia da semana.
                aberto={mapaDoDia !== null}
                titulo={mapaDoDia && mapaDoDia.length > 1 ? "Setores dos dias" : "Setores do dia"}
                descricao={
                    mapaDoDia !== null
                        ? `${mapaDoDia.map((d, i) => (i ? DIAS_POR_EXTENSO[d].toLowerCase() : DIAS_POR_EXTENSO[d])).join(", ").replace(/, ([^,]*)$/, " e $1")}, no mapa ${mapasDaOrg.find((m) => m.id === f.mapaId)?.label ?? "escolhido"}. Clique num setor ou num assento para bloquear em todas as sessões ${mapaDoDia.length > 1 ? "destes dias" : "deste dia"}.`
                        : ""
                }
                rotuloDoBloqueio={mapaDoDia && mapaDoDia.length > 1 ? "Bloqueado nestes dias" : "Bloqueado neste dia"}
                salvar={mapaDoDia && mapaDoDia.length > 1 ? "Salvar setores dos dias" : "Salvar setores do dia"}
                mapaId={f.mapaId}
                bloqueados={mapaDoDia !== null ? (bloqueiosDoMapa[`dia-${mapaDoDia[0]}`] ?? []) : []}
                // "Usar em todos os dias da semana" grava o mesmo bloqueio nos sete (21/12/2026, Design Weekly).
                rotuloDeTodos="Usar em todos os dias da semana"
                onSalvar={(b, emTodos) => {
                    if (mapaDoDia !== null)
                        setBloqueiosDoMapa((x) => ({ ...x, ...Object.fromEntries((emTodos ? [0, 1, 2, 3, 4, 5, 6] : mapaDoDia).map((d) => [`dia-${d}`, b])) }));
                    setMapaDoDia(null);
                }}
                onFechar={() => setMapaDoDia(null)}
            />
            {/* Sem moldura, na coluna dos dias, como o "Adicionar mapa do lugar" (22/12/2026, Jana: "tá meio tortinho";
                "quando passa o mouse você vê que o botão tá alinhado, mas sem hover ele parece tortinho"). Era o terciário,
                com o recuo do fundo que só aparece no hover. */}
            <div className="flex">
                <Button size="sm" color="link-gray" iconLeading={Calendar} onClick={() => setHorariosAbertos({})}>
                    Ver no calendário
                </Button>
            </div>
            <PainelDeHorarios
                aberto={!!horariosAbertos}
                // Na criação, sem datas especiais por enquanto (21/12/2026, pedido do Victor: "nesse primeiro momento").
                // semDatasEspeciais={!editando}
                // Desde 28/12/2026 (EVT-241), com as mesmas opções do cartão: as datas fora da regra, o "Mudar este dia" e o
                // tirar uma sessão também na criação.
                semDatasEspeciais={false}
                // Os sete dias do cartão "Quando" no lugar do editor do evento recorrente (pedido do Victor: "replica isso no
                // calendário, com as mesmas opções").
                editor={({ valor, onChange, mostrarErros, diaEmFoco }) => (
                    <HorariosDaSemana
                        valor={valor}
                        onChange={onChange}
                        mostrarErros={mostrarErros}
                        diaEmFoco={diaEmFoco}
                        onMapaDosDias={f.mapaTipo === "assentos" && f.mapaId ? (dias) => setMapaDoDia(dias) : undefined}
                        bloqueiosDoDia={Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, (bloqueiosDoMapa[`dia-${d}`] ?? []).length]))}
                    />
                )}
                valor={f}
                diaInicial={horariosAbertos?.dia}
                onConcluir={(horarios) => {
                    setF((a) => ({ ...a, ...horarios, horariosConfigurados: true }));
                    setHorariosAbertos(null);
                }}
                onFechar={() => setHorariosAbertos(null)}
            />
        </>
    );
    const campoQuando = (
        <div id="campo-quando" className="flex flex-col gap-4" data-erro={erros.inicio || erros.fim || erros.recorrencia ? "" : undefined}>
            {/* Como o evento acontece, antes dos dias: um período, várias sessões ou, no show ou festa,
                recorrente (EVT-98, EVT-171). O futebol é um dia só, sem abas (EVT-174). Na edição, o
                recorrente não troca de formato nem vira recorrente.
                Sem rótulo em cima das abas (EVT-212): "Quando" já diz do que o cartão trata, e um
                segundo título dentro dele era uma frase a mais para ler antes de escolher. */}
            {/* As abas e os seus textos de apoio saíram em 18/12/2026: no lugar delas, a caixa
                "Dividir em sessões" logo abaixo dos dias (EVT-98). O recorrente está desligado
                (MOSTRAR_RECORRENTE), e volta a precisar de um controle próprio quando ligar.
                Enquanto a decisão não fecha, o que saiu fica aqui:
                <div className="flex flex-col gap-3">
                    <Tabs selectedKey={f.formato} onSelectionChange={(k) => trocarFormato(k as Formulario["formato"])}>
                        <TabList type="underline" size="sm" aria-label="Como o evento acontece">
                            <Tab id="continuo">Um período</Tab>
                            <Tab id="sessoes">{f.tipo === "esportivo" ? "Várias largadas" : "Várias sessões"}</Tab>
                            {MOSTRAR_RECORRENTE && f.tipo === "show" && !editando && <Tab id="recorrente">Recorrente</Tab>}
                        </TabList>
                    </Tabs>
                    <p className="text-sm text-tertiary">
                        {f.formato === "continuo" ? "Acontece uma vez, com um começo e um fim. Quem compra vê um horário só." : "Cada sessão tem o seu horário de início e os seus ingressos. Quem compra escolhe a sessão."}
                    </p>
                </div>
            */}

            {ehRecorrente(f) ? (
                // Recorrente: o mesmo campo de dias e, depois, horários por dia da semana, duração e datas especiais (REC-10 a REC-13).
                editando ? (
                    <CampoRecorrencia valor={f} onChange={(regra) => setF((a) => ({ ...a, ...regra }))} mostrarErros={tentou} somenteLeitura />
                ) : (
                    <>
                        <div data-erro={erroDaRegra?.campo === "periodo" && tentou ? "" : undefined}>
                            <PeriodoDoEvento
                                inicio={f.periodoInicio}
                                fim={f.periodoFim}
                                onChange={(inicio, fim) => {
                                    setF((a) => diasDaRegraMudados(a, inicio.slice(0, 10), fim.slice(0, 10)));
                                    // Com os dias, os horários são obrigatórios: o painel abre sozinho até a primeira configuração.
                                    if (!f.horariosConfigurados) setHorariosAbertos({});
                                }}
                                // Já configurados, mudar os dias avisa antes de confirmar: o novo total e as datas especiais que saem.
                                avisoAoAplicar={(d1, d2) => (f.horariosConfigurados ? avisoDosDiasDaRegra(f, d1, d2) : null)}
                                semHorarios
                                erroInicio={tentou && erroDaRegra?.campo === "periodo" ? erroDaRegra.texto : undefined}
                                {...portoes}
                            />
                        </div>
                        {/* O resumo com o calendário e o painel de horários foram para dentro do "Dividir em sessões" em
                            21/12/2026 (pedido do Victor): na recorrência eles são o seletor de sessões. Ver `repeticaoDaAgenda`. */}
                    </>
                )
            ) : (
                // Dias como passagem de ida e volta, depois os horários (EVT-88); no futebol, um dia só (EVT-174).
                <PeriodoDoEvento
                    inicio={f.inicio}
                    fim={f.fim}
                    // O tipo de evento desenha o campo (EVT-213): "Um dia" vira uma data com hora de
                    // começar e de terminar, como no futebol, que é sempre de um dia (EVT-174).
                    // umDia={f.tipo === "futebol" || f.formato === "dia"}
                    // Desde EVT-217 o fim tem data em todo tipo, menos no futebol; desde EVT-221, no futebol também.
                    // umDia={f.tipo === "futebol"}
                    horasSugeridas={f.tipo === "futebol" ? 2 : 4}
                    fimSegueInicio={f.fimSugerido}
                    onFimAjustado={() => set("fimSugerido", false)}
                    // Sessões fora do novo período saem junto. Antes:
                    // onChange={(inicio, fim) =>
                    //     setF((a) => ({ ...a, inicio, fim, sessoesExtras: a.sessoesExtras.filter((x) => x.valor.slice(0, 10) >= inicio.slice(0, 10) && x.valor.slice(0, 10) <= fim.slice(0, 10)) }))
                    // }
                    // Só com o período inteiro e em ordem (EVT-215): enquanto o ano do fim é digitado ele passa por 0002,
                    // 0020 e 0202, um período que acaba antes de começar, e a primeira sessão saía junto sem voltar.
                    // A sessão que nasceu do início acompanha o início, e o início dito (data e hora) faz nascer a primeira
                    // sessão quando a lista está vazia (EVT-235, print "intervalo selecionado"): `sessoesDoIntervalo`. Apagar
                    // a hora para escrever outra passa por um início sem hora, e o de antes é o último com hora.
                    onChange={(inicio, fim) =>
                        setF((a) => {
                            const anterior = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(a.inicio) ? a.inicio : ultimoInicioComHora.current;
                            return { ...a, inicio, fim, sessoesExtras: sessoesDoIntervalo(a.sessoesExtras, inicio, fim, anterior) };
                        })
                    }
                    erroInicio={erros.inicio}
                    erroFim={erros.fim}
                    {...portoes}
                    // Em sessões os horários do evento continuam à vista (18/12/2026): primeiro se diz quando o
                    // evento inteiro começa e termina, depois se divide em sessões. Antes era
                    // `semHorarios={f.formato === "sessoes" && f.tipo !== "futebol"}`, e eles saíam deslizando.
                    avisoAoAplicar={(d1, d2) => {
                        // Encurtar os dias tira as sessões que ficam fora: avisa antes de confirmar.
                        if (f.formato !== "sessoes") return null;
                        const fora = f.sessoesExtras.filter((x) => x.valor.slice(0, 10) < d1 || x.valor.slice(0, 10) > d2).length;
                        if (!fora) return null;
                        const nome = f.tipo === "esportivo" ? (fora === 1 ? "largada fica" : "largadas ficam") : fora === 1 ? "sessão fica" : "sessões ficam";
                        return `${fora} ${nome} fora destes dias e ${fora === 1 ? "sai" : "saem"} ao confirmar.`;
                    }}
                />
            )}
        </div>
    );

    return (
        <BackstageLayout {...conteudoDoLayout}>
            <div ref={telaRef} className="flex w-full min-w-0 flex-1 flex-col gap-8 overflow-x-clip">
                {/* Criar: "Eventos" para voltar e, embaixo, o título da tela, no cabeçalho compacto: o título da página é o
                    nome do evento (EVT-85, EVT-182). Editar: "Visão geral" para voltar, de onde a tela abre (EVT-120, BKS-07). */}
                <div className="flex flex-col gap-4">
                    <CabecalhoDaPagina
                        voltar={editando ? { rotulo: "Visão geral", href: "/backstage/evento/visao-geral" } : { rotulo: "Eventos", onClick: sair }}
                        // Na criação o título é o menu dos tipos (EVT-201); na edição o tipo não muda e ele é texto (EVT-163).
                        titulo={editando ? tituloDaTela : <TituloDoTipo titulo={tituloDaTela} tipo={f.tipo} onTrocar={trocarTipo} />}
                        compacto={!editando}
                    />
                    {cabecalho}
                </div>

                {/* A faixa grudada no topo, substituída no mesmo dia pelo cartão no fluxo (EVT-213):
                <ResumoDaAbertura
                    visivel={aberturaFora && parte1Pronta}
                    nome={f.nome}
                    tipo={f.tipo === "futebol" ? "dia" : f.tipoDefinido ? f.formato : null}
                    local={f.local ? [f.local.nome, f.local.cidade].filter(Boolean).join(", ") : ""}
                    programa={f.programasMembrosIds.length ? textoDosProgramas : ""}
                    larguraDoPoster={bannerNaColuna ? (editando ? "340px" : larguraDaColuna(f.banner ? 1 + f.bannersExtras.length : 0)) : null}
                    onVoltar={voltarAoTopo}
                /> */}
                {/* O compasso da troca entre a abertura e o cartão (EVT-213), antes da coreografia de EVT-214:
                <style>{`
                    ::view-transition-group(abertura-nome), ::view-transition-group(abertura-tipo),
                    ::view-transition-group(abertura-local), ::view-transition-group(abertura-programa),
                    ::view-transition-group(parte-2), ::view-transition-group(capa) { animation-duration: ${DURACAO_DA_TROCA}ms; animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1); }
                    ::view-transition-old(abertura-nome), ::view-transition-new(abertura-nome) { height: 100%; width: auto; }
                    ::view-transition-old(root) { animation-duration: 200ms; animation-timing-function: ease-out; }
                    ::view-transition-new(root) { animation-duration: 380ms; animation-timing-function: ease-out; }
                `}</style> */}
                {/* A coreografia da troca entre a abertura e o cartão (EVT-214), medida quadro a quadro em 20/12/2026:
                    - quem viaja (o nome, o tipo, o local, os programas, o pôster e a parte 2) anda na mola, na duração da troca;
                    - o texto que viaja passa o bastão no meio do caminho, numa janela curta, com as duas imagens esticadas
                      na mesma caixa: as letras de lá e daqui ficam uma sobre a outra, e não se veem dois nomes (antes os
                      dois cruzavam a troca inteira, desencontrados);
                    - os campos que saem da abertura (programas, Onde, os cartões das datas) somem primeiro, subindo em
                      direção ao cartão, e a parte 2 só sai um instante depois, sem passar por cima deles;
                    - o fundo do cartão entra e sai com o resto da página (com nome próprio, o Chrome o pintava por cima do
                      nome e do tipo durante a viagem);
                    - o resto da página (cabeçalho, menu, rodapé) troca o velho pelo novo no mesmo compasso, então fica
                      parado e inteiro (antes o velho sumia em 200 ms e o novo entrava em 380 ms, e o rodapé apagava no meio).
                    - o título do tipo escolhido ganha o nome da troca aqui, por CSS: o rádio do DS (EVT-216) não deixa
                      estilizar o título;
                    - as barras fixas (o rodapé com Cancelar e Criar evento, e a barra do topo) têm nome próprio e ficam
                      por cima de tudo o que viaja: sem isso, a parte 2 subia por cima do rodapé, e não por trás dele
                      (visto pelo Victor em 20/12/2026), porque a camada da troca é pintada acima da página inteira.
                    O nome muda de tamanho pela altura e fica preso à esquerda, para o texto encolher sem esticar. Com
                    "reduzir movimento" a troca nem anima. */}
                <style>{`
                    ::view-transition-group(abertura-nome), ::view-transition-group(abertura-tipo),
                    ::view-transition-group(abertura-local), ::view-transition-group(abertura-programa),
                    ::view-transition-group(capa) { animation-duration: ${DURACAO_DA_TROCA}ms; animation-timing-function: ${CURVA_CSS.mola}; }
                    ::view-transition-group(parte-2) { animation-duration: ${DURACAO_DA_TROCA}ms; animation-timing-function: ${CURVA_CSS.mola}; animation-delay: 60ms; animation-fill-mode: both; }
                    ::view-transition-old(abertura-nome), ::view-transition-new(abertura-nome),
                    ::view-transition-old(abertura-tipo), ::view-transition-new(abertura-tipo) { height: 100%; width: 100%; }
                    ::view-transition-old(abertura-nome), ::view-transition-old(abertura-tipo),
                    ::view-transition-old(abertura-local), ::view-transition-old(abertura-programa) {
                        animation: vt-some 120ms linear ${Math.round(DURACAO_DA_TROCA * 0.28)}ms both; mix-blend-mode: plus-lighter;
                    }
                    ::view-transition-new(abertura-nome), ::view-transition-new(abertura-tipo),
                    ::view-transition-new(abertura-local), ::view-transition-new(abertura-programa) {
                        animation: vt-surge 120ms linear ${Math.round(DURACAO_DA_TROCA * 0.28)}ms both; mix-blend-mode: plus-lighter;
                    }
                    ::view-transition-old(abertura-campos) { animation: vt-sai-subindo ${DURACAO.rapida}ms ${CURVA_CSS.saida} both; }
                    ::view-transition-new(abertura-campos) { animation: vt-entra-descendo ${DURACAO.base}ms ${CURVA_CSS.entrada} 160ms both; }
                    ::view-transition-old(root), ::view-transition-new(root) { animation-duration: ${DURACAO.base}ms; }
                    /* Saiu com a escolha de datas (EVT-217): #campo-tipo-de-evento [data-selected] span[id] > span:first-child { view-transition-name: abertura-tipo; } */
                    footer[data-barra-fixa] { view-transition-name: criacao-rodape; }
                    [data-barra-do-topo="desktop"] { view-transition-name: barra-do-topo; }
                    [data-barra-do-topo="celular"] { view-transition-name: barra-do-topo-celular; }
                    ::view-transition-group(criacao-rodape), ::view-transition-group(barra-do-topo),
                    ::view-transition-group(barra-do-topo-celular) { z-index: 1; }
                    ::view-transition-new(parte-2):only-child { animation: vt-entra-subindo ${DURACAO.base}ms ${CURVA_CSS.entrada} 120ms both; }
                    ::view-transition-old(parte-2):only-child { animation: vt-sai-descendo ${DURACAO.rapida}ms ${CURVA_CSS.saida} both; }
                    ::view-transition-new(criacao-rodape):only-child { animation: vt-rodape-entra ${DURACAO.base}ms ${CURVA_CSS.entrada} 160ms both; }
                    ::view-transition-old(criacao-rodape):only-child { animation: vt-rodape-sai ${DURACAO.rapida}ms ${CURVA_CSS.saida} both; }
                    @keyframes vt-entra-subindo { from { opacity: 0; transform: translateY(24px); } }
                    @keyframes vt-sai-descendo { to { opacity: 0; transform: translateY(24px); } }
                    @keyframes vt-rodape-entra { from { transform: translateY(100%); } }
                    @keyframes vt-rodape-sai { to { transform: translateY(100%); } }
                    @keyframes vt-some { to { opacity: 0; } }
                    @keyframes vt-surge { from { opacity: 0; } }
                    @keyframes vt-sai-subindo { to { opacity: 0; transform: translateY(-16px) scale(0.98); } }
                    @keyframes vt-entra-descendo { from { opacity: 0; transform: translateY(-16px) scale(0.98); } }
                `}</style>

                {/* Alert do DS, não um aviso feito à mão (UI-DS-001). O erro começa pelo que fazer (EVT-46). */}
                <Surgir visivel={opcoes.status === "erro"} gap={24}>
                    <div role="alert">
                        <AlertFloating
                            color="error"
                            title="Tente carregar as listas de novo"
                            description="Times, moedas e políticas não carregaram."
                            confirmLabel="Tentar de novo"
                            onConfirm={opcoes.recarregar}
                        />
                    </div>
                </Surgir>

                {/* Layout da criação de 14/12/2026 (EVT-85): o formulário à esquerda, em seções com o título fora do
                    cartão; à direita, o banner fixo ao rolar e, embaixo dele, o Instagram do evento. */}
                {/* A coluna do formulário tem teto de 42rem (20/12/2026, pedido do Victor: "estou achando os campos bem
                    largos"): 2rem do ícone da ficha e 40rem (640 px) dos campos, a largura de formulário de uma coluna do
                    USWDS, do GOV.UK (dois terços) e do Polaris (narrow, 662 px), e a que deixa a descrição perto de 80
                    caracteres por linha (WCAG 1.4.8). Antes ela crescia com a tela: 747 px em 1280, 868 em 1440 e 1207 em
                    1920. O teto fica na trilha da grade, e não na grade: ela segue com a largura da página, e a faixa da
                    capa, centrada nela, não sai do lugar. A coluna do banner fica com a sobra (`1fr`, nunca menor que
                    o banner) e o banner se centra nela (no mesmo dia, pedido do Victor: "centralize o banner no espaço
                    que o banner tem"); com `auto`, ele colava no formulário e a sobra ia toda para a direita.
                    Abaixo do lg, sem o banner ao lado, o teto vai na própria grade. Era
                    `lg:max-w-[1736px] lg:grid-cols-[minmax(0,1fr)_auto]`. */}
                {/* Sem a coluna dos ícones (20/12/2026, desfeito no mesmo dia), a coluna era só a dos campos, de 40rem:
                <div className="relative grid max-w-[40rem] items-start gap-8 lg:max-w-[1736px] lg:grid-cols-[minmax(0,40rem)_1fr] lg:grid-rows-[auto_auto] lg:gap-x-9 lg:gap-y-8"> */}
                {/* 800 px desde o mesmo dia (pedido do Victor: "a largura máxima pode mudar para 800px"), com os containers da
                    ficha e sem os ícones: os campos ficam com 760 px, entre os 20 px de respiro do container. Era 42rem:
                <div className="relative grid max-w-[42rem] items-start gap-8 lg:max-w-[1736px] lg:grid-cols-[minmax(0,42rem)_1fr] lg:grid-rows-[auto_auto] lg:gap-x-9 lg:gap-y-8"> */}
                <div className="relative grid max-w-[50rem] items-start gap-8 lg:max-w-[1736px] lg:grid-cols-[minmax(0,50rem)_1fr] lg:grid-rows-[auto_auto] lg:gap-x-9 lg:gap-y-8">
                    {/* A faixa da capa (EVT-211, porte do `heroBand` do Backstage): textura atrás da primeira linha da
                        grade, o nome e o Quando e Onde, e não fundo da página — embaixo ficam os campos, e poeira atrás
                        deles atrapalha a leitura. A altura sai da grade: a faixa se ancora em `row-start-1 row-end-2` e
                        cresce com o cabeçalho (no futebol ele é mais alto, com o confronto), até o teto de `max-h-99`.
                        Por isso as duas linhas são declaradas: linha implícita não pode ser referenciada por filho
                        posicionado, e a faixa voltaria a medir a grade inteira. Sangra de ponta a ponta (`w-screen`
                        centrado), e quem corta é o `overflow-x-clip` do pai, não `hidden`, que criaria contexto de
                        rolagem e soltaria o pôster grudado. Três camadas: as partículas, o véu que apaga a figura à
                        esquerda e o degrau que a separa da página.
                        Só no desktop, e montada por media query em JS: a contagem de partículas se faz uma vez, no
                        tamanho do canvas, e escondida por CSS ela nasceria no piso e ficaria rala pelo resto da sessão. */}
                    {bannerNaColuna && (
                        <div className="pointer-events-none absolute -top-4 -bottom-6 left-1/2 col-span-full row-start-1 row-end-2 max-h-99 w-screen -translate-x-1/2 self-stretch overflow-hidden [mask-image:linear-gradient(to_bottom,black_55%,transparent_100%),linear-gradient(to_right,transparent_0%,black_38%)] [mask-composite:intersect] [-webkit-mask-image:linear-gradient(to_bottom,black_55%,transparent_100%),linear-gradient(to_right,transparent_0%,black_38%)] [-webkit-mask-composite:source-in]">
                            <CampoDeParticulas className="pointer-events-none absolute inset-0 size-full" />
                            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--color-bg-primary),transparent)]" />
                            <div className="absolute inset-0 bg-alpha-black/2 dark:bg-black/15" />
                        </div>
                    )}

                    {/* Primeira linha da grade: o nome e os campos do cabeçalho, que é o que a faixa mede. As três
                        peças dizem onde moram, em vez de deixar a grade colocar: com duas linhas declaradas, a
                        colocação automática punha a segunda coluna da primeira linha antes da segunda linha. */}
                    {/* A abertura é uma tela inteira (EVT-213), em qualquer largura: de onde ela começa até a dobra, com os
                        campos no alto, na altura do pôster. O resto do formulário começa depois da dobra, nunca nela: a
                        altura desconta o lugar onde a coluna começa (medido) e o espaço até a parte 2. Na edição o
                        evento já respondeu à abertura, e a tela abre inteira, sem a dobra. */}
                    <div
                        ref={colunaDaAbertura}
                        // Os campos ficam no alto, com o pôster, como a tela de início aprovada pelo Victor; a altura que sobra
                        // fica embaixo deles e só serve para empurrar a parte 2 para depois da dobra. Recolhida no cartão, a
                        // coluna tem só a altura dele, e o Quando vem logo embaixo.
                        className="relative flex min-w-0 flex-col gap-8 lg:col-start-1 lg:row-start-1"
                        // A abertura ocupava a tela inteira, até a dobra, para a parte 2 nascer depois dela (EVT-213); desde
                        // EVT-215 a parte 2 só existe depois do Continuar, e a primeira parte tem a altura dos campos.
                        // style={editando || mostrarResumo ? undefined : { minHeight: "calc(100dvh - var(--abertura-topo, 10rem) - 2rem)" }}
                    >
                        {/* Abaixo do desktop, o pôster vem antes do nome, pequeno e centralizado; a galeria embaixo dele (EVT-80, EVT-185, EVT-191). */}
                        {!bannerNaColuna && <CampoBanner {...propsDoBanner} compacto />}

                        {mostrarResumo ? (
                            <ResumoDaAbertura
                                nome={f.nome}
                                // tipo={f.tipo === "futebol" ? null : f.tipoDefinido ? (f.formato === "recorrente" ? "sessoes" : f.formato) : null}
                                // Sem a escolha de datas (EVT-217), o cartão não tem a linha do tipo.
                                tipo={null}
                                local={f.local ? [f.local.nome, f.local.cidade].filter(Boolean).join(", ") : ""}
                                // O cartão resume a primeira parte: no entretenimento o programa mora na Venda desde EVT-215.
                                programa={f.tipo !== "show" && f.programasMembrosIds.length ? textoDosProgramas : ""}
                                quando={textoDoQuando(f.inicio, f.fim, f.tipo === "futebol")}
                                // onAbrir={() => trocarAbertura(false)}
                                onAbrir={editarAbertura}
                            />
                        ) : (
                        <>

                        {/* O nome é o título da página: um campo sem caixa, no tamanho de título, 48 px no desktop largo (EVT-85, EVT-87, EVT-182).
                            Uma caixa de digitar em todo tipo de evento: no futebol ela já chega escrita pelo confronto, e a dica diz isso
                            enquanto os times não foram escolhidos, mas quem precisar renomear escreve por cima (EVT-200). */}
                        {/* O nome grudava no alto e encolhia com a rolagem até a faixa (substituído no mesmo dia, EVT-213):
                        <div ref={marcoDoNome} aria-hidden="true" className="-mb-8 h-0" />
                        <div className={cx("sticky z-20 flex flex-col gap-1.5", aberturaFora && "pointer-events-none")}
                            style={{ top: `calc(var(--bs-header-offset, 0px) + ${TOPO_DO_NOME}px)` }}>
                            <div className="[--encolher:0.333] md:[--encolher:0.556] lg:[--encolher:0.667]"
                                style={{ transformOrigin: "left top",
                                    transform: "translateX(calc(16px * var(--abertura-p, 0))) scale(calc(1 - var(--encolher) * var(--abertura-p, 0)))",
                                    opacity: "calc(5 - 5 * var(--abertura-p, 0))" }}> */}
                        <div className="flex flex-col gap-1.5" data-erro={erros.nome ? "" : undefined}>
                            {/* Nome comprido quebra em quantas linhas precisar, inteiro, sem reticências (EVT-186). O nome continua
                                sendo uma linha só: Enter não quebra e quebra colada vira espaço (CEV-04). */}
                            {/* O nome é o mesmo do cartão do resumo: na troca de tela ele vai daqui até lá (EVT-213). */}
                            <div className="w-fit max-w-full" style={{ viewTransitionName: "abertura-nome" }}>
                            <AriaTextField
                                aria-label="Nome do evento"
                                // Ao abrir a tela, o cursor já está no nome — no futebol ele começa no mandante (EVT-87).
                                autoFocus={f.tipo !== "futebol"}
                                value={f.nome}
                                onChange={(v) => {
                                    const nome = v.replace(/\s*[\r\n]+\s*/g, " ");
                                    setF((a) => ({ ...a, nome, nomeEditado: nome.length > 0 }));
                                }}
                                isInvalid={!!erros.nome}
                            >
                                <AriaTextArea
                                    ref={campoDoNome}
                                    id="nome-do-evento"
                                    rows={1}
                                    // No futebol a dica diz de onde o nome vem, enquanto ele ainda não pode vir dali;
                                    // com os dois times escolhidos, o campo vazio é um nome a escrever como qualquer outro.
                                    placeholder={f.tipo === "futebol" && !(f.mandanteId && f.visitanteId) ? "Escolha o time mandante e o visitante" : "Nome do evento"}
                                    // No próprio campo, e não no TextField: é o foco do elemento que diz se o vazio é
                                    // alguém digitando ou um pedido de volta ao confronto (EVT-200).
                                    onFocus={() => setNomeFocado(true)}
                                    onBlur={() => setNomeFocado(false)}
                                    onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
                                    className="block w-full resize-none overflow-hidden bg-transparent text-display-xs font-semibold text-primary caret-fg-brand-primary outline-hidden [field-sizing:content] placeholder:text-placeholder md:text-display-md lg:text-display-lg"
                                />
                            </AriaTextField>
                            </div>
                            {(() => {
                                // Evento com vendas: o nome troca o link de compra já divulgado (EVT-150, EVT-122).
                                const dica = erros.nome ?? (nomeMudou && vendidos > 0 ? "O link de compra muda com o nome, e o link já divulgado para de funcionar." : undefined);
                                return dica ? <p className={cx("text-sm", erros.nome ? "text-error-primary" : "text-tertiary")}>{dica}</p> : null;
                            })()}
                        </div>

                        {/* Tudo o que a abertura tem além do nome sai junto na troca para o cartão, e volta junto (EVT-214).
                            O local e o tipo escolhido têm nome próprio e viajam até o cartão; o resto some subindo. */}
                        {/* gap-6 desde EVT-216, o respiro entre seções da régua (era gap-8). */}
                        <div className="flex flex-col gap-6" style={{ viewTransitionName: "abertura-campos" }}>
                        {/* Futebol: os times logo abaixo do nome, lado a lado; campeonato e programa de membros embaixo. */}
                        {f.tipo === "futebol" && (
                            <div className="flex flex-col gap-4">
                                <Grade>
                                    {/* Times: a própria organização e os clubes do ranking da CBF, que vêm do back-end; só vale escolher da
                                        lista, sem "Adicionar" (EVT-187). */}
                                    <CampoOpcaoDaOrganizacao
                                        id="campo-mandante"
                                        label="Time mandante"
                                        busca={BUSCA_DE_TIME}
                                        opcoes={times}
                                        valor={f.mandanteId}
                                        onChange={(v) => set("mandanteId", v)}
                                        nada="Nenhum time com esse nome."
                                        erroSolto="Escolha um time da lista."
                                        placeholder={carregando ? listaDaOrganizacao : "Busque o time"}
                                        isDisabled={carregando}
                                        erro={erros.mandante}
                                    />
                                    <CampoOpcaoDaOrganizacao
                                        id="campo-visitante"
                                        label="Time visitante"
                                        busca={BUSCA_DE_TIME}
                                        opcoes={times.filter((t) => t.id !== f.mandanteId)}
                                        valor={f.visitanteId}
                                        onChange={(v) => set("visitanteId", v)}
                                        nada="Nenhum time com esse nome."
                                        erroSolto="Escolha um time da lista."
                                        placeholder={carregando ? listaDaOrganizacao : "Busque o time"}
                                        isDisabled={carregando}
                                        erro={erros.visitante}
                                    />
                                </Grade>
                                <Grade>
                                    <CampoOpcaoDaOrganizacao
                                        id="campo-campeonato"
                                        label="Campeonato (Opcional)"
                                        opcoes={opcoes.dados?.campeonatos ?? []}
                                        valor={f.campeonatoId}
                                        onChange={(v) => set("campeonatoId", v)}
                                        nada="Nenhum campeonato com esse nome."
                                        erroSolto="Escolha um campeonato da lista."
                                        onSolto={setCampeonatoSolto}
                                        erro={erros.campeonato}
                                        placeholder={carregando ? listaDaOrganizacao : "Busque o campeonato"}
                                        isDisabled={carregando}
                                    />
                                    {campoProgramaDeMembros}
                                </Grade>
                            </div>
                        )}

                        {/* Esportivo: modalidade logo abaixo do nome. */}
                        {f.tipo === "esportivo" && (
                            <div className="sm:max-w-xs">
                                <CampoSelect label="Modalidade" opcoes={MODALIDADES} valor={f.modalidade} onChange={(v) => set("modalidade", v as Modalidade)} placeholder="Selecione" erro={erros.modalidade} />
                            </div>
                        )}

                        {/* Programa de membros logo abaixo do nome, fora do futebol (nele já fica com os times): é o que
                            decide quais planos enxergam os ingressos, não como o evento vende, e na Venda ele ficava
                            longe da pergunta que o explica (reunião de 16/12 com a Viviane, EVT-198). */}
                        {/* No entretenimento ele desceu para a Venda em 20/12/2026 (pedido do Victor, EVT-215): é opcional e
                            diz quem vê os ingressos, não quem é o evento, e a primeira parte ficou com o que o define. No
                            esportivo continua aqui; no futebol, com os times.
                        {f.tipo !== "futebol" && <Grade>{campoProgramaDeMembros}</Grade>} */}
                        {/* Na ficha contínua (EVT-222) o programa volta para debaixo do nome também no entretenimento (pedido do
                            Victor em 20/12/2026: "Programa de membros depois do nome em entretenimento"), atrás de um "+", como
                            os outros opcionais; no esportivo, o mesmo "+", para o mesmo campo não ter dois jeitos. */}
                        {FICHA_CONTINUA ? (
                            f.tipo !== "futebol" && (
                                <>
                                    {/* Aberto, é uma linha da ficha como as outras, com o ícone ao lado (pedido do Victor no mesmo
                                        dia: "não segue o mesmo padrão dos outros labels com ícone do lado"); o rótulo e a ajuda
                                        são os da linha. Era `<div className="sm:max-w-sm">{campoProgramaDeMembros}</div>`, com o
                                        rótulo do próprio campo, e o "+" sumia de uma vez em vez de deslizar. */}
                                    <Surgir visivel={programaAberto} gap={32} troca>
                                        <LinhaDaFicha
                                            solta
                                            icone={Users01}
                                            rotulo="Programa de membros (Opcional)"
                                            id="rotulo-programa"
                                            ajuda="Ao selecioná-los, os planos de cada programa poderão ser usados para configurar a visibilidade dos ingressos."
                                        >
                                            <div className="label:hidden sm:max-w-sm">{campoProgramaDeMembros}</div>
                                        </LinhaDaFicha>
                                    </Surgir>
                                    <Surgir visivel={!programaAberto} gap={32} troca>
                                        <div className="flex">
                                            <Button
                                                size="sm"
                                                color="link-gray"
                                                iconLeading={Plus}
                                                aria-label="Adicionar programa de membros"
                                                onClick={() => abrir("programa", "#campo-programa button.w-full")}
                                            >
                                                Programa de membros
                                            </Button>
                                        </div>
                                    </Surgir>
                                </>
                            )
                        ) : (
                            f.tipo === "esportivo" && <Grade>{campoProgramaDeMembros}</Grade>
                        )}

{/* A ficha do evento (EVT-216, pedido do Victor em 20/12/2026: "a forma como os campos aparecem e estão dispostos
                            não me agrada"): Onde, Datas e Quando num cartão só, uma linha para cada, separadas por divisor, com
                            o ícone e o rótulo em cima, como a ficha do Luma e o cartão do resumo. Saíram os títulos soltos
                            ("Onde", a pergunta das datas, "Quando") e os blocos com respiros diferentes entre si. No futebol a
                            ficha não tem Datas: ele é sempre de um dia (EVT-174). Antes, cada bloco era solto: */}
                        {/* ANTES (até 20/12/2026, EVT-216):
                                                {/ * Onde: um campo só, sem cartão, como no layout novo. As entradas do local saíram do cadastro (EVT-166).
                            O código SEFAZ mora aqui dentro, na mesma linha do endereço a partir do md: é o local que faz a
                            pergunta existir, e na mesma linha os dois são lidos como uma pergunta só (EVT-202). O título "Onde"
                            fica dentro da coluna do endereço, e não acima da linha: é isso que o põe na altura do rótulo ao lado. * /}
                        <section className="flex w-full flex-col gap-4 md:flex-row md:items-start md:gap-0">
                            <div className="flex min-w-0 flex-1 flex-col gap-3">
                                <h2 className="text-lg font-semibold text-primary">Onde</h2>
                                <div id="campo-local" data-erro={erros.local ? "" : undefined} style={f.local ? { viewTransitionName: "abertura-local" } : undefined}>
                                    <CampoLocal valor={f.local} onChange={(v) => set("local", v)} erro={erros.local} />
                                </div>
                            </div>
                            <CampoSefaz
                                valor={f.codigoSefaz}
                                onChange={(v) => set("codigoSefaz", v)}
                                local={f.local}
                                // Gravado uma vez, o código não muda: a API só sabe criar (EVT-202).
                                somenteLeitura={editando && !!inicial.codigoSefaz}
                            />
                        </section>

                        {/ * Tipo de evento (EVT-213) e, logo embaixo, as datas que ele desenha (EVT-215): a mesma decisão, numa
                            etapa só. Antes o tipo fechava a primeira parte e as datas abriam a segunda, e o "Dividir em
                            sessões" de lá mudava o cartão de cá. O futebol não pergunta o tipo: é sempre de um dia
                            (EVT-174), e o Quando tem título próprio. * /}
                        {f.tipo !== "futebol" ? (
                            <div className="flex flex-col gap-6">
                                <div id="campo-tipo-de-evento" data-erro={erros.tipoDeEvento ? "" : undefined}>
                                    <CampoTipoDeEvento valor={f.tipoDefinido ? (f.formato === "recorrente" ? "sessoes" : (f.formato as TipoDeEvento)) : null} onChange={escolherTipoDeEvento} erro={erros.tipoDeEvento} />
                                </div>
                                <Surgir visivel={f.tipoDefinido || editando} gap={24}>
                                    {campoQuando}
                                </Surgir>
                            </div>
                        ) : (
                            <section className="flex flex-col gap-3">
                                <h2 className="text-lg font-semibold text-primary">Quando</h2>
                                {campoQuando}
                            </section>
                        )}

                        {/ * O Continuar (EVT-215), no fluxo da página, logo depois da última pergunta, e não numa barra fixa:
                            é a única ação da primeira parte e o sinal de que existe uma segunda. O rótulo diz o que vem. * /}
                        {!editando && (
                            <div>
                                <Button size="lg" color="primary" iconTrailing={ArrowRight} onClick={continuar} className="w-full sm:w-auto">
                                    {rotuloDoContinuar}
                                </Button>
                            </div>
                        )}
                        */}
                        {/* Sem o cartão em volta desde o mesmo dia (pedido do Victor: "e se tira essa box gigante também,
                            tirando o padding"): as linhas ficam soltas na página, só com o divisor entre elas, e alinhadas ao
                            nome. Era
                            `className="flex flex-col divide-y divide-secondary rounded-2xl bg-primary px-5 ring-1 ring-secondary md:px-6"`. */}
                        {/* Sem divisor na ficha contínua (EVT-222): as linhas se agrupam pelo espaço. */}
                        {/* O Onde e o Quando num container só (20/12/2026, pedido do Victor: "estou sentindo falta é o
                            agrupamento dos campos em containers [...] o background pode ser um branco com 5% de opacidade"):
                            o lugar e a hora são a mesma pergunta, quando e onde o evento acontece. Branco a 5% no escuro pelo
                            `alpha-black`, que o DS inverte no tema escuro; no claro, preto a 5%. Translúcido, a textura do
                            topo passa por ele. Era `cx("flex flex-col", !FICHA_CONTINUA && "divide-y divide-secondary")`. */}
                        <div className={cx("flex flex-col", FICHA_CONTINUA ? CONTAINER_DA_FICHA : "divide-y divide-secondary")}>
                            {/* O código SEFAZ voltou para o lado do local no mesmo dia (pedido do Victor: "gostava no estilo
                                anterior, em que o código SEFAZ ficava do lado do campo"): a linha fica mais baixa, e o rótulo
                                dele mora na linha do "Onde". Continua sendo o local que faz a pergunta existir (EVT-202). */}
                            <LinhaDaFicha
                                icone={MarkerPin01}
                                rotulo="Onde"
                                id="rotulo-onde"
                                // No bloco do local (20/12/2026, desfeito no mesmo dia), sem o rótulo à vista: `semRotulo`.
                                aoLado={
                                    <CampoSefaz
                                        valor={f.codigoSefaz}
                                        onChange={(v) => set("codigoSefaz", v)}
                                        local={f.local}
                                        // Gravado uma vez, o código não muda: a API só sabe criar (EVT-202).
                                        somenteLeitura={editando && !!inicial.codigoSefaz}
                                        // Sem a coluna dos ícones e sem o rótulo "Onde" (20/12/2026, desfeito no mesmo dia), o rótulo
                                        // "Código SEFAZ" subia para cima da linha e o campo ficava na altura do bloco do local:
                                        // `md:col-start-2 md:row-start-1 md:-mt-8`.
                                        // Sem a coluna dos ícones de novo (20/12/2026), a segunda coluna, com o rótulo na linha do "Onde".
                                        // Com o ícone era `col-span-2 sm:col-span-1 sm:col-start-2 md:col-start-3 md:row-span-2 md:row-start-1`.
                                        className="md:col-start-2 md:row-span-2 md:row-start-1"
                                    />
                                }
                                // O mapa do lugar na largura toda do Onde, embaixo do local e do código SEFAZ (20/12/2026, pedido do Victor: "coloque o mapa com largura de 100%").
                                embaixo={
                                    FICHA_CONTINUA ? (
                                        <>
                                            <Surgir visivel={!mapaAberto} gap={16} troca>
                                                <div className="flex">{botaoDoMapa}</div>
                                            </Surgir>
                                            {/* 4 px a mais de cada lado, devolvidos pela margem: o Surgir corta o que passa da
                                                borda, e o contorno de foco do X do canto ficava cortado (22/12/2026). */}
                                            <Surgir visivel={mapaAberto} gap={16} troca className="-mx-1 px-1">
                                                {blocoDoMapa}
                                            </Surgir>
                                        </>
                                    ) : undefined
                                }
                            >
                                {/* O mapa é do lugar, então mora perto do Onde (EVT-222, pedido do Victor em 20/12/2026: "mapa
                                    vira 'mapa do lugar' perto do onde"). Antes era a seção Mapa, depois da Venda. O "+" e o
                                    bloco aberto trocam de lugar deslizando, 16 px embaixo do local (8 px na primeira versão do mesmo dia). Era só o
                                    `{FICHA_CONTINUA && !mapaAberto && botaoDoMapa}`, com a linha do mapa depois do Onde. */}
                                {/* O "+" e o mapa saíram daqui para o `embaixo` da linha (20/12/2026, pedido do Victor: "coloque o mapa com largura de 100%"): na coluna do local, o mapa ficava
                                    da largura dela, com o código SEFAZ ao lado. Era, dentro de um `flex flex-col gap-4`, o local e:
                                {FICHA_CONTINUA && (
                                    <>
                                        <Surgir visivel={!mapaAberto} gap={16} troca>
                                            <div className="flex">{botaoDoMapa}</div>
                                        </Surgir>
                                        <Surgir visivel={mapaAberto} gap={16} troca>
                                            {blocoDoMapa}
                                        </Surgir>
                                    </>
                                )} */}
                                <div id="campo-local" data-erro={erros.local ? "" : undefined} style={f.local ? { viewTransitionName: "abertura-local" } : undefined}>
                                    <CampoLocal valor={f.local} onChange={(v) => set("local", v)} erro={erros.local} />
                                </div>
                                {/* O código SEFAZ embaixo do local, e não ao lado (EVT-216): ao lado ele espremia o endereço e
                                    pedia um ajuste de altura para os dois rótulos se alinharem. Continua sendo o local que
                                    faz a pergunta existir (EVT-202).
                                <CampoSefaz
                                    valor={f.codigoSefaz}
                                    onChange={(v) => set("codigoSefaz", v)}
                                    local={f.local}
                                    somenteLeitura={editando && !!inicial.codigoSefaz}
                                    empilhado
                                /> */}
                            </LinhaDaFicha>
                            {/* {FICHA_CONTINUA && linhaDoMapa}  (o mapa aberto mora dentro do Onde) */}
                            {/* A linha Datas saiu em EVT-217 (20/12/2026, pedido do Victor): um dia ou vários, qualquer evento
                                pode ter sessões, então a escolha entre Data única, Datas específicas e Temporada não dizia
                                nada que o Quando e o "Dividir em sessões" não digam. Volta quando o recorrente voltar, com
                                Evento único e Evento recorrente. Era:
                            {f.tipo !== "futebol" && (
                                <LinhaDaFicha icone={Calendar} rotulo="Datas" id="rotulo-datas">
                                    <div id="campo-tipo-de-evento" data-erro={erros.tipoDeEvento ? "" : undefined}>
                                        <CampoTipoDeEvento
                                            valor={f.tipoDefinido ? (f.formato === "recorrente" ? "sessoes" : (f.formato as TipoDeEvento)) : null}
                                            onChange={escolherTipoDeEvento}
                                            erro={erros.tipoDeEvento}
                                            rotuladoPor="rotulo-datas"
                                        />
                                    </div>
                                </LinhaDaFicha>
                            )} */}
                            {/* O Quando está sempre à vista (EVT-216, EVT-217). Era
                            `{(f.tipo === "futebol" || f.tipoDefinido || editando) && (`. */}
                            <LinhaDaFicha icone={Clock} rotulo="Quando" id="rotulo-quando" grupo>
                                {/* Um bloco só, com fundo, para o Início, o Fim e o "Dividir em sessões" (20/12/2026, pedido do
                                    Victor, com o Luma de referência), sem o rótulo à vista (`semRotulo`). O bloco
                                    voltou atrás no mesmo dia (pedido do Victor: "volte os campos ao que eram, a faixa etária tá cortada"). Era:
                                <div className="flex flex-col gap-3 rounded-xl bg-secondary p-3"> */}
                                {campoQuando}
                                {/* A abertura dos portões e a entrada até moram aqui, com os horários do evento, e não no "Antes de
                                    ir" (21/12/2026, critique do Wander: "abertura de portões é parte dos horários lá em cima. Com
                                    certeza"). Opcionais, atrás do "+", como o mapa do lugar no Onde; já respondidas, abertas. Um
                                    `div` só, para o vão do Quando não mudar quando um sai e o outro entra. */}
                                {/* Desde o mesmo dia (pedido do Victor: "4 etapas"), as duas viraram linhas da linha do tempo do
                                    Quando, antes do Início e depois do Fim (`portoes`); aqui fica só o "+". Antes, uma grade de
                                    dois campos embaixo dos horários: */}
                                {perguntasDoQuando.length > 0 && (
                                    <div>
                                        {/* <Surgir visivel={portoesAbertos}>
                                            <div id="campo-portoes" className="grid gap-4 sm:grid-cols-2">
                                                {/ * O rótulo fora do campo: dentro, ele ficava na largura da hora e quebrava em duas linhas. * /}
                                                {perguntasDoQuando.map((p) => (
                                                    <div key={p.id} id={`pergunta-${p.id}`} className="flex min-w-0 flex-col gap-1.5">
                                                        <span id={`rotulo-${p.id}`} className="text-sm font-medium text-secondary">
                                                            {rotuloDaPergunta(p, ctxAntesDeIr)}
                                                        </span>
                                                        <RespostaDaPergunta
                                                            pergunta={p}
                                                            resposta={f.antesDeIr?.[p.id]}
                                                            ctx={ctxAntesDeIr}
                                                            mostrarErro={!!erros.antesDeIr}
                                                            rotuladoPor={`rotulo-${p.id}`}
                                                            onChange={respostaDoAntesDeIr(p)}
                                                        />
                                                    </div>
                                                ))}
                                            </div>
                                        </Surgir> */}
                                        <Surgir visivel={portoesFaltando.length > 0} troca>
                                            <div>
                                                {/* Era "Adicionar abertura dos portões", com o foco em `#campo-portoes input`; depois,
                                                    "Adicionar horário dos portões" sempre, abrindo as duas (`abrir("portoes", …)`). */}
                                                <Button id="adicionar-portoes" size="sm" color="link-gray" iconLeading={Plus} onClick={abrirPortoes}>
                                                    {rotuloDoMaisPortoes}
                                                </Button>
                                            </div>
                                        </Surgir>
                                    </div>
                                )}
                                {/* As sessões entram por um interruptor (EVT-217): a maioria dos eventos tem um horário só
                                    (Wander, 18/12/2026), e desligar volta atrás, o que o botão de 18/12 não deixava. Alinhado
                                    aos rótulos Início e Fim, como a frase. */}
                                {/* O interruptor saiu no mesmo dia (pedido do Victor: "esse toggle não me convence"): interruptor
                                    é para ajuste que vale na hora, e esta escolha só vale no Continuar (NN/g). Era:
                                {f.tipo !== "futebol" && !ehRecorrente(f) && (
                                    <Toggle
                                        size="sm"
                                        className="max-w-full pl-5.5"
                                        label={f.tipo === "esportivo" ? "Dividir em largadas" : "Dividir em sessões"}
                                        hint={f.tipo === "esportivo" ? "Cada largada tem horário e ingressos próprios." : "Cada sessão tem horário e ingressos próprios."}
                                        isSelected={f.formato === "sessoes"}
                                        onChange={alternarSessoes}
                                    />
                                )} */}
                                {/* O botão abre o próprio cronograma aqui, embaixo das datas (20/12/2026, pedido do Victor:
                                    "o botão dividir em sessões pode ser o que já mostra as configurações na tela"). Antes ele
                                    virava a etiqueta "Em sessões", e o cronograma ficava para a segunda parte. */}
                                {/* No futebol também desde EVT-221. Era `{f.tipo !== "futebol" && !ehRecorrente(f) && (`. */}
                                {/* Na recorrência criada pelas sessões (mais de 8 dias), o "Dividir em sessões" continua marcado e
                                    mostra a repetição com o calendário no lugar do cronograma (21/12/2026). Era `{!ehRecorrente(f) && (`
                                    e `ligado={f.formato === "sessoes"}`. */}
                                {/* Sem o "Dividir em sessões" desde EVT-235 (28/12/2026, pedido do Victor, com os prints "default",
                                    "intervalo selecionado", "selecionando sessão" e "sessão adicionada": "tire o dividir em sessões,
                                    mantenha as diferentes configurações de sessões"). Escolhido o intervalo, a lista de dias desliza
                                    para baixo do Início e do Fim, na largura toda do Quando, e com mais de 8 dias (show ou festa) os
                                    horários por dia da semana entram no lugar dela. Era o checkbox, com o conteúdo recuado:
                                    <DividirEmSessoes
                                        ligado={f.formato === "sessoes" || ehRecorrente(f)}
                                        esportivo={f.tipo === "esportivo"}
                                        onMudar={alternarSessoes}
                                        opcao={reservasEntreSessoes || undefined}
                                    > */}
                                {(!ehRecorrente(f) || !editando) && (
                                    /* A lista só aparece com o início inteiro (data e hora) e a data do fim, para já nascer com a primeira sessão (28/12/2026,
                                    pedido do Victor: "quando eu adicionar um intervalo até 8 dias, a primeira sessão já vem criada com a
                                    data e horário inicial"). Antes bastavam as duas datas, e escolhê-las antes da hora mostrava o dia
                                    do início sem sessão. */
                                    <Surgir
                                        visivel={ehRecorrente(f) || (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(f.inicio) && /^\d{4}-\d{2}-\d{2}/.test(f.fim))}
                                        gap={16}
                                        className="-mx-2 px-2"
                                    >
                                        {reservasEntreSessoes && <div className="pb-3">{reservasEntreSessoes}</div>}
                                        {/* O compartilhar reservas logo abaixo do "Dividir em sessões", antes da lista ou dos horários (21/12/2026,
                                            pedido do Victor: "o checkbox de compartilhar reservas deve ficar abaixo do dividir em sessões quando
                                            esse for selecionado"), alinhado com ele, sem recuo ("pode ficar alinhado com o de cima"): vai em
                                            `opcao`. Antes, recuado, era o primeiro filho:
                                            `{reservasEntreSessoes && <div className="pb-4">{reservasEntreSessoes}</div>}`. */}
                                        {ehRecorrente(f) ? (
                                            <div className="flex flex-col gap-3" data-erro={tentou && erros.recorrencia ? "" : undefined}>
                                                {/* Saiu a frase de apoio (21/12/2026, pedido do Victor):
                                                <p className="text-sm text-tertiary">Mais de {LIMITE_DO_CRONOGRAMA} dias: as sessões se repetem por dia da semana.</p> */}
                                                {repeticaoDaAgenda}
                                                {/* {reservasEntreSessoes} (no fim dos horários até o pedido do Victor de 21/12/2026: subiu para o topo) */}
                                            </div>
                                        ) : (
                                        <div id="campo-sessoes" className="flex flex-col gap-2" data-erro={erros.sessoes ? "" : undefined}>
                                            {f.inicio ? (
                                                <CronogramaDeSessoes
                                                    inicio={f.inicio}
                                                    // Sem fim ainda, o cronograma mostra só o dia de início.
                                                    fim={f.fim || f.inicio}
                                                    sessoes={f.sessoesExtras}
                                                    onChange={(sessoesExtras) => set("sessoesExtras", sessoesExtras)}
                                                    item={itemDoCronograma}
                                                    onMapaDoDia={f.mapaTipo === "assentos" && f.mapaId ? setMapaDaData : undefined}
                                                    diasComBloqueio={f.sessoesExtras
                                                        .filter((x) => (bloqueiosDoMapa[`sessao-${x.id}`] ?? []).length > 0)
                                                        .map((x) => x.valor.slice(0, 10))}
                                                />
                                            ) : (
                                                <p className="text-sm text-tertiary">Os dias aparecem aqui quando o início tiver data.</p>
                                            )}
                                            {erros.sessoes && <p className="text-sm text-error-primary">{erros.sessoes}</p>}
                                            {/* {reservasEntreSessoes && <div className="pt-3">{reservasEntreSessoes}</div>} (no fim da lista até o
                                                pedido do Victor de 21/12/2026: subiu para logo abaixo do "Dividir em sessões") */}
                                          <EditorDoDia
                                              aberto={mapaDaData !== null}
                                              titulo={mapaDaData ? `Mapa de ${new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "numeric", month: "short" }).format(new Date(`${mapaDaData}T12:00`))}` : ""}
                                              nomeDoMapa={mapasDaOrg.find((m) => m.id === f.mapaId)?.label ?? "escolhido"}
                                              mapaId={f.mapaId}
                                              sessoes={f.sessoesExtras
                                                  .filter((x) => x.valor.slice(0, 10) === mapaDaData && /T\d{2}:\d{2}/.test(x.valor))
                                                  .sort((a, b) => a.valor.localeCompare(b.valor))
                                                  .map((x) => ({ chave: `sessao-${x.id}`, hora: x.valor.slice(11, 16) }))}
                                              todasAsSessoes={f.sessoesExtras.filter((x) => /T\d{2}:\d{2}/.test(x.valor)).map((x) => `sessao-${x.id}`)}
                                              bloqueios={bloqueiosDoMapa}
                                              onSalvar={(b) => {
                                                  setBloqueiosDoMapa(b);
                                                  setMapaDaData(null);
                                              }}
                                              onFechar={() => setMapaDaData(null)}
                                          />
                                        </div>
                                        )}
                                    </Surgir>
                                )}
                                {/* </DividirEmSessoes> */}
                                {/* </div> (o fim do bloco do Quando) */}
                            </LinhaDaFicha>
                        </div>

                        {/* O Continuar (EVT-215), no fluxo da página, logo depois da ficha, e não numa barra fixa: é a única
                            ação da primeira parte e o sinal de que existe uma segunda. O rótulo diz o que vem. Na largura da
                            coluna desde EVT-216, como o "Criar evento" do Luma: fecha a ficha. Era `className="w-full sm:w-auto"`. */}
                        {/* Sem o Continuar desde EVT-220: a página é uma só, e quem fecha é o "Criar evento" do rodapé. */}
                        {!editando && EM_DUAS_PARTES && (
                            <Button size="lg" color="primary" iconTrailing={ArrowRight} onClick={continuar} className="w-full">
                                {rotuloDoContinuar}
                            </Button>
                        )}
                        </div>
                        </>
                        )}
                    </div>

                    {/* Segunda parte (EVT-215): as sessões, quando há, e o resto do formulário. Só existe depois do
                        Continuar. Antes (EVT-213) ela nascia com o nome e o tipo ditos, depois da dobra:
                    <Surgir visivel={parte2Visivel} gap={32} className="relative min-w-0 lg:col-start-1 lg:row-start-2"> */}
                    {mostrarParte2 && (
                    // Na ficha contínua (EVT-222), os 48 px entre as seções também separavam a ficha do Sobre o evento. Com os
                    // containers (20/12/2026), 32 px entre um e outro, os da grade: o fundo já agrupa. Era `FICHA_CONTINUA && "mt-4"`.
                    <div className="relative min-w-0 lg:col-start-1 lg:row-start-2">
                      {/* Na troca de tela, a parte 2 sobe aparecendo, e desce sumindo na volta. É ela que recebe o foco
                          depois do Continuar. */}
                      <div ref={parte2Ref} tabIndex={-1} role="region" aria-label="Detalhes do evento" className={cx("flex min-w-0 flex-col outline-hidden", "gap-8") /* Era `FICHA_CONTINUA ? "gap-12" : "gap-8"`, antes dos containers. */} style={{ viewTransitionName: "parte-2" }}>
                        {/* O Quando subiu para a primeira parte em 20/12/2026 (EVT-215), logo abaixo de como serão as datas
                            (o miolo dele é o `campoQuando`). O "Dividir em sessões" que ficava embaixo dos horários saiu no
                            mesmo dia: repetia o cartão "Datas específicas", o mesmo estado dito de dois lugares, e com o
                            cartão logo acima um controle só basta. Era assim (18/12/2026, pedido do Victor e reunião com o
                            Wander):
                            <Surgir visivel={f.tipo !== "futebol" && inicioCompleto && f.formato !== "sessoes"} gap={16}>
                                <Button size="sm" color="secondary" iconLeading={Plus} onClick={abrirSessoes}>
                                    {f.tipo === "esportivo" ? "Dividir em largadas" : "Dividir em sessões"}
                                </Button>
                            </Surgir> */}


                        {/* As sessões em caixa própria, embaixo e fora do Quando (18/12/2026, pedido do Victor):
                            primeiro se diz quando o evento inteiro acontece, depois como ele se divide. A primeira
                            sessão já nasce da data e da hora de início, e o botão dali cria as outras. Desde
                            18/12/2026 a caixa só existe depois do "Dividir em sessões"; antes era
                            `visivel={f.tipo !== "futebol" && (inicioCompleto || emSessoes(f))}`. */}
                        {/* Escolhidas as "Datas específicas" antes do início, a caixa abria vazia: ela espera a primeira
                            sessão, que nasce do início (antes, `visivel={f.tipo !== "futebol" && f.formato === "sessoes"}`). */}
                        {/* A caixa das sessões saiu da segunda parte em 20/12/2026: o "Dividir em sessões" abre o cronograma
                            na primeira, embaixo do Início e do Fim. Era:
                        <Surgir visivel={f.tipo !== "futebol" && f.formato === "sessoes" && (inicioCompleto || f.sessoesExtras.length > 0)} gap={32}>
                            {/ * Caixa sem título (18/12/2026): a primeira linha já é uma sessão com a data e a hora, e um
                                "Sessões" em cima só repetiria o que se vê. Mesmo cartão das seções, sem o cabeçalho. * /}
                            {/ * Com título desde EVT-215: a caixa abre a segunda parte, longe dos dias, e o Continuar
                                prometeu "as sessões". Antes, colada no Quando, ela era um cartão sem cabeçalho:
                            <section className="flex flex-col gap-5 rounded-2xl bg-primary p-5 ring-1 ring-secondary md:p-6"> * /}
                            <Secao titulo={f.tipo === "esportivo" ? "Largadas" : "Sessões"}>
                                <div id="campo-sessoes" className="flex flex-col gap-4" data-erro={erros.sessoes ? "" : undefined}>
                                    {f.formato === "sessoes" ? (
                                        <>
                                            <CronogramaDeSessoes
                                                inicio={f.inicio}
                                                // Sem fim ainda (a pessoa apagou a data), o cronograma mostra só o dia de início.
                                                fim={f.fim || f.inicio}
                                                sessoes={f.sessoesExtras}
                                                onChange={(sessoesExtras) => set("sessoesExtras", sessoesExtras)}
                                                item={itemDoCronograma}
                                            />
                                            {/ * O convite do cronograma saiu (18/12/2026), então o erro se diz aqui, com ou sem sessão. * /}
                                            {erros.sessoes && <p className="text-sm text-error-primary">{erros.sessoes}</p>}
                                            {/ * Saiu em 18/12/2026 o "Voltar para um horário só": o evento sempre tem sessões, e a
                                                primeira é o próprio início, então não há a que voltar. * /}
                                        </>
                                    ) : null}
                                </div>
                            </Secao>
                        </Surgir> */}

                        {FICHA_CONTINUA ? (
                            <>
                                {/* Ficha contínua (EVT-222, 20/12/2026, pedido do Victor: o Onde e o Quando têm "visuais muito
                                    melhores que o restante, que parece um formulário extenso e cansativo de responder"). O resto da
                                    criação vira linhas da ficha, sem cartão e sem divisor, com os mesmos dados: escolha curta à vista
                                    em vez de lista (NN/g), campo na largura da resposta (Baymard) e o opcional atrás de um "+". O
                                    desenho de antes continua no outro lado deste ternário, com FICHA_CONTINUA desligada. */}
                                {/* No container da ficha desde 20/12/2026, com o título dentro. Era `cartao={false}` só. */}
                                {/* Só no show desde 22/12/2026: sem a idade, a categoria e as tags são as únicas linhas, e futebol e
                                    esportivo ficariam com a seção vazia. */}
                                {(comCategoria(f.tipo) || f.tipo === "show") && (
                                <Secao titulo="Sobre o evento" cartao={false} container>
                                    <div className="flex flex-col gap-8">
                                        {/* A idade e os menores foram para as Regras de entrada (22/12/2026, Victor: "Isso me faz pensar
                                            que a idade deveria ir para a regra de entrada e não sobre o evento"). Eram a primeira linha daqui. */}

                                        {comCategoria(f.tipo) && (
                                            // Até duas nas mesmas pílulas desde 20/12/2026 (pedido do Victor). Era rotulo="Categoria", com
                                            // `sugerindo={esperando.categoria}`, `linhasDe='[role="radiogroup"] > *'` e a principal em
                                            // `PilulasDeEscolha` (rotulo "Categoria principal", valor={f.categoriaId}, e o onChange tirava a
                                            // secundária quando ela virava a principal).
                                            <LinhaDaFicha solta icone={Tag01} rotulo="Categoria (até duas)" id="rotulo-categoria">
                                                <CampoSugerindo
                                                    id="campo-categoria"
                                                    rotulo="Categoria (até duas)"
                                                    ocultarRotulo
                                                    texto="Encontrando a categoria ideal…"
                                                    sugerindo={esperando.categoria || esperando.subcategoria}
                                                    linhasDe='[role="group"] > *'
                                                >
                                                    <div data-erro={erros.categoria && !esperando.categoria ? "" : undefined} className="flex flex-col gap-1.5">
                                                        <PilulasDeVarias
                                                            rotulo="Categoria, até duas"
                                                            comPrincipal
                                                            opcoes={opcoesDeCategoria}
                                                            valor={[f.categoriaId, f.subcategoriaId].filter(Boolean)}
                                                            // A primeira marcada vai como principal e a segunda como secundária: o evento ainda guarda as duas assim.
                                                            // A sazonal também marca a tag da data, e sai com ela (21/12/2026, Design Weekly). Era
                                                            // `onChange={(ids) => setF((a) => ({ ...a, categoriaId: ids[0] ?? "", subcategoriaId: ids[1] ?? "" }))}`.
                                                            onChange={(ids) => setF((a) => comTagsSazonais(a, ids))}
                                                            isDisabled={esperando.categoria || esperando.subcategoria}
                                                            isInvalid={!esperando.categoria && !!erros.categoria}
                                                        />
                                                        {/* Com duas, qual é a principal e o trocar, sem desmarcar (21/12/2026, Design Weekly, Wander: "a gente
                                                            já perde a referência de qual é a primeira"; Victor: trocar pedia desmarcar e marcar de novo). */}
                                                        <Surgir visivel={!!f.categoriaId && !!f.subcategoriaId && !esperando.categoria} gap={6}>
                                                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                                                <p className="text-sm text-tertiary">
                                                                    {/* "URL" e não "endereço", que se confunde com o endereço do local (21/12/2026, critique do
                                                                        Wander: "troca endereço por URL que fica mais fácil"). */}
                                                                    <span className="font-medium text-secondary">{rotuloDaCategoria(f.categoriaId)}</span> é a categoria principal e vai na URL do evento.
                                                                    {/* "é a categoria principal" desde 22/12/2026 (pedido do Victor). Era "é a principal". */}
                                                                </p>
                                                                <Button
                                                                    size="sm"
                                                                    color="link-gray"
                                                                    iconLeading={SwitchHorizontal01}
                                                                    onClick={() => setF((a) => ({ ...a, categoriaId: a.subcategoriaId, subcategoriaId: a.categoriaId }))}
                                                                >
                                                                    Trocar a principal
                                                                </Button>
                                                            </div>
                                                        </Surgir>
                                                        {/* O erro entra deslizando, como o dos campos do DS (critique de 20/12/2026, UI-VIS-008). Era
                                                            `{erros.categoria && !esperando.categoria && <p …>{erros.categoria}</p>}`. */}
                                                        <Surgir visivel={!!erros.categoria && !esperando.categoria} gap={6}>
                                                            <p className="text-sm text-error-primary">{erros.categoria}</p>
                                                        </Surgir>
                                                    </div>
                                                </CampoSugerindo>
                                                {/* A secundária é opcional e rara: fica atrás do "+" e abre como lista, para não repetir as dez
                                                    pílulas embaixo das primeiras. Desligada com SECUNDARIA_A_PARTE desde 20/12/2026. */}
                                                {SECUNDARIA_A_PARTE && (
                                                <>
                                                <Surgir visivel={secundariaAberta} gap={16} troca>
                                                    <div id="campo-secundaria" className="sm:max-w-xs">
                                                        <CampoSugerindo rotulo="Categoria secundária (Opcional)" texto="Vendo se cabe uma segunda categoria…" sugerindo={esperando.subcategoria}>
                                                            <CampoSelect
                                                                label="Categoria secundária (Opcional)"
                                                                ocultarLabel
                                                                opcoes={opcoesDeSubcategoria}
                                                                valor={f.subcategoriaId}
                                                                onChange={(v) => set("subcategoriaId", v === NENHUMA_SUBCATEGORIA.id ? "" : v)}
                                                                placeholder={
                                                                    esperando.subcategoria
                                                                        ? "Vendo se cabe uma segunda categoria…"
                                                                        : f.categoriaId
                                                                          ? "Escolha a secundária"
                                                                          : "Escolha a principal primeiro"
                                                                }
                                                                isDisabled={!f.categoriaId || esperando.subcategoria}
                                                            />
                                                        </CampoSugerindo>
                                                    </div>
                                                </Surgir>
                                                {/* O "+" entra deslizando quando a principal é escolhida e troca de lugar com o campo
                                                    (critique de 20/12/2026, UI-VIS-008): antes ele surgia e sumia de uma vez, e o que vinha
                                                    embaixo pulava 36 px. Era `{!secundariaAberta && f.categoriaId && (<Button …/>)}`. */}
                                                {/* Sempre no lugar, desabilitado até haver principal (20/12/2026, pedido do Victor para reservar o
                                                    espaço): quando a leitura do aprimorar escolhia a categoria, o "+" entrava no fim e a descrição
                                                    descia 36 px. Era `visivel={!secundariaAberta && !!f.categoriaId}`, sem `isDisabled`. */}
                                                <Surgir visivel={!secundariaAberta} gap={16} troca>
                                                    <div className="flex">
                                                        <Button
                                                            size="sm"
                                                            color="link-gray"
                                                            iconLeading={Plus}
                                                            isDisabled={!f.categoriaId}
                                                            onClick={() => abrir("secundaria", "#campo-secundaria button")}
                                                        >
                                                            Categoria secundária
                                                        </Button>
                                                    </div>
                                                </Surgir>
                                                </>
                                                )}
                                            </LinhaDaFicha>
                                        )}

                                        {/* Gênero e o que o público vai viver: a busca continua, e embaixo dela as primeiras que cabem no
                                            evento, para escolher num toque. */}
                                        {f.tipo === "show" && (
                                            <>
                                                <LinhaDaFicha solta icone={MusicNote01} rotulo="Gênero musical (Opcional)" id="rotulo-genero">
                                                    <CampoSugerindo rotulo="Gênero musical (Opcional)" ocultarRotulo texto="Descobrindo o que vai tocar…" sugerindo={esperando.genero}>
                                                        <CampoDeTags
                                                            rotulo="Gênero musical (Opcional)"
                                                            grupos={["genero"]}
                                                            placeholder={esperando.genero ? "Descobrindo o que vai tocar…" : "Busque o gênero"}
                                                            vazio="Nenhum gênero com esse nome."
                                                            isDisabled={esperando.genero}
                                                            atalhos
                                                            categoria={f.categoriaId}
                                                            {...propsDasTags}
                                                        />
                                                    </CampoSugerindo>
                                                </LinhaDaFicha>
                                                <LinhaDaFicha solta icone={Stars02} rotulo="O que o público vai viver (Opcional)" id="rotulo-vivido">
                                                    <CampoSugerindo rotulo="O que o público vai viver (Opcional)" ocultarRotulo texto="Vendo o que o público vai viver…" sugerindo={esperando.vivido}>
                                                        <CampoDeTags
                                                            rotulo="O que o público vai viver (Opcional)"
                                                            grupos={["ocasiao", "sazonal", "comodidade"]}
                                                            placeholder={esperando.vivido ? "Vendo o que o público vai viver…" : "Busque o que o evento tem"}
                                                            vazio="Nada com esse nome."
                                                            isDisabled={esperando.vivido}
                                                            atalhos
                                                            categoria={f.categoriaId}
                                                            {...propsDasTags}
                                                        />
                                                    </CampoSugerindo>
                                                </LinhaDaFicha>
                                            </>
                                        )}

                                        {/* A descrição foi para depois do "Antes de ir", numa seção própria (21/12/2026, pedido do
                                            Victor: "Vendo os campos no cadastro, a descrição deveria vir depois do antes de ir"): o
                                            "Gerar com a IA" usa as respostas de lá. Era a última linha do "Sobre o evento":
                                        <LinhaDaFicha solta icone={AlignLeft} rotulo="Descrição" id="rotulo-descricao">
                                            {campoDescricao(true)}
                                        </LinhaDaFicha> */}

                                        {/* O Instagram saiu do formulário no mesmo dia (pedido do Victor: "Pode tirar o instagram também"), na
                                            criação e na edição; o perfil já gravado continua no evento. Era:
                                        <Surgir visivel={instagramAberto} gap={32}>
                                            <LinhaDaFicha solta icone={AtSign} rotulo="Instagram (Opcional)" id="rotulo-instagram">
                                                {campoDoInstagram(true)}
                                            </LinhaDaFicha>
                                        </Surgir>
                                        {!instagramAberto && (
                                            <div className="flex flex-wrap gap-x-6 gap-y-2 sm:pl-8">
                                                <Button size="sm" color="link-gray" iconLeading={Plus} aria-label="Adicionar o Instagram do evento" onClick={() => abrir("instagram", "#campo-instagram input")}>
                                                    Instagram
                                                </Button>
                                            </div>
                                        )} */}
                                    </div>
                                </Secao>
                                )}

                                {/* O "Antes de ir" (EVT-223, 21/12/2026, pedido do Victor a partir da proposta do Fran): o núcleo do
                                    documento "Descrição eventos" em perguntas de resposta pronta, todas obrigatórias na criação, com
                                    o "Não informar" de escape. As respostas montam o bloco da página do evento (o esboço do Fran), que
                                    o "Ver na página" mostra. Mais curto no mesmo dia ("parece muito longo de preencher"): cinco ou seis
                                    perguntas em vez de nove, e as horas em par, como início e fim. Antes, uma por linha, com 32 px
                                    entre elas ("flex flex-col gap-8"). */}
                                {/* Em todo tipo desde 22/12/2026: a idade vale para todos. As perguntas do Antes de ir continuam só
                                    onde ele existe (`comAntesDeIr`). Era `{comAntesDeIr(f.tipo) && (`. */}
                                {(
                                    <Secao
                                        // "Regras de entrada" desde 22/12/2026 (Victor: "Esse nome 'Antes de ir' também não faz muito
                                        // sentido"). Sobraram o documento, os itens proibidos e o contato: o que vale na porta e a
                                        // quem perguntar. Era titulo="Antes de ir".
                                        titulo="Regras de entrada"
                                        // Sem a frase e sem o "Ver na página" desde 22/12/2026 (pedido do Victor: "em 'Antes de
                                        // ir', remova 'Ver na página' e 'Opcional. Vai para a página do evento; o que ficar em
                                        // branco fica de fora.'"). A página inteira continua no olho da faixa do link. Eram:
                                        // descricao="Opcional. Vai para a página do evento; o que ficar em branco fica de fora."
                                        // acao={<Button size="sm" color="link-gray" iconLeading={Eye} onClick={() => setVerAntesDeIr(true)}>Ver na página</Button>}
                                        // Sem o "Faltam N" desde o critique de 21/12/2026: as perguntas são opcionais. Era um
                                        // `<span aria-live="polite">` com "Faltam N" ou "Tudo respondido" antes do "Ver na página".
                                        cartao={false}
                                        container
                                    >
                                        {/* Aqui só o que não tem lugar natural no resto do formulário (`lugar`): os portões foram para o
                                            Quando e os menores para a idade mínima. Era `perguntasQueValem(ctxAntesDeIr).map(…)`. */}
                                        <div className="flex flex-col gap-6">
                                        {/* A idade mínima e, embaixo dela, os checkboxes: os menores e o documento (22/12/2026, pedido do
                                            Victor: "aí listamos idade mínima, checkbox da idade e checkbox do documento com foto"). Por alguns
                                            minutos o documento abriu a seção, antes da idade ("pode ser o primeiro checkbox"). */}
                                        <LinhaDaFicha solta icone={UserCheck01} rotulo="Idade mínima" id="rotulo-idade">
                                            <EscolhaDeIdade valor={f.idadeMinima} onChange={(v) => set("idadeMinima", v)} rotuladoPor="rotulo-idade" />
                                            {/* Os menores logo embaixo da idade, que é de onde a pergunta nasce (21/12/2026, critique do Wander:
                                                "quando a gente fala de classificação indicativa, a gente tem que trazer perguntas sobre menor de
                                                idade"). De 10 a 18 (era só de 10 a 16 até 22/12/2026; Portaria MJSP 502/2021); antes morava no "Antes de ir". */}
                                            {/* Só os menores moram na linha da idade (critique de 22/12/2026): o documento ficava
                                                aqui também, a 12 px, e com Livre ou 18 parecia uma opção de idade. Era um
                                                `<div className="flex flex-col gap-3">` com os menores (`Surgir gap={12}`) e o documento. */}
                                            <Surgir visivel={!!menoresDaIdade} gap={16}>
                                                {menoresDaIdade && (
                                                    <div id={`pergunta-${menoresDaIdade.id}`}>
                                                        {/* Um checkbox desde 22/12/2026, "Menores de 14 anos entram acompanhados". No critique do
                                                            mesmo dia foi "Menores de 14 anos não entram, nem acompanhados", e voltou. Antes, as
                                                            duas pílulas, primeiro com o rótulo "Entrada de menores de 14 anos" em cima. */}
                                                        <RespostaDaPergunta
                                                            pergunta={menoresDaIdade}
                                                            resposta={f.antesDeIr?.[menoresDaIdade.id]}
                                                            ctx={ctxAntesDeIr}
                                                            mostrarErro={!!erros.antesDeIr}
                                                            onChange={respostaDoAntesDeIr(menoresDaIdade)}
                                                        />
                                                    </div>
                                                )}
                                            </Surgir>
                                        </LinhaDaFicha>
                                        {/* O documento logo depois, na mesma ordem, mas a 24 px da idade: o espaço diz que é outro assunto. */}
                                        {comAntesDeIr(f.tipo) &&
                                            perguntasQueValem(ctxAntesDeIr)
                                                .filter((p) => p.simOuNao && !p.lugar)
                                                .map((p) => (
                                                    <div key={p.id} id={`pergunta-${p.id}`}>
                                                        <RespostaDaPergunta
                                                            pergunta={p}
                                                            resposta={f.antesDeIr?.[p.id]}
                                                            ctx={ctxAntesDeIr}
                                                            mostrarErro={!!erros.antesDeIr}
                                                            onChange={respostaDoAntesDeIr(p)}
                                                        />
                                                    </div>
                                                ))}
                                        {comAntesDeIr(f.tipo) && (
                                        <div id="campo-antes-de-ir" className="grid gap-x-4 gap-y-6 md:grid-cols-2" data-erro={erros.antesDeIr ? "" : undefined}>
                                            {/* Sem o sim ou não, que foi para o topo da seção (22/12/2026). Era `.filter((p) => !p.lugar)`. */}
                                            {perguntasQueValem(ctxAntesDeIr).filter((p) => !p.lugar && !p.simOuNao).map((p) => (
                                                <div key={p.id} id={`pergunta-${p.id}`} className={cx("min-w-0", !p.par && "md:col-span-2")}>
                                                    {/* O sim ou não (o documento, 22/12/2026) é só o checkbox: a frase dele já diz a pergunta. */}
                                                    {p.simOuNao ? (
                                                        <RespostaDaPergunta
                                                            pergunta={p}
                                                            resposta={f.antesDeIr?.[p.id]}
                                                            ctx={ctxAntesDeIr}
                                                            mostrarErro={!!erros.antesDeIr}
                                                            onChange={respostaDoAntesDeIr(p)}
                                                        />
                                                    ) : (
                                                    <LinhaDaFicha solta rotulo={rotuloDaPergunta(p, ctxAntesDeIr)} id={`rotulo-${p.id}`}>
                                                        <RespostaDaPergunta
                                                            pergunta={p}
                                                            resposta={f.antesDeIr?.[p.id]}
                                                            ctx={ctxAntesDeIr}
                                                            mostrarErro={!!erros.antesDeIr}
                                                            rotuladoPor={`rotulo-${p.id}`}
                                                            onChange={respostaDoAntesDeIr(p)}
                                                        />
                                                    </LinhaDaFicha>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                        )}
                                        </div>
                                    </Secao>
                                )}

                                {/* Depois do "Antes de ir" (21/12/2026): quem chega aqui já respondeu o que o gerar usa nas
                                    perguntas frequentes. O título da seção é o nome do campo, que no editor vem de `naFicha`. */}
                                <Secao titulo="Descrição" cartao={false} container>
                                    {campoDescricao(true)}
                                </Secao>

                                {/* Venda: o limite em cima e as quantidades do Decreto 13.108 depois, como decidido com a Viviane
                                    (EVT-199). A moeda foi para as configurações avançadas: vem em real e quase nunca muda. */}
                                {temVenda && (
                                    <Secao titulo="Venda" cartao={false} container>
                                        <div className="flex flex-col gap-8">
                                            {comLimite(f.tipo) && (
                                                <LinhaDaFicha solta icone={ShoppingCart01} rotulo="Limite por usuário" id="rotulo-limite">
                                                    {/* O campo de antes, com o "Mais opções" colado (pedido do Victor no mesmo dia: "O limite por
                                                        usuário antigo era melhor, porque é uma configuração mais complicada"). O rótulo é o da
                                                        linha. Por alguns minutos foi um campo curto com menos e mais:
                                                    <div id="campo-limite" data-erro={erros.limite ? "" : undefined} className="flex flex-wrap items-start gap-x-4 gap-y-2">
                                                        <CampoDeQuantidade
                                                            rotulo="Limite por usuário"
                                                            ocultarRotulo
                                                            valor={f.limitePorUsuario}
                                                            onChange={(v) => set("limitePorUsuario", v)}
                                                            erro={erros.limite}
                                                        />
                                                        <Button
                                                            size="sm"
                                                            color="link-gray"
                                                            aria-expanded={maisLimites}
                                                            onClick={() => setMaisLimites((v) => !v)}
                                                            iconTrailing={<ChevronDown data-icon className={cx("size-4 transition duration-150 ease-out", maisLimites && "rotate-180")} />}
                                                            className="h-10"
                                                        >
                                                            Mais opções
                                                        </Button>
                                                    </div> */}
                                                    {/* Na largura toda do container (20/12/2026, pedido do Victor: "coloca o input em full width no container"). Era `sm:max-w-sm`, 384 px. */}
                                                    <div id="campo-limite" data-erro={erros.limite ? "" : undefined}>
                                                        <InputGroup
                                                            label="Limite por usuário"
                                                            className="label:hidden"
                                                            value={f.limitePorUsuario}
                                                            onChange={(v) => set("limitePorUsuario", v.replace(/\D/g, ""))}
                                                            isInvalid={!!erros.limite}
                                                            hint={erros.limite}
                                                            trailingAddon={
                                                                <Button color="secondary" size="md" aria-expanded={maisLimites} onClick={() => setMaisLimites((v) => !v)}>
                                                                    Mais opções
                                                                </Button>
                                                            }
                                                        >
                                                            <InputBase
                                                                placeholder="Defina um limite"
                                                                inputMode="numeric"
                                                                autoComplete="off"
                                                                tooltip="Quantos itens uma pessoa pode comprar neste evento."
                                                            />
                                                        </InputGroup>
                                                    </div>
                                                    {/* "Mais opções": os limites por tipo de ingresso, no lugar; vazio segue o limite geral (EVT-178). */}
                                                    <Surgir visivel={maisLimites} gap={16}>
                                                        <div className="flex flex-col gap-2">
                                                            <div className="grid gap-4 sm:grid-cols-[repeat(auto-fill,minmax(10rem,1fr))]">
                                                                {TIPOS_DE_LIMITE.filter((x) => !x.soFutebol || f.tipo === "futebol").map((x) => (
                                                                    <Input
                                                                        key={x.id}
                                                                        label={`${x.label} (Opcional)`}
                                                                        inputMode="numeric"
                                                                        autoComplete="off"
                                                                        value={f.limitesPorTipo[x.id] ?? ""}
                                                                        onChange={(v) => setF((a) => ({ ...a, limitesPorTipo: { ...a.limitesPorTipo, [x.id]: v.replace(/\D/g, "") } }))}
                                                                        placeholder={f.limitePorUsuario || "Geral"}
                                                                    />
                                                                ))}
                                                            </div>
                                                            <p className="text-sm text-tertiary">Vazio segue o limite por usuário.</p>
                                                        </div>
                                                    </Surgir>
                                                </LinhaDaFicha>
                                            )}

                                            {comQuantidade(f.tipo) && (
                                                <LinhaDaFicha solta icone={Ticket01} rotulo="Ingressos colocados à venda" id="rotulo-ingressos" grupo>
                                                    {/* "Colocados à venda", as palavras do Decreto 13.108 (pedido do Victor no mesmo dia). Era "Ingressos à venda". */}
                                                    {/* As duas metades da largura toda do container, como o limite em cima (20/12/2026, pedido do Victor: "coloca o input em full width no container").
                                                        Por algumas horas do mesmo dia dividiram só a coluna do limite, 384 px (`sm:max-w-sm`), porque
                                                        são números de poucos dígitos; antes disso, `flex flex-wrap items-start gap-4` com `w-40`
                                                        (160 px) em cada uma. */}
                                                    <div className="grid grid-cols-2 items-start gap-4">
                                                        <div id="campo-quantidade" data-erro={erros.quantidade ? "" : undefined} className="min-w-0">
                                                            <Input
                                                                label="Total, com as meias"
                                                                tooltip="O Decreto 13.108 obriga a mostrar na página do evento quantos ingressos foram colocados à venda e quantos são meia-entrada."
                                                                inputMode="numeric"
                                                                autoComplete="off"
                                                                value={comMilhar(f.quantidadeTotal)}
                                                                onChange={(v) => set("quantidadeTotal", v.replace(/\D/g, ""))}
                                                                placeholder="0"
                                                                isInvalid={!!erros.quantidade}
                                                                hint={erros.quantidade}
                                                            />
                                                        </div>
                                                        <div id="campo-meias" data-erro={erros.meias ? "" : undefined} className="min-w-0">
                                                            <Input
                                                                label="Meias-entradas"
                                                                inputMode="numeric"
                                                                autoComplete="off"
                                                                value={comMilhar(f.quantidadeMeias)}
                                                                onChange={(v) => set("quantidadeMeias", v.replace(/\D/g, ""))}
                                                                placeholder="0"
                                                                // Meias acima do total acusa na hora, sem esperar o Criar. Dentro do total, a
                                                                // parte que elas são dele: só informa, sem sugerir número (EVT-222).
                                                                isInvalid={!!erros.meias || meiasAcimaDoTotal}
                                                                hint={erros.meias ?? (meiasAcimaDoTotal ? "As meias não podem passar do total." : parteDasMeias)}
                                                            />
                                                        </div>
                                                    </div>
                                                </LinhaDaFicha>
                                            )}
                                        </div>
                                    </Secao>
                                )}
                            </>
                        ) : (
                            <>
                        <Secao titulo="Sobre o evento">
                            <CampoSelect label="Idade mínima" opcoes={IDADES} valor={f.idadeMinima} onChange={(v) => set("idadeMinima", v)} />

                            {/* Show ou festa: a categoria do evento (EVT-97) e a subcategoria opcional (EVT-172), lado a lado e com
                                ícone. Enquanto a leitura procura, o campo que vai mudar fica bloqueado, diz o que procura e a borda
                                anda (EVT-189). */}
                            {comCategoria(f.tipo) && (
                                <Grade>
                                    <CampoSugerindo id="campo-categoria" rotulo="Categoria principal" texto="Encontrando a categoria ideal…" sugerindo={esperando.categoria}>
                                        <CampoSelect
                                            label="Categoria principal"
                                            ocultarLabel
                                            opcoes={opcoesDeCategoria}
                                            valor={f.categoriaId}
                                            // Trocar a principal pela que estava embaixo deixaria a mesma categoria duas vezes: a subcategoria sai.
                                            onChange={(v) => setF((a) => ({ ...a, categoriaId: v, subcategoriaId: a.subcategoriaId === v ? "" : a.subcategoriaId }))}
                                            placeholder={esperando.categoria ? "Encontrando a categoria ideal…" : "Escolha a categoria"}
                                            isDisabled={esperando.categoria}
                                            erro={esperando.categoria ? undefined : erros.categoria}
                                        />
                                    </CampoSugerindo>
                                    <CampoSugerindo rotulo="Categoria secundária (Opcional)" texto="Vendo se cabe uma segunda categoria…" sugerindo={esperando.subcategoria}>
                                        <CampoSelect
                                            label="Categoria secundária (Opcional)"
                                            ocultarLabel
                                            opcoes={opcoesDeSubcategoria}
                                            valor={f.subcategoriaId}
                                            onChange={(v) => set("subcategoriaId", v === NENHUMA_SUBCATEGORIA.id ? "" : v)}
                                            placeholder={
                                                esperando.subcategoria ? "Vendo se cabe uma segunda categoria…" : f.categoriaId ? "Escolha a categoria secundária" : "Escolha a principal primeiro"
                                            }
                                            isDisabled={!f.categoriaId || esperando.subcategoria}
                                        />
                                    </CampoSugerindo>
                                </Grade>
                            )}

                            {/* Gênero e o que o público vai viver, antes da descrição (EVT-127, EVT-180), cada um na largura inteira:
                                os dois enchem de fichas conforme se escolhe. O gênero aparece em qualquer categoria (EVT-189). */}
                            {f.tipo === "show" && (
                                <>
                                    <CampoSugerindo rotulo="Gênero musical (Opcional)" texto="Descobrindo o que vai tocar…" sugerindo={esperando.genero}>
                                        <CampoDeTags
                                            rotulo="Gênero musical (Opcional)"
                                            grupos={["genero"]}
                                            placeholder={esperando.genero ? "Descobrindo o que vai tocar…" : "Busque ou escolha o gênero"}
                                            vazio="Nenhum gênero com esse nome."
                                            isDisabled={esperando.genero}
                                            {...propsDasTags}
                                        />
                                    </CampoSugerindo>
                                    <CampoSugerindo rotulo="O que o público vai viver (Opcional)" texto="Vendo o que o público vai viver…" sugerindo={esperando.vivido}>
                                        <CampoDeTags
                                            rotulo="O que o público vai viver (Opcional)"
                                            grupos={["ocasiao", "sazonal", "comodidade"]}
                                            placeholder={esperando.vivido ? "Vendo o que o público vai viver…" : "Busque ou escolha o que o evento tem"}
                                            vazio="Nada com esse nome."
                                            isDisabled={esperando.vivido}
                                            {...propsDasTags}
                                        />
                                    </CampoSugerindo>
                                </>
                            )}

                            {/* "Sobre o evento" (EVT-204): o editor rico em todo tipo de evento, com a barra de formatação dentro
                                da caixa (EVT-86) e o modelo do que se espera desenhado em cinza enquanto ela está vazia. Quem
                                escreve é o produtor; embaixo, o aprimorar melhora o que já está escrito. */}
                            {campoDescricao(false)}

                            {/* O Instagram fecha o cartão, em qualquer largura (EVT-212, revendo EVT-168): na coluna do
                                banner ele passava batido, porque ali só o banner chama atenção e quem desce o formulário
                                não olha mais para o lado. */}
                            {campoInstagram}
                        </Secao>

                        {/* Venda (EVT-183, invertida em 17/12/2026 por EVT-199): Moeda e Limite por usuário em cima, lado a lado,
                            com "Mais opções" grudado no limite; depois da linha, o que o Decreto 13.108 manda declarar. O programa de
                            membros subiu para debaixo do nome (EVT-198) e as configurações avançadas, a Política inclusive, ficam em Itens (EVT-84). */}
                        <Secao titulo="Venda">
                            <div className="flex flex-col gap-8">
                                <div className="flex flex-col gap-4">
                                    <Grade>
                                        {/* Moeda com o nome em português e sem a sigla ao lado (CEV-36). */}
                                        <CampoSelect
                                            label="Moeda"
                                            opcoes={(opcoes.dados?.moedas ?? []).map(({ id, label }) => ({ id, label }))}
                                            valor={f.moeda}
                                            onChange={(v) => set("moeda", v)}
                                            placeholder={listaVazia}
                                            isDisabled={carregando}
                                        />
                                        {comLimite(f.tipo) && (
                                            <div id="campo-limite" data-erro={erros.limite ? "" : undefined}>
                                                <InputGroup
                                                    label="Limite por usuário"
                                                    value={f.limitePorUsuario}
                                                    onChange={(v) => set("limitePorUsuario", v.replace(/\D/g, ""))}
                                                    isInvalid={!!erros.limite}
                                                    hint={erros.limite}
                                                    trailingAddon={
                                                        <Button color="secondary" size="md" aria-expanded={maisLimites} onClick={() => setMaisLimites((v) => !v)}>
                                                            Mais opções
                                                        </Button>
                                                    }
                                                >
                                                    <InputBase
                                                        placeholder="Defina um limite"
                                                        inputMode="numeric"
                                                        autoComplete="off"
                                                        tooltip="Quantos itens uma pessoa pode comprar neste evento."
                                                    />
                                                </InputGroup>
                                            </div>
                                        )}
                                    </Grade>

                                    {/* "Mais opções": os limites por tipo de ingresso, no lugar; vazio segue o limite geral (EVT-178). */}
                                    {comLimite(f.tipo) && (
                                        <Surgir visivel={maisLimites}>
                                            <div className="flex flex-col gap-2">
                                                <div className="grid gap-4 sm:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]">
                                                    {TIPOS_DE_LIMITE.filter((x) => !x.soFutebol || f.tipo === "futebol").map((x) => (
                                                        <Input
                                                            key={x.id}
                                                            label={`${x.label} (Opcional)`}
                                                            inputMode="numeric"
                                                            autoComplete="off"
                                                            value={f.limitesPorTipo[x.id] ?? ""}
                                                            onChange={(v) => setF((a) => ({ ...a, limitesPorTipo: { ...a.limitesPorTipo, [x.id]: v.replace(/\D/g, "") } }))}
                                                            placeholder={f.limitePorUsuario || "Geral"}
                                                        />
                                                    ))}
                                                </div>
                                                <p className="text-sm text-tertiary">Vazio segue o limite por usuário.</p>
                                            </div>
                                        </Surgir>
                                    )}
                                    {/* Programa de membros, no entretenimento (EVT-215): fecha o bloco do que o produtor decide
                                        sobre a venda, depois da moeda e do limite. Quem vê os ingressos é pergunta de venda. */}
                                    {f.tipo === "show" && <Grade>{campoProgramaDeMembros}</Grade>}
                                </div>

                                {/* O Decreto 13.108 fecha a Venda, apartado por uma linha: o que a lei manda declarar
                                    não é o que o produtor decide sobre a venda, e em cima ele empurrava para baixo a moeda
                                    e o limite, que são a pergunta de todo evento (reunião de 16/12 com a Viviane, EVT-199). */}
                                {comQuantidade(f.tipo) && (
                                    <>
                                        <hr className="border-secondary" />
                                        <div className="flex flex-col gap-4">
                                            <div className="flex flex-col gap-0.5">
                                                <h3 className="text-md font-semibold text-primary">Quantidade de ingressos</h3>
                                                <p className="text-sm text-tertiary">
                                                    O Decreto 13.108 obriga a mostrar na página do evento quantos ingressos foram colocados à venda e quantos são meia-entrada.
                                                </p>
                                            </div>
                                            <Grade>
                                                <div id="campo-quantidade" data-erro={erros.quantidade ? "" : undefined}>
                                                    <Input
                                                        label="Total de ingressos (inclusive meias-entradas)"
                                                        inputMode="numeric"
                                                        autoComplete="off"
                                                        value={comMilhar(f.quantidadeTotal)}
                                                        onChange={(v) => set("quantidadeTotal", v.replace(/\D/g, ""))}
                                                        placeholder="0"
                                                        isInvalid={!!erros.quantidade}
                                                        hint={erros.quantidade}
                                                    />
                                                </div>
                                                <div id="campo-meias" data-erro={erros.meias ? "" : undefined}>
                                                    <Input
                                                        label="Quantidade de meias-entradas"
                                                        inputMode="numeric"
                                                        autoComplete="off"
                                                        value={comMilhar(f.quantidadeMeias)}
                                                        onChange={(v) => set("quantidadeMeias", v.replace(/\D/g, ""))}
                                                        placeholder="0"
                                                        // Meias acima do total acusa na hora, sem esperar o Criar.
                                                        isInvalid={!!erros.meias || meiasAcimaDoTotal}
                                                        hint={erros.meias ?? (meiasAcimaDoTotal ? "As meias não podem passar do total." : undefined)}
                                                    />
                                                </div>
                                            </Grade>
                                        </div>
                                    </>
                                )}
                            </div>
                        </Secao>

                        {/* Mapa opcional num quadro só, cheio ou vazio (EVT-184, EVT-203). Com mapa dentro, o quadro toma o
                            cartão inteiro: o `data-map-filled` dele faz o cartão abrir mão do padding, e os 24 px que saem
                            viram altura e largura, com o raio passando a ser o do cartão. */}
                        <Secao titulo="Mapa (Opcional)" classeDoCartao="has-[[data-map-filled]]:p-0 md:has-[[data-map-filled]]:p-0 transition-[padding] duration-240 ease-out motion-reduce:transition-none">
                            <div id="campo-mapa" data-erro={erros.mapa ? "" : undefined}>
                                <CampoDoMapa
                                    tipo={f.mapaTipo}
                                    imagem={f.mapaImagem}
                                    mapaId={f.mapaId}
                                    mapas={mapasDaOrg}
                                    carregando={carregando}
                                    erro={erros.mapa}
                                    onTipo={(v) => set("mapaTipo", v)}
                                    onImagem={(img) => set("mapaImagem", img)}
                                    onMapa={(v) => set("mapaId", v)}
                                />
                            </div>
                        </Secao>
                            </>
                        )}

                        {/* Configurações avançadas: um accordion no fim da página, fechado (17/12/2026), como o Backstage
                            faz no cadastro, inline, e não num slideout. Sem "Confirmar" aqui dentro: cada mudança desce
                            para o formulário e quem conclui é o "Criar evento" da barra. Formulário curto não esconde
                            campo em accordion; isto é o opcional e raro em que a regra abre exceção (UI-FRM-006). Em
                            Itens elas continuam, para trocar depois (ITM-66). */}
                        <AccordionDasAvancadas
                            valor={f.avancado}
                            onMudar={(campo, novo) => setF((a) => ({ ...a, avancado: { ...a.avancado, [campo]: novo } }))}
                            futebol={f.tipo === "futebol"}
                            assentoMarcado={f.tipo === "futebol" && f.mapaTipo === "assentos"}
                            // Na ficha contínua (EVT-222) o accordion fica sem caixa, como as seções, e a moeda mora nele: vem
                            // em real e quase nunca muda.
                            semCaixa={FICHA_CONTINUA}
                            // E no container da ficha, como Sobre o evento e Venda (20/12/2026).
                            container={FICHA_CONTINUA}
                            extras={
                                FICHA_CONTINUA ? (
                                    <LinhaDeConfiguracao titulo="Moeda">
                                        {/* Moeda com o nome em português e sem a sigla ao lado (CEV-36). */}
                                        <CampoSelect
                                            label="Moeda"
                                            ocultarLabel
                                            opcoes={(opcoes.dados?.moedas ?? []).map(({ id, label }) => ({ id, label }))}
                                            valor={f.moeda}
                                            onChange={(v) => set("moeda", v)}
                                            placeholder={listaVazia}
                                            isDisabled={carregando}
                                            className="w-full @2xl:w-56"
                                        />
                                    </LinhaDeConfiguracao>
                                ) : undefined
                            }
                        />
                      </div>
                    </div>
                    )}

                    {bannerNaColuna && (
                        // Gruda abaixo da barra do topo, quando ela existe (`--bs-header-offset`).
                        <aside
                            aria-label="Banner do evento"
                            className={cx(
                                // Centrado na coluna dele, que fica com a sobra à direita do formulário (20/12/2026).
                                "sticky top-[calc(var(--bs-header-offset,0px)+1.5rem)] flex flex-col gap-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:justify-self-center",
                                // Em Informações do evento a imagem tem largura fixa de 340 px (EVT-131); na criação, a largura sai
                                // da altura da tela, para o endereço, o pôster 3:4 e a galeria caberem acima da barra de ações.
                                // Na criação o banner sobe até a linha do título da página (20/12/2026, pedido do Victor: "na
                                // primeira dobra, o banner pode ficar mais para cima, porque está sendo cortado"): os 34 px do
                                // título e os 2 rem do vão até a grade. Abaixo do botão Guia, então não bate nele em largura
                                // nenhuma. O piso da largura caiu de 256 px (`min-w-64`) para 224, para a conta acima valer
                                // também em telas mais baixas, até uns 660 px de altura.
                                editando ? "w-[340px]" : "min-w-56 lg:-mt-[4.125rem]",
                            )}
                            // Com nome próprio na troca entre a abertura e o cartão (EVT-213), o pôster desliza para o lugar em
                            // vez de aparecer duas vezes, uma sumindo e outra nascendo.
                            style={editando ? undefined : { width: larguraDaColuna(f.banner ? 1 + f.bannersExtras.length : 0), viewTransitionName: "capa" }}
                        >
                            <CampoBanner {...propsDoBanner} />
                        </aside>
                    )}
                </div>

                {/* Mesmo fundo da página (UI-VIS-013); a borda separa do conteúdo que rola por baixo. Só na segunda parte
                    (EVT-215): na primeira, "Criar evento" deixava pular a etapa, e a ação dela é o Continuar. Com a
                    página única (EVT-220), desde o começo. */}
                {mostrarParte2 && (
                <footer data-barra-fixa className="sticky bottom-0 z-20 mt-auto border-t border-secondary bg-primary_alt">
                    {/* No celular, a instrução numa linha e os dois botões lado a lado, na largura toda; a partir de sm,
                        tudo numa linha, com os botões à direita (EVT-139). */}
                    <div className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-3">
                        {/* Uma instrução por vez: o próximo campo obrigatório que falta, na ordem da tela, com a seta de ir até ele (EVT-93). */}
                        <p aria-live="polite" className="flex min-w-0 text-sm text-tertiary sm:mr-auto">
                            {proximaPendencia ? (
                                <button
                                    type="button"
                                    onClick={() => irParaCampo(proximaPendencia.campo)}
                                    className="relative inline-flex min-w-0 cursor-pointer items-center gap-1 text-left font-medium text-secondary underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                                >
                                    {/* <span className="truncate sm:whitespace-normal">{proximaPendencia.texto}</span> */}
                                    {/* A instrução nova entra por baixo e a de antes sai por cima, em vez de trocar de uma vez (EVT-214). */}
                                    <TextoQueTroca chave={proximaPendencia.texto}>
                                        <span className="truncate sm:whitespace-normal">{proximaPendencia.texto}</span>
                                    </TextoQueTroca>
                                    <ChevronRight className="size-4 shrink-0 text-fg-quaternary" aria-hidden="true" />
                                </button>
                            ) : editando ? (
                                preenchido ? "Alterações prontas para salvar." : "Nenhuma alteração."
                            ) : (
                                "Tudo pronto para criar o evento."
                            )}
                        </p>
                        <div className="grid shrink-0 grid-cols-2 gap-3 sm:flex">
                            {editando ? (
                                <>
                                    <Button color="secondary" size="md" onClick={sair} isDisabled={!preenchido}>
                                        Descartar alterações
                                    </Button>
                                    <Button color="primary" size="md" onClick={() => criar()} isLoading={criando} showTextWhileLoading isDisabled={!preenchido}>
                                        Salvar alterações
                                    </Button>
                                </>
                            ) : (
                                <>
                                    <Button color="secondary" size="md" onClick={sair}>
                                        Cancelar
                                    </Button>
                                    <Button color="primary" size="md" onClick={() => criar()} isLoading={criando} showTextWhileLoading>
                                        Criar evento
                                    </Button>
                                </>
                            )}
                        </div>
                    </div>
                </footer>
                )}
            </div>

            <PreviaDaPagina aberta={previaAberta} versao={versaoDaPrevia} dados={dadosDaPrevia} onFechar={() => setPreviaAberta(false)} />
            <ModalOverlay isOpen={confirmarSaida} onOpenChange={setConfirmarSaida} isDismissable>
                <Modal className="sm:max-w-[400px]">
                    <Dialog>
                        <div className="flex w-full flex-col gap-5 rounded-2xl bg-primary p-6 shadow-xl ring-1 ring-border-secondary">
                            <div className="flex flex-col gap-1">
                                <h2 className="text-lg font-semibold text-primary">{editando ? "Descartar as alterações?" : "Descartar o evento?"}</h2>
                                <p className="text-sm text-tertiary">
                                    {editando
                                        ? trocaPendente
                                            ? "Trocar de evento descarta as alterações não salvas deste."
                                            : destinoDaSaida
                                              ? "As alterações não salvas serão perdidas."
                                              : "O evento volta a ter as informações que estão salvas."
                                        : "O que você preencheu será perdido. O evento ainda não foi criado."}
                                </p>
                            </div>
                            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                                <Button
                                    color="secondary"
                                    size="md"
                                    onClick={() => {
                                        setConfirmarSaida(false);
                                        setTrocaPendente(null);
                                    }}
                                >
                                    Continuar editando
                                </Button>
                                <Button color="primary-destructive" size="md" onClick={descartar}>
                                    Descartar
                                </Button>
                            </div>
                        </div>
                    </Dialog>
                </Modal>
            </ModalOverlay>

            {/* EVT-150: com vendas, salvar diz antes o que muda para quem já comprou. */}
            <ModalOverlay isOpen={confirmarSalvar} onOpenChange={setConfirmarSalvar} isDismissable>
                <Modal className="sm:max-w-[440px]">
                    <Dialog aria-labelledby="titulo-salvar-com-vendas">
                        <div className="flex w-full flex-col gap-5 rounded-2xl bg-primary p-6 shadow-xl ring-1 ring-border-secondary">
                            <div className="flex flex-col gap-2">
                                <h2 id="titulo-salvar-com-vendas" className="text-lg font-semibold text-primary">
                                    Salvar com vendas no evento?
                                </h2>
                                <p className="text-sm text-tertiary">{textoDeVendidos}. Ao salvar:</p>
                                <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-secondary">
                                    {efeitosParaQuemComprou.map((efeito) => (
                                        <li key={efeito}>{efeito}</li>
                                    ))}
                                </ul>
                            </div>
                            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                                <Button color="secondary" size="md" onClick={() => setConfirmarSalvar(false)}>
                                    Continuar editando
                                </Button>
                                <Button color="primary" size="md" onClick={() => void criar(true)} isLoading={criando} showTextWhileLoading>
                                    Salvar alterações
                                </Button>
                            </div>
                        </div>
                    </Dialog>
                </Modal>
            </ModalOverlay>
            <ModalOverlay isOpen={confirmarDescricao} onOpenChange={setConfirmarDescricao} isDismissable>
                <Modal className="sm:max-w-[480px]">
                    <Dialog aria-labelledby="titulo-descricao-incompleta">
                        <div className="flex w-full flex-col gap-5 rounded-2xl bg-primary p-6 shadow-xl ring-1 ring-border-secondary">
                            <div className="flex flex-col gap-2">
                                <h2 id="titulo-descricao-incompleta" className="text-lg font-semibold text-primary">
                                    A descrição pode responder mais
                                </h2>
                                {(() => {
                                    const { curta, faltando } = faltasDaDescricao(descricaoEmTexto);
                                    return faltando.length > 0 ? (
                                        <>
                                            <p className="text-sm text-tertiary">
                                                A descrição do seu evento não responde questões importantes para quem vai ao evento, como:
                                            </p>
                                            <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-secondary">
                                                {faltando.slice(0, 5).map((i) => (
                                                    <li key={i.id}>{i.pergunta[0].toUpperCase() + i.pergunta.slice(1)}</li>
                                                ))}
                                            </ul>
                                            <p className="text-sm text-tertiary">Sem essas respostas na página, a dúvida vira mensagem para você e para o atendimento.</p>
                                        </>
                                    ) : (
                                        <p className="text-sm text-tertiary">
                                            {curta ? "A descrição do seu evento está curta. Quem compra procura nela os horários, as regras de entrada e o que está incluso." : ""}
                                        </p>
                                    );
                                })()}
                            </div>
                            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                                <Button color="secondary" size="md" onClick={() => void criar(false, true)} isLoading={criando} showTextWhileLoading>
                                    Criar assim mesmo
                                </Button>
                                <Button
                                    color="primary"
                                    size="md"
                                    onClick={() => {
                                        setConfirmarDescricao(false);
                                        requestAnimationFrame(() => {
                                            const campo = document.getElementById("campo-sobre");
                                            campo?.scrollIntoView({ behavior: "smooth", block: "center" });
                                            campo?.querySelector<HTMLElement>("[contenteditable=true]")?.focus({ preventScroll: true });
                                        });
                                    }}
                                >
                                    Completar a descrição
                                </Button>
                            </div>
                        </div>
                    </Dialog>
                </Modal>
            </ModalOverlay>
            <PreviaAntesDeIr aberto={verAntesDeIr} onFechar={() => setVerAntesDeIr(false)} respostas={f.antesDeIr} ctx={ctxAntesDeIr} derivados={derivadosDoBloco} />
            {confirmacaoDoMapa}
        </BackstageLayout>
    );
}

/* ---------------- peças ---------------- */


/** Data e hora por extenso no idioma da pessoa. */
const formatarDataHora = (v: string, locale: string) => {
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? v : new Intl.DateTimeFormat(locale, { dateStyle: "long", timeStyle: "short" }).format(d);
};

const semAcento = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");

/** As mesmas ids, em qualquer ordem. */
const mesmoConjunto = (a: string[], b: string[]) => a.length === b.length && a.every((id) => b.includes(id));

/**
 * Gênero musical e o que o público vai viver (EVT-127, EVT-180), como o campo de fichas do Backstage (EVT-189):
 * as escolhidas ficam dentro da caixa, cada uma com o ícone, o nome e o X, e a busca segue ao lado delas.
 * Clicar no campo abre a lista inteira, para escolher sem digitar (EVT-160); digitar filtra pelo nome e pelos
 * termos, sem acento; sem resultado, a lista diz que não achou. Sem limite de quantas: a ficha descreve, e
 * descrever demais não tira o evento de onde ele mora. Apagar com a busca vazia tira a última ficha.
 * Sem rótulo próprio: quem o desenha é o `CampoSugerindo` em volta.
 */
/**
 * O aviso das etapas por cima da caixa do "Sobre" enquanto a descrição é escrita (EVT-190): brasas na cor da marca
 * subindo do pé da caixa e, no centro, a etapa da vez, trocando no lugar da anterior.
 */
function AvisoDoRascunho({ etapa }: { etapa: string | null }) {
    // A largura da frase da vez, medida numa cópia invisível: a caixa abraça o texto e desliza até a próxima medida.
    const medida = useRef<HTMLSpanElement>(null);
    const [largura, setLargura] = useState<number>();
    useLayoutEffect(() => {
        if (medida.current) setLargura(medida.current.offsetWidth);
    }, [etapa]);
    return (
        <AnimatePresence>
            {etapa && (
                <motion.div
                    key="rascunho"
                    className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-4"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    // No compasso da criação (EVT-214); antes, 400 ms.
                    transition={{ duration: emSegundos(DURACAO.base), ease: CURVA.entrada }}
                >
                    {/* As brasas moram atrás do aviso: nascem no pé da caixa, sobem e se apagam. */}
                    <CampoDeBrasas className="absolute inset-0 -z-10 size-full rounded-lg [mask-image:linear-gradient(to_top,rgba(0,0,0,0.55),rgba(0,0,0,0.3)_40%,transparent_88%)]" />
                    {/* A caixa fica e só a frase troca dentro dela, abraçando cada frase: a largura desliza de uma para a outra
                        (21/12/2026, pedidos do Victor: "a caixa de texto some e desaparece, mas só o texto deve mudar" e "o
                        width tem que ser hug, se não fico com texto pequeno e caixa grande"). Antes a caixa inteira era o
                        `motion.span` com `key={etapa}`, num `AnimatePresence mode="wait"`: saía e voltava a cada etapa e pulava
                        de largura. Por alguns minutos do mesmo dia a largura foi a da frase mais longa, fixa (todas as frases
                        invisíveis na mesma célula da grade): curta, a frase ficava solta na caixa. */}
                    <span className="flex max-w-full items-center gap-2 rounded-full bg-secondary px-3 py-1.5 text-sm text-secondary shadow-xs ring-1 ring-secondary ring-inset">
                        {etapa === RASCUNHO_PRONTO ? (
                            <CheckCircle aria-hidden="true" className="size-5 shrink-0 text-fg-success-primary" />
                        ) : (
                            // Os três pontos que grudam, na frente da frase (21/12/2026, critique do Wander, referência do
                            // Pinterest do Victor). Era `<Loading01 className="size-4 shrink-0 animate-spin text-fg-brand-secondary" />`.
                            <PontosQueGrudam className="size-5 text-fg-brand-secondary" />
                        )}
                        <motion.span
                            aria-live="polite"
                            className="relative block h-5 max-w-full overflow-hidden"
                            initial={false}
                            animate={{ width: largura }}
                            transition={{ duration: emSegundos(DURACAO.base), ease: CURVA.entrada }}
                        >
                            <span ref={medida} aria-hidden="true" className="invisible absolute whitespace-nowrap">
                                {etapa}
                            </span>
                            {/* Cada etapa entra no lugar da anterior: a troca é o que mostra que a coisa anda. */}
                            <AnimatePresence initial={false}>
                                <motion.span
                                    key={etapa}
                                    className="absolute top-0 left-0 whitespace-nowrap"
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -8 }}
                                    // No compasso da criação (EVT-214); antes, 450 ms.
                                    transition={{ duration: emSegundos(DURACAO.base), ease: CURVA.entrada }}
                                >
                                    {etapa}
                                </motion.span>
                            </AnimatePresence>
                        </motion.span>
                    </span>
                </motion.div>
            )}
        </AnimatePresence>
    );
}

/**
 * A busca do gênero e do "O que o público vai viver" atrás do link "Buscar", com a fileira de pílulas que acendem no
 * lugar (21/12/2026, as pílulas mais leves). Desligada no dia seguinte (pedido do Victor: "Volte com os inputs em gênero
 * musical e em o que o público vai ouvir"): a caixa com as escolhidas voltou, e os atalhos embaixo dela ficam com a
 * pílula leve, sem o "+" e sem o contorno.
 */
const BUSCA_ATRAS_DO_LINK = false;

function CampoDeTags({
    rotulo,
    grupos,
    placeholder,
    vazio,
    isDisabled = false,
    escolhidas: todas,
    datas,
    onMudar,
    atalhos: comAtalhos = false,
    categoria,
}: {
    /** Atalhos embaixo da caixa (EVT-222): as primeiras do catálogo que cabem no evento, para escolher num toque. */
    atalhos?: boolean;
    /** A categoria principal: o atalho não oferece tag que só vale em outra. */
    categoria?: string;
    rotulo: string;
    /** Os grupos do catálogo que este campo mostra. */
    grupos: string[];
    placeholder: string;
    /** O que a lista diz quando a busca não acha nada. */
    vazio: string;
    isDisabled?: boolean;
    /** As escolhidas dos dois campos: a lista é uma só, com o gênero na frente. */
    escolhidas: string[];
    /** O período do evento, para as sazonais (CAT-18). */
    datas: { inicio?: string; fim?: string };
    onMudar: (escolhidas: string[]) => void;
}) {
    const doCampo = (id: string) => grupos.includes(TAG_POR_ID.get(id)?.grupo ?? "");
    const escolhidas = todas.filter(doCampo);
    const dosOutros = todas.filter((id) => !doCampo(id));
    const mudar = (deste: string[]) => onMudar(grupos.includes("genero") ? [...deste, ...dosOutros] : [...dosOutros, ...deste]);
    const [texto, setTexto] = useState("");
    // A caixa é a âncora da lista: a lista abre logo abaixo do campo, na largura dele.
    const caixaRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const busca = semAcento(texto.trim());
    // O que um show ou festa pode dizer: todos os gêneros; do resto, o que não é só de jogo (como no Backstage)
    // e, nas sazonais, só as da data do evento (CAT-18).
    const sugestoes = useMemo(
        () =>
            TAGS.filter((t) => grupos.includes(t.grupo) && !escolhidas.includes(t.id) && !TAGS_SO_DE_ESPORTE.has(t.id))
                .filter((t) => tagsValidas([{ id: t.id }], datas).length > 0)
                .filter((t) => !busca || semAcento(t.nome).includes(busca) || t.termos.some((x) => semAcento(x).includes(busca)))
                .map((t) => ({ id: t.id, label: t.nome, icon: iconeDaTag(t.id, t.grupo), supportingText: grupos.length > 1 ? GRUPO_DA_TAG[t.grupo] : undefined })),
        [escolhidas.join(), busca, datas.inicio, datas.fim],
    );
    // Os atalhos seguem a ordem do catálogo, não o uso: o protótipo não tem quantos eventos usam cada tag (EVT-222, em
    // aberto). Com mais de um grupo, um pouco de cada, para o primeiro grupo não tomar todos os lugares.
    const atalhos = useMemo(() => {
        if (!comAtalhos) return [];
        const cabem = TAGS.filter(
            (t) =>
                grupos.includes(t.grupo) &&
                // Sem data, nenhuma sazonal: Réveillon e Carnaval como atalho de um evento ainda sem dia é ruído.
                (t.grupo !== "sazonal" || !!datas.inicio) &&
                // Com a busca atrás do link (21/12/2026), as escolhidas continuavam na fileira, acesas no lugar. Com a caixa,
                // a escolhida sai da fileira e vira ficha dentro dela.
                (BUSCA_ATRAS_DO_LINK || !escolhidas.includes(t.id)) &&
                !TAGS_SO_DE_ESPORTE.has(t.id) &&
                (!t.categorias || !categoria || t.categorias.includes(categoria)) &&
                tagsValidas([{ id: t.id }], datas).length > 0,
        );
        const porGrupo = Math.ceil(5 / grupos.length);
        return grupos.flatMap((g) => cabem.filter((t) => t.grupo === g).slice(0, porGrupo)).slice(0, 5);
    }, [comAtalhos, escolhidas.join(), categoria, datas.inicio, datas.fim]);
    // Com atalhos, a fileira é a resposta: as sugestões e, no fim, o que veio da busca ou da leitura automática.
    const fileira = comAtalhos && BUSCA_ATRAS_DO_LINK
        ? [...atalhos, ...escolhidas.filter((id) => !atalhos.some((t) => t.id === id)).map((id) => TAG_POR_ID.get(id)).filter((t): t is (typeof TAGS)[number] => !!t)]
        : [];
    // A busca mora atrás do link "Buscar" quando há atalhos (21/12/2026); fecha ao sair dela sem nada escrito.
    const [buscando, setBuscando] = useState(false);
    const fichas = escolhidas.map((id) => {
        const t = TAG_POR_ID.get(id);
        return { id, nome: t?.nome ?? id, Icone: iconeDaTag(id, t?.grupo ?? "") };
    });

    const caixa = (
            <AriaComboBox
                aria-label={rotulo}
                allowsEmptyCollection
                // Abre ao focar ou clicar no campo, sem precisar digitar (EVT-160).
                menuTrigger="focus"
                inputValue={texto}
                onInputChange={setTexto}
                selectedKey={null}
                defaultFilter={() => true}
                isDisabled={isDisabled}
                onSelectionChange={(k) => {
                    if (k == null) return;
                    mudar([...escolhidas, String(k)]);
                    setTexto("");
                }}
            >
                <div
                    ref={caixaRef}
                    onClick={() => !isDisabled && inputRef.current?.focus()}
                    className={cx(
                        "relative flex min-h-11 w-full cursor-text flex-wrap items-center gap-1.5 rounded-lg bg-primary px-3 py-2 shadow-xs ring-1 ring-primary transition duration-100 ease-linear ring-inset focus-within:ring-2 focus-within:ring-brand",
                        isDisabled && "cursor-not-allowed opacity-50",
                    )}
                >
                    {/* O contexto zerado não é detalhe: sem ele o X de cada ficha herda o papel de abrir a lista. */}
                    <AriaButtonContext.Provider value={{}}>
                        {/* Com atalhos, as escolhidas são as pílulas acesas da fileira, e não fichas na caixa. */}
                        {!(comAtalhos && BUSCA_ATRAS_DO_LINK) && fichas.map((t) => (
                            <span key={t.id} className="flex min-w-0 items-center gap-1 rounded-md bg-primary py-0.5 pr-1 pl-1.5 ring-1 ring-primary ring-inset">
                                <t.Icone aria-hidden="true" className="size-4 shrink-0 text-fg-quaternary" />
                                <span className="truncate text-sm font-medium whitespace-nowrap text-secondary select-none">{t.nome}</span>
                                <TagCloseX size="md" isDisabled={isDisabled} aria-label={`Tirar ${t.nome}`} onPress={() => mudar(escolhidas.filter((id) => id !== t.id))} />
                            </span>
                        ))}
                    </AriaButtonContext.Provider>
                    <AriaInput
                        ref={inputRef}
                        // Com fichas na caixa, o convite já foi atendido: repeti-lo ao lado delas só enche a linha.
                        placeholder={fichas.length ? "" : placeholder}
                        onKeyDown={(e) => {
                            if (e.key === "Backspace" && !texto && escolhidas.length && !(comAtalhos && BUSCA_ATRAS_DO_LINK)) mudar(escolhidas.slice(0, -1));
                        }}
                        onBlur={() => {
                            if (!(comAtalhos && BUSCA_ATRAS_DO_LINK)) return;
                            // Escolher na lista não tira o foco do campo; sair dele sem nada escrito fecha a busca.
                            setTimeout(() => {
                                if (!caixaRef.current?.contains(document.activeElement) && !inputRef.current?.value) setBuscando(false);
                            }, 150);
                        }}
                        className="min-w-24 flex-1 appearance-none bg-transparent text-md text-primary outline-hidden placeholder:text-placeholder disabled:cursor-not-allowed"
                    />
                </div>
                <Popover size="md" triggerRef={caixaRef} placement="bottom start">
                    <AriaListBox
                        items={sugestoes}
                        className="size-full outline-hidden"
                        renderEmptyState={() => <p className="px-3 py-2 text-sm text-tertiary">{vazio}</p>}
                    >
                        {(item) => (
                            <Select.Item id={item.id} supportingText={item.supportingText} icon={item.icon}>
                                {item.label}
                            </Select.Item>
                        )}
                    </AriaListBox>
                </Popover>
            </AriaComboBox>
    );

    /*
     * As pílulas mais leves (21/12/2026, pedido do Victor; das três direções, "Pílulas mais leves"): a fileira é a
     * resposta, um toque acende e outro apaga, e a caixa de busca, que ocupava a linha toda acima dos atalhos, virou o
     * link "Buscar" no fim da fileira, que abre o campo embaixo. O desenho de antes (a caixa com as fichas e os atalhos
     * "+ Nome" embaixo) segue no `return` de baixo, para quem não tem atalhos.
     */
    if (comAtalhos && BUSCA_ATRAS_DO_LINK) {
        return (
            <div className="flex flex-col">
                <div
                    role="group"
                    aria-label={rotulo}
                    aria-disabled={isDisabled || undefined}
                    className={cx(GRUPO_DE_PILULAS, "items-center transition-opacity duration-100 ease-linear", isDisabled && "opacity-50")}
                >
                    {fileira.map((t) => (
                        <AriaToggleButton
                            key={t.id}
                            isSelected={escolhidas.includes(t.id)}
                            isDisabled={isDisabled}
                            onChange={(marcar) => mudar(marcar ? [...escolhidas, t.id] : escolhidas.filter((id) => id !== t.id))}
                            className={({ isSelected, isHovered, isFocusVisible }) => classeDaPilula({ isSelected, isHovered, isFocusVisible })}
                        >
                            {t.nome}
                        </AriaToggleButton>
                    ))}
                    <Button
                        size="sm"
                        color="link-gray"
                        iconLeading={SearchLg}
                        isDisabled={isDisabled}
                        aria-expanded={buscando}
                        aria-label={`Buscar ${rotulo.replace(" (Opcional)", "").toLowerCase()}`}
                        onClick={() => {
                            setBuscando(true);
                            requestAnimationFrame(() => inputRef.current?.focus());
                        }}
                        className="ml-1.5"
                    >
                        Buscar
                    </Button>
                </div>
                <Surgir visivel={buscando} gap={8}>
                    <div className="pt-2">{caixa}</div>
                </Surgir>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-2">
            {caixa}
            {/* Enquanto a leitura automática procura, o campo está bloqueado, e os atalhos ficam no lugar, esmaecidos e sem
                clique, como ele (20/12/2026, pedido do Victor: "a parte com o botão de aprimorar some e faz a altura do campo
                pular"). Antes eles sumiam: no clique do aprimorar, as duas fileiras, 72 px, saíam de uma vez, e a descrição
                inteira subia. Era `atalhos.length > 0 && !isDisabled`. */}
            {atalhos.length > 0 && (
                <div
                    role="group"
                    aria-label={`Sugestões para ${rotulo.replace(" (Opcional)", "")}`}
                    aria-disabled={isDisabled || undefined}
                    // A pílula leve desde 22/12/2026, quando a caixa voltou: sem o "+" e sem o contorno, como as outras
                    // pílulas da ficha. Era `flex flex-wrap gap-2` e, em cada atalho, `rounded-md py-1 pr-2 pl-1.5 text-sm
                    // font-medium text-secondary ring-1 ring-primary hover:bg-primary_hover`, com o `Plus` na frente.
                    className={cx(GRUPO_DE_PILULAS, "transition-opacity duration-100 ease-linear", isDisabled && "opacity-50")}
                >
                    {atalhos.map((t) => (
                        <AriaButton
                            key={t.id}
                            aria-label={`Adicionar ${t.nome}`}
                            isDisabled={isDisabled}
                            onPress={() => mudar([...escolhidas, t.id])}
                            className={({ isHovered, isFocusVisible }) => classeDaPilula({ isSelected: false, isHovered: isHovered && !isDisabled, isFocusVisible })}
                        >
                            {t.nome}
                        </AriaButton>
                    ))}
                </div>
            )}
        </div>
    );
}


/**
 * O título da tela, que diz o tipo do evento e deixa trocá-lo (EVT-201, reunião de 16/12 com a Viviane).
 *
 * Dois problemas de uma vez. A tela não dizia qual tipo estava sendo criado — a pessoa escolhia no menu
 * "Criar evento" e, três campos depois, não tinha mais como conferir. E, escolhido o tipo errado, trocar era
 * sair, perder o que já havia sido preenchido e começar de novo.
 *
 * Por isso o controle é o próprio título, e não um campo a mais: o tipo não é uma resposta do formulário, é o
 * que diz quais perguntas ele faz. Trocar aqui troca as perguntas e mantém as respostas que continuam
 * valendo — nome, datas, local, capa, descrição (EVT-163).
 */
function TituloDoTipo({ titulo, tipo, onTrocar }: { titulo: string; tipo: TipoEvento; onTrocar: (tipo: TipoEvento) => void }) {
    return (
        <Dropdown.Root>
            <AriaButton
                aria-label="Trocar o tipo de evento"
                className={cx(
                    // O botão é o título: herda a tipografia do h1 em vez de voltar ao corpo do texto.
                    "-mx-2 block cursor-pointer rounded-lg px-2 py-0.5 text-left [font:inherit] tracking-[inherit]",
                    "transition duration-100 ease-linear hover:bg-primary_hover",
                    "outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
                )}
            >
                {/* A seta corre com a última palavra, em vez de ser uma coluna ao lado: assim o título quebra
                    linha como qualquer texto, sem um `max-width` em porcentagem que estragaria a medida do h1. */}
                <span className="break-words">{titulo}</span>
                <ChevronDown className="ml-1.5 inline size-5 align-[-0.15em] text-fg-quaternary" aria-hidden="true" />
            </AriaButton>
            <Dropdown.Popover className="w-56" placement="bottom start">
                <Dropdown.Menu aria-label="Tipo do evento" selectionMode="single" selectedKeys={[tipo]} onAction={(k) => onTrocar(k as TipoEvento)}>
                    {TIPOS_DE_EVENTO.map((x) => (
                        <Dropdown.Item key={x.id} id={x.id} label={x.label} icon={x.icon} />
                    ))}
                </Dropdown.Menu>
            </Dropdown.Popover>
        </Dropdown.Root>
    );
}

/**
 * Seção do formulário no layout de 14/12/2026 (EVT-85): o título fica fora, acima do cartão. Seção de um
 * campo só (Onde) vem sem cartão.
 */
const Secao = ({
    titulo,
    descricao,
    cartao = true,
    container = false,
    classeDoCartao,
    acao,
    children,
}: {
    titulo: string;
    descricao?: string;
    /** À direita do título (o "Ver na página" e a contagem do Antes de ir, EVT-223). */
    acao?: ReactNode;
    cartao?: boolean;
    /** A seção inteira, com o título, no container da ficha (`CONTAINER_DA_FICHA`, 20/12/2026). */
    container?: boolean;
    /** Ajuste do cartão desta seção; hoje só o Mapa, que abre mão do padding quando o quadro o preenche (EVT-203). */
    classeDoCartao?: string;
    children: ReactNode;
}) => (
    // No container, 20 px entre o título e a primeira linha. Era sempre `flex flex-col gap-3`.
    <section className={cx("flex flex-col", container ? cx("gap-5", CONTAINER_DA_FICHA) : "gap-3")}>
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
            <div className="flex flex-col gap-0.5">
                <h2 className="text-lg font-semibold text-primary">{titulo}</h2>
                {descricao && <p className="max-w-[65ch] text-sm text-tertiary">{descricao}</p>}
            </div>
            {acao}
        </div>
        <div className={cx("flex flex-col", cartao ? "gap-5 rounded-2xl bg-primary p-5 ring-1 ring-secondary md:p-6" : "gap-4", classeDoCartao)}>{children}</div>
    </section>
);
const Grade = ({ children }: { children: ReactNode }) => <div className="grid gap-4 md:grid-cols-2">{children}</div>;

/**
 * Uma linha da ficha do evento (EVT-216): o ícone e o rótulo do DS em cima, os campos embaixo. A partir do sm os
 * campos começam na coluna do rótulo, com o ícone sozinho na margem, como na ficha do Luma; no celular eles ocupam a
 * largura toda. `grupo` dá o rótulo a um conjunto de campos (o Quando); um campo só tem o próprio nome.
 */
/*
 * `aoLado` é um campo numa terceira coluna a partir do `md`, com o rótulo na linha do rótulo da linha e a caixa na
 * dos campos (o Código SEFAZ, ao lado do local); abaixo do `md`, ele desce para baixo dos campos. A coluna só existe
 * enquanto há o que pôr nela, por isso o respiro do ícone mora na largura da primeira coluna (2 rem: o ícone e
 * 0,75 rem), e não num gap-x, que sobraria ao lado de uma coluna vazia.
 */
/*
 * Sem a coluna dos ícones em 20/12/2026 (pedido do Victor, com o Luma de referência: "algo semelhante a isso,
 * removendo os ícones na lateral esquerda"): o rótulo e os campos começavam na margem, alinhados ao nome do evento,
 * e a idade escolhida ficava com o contorno cortado na margem. A mudança voltou atrás no mesmo dia (pedido do Victor: "volte os campos ao que eram, a faixa etária tá cortada").
 * O que ela trocava fica comentado aqui embaixo: `semRotulo` (o rótulo só para o leitor de tela, no Onde e no
 * Quando), a grade sem a coluna de 2 rem e o ícone fora.
 */
/*
 * Sem o ícone ao lado do rótulo de novo, ainda em 20/12/2026 (pedido do Victor: "ao lado do label pode remover o ícone"), agora com os containers da ficha: o respiro de
 * 20 px do container (16 no celular) afasta os campos da margem, e a idade escolhida não encosta mais nela. O rótulo
 * fica à vista, como era. `icone` continua no tipo para as chamadas não mudarem, mas não aparece.
 */
const LinhaDaFicha = ({
    // icone: Icone,
    rotulo,
    id,
    grupo = false,
    aoLado,
    solta = false,
    ajuda,
    // semRotulo = false,
    embaixo,
    children,
}: {
    icone?: FC<{ className?: string }>;
    rotulo: string;
    // /** O rótulo só para o leitor de tela: o bloco já diz do que trata (o Onde e o Quando, como no Luma, 20/12/2026). */
    // semRotulo?: boolean;
    id: string;
    /** O ícone de ajuda do rótulo, quando o campo dentro esconde o dele (o programa de membros). */
    ajuda?: string;
    grupo?: boolean;
    /** Sem o respiro próprio: quem a contém separa as linhas com `gap` (as seções da ficha contínua, EVT-222). */
    solta?: boolean;
    aoLado?: ReactNode;
    /**
     * Uma linha a mais, na largura toda, embaixo dos campos e do `aoLado` (o mapa do lugar no Onde 20/12/2026, pedido do Victor: "coloque o mapa com largura de 100%").
     * Fica a 16 px dos campos: os 12 do `gap-y-3` e 4 de respiro, o vão de antes, quando ele morava com o local.
     */
    embaixo?: ReactNode;
    children: ReactNode;
}) => (
    // <div className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3 gap-y-3 py-5 md:py-6">
    // Sem o cartão em volta, a primeira linha começa colada ao respiro do nome e a última termina no do botão.
    // Sem divisor (EVT-222), 32 px entre as linhas: o espaço agrupa. Com divisor eram 40 e 48 (`py-5 md:py-6`).
    <div
        className={cx(
            // Com o ícone (até 20/12/2026): "grid grid-cols-[2rem_minmax(0,1fr)] gap-y-3".
            "grid gap-y-3",
            !solta && (FICHA_CONTINUA ? "py-4 first:pt-0 last:pb-0" : "py-5 first:pt-0 last:pb-0 md:py-6"),
            // Com o ícone: aoLado != null && "md:grid-cols-[2rem_minmax(0,1fr)_auto]".
            aoLado != null && "md:grid-cols-[minmax(0,1fr)_auto]",
        )}
    >
        {/* <Icone aria-hidden="true" className="size-5 self-center text-fg-quaternary" /> */}
        {/* Com o `aoLado`, o rótulo e os campos ficam na primeira coluna (`md:col-start-1`); sem isso, os campos subiriam
            para a segunda. Com o ícone eram `self-center` no rótulo e
            `col-span-2 … sm:col-span-1 sm:col-start-2` nos campos. */}
        <Label id={id} elementType="span" tooltip={ajuda} className="self-center md:col-start-1">
            {rotulo}
        </Label>
        <div role={grupo ? "group" : undefined} aria-labelledby={grupo ? id : undefined} className="flex min-w-0 flex-col gap-4 md:col-start-1">
            {children}
        </div>
        {aoLado}
        {/* `col-span-full`, e não `col-span-2`: sem o `aoLado`, a grade tem uma coluna só, e o 2 criaria outra. */}
        {embaixo != null && <div className="flex min-w-0 flex-col gap-4 pt-1 md:col-span-full">{embaixo}</div>}
    </div>
);

/** Trecho de endereço: sem acento, minúsculo, com hífen no lugar de espaço e pontuação ("Noite Coral - Edição" vira "noite-coral-edicao"). */
const emSlug = (texto: string) =>
    texto
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

/** Nome do local cortado em 30 letras no cartão; o inteiro fica no title (CEV-26). */
const cortarNome = (nome: string) => (nome.length > 30 ? `${nome.slice(0, 30).trimEnd()}…` : nome);

/**
 * Local com a busca de endereço (API; no protótipo, simulada). Busca a partir de 3 letras (CEV-25); a lista
 * abre só com resultados; "Buscando…" e "Nenhum local encontrado" ficam dentro do campo. Escolhido, o local
 * vira um cartão com o nome, a cidade, Renomear e o X para trocar, e embaixo "Ver no mapa" (EVT-179). Sair do
 * campo com texto que não virou local limpa o campo: local só vale escolhido da lista.
 */
const CampoLocal = ({
    valor,
    onChange,
    erro,
}: {
    valor: (LocalEncontrado & { apelido?: string }) | null;
    onChange: (v: (LocalEncontrado & { apelido?: string }) | null) => void;
    erro?: string;
}) => {
    const { t } = useTextos();
    const [texto, setTexto] = useState("");
    const [resultados, setResultados] = useState<LocalEncontrado[]>([]);
    const [buscando, setBuscando] = useState(false);
    const [renomeando, setRenomeando] = useState<string | null>(null);
    // O bloco "Adicionar local do evento", que abria a busca no clique (20/12/2026, como o Luma), voltou atrás no mesmo dia (pedido do Victor: "volte os campos ao que eram, a faixa etária tá cortada").
    // Era assim, com o `if (!buscaAberta)` mais abaixo:
    // const [buscaAberta, setBuscaAberta] = useState(false);
    // const abrirBusca = () => {
    //     flushSync(() => setBuscaAberta(true));
    //     caixaRef.current?.querySelector<HTMLInputElement>("input")?.focus();
    // };
    const caixaRef = useRef<HTMLDivElement>(null);
    const escolhidoRef = useRef(!!valor);
    escolhidoRef.current = !!valor;

    useEffect(() => {
        if (valor) return;
        let ativo = true;
        if (texto.trim().length < 3) {
            setResultados([]);
            setBuscando(false);
            return;
        }
        setBuscando(true);
        const tempo = setTimeout(() => {
            buscarLocais(texto).then((r) => {
                if (!ativo) return;
                setResultados(r);
                setBuscando(false);
            });
        }, 200);
        return () => {
            ativo = false;
            clearTimeout(tempo);
        };
    }, [texto, !!valor]);

    if (valor) {
        const nome = valor.apelido?.trim() || valor.nome;
        const salvarNome = () => {
            if (renomeando === null) return;
            const novo = renomeando.trim();
            // Vazio ou igual ao da busca volta ao nome original.
            onChange({ ...valor, apelido: novo && novo !== valor.nome ? novo : undefined });
            setRenomeando(null);
        };
        // O "Ver no mapa" saiu (ver embaixo); era o endereço dele:
        // const mapa = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${valor.nome}, ${valor.cidade}`)}`;
        return (
            <div className="flex flex-col items-start gap-2">
                {/* No bloco com fundo (20/12/2026, desfeito no mesmo dia) era `bg-secondary py-3 pr-2 pl-4`, sem contorno e
                    sem o alfinete. */}
                <div className="flex w-full items-center gap-3 rounded-xl bg-primary py-3 pr-2 pl-4 ring-1 ring-secondary">
                    <MarkerPin02 className="size-5 shrink-0 text-fg-quaternary" aria-hidden="true" />
                    {renomeando !== null ? (
                        <div
                            className="min-w-0 flex-1"
                            onKeyDown={(e) => {
                                if (e.key === "Enter") salvarNome();
                                if (e.key === "Escape") setRenomeando(null);
                            }}
                        >
                            <Input aria-label="Nome do local" size="sm" autoFocus value={renomeando} onChange={setRenomeando} onBlur={salvarNome} hint={`Na busca: ${valor.nome}`} />
                        </div>
                    ) : (
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-md font-medium text-primary" title={nome.length > 30 ? nome : undefined}>
                                {cortarNome(nome)}
                            </p>
                            <p className="truncate text-sm text-tertiary">{valor.cidade}</p>
                        </div>
                    )}
                    {renomeando === null && (
                        <Button size="sm" color="link-gray" onClick={() => setRenomeando(nome)}>
                            Renomear
                        </Button>
                    )}
                    <ButtonUtility
                        icon={XClose}
                        size="sm"
                        color="tertiary"
                        tooltip="Trocar o local"
                        onClick={() => {
                            onChange(null);
                            setTexto("");
                            setRenomeando(null);
                            // A busca volta com o cursor nela. (No bloco, também `setBuscaAberta(true)`.)
                            requestAnimationFrame(() => caixaRef.current?.querySelector<HTMLInputElement>("input")?.focus());
                        }}
                    />
                </div>
                {/* O "Ver no mapa" (EVT-179), que abria o Google Maps numa aba nova, saiu em 20/12/2026 (pedido do Victor:
                    "troque o 'Ver no mapa' por 'Adicionar mapa do lugar'"): embaixo do local fica só o "Adicionar mapa do
                    lugar", e o produtor já sabe onde é o lugar que escolheu. Era:
                <Button href={mapa} target="_blank" rel="noreferrer" size="sm" color="link-color" iconTrailing={LinkExternal01}>
                    Ver no mapa
                </Button> */}
            </div>
        );
    }

    const vazio = texto.trim().length >= 3 && !buscando && resultados.length === 0;
    // if (!buscaAberta)
    //     return (
    //         <div className="flex flex-col gap-1.5">
    //             {/* 68 px, a altura do local escolhido e da busca aberta: abrir e escolher não mexem no que vem embaixo. */}
    //             <button
    //                 type="button"
    //                 onClick={abrirBusca}
    //                 aria-invalid={erro ? true : undefined}
    //                 className={cx(
    //                     "flex w-full flex-col items-start rounded-xl bg-secondary px-4 py-3 text-left outline-focus-ring transition duration-100 ease-linear hover:bg-secondary_hover focus-visible:outline-2",
    //                     erro && "ring-1 ring-error_subtle ring-inset",
    //                 )}
    //             >
    //                 <span className="text-md font-medium text-secondary">Adicionar local do evento</span>
    //                 <span className="text-sm text-tertiary">Busque um estabelecimento ou cidade</span>
    //             </button>
    //             {erro && <p className="text-sm text-error-primary">{erro}</p>}
    //         </div>
    //     );
    return (
        // Com erro, o contorno do campo fica como o do Input (o ComboBox do DS só pinta o texto de apoio).
        // No bloco com fundo (20/12/2026, desfeito no mesmo dia) era `cx("rounded-xl bg-secondary p-3.5", erro && CONTORNO_DE_ERRO)`,
        // e sair sem escolher também fazia `setBuscaAberta(false)`.
        <div
            ref={caixaRef}
            className={erro ? CONTORNO_DE_ERRO : undefined}
            // Texto solto não é local: ao sair do campo sem escolher, ele some (CEV-25).
            onBlur={() => setTimeout(() => !escolhidoRef.current && !caixaRef.current?.contains(document.activeElement) && setTexto(""), 150)}
        >
            <ComboBox
                aria-label="Local do evento"
                placeholder="Busque um estabelecimento ou cidade"
                shortcut={false}
                // Com resultados vindos da API, o ComboBox abre quando a lista chega; sem resultado, não abre.
                allowsEmptyCollection
                // Quem filtra é a API: o ComboBox mostra os resultados como vieram.
                defaultFilter={() => true}
                inputValue={texto}
                onInputChange={setTexto}
                selectedKey={null}
                onSelectionChange={(k) => {
                    if (k == null) return;
                    const l = resultados.find((r) => r.id === k);
                    if (l) onChange(l);
                    // No bloco (20/12/2026, desfeito no mesmo dia), também `setBuscaAberta(false)`.
                }}
                items={resultados.map((r) => ({ id: r.id, label: r.nome, supportingText: r.cidade }))}
                status={
                    buscando ? (
                        <>
                            <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-secondary border-t-fg-brand-primary motion-reduce:animate-none" />
                            {t.buscando}
                        </>
                    ) : vazio ? (
                        t.nenhumLocal
                    ) : undefined
                }
                isInvalid={!!erro}
                hint={erro ?? (texto.trim() && texto.trim().length < 3 ? "Digite ao menos 3 letras." : undefined)}
            >
                {(item) => (
                    <Select.Item id={item.id} supportingText={item.supportingText} icon={item.icon}>
                        {item.label}
                    </Select.Item>
                )}
            </ComboBox>
        </div>
    );
};

interface CampoSelectProps {
    label: string;
    opcoes: Opcao[];
    valor: string;
    onChange: (v: string) => void;
    placeholder?: string;
    hint?: string;
    erro?: string;
    isRequired?: boolean;
    isDisabled?: boolean;
    ocultarLabel?: boolean;
    /** Campo opcional: mostra o × para voltar ao vazio (UI-FRM-003). */
    limpavel?: boolean;
    /** Ícone dentro do campo, à esquerda (o do Select do DS). */
    icone?: FC;
    className?: string;
}

const CampoSelect = ({ label, opcoes, valor, onChange, placeholder, hint, erro, isRequired, isDisabled, ocultarLabel, limpavel, icone, className }: CampoSelectProps) => {
    const { t } = useTextos();
    return (
    <div data-erro={erro ? "" : undefined} className={cx("relative", erro && CONTORNO_DE_ERRO, className)}>
        <Select
            label={ocultarLabel ? undefined : label}
            aria-label={ocultarLabel ? label : undefined}
            placeholder={placeholder}
            icon={icone}
            items={opcoes}
            selectedKey={valor || null}
            onSelectionChange={(k) => k != null && onChange(String(k))}
            isRequired={isRequired}
            isDisabled={isDisabled}
            isInvalid={!!erro}
            hint={erro ?? hint}
        >
            {(item) => (
                <Select.Item id={item.id} supportingText={item.supportingText} icon={item.icon}>
                    {item.label}
                </Select.Item>
            )}
        </Select>
        {/* × dentro do campo, antes da seta: aparece só com algo escolhido (UI-FRM-003). */}
        {limpavel && valor && !isDisabled && (
            <button
                type="button"
                aria-label={formatar(t.limparCampo, { campo: label })}
                onClick={() => onChange("")}
                className={cx(
                    "absolute right-9 flex size-7 items-center justify-center rounded-md text-fg-quaternary outline-focus-ring transition duration-100 ease-linear hover:bg-primary_hover hover:text-fg-quaternary_hover focus-visible:outline-2",
                    // Centro do gatilho (40 px): rótulo 20 px + 6 px de espaço + 6 px.
                    ocultarLabel ? "top-1.5" : "top-8",
                )}
            >
                <XClose className="size-4" />
            </button>
        )}
    </div>
    );
};


