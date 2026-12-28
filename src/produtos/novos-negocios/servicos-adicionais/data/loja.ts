import bonePretoFrente from "../assets/loja/bone-preto-frente.svg";
import bonePretoLado from "../assets/loja/bone-preto-lado.svg";
import boneAreiaFrente from "../assets/loja/bone-areia-frente.svg";
import boneAreiaLado from "../assets/loja/bone-areia-lado.svg";
import bucketPreto from "../assets/loja/bucket-preto.svg";
import camisetaOffCostas from "../assets/loja/camiseta-off-costas.svg";
import camisetaOffDetalhe from "../assets/loja/camiseta-off-detalhe.svg";
import camisetaOffFrente from "../assets/loja/camiseta-off-frente.svg";
import camisetaPretaCostas from "../assets/loja/camiseta-preta-costas.svg";
import camisetaPretaDetalhe from "../assets/loja/camiseta-preta-detalhe.svg";
import camisetaPretaFrente from "../assets/loja/camiseta-preta-frente.svg";
import copo from "../assets/loja/copo.svg";
import ecobagCru from "../assets/loja/ecobag-cru.svg";
import moletomPretoCostas from "../assets/loja/moletom-preto-costas.svg";
import moletomPretoFrente from "../assets/loja/moletom-preto-frente.svg";
import { EVENTO, type Evento } from "./servicos";

/**
 * Loja oficial do evento (merchandising) — Checkout de Adicionais, fase 02 (POR-405).
 *
 * Arquitetura própria, separada dos serviços (Uber, recarga, seguro): vitrine com vários produtos,
 * variações (cor e tamanho), quantidade e sacola com um pagamento só. A retirada é na loja oficial,
 * no dia do evento, com o QR code da confirmação (e da Carteira).
 *
 * TUDO aqui é ILUSTRATIVO: produtos, preços, estoque, limite por pedido e fotos (desenhos feitos
 * para o protótipo). Não são dados de nenhum produtor.
 */

/** Limite de unidades de cada produto por pedido (premissa do protótipo, a confirmar com Produto). */
export const LIMITE_POR_PEDIDO = 4;

export interface Cor {
    id: string;
    nome: string;
    /** Amostra da cor no seletor (CSS). */
    amostra: string;
    fotos: string[];
}

export interface Produto {
    id: string;
    nome: string;
    preco: number;
    descricao: string;
    /** Detalhes curtos abaixo da descrição (tecido, medidas). */
    detalhes: string[];
    cores: Cor[];
    /** Sem tamanhos: tamanho único (boné, copo, ecobag). */
    tamanhos?: string[];
    /** Variações esgotadas: "cor:tamanho" (ex.: "preta:G"). */
    esgotadas?: string[];
    /** Produto inteiro esgotado. */
    esgotado?: boolean;
    /** Pouco estoque: mostra "Últimas unidades" (no real, depende de um limite de estoque definido). */
    ultimas?: boolean;
}

const PRETA = "#17161c";

export const PRODUTOS: Produto[] = [
    {
        id: "camiseta",
        nome: "Camiseta Aurora",
        preco: 120,
        descricao: "A camiseta oficial do Festival Aurora 2026, com a aurora no peito e o line-up nas costas.",
        detalhes: ["100% algodão", "Modelagem reta, unissex"],
        cores: [
            { id: "preta", nome: "Preta", amostra: PRETA, fotos: [camisetaPretaFrente, camisetaPretaCostas, camisetaPretaDetalhe] },
            { id: "off", nome: "Off-white", amostra: "#f4efe6", fotos: [camisetaOffFrente, camisetaOffCostas, camisetaOffDetalhe] },
        ],
        tamanhos: ["P", "M", "G", "GG"],
        // Estado de variação esgotada: G na cor preta
        esgotadas: ["preta:G"],
    },
    {
        id: "moletom",
        nome: "Moletom Aurora",
        preco: 260,
        descricao: "Moletom com capuz pra quando o sol se pôr no Villa-Lobos.",
        detalhes: ["Algodão e poliéster, felpado por dentro", "Bolso canguru"],
        cores: [{ id: "preto", nome: "Preto", amostra: PRETA, fotos: [moletomPretoFrente, moletomPretoCostas] }],
        tamanhos: ["P", "M", "G", "GG"],
        ultimas: true,
    },
    {
        id: "bone",
        nome: "Boné Aurora",
        preco: 90,
        descricao: "Boné de aba curva com a aurora bordada na frente.",
        detalhes: ["Tamanho único, com regulagem"],
        cores: [
            { id: "preto", nome: "Preto", amostra: PRETA, fotos: [bonePretoFrente, bonePretoLado] },
            { id: "areia", nome: "Areia", amostra: "#d8c7a6", fotos: [boneAreiaFrente, boneAreiaLado] },
        ],
    },
    {
        id: "copo",
        nome: "Copo Aurora 500 ml",
        preco: 35,
        descricao: "Copo reutilizável pra usar nos bares do festival e levar de lembrança.",
        detalhes: ["500 ml", "Plástico reutilizável, sem BPA"],
        cores: [{ id: "unica", nome: "Transparente", amostra: "#ffffff", fotos: [copo] }],
    },
    {
        id: "ecobag",
        nome: "Ecobag Aurora",
        preco: 60,
        descricao: "Ecobag de algodão cru pra carregar o essencial no dia.",
        detalhes: ["Algodão cru", "40 x 38 cm"],
        cores: [{ id: "cru", nome: "Cru", amostra: "#e6dcc6", fotos: [ecobagCru] }],
    },
    {
        id: "bucket",
        nome: "Bucket Aurora",
        preco: 95,
        descricao: "Chapéu bucket preto com a aurora bordada.",
        detalhes: ["Tamanho único"],
        cores: [{ id: "preto", nome: "Preto", amostra: PRETA, fotos: [bucketPreto] }],
        // Estado de produto esgotado
        esgotado: true,
    },
];

export const produtoPorId = (id: string | undefined) => PRODUTOS.find((p) => p.id === id);

export const varianteEsgotada = (produto: Produto, cor: string, tamanho?: string) =>
    !!produto.esgotado || (tamanho != null && (produto.esgotadas ?? []).includes(`${cor}:${tamanho}`));

/** Cor sem nenhum tamanho disponível conta como esgotada. */
export const corEsgotada = (produto: Produto, cor: string) => !!produto.esgotado || (!!produto.tamanhos && produto.tamanhos.every((t) => varianteEsgotada(produto, cor, t)));

/** Evento da loja no protótipo. */
export const EVENTO_LOJA: Evento = EVENTO;

/** Textos da loja (agente de Writing com ux-copy, 28/12/2026). {noEvento} e {evento} vêm do evento. */
export const LOJA = {
    marca: "Loja oficial",
    titulo: "Escolha agora, retire {noEvento}",
    legenda: "Camiseta, boné, copo e mais. Pague aqui e retire na loja oficial, no dia do evento.",
    esgotado: "Esgotado",
    ultimas: "Últimas unidades",
    recarga: { titulo: "Faça sua recarga", apoio: "Saldo pra comer e beber {noEvento}", acao: "Fazer recarga" },
    produto: {
        cor: "Cor",
        tamanho: "Tamanho",
        quantidade: "Quantidade",
        limite: `Até ${LIMITE_POR_PEDIDO} por pedido`,
        limiteAtingido: `Você chegou ao limite de ${LIMITE_POR_PEDIDO} por pedido`,
        retirada: "Retire na loja oficial, no dia do evento",
        cta: "Adicionar à sacola",
        ctaEsgotado: "Produto esgotado",
        escolhaTamanho: "Escolha um tamanho pra continuar",
        naSacola: "{produto} na sacola",
        voltar: "Voltar para a loja",
    },
    barra: { verSacola: "Ver sacola" },
    sacola: {
        titulo: "Sua sacola",
        vazia: { titulo: "Sua sacola tá vazia", legenda: "Escolha um produto da loja pra começar.", cta: "Ver produtos" },
        cta: "Ir para o pagamento",
        voltar: "Voltar para a loja",
        aviso: "Você retira tudo na loja oficial, no dia do evento, com o QR code da Carteira.",
    },
    checkout: { voltar: "Voltar para a sacola", retiradaRotulo: "Onde retirar", retiradaValor: "Loja oficial · {evento}", retiradaApoio: "No dia do evento" },
    confirmacao: {
        titulo: "Tudo certo com seu pedido",
        legenda: "É só mostrar o QR code na loja oficial, no dia do evento. Ele também fica salvo na sua Carteira.",
        qrTitulo: "Seu QR code de retirada",
        qrLegenda: "Mostre na loja oficial pra pegar seus produtos",
        passos: ["Procure a loja oficial {noEvento}", "Retire no dia do evento, enquanto a loja estiver aberta", "Mostre o QR code pela Carteira e pronto"],
        ctaCarteira: "Ver na Carteira",
        ctaServicos: "Ver outros serviços",
    },
    hub: {
        titulo: "Leve o Aurora pra casa",
        apoio: "Camiseta, boné e mais na loja oficial",
        rotulo: "Ver a loja oficial, com camiseta, boné e mais",
        status: { titulo: "Seus produtos estão garantidos", apoio: "{itens} · retire na loja oficial", acao: "Ver QR code", rotulo: "Produtos da loja oficial comprados. Ver QR code" },
    },
};
