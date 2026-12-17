# Finanças · Eventos como pastas: regras

> **Rotas:** `/payout/financas-eventos`, `/payout/financas-eventos/calendario`, `/payout/financas-eventos/extrato`, `/payout/financas-eventos/:eventoId`
> **No menu:** Backstage › menu da organização › Finanças (protótipo de pesquisa, shell próprio)
> **Revisado em:** 2026-11-17 (ajustes v3)

Fonte da verdade do comportamento. Contexto, suposições e dúvidas de negócio: `../NOTAS.md`.

## O que é

Estímulo de pesquisa com produtores (briefing de 16/11/2026, ajustes v2 e v3). Finanças é a fonte da
verdade de todos os eventos da organização: quanto vendeu, quanto pagou de taxas, quanto recebeu de
créditos, quanto foi devolvido, quanto está retido, quanto pode antecipar, quanto pode repassar e
quanto já repassou.

## Dados

| Dado | De onde vem | Grava? |
| --- | --- | --- |
| Eventos, valores, liberações, repasses, movimentos | `../components/financas/dados.ts` (mock local: 4 do briefing + 44 gerados) | não |
| Cenário, busca, filtros, página, painel aberto | parâmetros da URL | não |

## Regras

### A equação
- **FEV-01** De onde veio: Vendido − Taxas e custos + Créditos − Devoluções = Líquido. Onde está: Líquido = Em processamento + Retido + Antecipável + Disponível + Agendado + Repassado. Vale para a organização e para cada evento; a soma dos 48 eventos é a conta da organização.
- **FEV-02** Três linhas de conta (Visão geral e página do evento). Primeira: Vendido + Créditos − Taxas e custos − Devoluções = Líquido. Segunda, "Do líquido ao saldo total": Líquido − Sacado − Saque agendado = Saldo total. Terceira, de apoio e com menos peso, "Do saldo total ao saldo disponível": Saldo total − Antecipável − Retido − Em processamento = Saldo disponível, com a próxima data de cada parte e "Ver no calendário". O Saldo disponível é o resultado em destaque da terceira linha. A barra de proporção fica acima da segunda conta.
- **FEV-02b** Na Visão geral, os dois blocos abaixo do resumo são "Últimos movimentos" (à esquerda) e "Próximos movimentos" (à direita). Os próximos juntam as liberações e os saques agendados, em ordem de data.
- **FEV-02c** Ordem da Visão geral: barra de filtros, Resumo financeiro (as duas contas), Últimos e Próximos movimentos e Saldo por evento. Não há cards de número grande: o Saldo disponível é o resultado da segunda conta.

### Finanças (tela principal) _(pages/eventos.tsx)_
- **FEV-01** Vocabulário do produtor (23/11): "saque", "Sacado", "Saque agendado" e "Saldo disponível". Nenhum texto visível usa "repasse" nem "Disponível" sozinho. Onde as regras abaixo ainda dizem "repasse", "Repassado", "Agendado" ou "Disponível", vale o termo novo.
- **FEV-02** A conta: Vendido + Créditos − Taxas e custos − Devoluções = Líquido, nesta ordem. Líquido por situação, nesta ordem: Saldo disponível, Antecipável, Saque agendado, Retido, Em processamento e, separado, Sacado.
- **FEV-03** Valor negativo tem um padrão só: sinal de menos e `COR_DO_NEGATIVO` (`text-error-primary`). Vale para Taxas e custos e Devoluções da cascata, saldo negativo e saídas do Extrato e de Últimos movimentos. Zero fica neutro. Exceção: nos blocos Taxas e custos e Devoluções da cascata o valor fica na cor do negativo, mas sem o sinal, porque o operador "−" entre os blocos já diz que é subtração.
- **FEV-04** Barra de filtros da página, abaixo das abas (`FilterBar` do DS em um cartão): "Filtros", o campo "Evento" (um ou mais eventos, com busca; vazio = "Todos os eventos") e o aviso "Aplica-se a todos os dados da página". Com filtro ativo aparece "Limpar filtros". O filtro acompanha a troca de aba (`?eventos=id,id`).
- **FEV-04b** O filtro aplica-se a todos os dados das três abas: na Visão geral, cards, Resumo financeiro, Líquido por situação, Próximas liberações, Últimos movimentos e a lista "Saldo por evento" (com o seu total); no Calendário e no Extrato, a tela inteira. A página do evento não tem a barra.
- **FEV-10** Cabeçalho: título, "Atualizado em dd/mm/aaaa, hh:mm" (informação neutra) e "Solicitar repasse".
- **FEV-10** Visão geral, Calendário e Extrato são abas de uma tela só, "Finanças" (`Tabs` do DS sob o título). A aba mantém o cenário do protótipo. A página do evento não tem abas: volta por "← Finanças".
- **FEV-11** (Retirada em 23/11.) A Visão geral não tem mais os três cards de ação. "Solicitar saque" continua no cabeçalho; "Antecipar" fica no Calendário e na página do evento; "Ver saques" fica no bloco Sacado da segunda conta. A conta para saque deixou de aparecer na Visão geral.
- **FEV-11b** Copy sem quebra de linha em 1280: os blocos da conta não têm legenda fixa (a definição fica no tooltip) e a legenda de "Líquido por situação" traz só o dado novo ("R$ 150.000 em 19/11").
- **FEV-12** "Resumo financeiro": a cascata e "Líquido por situação" (barra de proporção com tooltip em cada parte e legenda de seis itens). Cada bloco com valor > 0 tem "Ver detalhe"; o Líquido não tem.
- **FEV-13** Cada item da legenda é clicável: Em processamento, Retido e Antecipável abrem o Calendário filtrado; Disponível abre a lista filtrada; Agendado abre o Extrato filtrado por repasses e Repassado abre o Extrato filtrado por repasses pagos.
- **FEV-14** A conta e os cards são sempre da organização inteira: busca e filtro da lista não mudam nenhum dos dois.
- **FEV-15** "Próximas liberações": as 3 próximas datas (uma linha por data e tipo; vários eventos viram "N eventos"). "Últimos movimentos": os 3 mais recentes que mudaram o Disponível. Cada um leva à sua tela.
- **FEV-15b** "Próximas liberações" e "Últimos movimentos" têm até oito linhas cada, com rolagem dentro do bloco: três linhas inteiras e meia quarta à vista, para a linha cortada avisar que há mais.
- **FEV-16** "Saldo por evento": lista (não tabela) em que cada linha lê como conta de banco. À direita, o Disponível do evento é o número mais forte (vermelho com "−" quando negativo, apagado quando zero); à esquerda, nome, data e selos; embaixo, sempre a próxima liberação no mesmo formato ("Próxima liberação: R$ 260.000 em 21/11 · Antecipável"). Acima da lista, o total de Disponível do resultado filtrado (todas as páginas). Busca, filtro por situação e data do evento na barra; ordenação e "Baixar saldos por evento" no cabeçalho; paginação de 10 em 10. Evento quitado leva o selo "Totalmente repassado".
- **FEV-17** Abrir um evento ou voltar para a lista começa do topo da página; a volta mantém busca, filtro e página.

### Painéis de "Ver detalhe" _(components/financas/painel-do-detalhe.tsx)_
- **FEV-20** Todos abrem no painel lateral do DS, com o total no topo igual ao valor do bloco, a soma das linhas fechando com ele e "Baixar detalhe" (CSV).
- **FEV-21** Vendido (só na organização): por evento, maior primeiro, com busca e "Ver relatório de vendas". Na página do evento o Vendido leva direto ao relatório.
- **FEV-22** Taxas e custos: por tipo, com quantidade e preço unitário quando houver; na organização, cada tipo abre a lista por evento.
- **FEV-23** Créditos: por tipo (Bonificação de custo com o uso da verba, Rebate, Luvas, Ajuste a crédito). Rebate aguardando nota fiscal aparece à parte e não soma no total.
- **FEV-24** Devoluções: por tipo, cada linha com de onde saiu ("Saiu do disponível" ou "Saiu do antecipável") e "Ver no relatório de transações".

### Calendário de liberações _(pages/calendario.tsx)_
- **FEV-30** Topo com um número: "Total a liberar" (Em processamento + Retido + Antecipável da organização), com as faixas acumuladas "Até" 7 dias e "Até" 30 dias e, quando há, "Sem data definida" (Pix parcelado). O topo não muda com os filtros.
- **FEV-31** Gráfico de liberações em barras empilhadas por tipo (Antecipável, Retido, Em processamento, com as cores da legenda da Visão geral). Sem filtro de data: "Liberações por semana", oito semanas a partir de hoje e "Depois de" (semanas + depois + sem data = total a liberar).
- **FEV-31b** **O gráfico segue o filtro de data da lista.** Com um período escolhido (no campo de data, nos atalhos ou clicando em uma barra), as barras mostram só aquele período, e a soma delas é igual ao total da lista no mesmo período. O passo acompanha o tamanho: até 14 dias, uma barra por dia; até 12 semanas, uma por semana, contadas do primeiro dia; acima disso, uma por mês. O título muda junto ("por dia", "por semana", "por mês") e um selo diz o período e o total. "Ver todas as semanas" tira o filtro de data. Clicar em uma barra filtra por ela; se a barra já é o período inteiro, clicar de novo tira o filtro. O que não tem data fica fora do gráfico filtrado. Evento e tipo mudam só a lista; o topo ("Total a liberar") nunca muda.
- **FEV-32** "Próximas liberações": lista por mês (com total do mês) e por dia. Cada dia é uma linha com data, evento ou número de eventos, tipos e total; abre para mostrar cada evento, que leva à página do evento. "Abrir tudo" / "Recolher tudo" no cabeçalho. Com um evento filtrado, os dias já abrem. O que não tem data fica em "Sem data definida", no fim.
- **FEV-33** "Antecipar" aparece uma vez, no topo ("Você pode antecipar R$ …"), sem taxa. Não há botão por linha.
- **FEV-34** Filtros: evento (campo com busca, igual ao do Extrato), tipo e data da liberação.
- **FEV-35** "Baixar calendário" (CSV do resultado filtrado). Toda linha de Retido por segurança diz o porquê.

### Extrato _(pages/extrato.tsx, components/painel-do-movimento.tsx)_
- **FEV-40** Período padrão: do primeiro dia do mês até hoje (01/11 a 17/11), com o atalho "Este mês". O extrato cobre os últimos 90 dias.
- **FEV-41** Resumo do período no topo, com três números: Entradas, Saídas e Disponível hoje (ou "Disponível em" a data final, quando o período não termina hoje; igual ao card quando termina). Entradas e Saídas abrem por tipo de movimento. Repasse não concluído (saiu e voltou dentro do período) não entra em Entradas nem em Saídas; na lista, as duas linhas continuam. Sem operadores entre os blocos: sem o Disponível do início, a conta não fecharia na tela. O resumo não muda com os filtros.
- **FEV-42** O Extrato não tem bloco de repasses agendados: o agendamento de repasses fica em outro lugar. O pedido do repasse ("Repasse solicitado") aparece no histórico, porque foi quando o valor saiu do Disponível.
- **FEV-43** Movimentos do mais recente para o mais antigo, agrupados por dia; o cabeçalho do dia mostra o Disponível no fim do dia. Cada linha tem ícone de direção, título, tipo · evento (e conta, no repasse), valor e "Disponível após".
- **FEV-44** Por padrão a lista só tem o que mudou o Disponível. Vendas em processamento e devoluções que saíram do Antecipável ficam de fora, com um aviso e "Mostrar na lista"; filtrar por um tipo também mostra.
- **FEV-45** Entrada em verde, saída em cor neutra. Vermelho só para saldo negativo.
- **FEV-46** Filtros: Tudo / Entradas / Saídas, busca, período, evento e tipo. O evento é um campo com busca (`Select.ComboBox` do DS), porque a organização pode ter dezenas de eventos; vazio quer dizer todos. Escondem linhas; "Disponível após" e o saldo do dia são sempre os da organização.
- **FEV-47** A linha abre o painel do movimento: o que foi, o que mudou em cada parte, dados do repasse ou da antecipação e o link de prova. O repasse mostra "De onde veio este valor", e as linhas somam o valor do repasse. A taxa da antecipação e a taxa de transferência só aparecem aqui e na linha de repasse do evento.
- **FEV-48** Paginação de 20 em 20. "Baixar extrato" oferece PDF (simulado) e Planilha (CSV do resultado, em ordem cronológica, com os saldos).
- **FEV-49** "Fechamento mensal", no fim do Extrato: os meses inteiros dentro dos 90 dias e o mês corrente até hoje, com Disponível no início, Entradas, Saídas e Disponível no fim. Cada mês fecha e o fim de um é o início do seguinte. O nome do mês aplica o período ao Extrato; "Baixar PDF" é simulado.
- **FEV-49b** Repasse e antecipação têm código (RP-…, AN-…), quem solicitou, data e hora no painel do movimento.

### Página do evento _(pages/evento.tsx)_
- **FEV-50** Nesta ordem: resumo financeiro do evento, próximas liberações (com "Ver no calendário") e repasses (com "Ver no extrato"), devoluções e o que ainda pode mudar.
- **FEV-51** Repasse mostra situação (Agendado, Pago, Não concluído), conta de destino (com o selo "Conta de terceiro" quando for o caso), modalidade, taxa de transferência, valor creditado, código, quem solicitou e quando.
- **FEV-52** Endereço de evento que não existe mostra "Evento não encontrado", e não o vazio de organização sem eventos.
- **FEV-52** Saldo negativo: "Por quê" e "O que acontece agora" com a regra 1 da v3 (já descontado do Disponível dos outros eventos).
- **FEV-53** "O que ainda pode mudar": contestações com prazo de 120 dias depois do evento e de onde saem antes e depois da liberação do retido.

### Cenários
- **FEV-60** `?cenario=`: normal, negativo ("Total negativo"), bloqueado, carregando, erro, sem-eventos. A barra do protótipo diz o que cada um muda. Todas as telas funcionam em todos.
- **FEV-61** Bloqueado: aviso em linguagem de cliente; "Solicitar repasse" e "Antecipar" desligados em todas as telas; card Disponível com selo "Pausado" e valor neutro.
- **FEV-62** Sem eventos: a tela aparece inteira, zerada, com o vazio de cada seção.

### Design System
- **FEV-70** Cartões são `TableCard`; filtros ficam em `FilterBar`; o Extrato é uma lista por dia (a `Table` do DS não agrupa linhas); painéis são `SlideoutMenu`. Sem valores arbitrários de Tailwind (exceção: a altura do menu lateral, copiada do Backstage).
- **FEV-71** Tamanhos que mudam entre 1280 e 1440 usam consulta de contêiner (`@6xl`).

### Contas
- **FEV-80** `node src/produtos/payout/financas-eventos/utils/conferir-contas.ts` confere a equação em cada evento e no total, o Calendário, o Extrato e os painéis.

### Rodada 01 de validação com produtor (v.2, 24/11/2026)
- **FEV-81** (R01-01) A Visão geral e o Extrato abrem com o mesmo bloco "Confira a conta" (`components/financas/relance.tsx`), lido de `contaGeral`: Total vendido − Taxas, devoluções e créditos − Total sacado − Saque agendado = Saldo total; Saldo total = Saldo disponível + A liberar. Termina no mesmo "Saldo total" do Resumo financeiro. Os valores são idênticos nas duas abas, com e sem filtro.
- **FEV-82** (R01-01-b) No resumo do período do Extrato, os saques aparecem separados em "Saques pagos" e "Saque agendado", e uma linha fecha a conta: sacados antes do período + pagos no período (+ pagos depois) = Total sacado. Saque agendado não conta como sacado.
- **FEV-83** (R01-02) O filtro do topo tem Eventos e Período (`?eventos=`, `?de=&ate=`). A troca de aba mantém os dois e a barra aparece nas três abas. O período filtra movimentos (Extrato, Últimos movimentos) e liberações (Calendário, Próximos movimentos); os totais acumulados não mudam com ele. A data do evento da lista "Saldo por evento" usa `?evde=&evate=`.
- **FEV-84** (R01-03) O Saldo disponível é sempre o número de maior destaque e o Saldo total fica menor (fala do P01, evidência E36): na primeira dobra da Visão geral e também no Resumo financeiro, onde o Saldo total é um bloco comum e o Saldo disponível é o resultado em relevo. Vale para a organização e para a página do evento.
- **FEV-85** (R01-04) Com filtro ativo, a barra ganha contorno da marca e um selo com a contagem ("3 eventos selecionados"). Sem filtro, o campo diz "Todos os eventos".
- **FEV-86** (R01-05) A linha de evento com saldo negativo tem fundo de erro e diz o motivo ("Saldo negativo por devolução recente: R$ X devolvidos até dd/mm, depois do último saque."), vindo de `motivoDoNegativo`.
- **FEV-87** (R01-06) O gráfico do Calendário é por mês corrido ou por dia dentro de um mês (`?visao=dia&mes=AAAA-MM`). Nenhuma barra cobre dois meses; período sem liberação aparece com R$ 0; cada barra traz o período exato. Na visão por dia, o saque agendado aparece marcado no dia e descrito abaixo do gráfico. Sem visão acumulada nem meses passados (R01-12, a validar).
- **FEV-88** (R01-07) "Exportar extrato" oferece Excel e PDF e abre um painel com as colunas e os totais do arquivo e a lista de saques (para quem, quando, quanto). O Excel baixa uma planilha .csv; o PDF é simulado.
- **FEV-89** `conferirContas` também confere a conta geral, a chegada dos saques ao Total sacado e os meses do Calendário, na organização e por evento.
- **FEV-90** (02/12/2026) O Resumo financeiro termina em "Do líquido ao saldo total", na Visão geral e na página do evento. A linha "Do saldo total ao saldo disponível" (Saldo total − Antecipável − Retido − Em processamento = Saldo disponível) saiu das duas. Na Visão geral, o Saldo disponível e o A liberar estão em "Confira a conta" e "Ver no calendário" fica no bloco do Saldo total. Vale sobre FEV-02 e FEV-84.
- **FEV-91** (02/12/2026) Na página do evento, logo depois de "Do líquido ao saldo total", o Saldo total do evento aparece aberto em Saldo disponível (em destaque, maior que o Saldo total) e A liberar (com a próxima liberação e "Ver no calendário"). É o mesmo bloco da metade de baixo de "Confira a conta" (`SaldoAberto`), lido de `contaGeral([evento])`. O Saldo disponível do evento nunca sai da página.
- **FEV-92** (02/12/2026, pedido do time financeiro; ainda não publicado) A Visão geral e a página do evento têm o mesmo topo, nesta ordem, cada uma no seu recorte (`components/financas/saldo.tsx`): cartões "Total vendido" e "Disponível para saque", faixa "Modelo de contrato" e "Entenda seu saldo disponível". Substitui "Confira a conta" e o "Resumo financeiro" nessas duas telas; vale sobre FEV-02, FEV-81 (na Visão geral), FEV-84, FEV-90 e FEV-91. O "Líquido" não aparece mais nelas.
- **FEV-93** O botão de sacar fica dentro do cartão "Disponível para saque" ("Sacar" na Visão geral, "Sacar deste evento" no evento), e sai do cabeçalho da página. O cartão é verde com saldo positivo, vermelho com saldo negativo e neutro com zero; o botão desabilita com saldo zero ou negativo e com saques pausados. O Saldo disponível do evento nunca sai da página do evento.
- **FEV-94** "Modelo de contrato" mostra os prazos de liberação (Pix D+4, Crédito e débito D+30), as retenções (pré-evento 10%, antifraude 1,9% por 60 dias) e a legenda "D+4 = 4 dias após a venda". Vem de `CONTRATO` em `dados.ts`; é da organização, igual em todos os eventos.
- **FEV-95** "Entenda seu saldo disponível" tem dois passos, cada um com uma barra de proporção e uma linha por parte. Passo 1: Total vendido − Já sacado − Saque agendado − Taxas e devoluções + Bonificações = Saldo total (porcentagens "do vendido"). Passo 2: Saldo total = Disponível + Em processamento + Antecipável + A liberar (porcentagens "do saldo total"). O Saldo total e o Disponível são as linhas em caixa. Com saldo disponível negativo, a barra do passo 2 mostra só o que ainda vai liberar e as porcentagens somem.
- **FEV-96** (02/12/2026) Vocabulário: valem os termos da referência do financeiro, em todas as telas, painéis, filtros, frases e exportações. "Total vendido" (era "Vendido"), "Já sacado" (era "Sacado" e "Total sacado"), "Bonificações" (era "Créditos"), "Taxas financeiras" (era "Taxas e custos"), "A liberar" (era "Retido"). Os dois tipos de "A liberar" têm os nomes do Modelo de contrato: "Retenção pré-evento" (era "Retido até o evento") e "Retenção antifraude" (era "Retido por segurança"). A soma Em processamento + Antecipável + A liberar é o "Total a liberar". O "Líquido" não aparece em tela. As regras acima desta, escritas antes, ainda citam os nomes antigos; os nomes internos do código não mudaram.
- **FEV-97** (02/12/2026) Em "Entenda seu saldo disponível", cada parte tem uma cor, a mesma na bolinha e na barra: o passo 1 fica em tons de cinza, com degraus largos de contraste (Já sacado cinza médio, Saque agendado cinza claro, Taxas e devoluções cinza escuro, Bonificações só contorno, Saldo total branco); no passo 2, as cores das partes do Calendário. Cada parte das duas barras abre um tooltip com nome, valor e fatia ("R$ 29.267.095 · 78% do vendido"), com mouse ou teclado. Os links das linhas são botões com contorno (`secondary`), não links de texto. Todo botão que leva ao Extrato diz "Ver no extrato" (o de Já sacado abre o Extrato filtrado nos saques pagos) e todo o que leva ao Calendário diz "Ver no calendário".
- **FEV-98** (02/12/2026) Padrão de botões das telas de Finanças. (a) Ação principal da tela: `primary`, uma por tela ("Sacar", `lg` dentro do cartão). (b) Ações do cabeçalho da página e rodapé de painel: `secondary` `md` ("Antecipar", "Baixar PDF", "Baixar Excel", "Exportar extrato", "Fechar"). (c) Botão que leva a outra tela ou abre um painel, em cartão, linha da conta ou cabeçalho de seção: `secondary` `sm` com seta à direita, sempre "Ver no extrato", "Ver no calendário", "Ver no relatório de vendas", "Ver taxas", "Ver devoluções", "Ver detalhe". (d) Ação dentro de linha de lista ou de filtro: link cinza `sm` ("Limpar filtros", "Baixar comprovante", "Abrir tudo"). (e) Estado vazio: `secondary` `md`. "Baixar" baixa direto; "Exportar" abre a escolha de formato.
- **FEV-99** (02/12/2026) Valores grandes aparecem sem centavos em todas as telas (o "Total a liberar" do Calendário mostrava ",00"). A liberação do que estava em retenção chama "Retenção antifraude liberada" / "Retenção pré-evento liberada", nunca "A liberar liberado".
- **FEV-100** (02/12/2026, referência do time financeiro) O Extrato abre com "Resumo de dd/mm a hoje", em três blocos: "Entradas" (valor em verde com "+", e as linhas Liberações, Antecipações, Bonificações), "Saídas" (valor em vermelho com "−", e as linhas Saques pagos, Saque agendado, Devoluções) e "Saldo disponível hoje" (com "Pronto para saque"). O bloco "Confira a conta" saiu do Extrato (vale sobre FEV-81); a frase que liga os saques do período ao total já sacado (FEV-82) continua embaixo dos blocos.
- **FEV-101** (02/12/2026, pedido da Laricia) O bloco "Fechamento mensal" saiu do Extrato (vale sobre FEV-49). A conferência dos fechamentos continua no `conferir-contas`, só não aparece em tela.
- **FEV-102** (02/12/2026, referência do time financeiro) O Calendário foi refeito; vale sobre FEV-30 a FEV-35 e FEV-87. (a) Topo "Quando seu saldo fica disponível", com três cartões: "Disponível hoje", "Disponível até dd/mm" (o disponível de hoje + tudo o que libera até o dia escolhido; sem dia escolhido, até o fim do mês) e "Saldo total". (b) Lateral "Filtrar por data": sempre 12 meses, do mês de hoje em diante, cada um com o total (mês sem liberação mostra R$ 0), e o calendário do mês escolhido. Só os dias com liberação são clicáveis, com uma bolinha por tipo; um clique escolhe o dia, o segundo clique fecha um período, "Limpar datas" volta ao mês. (c) "Próximas liberações" mostra o mês, o dia ou o período escolhido, por dia, com o filtro Todos / Em processamento / Antecipável / A liberar e o total no fim. Em processamento junta os eventos do dia em uma linha; os outros tipos têm uma linha por evento, que leva à página do evento. (d) Cabeçalho com "Baixar PDF" (simulado) e "Baixar Excel" (baixa a planilha). O gráfico de barras, o filtro por evento da lista e "Abrir tudo" saíram. O estado fica em `?mes=`, `?dia=`, `?fim=`, `?tipo=`.
- **FEV-103** (02/12/2026, decisão da Laricia) O saldo que pode ser sacado tem um nome só: **"Disponível para saque"**. É o rótulo no cartão, no passo 2, na lista por evento, no Calendário ("Disponível para saque hoje" / "até dd/mm"), no Extrato ("Disponível para saque hoje", "após", "no fim do dia"), nos painéis e nas planilhas. Dentro de frase, "saldo disponível para saque". O apoio é sempre "Pronto para saque". Vale sobre os nomes de FEV-92, FEV-96, FEV-100 e FEV-102. Exceção: o título "Entenda seu saldo disponível", que é o da referência (confirmado pela Laricia em 02/12/2026).
- **FEV-104** (02/12/2026, decisão da Laricia) O cabeçalho de Finanças tem os mesmos dois botões nas três abas: "Baixar PDF" e "Baixar Excel" (`secondary` `md`). Visão geral: o Excel baixa os saldos por evento do filtro do topo (o botão "Baixar saldos por evento" da lista saiu) e o PDF é simulado. Calendário: como em FEV-102. Extrato: cada botão abre o painel "Baixar extrato" já no formato escolhido. Não aparecem em Carregando, Erro e Sem eventos. O verbo é sempre "Baixar"; "Exportar" saiu das telas (vale sobre a parte de FEV-98 que separava os dois).
- **FEV-105** (02/12/2026) "Saldo total" tem um apoio só, "Disponível + a liberar" (passo 1 e Calendário). Na página do evento, "Próximas liberações" usa os tipos do Calendário ("Antecipável", "A liberar · Retenção antifraude") e termina em "Total das próximas liberações". A planilha de saldos por evento não tem mais a coluna "Líquido".

## Em aberto
- A estrutura de "Do líquido ao saldo total" e da linha até o Saldo disponível não mudou na rodada 01 (R01-17); mudou só o destaque (FEV-84). O roteiro descreve a versão com o bloco "A liberar".
- Itens R01-08 a R01-16 aguardam validação e não foram implementados.
- Ver "Regras a validar" em `../NOTAS.md`.
- (FEV-95) A referência tem um só "Ver detalhe" em "Taxas e devoluções"; o protótipo tem um painel para cada, então a linha leva "Ver taxas" e "Ver devoluções".
- (FEV-94) Os valores do contrato são os da referência; não foram conferidos contra as datas de liberação dos dados de exemplo.
- (FEV-96) "A liberar" (a parte) e "Total a liberar" (a soma) ficam lado a lado no Calendário e no Extrato. Confirmar se os nomes dos dois tipos ("Retenção pré-evento", "Retenção antifraude") e o do total servem.
- (FEV-96) A referência usa "Disponível para saque" e "Disponível"; a regra anterior (CPTO, 23/11) pedia "Saldo disponível" como nome único. Os dois convivem: "Saldo disponível" segue nas frases, na lista por evento e no Extrato.
- (FEV-96) "Taxas financeiras" agora nomeia um painel que também lista cortesias, pré-impressos e custo de operação. A planilha "Baixar saldos por evento" ainda tem a coluna "Líquido".
- (FEV-100) Sem "Confira a conta", o Extrato não mostra mais Total vendido nem Total a liberar em tela (seguem nos totais da exportação). O critério da rodada 01 era ver os mesmos totais nas três abas; hoje o elo é a frase do total já sacado e o Saldo disponível.
- (FEV-102) O Período do filtro do topo (`?de=&ate=`) não recorta mais o Calendário, que agora tem o próprio filtro de data; isso diverge de FEV-83 e da frase sob o filtro ("o período muda os movimentos e as liberações"). Decidir se o campo Período some nesta aba.
- (FEV-102) A referência mostra uma quarta aba, "Extrato detalhado", que ainda não existe aqui.
- (FEV-102) "Você pode antecipar" (FEV-33) e o aviso de saque agendado continuam na tela, embora não estejam na referência. O que não tem data (Pix parcelado) aparece só em uma nota sob os meses e na planilha.
- (FEV-105) O Extrato ainda exporta "Total a liberar (até hoje)" (Em processamento + Antecipável + A liberar), nome que só existe ali.
