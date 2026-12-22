# Concierge: mesas e camarotes

> **Rotas:** `/backstage/concierge` (Mapa), `/pedidos`, `/pedidos/:pedidoId`, `/operacao`, `/espacos`; no celular, `/concierge/comprar`, `/concierge/comprar/pronto/:pedidoId`, `/concierge/cota/:pedidoId/:cotaId` (e `/pago`)
> **No menu:** evento › Mesas e camarotes
> **Versão:** protótipo de teste
> **Revisado em:** 2026-12-22

## O que é

Protótipo navegável para testar a venda de mesas e camarotes por dois caminhos sobre o mesmo estoque: venda assistida (a equipe ou um intermediário reserva e envia os links) e compra pelo mapa (a pessoa escolhe e paga sozinha). Fonte: `ingresse-design-skills/knowledge/research/concierge/` (plano de discovery, 22/12/2026). O design decidiu os dois caminhos e o uso do mapa de assentos próprio; **o resto é hipótese**, nenhuma com confiança Média.

## Dados

| Dado | De onde vem | Observação |
| --- | --- | --- |
| Noites, espaços, preços, pedidos | `data/concierge.ts`, semente fictícia | Guardado no navegador (`localStorage`), vale entre abas. Nada vai ao banco compartilhado. |
| Mapa | `components/mapa-da-noite.tsx` | Desenho próprio do protótipo, imita mesa e camarote do mapa de assentos. |

## Regras

### Estoque e prazo
- **CNC-01** Os dois caminhos leem e gravam o mesmo estoque, por noite.
- **CNC-02** Reservar, segurar ou comprar confere de novo se o espaço está livre; se não, nada é cobrado.
- **CNC-03** Mesa e camarote são vendidos inteiros. O preço é do espaço, por noite.
- **CNC-10** O mapa segura o espaço por 15 minutos durante a compra. A reserva de dias, o sinal, o saldo e a divisão são regra do concierge (o mapa de assentos segura no máximo 2 horas).
- **CNC-11** Sem nenhum pagamento, a reserva vencida expira e o espaço volta à venda. Com qualquer valor recebido, o pedido fica "Prazo vencido" e só a equipe libera (cancelando) ou estende.
- **CNC-12** O pedido tem um prazo só; todas as partes usam o mesmo.
- **CNC-13** Com o sinal recebido, o prazo passa a ser o do saldo (N dias antes da noite), se for mais longe que o atual.

### Compra pelo mapa
- **CNC-20** Passos: mapa e lista, titular (nome e celular), quanto pagar.
- **CNC-21** Quem compra vê só "Disponível" ou "Indisponível".
- **CNC-22** Ao lado do mapa há sempre a lista, com as mesmas escolhas (teclado, leitor de tela, toque pequeno).
- **CNC-23** Opções: total, sinal (saldo até a data do saldo) ou dividir como titular, de 2 até a capacidade, em partes iguais; a primeira parte fica com a sobra dos centavos.
- **CNC-24** O titular responde pelo total. Os ingressos saem só com o total pago.
- **CNC-25** O vencimento do que fica em aberto é o do saldo, nunca menos de 24 horas depois da compra.
- **CNC-26** Acabados os 15 minutos, volta ao mapa com o aviso de que nada foi cobrado.

### Venda assistida
- **CNC-30** A equipe vê Livre, Reservado, Vendido e Fora de venda, no mapa e na lista.
- **CNC-31** Tocar em espaço com pedido abre o pedido; espaço em compra no mapa avisa e não abre a reserva.
- **CNC-32** A reserva pede titular, celular, vendedor, prazo (24 h, 48 h ou 7 dias) e a forma de cobrar (sinal e saldo, total ou partes iguais).
- **CNC-33** Desconto exige quem autorizou e o motivo, e não deixa o total abaixo do sinal.
- **CNC-34** Ao reservar, o painel mostra um link por parte.

### Pedidos
- **CNC-40** Situações: Aguardando pagamento, Pago em parte, Quitado, Prazo vencido, Expirou sem pagamento, Cancelado.
- **CNC-41** Os totais (recebido, a receber, comissão a pagar) somam só pedidos que ocupam espaço.
- **CNC-42** A lista mostra vencidos primeiro, depois pelo prazo mais próximo.
- **CNC-43** Pagamento feito por fora pode ser registrado, com como e quando foi pago.
- **CNC-44** Redividir o que falta troca os links em aberto; o que já foi pago não muda.
- **CNC-45** Comissão é um percentual por pedido, sobre o valor **recebido** (inclui o por fora), acompanhada até ser marcada como paga.
- **CNC-46** A equipe pode dar mais 24 horas ou cancelar; cancelar pede confirmação e avisa do reembolso quando há valor recebido.

### Operação
- **CNC-50** Por noite: espaço, titular, lista de nomes (titular e quem pagou ou foi indicado) e situação.
- **CNC-51** Só pedido quitado permite marcar a chegada do titular e as pulseiras; os outros mostram "Não libere a entrada" e quanto falta.

### Produtor
- **CNC-60** Capacidade e "o que inclui" valem para todas as noites; preço, sinal, prazo do saldo e venda são por noite.
- **CNC-61** Sinal maior que zero e até o preço; capacidade de 1 a 30.
- **CNC-62** Mudar preço não altera pedidos já feitos.
- **CNC-63** O desenho do mapa é feito no editor de mapas (Ajustes › Mapas), não aqui.

### Quem paga uma parte e ferramentas do teste
- **CNC-70** `?ferramentas=1` mostra, no celular: "Outra pessoa pega este", "Recusar próximo pagamento" e "Restaurar dados".
- **CNC-80** A tela da parte mostra valor, total, já pago, prazo e quem responde pelo total.
- **CNC-81** O nome é obrigatório e vai para a lista.
- **CNC-82** Parte paga, prazo vencido, cancelado e link trocado têm tela própria.
- **CNC-83** Pagamento é simulado: nenhum dado de cartão ou chave é pedido.

## Estados
Vazio (sem pedidos, sem nomes, busca sem resultado), processando pagamento, pagamento recusado, sem conexão, espaço tomado, 15 minutos esgotados, noite esgotada, pedido não encontrado, link que não vale mais.

## Permissões
Fora do protótipo: qualquer pessoa vê tudo.

## Depende de / afeta
`components/Backstage.tsx` e `grupos-do-evento.ts` (menu), `components/tabela.tsx`, `painel-lateral.tsx`, `modal-de-confirmacao.tsx`.

## Em aberto
- Taxa de serviço, chargeback, reembolso e repasse: nada definido; o protótipo não mostra taxa.
- LGPD: só o nome de convidado; sem pontuação nem perfil de cliente.
- O mapa de assentos próprio não guarda prazo de dias nem nome do cliente; a migração das mesas do Seats.io não está confirmada.
- O que fazer com pedido vencido com dinheiro recebido (quem decide, em quanto tempo).
- Se a primeira parte de uma divisão precisa cobrir o sinal. Hoje não precisa.
- Comissão por pedido ou por grupo de vendedor.
- O item aparece no menu de qualquer evento, mas os dados são de um evento fictício; o cartão do evento no Backstage mostra outro nome e outra data.
- Casas, lista de espera, cupons, mensagens automáticas, relatórios, adicionais e preço dinâmico: fora.
