# Controle de entrada: regras

> **Rotas:** `/backstage-old/controle-de-entrada`
> **No menu:** Backstage de 30/10 › menu do evento › Operação › Controle de entrada
> **Versão em uso:** experimento v1 (nome provisório)
> **Revisado em:** 2026-11-30

## O que é

Experimento da antiga "Lista de entrada" do Backstage legado, no Backstage como está hoje em
produção (o mesmo do Gerenciamento de cotas). A equipe da portaria, em notebook ou tablet,
encontra o ingresso de uma sessão, confere os dados e valida ou desfaz a validação da entrada.

## Dados

| Dado | De onde vem | Grava? |
| --- | --- | --- |
| Evento em contexto | `../components/eventos/eventos.ts` (`useEventoAtual`) | não |
| Sessões do evento | `data/ingressos-entrada.ts`: 3 sessões a partir da data do evento (fictício) | não |
| Ingressos e validações | `data/ingressos-entrada.ts`: 82 e 37 ingressos nas duas primeiras sessões; a terceira vazia | só em memória |

Tudo é fictício e gerado de forma determinística; recarregar a página volta ao estado inicial.

## Regras

### Comportamento
- ~~**CEN-01** O item "Controle de entrada" fica no fim do menu do evento, sem submenu~~ substituída por CEN-01b.
- **CEN-01b** (07/12/2026) Grupo "Operação" no menu do evento, no fim do menu, depois de Marketing e antes de Coleta de dados, com o ícone Scan (leitor: a operação na portaria, sem remeter a pessoas) e dois subitens: "Gerenciamento de cotas" (venda no PDV, portaria e outras plataformas) e "Controle de entrada" (dia do evento). Abrir qualquer um dos dois já abre o grupo. Nome do agente de Writing com ux-copy: é como o time se chama ("o pessoal da operação") e cobre antes e durante o evento; alternativas: "Operação do evento", "Bilheteria e acesso", "Canais e acesso". _(../components/Backstage.tsx, variante "gestao-operacao")_
- **CEN-02** A tela usa o tema das cotas (escuro, Elza, marca vermelha do AfterDS) e o mesmo cabeçalho fixo: voltar, título e, à direita, Imprimir e Exportar. _(components/ui-entrada.tsx, tema-entrada.css)_
- **CEN-03** Evento (nome, ID, status/visibilidade) vem do card do evento no menu; a tela não repete. A sessão é o primeiro filtro, só com a data e a hora (o total de ingressos já aparece no contador, CEN-06). _(pages/controle-de-entrada.tsx)_
- **CEN-04** Filtros numa linha só: à esquerda, Sessão e Busca (ocupa o espaço que sobra, com foco ao abrir); à direita, Plataforma, Grupos e ingressos (um controle só: o grupo inteiro ou um ingresso do grupo) e Status (Todos, Não validados, Validados). No tablet, a linha quebra mantendo a ordem. Mudar qualquer filtro volta para a página 1.
- **CEN-05** A busca procura em nome, e-mail, CPF e código, sem diferenciar acento, maiúscula, ponto ou traço.
- **CEN-06** Contador: "N ingressos encontrados" (resultado dos filtros) e, como legenda logo abaixo, "X de N ingressos validados nesta sessão" (07/12/2026; antes ficava à direita).
- **CEN-07** ~~Linha em três blocos com plataforma ao lado do CPF e checkbox de validação.~~ substituída por CEN-14 a CEN-17 em 30/11/2026 (a origem parecia dado da pessoa e o checkbox parecia seleção em lote).
- **CEN-08** ~~Checkbox com área de 48 px.~~ substituída por CEN-15.
- **CEN-09** ~~Marcar valida e desmarcar desfaz.~~ substituída por CEN-15 e CEN-16.
- **CEN-10** Concluído: a linha mostra o novo status, com transição curta; sem aviso flutuante (CEN-25).
- **CEN-14** (desktop, a partir de 1280 px; abaixo, CEN-26) A linha segue a lista de grupos do Gerenciamento de cotas: card com borda, 72 px de altura mínima, título em 14 medium e linha de apoio em 14 tertiary. Três colunas: pessoa (nome; e-mail • CPF), ingresso (grupo · tipo; origem • código) e entrada (largura fixa). No tablet, pessoa e ingresso ficam um embaixo do outro; a partir de 1280 px, lado a lado. _(components/linha-ingresso.tsx)_
- ~~**CEN-17** Origem por extenso ("Vendido no site"…)~~ substituída por CEN-17b.
- **CEN-17b** (07/12/2026) A origem do ingresso vem numa palavra só, na linha do ingresso e no filtro, que passa a se chamar "Origem" (antes "Plataforma"): Site, App, Bilheteria, PDV ou Cortesia. "Vendido no…" saía como se fosse o canal de quem comprou; o que importa na portaria é de onde o ingresso veio. A coluna do CSV também se chama Origem.
- ~~**CEN-15** Não validado: botão "Validar entrada". Ao clicar, o botão mostra "Validando…" com indicador e a linha ganha contorno; concluído, o botão dá lugar ao selo de validado, com uma transição curta. Na falha, "Não validou" aparece ao lado e o botão vira "Tentar de novo".~~ substituída por CEN-24 e CEN-25.
- ~~**CEN-16** Validado: ícone de sucesso, "Validado no Backstage" ou "Validado pelo app" (quem validou aparece ao passar o mouse) e a data e a hora. Ao lado, "Desfazer" discreto, sem confirmação; durante a ação, "Desfazendo…". Na falha, "Não desfez. Tente de novo." embaixo da data.~~ substituída por CEN-24 e CEN-25.
- **CEN-24** (07/12/2026) Quatro colunas na linha: pessoa, ingresso, **status** (184 px) e **ação** (156 px). Status: vazio quando não validado (o botão já diz que falta validar) ou ícone de sucesso (centralizado com as duas linhas) + "Validado no Backstage" / "Validado no app" (quem validou ao passar o mouse) + data e hora. Ação: "Validar entrada" (secundário, com contorno: a ação frequente) ou "Desfazer" (terciário, sem contorno: a ação rara), os dois sem ícone e com a mesma largura e altura (07/12/2026, após a critique: os botões com contorno passam a ser exatamente os ingressos que faltam validar), para a coluna não mudar entre os estados. Durante a ação: "Validando…" / "Desfazendo…". Na falha, "Não validou" / "Não desfez" embaixo do status e o botão vira "Tentar de novo" (sem modal). _(components/linha-ingresso.tsx)_
- **CEN-25** (07/12/2026) Validar e desfazer pela linha pedem confirmação num modal (mesmo desenho da confirmação de desativar grupo das cotas), com resumo para conferir (nome, CPF, ingresso, código; no desfazer, também quando foi validado). Validar: "Validar entrada?", sem legenda (a validação pode ser desfeita e feita de novo, então "não pode ser usado de novo" não vale), só o resumo / Cancelar · Validar entrada. Desfazer: "Desfazer validação?" / "O ingresso de {nome} volta a ficar liberado para entrada. Use só se a validação foi feita por engano." / Cancelar · Desfazer validação. Foco na ação (Enter confirma, Esc cancela). Sem aviso flutuante de sucesso (07/12/2026): a transição da linha já mostra o resultado; o aviso fica só para falhas. Copy do agente de Writing com ux-copy. Pesquisa: nenhuma referência (Eventbrite, Tito, GuestManager, Zoho, zkipster, Hi.Events) confirma antes de validar; a confirmação no validar é decisão de design, a testar com a portaria. _(components/modal-entrada.tsx, pages/controle-de-entrada.tsx)_
- **CEN-26** (07/12/2026) Tablet e celular. Abaixo de 1280 px a tela usa o menu do celular (barra no topo com o evento e menu em gaveta, que também tem o grupo Operação) e os menus laterais somem, para o conteúdo ocupar a largura toda (`compactoAteXl` no BackstageLayout). Linha compacta: nome, grupo · tipo e "CPF • código" em três linhas (e-mail e origem só no desktop). Tablet (768–1279): dados, status e ação lado a lado. Celular (<768): dados em cima, status e ação embaixo. Filtros: tablet com Sessão e Busca numa linha e os outros três na de baixo; celular com Sessão e Busca e um botão "Filtros" (mostra quantos estão ativos) que abre Plataforma, Grupos e Status. Cabeçalho: no celular, Imprimir e Exportar só com ícone e o cabeçalho não fica fixo (a barra do topo já é fixa). Conferido em 390, 768, 1024 e 1440 px, sem rolagem lateral. _(../components/Backstage.tsx, components/linha-ingresso.tsx, components/ui-entrada.tsx, pages/controle-de-entrada.tsx)_
- **CEN-27** (07/12/2026, exploração, padrão do protótipo) Validado que vira Desfazer: sem coluna de status; a coluna da ação (200 px) mostra "Validar entrada" ou, depois de validado, o ícone de sucesso com "Validado no Backstage/no app" e a data e hora, no mesmo lugar e largura do botão. Ao passar o mouse (ou com o foco do teclado), o validado sobe e some e "Desfazer" (ícone FlipBackward) entra de baixo, com contorno e fundo de botão (150 ms; sem movimento com "reduzir movimento"). No toque, tocar abre direto a confirmação de desfazer (CEN-25), que protege do toque sem querer. Durante e na falha: "Desfazendo…" e "Tentar de novo" ficam visíveis sem hover. Leitor de tela: "Validado no app, 11/12 às 19:38. Desfazer a validação de {nome}". O desenho anterior (CEN-24, duas colunas) continua no painel de simulação (Shift+D › Desenho da linha), para comparar. _(components/linha-ingresso.tsx `ValidadoQueDesfaz`, components/painel-simulacao.tsx)_
- **CEN-28** (07/12/2026) No desktop (a partir de 1280 px), pessoa e ingresso em três linhas cada: nome / e-mail / CPF e grupo · tipo / origem / código, com 4 px entre as linhas. A coluna da pessoa tem 260 px e a do ingresso começa 60 px depois, mais perto da pessoa (não divide a linha ao meio). Nada de "•" entre os dados.
- **CEN-29** (07/12/2026) A página reserva sempre a barra de rolagem: abrir um filtro (que trava a rolagem) não faz mais o conteúdo andar para o lado. _(tema-entrada.css)_
- **CEN-30** (07/12/2026) Varredura de copy do agente de Writing (ux-copy), aplicada:
  - Filtro "Ingresso" (antes "Grupos e ingressos"). Celular: "Filtros, 1 ativo" / "Filtros, N ativos" (leitor de tela).
  - Contador: "82 ingressos" sem busca nem filtro; "N ingressos encontrados" com busca ou filtro; sem resultado, o contador some. Legenda "25 de 82 validados nesta sessão" (substitui CEN-06 no texto).
  - Hora no mesmo formato da sessão: "Hoje às 22h41"; outro dia, "03/10 às 22h41". Passar o mouse no validado: "Validado por Rafael (Portão 2)" / "Validado por você".
  - Erros na linha: "Erro ao validar" / "Erro ao desfazer" (também no desenho "hover", embaixo do botão). Aviso de erro: "Não foi possível validar a entrada de {nome}" / "A conexão falhou e o ingresso continua sem validar." (desfazer: "…continua validado."). Leitor de tela na falha: "Tentar validar de novo a entrada de {nome}".
  - Modal de desfazer: "O ingresso de {nome} volta a valer para a entrada. Faça isso só se a validação foi um engano." e linha "Validado: hoje às 22h41, no app (Rafael, Portão 2)".
  - Vindo do app: "Entrada de {nome} validada no app" / "Validação de {nome} desfeita no app", "Por Rafael (Portão 2), agora".
  - Carga: "A conexão falhou. Confira a internet e tente de novo." Sessão vazia: "Os ingressos vendidos ou emitidos para esta sessão aparecem aqui."
  - Lista vazia em três casos (substitui o texto de CEN-22): só busca "Nenhum ingresso encontrado para "{termo}"" / "Confira o que foi digitado ou busque pelo CPF ou código." / Limpar busca; só filtros "Nenhum ingresso com esses filtros" / "Mude ou limpe os filtros para ver os outros ingressos da sessão." / Limpar filtros; os dois "Nenhum ingresso com essa busca e esses filtros" / Limpar busca e filtros.
  - Imprimir: sem aviso de sucesso; o papel traz "25 de 82 validados · Impresso em 07/12 às 19h40". CSV: "Validado em" com ano (03/10/2026 22:41), "Validado no" (Backstage / App de validação) e "Validado por".
  - Mantidos de propósito: "Busca" (paralelo aos outros rótulos), "Validado no Backstage/no app", títulos dos modais.
- **CEN-11** Com filtro de status ativo, o ingresso que mudou de status continua na lista até a pessoa mudar filtro, busca, sessão ou página: nada some debaixo do cursor.
- **CEN-12** Paginação no padrão das cotas (25 por página por padrão; 10, 25, 50 ou 100).
- **CEN-13** Exportar baixa um CSV e Imprimir abre a lista numa janela de impressão. As duas usam o mesmo recorte: todos os ingressos da sessão com os filtros aplicados (todas as páginas). Ficam desabilitadas enquanto carrega, com erro ou sem resultado.

### Estados
- **CEN-20** Carregando: cinco linhas de esqueleto com o mesmo desenho da linha real (ao abrir, ao trocar de sessão, ao tentar de novo).
- **CEN-21** Falha ao carregar: "Não foi possível carregar os ingressos", com "Tentar de novo".
- **CEN-22** Sessão sem ingressos (a terceira sessão): "Esta sessão ainda não tem ingressos". Diferente de busca sem resultado: "Nenhum ingresso com essa busca", com "Limpar filtros".
- **CEN-23** Falha ao validar ou desfazer: a linha ganha contorno de erro e a mensagem embaixo do status; o aviso explica que o status não mudou e oferece "Tentar de novo".
- **CEN-24** Mudança vinda do app de validação: a linha atualiza, acende por alguns segundos e um aviso diz quem validou (ou desfez) e onde.

### Simulação (fora do fluxo da operação)
- **CEN-40** Shift+D (fora de campos de texto) mostra ou esconde o painel de simulação, no canto inferior esquerdo (os avisos ficam no direito): falhar ao carregar, falhar ao validar, falhar ao desfazer, validar ou desfazer um ingresso pelo app e recarregar a lista. _(components/painel-simulacao.tsx)_

## Hipóteses do experimento

- Nome "Controle de entrada" é provisório.
- Opções de status (Todos, Não validados, Validados) e de plataforma (Site, App, Bilheteria, PDV, Cortesia).
- Recorte de Exportar e Imprimir: sessão + filtros aplicados, todas as páginas.
- Campos da validação: data e hora, canal (Backstage ou App de validação) e quem validou (operador ou ponto de entrada).
- Validar e desfazer sem confirmação; desfazer pode ser feito por quem tem acesso à tela.
- Atualização vinda do app aparece sem recarregar (mecanismo e frequência a combinar com engenharia).

## Depende de / afeta

- **Depende de:** layout do Backstage de 30/10 (`../components/Backstage.tsx`).
- **Afeta:** nada fora do Backstage antigo; o Backstage atual não muda.
