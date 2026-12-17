# Compra de pacotes multieventos: regras

> **Rotas:** `/futebol/pacotes` (sem id, abre o primeiro pacote multieventos publicado), `/futebol/pacotes/:multieventosId` (`?perfil=geral|ouro`, `?esgota=1`)
> **No menu:** Backstage › Pacotes › pacote multieventos › "Ver no site" (PMV-55)
> **Versão em uso:** única (`pacotes-multieventos/`)
> **Revisado em:** 2026-12-08

Este arquivo é a fonte da verdade do comportamento da feature. Mudou uma regra no código, mude
aqui no mesmo commit. Achou divergência entre código e este arquivo, registre em **Em aberto**
em vez de escolher um lado em silêncio.

## O que é

O torcedor escolhe um pacote, os jogos, os ingressos e a mesma cadeira em todos os jogos, e paga
numa compra só. Sai um ingresso por jogo na carteira. A configuração é feita no
Backstage (`backstage/pacotes-multieventos`, PMV-xx). Fica em futebol porque o checkout do
marketplace não tem mapa de cadeiras e imports entre produtos são proibidos.

## Dados

| Dado | De onde vem | Grava? |
| --- | --- | --- |
| Pacotes multieventos, pacotes, aberturas, jogos | `@/plataforma/pacotes-multieventos.ts` (ver PMV, seção Dados) | não |
| Compra (vendidos por lote, pacotes vendidos, cadeiras) | `registrarCompraDePacote`, no `localStorage` `plataforma:pacotes-multieventos:v1` | sim, no navegador |
| Perfil do torcedor e o que ele já tem | Barra do protótipo (`?perfil=`): ouro já tem ingresso de sócio no jogo e3; geral já comprou 1 pacote | não |

## Regras

- **PMC-01** Só aparecem os pacotes "À venda" (PMV-40) das aberturas vigentes que têm o perfil do torcedor (geral ou sócio) em alguma configuração; da abertura, valem os pacotes das configurações com esse perfil (PMV-52).
- **PMC-02** Sem abertura vigente para o perfil: "Volte na próxima abertura".
- **PMC-03** Desenho do link de compra real: barra INGRESSE com o nome de quem está logado, barra branca com o nome do pacote multieventos, seta de voltar, "Compartilhar" e "Preciso de ajuda"; sempre no tema claro. No desktop, mapa do estádio à esquerda e painel de 640 px à direita, com o cabeçalho da etapa, "Adicionar código ou cupom" (ainda sem cupom de pacote: responde "Cupom inválido ou não encontrado.") e o total no pé ("Total a pagar", "+ taxas do meio de pagamento" e o botão). No celular, o mapa vai para o topo e o total fica fixo no rodapé. Passos: pacote › jogos › setor e ingresso › cadeira › resumo › pronto. _(components/checkout-ingresse.tsx, components/barra-total.tsx, pages/compra-de-pacotes.tsx)_
- **PMC-04** Limite de compra por usuário (PMV-16): atingido, o torcedor não compra mais ("Você já comprou N pacotes, o máximo por usuário neste evento.").
- **PMC-05** O cabeçalho do passo do pacote mostra o público do torcedor e, embaixo do título, o local, só quando todos os jogos são no mesmo local (PMV-13).
- **PMC-10** Quantidade fixa (todos os jogos): os jogos vêm marcados e travados. O torcedor escolhe: marca entre o mínimo e o máximo efetivos (PMV-08). No máximo, desmarque um para trocar.
- **PMC-11** Jogo em que o sócio já tem ingresso de sócio fica bloqueado (limite de 1 por jogo).
- **PMC-12** O desconto mostrado acompanha a faixa da quantidade escolhida (PMV-09).
- **PMC-20** Setor e ingresso: um card por setor, como no link de compra real (nome, "Ver no mapa" e os acessos do setor). "Ver no mapa" destaca o setor no mapa do estádio. Ao abrir o card, os ingressos do setor, com o valor nos jogos escolhidos quando o ingresso existe em todos, ou "Em N dos M jogos". O ingresso escolhido vale para todos os jogos; se um jogo não tem esse ingresso, o torcedor escolhe outro só para ele. Ou "Escolher um ingresso diferente para cada jogo". Todos os jogos precisam de ingresso. Os acessos são dado de exemplo (Gold Oeste usa A, N, T, como os outros setores Gold).
- **PMC-30** Cadeiras: o mapa de cadeiras do setor toma o lugar do mapa do estádio; com mais de um setor, "Ver no mapa" troca o setor. A cadeira só está livre se estiver livre em todos os jogos escolhidos. A1 a A4 são de sócio. Reserva de 10 minutos, com o tempo no pé do painel. No celular, o mapa rola para o lado, com a dica "Arraste o mapa".
- **PMC-40** Resumo: um card por jogo (data, hora, setor, ingresso e cadeira), o aviso de que sai um ingresso por jogo na carteira (o pacote multieventos não exige face) e, no pé, valor dos ingressos, desconto do pacote e total. O pagamento é no gateway, fora desta tela: "Ir para o pagamento" simula o pagamento aprovado. Não mostra valor por jogo (depende de validação jurídica). Preços sem centavos quando redondos; desconto escrito como "N% de desconto".
- **PMC-41** "Simular esgotar" (`?esgota=1`): na hora de pagar, um ingresso esgota; os outros jogos continuam reservados e o torcedor troca só aquele.
- **PMC-50** Pronto: um ingresso por jogo na carteira. A compra soma em vendidos, lote e cadeiras.

## Em aberto

- Pagamento e carteira são simulados.
- A posição do destaque do "Ver no mapa" é aproximada, sobre a imagem do mapa (não há mapa vetorial no protótipo).
- Perfil do torcedor vem da barra do protótipo, não de login.

## Fontes

- Protótipo v5: `~/PM-Esportes/prototipos/pacotes-multieventos-v5/` (vitrine.js).
