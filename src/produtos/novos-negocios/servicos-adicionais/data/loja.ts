import bonePretoFrente from "../assets/loja/bone-preto-frente.svg";
import boneAreiaFrente from "../assets/loja/bone-areia-frente.svg";
import bucketPreto from "../assets/loja/bucket-preto.svg";
import camisetaOffFrente from "../assets/loja/camiseta-off-frente.svg";
import camisetaPretaFrente from "../assets/loja/camiseta-preta-frente.svg";
import copo from "../assets/loja/copo.svg";
import ecobagCru from "../assets/loja/ecobag-cru.svg";
import moletomPretoFrente from "../assets/loja/moletom-preto-frente.svg";
import { EVENTO, type Evento } from "./servicos";

/**
 * Loja oficial do evento (merchandising) — Checkout de Adicionais, fase 02 (POR-405).
 *
 * Arquitetura própria, separada dos serviços (Uber, recarga, seguro): vitrine em grade com a
 * quantidade embaixo de cada produto e o resumo ao lado, que vai se montando (um pagamento só). A retirada é na loja oficial,
 * no dia do evento, com o QR code da confirmação (e da Carteira).
 *
 * TUDO aqui é ILUSTRATIVO: produtos, preços, estoque, limite por pedido e fotos (desenhos feitos
 * para o protótipo). Não são dados de nenhum produtor.
 */

/** Limite de unidades de cada produto por pedido (premissa do protótipo, a confirmar com Produto). */
export const LIMITE_POR_PEDIDO = 4;

/**
 * Cada item é um produto próprio, já com cor e tamanho no nome ("Camiseta Aurora Preta · M"): a
 * plataforma ainda não tem variações num mesmo item (designer, 28/12/2026).
 */
export interface Produto {
    id: string;
    nome: string;
    preco: number;
    descricao: string;
    foto: string;
    /** Esgotado: foto apagada, selo e sem seletor de quantidade. */
    esgotado?: boolean;
    /** Pouco estoque: "Últimas unidades" (no real, depende de um limite de estoque definido). */
    ultimas?: boolean;
}

const CAMISETA = "Camiseta 100% algodão, modelagem reta, com a aurora no peito e o line-up nas costas. Pra curtir os shows com o festival no corpo e lembrar depois de quem passou pelo palco.";

export const PRODUTOS: Produto[] = [
    { id: "camiseta-preta-p", nome: "Camiseta Aurora Preta · P", preco: 120, descricao: CAMISETA, foto: camisetaPretaFrente },
    { id: "camiseta-preta-m", nome: "Camiseta Aurora Preta · M", preco: 120, descricao: CAMISETA, foto: camisetaPretaFrente },
    // Estado de esgotado
    { id: "camiseta-preta-g", nome: "Camiseta Aurora Preta · G", preco: 120, descricao: CAMISETA, foto: camisetaPretaFrente, esgotado: true },
    { id: "camiseta-off-m", nome: "Camiseta Aurora Off-white · M", preco: 120, descricao: CAMISETA, foto: camisetaOffFrente },
    // Estado de últimas unidades
    { id: "moletom-preto-m", nome: "Moletom Aurora Preto · M", preco: 260, descricao: "Moletom com capuz, felpado por dentro, pra quando o sol se pôr no Villa-Lobos. Vai com você pra noite do festival e continua no armário pra todo rolê frio que vier depois.", foto: moletomPretoFrente, ultimas: true },
    { id: "bone-preto", nome: "Boné Aurora Preto", preco: 90, descricao: "Aba curva, aurora bordada na frente e regulagem atrás.", foto: bonePretoFrente },
    { id: "bone-areia", nome: "Boné Aurora Areia", preco: 90, descricao: "Aba curva, aurora bordada na frente e regulagem atrás.", foto: boneAreiaFrente },
    { id: "copo", nome: "Copo Aurora 500 ml", preco: 35, descricao: "Reutilizável, pra usar nos bares do festival e levar de lembrança. Menos copo descartável a cada rodada e um pedaço do Aurora pra levar pra casa depois do último show.", foto: copo },
    { id: "ecobag", nome: "Ecobag Aurora", preco: 60, descricao: "Algodão cru, 40 x 38 cm, pra carregar o essencial no dia.", foto: ecobagCru },
    { id: "bucket-preto", nome: "Bucket Aurora Preto", preco: 95, descricao: "Chapéu bucket com a aurora bordada.", foto: bucketPreto },
];

/** Ordem da vitrine: últimas unidades primeiro, esgotados sempre no fim (o resto mantém a ordem do cadastro). */
const peso = (p: Produto) => (p.ultimas ? 0 : p.esgotado ? 2 : 1);
export const PRODUTOS_VITRINE = [...PRODUTOS].sort((a, b) => peso(a) - peso(b));

export const produtoPorId = (id: string | undefined) => PRODUTOS.find((p) => p.id === id);

/** Evento da loja no protótipo. */
export const EVENTO_LOJA: Evento = EVENTO;

/** Textos da loja (agente de Writing com ux-copy, 28/12/2026). {noEvento} e {evento} vêm do evento. */
export const LOJA = {
    marca: "Loja oficial",
    titulo: "Escolha agora, retire {noEvento}",
    legenda: "Pague aqui e retire na loja oficial, no dia do evento.",
    esgotado: "Esgotado",
    ultimas: "Últimas unidades",
    // Descrição em até 2 linhas no card; o resto abre num popover (agente de Writing)
    produto: { limite: "Até 4 por pedido", limiteAtingido: "Você chegou ao limite de 4 por pedido", verMais: "Ver mais", verMaisRotulo: "Ver mais sobre {produto}" },
    lista: { itensTitulo: "Seus produtos", limpar: "Limpar tudo", limparRotulo: "Limpar tudo: tirar todos os produtos de Seus produtos", limpo: "Você tirou todos os produtos.", desfazer: "Desfazer" },
    // Botão do card: "Eu quero" (pedido da designer: clima de festival, não de e-commerce); depois do
    // toque, desabilitado como "Já tá levando" (agente de Writing, resposta natural ao "Eu quero"), porque a quantidade se ajusta lá
    botao: {
        adicionar: "Eu quero",
        noResumo: "Já tá levando",
        rotuloAdicionar: "Eu quero {produto}",
        anuncio: "{produto} foi pra Seus produtos. Total: {total}.",
    },
    // Compartilhar a loja (agente de Writing; título neutro porque cada evento lista os seus produtos)
    compartilhar: {
        rotulo: "Compartilhar com a galera",
        titulo: "Passa a dica pra galera",
        legenda: "Manda pra quem vai com você. Cada um escolhe o seu e retira na loja oficial {noEvento}.",
        mensagem: "Olha a loja oficial {proEvento}: dá pra pagar agora e retirar lá, no dia. Vê aí 👇",
    },
    sacola: {
        cta: "Ir para o pagamento",
        // V2 (desktop): bolsa no topo da coluna de produtos e painel lateral (agente de Writing)
        tooltip: "Seus produtos",
        rotuloCom: "Seus produtos: {quantidade}, total de {total}. Abrir",
        rotuloVazia: "Seus produtos: nada por aqui ainda. Abrir",
        vazioTitulo: "Nada por aqui ainda",
        vazioTexto: 'Escolha o que você quer levar pro Aurora. É só tocar em "Eu quero".',
        vazioBotao: "Ver produtos",
    },
    checkout: { voltar: "Voltar para a loja" },
    // Confirmação sem QR code (o QR fica só na Carteira; na hora, pareceria um ingresso), no mesmo desenho
    // e tom das confirmações dos serviços (pedido da designer; copy do agente de Writing)
    confirmacao: {
        titulo: "Tudo certo com seus produtos",
        legenda: "Pra retirar, é só ir à loja oficial no dia do evento.",
        // Passos depois do CTA, com título, como na confirmação do voucher Uber (copy do agente de Writing)
        passosTitulo: "Retire direto na loja oficial",
        // Passos provisórios: a designer ainda vai definir o conteúdo
        passos: ["Procure a loja oficial {noEvento}", "Retire no dia do evento, enquanto a loja estiver aberta", "Mostre o QR code pela Carteira e pronto"],
        ctaCarteira: "Ver na Carteira",
        // Banner da recarga (Meep) embaixo, depois da compra dos produtos
        recarga: {
            titulo: "Produtos garantidos. E a recarga?",
            // "|" marca a quebra de linha no desktop (pedido da designer)
            texto: "Compre antes de sair de casa e use pra comer|e beber {noEvento}.",
            rotulo: "Produtos garantidos. E a recarga? Compre antes de sair de casa e use pra comer e beber {noEvento}. Abrir",
        },
    },
    hub: {
        titulo: "Leve o Aurora pra casa",
        apoio: "Camiseta, boné e mais na loja oficial",
        rotulo: "Ver a loja oficial, com camiseta, boné e mais",
        status: { titulo: "Seus produtos estão garantidos", apoio: "{itens} · retire na loja oficial", acao: "Ver pedido", rotulo: "Produtos da loja oficial comprados. Ver pedido" },
    },
};
