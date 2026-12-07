# NOTAS · Protótipo de pesquisa · Finanças do produtor

> Briefing de 16/11/2026, ajustes v2 (16/11) e **ajustes v3 (17/11/2026)**, de Laricia Barbosa (Payout). Quando há conflito, vale a v3.
> **Missão da tela (v3):** Finanças é a fonte da verdade de todos os eventos da organização. O produtor precisa saber o que aconteceu, acontece e vai acontecer com o dinheiro dele, e conseguir provar isso sozinho.

## O que existe

| Tela | Rota | Pergunta que responde |
| --- | --- | --- |
| Finanças | `/payout/financas-eventos` | Quanto é meu, onde está e o que eu posso fazer agora? |
| Calendário de liberações | `/payout/financas-eventos/calendario` | Quando o meu dinheiro entra no Disponível? |
| Extrato | `/payout/financas-eventos/extrato` | O que aconteceu com o meu dinheiro, e por que o meu Disponível mudou? |
| Página do evento | `/payout/financas-eventos/:eventoId` | A mesma conta, só deste evento |

- Código: `payout/financas-eventos/` (telas) e `payout/components/financas/` (dados, conta, painéis, estados, shell).
- Cenário pela barra do protótipo ou pela URL: `?cenario=negativo`, `bloqueado`, `carregando`, `erro`, `sem-eventos`.
- Busca, filtros, página e painel aberto ficam na URL em todas as telas: dá para mandar o link da entrevista já no estado certo. Exemplos: `/calendario?tipo=antecipavel`, `/extrato?tipo=repasse-pago&periodo=90`, `/extrato?sentido=saidas`, `?detalhe=taxas`.
- Eventos do briefing: `carnaval`, `ivete`, `numanice`, `arraial`.

## A equação que a tela inteira conta

```
De onde veio:  Vendido − Taxas e custos + Créditos − Devoluções = Líquido
Onde está:     Líquido = Em processamento + Retido + Antecipável + Disponível + Agendado + Repassado
```

Organização em 17/11/2026: R$ 37.415.000 − R$ 569.225 + R$ 72.000 − R$ 43.800 = **R$ 36.873.975**, em R$ 158.400 + R$ 1.822.385 + R$ 2.180.000 + R$ 2.846.095 + R$ 600.000 + R$ 29.267.095. O Líquido é o mesmo da v2; Taxas e custos subiu R$ 8.000 e Devoluções caiu R$ 8.000 (regra 4 da seção 6: custo de operação é Taxas e custos).

## Verificação automática

```bash
node src/produtos/payout/financas-eventos/utils/conferir-contas.ts
```

Confere, nos cenários com dados (normal, total negativo, bloqueado), e sai com erro se algo não fechar:

- cada evento: as duas linhas da equação, e as listas (liberações, devoluções, créditos, taxas, repasses) contra os totais do evento;
- a soma dos 48 eventos = a conta da organização;
- **Calendário:** a soma das liberações = Em processamento + Retido + Antecipável (organização e cada evento), e as três faixas do resumo somam o total;
- **Fechamento mensal:** cada mês fecha, o fim de um mês é o início do seguinte e o mês corrente termina no Disponível do card;
- **Extrato:** saldo inicial + movimentos que afetam o Disponível = saldo final = Disponível do card (em 30 e em 90 dias), e a última linha termina no saldo final; o resumo fecha (inicial + entradas − saídas = final); os repasses agendados somam o Agendado; a origem de cada repasse soma o valor do repasse;
- **painéis de detalhe:** a soma das linhas = o valor do bloco (Vendido, Taxas e custos, Créditos, Devoluções);
- cards do topo e legenda leem o mesmo total.

Resultado em 17/11/2026: todas as contas fecham. Calendário: R$ 572.020 + R$ 2.045.515 + R$ 1.543.250 = R$ 4.160.785; as oito semanas do gráfico, o "depois" (R$ 762.580) e o sem data (R$ 15.000) somam o mesmo total. Extrato de um mês: R$ 1.173.930 (17/10) + R$ 5.483.165 de entradas − R$ 3.811.000 de saídas = R$ 2.846.095.

## Decisões desta rodada (v3)

Regras de negócio decididas (seção 6 dos ajustes)

1. **Saldo negativo de um evento já é descontado do Disponível da organização.** Redação: "Você não precisa pagar nada: o valor já foi descontado do Disponível dos seus outros eventos. Em 26/11, R$ 5.700 retidos são liberados e reduzem o saldo negativo para R$ 19.500." **É um estado futuro:** hoje a alocação entre eventos é manual. Fecha a pendência que estava aberta desde a v2.
2. **Contestação depois da liberação do retido:** "Até dd/mm, contestações saem do retido. Depois disso, saem do seu disponível." Prazo: 120 dias depois do **evento** (a validar com Fraude). Evento com o retido já liberado diz que as contestações saem do disponível.
3. **Em processamento:** "Entra hoje" (sem hora) e "Pix parcelado: entra quando as parcelas forem pagas".
4. **Custo de operação** lançado depois do fechamento é **Taxas e custos**. No Arraial, os R$ 8.000 de equipe extra saíram de Devoluções (ficaram R$ 22.000) e entraram em Taxas e custos (R$ 12.500). O Líquido do evento não mudou.
5. **Antecipar** vale só para o Antecipável. O botão só aparece no card Antecipável, nas linhas Antecipável do Calendário e na página do evento.
6. **Repasses** mostram conta de destino, modalidade, taxa de transferência e valor líquido recebido (página do evento e painel do Extrato). O repasse do Arraial vai para conta de terceiro.
7. **Bloqueado:** o card Disponível para repasse mostra o selo "Pausado" e o valor em cor neutra.

Decisões de interface

8. **Topo:** voltaram os três cards de ação (Disponível para repasse, Antecipável, Repassado), acima de "Resumo financeiro". A repetição dos três valores na legenda é intencional: card para agir, legenda para conferir. Só os três cards têm centavos.
9. **O card Disponível para repasse não é mais clicável** (pedido de 17/11): o link "Ver eventos com dinheiro disponível" saiu e, no lugar, o card diz em quantos eventos o valor está ("Em 16 eventos"). O caminho para a lista filtrada continua no item "Disponível" da legenda.
10. **A taxa da antecipação não aparece** em card, botão ou linha. Só no painel de um movimento de Antecipação já feito, no Extrato.
11. **"Extrato" e não "Histórico"; "Calendário" e não "Agenda"** (decisão de copy dos ajustes).
12. **Vendido da organização** abre "Vendido por evento"; na página do evento, o Vendido leva direto ao relatório de vendas.
13. **Resumo do Calendário em três faixas que não se sobrepõem.** Os rótulos são os pedidos ("Próximos 7 dias", "Próximos 30 dias", "Depois de 30 dias"), e a linha de apoio diz as datas de cada faixa ("Até 24/11", "De 25/11 a 17/12", "A partir de 18/12"). Sem isso, "Próximos 30 dias" pareceria incluir os 7 primeiros e a soma das três não fecharia.
14. **Pix parcelado não tem data:** fica no grupo "Sem data definida", no fim do Calendário, e entra na faixa "Depois de 30 dias" com o aviso "inclui R$ 15.000 sem data".
15. **Filtro "Retido (os dois tipos)" no Calendário:** não estava na lista pedida, mas a legenda de "Líquido por situação" precisa abrir o Calendário com os dois tipos de retido de uma vez.
16. **Extrato do mais recente para o mais antigo, agrupado por dia** (crítica de design de 17/11). Muda a decisão anterior, que seguia o pedido "saldo inicial no topo, saldo final no fim": os dois saldos saíram da lista e foram para o resumo do período, e a lista passou a ler como extrato de banco. Cada dia mostra o Disponível no fim do dia. **A validar com o briefing v3 (seção 4.2).**
17. **Filtros do Extrato escondem linhas, mas "Disponível após" e o saldo do dia são sempre os da organização.** O resumo do período também não muda com os filtros.
18. **O Extrato não mostra repasses agendados em bloco próprio** (pedido de 17/11: o agendamento de repasses fica em outro lugar). O filtro "Repasses agendados" também saiu. O pedido do repasse ("Repasse solicitado") segue no histórico, porque foi quando o valor saiu do Disponível, e o filtro "Repasses pagos" continua: é como a legenda (Repassado) abre o Extrato. A legenda "Agendado" abre o Extrato filtrado por Repasses.
19. **Sem eventos:** a tela principal aparece inteira, zerada, com o vazio de cada seção, em vez de um vazio único.
20. **Cenário "Total negativo":** o aviso do topo continua dizendo que o valor "sai das suas próximas liberações". Vale para a organização inteira negativa; a regra 1 trata de um evento negativo dentro de uma organização positiva.
21. **O Extrato só lista o que mudou o Disponível** (crítica de 17/11). Vendas em processamento e devoluções que saíram do Antecipável ficam de fora por padrão, com um aviso e "Mostrar na lista". Antes elas apareciam com "—". **Muda a seção 4.2 do briefing v3, que listava Vendas entre os movimentos: a validar.**
22. **Cor do valor no Extrato:** entrada em verde, saída em cor neutra; vermelho só para saldo negativo. Antes, taxa e devolução saíam em vermelho e repasse em branco. A mesma regra vale em "Últimos movimentos" e no painel do movimento.
23. **Linha do Extrato sem selo colorido de tipo:** ícone de direção (entrou, saiu, não mudou), título e, embaixo, tipo · evento · conta.
24. **Painel do repasse mostra "De onde veio este valor":** os movimentos mais recentes do evento que formaram o Disponível, até cobrir o valor do repasse.
25. **"Baixar extrato" oferece PDF e Planilha (CSV).** O PDF é simulado (mostra um aviso); o CSV baixa de verdade.
26. **Período padrão do Extrato: do primeiro dia do mês até hoje** (pedido de 17/11), com o atalho "Este mês". Antes era um mês para trás (17/10 a 17/11).
27. **Resumo do Extrato com três números: Entradas, Saídas e Disponível hoje** (pedido de 17/11). O "Disponível em" a data inicial saiu, e com ele os sinais + − =: sem o saldo do início, "entradas − saídas" não dá o Disponível de hoje, e o sinal de igual afirmaria uma conta que não fecha na tela. A conta completa continua verificada pelo script e os saldos seguem no CSV.
28. **Repasse não concluído fora do resumo do Extrato** (pedido de 17/11). O valor que saiu e voltou no mesmo período (Ivete Clareou Turnê, R$ 123.480) não soma em Entradas nem em Saídas: o Disponível não mudou. Na lista, "Repasse solicitado" e "Repasse não concluído" continuam, para o saldo de cada dia fechar. Se só uma das pontas cair no período, ela ainda conta no resumo.
29. **Revisão de copy da tela principal** (17/11, `/design:ux-copy`): tom mais financeiro, frases mais curtas e nenhuma quebra de linha em 1280. Os termos do glossário v3 não mudaram. As legendas fixas dos blocos Créditos, Devoluções e Líquido saíram: repetiam a definição, que continua no tooltip.
30. **"Seus eventos" virou "Saldo por evento"** (crítica e revisão de copy de 17/11, diretriz "somos o banco do produtor"). Continua lista, não tabela (decisão da Laricia). O Disponível de cada evento saiu da frase e virou o número em destaque à direita; a linha de apoio diz sempre a próxima liberação, no mesmo formato. Acima da lista, o total de Disponível do resultado filtrado. Evento quitado ganhou o selo "Totalmente repassado". A ordenação subiu para o cabeçalho da seção, para a barra de filtros caber em uma linha em 1280.
31. **Calendário de liberações refeito** (crítica e revisão de copy de 17/11). Topo com um número, "Total a liberar", e faixas **acumuladas** (até 7 dias, até 30 dias): antes eram três faixas que não se sobrepunham, e "Próximos 30 dias" não incluía os 7 primeiros (muda a decisão 13). Entrou o gráfico "Liberações por semana", empilhado por tipo e clicável. A lista passou a ter uma linha por dia, que abre para mostrar os eventos. "Antecipar" saiu das linhas e ficou uma vez, no topo. O filtro de evento é o mesmo campo com busca do Extrato. O título "Calendário de liberações" foi mantido (decisão 11); "Agenda de recebíveis" ficou como alternativa a decidir.
32. **Pix parcelado no Calendário:** aparece no topo como "Sem data definida", fora do gráfico e fora das faixas "Até". Antes entrava em "Depois de 30 dias".
33. **Crítica geral de 17/11 (conciliação, transparência e segurança; "somos o banco dos produtores").** As três telas viraram abas de "Finanças" (Visão geral, Calendário, Extrato); os links "← Finanças" do Calendário e do Extrato saíram.
34. **Conciliação por mês no Extrato:** seção "Fechamento mensal", com números reais do extrato de cada mês. O Resumo financeiro continua acumulado ("Acumulado de todos os eventos, até hoje"): os dados não têm Vendido nem Taxas por data, então um resumo por período seria inventado.
35. **Rastreabilidade:** repasse e antecipação mostram código, quem solicitou, data e hora (painel do movimento e linha de repasse do evento).
36. **Conta em evidência:** o card Disponível para repasse mostra a conta de repasse e se ela está confirmada; repasse para conta de terceiro leva o selo "Conta de terceiro"; o aviso de pausa diz o motivo, o passo ("Confirmar conta") e o prazo.
37. **Cor dos números:** os três cards do topo e os valores de devolução ficaram em cor neutra. Vermelho só para saldo negativo; verde só para entrada no Extrato e no fechamento.
38. **Página do evento:** "Próximas liberações" e "Repasses" ganharam atalhos para o Calendário e o Extrato já filtrados pelo evento.
39. **O gráfico do Calendário segue o filtro de data** (pedido de 17/11). Antes, filtrar a data só apagava as barras. Agora o gráfico mostra o período escolhido, por dia (até 14 dias), por semana (até 12 semanas) ou por mês. Clicar em uma semana passou a abrir aquela semana dia a dia, e "Ver todas as semanas" volta. Evento e tipo continuam mudando só a lista: decisão minha, a confirmar.
40. **Rolagem dentro de "Próximas liberações" e "Últimos movimentos"** (pedido de 17/11): oito linhas em vez de três, com três e meia à vista. A observar na pesquisa: duas rolagens na mesma tela atrapalham?
42. **A conta fecha até o Saldo disponível** (retorno do Wander em 23/11: "o líquido menos o sacado é o disponível… a conta tem que fechar no protótipo"). Líquido − Sacado dá R$ 7.606.880, e não os R$ 2.846.095 do card, porque a diferença ainda não está disponível: R$ 600.000 de saque agendado e R$ 4.160.785 a liberar. A legenda "Líquido por situação" virou uma segunda conta, "Do líquido ao saldo disponível": Líquido − Sacado − Saque agendado − A liberar = Saldo disponível. Isso substitui a ordem de itens pedida no item 5 dos ajustes do CPTO (a barra de proporção mantém aquela ordem).
43. **"Últimos movimentos" e "Próximos movimentos"** (mesmo retorno): "Próximas liberações" virou "Próximos movimentos", os dois blocos trocaram de lado e os próximos passaram a incluir o saque agendado, com a conta em que ele cai.
44. **Resumo financeiro acima dos três cards** (pedido de 23/11): a tela começa pelas duas contas e os cards vêm logo depois, como resultado delas. A legenda do bloco Saldo disponível passou a dizer "O valor do card Saldo disponível".
45. **Os três cards de número grande saíram da Visão geral** (pedido de 23/11). O Saldo disponível passa a ser lido como resultado da segunda conta. Saíram junto: o botão "Antecipar" da Visão geral (continua no Calendário e no evento), a linha "Conta para saque · Confirmada" e "Em 16 eventos". A observar na pesquisa: o produtor acha o saldo sem o número grande?
46. **Composição do "A liberar" em linha própria** (pedido de 23/11): as três partes saíram de dentro do bloco e viraram uma linha de apoio abaixo da segunda conta, com menos peso. O bloco "A liberar" continua na segunda conta, só com o valor: sem ele, Líquido − Sacado − Saque agendado daria R$ 7.006.880, e não o Saldo disponível. Confirmado pela Laricia em 23/11: o bloco fica.
47. **O bloco "A liberar" saiu da segunda conta** (pedido de 23/11). Para a conta continuar fechando, a segunda linha passou a terminar em um número novo, "Saldo total" (R$ 7.006.880 = saldo disponível + o que ainda vai liberar), e a linha de apoio chega ao Saldo disponível: Saldo total − Antecipável − Retido − Em processamento. "Saldo total" é um termo novo, criado por mim: **a validar com o CPTO**, que pediu um nome único para o saldo.
41. **Ajustes do CPTO (23/11), antes do teste com produtor.** Valem sobre tudo o que está acima: onde uma decisão antiga fala em "repasse", "Repassado", "Agendado" ou "Disponível", leia "saque", "Sacado", "Saque agendado" e "Saldo disponível".
    - **"Saque" no lugar de "repasse"** em tudo o que o produtor lê (a Ingresse repassa, o produtor saca). Variáveis, rotas e parâmetros de URL (`tipo=repasse`, `acao=repasse`) não mudaram. O código do saque passou de RP-… para SQ-….
    - **"Saldo disponível"** é o nome único do saldo, em todas as telas, painéis e arquivos baixados.
    - **Cascata reordenada:** Vendido + Créditos − Taxas e custos − Devoluções = Líquido.
    - **Negativo com padrão único:** sinal de menos e o token `text-error-primary` (`COR_DO_NEGATIVO`), para o que sai e para saldo negativo; zero fica neutro. Substitui a decisão 22 e a 37 (saída em cor neutra).
    - **Cascata sem sinal duplicado** (pedido de 23/11): Taxas e custos e Devoluções mantêm a cor do negativo, mas perderam o "−" do valor; o operador entre os blocos já diz "menos".
    - **Líquido por situação** começa pelo Saldo disponível; "Sacado" vem por último, separado por um divisor e um espaço na barra.
    - **Filtro de eventos em barra própria, abaixo das abas** (layout enviado pela Laricia em 23/11, com o `FilterBar` do DS): "Filtros" · "Evento" · "Aplica-se a todos os dados da página". Para o aviso ser verdadeiro, o filtro passou a valer para toda a página, inclusive Próximas liberações, Últimos movimentos e a lista "Saldo por evento". Isso muda o pedido original do CPTO ("a lista continua como atalho"): com filtro, a lista mostra só os eventos escolhidos, e o Saldo disponível volta a ser o mesmo no card, no total da lista e no Extrato. **A confirmar com o CPTO.**

## Suposições (dados inventados)

1. **44 dos 48 eventos são fictícios,** gerados de uma semente (nome, data, vendido) com as proporções dos eventos do briefing. "Hoje" do protótipo passou a ser **17/11/2026** (era 16/11), para casar com "Atualizado em 17/11/2026, 09:30". Nenhum valor mudou por causa disso.
2. **Composição de Taxas e custos é ilustrativa.** Emissão de cortesias (× R$ 0,99), Pré-impressos (× R$ 0,32), Juros de parcelamento (0,2% do Vendido), Taxa de serviço (0,3%, só em 3 eventos em que o produtor assumiu) e Processamento de pagamentos, que fecha a conta. As quantidades são sempre múltiplos que dão valor inteiro em reais. Só o total vem do briefing.
3. **Créditos por tipo:** Carnaval virou Rebate (0,5% do Vendido acima de R$ 2.000.000 = R$ 12.000, creditado); Arraial virou Bonificação de custo (Equipe de portaria, R$ 5.000 de R$ 10.000 da verba); os gerados cobrem Rebate, Bonificação de custo, Luvas e Ajuste a crédito. **Numanice tem um rebate de R$ 3.250 aguardando nota fiscal,** que não soma em Créditos.
4. **Devoluções por tipo:** os R$ 22.000 do Arraial viraram Cancelamento (R$ 18.000) e Reembolso parcial (R$ 4.000); os R$ 14.000 do Sunset no Cais viraram Cancelamento (R$ 11.500) e Ingresso suspenso (R$ 2.500); a contestação do Oktober da Serra 2026 "saiu do antecipável", as outras "saíram do disponível".
5. **Repasses:** conta da organização "Itaú ···4521"; modalidades com taxa de transferência de R$ 0 (Básico), R$ 10 (Expresso) e R$ 25 (Turbo). A taxa não entra na conta do Líquido: "Repassado" é o valor do repasse; "valor recebido na conta" é o repasse menos a taxa.
6. **Extrato cobre os últimos 90 dias** (desde 19/08). Os movimentos saem dos dados de cada evento: repasses, devoluções, créditos e custos já existiam; **liberações passadas, vendas do dia e uma antecipação foram inventadas** para o extrato contar uma história completa. Vendas do dia de hoje são o que está Em processamento. A antecipação (Festival de Verão Salvador 2027, R$ 80.000 com taxa de R$ 1.600) é ilustrativa: a taxa dela não está em Taxas e custos do evento.
7. **O saldo inicial do Extrato é calculado de trás para a frente** a partir do Disponível de hoje. Por evento, a história do extrato não é reconciliada com o Disponível do evento; só o saldo da organização é verificado. Por isso a origem de um repasse ("De onde veio este valor") fecha com uma linha de ajuste quando precisa: "Já estava no Disponível do evento" ou "Ficou no Disponível do evento".
8. **Cenário "Total negativo":** a organização já teve todo o disponível repassado em 13/11. Disponível = −R$ 39.200; Repassado = R$ 32.152.390.
9. **Imagem do evento:** capas ilustrativas geradas, dentro do Avatar do DS (cores de conteúdo, não de interface).
10. **Código, solicitante e horário de repasse e antecipação são inventados** (gerados a partir do evento, da data e do valor; nomes fictícios: Marina Duarte, Rafael Antunes, Camila Prado). Repasse pago: o pedido é dois dias antes do pagamento.
11. **Conta de repasse "Confirmada" / "Em confirmação" e o prazo de 2 dias úteis** de análise são ilustrativos.

## Rodada 01 de validação com produtor (v.2, 24/11/2026)

Entrevista P01 (23/11/2026). Critério da rodada: os mesmos totais aparecem e fecham em todas as abas, e a pessoa consegue refazer a conta sozinha. A v.1 está documentada no Figma (section "Novo Finanças AWA v.1").

Decisões tomadas ao implementar, para a designer revisar:
- **Conta de relance ("Confira a conta").** "Vendido menos sacado" não dá o saldo, porque há taxas, devoluções, créditos e o saque agendado no meio. A conta mostra esses termos e termina em "Saldo total", o mesmo número e o mesmo nome do Resumo financeiro. A primeira versão terminava em "A receber" (rótulo novo); foi trocada depois da leitura dos achados, para não contaminar o teste de "a liberar" contra "a receber" e para a tela não ter dois resultados parecidos.
- **Sem "Líquido" na legenda.** O P01 lê líquido como "valor com desconto de ingresso". A legenda do termo de descontos diz "O que foi descontado e creditado".
- **Verbo do job no título.** "Confira a conta", porque "bater" e "conferir" são o que ele vem fazer.
- **Destaque invertido no Resumo financeiro.** O P01 pediu o saldo total "em letra menor" e o disponível em destaque (E36). O Saldo total virou bloco comum e o Saldo disponível virou o resultado em relevo. Isso muda o que tinha sido pedido antes (linha de apoio com menor visibilidade); a estrutura e a ordem das contas não mudaram.
- **Período único no topo.** Antes, cada tela tinha o seu, com significados diferentes. Agora o período do topo filtra movimentos e liberações; os totais ficam acumulados até hoje para fecharem entre as abas. Sem período, cada aba usa o padrão dela (Extrato: mês corrente; Calendário: de hoje em diante).
- **Total sacado no Extrato.** O Extrato cobre 90 dias e o Total sacado é de sempre: a linha "Como este período chega ao Total sacado" fecha a diferença.
- **Motivo do saldo negativo.** Só devolução existe nos dados; advance não foi criado (R01-15 aguarda validação).
- **Excel.** O arquivo é .csv, que o Excel abre; gerar .xlsx pediria uma biblioteca nova.

Copy nova (revisada com os princípios de `/design:ux-copy`: clara, curta, mesmos termos da tela):

| Onde | Texto |
|---|---|
| Bloco de relance | "Confira a conta" · "Total vendido" · "Taxas, devoluções e créditos" · "O que foi descontado e creditado" · "Total sacado" · "Saque agendado" · "Saldo total" · "Saldo disponível + A liberar" |
| Partes | "Pronto para saque" · "Cai na conta em 24/11" · "Próxima: R$ 143.400 hoje" |
| Filtro | "Eventos" · "Período" · "3 eventos selecionados" · "Os filtros valem nas três abas. Os totais são acumulados até hoje; o período muda os movimentos e as liberações." |
| Linha do evento | "Saldo negativo por devolução recente: R$ 14.000 devolvidos até 03/11, depois do último saque." |
| Extrato | "Saques pagos" · "Saque agendado" · "Como este período chega ao Total sacado: … O saque agendado já saiu do saldo disponível, mas só conta como sacado quando for pago." |
| Calendário | "Liberações por mês" · "Liberações por dia · Novembro de 2026" · "Por mês" · "Por dia" · "Saque agendado de R$ 600.000 cai na conta Itaú ···4521. Não é uma liberação: o valor já saiu do seu saldo disponível." |
| Exportação | "Exportar extrato" · "Colunas do arquivo" · "Totais que vão no arquivo" · "Saques do período: para quem, quando e quanto" · "Exportar em Excel" |

## Regras a validar

1. **Prazo de contestação conta da data do evento?** (Fraude.) A tela afirma 120 dias depois do evento.
2. **Alocação automática do saldo negativo entre eventos** é estado futuro: quando entra, e vale entre eventos de contratos diferentes?
3. **Devolução que "saiu do antecipável":** o produtor consegue ver isso hoje em algum relatório? O Extrato promete o link "Ver no relatório de transações".
4. **Ingresso suspenso** volta ao Líquido automaticamente quando liberado?
5. **Rebate aguardando nota fiscal:** existe prazo? O que acontece se a nota não vier?
6. **Taxa de serviço assumida pelo produtor:** aparece como linha de Taxas e custos, como está?
7. **Taxa de transferência por modalidade** e nomes das modalidades (Básico, Expresso, Turbo): valores reais.
8. **Vendas agrupadas por dia no Extrato:** a contagem de ingressos bate com o relatório de vendas do dia?
9. **Repasse "não concluído":** o valor volta ao Disponível no dia seguinte, como no protótipo?
10. Seguem abertas, do briefing original: Vendido × relatório de vendas (o protótipo assume que fecha), repasse de um evento só, antecipação vale para quais partes, comprovante para todo repasse pago.
11. **Extrato em PDF:** o produtor e o contador precisam de PDF, de OFX ou só da planilha? O protótipo oferece PDF e Planilha (CSV).
12. **Origem do repasse:** o sistema consegue dizer quais liberações formaram cada repasse? O painel promete "De onde veio este valor".
13. **Vendas fora do Extrato:** o produtor sente falta das vendas do dia nessa tela, ou o relatório de vendas basta?
14. **Resumo financeiro por período:** dá para ter Vendido, Taxas e custos, Créditos e Devoluções por mês? Hoje o protótipo só fecha por mês o Disponível (Extrato).
15. **Código do repasse e da antecipação:** existe um identificador que o produtor possa citar no atendimento e que apareça no comprovante?
16. **Quem solicitou:** o sistema guarda o membro e o horário de cada pedido de repasse e de antecipação?
17. **Confirmação de conta:** o produtor consegue confirmar a conta sozinho? Qual o prazo real de análise?
18. **Conta de terceiro:** quando é permitida e como deve ser sinalizada?

## Lacunas do DS

| Faltou | O que foi usado no lugar |
| --- | --- |
| Painel lateral com grupos expansíveis | `SlideoutMenu` + `Accordion` do DS (Taxas e custos da organização). O Accordion tem borda e fundo próprios, pensados para página, não para painel |
| Lista de extrato agrupada por dia, com saldo do dia e colunas de valor | Lista local (`ol` por dia, linha como `button` com foco e hover do DS, `FeaturedIcon` para a direção). A `Table` do DS não agrupa linhas nem alinha à direita o rótulo das colunas de valor |
| Select com busca (`Select.ComboBox`) com seta à direita e sem lupa | A seta entra no espaço de `status` do ComboBox e a lupa é trocada por um ícone vazio (filtro de evento do Extrato). O texto do campo vazio fica na cor de placeholder, mais apagado que o do `Select` ao lado |
| Gráfico de barras empilhadas, clicável | Barras locais (colunas com `Tooltip` do DS e as cores `utility` da legenda). O DS só tem a base do Recharts (`charts-base`), sem gráfico de barras pronto |
| Linha que abre para mostrar detalhes dentro de uma lista | `button` com `aria-expanded` e os estados de foco e hover do DS. O `Accordion` do DS tem borda e fundo de página |
| `MultiSelect` com textos em português | Cópia local da mesma composição (`components/financas/multi-select-pt.tsx`). O `MultiSelect` do DS traz "Search", "Reset", "Select all", "Clear search" e "No results found" fixos em inglês, sem propriedade para trocar |
| Resumo em blocos com operadores (+ − =) | Blocos locais iguais aos de "Resumo financeiro" |
| Selos de tipo (liberação) com cor por tipo | `Badge` do DS com as cores existentes. No Extrato o selo saiu: a linha usa ícone de direção |
| Card de métrica clicável, com centavos menores e sem menu de ações | `TableCard.Root` + `NumeroGrande` local; o card clicável é um `button` com os estados de foco e hover do DS |
| Tooltip no tema escuro: fundo claro e título `text-white`, invisível | Título com o token `text-bg-primary`, que inverte junto com o fundo (`dica.tsx`) |
| Link que envolve conteúdo composto (item da legenda, linha clicável) | `Link` do roteador com os estados de foco e hover do DS |
| Pagination "Page minimal center aligned" em português e com 16px de padding | Mesma composição com `Pagination` base + `Button`: `paginacao.tsx` |
| Limpar período e rótulo em português no Date range picker | "Limpar filtros" ao lado; `aria-label` passado pela tela |
| Cascata (blocos com operador), barra de proporção com segmentos, linha de pasta, linha de lista com data e valor, esqueleto, alerta sem truncar, rail da organização | Composições locais com tokens do DS (já registradas na v2) |
| Ponto de quebra entre 1280 e 1440 | Consulta de contêiner `@6xl` no cartão |

Usados do DS nesta rodada, além dos anteriores: `Table`, `Accordion`, `ProgressBarBase` (uso da verba), `Tooltip`.

## Revisão de copy (skill `/design:ux-copy`)

Princípios aplicados: claro, conciso, consistente, útil, humano; CTA com verbo; vazio = o que é + por quê + como seguir; erro = o que houve + por quê + como resolver. O glossário da seção 3 foi aplicado em todo o protótipo, inclusive CSV, filtros, selos e leitores de tela.

| Onde | Sugestão da skill | Decisão | Motivo |
| --- | --- | --- | --- |
| Card Disponível para repasse | Dizer para onde o clique leva ("Ver eventos com dinheiro disponível") | Aceita | Card clicável sem rótulo de ação não parece clicável |
| Card Repassado | "R$ 600.000 agendados para 24/11" | Aceita (texto pedido) | Dado novo: valor e data |
| Legenda, Agendado | "Para 24/11" em vez de "Em 24/11" | Aceita | Combina com "agendados para" do card |
| Legenda, Retido e Antecipável | "Próxima: R$ X em dd/mm" (feminino) | Aceita | Concorda com "liberação", como no card ("Próxima liberação") |
| Bloco Líquido | Legenda "Tudo o que é seu" | Aceita (texto pedido) | Curta; a definição completa fica no tooltip |
| Tooltips do glossário | Ícone de ajuda ao lado do rótulo de cada bloco | Aceita | A definição fica a um toque, sem virar legenda fixa |
| Frase da pasta | "R$ 260.000 antecipáveis liberam em 21/11" | Aceita (texto pedido) | Diz qual dinheiro é |
| Frase da pasta, evento negativo | "Saldo negativo de R$ 25.200 · R$ 5.700 retidos liberam em 26/11" | Aceita | "abatem" saiu: a regra 1 fala em "reduzem o saldo negativo" |
| Selo e filtro | "Devolução recente" no lugar de "Ajuste recente" | Aceita | "Ajustes" virou "Devoluções" no glossário |
| Calendário, faixas | Linha de apoio com as datas de cada faixa | Aceita | Sem ela, "Próximos 30 dias" é ambíguo |
| Calendário, Retido até o evento | "Libera depois do evento" | Aceita (texto pedido) | — |
| Calendário, vazio | Título "Nenhuma liberação prevista" + "Quando um evento começar a vender, as datas aparecem aqui." | Aceita | O texto pedido não dizia como seguir |
| Extrato, resumo | "Resumo de 01/11 a hoje": "Entradas", "Saídas" e "Disponível hoje" | Aceita | Palavras de extrato de banco; "hoje" em vez da data quando o período termina hoje |
| Extrato, o que ficou de fora | "25 movimentos não mudaram o Disponível e não aparecem na lista: vendas em processamento e devoluções que saíram do Antecipável." + "Mostrar na lista" / "Ocultar" | Aceita | Diz o que é e por que não está; a ação nomeia o que acontece. "Ver todos" foi recusada: não diz o quê |
| Extrato, cabeçalho do dia | "Disponível no fim do dia"; "Hoje, 17/11" | Aceita | "Saldo do dia" foi recusada: o glossário usa "Disponível", não "saldo" |
| Extrato, atalhos | "Tudo" / "Entradas" / "Saídas"; filtro "Todos os tipos" | Aceita | Uma palavra cada; "Todos os movimentos" ficou redundante com "Tudo" |
| Extrato, filtro de evento | Campo com busca, com "Todos os eventos" como texto do campo vazio | Aceita | Vazio já quer dizer todos: não precisa de um item "Todos os eventos" na lista |
| Extrato, baixar | "Baixar extrato" → "PDF" e "Planilha (CSV)" | Aceita | "Planilha" é a palavra do produtor; CSV fica entre parênteses para quem procura |
| Painel do repasse | "De onde veio este valor", com "Já estava no Disponível do evento" / "Ficou no Disponível do evento" | Aceita | Pergunta do produtor, na voz dele; as linhas de ajuste dizem para onde foi a diferença |
| Extrato, liberação | "Antecipável liberado" / "Retido liberado" | Aceita | Diz de onde veio em duas palavras |
| Painel do movimento | Seções "O que foi" e "O que mudou no seu líquido" | Aceita | "Efeito em cada parte" é fala de dentro; o produtor quer saber o que mudou |
| Painel do movimento, repasse | "Valor recebido na conta" (pago) e "Valor a receber na conta" (agendado) | Aceita | O tempo do verbo segue a situação |
| Painel de Créditos | "R$ 3.250 aguardando sua nota fiscal" + "Não entra no total acima." | Aceita | Evita a pergunta "por que o total não bate?" |
| Painel de Devoluções | "Saiu do disponível" / "Saiu do antecipável" | Aceita (texto pedido) | — |
| Página do evento, Repasses | Uma linha: conta · modalidade · taxa de transferência · quanto recebeu | Aceita | Quatro dados novos sem abrir painel |
| Página do evento, seção | "Devoluções" no lugar de "Ajustes depois do fechamento" | Aceita | Mesmo termo do bloco |
| Vazio de repasses | "Você ainda não solicitou repasse deste evento." | Aceita | "Solicitar repasse" é o termo do botão |
| "Ver detalhe" virar "Ver taxas", "Ver créditos" | Rótulo específico | Não aceita | Mantido o texto pedido; o leitor de tela lê "Ver detalhe de Taxas e custos" |
| "Antecipável" como rótulo | Termo técnico: o briefing original proibia "antecipável" | Não aceita | A v3 tem prioridade e define o termo; o tooltip explica ("O que você pode receber antes, antecipando") |
| "Atualizado em" com frase de ressalva | — | Não aplicado | Pedido explícito: informação neutra, só data e hora |

### Revisão de 17/11 (tela principal)

| Onde | Antes | Agora | Motivo |
| --- | --- | --- | --- |
| Título do bloco | "A conta de todos os eventos" | "Resumo financeiro" (no evento: "Resumo financeiro do evento") | Nome que o produtor reconhece de banco e de relatório; mais curto |
| Subtítulo da barra | "Onde está o seu líquido" | "Líquido por situação" | Diz o que a barra mostra: o mesmo líquido, dividido pela situação de cada parte |
| Blocos Créditos, Devoluções e Líquido | Legenda fixa ("Bonificações e incentivos", "Cancelamentos, reembolsos e contestações", "Tudo o que é seu") | Sem legenda; a definição fica no tooltip | A legenda de Devoluções quebrava em duas linhas e desalinhava os blocos |
| Legenda de Retido, Antecipável e Agendado | "Próxima: R$ 150.000 em 19/11" | "R$ 150.000 em 19/11" | "Próxima:" fazia a linha quebrar; valor e data bastam |
| Card Disponível para repasse | "Ver eventos com dinheiro disponível →" | "Em 16 eventos" | Link removido a pedido; a linha de apoio dá um dado novo |
| Últimos movimentos | "Crédito · Rebate por meta de vendas" | "Rebate por meta de vendas" | O tipo repetia o título e quebrava a linha |
| Filtro de situação | "Com dinheiro disponível" | "Com valor disponível" | Paralelo a "Com valor antecipável" |
| Frase da pasta | "Nada disponível" | "Sem valor disponível" | Tom mais financeiro |
| Vazios | "o dinheiro dele aparece aqui"; "Vendas, liberações e repasses aparecem aqui" | "os valores aparecem aqui"; "Liberações, repasses e devoluções aparecem aqui" | Vendas não entram mais nos movimentos |
| Tooltips do glossário | Ex.: "O que já caiu na sua conta." | Ex.: "Já pago na sua conta bancária." | Definições reescritas com vocabulário financeiro simples; os termos não mudaram |
| Avisos de erro e de bloqueio | "seu dinheiro não foi afetado" | Mantido | Recusada a troca por "valores": em erro, a fala direta tranquiliza mais |

### Revisão de 17/11 (Saldo por evento)

| Onde | Antes | Agora | Motivo |
| --- | --- | --- | --- |
| Título | "Seus eventos" | "Saldo por evento" | Diz o que a lista mostra; fala de banco |
| Linha do evento | "R$ 412.400 disponíveis · R$ 260.000 antecipáveis liberam em 21/11" (texto pedido na v3) | "Disponível R$ 412.400" à direita + "Próxima liberação: R$ 260.000 em 21/11 · Antecipável" | O saldo vira o número mais forte e a frase tem sempre o mesmo formato |
| Evento negativo | "Saldo negativo de R$ 14.000 · …" | "− R$ 14.000" em vermelho, com o selo "Saldo negativo" | A frase repetia o selo |
| Evento quitado | "Sem valor disponível · R$ X repassados" | Selo "Totalmente repassado" + "R$ X repassados" | "Quitado" e "Liquidado" foram recusadas: são fala de dentro |
| Total | (não havia) | "Total de 16 eventos" + Disponível | Filtrar por situação mostra quanto esses eventos somam |
| Filtro | "Todos os eventos" / "Com valor disponível" | "Todas as situações" / "Com saldo disponível" | O filtro é de situação, não de evento |
| Ordenação | "Pendentes primeiro" / "Maior disponível" / "Maior antecipável" | "Com valores a receber primeiro" / "Maior saldo disponível" / "Maior valor antecipável" | "Pendentes" não dizia pendente de quê |
| Data | Campo vazio "Selecione as datas" | Rótulo "Data do evento" ao lado do campo | Dizia que era data, não de quê. O texto do campo vazio é do DS (lacuna) |
| Exportar | "Baixar relatório" | "Baixar saldos por evento" | Diz o que vem no arquivo |

### Revisão de 17/11 (Calendário de liberações)

| Onde | Antes | Agora | Motivo |
| --- | --- | --- | --- |
| Número principal | (não havia) | "Total a liberar" + "Entra no seu Disponível nas datas abaixo" | A pergunta da tela ganha um número; "liberar" e "Disponível" são do glossário. "A receber" foi recusada: pode ser lida como repasse na conta |
| Faixas | "Próximos 7 dias" / "Próximos 30 dias" / "Depois de 30 dias" | "Até 24/11" (Próximos 7 dias) / "Até 17/12" (Próximos 30 dias) | Acumuladas, como o produtor lê; a data é o rótulo e o prazo é o apoio |
| Sem data | "inclui R$ 15.000 sem data" | "Sem data definida" · "Pix parcelado" | Deixa de ficar escondido em outra faixa |
| Antecipar | Botão em cada linha | "Você pode antecipar R$ 2.180.000" + "Antecipar" | Uma ação, com o valor |
| Gráfico | (não havia) | "Liberações por semana"; rótulos "17/11 a 23/11", "Depois de 11/01" | Datas, não "Semana 1" |
| Seção | "Liberações" · "53 liberações" | "Próximas liberações" · "53 liberações em 36 dias" | Mesmo nome do bloco da tela principal |
| Linha do dia | "Total do dia: R$ 143.400" | "Hoje, 17/11 · 8 eventos · Em processamento · R$ 143.400" | O total fica sempre visível, sem rótulo |
| Nota | "Entra hoje"; "Pix parcelado: entra quando as parcelas forem pagas" | "Libera hoje"; "Pix parcelado: libera a cada parcela paga" | O verbo da tela é "liberar" |
| Filtro de tipo | "Retido (os dois tipos)" | "Retido" | O parêntese era explicação de dentro |
| Data | Campo vazio "Selecione as datas" | Rótulo "Data da liberação" ao lado | Mesmo ajuste de "Saldo por evento" |
| Gráfico com filtro de data | "Liberações por semana", fixo | "Liberações por dia" / "por semana" / "por mês" + selo "17/11 a 24/11 · R$ 572.020" + "Ver todas as semanas" | O título diz o passo e o selo diz o período e o total; a ação nomeia para onde volta |
| Abrir e recolher | (não havia) | "Abrir tudo" / "Recolher tudo" | Verbos simples; "Expandir" foi recusada |

### Revisão de 17/11 (copy entre telas)

| Onde | Antes | Agora | Motivo |
| --- | --- | --- | --- |
| Abas | (não havia) | "Visão geral" / "Calendário" / "Extrato" | Nomes curtos; o título da tela é sempre "Finanças" |
| Legenda da tela principal | "R$ 143.400 entram hoje" | "R$ 143.400 liberam hoje" | Um verbo só para a mesma coisa, igual ao Calendário |
| Devoluções e "O que ainda pode mudar" | "Saiu do disponível", "saem do retido" | "Saiu do Disponível", "saem do Retido" | Termo do glossário com maiúscula quando é a parte do Líquido |
| Evento, aviso de negativo | "Você recebeu R$ 290.000 deste evento" | "Foram repassados R$ 290.000 deste evento" | "Repassado" é o termo do glossário |
| Evento, liberações | "Calendário de liberações" + "Total que entra no disponível" | "Próximas liberações" + "Total a liberar" | Mesmos nomes da Visão geral e do Calendário |
| Repasse | "você recebeu R$ 289.975"; "Valor recebido na conta" | "Valor creditado R$ 289.975"; "Valor creditado na conta" | Fala de banco, e continua fácil |
| Repasse, registro | (não havia) | "RP-276620 · Solicitado por Rafael Antunes em 03/10 às 13:40" | Quem, quando e um código para citar |
| Conta | (não havia) | "Conta de repasse: Itaú ···4521" + "Confirmada" / "Em confirmação"; selo "Conta de terceiro" | "Verificada" foi recusada: "Confirmada" combina com o aviso de pausa ("Confirmar conta") |
| Pausa de repasses | "Seu dinheiro continua guardado. Quando a conta for confirmada, você volta a solicitar repasses." | "Seu saldo continua seguro. Depois que você confirmar a conta, a análise leva até 2 dias úteis e os repasses voltam." + "Confirmar conta" | Motivo, passo e prazo; o atendimento vira segunda opção |
| Fechamento | (não havia) | "Fechamento mensal": "Disponível no início", "Entradas", "Saídas", "Disponível no fim"; selo "Até hoje" | "Saldo inicial/final" foi recusada: o glossário usa "Disponível" |
| Resumo financeiro | (sem escopo) | "Acumulado de todos os eventos, até hoje" | Diz de que período é o número |
| Evento inexistente | "Você ainda não tem eventos com vendas" | "Evento não encontrado" + "Voltar para Finanças" | A mensagem antiga era de outro estado |
| Erro ao carregar | "seu dinheiro não foi afetado" | Mantido | Em erro, a fala direta tranquiliza mais |

### Ajuste de 02/12/2026 (Visão geral)

- Saiu do Resumo financeiro a linha "Do saldo total ao saldo disponível". O Resumo termina no Saldo total; o Saldo disponível e o A liberar ficam em "Confira a conta".
- "Ver no calendário" passou para o bloco do Saldo total, com o mesmo texto. Nenhuma copy nova.
- Antecipável, Retido e Em processamento deixam de aparecer em número na Visão geral (seguem no Calendário).
- A página do evento também perdeu a linha, mas o Saldo disponível do evento precisa continuar (pedido da Laricia, 02/12). Ele volta logo abaixo do Resumo, no mesmo par de blocos da Visão geral: "Saldo disponível" (em destaque, "Pronto para saque") e "A liberar" ("Próxima: R$ … em dd/mm", "Ver no calendário"). Nenhuma copy nova.

### Ajustes do time financeiro, parte 1 (02/12/2026, ainda não publicado)

Referências em fundo branco; o protótipo segue em dark. Mesma estrutura na Visão geral e na página do evento.

| Onde | Antes | Agora | Motivo |
| --- | --- | --- | --- |
| Topo | "Confira a conta" (conta em linha) | Cartões "Total vendido" ("Valor total com desconto") e "Disponível para saque" ("Pronto para sacar agora") | Referência do financeiro: os dois números primeiro |
| Botão de sacar | "Solicitar saque" no cabeçalho; "Sacar deste evento" no cabeçalho do evento | "Sacar" dentro do cartão; no evento, "Sacar deste evento" dentro do cartão | O botão fica ao lado do valor que ele saca |
| Cartão com saques pausados | (não havia) | "Saques pausados até a confirmação da conta" | "Pronto para sacar agora" seria falso com o botão desabilitado |
| Contrato | (não havia) | "Modelo de contrato": "Pix D+4", "Crédito e débito D+30", "Retenção pré-evento 10%", "Retenção antifraude 1,9% por 60 dias", "D+4 = 4 dias após a venda" | Pedido do financeiro; explica as datas da tela |
| Conta | "Resumo financeiro" (Vendido + Créditos − Taxas e custos − Devoluções = Líquido; Líquido − Sacado − Saque agendado = Saldo total) | "Entenda seu saldo disponível", "Em dois passos: do total vendido até o saldo total e, depois, até o que está disponível para saque." | Referência do financeiro; some o "Líquido", que o produtor lia como preço com desconto |
| Passo 1 | Blocos com operadores | Linhas "Já sacado" ("Já caiu na sua conta"), "Saque agendado" ("Cai na conta em 24/11"), "Taxas e devoluções" ("R$ … de taxas financeiras e R$ … de devoluções", "descontado"), "Bonificações" ("Valores a seu favor: reduzem o total descontado para R$ …", "a seu favor"), "Saldo total" ("Disponível + a liberar") | Texto da referência |
| Passo 2 | Linha retirada em 02/12 | "Disponível" ("Pronto para saque"), "Em processamento", "Antecipável", "A liberar", com "% do saldo total" e "Ver no calendário" | Texto da referência |
| Estados que a referência não trazia | (não havia) | "Nenhum saque pago ainda"; "Há um valor aguardando a sua nota fiscal"; "O saldo disponível está negativo: a barra mostra só o que ainda vai liberar."; "Não há saldo a sacar nem a liberar."; "Ainda não há vendas para mostrar na barra." | Cenários Total negativo, Sem eventos e eventos sem saque |

Regras a validar: valores do contrato (ilustrativos); o topo do Extrato.

Ajuste da Laricia sobre a primeira versão (02/12): bolinhas e barra do passo 1 em cinza com mais contraste (a versão colorida foi recusada), tooltip em cada parte das duas barras e botões com contorno no lugar dos links de texto, que não se liam como botão no dark. "Em processamento" passou a um cinza mais claro, também no Calendário, para a bolinha aparecer no fundo escuro. Texto do tooltip: nome da parte, valor e fatia; a parte de taxas na barra é "Taxas e devoluções, menos bonificações", porque é o valor líquido que cabe na barra.

#### Vocabulário da referência em todas as telas (02/12/2026)

A Laricia confirmou: os termos da referência são os que os produtores usam e valem em todos os lugares.

| Antes | Agora | Onde mudou |
| --- | --- | --- |
| "Vendido" | "Total vendido" | Painel "Total vendido por evento", planilhas, frases de rebate e de "O que ainda pode mudar" |
| "Sacado", "Total sacado" | "Já sacado" | "Confira a conta" do Extrato, resumo e exportação do Extrato, painel do saque, planilha de saldos |
| "Créditos", "Crédito" | "Bonificações", "Bonificação" | Painel, filtro e tipo de movimento do Extrato, aviso de saldo negativo, planilha |
| "Taxas e custos", "Taxa ou custo" | "Taxas financeiras", "Taxa financeira" | Painel, filtro e tipo de movimento do Extrato, planilha |
| "Retido" | "A liberar" | Legenda e filtro do Calendário, linha de apoio da lista por evento, movimentos ("A liberar liberado"), planilha |
| "Retido até o evento" / "Retido por segurança" | "Retenção pré-evento" / "Retenção antifraude" | Filtro do Calendário, próximos movimentos, liberações do evento, frases de contestação |
| "A liberar" (a soma) | "Total a liberar" | "Confira a conta" e exportação do Extrato (o Calendário já usava) |
| "seu líquido" | "seu saldo" | Painel do movimento e motivo de ingresso suspenso |

Os nomes dos dois tipos de retenção e "Total a liberar" são escolha nossa para evitar dois "A liberar" com valores diferentes; estão em "Em aberto" no `rules.md`.

### Refinamento de copy e de botões (02/12/2026, ainda não publicado)

| Onde | Antes | Agora | Motivo |
| --- | --- | --- | --- |
| Cabeçalhos de seção (Últimos e Próximos movimentos, Próximas liberações, Saques) e "Confira a conta" do Extrato | Link cinza "Ver no extrato" / "Ver no calendário" | Botão com contorno e seta, mesmo texto | Um padrão só para "ir a outra tela" (FEV-98) |
| Linhas de "Entenda seu saldo disponível" | Botão `xs`; "Ver no calendário" com ícone de calendário | Botão `sm` com seta | Mesmo padrão |
| Painel "Total vendido por evento" | "Ver relatório de vendas" | "Ver no relatório de vendas" | Igual ao cartão do evento e ao painel de devoluções |
| Rodapé dos painéis | "Total de Total vendido", "Total de Bonificações" | "Total vendido", "Total de bonificações", "Total de taxas financeiras", "Total de devoluções" | Sobra da troca de termos |
| Movimentos (Visão geral e Extrato) | "A liberar liberado" | "Retenção antifraude liberada" / "Retenção pré-evento liberada" | Sobra da troca de termos |
| Ordenação de "Saldo por evento" | "Com valores a receber primeiro" | "Com saldo total primeiro" | "A receber" não é mais termo da tela |
| "Confira a conta" do Extrato | "Valor total c/ desconto" | "Valor total com desconto" | Igual ao cartão; a forma abreviada fica só entre aspas, como nome da coluna do relatório |
| Calendário, "Total a liberar" | "R$ 4.160.785,00" | "R$ 4.160.785" | Os outros valores grandes não têm centavos |

Deixado como está, de propósito: "Pronto para sacar agora" (cartão) e "Pronto para saque" (linha), porque são os dois textos da referência; "Limpar filtros" como link na barra de filtro e como botão no estado vazio.

### Extrato: resumo em três blocos (02/12/2026, ainda não publicado)

Referência do time financeiro. O título segue o nosso padrão de seção.

| Onde | Antes | Agora | Motivo |
| --- | --- | --- | --- |
| Topo do Extrato | "Confira a conta" + "Resumo de 01/11 a hoje" | Só "Resumo de 01/11 a hoje" | A referência abre o Extrato pelo resumo do período |
| Entradas | "R$ 3.090.865", número pequeno | "+ R$ 3.090.865", número grande em verde | Referência |
| Saídas | "− R$ 987.700", número pequeno | "− R$ 987.700", número grande em vermelho | Referência |
| Saldo | "Saldo disponível hoje" | Igual, com "Pronto para saque" embaixo (ou "Negativo: sai das próximas liberações" / "Nada disponível agora") | Referência; os outros dois textos são os mesmos dos cartões |
| Linha de entradas | "Créditos" na referência | "Bonificações" | Vocabulário de FEV-96; a referência do Extrato ainda trazia o termo antigo |

### Extrato sem "Fechamento mensal" (02/12/2026, ainda não publicado)

A pedido da Laricia, o bloco "Fechamento mensal" (tabela por mês com "Baixar PDF") saiu do fim do Extrato. Nenhuma copy nova. O Extrato fica com o resumo do período e a lista de movimentos.

### Calendário refeito pela referência do financeiro (02/12/2026, ainda não publicado)

| Onde | Copy | Observação |
| --- | --- | --- |
| Seção do topo | "Quando seu saldo fica disponível" / "Escolha um dia no calendário para ver quanto você poderá sacar até lá." | Da referência |
| Cartões | "Disponível hoje" + "Pronto para saque"; "Disponível até 30/11" + "R$ … de hoje + R$ … que libera até lá"; "Saldo total" + "Inclui o que ainda não pode ser sacado" | Da referência. Negativo e bloqueado usam os mesmos textos do cartão da Visão geral |
| Lateral | "Filtrar por data", "Mês", "Dia ou período · Novembro de 2026", "Limpar datas" | O mês no rótulo é nosso: diz de qual mês é o calendário |
| Ajuda do calendário | "Clique em um dia para ver as liberações dele, ou em dois dias para escolher um período. Só os dias com liberação são clicáveis." | A da referência falava do recorte do mock; esta diz a regra |
| Nota dos meses | "R$ 15.000 sem data definida (Pix parcelado) não aparecem nos meses." | Nossa: sem ela o total dos meses não fecha com o Saldo total |
| Lista | "Próximas liberações", "Novembro de 2026, de 17/11 a 30/11 · 11 liberações", "ter, 17/11 · hoje", "8 eventos", "Total do período" / "Total de novembro de 2026" | Da referência; o total do mês ganhou o nome do mês |
| Filtro | "Todos", "Em processamento", "Antecipável", "A liberar" | Da referência, na ordem do passo 2 |
| Vazio | "Nenhuma liberação em junho de 2027." / "Nenhuma liberação desse tipo no período." | Nossa |
| Botões | "Baixar PDF", "Baixar Excel" | A referência diz "Exportar"; mantido "Baixar" pelo padrão de botões (em aberto) |

### Revisão geral e unificação (02/12/2026, ainda não publicado)

Decisões da Laricia depois da revisão geral.

| Onde | Antes | Agora | Motivo |
| --- | --- | --- | --- |
| Nome do saldo, em rótulo | "Disponível", "Disponível hoje", "Saldo disponível", "Saldo disponível hoje" | "Disponível para saque" (+ "hoje", "até 30/11", "em 17/11", "após", "no fim do dia") | Um nome só, o do cartão principal |
| Nome do saldo, em frase | "saldo disponível" | "saldo disponível para saque" | Mesmo termo, sem quebrar a frase |
| Apoio do cartão | "Pronto para sacar agora" | "Pronto para saque" | Igual aos outros três lugares |
| Passo 2 | "Do saldo total ao saldo disponível" | "Do saldo total ao disponível para saque" | Nome único |
| Filtros da lista | "Com saldo disponível", "Maior saldo disponível" | "Com valor disponível para saque", "Maior valor disponível para saque" | Paralelo a "Com valor antecipável" |
| Saldo total no Calendário | "Inclui o que ainda não pode ser sacado" | "Disponível + a liberar" | Mesmo apoio do passo 1 |
| Cabeçalho das três abas | Nada / dois botões / "Exportar extrato" | "Baixar PDF" e "Baixar Excel" | Mesmo par em todas as abas |
| Painel do Extrato | "Exportar extrato", "Exportar em Excel/PDF" | "Baixar extrato", "Baixar em Excel/PDF" | Um verbo só |
| Evento, próximas liberações | "Retenção antifraude", "Total a liberar" | "A liberar · Retenção antifraude", "Total das próximas liberações" | Tipos do Calendário; "Total a liberar" confundia com a parte "A liberar" |
| Frase sob o filtro | "…o período muda os movimentos e as liberações." | "…o período muda os movimentos. No Calendário, a data é escolhida no próprio calendário." | O Calendário não usa mais o Período |
| Planilha de saldos | Coluna "Líquido" | Removida | Termo fora das telas |

## Fora deste teste

- Fluxo de repasse e de antecipação (param numa tela final), relatório de vendas, relatório de transações, regra do contrato, comprovante e conversa com o atendimento (mostram um aviso).
- Direção A (Extrato como tela principal) e a jornada "Cascata que fecha" como tela própria (retirada; código no commit `0770df9`).
- Figma: nada foi editado.
