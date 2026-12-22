# Teste de usabilidade do concierge (T1)

Roteiro do plano de discovery, sobre este protótipo. Nada aqui foi validado com pessoas ainda.

## Quem e como
5 pessoas que já dividiram uma mesa ou um camarote. Celular, moderado, cerca de 30 minutos. Pergunta que o teste responde: a pessoa escolhe no mapa, paga e divide sem ajuda, e sabe quem paga o quê (H6, H7)?

## Antes de cada sessão
Abra `/concierge/comprar?ferramentas=1` e toque em **Restaurar dados**. Os dados ficam no aparelho: um link copiado só funciona no mesmo navegador (os pedidos da semente, como `/concierge/cota/p-1002/q2`, funcionam em qualquer aparelho).

## Tarefas
1. "Você vai na sexta com mais 5 pessoas. Escolha uma mesa perto do palco." Sucesso: seleciona uma mesa de 6 da frente.
2. "Pague só a sua parte e deixe o resto para o grupo." Sucesso: chega em `/concierge/comprar/pronto/…` com divisão em 6.
3. "Quanto cada um paga, até quando, e o que acontece se alguém não pagar?" Sucesso: responde valor, data e que o titular responde pelo total.
4. "Você recebeu este link de um amigo" (`/concierge/cota/p-1002/q2`). Pague. Sucesso: chega em `…/pago` e diz se o ingresso já saiu (não).
5. Opcional, com as ferramentas: "Outra pessoa pega este" antes de continuar, e "Recusar próximo pagamento". Sucesso: entende que nada foi cobrado e o que fazer.

## Critérios (do plano)
- Passa com 4 de 5 concluindo as tarefas 1, 2 e 4 sem ajuda.
- Falha se 2 ou mais não entenderem quem paga o quê.

## Eventos a instrumentar (produto, não implementados)
`mapa_aberto`, `espaco_escolhido` (mapa ou lista), `espaco_indisponivel_no_checkout`, `plano_escolhido` (total, sinal, dividir + nº de partes), `pagamento_aprovado`, `pagamento_recusado`, `link_copiado`, `cota_aberta`, `cota_paga`, `prazo_vencido`.

## Critérios de aceite do protótipo
- [ ] Espaço reservado num caminho aparece indisponível no outro.
- [ ] Toda cobrança mostra valor, prazo e quem responde pelo total antes do botão de pagar.
- [ ] Espaço tomado e pagamento recusado dizem que nada foi cobrado.
- [ ] Quem usa teclado ou leitor de tela escolhe o espaço pela lista.
- [ ] Sem quitação, a operação não permite marcar a chegada.
