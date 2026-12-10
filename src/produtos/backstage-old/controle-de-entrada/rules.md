# Controle de entrada: regras

> **Rota:** `/backstage-old/controle-de-entrada/v2` (organização). Os links antigos (`/backstage-old/controle-de-entrada` e `…/v2/evento`) levam para ela.
> **No menu:** menu da organização › Entrada. O menu do evento voltou a ter só "Gerenciamento de cotas" (sem o grupo Operação).
> **Versão em uso:** V2 só no nível da organização, desde 10/12/2026. A V1 e o nível do evento foram descartados; as regras CEN abaixo ficam como histórico e valem para a linha e o modal onde a V2 não as muda.
> **Revisado em:** 2026-12-10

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
- **CEN-25** (07/12/2026) Validar e desfazer pela linha pedem confirmação num modal (mesmo desenho da confirmação de desativar grupo das cotas), com resumo para conferir (nome, CPF, ingresso, código; no desfazer, também quando foi validado). Validar: "Validar entrada?", sem legenda (a validação pode ser desfeita e feita de novo, então "não pode ser usado de novo" não vale), só o resumo / Cancelar · Validar entrada. Desfazer: "Desfazer validação?", sem legenda (08/12/2026, pedido da designer), só o resumo / Cancelar · Desfazer validação. Foco na ação (Enter confirma, Esc cancela). Sem aviso flutuante de sucesso (07/12/2026): a transição da linha já mostra o resultado; o aviso fica só para falhas. Copy do agente de Writing com ux-copy. Pesquisa: nenhuma referência (Eventbrite, Tito, GuestManager, Zoho, zkipster, Hi.Events) confirma antes de validar; a confirmação no validar é decisão de design, a testar com a portaria. _(components/modal-entrada.tsx, pages/controle-de-entrada.tsx)_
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

## V2: busca no nível da organização (09/12/2026)

Experimento independente, a partir do critique: o suporte da operação procura um ingresso sem saber em qual
dos eventos cadastrados ele está (um evento físico costuma ter eventos separados para online, PDV e promoters).
Não é unificação técnica de eventos: é uma consulta que atravessa os eventos da organização. A V1 não muda.

- **CEV2-01** Menu da organização ganha "Entrada" (ícone Scan, depois de Público e antes de Ajustes) na barra lateral, na barra do topo e na gaveta do tablet. Nome do agente de Writing (ux-copy): uma palavra, como os vizinhos; "Acesso" já é relatório do evento e "Entradas" lembra dinheiro. Título da tela: "Controle de entrada", para ligar ao item do menu do evento. A barra da organização não tem grupos, por isso não há seção Operações. _(../components/Backstage.tsx)_
- ~~**CEV2-02** O item só aparece no experimento.~~ Desde 10/12/2026: "Entrada" fica sempre no menu da organização; o Controle de entrada saiu do menu do evento. _(../components/Backstage.tsx, ../components/experimento-entrada-v2.ts)_
- **CEV2-03** (10/12/2026, revisada) Nível da organização, estado zero: título "Controle de entrada" sem apoio, a prévia dos eventos e a busca "Busque uma pessoa ou um ingresso" com o campo (grande, foco ao abrir, "Nome, CPF ou código do ingresso", até 672 px, à esquerda; no escuro, fundo um tom acima da página). Sem estado vazio embaixo: o campo é o convite. O campo fica no mesmo lugar e tamanho antes e depois de digitar; só a lista aparece. Referências: check-in do Eventbrite e do Sched (busca primeiro, resultado acionável), guias de empty state (GitLab, Elastic: uma ação, sem ilustração quando a página já tem conteúdo) e NN/g (busca visível e simples). _(pages/entrada-organizacao.tsx)_
- **CEV2-04** A busca procura em nome, CPF/documento e código (sem acento, ponto ou traço), a partir de 3 caracteres e 350 ms depois da digitação; abaixo de 3, "Digite ao menos 3 caracteres.". O termo fica na URL (`?q=`).
- ~~**CEV2-05** Escopo visível: "Busca em N eventos em operação agora" e "Mostrar eventos" abre a lista.~~ substituída por CEV2-12 em 09/12/2026.
- **CEV2-06** Resultado: um por ingresso, mesmo da mesma pessoa em eventos diferentes. Contador "N ingressos encontrados" ou "N ingressos em M eventos". Linha da V1 com a coluna do evento: capa 3x4 (48 px de largura; 24 px no tablet), nome e "ID 48213 · Sessão de hoje às 20h" (sem "Abrir no evento" desde 10/12/2026). No tablet, o evento ganha uma linha própria com a capa, nome e ID. O ID fica sempre visível: é o que separa eventos com o mesmo nome. _(components/linha-ingresso.tsx, prop `evento`)_ (09/12/2026) No desktop, pessoa, ingresso e evento ficam juntos (240 px, 220 px e o resto, 24 px entre eles), para ler a linha de uma vez.
- **CEV2-07** Validar e desfazer como na V1 (CEN-25: modal de confirmação; CEN-23: erro na linha e aviso com "Tentar de novo"). (09/12/2026, revisada) Volta o desenho "hover" da V1 nos dois níveis: status e ação na mesma coluna; o validado vira "Desfazer" ao passar o mouse ou com o foco do teclado; no toque, tocar no validado abre a confirmação de desfazer. O desenho de duas colunas fica no painel de simulação para comparar. Como fica no celular ainda está em aberto.
- **CEV2-08** Estados: carregando (3 linhas de esqueleto, "Buscando ingressos…"), erro ("Não foi possível buscar" / Tentar de novo), sem resultado ("Nenhum ingresso encontrado para "{termo}"", lembrando que só busca em eventos em operação / Limpar busca), nenhum evento em operação.
- ~~**CEV2-09** "Abrir no evento".~~ removido em 10/12/2026: não há mais Controle de entrada no nível do evento.
- ~~**CEV2-10** Nível do evento (V2).~~ removido em 10/12/2026.
- **CEV2-12** (09/12/2026, revisada) Prévia "Eventos em operação agora" (badge com a contagem). O card é o filtro de evento: capa 3x4 (48 × 64 px), nome, "ID 52110 · Qua, 09 dez", conteúdo centrado na altura; o card inteiro é clicável (cursor de mão em toda a área). Tocar escolhe o evento (anel branco, sem ícone, `aria-pressed`; o vermelho chamava atenção demais); tocar de novo tira. Evento de uma sessão só não mostra sessão. Evento com várias sessões mostra os horários como chips (44 px no tablet, 32 px no desktop): tocar num horário escolhe o evento e a sessão (horário escolhido em branco); com o evento escolhido, "Todas" entra no fim da fila (para os horários não mudarem de lugar). No hover, o chip escurece num tom diferente do hover do card. Sessão que ainda não abriu: chip apagado com a dica "Entrada abre às 20h". Uma fileira visível (3 no desktop, 2 no tablet) e "Mostrar todos os N eventos" / "Mostrar menos" abaixo dos cards, à direita; se o evento escolhido estiver escondido, a lista abre sozinha.
- ~~**CEV2-13** Filtros "Evento" e "Sessão" (Select).~~ removidos em 09/12/2026: o card é o filtro (CEV2-12). Sem linha "Buscando em…" nem link "Buscar em todos os eventos" abaixo do campo: o recorte vai no título da lista (CEV2-14) e, para voltar a todos, toca-se de novo no card. Busca e filtro vão na URL (q, e, s).
- **CEV2-14** (09/12/2026, revisada) Título da lista, uma linha só: quantos, o quê e onde. Sem termo: "120 ingressos em Festival de Verão" / "41 ingressos em Festival de Verão, sessão das 17h". Com termo: "4 resultados para "ana" em Festival de Verão, sessão das 17h"; sem card escolhido, "15 resultados para "ana" em 5 eventos" ou, num evento só, "2 resultados para "ana" em Festival de Verão (ID 52110)" (o ID entra só aí; com card escolhido, o ID está no card). Vazio com recorte: "A busca está só em {evento} (ID). O ingresso pode ser de outro evento." (ou "…só na sessão das 16h de {evento}. O ingresso pode ser de outra sessão.") / "Buscar em todos os eventos" (tira o recorte e mantém o termo).
- **CEV2-15** (09/12/2026, HIPÓTESE) Só o evento escolhido, sem termo: a lista do recorte com a legenda "15 de 41 validados" ("Nenhum validado ainda"; com um ingresso só, "Já validado" / "Ainda não validado"). Com termo não há legenda: o status já está em cada linha. Paginação no padrão da V1 (25 por página). Sem ingressos: "Nenhum ingresso nesta sessão" / "neste evento" e "Buscar em todos os eventos".
- **CEV2-16** (09/12/2026) A linha mostra a sessão de cada ingresso (desktop: "ID 52110 · Sessão de hoje às 15h"; tablet: na linha do evento), para separar a mesma pessoa em sessões diferentes.
- **CEV2-17** (10/12/2026) A V2 (organização e evento) segue o tema claro ou escuro do Backstage; a V1 continua sempre escura, como no Figma. _(components/ui-entrada.tsx, `temaLivre`; tema-entrada.css)_
- **CEV2-18** (10/12/2026, revisto) Celular (< 768 px): o título "Busque uma pessoa ou um ingresso" fica visível acima do campo e só o campo fica preso no topo ao rolar (o teclado não abre sozinho). Hierarquia: o título da página (20 px no celular, 24 px no desktop) é maior que os títulos das seções (16 px no celular, 18 px no desktop). Ao entrar, abaixo do campo, "Eventos em operação agora" com a contagem e os eventos em cards (capa, nome, ID · data, seta); a lista some ao buscar. Tocar no card entra no evento: "Todos os eventos" (link com seta para voltar), o card do evento e, com várias sessões, os horários numa faixa horizontal com "Todas" por último; a busca vem logo abaixo, só nesse evento, e a tela volta ao topo. Sessão que ainda não abriu fica apagada, sem texto embaixo; tocar abre o modal "Entrada ainda fechada" ("A entrada da sessão das 16h abre às 14h. A partir daí, você pode escolher essa sessão.", botão "Entendi"); no desktop segue o tooltip. O título da lista ("19 resultados para "Ana" em 6 eventos") e a linha "X de N validados" aparecem como no desktop. Linha: as três colunas do desktop viram três blocos (pessoa: nome, e-mail, CPF; ingresso: grupo · tipo, origem, código; evento: capa, nome, ID · sessão), separados por linhas de ponta a ponta dentro do card, sem linha antes do "Validar entrada". "Validar entrada" de ponta a ponta embaixo; validado ganha uma linha depois do evento e mostra, centralizado, o mesmo bloco do desktop (ícone, "Validado no app/Backstage", "Hoje às 08h04") e, embaixo, o botão "Desfazer validação" (secundário, com o ícone de desfazer, de ponta a ponta como o de validar), sempre à vista; o tablet (até 1280 px) usa o mesmo bloco na coluna da ação. Textos do agente de writing.
- **CEV2-11** Simulação (Shift+D): falhar a busca, falhar ao validar ou ao desfazer, mudança vinda do app, desenho da linha e atalhos de cenário (mesma pessoa em 2 eventos, evento com 6 sessões, um resultado já validado, muitos resultados, só em evento fora da busca).

Dados: 8 eventos fictícios, cada um com nome e capa próprios, com horários relativos à hora em que o protótipo abre. Em operação, nesta ordem: Planetário: Viagem ao Sistema Solar (52500, seis sessões no dia, a última ainda por abrir), Rock na Praça (52344, uma sessão aberta e outra que ainda não abriu), Baile da Ilha (51027, uma sessão), Festival de Verão (52110, três sessões abertas), Sunset Festival (48213) e Noite de Stand-up: Lista de convidados e imprensa (48215, nome longo). Fora: Noite Clássica (47790, encerrado) e Jazz no Parque (48230, amanhã). Casos: Mariana Duarte (2 eventos), Lucas Prado (2 sessões do Festival de Verão), Rafael Monteiro (2 eventos: online e PDV, no Sunset Festival e no Baile da Ilha), Otávio Lemos (já validado), Beatriz Nogueira (só fora da busca). Os eventos da V2 entram na lista de eventos do Backstage ao abrir a V2.

### Hipóteses da V2 (validar com produto e engenharia)
- Só entram sessões com a entrada aberta agora (2 h antes a 8 h depois do início); um evento aparece se tiver pelo menos uma sessão aberta, e só as sessões abertas entram na busca (a prévia mostra também as que ainda vão abrir, apagadas).
- Só com filtros (sem termo), a tela lista os ingressos do evento ou da sessão escolhidos.
- Campos da busca: nome, CPF/documento e código (e-mail fica de fora); mínimo de 3 caracteres.
- Quem tem acesso ao "Entrada" da organização pode validar e desfazer em qualquer evento em operação.
- Nome "Entrada" no menu da organização.
- Exportar e imprimir só no nível do evento.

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
