# Eventos: regras

> **Rotas:** `/backstage/eventos`, `/backstage/eventos/novo`, `/backstage/informacoes-evento`, `/backstage/evento/visao-geral`
> **No menu:** Backstage › rail da organização (ou barra do topo na shell "Novo") › Eventos. Visão geral: menu do evento › Visão geral (primeira opção, BKS-07). Informações do evento: Visão geral › "Editar informações" (EVT-137).
> **Versão em uso:** única (`eventos/`)
> **Revisado em:** 2026-12-20 (EVT-222: Sobre o evento e Venda viram linhas da ficha, sem cartão e sem divisor, com o opcional atrás de um "+")

Este arquivo é a fonte da verdade do comportamento da feature. Mudou uma regra no código, mude
aqui no mesmo commit. Achou divergência entre código e este arquivo, registre em **Em aberto**
em vez de escolher um lado em silêncio.

## O que é

Painel da organização com a lista de eventos e as métricas de venda, mais as telas do evento em
contexto: dados gerais, status (rascunho, privado, publicado, encerrado), link de compra e o painel
operacional (Visão geral). O produtor cria eventos e controla se e onde eles vendem.

## Dados

| Dado | De onde vem | Grava? |
| --- | --- | --- |
| Lista de eventos | `@/plataforma` (coleção `eventos`), espelhada em `data/eventos.ts` | sim (criar, status) |
| Banners adicionais, vídeo e entradas do local | `@/plataforma`, no evento (`Evento.bannersAdicionais`, `Evento.video`, `Evento.entradas`; opcionais, eventos antigos não têm) | sim, na criação e na edição (EVT-164 a EVT-166); desde 14/12/2026 as fotos da galeria vão em `bannersAdicionais` e os vídeos não gravam (EVT-191); `video` só segue o link de eventos antigos |
| Código SEFAZ | perguntado na criação e na edição, só com local em Salvador (`Evento.codigoSefaz`, EVT-202) | sim, no banco do protótipo; no produto real é `POST /events/{id}/sefaz` |
| Evento em contexto | `data/eventos.ts` (`useEventoAtual`, id em `localStorage` `backstage-evento-atual`) | só no navegador |
| Link de compra (slug) | `@/plataforma` (`useDoc("eventos", id)`) | não |
| Métricas de venda, meta, pagamentos | `@/plataforma`: coleção `historico` (vendas anteriores ao gêmeo, eventos 6704, 2871, 3390, 5518) + pedidos pagos, calculadas em `data/vendas.ts` | não |
| Marcos & anotações | `@/plataforma`, no evento (`Evento.marcos`); sem lista gravada, os iniciais saem dos dados do evento (`data/marcos.ts`) | sim, no banco (EVT-134) |
| Times, campeonatos, programas de membros e políticas da criação | `data/opcoes-evento.ts`: padrão neutro + o que os eventos da organização usam + o que ela acrescentou (`Organizacao.opcoesDeEvento`) | sim, na organização (EVT-132, EVT-133) |

Antes do banco carregar, a lista mostra o mock de `data/eventos.ts`; depois passa a refletir o banco.

## Regras

### O dia único não sai pela lixeira (30/12/2026, EVT-246)

- **Até 8 dias, com um dia só na lista, a lixeira some** (pedido do Victor: "A lixeira não deve tirar o item único,
  esse é o novo comportamento"). O dia único fica; quem sai são os horários dele, pelo X de cada um (sem horário, a
  linha fica com a data apagada e o "Adicionar horário", como antes). A lixeira aparece, com um fade, em todas as
  linhas quando entra o segundo dia, e some da que sobrar quando a lista volta a ter um. Antes, a lixeira tirava
  também o dia único, e a lista ficava vazia, só com o "+ Adicionar dia". _(components/cronograma-de-sessoes.tsx
  `podeTirarDia`)_
- **O erro pede o horário** (pedido do Victor no mesmo dia: "a mensagem de erro deveria ser para adicionar um
  horário, porque sessão já tem"). Com o dia na lista e nenhum horário, o "Criar evento" mostra embaixo da lista
  "Adicione ao menos um horário.", no esportivo também. Era "Adicione ao menos uma sessão." ("uma largada." no
  esportivo). _(pages/CriarEvento.tsx `validar`, `e.sessoes`)_

### Programa de membros sempre à vista (30/12/2026, EVT-245)

- **Sem o "+"** (pedido do Victor: "Deixe o programa de membros sempre visível, sem depender de clique"). No
  entretenimento e no esportivo, a linha **Programa de membros (Opcional)** já aparece aberta logo depois do nome,
  com o ícone e a ajuda no rótulo, como quando a pessoa clicava em "+ Programa de membros" (EVT-222). O botão "+"
  não aparece mais. No futebol nada muda: o campo continua com os times (EVT-176). O resto dos opcionais (mapa do
  lugar, categoria secundária) continua atrás do "+". _(pages/CriarEvento.tsx `programaAberto`)_

### Sem as datas do ano na lista de categorias (28/12/2026, EVT-244)

- **EVT-244** Carnaval, Réveillon e Festa junina saem da lista de categorias (pedido do Victor: "Tira carnaval, festa
  junina e réveillon da lista de categorias"). Continuam como tag em "O que o público vai viver" (grupo sazonal, só
  perto da data, CAT-18). Valia desde a Design Weekly de 21/12/2026 ("Datas do ano como categoria", mais abaixo). As
  três entradas ficaram comentadas no catálogo, e também saem da lista de categorias dos comissários, que lê o mesmo
  catálogo. _(../../../plataforma/categorias-catalogo.ts `CATEGORIAS`)_

### IA grátis no cadastro, para o teste de usabilidade (28/12/2026, EVT-243)

- **EVT-243** Nada do Criar evento chama o Claude (pedido do Victor: "não vamos mais usar a foto do evento para
  categorizar e vamos usar embedding grátis para categorizar e classificar e uma api do open router para gerar a
  descrição, assim levo o custo a 0"). É reversível: `VITE_IA_DO_CADASTRO=claude` no `.env.local` volta tudo como era
  (o Vite reinicia sozinho); sem a variável, vale a IA grátis.
    - **Categoria, gênero e o que o público vai viver** saem só do embedding no navegador (o modelo do Hugging Face de
      EVT-97), com o nome e a descrição. A capa não é lida: trocar o banner não muda a leitura, e a etapa "Extraindo
      texto da imagem do evento…" sai das etapas da descrição. Quando a descrição gerada (ou a volta ao texto anterior)
      entra, o embedding lê de novo, pela regra de dono de cada campo de EVT-189.
    - **A categoria nunca fica sem classificação** (pedido do Victor: "faça de uma forma que a categoria não fica sem
      classificação"). Com uma categoria citada no nome ou na descrição, vale ela, como antes. Sem nenhuma, vale a do
      perfil mais parecido pelo embedding (frases que descrevem cada categoria, como "peça de teatro" ou "feira com
      expositores"), só quando ele está seguro: nota de 0,45 ou mais e folga de 0,06 sobre a segunda. Senão, **Shows**,
      a mais ampla. Calibrado com 22 nomes: só pelo nome, o modelo não sabe que "Ivete Sangalo" é cantora nem que
      "Afonso Padilha" é humorista; com a regra, Hamlet sai Teatro, Expo Noivas e Bienal do Livro saem Feiras, e o
      resto cai em Shows. A descrição gerada costuma citar a categoria ("um show de samba"), e a leitura depois dela
      corrige o palpite. Vale nas duas IAs (grátis e Claude). _(../../../plataforma/categorias.ts `categoriaPeloPerfil`,
      ../../../plataforma/categorias-catalogo.ts `perfil`)_
    - **A descrição** (gerar e aprimorar) vai para um modelo grátis do OpenRouter, com o mesmo prompt de EVT-194, sem
      o cartaz e sem pedir marcações nem categorias. A chave é a `VITE_OPENROUTER_API_KEY` do `.env.local` (a mesma do
      relatório), lida só pela ponte local. Os modelos são tentados em ordem: **Particle-1** (o único que seguiu todas
      as regras do prompt no teste do dia, de 16 a 34 s), **Nemotron 3.5 Super VL** sem raciocínio (6 s, mas quebra
      regras: fez bloco de regras de entrada e pôs a hora de início no line-up) e **Gemma 4 31B** (no limite de uso o
      dia inteiro). O que dá limite de uso (429) passa a vez em menos de 1 s; cada um tem até 50 s, e o pedido inteiro
      cabe nos 2 minutos. Trocar a lista: `VITE_OPENROUTER_MODELOS_DA_DESCRICAO`. O console da página diz qual modelo
      escreveu.
    - **Texto alternativo** das imagens (capa, galeria, imagem na descrição): desligado; a imagem fica sem descrição,
      para a pessoa escrever.
    - Sem resposta de nenhum modelo, vale o que já valia sem a ponte: no gerar, o texto montado dos campos; no
      aprimorar, o texto da pessoa intacto, com o aviso (EVT-204).
    - ~~Continua só no `npm run dev`, como a ponte de antes.~~ **No site também desde 29/12/2026** (pedido do Victor:
      "Fazer funcionar na Vercel", para o teste de usabilidade). Lá quem responde em /api/ia-local é a função
      `api/ia-local.ts`, só com a IA grátis e só a descrição (o banner e o alt seguem desligados), com o mesmo código
      da ponte local (`ia-local/openrouter.ts`). A chave é a variável `OPENROUTER_API_KEY` do projeto na Vercel, sem
      o prefixo VITE_: com ele, o relatório de IA lê a chave no navegador e o build a põe no JavaScript público. A
      lista de modelos troca com `OPENROUTER_MODELOS_DA_DESCRICAO`. Sem a chave, a página monta o texto com os campos,
      como antes. **A chave pode vir do banco** (30/12/2026): ninguém do time por perto tem acesso às variáveis da
      Vercel (Wander: "num tenho acesso"), e o repositório é público, então a chave não vai para o código. Sem
      `OPENROUTER_API_KEY`, a função lê a chave guardada numa linha de `links_curtos`, cujo id sai da chave secreta
      do Supabase (só o servidor sabe qual é). Para guardar: `POST /api/ia-local { tipo: "guardar-chave", chave }`.
      Só entra chave que o OpenRouter reconhece, outra chave válida substitui a anterior, e a chave nunca volta em
      resposta nenhuma; o GET diz `comChave`. A função responde na hora e manda espaços a cada 10 s enquanto o modelo escreve, porque a função
      edge da Vercel precisa começar a responder em 25 s. Pedido de outro site é recusado, para não gastar o limite
      diário da chave. _(ia-local/plugin.ts, ia-local/openrouter.ts, api/ia-local.ts, src/plataforma/categorias.ts
      `IA_DO_CADASTRO`, data/tags-do-evento.ts, data/descricao-do-modelo.ts, pages/CriarEvento.tsx)_

### Mais de 8 dias: o mês do painel com a gaveta do dia (28/12/2026, EVT-242)

- **EVT-242** **O mês ocupa o cartão inteiro e o dia abre numa gaveta por cima dele** (pedido do Victor: "melhore o
  layout do calendário"; das três direções mostradas, a do dia ao lado do mês, que depois virou gaveta: "quando clico
  na data abre um slideout por cima do calendário mesmo que pode ser fechado", "slideout sem efeito de blur e escurecer
  o fundo"; "use o componentes de calendário do untitled para ocupar o container todo"; "o slidout empurra o
  calendário, não passa por cima"; e "faça abrir por baixo do calendário e sobrepondo o calendário").
    - **A visão de mês do calendário do DS** (`CalendarColumnHeader`, `CalendarMonthViewCell`), colada nas laterais e
      embaixo do cartão, sem recuo nem moldura própria; só o título tem margem (Victor: "pode grudar nas laterais e em
      baixo, mantendo a margem do título"). O cartão também cola nas bordas do painel, sem cantos, com só uma linha
      entre ele e o editor (à esquerda no desktop, em cima no celular); os cantos de fora são os do painel (Victor:
      "remover esse padding do modal inteiro e o border radius do container com o calendário"). Cada dia aberto diz só quantas sessões tem ("16 sessões"), sem o horário
      da primeira (Victor: "só coloque o texto de quantidade de sessões dentro dos dias"; eram até dois eventos do DS,
      `CalendarMonthViewEvent`, e "+N"). Dia fechado diz "Fechado". Hoje e o dia escolhido usam os estados da célula do
      DS (o azul de hoje e o contorno do escolhido saíram). Calendário abaixo de 36rem (o celular): só o número e um
      ponto por sessão, até três.
    - **Dias do mês vizinho**: os de janeiro que aparecem em dezembro (e os de dezembro em janeiro) valem como os do
      mês: dentro do período, com as sessões, e dá para escolher sem trocar de mês (Victor: "eu devo conseguir
      selecionar dias de janeiro em dezembro").
    - **Cores dos dias**: o bloqueado (fora do período) tem o fundo mais escuro (`bg-primary_alt`, que escurece nos dois
      temas; o do DS clareava no escuro) e o número apagado. O dia com sessões, que se escolhe, tem um
      fundo azul claro (azul a 10%, como as sessões da gaveta), com o número, os eventos e os pontos em azul, como na
      direção C mostrada antes. O dia fechado fica no fundo do calendário. A data fora da regra é o ponto amarelo no canto do dia, com a legenda à direita do nome do mês. Sempre seis
      semanas, para a grade não mudar de altura. As setas ficam ao lado do nome do mês, sem o total do mês embaixo
      (Victor: "remova o 32 sessões").
    - **Ajustes no componente do DS, por fora dele**: a célula ganha papel de botão, foco e Enter ou espaço; o botão
      "Add event" que ela mostra no hover fica escondido; os textos de 12 px sobem para 14 px.
    - **A gaveta do dia**: clicar num dia abre uma gaveta que sobe da borda de baixo do calendário e fica por cima das
      últimas linhas dele, sem escurecer nem desfocar nada e sem travar o editor, com uma linha em cima. Nela, a data,
      quantas sessões (ou "Fechado", "Fora do período"), as sessões uma ao lado da outra, quebrando a linha (Victor: "no
      lugar dessa listona, as sessões ficam uma do lado da outra"), cada uma com o horário exato e a lixeira, e o
      "Mudar este dia" ou o "Voltar ao padrão". Fecha no X ou no Esc, que não fecha o painel, e o foco volta ao dia;
      trocar para um mês em que o dia não aparece também fecha. Com ela aberta, outro dia troca o conteúdo. O dia
      escolhido numa das últimas linhas fica embaixo dela; o título diz qual é.
    - **"Mudar este dia" põe o foco na linha da data**, marcada, e não mais no primeiro horário, que abria a lista de
      horas por cima de tudo (Victor: "o focus é só na hora inicial"). Tab entra nos campos dela. Vale também no evento
      recorrente.
    - **Movimento**: o mês novo entra deslizando pelo lado da seta, a gaveta sobe de baixo e o conteúdo troca com um fade
      curto. Com movimento reduzido, só o fade.
    - A versão anterior (o dia embaixo da grade) fica no código, fora de uso (`PreviaDoMesEmBaixo`). O resumo do cartão
      "Quando" continua com a grade antiga (`MesDoResumo`). _(evento-recorrente/components/painel-de-horarios.tsx)_

### Mais de 8 dias: o painel do calendário com os mesmos sete dias (28/12/2026, EVT-241)

- **EVT-241** **O "Ver no calendário" edita com os mesmos sete dias do cartão** (pedido do Victor: "replica isso no
  calendário, com as mesmas opções"): à esquerda do mês, `HorariosDaSemana` no lugar do editor do evento recorrente,
  com Fechar, Adicionar horário, Abrir, Setores, o tirar com borda, as animações (EVT-238 a EVT-240) e as datas fora da
  regra.
    - **Datas fora da regra também na criação**, no painel: saem o `semDatasEspeciais={!editando}` e, com ele, a trava do
      "Mudar este dia" e do tirar uma sessão no mês. O dia escolhido no mês marca a data dele na lista (`diaEmFoco`).
    - **Setores de dentro do painel**: a gaveta dos setores abre por cima dele (z-50, como o painel), e o Esc fecha só
      a gaveta.
    - A coluna da esquerda tem 38rem no desktop: a semana mede a si mesma (`@container`) e não dá largura à coluna.
    - O evento recorrente continua com o editor dele: o painel recebe o editor por `editor` e, sem ele, usa o
      `CampoRecorrencia`. _(evento-recorrente/components/painel-de-horarios.tsx, pages/CriarEvento.tsx)_

### Mais de 8 dias: cada clique anima a troca (28/12/2026, EVT-240)

- **EVT-240** **Todo botão dos dias e das datas anima o que muda** (pedido do Victor: "Anime a transição de cada botão
  clicado"), em 200 ms com a curva de `useTransicao`; com prefers-reduced-motion, só um fade curto.
    - **Fechar e Abrir:** os campos e o "Fechado" trocam, um encolhendo enquanto o outro cresce, e as ações trocam no
      lugar (fade com leve escala). O nome do dia muda de cor junto. O foco vai para o botão que entra: o "Abrir" depois
      de fechar e o primeiro campo depois de abrir.
    - **Adicionar e tirar horário:** a linha cresce ou encolhe e o resto desliza, sem o pulo de 8 px do vão da lista.
      A correção é em `HorariosDoDia` (evento-recorrente), e vale também para o editor do evento recorrente.
    - **"Termina no dia seguinte." e o erro:** aparecem e somem deslizando. O ponto de bloqueio do Setores cresce.
    - **O tirar do segundo horário em diante** ganha borda e fica na coluna das ações, embaixo do fechar, como no painel
      do calendário (`tirarNaColunaDasAcoes`). No celular, ao lado dos campos. Faltou em EVT-239.
    - Datas: entrar (Adicionar data) e sair (lixeira) já animavam desde EVT-237.

### Mais de 8 dias: as ações com borda, como no calendário (28/12/2026, EVT-239)

- **EVT-239** **As ações dos dias e das datas usam o botão com borda do painel "Ver no calendário"** (pedido do Victor:
  "veja o botão que usamos no calendário e passe para essa visão, além de usar botões melhores para adicionar horário,
  abrir uma data que foi fechada e alterar o mapa"). Troca as ações sem borda de EVT-238.
    - **Adicionar horário:** o relógio com + (`ClockPlus`), não o + solto, que servia também para abrir.
    - **Abrir o dia ou a data fechada:** botão escrito "Abrir", da largura do fechar e do adicionar juntos, para a ação
      seguinte (Setores ou lixeira) ficar na mesma coluna das outras linhas.
    - **Mapa:** botão escrito "Setores", com o ícone do mapa e o ponto no canto quando o dia tem bloqueio. Abre os setores
      daquele dia. No dia fechado ele não aparece, e o lugar dele fica guardado para as linhas não mudarem de largura.
    - Ordem: fechar, adicionar horário, Setores (dias) ou lixeira (datas). _(components/horarios-da-semana.tsx
      `BotaoDeAbrir`, `BotaoDosSetores`)_

### Mais de 8 dias: os sete dias na vertical, com menos tinta (28/12/2026, EVT-238)

- **EVT-238** **Os sete dias voltam a ser uma linha cada, de domingo a sábado, e o + de cada linha só adiciona outro
  horário naquele dia** (pedido do Victor, sobre os dias agrupados de EVT-237: "a ideia é boa, só esses adicionar
  horários no mesmo dia e outro dia que confundem, por isso era vertical com os nomes dos dias da semana"; das duas
  direções mostradas, "Segue com a 2: os sete dias sempre, com menos tinta").
    - **Cada linha:** o nome do dia, os horários e as ações logo depois deles (24 px entre o nome e os campos desde
      28/12/2026, pedido do Victor; era a coluna de 80 px), sem borda (com borda desde EVT-239): + (outro horário no dia, ou
      abrir o dia fechado com o horário do primeiro aberto), fechar e, com mapa de assentos, o mapa do dia. Dia fechado:
      a caixa "Fechado" no lugar dos campos e o nome apagado. Sai o copiar para os outros dias. Sem a contagem de
      sessões; só "Termina no dia seguinte." quando o horário passa da meia-noite. _(components/horarios-da-semana.tsx
      `HorariosDaSemana`)_
    - **Datas fora da regra com as mesmas ações** (+, fechar, lixeira), no lugar do "+ Adicionar horário" escrito embaixo
      dos campos. O nome dos dias e o das datas têm a mesma largura (5rem), e os horários das duas seções ficam na mesma
      coluna. O resto das datas segue EVT-237.
    - No celular, o nome e as ações em cima e os horários embaixo; o dia fechado guarda o lugar das ações que não tem,
      para o + ficar na mesma coluna. O mapa abre um dia por vez (`onMapaDosDias([dia])`), como antes de EVT-237.
    - Os dias agrupados ficam fora de uso em components/semana-agrupada.tsx, e o uso, comentado no Criar evento.

### Mais de 8 dias: os dias agrupados pelo horário e as datas fora da regra (28/12/2026, EVT-237)

- **EVT-237** _(os grupos saíram em EVT-238; as datas fora da regra ficam)_ **Os dias com o mesmo horário ficam numa linha só, e as datas que fogem da regra têm a sua seção**
  (pedido do Victor: "Esse layout para várias sessões pode ser otimizado, pesquise referências para melhorar a
  experiência de configurar e também adicionar datas que fogem a regra geral"; das três direções mostradas, "Seguir com
  a A"). Referências: as horas de trabalho do Google Agenda (dias marcados e um horário), os "date overrides" do Cal.com,
  as "date-specific hours" do Calendly e o "Override hours for specific days" do Acuity.
    - **Horários de funcionamento por grupo.** Cada linha é um horário com as bolinhas dos dias, de domingo a sábado
      (D S T Q Q S S, com o nome inteiro para o leitor de tela), na pílula da ficha (`classeDaPilula`). A semana herdada
      do Início abre numa linha só, com os sete dias. Marcar um dia num horário tira o dia de onde ele estava; desmarcar
      fecha o dia, e embaixo aparece "Fechado no sábado." "+ Outro horário para alguns dias" abre uma linha sem dias e
      com o horário da última. A lixeira (com mais de um horário) devolve os dias à primeira linha que sobra, em vez de
      fechá-los. Sem a contagem de sessões embaixo dos horários ("16 sessões, a última às 17:30.", pedido do Victor: "Essa mensagem
      [...] pode tirar"); fica só o "Termina no dia seguinte." quando o horário passa da meia-noite.
      Antes era uma linha por dia da semana, com fechar, adicionar e copiar com borda em cada uma (o `CampoRecorrencia`,
      comentado no Criar evento). _(components/semana-agrupada.tsx `SemanaAgrupada`)_
    - **Os grupos não se juntam no meio da digitação.** Ficam guardados no componente; só se refazem pela semana quando
      ela muda por fora (a troca de sessões para recorrente, o painel do calendário). Dois horários iguais continuam em
      duas linhas até a próxima vez que o cadastro abrir.
    - **Datas fora da regra.** "+ Adicionar data" abre o mesmo calendário de "Adicionar outro dia" (EVT-235), só com os
      dias do intervalo e os já escolhidos marcados. A data chega com o horário do dia da semana dela (ou o da primeira
      linha, se o dia é fechado) e o foco no primeiro campo. Cada linha: "Qui, 31 Dez", os horários, "+ Adicionar
      horário", fechar e lixeira; fechada, a caixa "Fechado" no lugar dos campos e o "+ Adicionar horário" para abrir.
      É o modelo das datas especiais (REC-13), que estavam fora da criação desde 21/12/2026 ("nesse primeiro momento").
    - **Ações sem borda, logo depois dos horários** (o "buraquinho" da Jana, 22/12/2026), como a lixeira da lista de até
      8 dias. No celular, as bolinhas em cima, os horários embaixo e as ações na linha do "Adicionar horário"; a troca é
      pela largura do Quando (`@container`, 42rem), não pela da tela.
    - **O mapa por horário.** Com mapa de assentos, o mapa da linha abre os setores dos dias dela de uma vez ("Setores dos
      dias"), começa com o bloqueio do primeiro dia e grava o mesmo bloqueio em todos. Era um dia por vez. _(pages/
      CriarEvento.tsx `mapaDoDia`, agora uma lista de dias)_

### A lista nasce com a primeira sessão (28/12/2026, EVT-236)

- **EVT-236** **Até 8 dias, a lista só aparece com a primeira sessão já criada** (pedido do Victor: "quando eu adicionar
  um intervalo até 8 dias, a primeira sessão já vem criada com a data e horário inicial").
    - A lista espera o Início inteiro (data e hora) e a data do Fim. Antes bastavam as duas datas, e quem escolhia as
      datas antes da hora via o dia do início sem sessão, com só "+ Adicionar horário". _(pages/CriarEvento.tsx, o
      `visivel` do `Surgir` da lista)_
    - Voltar de mais de 8 dias para 8 ou menos também refaz a lista: a sessão do início anda com ele, a que ficou fora do
      intervalo sai e, sem nenhuma, a primeira nasce no início. Antes a volta mantinha as sessões de antes da troca, sem
      olhar o intervalo novo. _(pages/CriarEvento.tsx `sessoesDoIntervalo`, usado pelo campo de datas e pela volta)_

### Os dias do evento sem o "Dividir em sessões" (28/12/2026, EVT-235)

- **EVT-235** **Escolhido o intervalo, a lista de dias aparece sozinha** (pedido do Victor, com quatro prints na
  ordem "default", "intervalo selecionado", "selecionando sessão" e "sessão adicionada": "Mantém o botão para
  adicionar horário dos portões, tire o dividir em sessões, mantenha as diferentes configurações de sessões, para
  menos de 9 sessões (igual os prints) e mais de 9 sessões").
    - **Sem o checkbox "Dividir em sessões"** (EVT-219). Vazio, o Quando tem só o Início e o Fim, com a data e a
      hora, e o "+ Adicionar horário dos portões" embaixo. Com a data do início e a do fim escritas (e a hora do início,
      desde EVT-236), a lista desliza
      para baixo dos portões, na largura toda do Quando, sem o recuo de antes. O checkbox fica comentado no código
      (`DividirEmSessoes`), e o `alternarSessoes`, sem uso. _(pages/CriarEvento.tsx)_
    - **Até 8 dias entre o início e o fim, a lista só com os dias que têm sessão** ("intervalo selecionado"). Ela nasce
      com o dia do início e uma sessão na hora de começar ("Qui, 31 Dez", 00:30); a sessão acompanha a hora do Início
      enquanto for a única e estiver nela, mesmo passando por um Início sem hora durante a edição. Cada sessão é o
      campo de hora com o X dentro, depois de uma linha; "+ Adicionar horário" fica por extenso em toda linha (antes,
      só o "+" quando o dia já tinha horário); a lixeira no fim da linha tira o dia e os horários dele (desde EVT-246, só com dois dias ou mais). Dia sem horário
      fica com a data apagada ("Qua, 6 Jan"). Tirar o último horário pelo X deixa a linha; quem tira o dia é a
      lixeira. Antes, todo dia do intervalo era uma linha (`CronogramaComTodosOsDias`, fora de uso).
      _(components/cronograma-de-sessoes.tsx `CronogramaDeSessoes`, `LinhaDoDia`;
      ../components/campos-de-data-e-hora.tsx `SeletorDeHora acaoNoFim`)_
    - **"+ Adicionar outro dia" abre o calendário do DS** ("selecionando sessão"), acima do botão e embaixo quando
      não cabe, só com os dias do intervalo; os que já estão na lista ficam marcados com o ponto e indisponíveis. É a
      caixa do calendário do campo de data, sem a data digitada e o "Hoje". O dia escolhido entra deslizando ("sessão
      adicionada"), e o foco vai para o "Adicionar horário" dele. Sem dia livre no intervalo, o botão some; sem
      nenhum dia na lista, ele diz "Adicionar dia". _(components/cronograma-de-sessoes.tsx `AdicionarOutroDia`)_
    - **Mais de 8 dias, no show ou festa, os horários por dia da semana**, como antes com o checkbox marcado (a regra
      de REC-10 a REC-13, `LIMITE_DO_CRONOGRAMA`): a troca acontece quando a data do fim passa de 8 dias. A semana abre
      com a hora do Início e a do Fim; como a troca vem quase sempre antes da hora do fim, sem ela a semana fecha 4 h
      depois do início, a sugestão do Fim (22:00 às 02:00, "Termina no dia seguinte."). Na troca o campo de datas é
      outro, e o foco volta para a data do fim. Futebol e esportivo seguem com a lista em qualquer duração.
      "Menos de 9 sessões" do pedido foi lido como os 8 dias que já separavam as duas configurações.
    - **A sessão única no início vale como o horário só de antes** (`umHorarioSo`): na validação (o Início e o Fim
      com hora são cobrados), na prévia, no contexto da descrição e no que se grava, o evento de uma sessão continua
      sendo do início ao fim de cima. Todo evento nasce em sessões (`formato: "sessoes"`), e a edição abre o evento de
      um horário com essa sessão, sem marcar alteração. Rascunho com o formato antigo entra em sessões sozinho.

### A prévia com a página da main e o line-up sempre (22/12/2026, EVT-233)

- **EVT-233** **A prévia mostra a página de evento da main do site, com a capa e as Regras de entrada** (pedidos do
  Victor: "melhorar o preview, tira a engrenagem e usar o layout da main do https://github.com/ingresse/awa-discovery-web,
  herdando o banner/capa que foi subida para o evento"; "até as informações novas de entrada e afins devem aparecer na
  página de detalhes do evento, no bloco de informações gerais").
    - **O que abre**: o mesmo modal "Prévia da página" (EVT-224), agora com a página de evento da main do
      awa-discovery-web (main em 9e3da19, `src/features/event/event-page`) portada para o protótipo, no lugar do quadro
      do novo site (`/novo-site/Evento.dc.html`, que tinha a engrenagem de ajustes). Mesma ordem e mesmo desenho:
      cabeçalho do site, faixa escura com título, Quando e Onde, cartão de compra fixo à direita com a capa 3:4,
      "Escolher ingressos" e "Chamar a galera", "Datas e horários" (com duas sessões ou mais, sete dias por vez),
      "Sobre o evento", "Ingressos" (contagem do Decreto 13.108), "Local · como chegar" com o mapa, "O que rola" e o
      rodapé. A faixa preta com o nome desce ao rolar, e abaixo de 1024 px a barra de compra fica presa embaixo.
    - **A capa é a do cadastro**: o recorte 3:4 do banner (`exportarRecorte`) vai para o herói e para o cartão de compra.
      Sem banner, o lugar dela fica cinza.
    - **Regras de entrada em "Informações gerais"**: depois de Classificação (com a caixa da ClassInd e a frase dos
      menores), Horários e Meia-entrada, uma linha para cada resposta do "Antes de ir": portões, limite, documento, itens
      proibidos e contato (`itensDaPagina`). Frase longa ocupa a linha inteira.
    - **A Classificação abre o quadro** (pedido do Victor no mesmo dia: "coloque a classificação antes dos horários"); na
      main, os Horários vêm primeiro. Ela ocupa a linha inteira, como os Horários, para não deixar meia linha vazia.
    - **Computador e Celular**: o Computador é desenhado a 1280 px e reduzido para caber no quadro (num notebook o quadro
      tem uns 900 px, e o desenho de computador do site só começa em 1024); o Celular tem 390 px. O desenho muda pela
      largura do quadro (container queries), não pela da janela. As cores da página são as do site e não mudam com o
      tema do Backstage.
    - **Sem rascunho gravado**: a prévia é desenhada direto do formulário, sem passar pelo `localStorage`
      (`gravarPreviaDoEvento` fica comentado). Cada abertura é um retrato novo. Botões e links da página não levam a
      lugar nenhum, menos o "Ver próximas datas". _(components/pagina-do-evento.tsx, components/previa-da-pagina.tsx,
      pages/CriarEvento.tsx `abrirPrevia`, public/backstage/site/)_
- **EVT-234** **A descrição gerada sempre traz o line-up, no formato do cartaz** (pedidos do Victor: "Para gerar a
  descrição, se possível, inclua sempre a lineup"; "Só melhore o prompt de lineup", sobre um festival de quatro dias em
  que o texto repetiu "Dia 1:" na frente de cada um dos 70 nomes).
    - **Sempre que der para saber quem se apresenta**: atrações do cartaz, dos dados ou do nome do evento ("Show do
      Fulano", "Turnê X de Fulano"). Com uma atração só, o bloco existe do mesmo jeito. Sem nenhuma, não há bloco, e
      nunca se inventa uma.
    - **Todos os nomes, na ordem do cartaz**: é por eles que as pessoas buscam o evento.
    - **O formato segue o cartaz**: uma noite com horários vira uma lista com a hora em negrito ("**20:00**: Banda
      Coral do Mangue"); um festival dividido por dia ou palco vira um item por dia, com a data no lugar do "Dia 1"
      quando os dados a têm, e os nomes juntos, separados por vírgula ("**05/06**: Banda Coral do Mangue, DJ Lua Nova,
      ..."); sem horário nem grupo, até 12 nomes numa lista, mais que isso num parágrafo.
    - **As Regras de entrada saem do texto**: com elas no "Informações gerais" da página (EVT-233), a descrição não faz
      mais o bloco "Regras de entrada"; elas aparecem só como respostas das perguntas frequentes.
    - **O texto fala do evento, nunca das fontes** (Victor, sobre um texto que saiu com "O festival tem a marca Zurich
      como parceira no cartaz.": "não posso falar isso assim para quem vai ler"; "posso falar que tem patrocinador,
      apoiador e afins, não posso falar o 'no cartaz'"). Nada de "no cartaz", "na imagem", "segundo as informações".
      Patrocínio, apoio e realização entram numa frase só, no fim do texto, com o nome de cada marca ("Com patrocínio
      do Banco X e da Cerveja Y, e apoio da Rádio Z."). Palco com nome de marca fica com o nome no line-up. Vale também
      para o aprimorar. ~~Patrocínio fora do texto~~ foi tentado antes, no mesmo dia, e trocado pela frase.
    - Testado no mesmo dia: o cartaz de uma noite com três atrações e uma convidada (lista com horários), um evento com
      uma atração só (bloco com um item), um festival de quatro dias com seis nomes por dia (quatro itens, um por data)
      e um festival com dois palcos, patrocínio, apoio e realização (um item por palco e a frase das marcas no fim, sem
      falar do cartaz). _(ia-local/descricao-do-evento.ts `REGRAS_DE_GERAR`, `promptDaDescricao`)_

### Prévia da página e descrição em duas ações (21/12/2026, EVT-224 a EVT-226)

- **EVT-224** **Prévia da página do evento** (pedido do Victor: "o cadastro tem que ter um botão de preview, um olho ao
  lado do link ou outro lugar, para o usuário ver como fica a página do evento dele no site").
    - **Onde**: o olho ("Ver a página do evento", `ButtonUtility` com `Eye`) mora na barra do link, em cima do banner,
      antes do Copiar. A barra aparece quando há nome e categoria (CEV-07), e o olho vai junto: é a página que aquele
      link vai mostrar. O esportivo, que ainda não tem link, fica sem prévia (ver Em aberto).
    - **O que abre** (o quadro do novo site saiu em 22/12/2026, ver EVT-233): um modal quase da tela inteira, "Prévia da página" ("Assim o evento aparece no site, com o que
      você preencheu até agora."), com ~~a **página de verdade do novo site** (`/novo-site/Evento.dc.html?ev=previa`)~~
      num quadro, e não um desenho dela: o que a pessoa vê é o que o comprador vai ver. **Computador** e **Celular**
      (grupo de botões do DS) trocam a largura do quadro (inteira ou 390 px, deslizando); no celular do produtor o
      quadro já tem a largura do celular, e a troca não aparece. Enquanto carrega, o indicador do DS ("Montando a
      página…"). Fecha no X, no Esc ou fora.
    - ~~**Como**~~ (até 22/12/2026; desde EVT-233 a página é desenhada direto do formulário): o formulário vira um evento em rascunho, como o criar faria (`montarEvento`), mas não é gravado no
      banco: vai para `localStorage['plataforma:previa:v1']` com o id `previa` (`gravarPreviaDoEvento`, sem espaço tenta
      de novo sem a capa). A ponte do site (`public/novo-site/ponte-backstage.js`, `comPrevia`) o põe no banco dela por
      cima do que houver; em rascunho, ele não entra no catálogo. Sem ingressos, a página diz **Venda ainda não
      aberta**, e não "Esgotado". Sem data, a página fica sem o "Quando", em vez de mostrar hoje. Tolera o formulário
      pela metade. Cada vez que abre é um retrato novo. _(components/previa-da-pagina.tsx, components/campo-banner.tsx
      `onPrevia`, data/eventos.ts `gravarPreviaDoEvento`, pages/CriarEvento.tsx `abrirPrevia`)_
    - **O site lê mais do cadastro** (visto na prévia: o "Informações gerais" mostrava o modelo do site, "16 anos",
      "Portões às 12h", para qualquer evento sem data, porque a hora quebrava e o resto não era trocado). Na ponte, a
      hora sem data não quebra; **Horários** junta o horário de abertura, o início, o fim e o horário de fechamento, e
      some sem nenhum; **Classificação** usa os menores do "Antes de ir" ("Menores de 16 entram com responsável.");
      **Entrada** soma o documento ("Documento oficial com foto, no nome de quem está no ingresso."). Os títulos da
      descrição (as perguntas frequentes) ficam em negrito no "Sobre o evento". Vale para todo evento do Backstage no
      site, não só para a prévia. _(public/novo-site/ponte-backstage.js `sobreMvp`, `bffEvento` `antesDeIr`)_
- **EVT-225** **Descrição em duas ações: gerar com a IA ou escrever** (pedido do Victor: "melhorar a descrição para ter
  duas ações, uma onde gera automaticamente com as melhores práticas para o evento ser recomendado por IAs e tirar
  dúvidas dos clientes e outro para o proprio usuário escrever"). **Reabre EVT-204** ("a ferramenta não escreve
  descrição do nada", reunião de 16/12 com a Viviane) e fecha o Em aberto entre a direção de 14/12 e a reunião: as duas
  ficam, e quem escolhe é o produtor.
    - ~~**Sem texto, a escolha no lugar da caixa**~~ (por cima da caixa desde 22/12/2026, ver EVT-228): dois cartões lado a lado, do mesmo tamanho (empilhados no celular),
      **Gerar com a IA** ("Com o que você preencheu, no formato que as IAs recomendam e com as dúvidas de quem compra
      respondidas.", com o símbolo da Ingresse no sólido da marca, como o aprimorar) e **Escrever eu mesmo** ("Do seu
      jeito, do zero. Depois, se quiser, a IA aprimora o seu texto.", com o lápis). Escolhido um, a caixa do editor
      entra deslizando no lugar. O escrever leva o cursor para o editor, com o modelo em cinza de EVT-204. Com texto
      (a edição, por exemplo), o editor aparece direto. _(components/escolha-da-descricao.tsx)_
    - **Gerar precisa de nome e local**: sem eles o cartão fica desabilitado e embaixo diz "Preencha o nome e o local do
      evento para gerar.". Sem o assunto, o texto seria sobre nada, ou inventaria.
    - **Gerar**: as etapas de EVT-190 por cima do editor, com as do gerar ("Lendo o que você preencheu…", a da imagem
      com banner, "Lendo o local e a data do evento…", "Destacando diferenciais do evento…", "Escrevendo a descrição…",
      "Respondendo as dúvidas de quem compra…", "Otimizando para IA e buscadores…"), e o texto entra revelado. O pedido
      vai à ponte do Claude com `modo: "gerar"`: o prompt de 14/12, palavra por palavra, mais as regras de gerar
      (`REGRAS_DE_GERAR`): a abertura numa frase que se entende sozinha (o que é, quem, a casa e a cidade), fato
      concreto no lugar de adjetivo, e no fim **Perguntas frequentes** (`<h2>`), com cada pergunta em `<h3>` como alguém
      perguntaria a um assistente e a resposta repetindo o assunto, para a IA poder citar só ela. Só pergunta o que os
      dados respondem; com menos de duas, sem o bloco. Os dados agora levam as respostas do "Antes de ir" (`antes_de_ir`)
      e a meia-entrada; o aprimorar também recebe esses dados. A resposta classifica como no aprimorar (EVT-189).
    - **Sem a IA, o gerar não falha**: sem ponte (Vercel), com erro ou demora, o texto sai só dos campos
      (`montarDescricaoGerada`): a abertura ("**Nome** acontece em Local, Cidade. Para quem gosta de pagode e samba.
      Tem open bar.") e as perguntas frequentes da idade, dos portões, do fechamento, do documento, dos itens
      proibidos, da meia-entrada e do contato, sem adjetivo e sem fato que a pessoa não disse. Embaixo da caixa: "A IA
      não respondeu agora. O texto saiu só do que você preencheu.". O aprimorar segue como em EVT-204: sem a IA, nada
      entra. _(data/descricao-gerada.ts)_
    - **O botão do rodapé da caixa** segue o texto: vazio, **Gerar descrição** (desabilitado sem nome e local, com a
      frase embaixo); texto gerado e ainda não mexido, **Gerar de novo**, com **Desfazer** ao lado, que volta para a
      escolha; texto dela, **Aprimorar descrição**, e depois **Aprimorar de novo** com "Voltar ao que escrevi" (EVT-204).
      Mexer no texto gerado o torna dela. _(pages/CriarEvento.tsx `escreverComIa`, `escolhaDaDescricao`, `modoDoTexto`;
      ia-local/descricao-do-evento.ts, ia-local/plugin.ts, data/descricao-do-modelo.ts)_
- **EVT-226** **A descrição vem depois do "Antes de ir"** (pedido do Victor: "Vendo os campos no cadastro, a descrição
  deveria vir depois do antes de ir"). Saiu da última linha do "Sobre o evento" e virou uma seção própria,
  **Descrição**, entre o "Antes de ir" e a "Venda": quem chega nela já respondeu o que o gerar usa nas perguntas
  frequentes. A linha antiga fica comentada. _(pages/CriarEvento.tsx)_

### Pílulas mais leves (21/12/2026, EVT-227)

- **EVT-227** **"Sobre o evento" e "Antes de ir" com menos tinta e os mesmos toques** (pedido do Victor: "No sobre o
  evento e antes de ir, estou sentindo algo com muito botão, como um painel de um airbus, eu queria algo como painel de
  um foguete da space-x ou apple, com uma cara essêncial"). Das três direções mostradas (palavras soltas, segmentado da
  Apple, pílulas mais leves), ele escolheu **Pílulas mais leves**.
    - **A pílula**: sem borda e sem ícone, 32 px de altura, cantos redondos, `text-sm` médio e 6 px entre elas. A de
      fora é só o fundo cinza (`bg-tertiary`, `bg-secondary` no escuro); a escolhida, a sólida de marca (BKS-123). Só
      na categoria a segunda escolhida fica a 80%, porque a primeira é a principal; nas outras perguntas todas as
      escolhidas têm o mesmo tom (pedido do Victor: "Só na categoria que tem diferença entre a primeira e as outra
      pílulas selecionadas, nas outras o fundo branco continua"; `PilulasDeVarias comPrincipal`). As sazonais (Carnaval, Réveillon, Festa junina) guardam o ícone e o texto mais forte,
      no lugar do contorno de marca. Com erro, o contorno vermelho volta. Antes: 40 px, cantos de 8 px, contorno em
      todas, negrito e o ícone de toda opção. Vale para a categoria, os menores, o documento e os itens proibidos.
      _(components/escolhas-da-ficha.tsx `classeDaPilula`)_
    - **A idade**: as caixas de fora perderam o contorno, e o espaço entre elas é de 6 px.
    - ~~**Gênero e o que o público vai viver**: a caixa de busca, que ocupava a linha inteira acima dos atalhos, virou o
      link **Buscar** no fim da fileira, que abre o campo embaixo e fecha ao sair dele sem nada escrito. A fileira é a
      resposta: um toque acende a pílula no lugar e outro apaga; o que vem da busca ou da leitura automática entra aceso
      no fim. Os "+" dos atalhos saíram.~~ A caixa voltou no dia seguinte (EVT-228). _(pages/CriarEvento.tsx
      `CampoDeTags`, `BUSCA_ATRAS_DO_LINK`)_
    - **Tentado e descartado no mesmo dia**: um painel de linhas no jeito dos painéis de propriedades da Apple, com o
      rótulo à esquerda, a resposta à direita e as opções num popover. Victor: "Porra, pegou as piores referências e
      aplicou, está uma merda, muito ruim"; "adicionou passo a mais, clique a mais". Escolha à vista continua sendo a
      regra desta tela: limpar é tirar tinta, não esconder opção.

### Conversa do Victor com a Jana (22/12/2026, EVT-232)

Transcrição: "Jana e Victor", 22/12/2026, 10:32 (Google Docs). Os pontos que viraram ajuste:

- **EVT-232** **Menos opção que ninguém pediu, os itens proibidos em pílulas e a semana que diz as sessões.**
    - **Sem o "Compartilhar reservas de assentos entre sessões"** (Jana: "esse checkbox ficou meio estranho e apagadinho,
      parecendo uma legenda"; "eu não vejo motivo para isso"; Victor: "eu poderia até tirar esse checkbox e se alguém
      pedir nós voltamos com ele"). O padrão já é um mapa por sessão, e o mapa de cada dia continua no cronograma e na
      semana. A opção fica no código atrás de `COMPARTILHAR_RESERVAS = false`. _(pages/CriarEvento.tsx
      `reservasEntreSessoes`)_
    - **Itens proibidos: "Adicionar item" no lugar do "Outros"** (Jana: "esse botão de outros, eu faria como se fosse um
      botão adicionar ou criar outros itens; conforme a pessoa iria digitando, iria criando balõezinhos"). No fim da fila
      das pílulas, "+ Adicionar item" vira um campo em pílula com o ✓ e o X ao lado, os dois sem borda (pedidos do Victor
      no mesmo dia: "falta um botão para cancelar adição e outro para confirmar, sem isso não fica intuitivo"; "o check
      tem borda e X não, tire a borda do check"). O ✓ cria e fecha; o X e o Esc fecham sem criar; Enter e vírgula criam
      e deixam o campo aberto para o próximo; sair do campo cria o que ficou escrito. Cada item vira uma pílula marcada
      com o X que tira, com a primeira letra maiúscula; o que já é uma opção da lista ("latas") marca a opção, e o
      repetido não entra de novo. Grava como antes, na opção `outros` com os itens separados por vírgula, e a página
      e a IA leem cada um como item da lista ("Latas, Caixa de som e Fogos."). Era a pílula "Outros", que abria o campo
      "Outros itens proibidos" embaixo (EVT-228). _(components/antes-de-ir.tsx `ItensCriados`, data/antes-de-ir.ts
      `itensProprios`, components/escolhas-da-ficha.tsx `PilulasDeVarias depois`)_
    - **Os botões de cada dia da semana com borda e colados nos campos** (evento de mais de 8 dias; Jana: "não tem como
      colocar ele naquele estilo do que tem a bordinha"; "vê esse espaçamento entre eles e os campos, um buraquinho").
      Fechar, adicionar, copiar e mapa são o utilitário secundário do DS, da altura dos campos (36 px), 8 px entre eles e
      12 px depois do último campo. O tirar do segundo horário em diante fica embaixo do primeiro botão, na coluna das
      ações; antes cada linha guardava o lugar dele ao lado dos campos (52 px de vão). No celular, como antes. O dia com
      bloqueio no mapa segue com o ponto no canto. _(evento-recorrente/components/campo-recorrencia.tsx `AcoesDoDia`,
      `HorariosDoDia tirarNaColunaDasAcoes`; ver REC-10)_
    - **Cada dia diz em que horas as sessões começam**, quando a duração corta os horários (Victor: "ele não criou uma
      coisa que eu esperava, eu teria que colocar o fim de tudo isso às 23 horas"; "como comunicar aqui que eu tenho que
      falar o horário final, para as sessões caberem nesse intervalo"). Das 17:00 às 20:00 em sessões de 3 h, a linha diz
      "Uma sessão, às 17:00."; das 17:00 às 23:00, "Sessões às 17:00 e 20:00."; com mais de três, "8 sessões, a última às
      17:00.". No horário inteiro não aparece: cada horário já é uma sessão. Só no Criar evento, onde a prévia do mês não
      fica ao lado. _(campo-recorrencia.tsx `sessoesNoDia`, `sessoesEmCadaDia`)_
    - **"Ver no calendário" sem moldura** (Jana: "tá meio tortinho"; "quando passa o mouse você vê que o botão tá
      alinhado, mas sem hover ele parece tortinho"). O ícone fica na coluna dos ícones das seções, como o "Adicionar
      mapa do lugar". Era o botão terciário, cujo fundo só aparece no hover. _(pages/CriarEvento.tsx `repeticaoDaAgenda`)_
    - **A descrição gerada traz o line-up e lê tudo** (Victor: "ele só não colocou lineup aqui"; "ler tudo, colocar
      lineup"). No modo gerar, o prompt pede para ler cada campo e o cartaz inteiro, até o rodapé, e, com atrações no
      cartaz ou nos dados, um bloco "Line-up" com uma atração por item, na ordem do cartaz, com horário ou palco
      ("**20:00**: Banda Coral do Mangue"); ~~com uma atração só, ela vai na abertura~~ (desde EVT-234 o bloco existe
      com uma só, e o festival tem um item por dia). Sem travessão nem símbolo
      separador. Vão também para o modelo os horários de cada sessão (ou da semana, no recorrente), a segunda categoria,
      o limite por pessoa e o lugar marcado. Testado com um cartaz de três atrações e uma convidada: o bloco saiu com as
      quatro, e a pergunta do limite entrou nas frequentes. _(ia-local/descricao-do-evento.ts `REGRAS_DE_GERAR`,
      pages/CriarEvento.tsx `camposDoRascunho`)_
    - **O gerar mais rápido** ("queria que fosse mais rapidinho"). O modelo leva de 7 a 10 s sem cartaz e uns 14 s com
      ele (medido no mesmo dia; o Haiku e o esforço baixo não foram mais rápidos). As etapas somavam 10,5 s e o texto
      pronto esperava a fila acabar; agora somam 6,6 s (7,6 s com banner), com a frase do objetivo nos 2 s do critique,
      e o "Tudo pronto!" do gerar dura 0,6 s. Sem cartaz, o texto entra 1 a 2 s antes. O aprimorar segue com as etapas
      do Backstage (EVT-190). _(pages/CriarEvento.tsx `ETAPAS_DE_GERAR`, `PRONTO_DO_GERAR_MS`)_

### Ajustes da noite de 22/12/2026 (EVT-231)

- **EVT-231** **A descrição com o "ou" do mapa e o mapa do lugar que fecha** (pedidos do Victor, 22/12/2026).
    - **A escolha da descrição é partida ao meio por um "ou"**, como o quadro do mapa do lugar ("queria essa divisão com
      barra vertical e 'ou', tire o fundo do card de ia e borda, e faça a borda ao redor da logo se movimentar"). Os dois
      lados moram direto na caixa do editor, embaixo da barra, sem fundo nem contorno, centrados: o ícone, o título e o
      texto. O da IA se chama "Gerar descrição automática com as melhores práticas" (pedido do Victor; era "Gerar com a
      IA") e leva o símbolo da Ingresse num anel de metal que gira, o único movimento em repouso; o escrever, o
      lápis na caixinha do mapa. A linha fica em pé lado a lado e deitada no celular, onde o escrever mostra só o título.
      Saíram o fundo escuro, a borda de metal em volta do cartão, o halo, o feixe de luz e as brasas (EVT-229 e EVT-230):
      o cartão fica no código como `CartoesDaDescricaoComFundo`, fora de uso. _(components/escolha-da-descricao.tsx
      `CartoesDaDescricao`)_
    - **O mapa do lugar fecha pelo X** no canto de cima à direita, na linha do rótulo ("tenho que conseguir fechar a
      adição de mapa de lugar, pode colocar no canto superior direito"). Fecha o bloco e desfaz o que foi escolhido; com
      imagem enviada, pergunta antes ("Remover mapa?"), como o lixo do quadro. O foco volta ao "Adicionar mapa do lugar".
      Antes, depois de aberto, o bloco só saía removendo a imagem. O bloco desliza dentro de um `Surgir`, que corta o que
      passa da borda: o X tem 4 px de folga em cima e à direita para não perder o topo nem o contorno de foco ("O fechar
      mapa dá uma cortada"). _(pages/CriarEvento.tsx `blocoDoMapa`)_

### Critique da noite de 22/12/2026 (EVT-230)

- **EVT-230** **Os menores marcam a exceção e o cartão da IA para de competir** (critique `ingresse-design-critique` da
  entrega EVT-229, 60/100, "revisar"; Victor: "Corrigir tudo").
    - **Menores: os dois estados com frase própria** (UI-CNF-002, crítico). ~~O checkbox marca o "não entram".~~ O rótulo
      voltou no mesmo dia (pedido do Victor: "troque por 'Menores X anos entram acompanhados. com pai, mãe ou responsável
      legal'"): "Menores de 14 anos entram acompanhados", com "Com pai, mãe ou responsável legal." embaixo. Marcado grava
      `responsavel` e a página diz "Menores de 14 anos só entram com pai, mãe ou responsável legal."; em branco vale
      `padrao: "nao"`, e a página e a IA escrevem "Menores de 14 anos não entram, nem com pai, mãe ou responsável.". O que
      o critique resolveu fica: o branco não é mais só a classificação.
      ~~Era "Menores de 14 anos entram acompanhados":
      desmarcado, a página dizia só "Não recomendado para menores de 14 anos.", que um pai lê como "pode entrar comigo", e
      quem não deixa entrar nem acompanhado não tinha como dizer. Agora o checkbox é "Menores de 14 anos não entram, nem
      acompanhados", com "Sem marcar, entram com pai, mãe ou responsável legal." embaixo. Marcado grava `nao` e a página
      diz "Menores de 14 anos não entram, nem com pai, mãe ou responsável."; em branco vale o padrão da lei (`padrao:
      "responsavel"`), e a página e a IA escrevem "Menores de 14 anos só entram com pai, mãe ou responsável legal.". Os
      dois estados dizem coisas diferentes a quem compra. Um `responsavel` gravado antes aparece desmarcado e dá na mesma
      frase.~~ ~~Continua só de 10 a 16.~~ De 10 a 18 desde a mesma noite (pedido do Victor: "Coloque o checkbox para 18
      anos também"): em 18, em branco, a página diz que não entram, nem acompanhados, o mesmo que o "Proibido para menores
      de 18 anos." de antes; marcado, que entram com responsável. A faixa etária em 18 passa a "Não recomendado para menores
      de 18 anos.", como nas outras idades, para não contradizer quem marca. Só Livre fica sem o checkbox.
      _(data/antes-de-ir.ts `padrao`, `respostaOuPadrao`, `itensDaPagina`, `aplica`; components/antes-de-ir.tsx a faixa;
      pages/CriarEvento.tsx `respostasParaDescricao`)_
    - **O documento sai da linha da idade** (HEU-08): continua logo depois dos menores, mas a 24 px, com o vão das linhas da
      seção. A 12 px, dentro da linha "Idade mínima", com Livre ou 18 ele parecia uma opção de idade. _(pages/CriarEvento.tsx)_
    - **Um movimento só em repouso** (UI-VIS-008, UI-VIS-012): só a borda de metal gira. O anel do orbe e o halo pararam
      (o halo acende no hover), e as brasas formam o desenho uma vez, por 3,2 s contados com o cartão na tela, e param nele.
      Eram quatro laços sem fim, e as brasas iguais às do "a IA está escrevendo" (EVT-190) faziam "toque aqui" e "espere"
      parecerem a mesma coisa. As brasas do aviso das etapas continuam andando, agora só com o canvas na tela.
      _(components/campo-de-brasas.tsx `duracao`, IntersectionObserver)_
    - **Títulos em Text sm Semibold** (UI-VIS-018): eram Text lg, o degrau do título "Descrição", e o "Escrever eu mesmo"
      usava Text md no celular. O cartão já faz a hierarquia.
    - **O escrever é um botão quieto, sem borda** (UI-VIS-019): o fundo é o da caixa e o hover acende. Era um cartão com
      contorno, a terceira borda uma dentro da outra (a da seção e a do editor).
    - **A cor das brasas sai de um token do tema do cartão** (UI-DS-002): `--color-fg-primary`, lido ao lado do canvas. Era
      o primitivo `--color-neutral-100`, porque a sonda lia a cor no `body`, fora do escuro do cartão.
    - **Sem a seta no canto** (HEU-04): a diagonal é a convenção de "abre fora", e o cartão gera ali mesmo.
    - **O nome acessível é o título** (UI-A11Y-002): `aria-labelledby` no título e `aria-describedby` no texto. Antes o
      leitor de tela lia o cartão inteiro como nome.
    - **O porquê de ainda não gerar mora no cartão**: sem nome ou local, "Preencha o nome e o local do evento para gerar."
      entra no lugar do texto do cartão, e não se repete embaixo da caixa enquanto os cartões estão lá. Depois de escolher
      escrever, volta para baixo da caixa, como antes.
    - **Texto mais curto** (UI-TXT-011, UI-TXT-009): "Com o que você preencheu e as dúvidas de quem compra já
      respondidas." Era "Com o que você preencheu, no formato que as IAs recomendam e com as dúvidas de quem compra
      respondidas.", com uma promessa que a tela não prova. A 360 px, sobram 103 px na caixa (eram 31).
    - **A caixa atrás dos cartões fica nítida** (pedido do Victor na mesma noite: "quando tiver os cards, tire o blur e
      esmaecimento"): a barra do editor não desfoca nem esmaece enquanto os cartões estão lá, e continua sem receber
      clique. O modelo cinza some nesse tempo, porque nítido atrás dos cartões só pedaços dele apareciam nas frestas, e
      volta ao escolher escrever. O gerar escrevendo continua recuando a caixa como antes. _(components/descricao-rica.tsx
      `recuar`, no Backstage, com padrão de recuar como sempre; pages/CriarEvento.tsx)_
    - **Sem números soltos** (UI-DS-009): o raio de dentro é `calc(var(--radius-xl) - 1px)`, o símbolo tem só a altura
      (a largura sai da proporção), a borda girando é `w-3/2` e o feixe é `rotate-12`, `right-1/5`.
      _(components/escolha-da-descricao.tsx `CartoesDaDescricao`, pages/CriarEvento.tsx `campoDescricao`)_

### Ajustes da tarde de 22/12/2026 (EVT-229)

- **EVT-229** **As Regras de entrada em checkboxes e o gerar da descrição em cartão** (pedidos do Victor, 22/12/2026).
    - **A ordem das Regras de entrada**: a idade mínima em cima e, logo embaixo dela, os dois checkboxes, "Menores de 14
      anos entram acompanhados" e "Pedir documento com foto na entrada"; depois os itens proibidos e o contato ("aí listamos idade
      mínima, checkbox da idade e checkbox do documento com foto"). Por alguns minutos o documento abriu a seção, antes da
      idade ("pode ser o primeiro checkbox"). _(pages/CriarEvento.tsx)_
    - **Menores em checkbox**: ~~"Menores de 14 anos entram acompanhados", com "Com pai, mãe ou responsável legal." embaixo,
      só de 10 a 16, como antes. Marcado grava `responsavel` e a página diz "Menores de 14 anos só entram com pai, mãe ou
      responsável legal."; desmarcado fica em branco, e a página mostra só a classificação.~~ O checkbox marca o "não
      entram" desde o critique da noite (EVT-230). Some o rótulo "Entrada de menores de 14 anos" ("pode nem ser necessário
      o label"). _(data/antes-de-ir.ts `simOuNao` com rótulo pela idade, components/antes-de-ir.tsx)_
    - **O gerar da descrição é um cartão** ("o botões na descrição quero uma aparência mais de card bem bonito e com
      efeito, levando as pessoas a clicarem na geração automática"). Dois cartões por cima da caixa: o **Gerar com a IA**,
      maior, escuro nos dois temas, com a borda de metal do Remix girando, um orbe com o símbolo da Ingresse, ~~um halo
      que respira, um feixe de luz e as brasas subindo~~ (parados desde EVT-230, menos a borda) um halo, um feixe de luz e
      as brasas; e o **Escrever eu mesmo**, ~~claro e quieto~~ (botão sem borda desde EVT-230), com o lápis. O efeito
      é luz e metal, em monocromático, como a marca do Backstage (BKS-70), e não a cor das referências. Com o mouse em
      cima, o cartão sobe 2 px, o halo acende e o orbe cresce; com movimento reduzido, nada gira nem respira. No celular
      ficam empilhados, e o escrever só com o título. Sem nome ou local o cartão do gerar não fica apagado: o toque leva
      ao campo que falta (o nome, os times no futebol ou o local), e ~~a frase de sempre fica embaixo da caixa~~ a frase
      mora no cartão desde EVT-230.
      _(components/escolha-da-descricao.tsx `CartoesDaDescricao`, components/campo-de-brasas.tsx `cor`,
      pages/CriarEvento.tsx `campoDescricao`)_

### Ajustes de 22/12/2026 (EVT-228)

- **EVT-228** **Textos, a caixa do gênero de volta, o documento em checkbox e a descrição sem troca de bloco** (pedidos
  do Victor, 22/12/2026).
    - ~~**Menores**: o rótulo é "Entrada de menores de 16 anos" (era "Menores de 16 anos").~~ Um checkbox sem rótulo
      desde a tarde do mesmo dia (EVT-229). _(data/antes-de-ir.ts `rotuloNoFormulario`, que segue só no que vai para a IA gerar a descrição)_
    - **Categoria**: "Shows é a categoria principal e vai na URL do evento." (era "é a principal").
    - **Gênero e o que o público vai viver**: a caixa de busca com as escolhidas dentro voltou ("Volte com os inputs em
      gênero musical e em o que o público vai ouvir"), com os atalhos embaixo. Os atalhos ficaram com a pílula leve de
      EVT-227, sem o "+" e sem o contorno; tocar num deles o leva para dentro da caixa, e o próximo do catálogo entra no
      lugar. O link "Buscar" de EVT-227 está desligado. _(pages/CriarEvento.tsx `CampoDeTags`, `BUSCA_ATRAS_DO_LINK`)_
    - **Antes de ir**: sem a frase "Opcional. Vai para a página do evento; o que ficar em branco fica de fora." e sem o
      "Ver na página". A página inteira continua no olho da faixa do link (EVT-224).
    - **A seção se chama "Regras de entrada"** (Victor: "Esse nome 'Antes de ir' também não faz muito sentido"). Com os
      portões no Quando e os menores na idade, sobraram o documento, os itens proibidos e o contato: o que vale na porta
      e a quem perguntar. No código e nos dados o nome continua `antesDeIr` (EVT-223). Na página do evento o bloco segue
      "Informações gerais". _(pages/CriarEvento.tsx)_
    - **A idade mínima abre as Regras de entrada** (Victor: "Isso me faz pensar que a idade deveria ir para a regra de
      entrada e não sobre o evento"), com os menores embaixo dela, como antes. A seção aparece em todo tipo, porque a
      idade vale para todos; as outras perguntas só onde há o Antes de ir (fora do esportivo). Sem a idade, o "Sobre o
      evento" fica só no show (categoria, gênero e o que o público vai viver): no futebol e no esportivo ele sumiria vazio.
      _(pages/CriarEvento.tsx)_
    - **Documento na entrada**: um checkbox, "Pedir documento com foto na entrada" (~~"Pedir documento com foto", o "na
      entrada" já está no nome da seção~~; o "na entrada" voltou no mesmo dia, pedido do Victor), com "No nome de quem está no
      ingresso." embaixo, sem o rótulo da pergunta em cima ("pode ter outra tipo de input/interação para definir se vai
      pedir ou não documento, porque só tem uma opção"). O mesmo dado de antes: marcado grava a opção `titular`, e a
      página diz o mesmo. Checkbox, e não toggle, como o "Dividir em sessões" da mesma tela. _(data/antes-de-ir.ts
      `simOuNao`, components/antes-de-ir.tsx)_
    - ~~**Outros nos itens proibidos**: marcar leva o cursor direto ao campo "Outros itens proibidos", que aparece embaixo;
      antes era preciso tocar nele.~~ Desde EVT-232 o "Outros" virou o "Adicionar item". _(components/antes-de-ir.tsx `focarNoDetalhe`)_
    - **Descrição**: o editor fica sempre na tela, e sem texto as duas ações vêm por cima dele, no meio da caixa, com a
      barra e o modelo recuados como no gerar ("coloque o campo de descrição como se fosse o 'Escrever eu mesmo', mas
      com os dois botões por cima, para não ter mudança visual"). ~~**Gerar com a IA** é o botão da marca do aprimorar;
      **Escrever eu mesmo**, o secundário com o lápis.~~ (Dois cartões desde a tarde, EVT-229.) Escolher só tira os botões: o gerar segue para o aviso das etapas
      no mesmo lugar, e o escrever devolve a caixa nítida com o cursor dentro. "Preencha o nome e o local do evento para
      gerar." fica embaixo da caixa enquanto o gerar não pode. Substitui os dois cartões de EVT-225, que trocavam de
      lugar com a caixa. _(components/escolha-da-descricao.tsx `BotoesDaDescricao`, pages/CriarEvento.tsx
      `campoDescricao`)_

### De 21/12/2026 (branch cadastro-sessoes-e-recorrencia)

- **Mapa de assentos por sessão.** A opção "Escolha ou cadastre um mapa" está liberada e abre o slideout "Selecione
  um mapa", com a miniatura, o ID e o nome de cada mapa publicado e "Criar mapa" no topo (abre Mapas numa aba nova).
  O mapa escolhido entra no mesmo quadro da imagem, com a miniatura, o nome, "Trocar mapa" (reabre o slideout) e
  "Remover mapa de assentos" (volta às duas opções).
  Com um mapa de assentos escolhido e o evento em sessões, aparece "Usar o mesmo mapa em todas as sessões", marcado de
  saída. ~~Desmarcado, cada sessão ganha "Editar mapa" (botão terciário com ícone), que abre o mapa num slideout: toca-se
  no setor e ele fica bloqueado ou liberado só naquela sessão.~~ Desde o mesmo dia (pedido do Victor: "só nessa versão
  que ficou horrível", com as referências do Fanbase, do Eventbrite e do Calendly, em que o ajuste de uma data fica na
  própria data), a caixa e a lista saíram de baixo do mapa: cada dia do cronograma com sessão ganha o ícone de mapa no
  fim da linha, como no evento recorrente. Ele abre "Mapa de sáb., 20 de mar."; com mais de um horário no dia, os
  horários ficam em botões no topo para escolher a sessão, e salvar grava todas as do dia. O dia com bloqueio fica com
  o botão marcado. O bloqueio é guardado pela sessão, e não pela hora: mudar o horário não perde o que foi bloqueado. Os setores são de exemplo (`data/setores-do-mapa.ts`) e
  o desenho é um placeholder do editor (`components/desenho-do-mapa.tsx`). Os bloqueios ainda não vão gravados no evento.
- **Evento recorrente pelas sessões.** No show ou festa, com "Dividir em sessões" marcado e mais de 8 dias entre o início
  e o fim, o cronograma de um dia por linha vira a repetição por dia da semana (a regra de REC-10 a REC-13): o Início
  e o Fim perdem a hora, e dentro do "Dividir em sessões" ficam, na própria ficha, a duração de cada sessão, os
  horários de cada dia da semana, as datas especiais e o total, com "Ver no calendário" para o painel com o mês.
  Os horários padrão (10:00 às 18:00) já contam como configurados.
  Sem o total de sessões, o aviso de que elas se geram em segundo plano e a frase "Mais de 8 dias" (21/12/2026,
  pedido do Victor). Com mapa de
  lugar marcado, cada dia aberto troca o copiar pelo ícone de mapa: abre o mesmo slideout de setores, e o que se
  bloqueia vale em todas as sessões daquele dia da semana. O dia com setor bloqueado fica com o botão marcado.
- **Compartilhar reservas de assentos entre sessões** (21/12/2026, pedido do Victor; **fora desde EVT-232**, atrás de
  `COMPARTILHAR_RESERVAS`). O "Remover mapa do lugar" deu
  lugar a esta caixa, que só aparece com mapa de lugar marcado e o evento em sessões: o assento vendido numa sessão
  fica indisponível nas outras. Ainda não vai gravada no evento. Sem o botão, o mapa sai pelo lixo do quadro.
  _Desde a Design Weekly do mesmo dia, ~~embaixo do mapa~~ ~~no fim das sessões~~ logo abaixo do "Dividir em sessões"
  (ver "Feedbacks da Design Weekly")._
- **Bloqueio de assento** (21/12/2026, pedido do Victor: "além de bloquear setor, permita bloquear assento também").
  No editor do mapa (da sessão ou do dia), o setor escolhido mostra os assentos em filas, e cada um se bloqueia com um
  toque; com o setor inteiro bloqueado, a grade some. Os assentos são de exemplo (até seis filas de 12). O resumo diz
  o que ficou fora de venda ("1 setor e 3 assentos bloqueados").
- **Mapa desenhado, com zoom** (21/12/2026, pedido do Victor: "o mapa de assento, permita zoom e algo mais interativo,
  além de usar mais cores; pense que dentro de um setor posso ter vários assentos e posso clicar no setor ou no assento
  para bloquear", com um mapa de referência). ~~O setor escolhido mostra os assentos em filas embaixo do mapa, com o
  "Bloqueado nesta sessão".~~ O editor do mapa (da sessão ou do dia) mostra o mapa desenhado: palco, setores com cor
  própria (paleta utilitária do DS), assentos dentro de cada setor, mesas com cadeiras e pistas de pé. Clicar na área
  do setor bloqueia ele inteiro; clicar num assento (ou cadeira) bloqueia só ele; clicar de novo libera. Com o setor
  inteiro bloqueado, clicar num assento libera só esse; bloquear um a um todos os assentos vira o setor inteiro. A pista
  não tem assentos e só se bloqueia inteira. Bloqueado fica cinza, com um X em cada assento e a pista hachurada; o
  rótulo do setor diz "Bloqueado" ou "2 bloqueados". A roda do mouse (ou a pinça do trackpad) aproxima no ponto do
  cursor, arrastar move o mapa e os botões do canto aproximam, afastam e voltam ao mapa inteiro; os números dos
  assentos aparecem quando o zoom deixa caber, sempre com 14 px. Passando o mouse, uma etiqueta acompanha o cursor com
  o setor, a fila e o assento e o que o clique faz. Pelo teclado, Tab passa pelos setores e Enter bloqueia ou libera.
  Embaixo do mapa, "Fora de venda: …" com "Liberar tudo". O mapa ocupa toda a altura livre do slideout, que tem até
  1.040 px de largura (eram 760; pedido do Victor no mesmo dia: "não precisa desse espaço todo vazio"). As miniaturas da lista de mapas e do campo mostram o mesmo
  desenho. Os três mapas de exemplo (Arena, Teatro e Estádio) são inventados. _(components/desenho-do-mapa.tsx,
  data/setores-do-mapa.ts, components/mapa-por-sessao.tsx)_
- **Sem datas especiais na criação, por enquanto** (21/12/2026, pedido do Victor: "nesse primeiro momento, remova o
  datas especiais"). Somem da ficha e do "Ver no calendário" a seção, o "Mudar este dia" e o tirar uma sessão, que
  criariam uma data especial que não aparece em lugar nenhum. Encurtar para 8 dias ou menos volta ao cronograma; desmarcar volta ao período, com as horas
  de antes. Só na criação: evento recorrente gravado continua recorrente na edição (REC-14).
- ~~**Descrição que não responde o essencial.** Ao criar, se a descrição tem menos de 280 caracteres ou não cita algum
  item do núcleo do documento "Descrição eventos" (portões, término, forma de acesso, mesma carteira, menores, meia,
  proibidos, documento, contato; o endereço vem do Onde), uma confirmação lista até cinco do que falta, com "Completar a
  descrição" (volta ao campo) e "Criar assim mesmo". A conferência é por palavras (`data/descricao-essencial.ts`): é um
  primeiro filtro, não julga o texto.~~ Saiu no mesmo dia: o núcleo virou o "Antes de ir" (EVT-223). A confirmação
  continua no código, sem nada que a abra.

### Antes de ir (21/12/2026, EVT-223)

Pedido do Victor ("faça uma pesquisa, confronte alternativas e então desenhe") a partir da conversa com o Fran, no
mesmo dia: "Se deixarmos o preenchimento opcional nas mãos do produtor, as informações necessárias nunca vão ser
preenchidas"; "O importante é que ele tenha que passar por todos os campos. Mesmo que marque 'Não consta', ele precisa
responder." Destino: o esboço do Fran "Página de evento Ingresse, descrição padronizada" (bloco "Antes de ir, tudo o
que você precisa saber", com destaques no topo e itens por tema).

- **Alternativas confrontadas.** (A) Mínimo de caracteres: sem estudo que mostre ganho de qualidade; tamanho não é
  conteúdo. (B) Texto livre conferido por palavras, com aviso e "Criar assim mesmo" (o que havia): aviso que se fecha
  com um clique é ignorado em até 70% das vezes (Google, "Alice in Warningland") e confirmação demais ensina a clicar
  sem ler (NN/g). (C) Perguntas obrigatórias de resposta pronta, com escape (o Fran): nenhuma plataforma de eventos
  pesquisada obriga (Eventbrite, DICE, Fever e Sympla deixam opcional); hospedagem obriga e mostra em destaque
  (Airbnb, Booking). Resposta forçada sem escape aumenta abandono e resposta falsa (Décieux 2015, Sischka 2022); o
  escape "não informar" reduz isso. Escolhida a C, com o escape, sem repetir o que o formulário já pergunta (campo
  estruturado que contradiz o texto é o problema do Eventbrite e do DICE).
- ~~**Nove perguntas, uma por linha da ficha, depois de "Sobre o evento":** abertura dos portões (o campo de hora),
  entrada permitida até (o fim do evento ou um horário), forma de acesso (QR Code no app, reconhecimento facial,
  pulseira; sem escape, todo evento tem um jeito de entrar), entrada com acompanhante, documento na entrada, menores de
  idade, meia-entrada, itens proibidos (marca vários) e canal oficial para dúvidas (Instagram, e-mail ou WhatsApp).
  Toda pergunta, menos a forma de acesso, tem "Não informar" por último, que deixa o item fora da página. Opção que pede
  mais (a hora, o perfil, o que doar, outros itens) abre o campo embaixo dela. _(data/antes-de-ir.ts,
  components/antes-de-ir.tsx)_~~
- ~~**O que já é perguntado não se repete:** endereço (Onde), término previsto (Quando, só com um fim; com sessões fica
  de fora) e faixa etária (Idade mínima) entram no bloco direto. A idade muda as opções dos menores: em Livre, "Só com
  responsável" e "Sem restrição"; nas outras, "Não entram" e "Só com responsável". Uma resposta que deixa de valer volta
  a faltar.~~ Até o mesmo dia; ver "Mais curto" embaixo.
- **Mais curto, no mesmo dia** (pedido do Victor: "Ficou ruim, parece muito longo de preencher, pesquise os melhores
  tipos de interação e campo para cada informação"; "Formato de acesso vem no ingresso, não precisa responder aqui").
  De nove perguntas para cinco, seis quando a idade mínima é de 10 a 16; a seção caiu de 1.062 para cerca de 600 px no desktop.
  - **Saem a forma de acesso e a entrada com acompanhante**: as duas dependem do jeito de entrar, que vem do ingresso.
  - **Sai a meia-entrada**: a lei vale para todo evento (Lei 12.933/2013) e a Venda já diz quantas meias há. O item
    "Meia-entrada" entra no bloco sozinho: no show, com meia à venda; no futebol, sempre. O ingresso solidário é um tipo
    de ingresso, não uma resposta daqui.
  - **Abertura dos portões e entrada permitida até em par**, lado a lado a partir do `md`, como início e fim. As duas são
    o campo de hora direto; a lista abre perto do provável (os portões uma hora antes do início; o limite no início). No
    limite, "O fim" e "Não informar" são pílulas ao lado do campo: digitar a hora responde, tocar numa pílula limpa o
    campo. Sai a pílula "Um horário", que abria o campo embaixo.
  - ~~**Documento na entrada** fica como era: três pílulas e "Não informar".~~ Uma opção só desde o critique do mesmo
    dia (ver "Critique com o Wander").
  - **Menores só de 10 a 16**, com o rótulo da idade ("Menores de 14 anos"): "Entram com responsável" ou "Não entram".
    Abaixo da classificação, a criança pode entrar com os pais (Portaria MJSP 502/2021), e é o produtor quem decide. Em
    Livre e em 18 a lei já responde e a pergunta some: em Livre, menor de 10 só entra acompanhado (ECA, art. 75); em 18,
    ninguém abaixo entra. A faixa etária da página diz isso: "Livre para todas as idades. Menores de 10 anos só entram com
    pai, mãe ou responsável legal."; "Não recomendado para menores de X anos." (era "Proibido", que contradizia quem
    deixa entrar com responsável); "Proibido para menores de 18 anos.". Em Livre, "Sem restrição" saiu: ia contra o ECA.
  - **Itens proibidos** ficam nas pílulas de marcar várias.
  - **Contato para dúvidas é um campo só**, que reconhece o @ (ou o link) do Instagram, o e-mail ou o WhatsApp com DDD e
    diz embaixo o que reconheceu ("WhatsApp (11) 91234-5678"). Antes, escolher o tipo e depois digitar.
  - Os destaques da prévia perdem o "Acesso".
  - **Pesquisa que guiou o campo de cada uma:** escolha à vista (pílulas) em vez de lista suspensa para poucas opções
    (NN/g, Baymard); nada pré-marcado, porque o padrão classifica errado quem discorda e a escolha forçada rende o mesmo
    que o padrão (Johnson e Goldstein 2004; GOV.UK não pré-marca); campo que revela outro não cabe em opções em linha
    (GOV.UK), por isso o limite virou campo com pílulas ao lado; cortar o que ninguém usa e derivar o que já se sabe
    (GOV.UK, question protocol); portões e limite na mesma linha, como a faixa de check-in do Booking. A pesquisa sugeria
    "1h antes" e "2h antes" como opções para os portões, sem estudo comparando com o campo de hora: ficou o campo, com a
    lista aberta perto do provável. Para o contato, sugeria escolher o canal e pré-preencher com o da conta; ficou o campo
    que reconhece o tipo, um passo a menos, porque o protótipo não tem o contato da conta.
  _(data/antes-de-ir.ts `campo`, `par`, `aplica`, `perto`, `lerContato`; components/antes-de-ir.tsx; pages/CriarEvento.tsx)_
- ~~**Obrigatório na criação.** "Criar evento" sem todas as respostas mostra o erro em cada pergunta que falta, e a
  pendência do rodapé diz "Faltam N respostas no Antes de ir", levando à primeira delas. "Não informar" conta como
  resposta. Na edição, não trava o salvar: evento criado antes não tem as respostas.~~ Opcional desde o critique do
  mesmo dia (ver "Critique com o Wander").
- **Contagem e prévia.** Ao lado do título, ~~"Faltam N" (ou "Tudo respondido") e "Ver na página"~~ (saiu em 22/12/2026, EVT-228), que abre num
  slideout o bloco como a página mostraria: os destaques (portões, entrada até, término, classificação, acesso) e os
  itens por tema (Horários, Acesso e entrada, Público e meia-entrada, Regras do local, Políticas e contato), os itens
  proibidos em etiquetas. Os destaques ficam no cinza do DS, não escuros como no esboço.
- **Só show, festa e futebol.** Na corrida (esportivo), portões e itens proibidos são outra conversa.
- **A dica da descrição perdeu "Regras de entrada"** (idade, documentos, o que não pode entrar): agora são perguntas, e
  pedir de novo no texto abre espaço para o texto dizer uma coisa e a resposta outra. _(components/modelo-da-descricao.tsx)_

### Feedbacks da Design Weekly (21/12/2026, branch cadastro-sessoes-e-recorrencia)

Apresentação do Victor para Wander, Juliana e David. Transcrição: "Design Weekly - Raising the bar", 21/12/2026.

- **Compartilhar reservas como opção do "Dividir em sessões".** A caixa saiu de baixo do mapa, no Onde (Wander: "a
  pessoa já passou, ele não vai voltar ali em cima"; Juliana: "a partir do momento que ele divide em sessões, isso vai
  ser uma opção de configuração dentro"). ~~Foi para depois da lista de sessões (cronograma) ou dos horários da semana e
  do "Ver no calendário" (recorrente).~~ Desde o mesmo dia (pedido do Victor: "o checkbox de compartilhar reservas deve
  ficar abaixo do dividir em sessões quando esse for selecionado"), entra logo abaixo do "Dividir em sessões", ~~recuada
  como opção dele~~ alinhada com ele, sem recuo ("pode ficar alinhado com o de cima"): a caixa no eixo dos pontos do
  Início e do Fim e o texto na coluna dos rótulos, na mesma grade. Antes da lista ou dos horários, nos dois casos. Só
  com mapa de assentos escolhido. _(pages/CriarEvento.tsx `reservasEntreSessoes`, components/dividir-em-sessoes.tsx
  `OpcaoDasSessoes` e `opcao`)_
- **Usar o mapa em todas as sessões.** No rodapé do slideout do mapa, à esquerda do Cancelar e do Salvar, uma caixa
  desmarcada a cada abertura (Wander: "você pode pôr um copiar para todos"). No mapa de um dia do cronograma, "Usar em
  todas as sessões", só com sessões em outros dias: ao salvar, o que está na tela (a sessão escolhida) vale para cada
  sessão do evento. No recorrente, "Usar em todos os dias da semana": grava o mesmo bloqueio nos sete dias.
  _(components/mapa-por-sessao.tsx `EditorDoDia`, `EditorDeSetores` `rotuloDeTodos`)_
- **Ponto no mapa do dia com bloqueio.** O botão do mapa do dia com algum setor ou assento fora de venda, além de
  secundário, ganha um ponto no canto, na cor de maior contraste (`fg-primary`; a de marca é neutra no tema do Backstage
  e o ponto sumia). Victor: "eu não tenho aviso que eu editei aqui". _(components/cronograma-de-sessoes.tsx,
  ../evento-recorrente/components/campo-recorrencia.tsx `AcoesDoDia`)_
- **Qual é a categoria principal, e trocar sem desmarcar.** Com duas categorias, uma linha embaixo das pílulas diz
  "Shows é a ~~principal~~ categoria principal (22/12/2026) e vai ~~no endereço~~ na URL do evento." com **Trocar a principal** (link com o ícone de troca), que inverte
  a ordem sem desmarcar nada. Wander: "a gente já perde a referência de qual é a primeira"; trocar pedia desmarcar e
  marcar de novo. A linha entra e sai deslizando. Com uma só, nada: ela é a principal. _(pages/CriarEvento.tsx)_
- **Datas do ano como categoria.** (Fora da lista desde 28/12/2026, EVT-244.) Carnaval, Réveillon e Festa junina entram no fim das pílulas, com cor própria
  (~~fúcsia da paleta utilitária: fundo, contorno, texto e ícone~~ contorno da marca desde o critique do mesmo dia)
  enquanto não estão marcadas; marcadas, ficam como as
  outras. Juliana: "o pessoal pediu para criar já a categoria de carnaval"; Wander: "elas deveriam ficar com uma
  corzinha diferente". Contam no limite de duas e podem ser a principal (o endereço vira `ingresse.com/carnaval/…`).
  Marcar uma também marca a tag da mesma data em "O que o público vai viver" (se ainda cabe: até duas sazonais), e
  desmarcar tira. Ícones: pluma (Carnaval), estrelas (Réveillon) e bandeira (Festa junina). O id é o da tag.
  _(../../../plataforma/categorias-catalogo.ts, data/icones-do-evento.ts `CATEGORIAS_SAZONAIS`,
  components/escolhas-da-ficha.tsx `PilulasDeVarias`, pages/CriarEvento.tsx `comTagsSazonais`)_
- **Intervalo entre sessões** no recorrente, embaixo da duração (Juliana: "às vezes ele tem alguns minutinhos ali para
  limpar a sala"). Ver REC-11 em `../evento-recorrente/rules.md`.

### Critique com o Wander (21/12/2026, branch cadastro-sessoes-e-recorrencia)

Critique do Victor com o Wander Vieira sobre a ficha contínua. Transcrição: "PAPO COM DESIGN", 21/12/2026.

- **Categoria secundária mais clara.** Marcada, a segunda pílula fica no sólido da marca a 80%; a principal, inteira. A
  linha de baixo continua dizendo qual é a principal. Wander: deixar a segunda "com uma transparência".
  _(components/escolhas-da-ficha.tsx `PilulasDeVarias`)_
- **"Vai na URL do evento"** no lugar de "vai no endereço do evento": endereço confundia com o do local.
  _(pages/CriarEvento.tsx)_
- **Sazonais na cor da marca.** Desmarcadas, Carnaval, Réveillon e Festa junina têm o contorno da marca (`ring-brand`),
  texto e ícone primários; era fúcsia. Wander: "podia ser a cor da marca nesses especiais". A marca no Backstage é
  neutra (BKS-123): o fundo de marca claro vira cinza no tema escuro e a pílula parecia desabilitada, por isso o destaque
  é o contorno, sem fundo. Marcadas, ficam como as outras. _(components/escolhas-da-ficha.tsx `PilulasDeVarias`)_
- **Descrição da imagem no lugar do nome do arquivo.** Embaixo do cartaz, em vez de "foto.webp", a descrição da peça à
  vista para quem usa leitor de tela (alt). Chega preenchida: ao entrar uma imagem, o Claude lê o recorte e escreve a
  descrição (~~a mesma leitura do banner, `lerBanner`~~ um pedido próprio de alt desde o mesmo dia: o que a imagem
  mostra, até 125 caracteres, sem "Imagem de" nem "Banner de"; `descreverImagem`, ponte `tipo: "alt"`), com
  "Descrevendo a imagem…" enquanto lê. Tocar abre o campo para
  editar; Enter ou sair salva, Esc desiste. Vídeo não é lido: fica "Descrição do vídeo" para escrever. Sem a ponte do
  Claude (Vercel), a imagem fica com "Descrição da imagem" para escrever. A capa guarda em `altBanner`; a galeria, em
  cada peça (`BannerDoEvento.alt`). _(components/campo-banner.tsx `TextoAlternativo`, pages/CriarEvento.tsx,
  ../../../plataforma/categorias.ts `descreverImagem`, ../../../../ia-local/plugin.ts `descreverParaAlt`)_
- **Imagem na descrição também ganha o alt** (pedido do Victor no mesmo dia: "quando subir a imagem também pode
  preencher o texto alternativo"). A imagem que entra pela barra da descrição aparece na hora e o alt chega depois,
  pelo mesmo pedido, gravado no HTML da descrição. Sem a ponte, fica sem alt. Ainda não dá para ver nem editar esse
  alt dentro do editor (ver Em aberto). _(../components/descricao-rica.tsx `InserirImagem`, prop `descreverImagem`;
  só o Criar evento passa)_
- **Aprimorar com mais destaque.** O botão é retangular (`rounded-lg`), no sólido da marca, com o símbolo da Ingresse no
  lugar da varinha; a borda de metal que gira continua (Wander: "vamos estudar melhor"). Ver o desenho do botão em EVT-204.
  _(components/botao-de-aprimorar.tsx `SimboloIngresse`)_
- **Carregando do aprimorar.** Na frente de cada etapa, três pontos na cor da marca que giram, grudam e se soltam (o
  "gooey" da referência do Pinterest do Victor; Wander: "três bolinhas meio que conectadas"), no lugar do ícone que
  girava. Com movimento reduzido, os três ficam parados e encostados. A última etapa virou "Otimizando para IA e
  buscadores…" e fica 2,4 s (era "Otimizando para busca e IA…", 1,6 s), para dar tempo de ler. A caixa da etapa fica no
  lugar e só a frase troca; a caixa abraça a frase e a largura desliza de uma para a outra (pedido do Victor: "o width
  tem que ser hug, se não fico com texto pequeno e caixa grande"). Antes a caixa inteira saía e voltava a cada etapa.
  _(components/pontos-que-grudam.tsx e .css, pages/CriarEvento.tsx `AvisoDoRascunho`)_
- **Antes de ir opcional.** Em branco é o mesmo que não informar (Victor: "deixar em branco e não informar é a mesma
  coisa"; Wander: "o pessoal marca que é opcional"). Saem a pílula "Não informar" e o "Faltam N"; o subtítulo diz
  "Opcional. Vai para a página do evento; o que ficar em branco fica de fora.". Criar e salvar só param por uma resposta
  começada e inválida (o contato que não se reconhece; ~~o "Outros" dos proibidos sem texto~~, que desde EVT-232 não
  existe mais: o item só nasce com texto), com "Corrija a resposta
  marcada em vermelho.". Escolha única desmarca com outro toque. _(data/antes-de-ir.ts `incompletas`,
  components/antes-de-ir.tsx `RespostaDaPergunta`, components/escolhas-da-ficha.tsx `PilulasDeUma`)_
  - **Documento** é uma opção só, ~~"Com foto do titular"~~ (um checkbox desde 22/12/2026, EVT-228), que entra na página como "Documento oficial com foto, no nome
    de quem está no ingresso.". As outras saíram (Wander: o documento é sempre o do titular).
  - **Portões e entrada até vão para o Quando**, atrás de ~~"+ Adicionar abertura dos portões"~~ "+ Adicionar horário
    dos portões", como o "+ Adicionar mapa do lugar" no Onde. ~~Abertos, os dois campos de hora lado a lado, com o
    rótulo em cima.~~ Desde o mesmo dia (pedido do Victor: "consegue fazer 4 etapas com abertura dos portões, inicio,
    fim e fechamento dos portões"), abertos, viram linhas da linha do tempo do Quando: **Abertura** antes do Início e
    **Fechamento** depois do Fim, ligadas pelo mesmo traço, no mesmo molde das duas (pedido do Victor: "ficou horrível",
    escolhendo "linhas iguais" entre três desenhos): rótulo curto, o mesmo ponto vazado do Fim e só a hora, colada no
    rótulo, sem data. Os rótulos são **Horário de abertura** e **Horário de fechamento** (pedido do Victor no mesmo dia;
    ~~"Abertura" e "Fechamento"~~). Com os portões, a coluna do rótulo cresce de 40 para 156 px (~~84 px~~), deslizando,
    e os campos das quatro começam juntos. Os campos se chamam "Abertura dos portões" e "Fechamento dos portões" para o
    leitor de tela. Entram e saem deslizando. ~~Primeira versão, no mesmo dia: rótulo longo no lugar da data, a hora na coluna da hora do Início
    e um ponto menor.~~ "Entrada permitida até" virou "Fechamento dos portões", ~~com a pílula **No fim** (era "O fim")~~
    sem pílula (fechar no fim é escrever a hora do fim); na página, "Os portões fecham às 23:00. Depois disso, a entrada
    não é mais permitida, mesmo com ingresso válido.". O fechamento fica depois do Fim mesmo quando a hora é anterior a
    ele. Já nasce aberto quando há resposta. **Cada linha sai pelo X** ao lado da hora ("Tirar o horário de abertura",
    "Tirar o horário de fechamento"; pedido do Victor: "não consigo fechar a abertura e fechamento dos portões"), que
    apaga a hora e leva o foco para o "+". O "+" repõe o que falta: "Adicionar horário dos portões" com as duas fora,
    "Adicionar horário de abertura" ou "Adicionar horário de fechamento" com uma só. _(components/periodo-do-evento.tsx
    `LinhaDoPeriodo` `rotuloLargo`, `abertura`, `fechamento`; pages/CriarEvento.tsx `linhaDoPortao`, `tirarPortao`,
    `abrirPortoes`)_
  - **Menores vai para baixo da Idade mínima**, com o rótulo da idade (~~"Menores de 14 anos"~~ "Entrada de menores de 14
    anos" desde 22/12/2026), só de 10 a 16.
- **Dividir em sessões herda o horário de cima.** Marcado, o cronograma já vem com uma sessão por dia do período na hora
  de início (até 8 dias); com fim de madrugada (22:00 às 04:00), o último dia é só a virada e fica sem sessão. Com mais
  de 8 dias, a semana vem com o início e o fim de cima em todos os dias, se ainda estava no padrão de 10:00 às 18:00.
  Herda uma vez, no clique; mudar o horário de cima depois não mexe nas sessões. Antes vinha vazio ou com 10:00 às
  18:00. _(pages/CriarEvento.tsx `sessoesHerdadas`, `alternarSessoes`)_
- **Fechado e mapa com copiar na semana:** ver REC-10 em `../evento-recorrente/rules.md`.
- **Fora daqui, ditos no critique:** conflito com outro evento no mesmo lugar e horário, página do evento modular,
  animação do logo da Ingresse (o arquivo não veio), line-up e termo de autorização para menores (Wander: "bonus
  track"). Ver Em aberto.

### Métricas (banco)
- **EVT-90** Vendidos, faturamento, série diária e pagamentos somam o histórico do evento e os pedidos pagos do banco. _(data/vendas.ts)_
- **EVT-91** Canais: Ingresse (site, link, app), Bilheteria e Cortesias. Faturamento usa o valor de face pago; cortesia e "só a taxa" entram com R$ 0. _(data/vendas.ts)_
- **EVT-92** Capacidade por setor = soma dos lotes de cada grupo; evento com várias sessões agrupa por sessão. _(data/vendas.ts, pages/VisaoGeralEvento.tsx)_

### Comportamento
- **EVT-01** A lista mostra os eventos do banco da organização em contexto (ORG-12), mais recentes (por criação) primeiro. _(data/eventos.ts)_
- **EVT-02** O subtítulo conta só eventos ativos: privado ou publicado ("N eventos ativos"). _(pages/Eventos.tsx)_
- **EVT-03** Os cartões Faturamento confirmado (antes "GMV confirmado", jargão; a Visão geral já usa "Faturamento confirmado"), Produtos vendidos e Ingressos vendidos somam só eventos ativos e olham os últimos 7 dias **completos** (até ontem) contra os 7 anteriores. O dia de hoje fica fora: ainda não fechou e puxava a curva para zero, sugerindo uma queda que não aconteceu. _(pages/Eventos.tsx, data/vendas.ts, components/CartaoMetrica.tsx)_
- **EVT-04** A busca filtra por nome, produtor ou local, sem diferenciar maiúsculas. _(pages/Eventos.tsx)_
- **EVT-05** Ordenação: Data do evento (mais próxima primeiro, padrão), Ocupação, Faturamento ou Ritmo de vendas (maior primeiro). _(pages/Eventos.tsx)_ Desde 22/11/2026, "mais próxima" é de hoje: primeiro os próximos eventos, do mais perto ao mais longe; depois os que já aconteceram, do mais recente ao mais antigo. Antes a ordem era a data absoluta (o mais antigo primeiro) e o evento mais próximo de hoje ficava no fim.
- **EVT-06** O cartão do evento mostra capa, data no formato do idioma ("17 de out. de 2026"), badge de status e nome (até 3 linhas). _(pages/Eventos.tsx)_
- **EVT-07** Entrar no evento (clicar no cartão em Eventos ou escolher o evento na busca de organização e evento) torna o evento o evento em contexto e abre Itens › Ingressos (`/backstage/catalogo/ingressos`). Antes abria Relatórios › Vendas; mudou em 12/11/2026 (pedido Victor). _(pages/Eventos.tsx, ../organizacoes/components/BuscaOrganizacaoEvento.tsx)_
- **EVT-08** Menu "…" do cartão: Editar abre Informações do evento. ~~Excluir mostrava um toast de erro~~ Excluir saiu do menu até existir regra de exclusão (UI-EST-005: opção sem destino). _(pages/Eventos.tsx)_
- **EVT-09** ~~"Criar evento" abre um modal~~ substituída por EVT-50.
- **EVT-10** Ao criar, o evento vira o evento em contexto e a pessoa vai para Itens › Ingressos. ~~Toast "Evento criado como rascunho. Agora crie os ingressos."~~ No lugar do toast, o holofote do Guia de configuração apresenta o guia (`guia-de-configuracao/rules.md` GDC-14). _(pages/CriarEvento.tsx)_
- **EVT-11** O slug do link de compra vem do nome; se já existir, ganha sufixo `-2`, `-3`… _(plataforma/acoes.ts)_
- **EVT-12** O campo Local é separado em local e cidade pelo primeiro "·" ou "•". _(data/eventos.ts)_
- **EVT-13** Sem banner, o evento novo recebe uma imagem fixa por id. _(plataforma/acoes.ts)_
- ~~**EVT-14** Informações do evento mostra capa, Nome, ID, Produtor, Data e horário e Local, só leitura.~~ Substituída por EVT-120 em 20/11/2026: a tela edita as informações.
- ~~**EVT-15** O status pode ser alterado no dropdown "Status do evento" do card do menu do evento e na seta ao lado do badge no mobile; os dois abrem o mesmo modal. O botão "Alterar status" de Informações do evento saiu em 20/11/2026, com a edição (EVT-120).~~ Texto alinhado em 22/11/2026: o status se altera no seletor do cartão do evento (rail) e no rodapé da gaveta do menu do evento no celular (BKS-72), e os dois abrem o mesmo modal; no celular, a barra do evento abre a troca de evento (BKS-129), e o selo dela só mostra o status. Informações do evento não tem status desde 20/11/2026 (EVT-120). _(../components/Backstage.tsx)_
- **EVT-16** O dropdown do cartão do evento lista os 4 status com legenda curta; o atual fica desabilitado. Escolher um abre o modal já com o destino escolhido, sem a lista de opções. _(components/Backstage.tsx, components/AlterarStatusModal.tsx)_ Em Rascunho não há lista: o cartão e Informações do evento mostram "Publicar evento", que escolhe entre Privado e Público (BKS-72).
- **EVT-17** O modal explica o efeito antes de aplicar: ligar ou desligar a venda, abrir para qualquer pessoa ou restringir a quem tem o link. _(components/AlterarStatusModal.tsx)_
- **EVT-18** Botão de confirmar muda com o destino: "Abrir para todo mundo", "Tornar privado", "Voltar para rascunho" ou "Encerrar evento" (vermelho). _(components/AlterarStatusModal.tsx)_
- **EVT-19** Status e venda: rascunho não vende; privado vende só pelo link; publicado vende pelo link e aparece no site; encerrado não vende. _(data/eventos.ts, plataforma/regras.ts)_
- **EVT-20** Encerrado é terminal: o banco ignora qualquer troca de status de um evento encerrado. _(data/eventos.ts, plataforma/acoes.ts)_
- **EVT-21** Link de compra exibido: `<origem>/e/<slug>`, com "Copiar" (toast "Link copiado.") e "Abrir" em nova aba. _(pages/InformacoesEvento.tsx)_
- **EVT-22** Texto do link: sem ingresso, "Crie um ingresso para o link vender alguma coisa."; publicado, "Vendendo pelo link e no site da Ingresse."; privado, "Vendendo só por este link. O evento não aparece no site."; demais, "Publique ou deixe o evento privado para o link começar a vender." _(pages/InformacoesEvento.tsx)_
- **EVT-23** Visão geral: faturamento confirmado contra a meta, com marcador da projeção no ritmo atual; a projeção não passa de capacidade × ticket médio. Desde 22/11/2026 a barra é o ProgressBar do DS, o marcador é um traço escuro explicado no texto ("O traço na barra marca a projeção.") e a porcentagem da projeção fica em âmbar abaixo da meta e em verde a partir dela. Sem meta: EVT-154; evento realizado: EVT-146. _(pages/VisaoGeralEvento.tsx, data/vendas.ts)_
- **EVT-24** Badge de ocupação: verde a partir de 70%, amarelo a partir de 40%, vermelho abaixo. Sessão com menos de 35% de ocupação tem o percentual em vermelho. _(pages/VisaoGeralEvento.tsx)_
- **EVT-25** Capacidade por sessão: barra dividida por canal (Ingresse, parceiro, cortesia), agrupada por ambiente quando há mais de um. _(pages/VisaoGeralEvento.tsx)_
- **EVT-26** Velocidade de vendas: ritmo dos últimos 7 e 30 dias, ticket médio e gráfico dos últimos 60 dias, todos só com dias fechados (EVT-147). A variação só aparece se for de 5% ou mais, com seta, sinal e valor (o indicador de variação do DS) e "contra os 7 dias anteriores" para leitor de tela; antes era só cor e sinal. O ticket médio perdeu o "atual". _(pages/VisaoGeralEvento.tsx)_
- **EVT-27** Marcos e anotações (antes "Marcos & anotações"): data (padrão hoje), tipo (Virada de lote, Anúncio de atração, Ação de marketing, Evento externo), título e descrição opcional; lista do mais recente para o mais antigo, com remover. Gravados no evento desde 21/11/2026 (EVT-134). Desde 22/11/2026, campos do DS com rótulo: a data no campo com calendário e digitação (`CampoData`, no lugar do `type="date"` nativo), Tipo no Select com label, Título e Descrição no Input com label; a data na lista com `Intl` ("14 out", com ano se não for o atual). Retorno de salvar e remover: EVT-148. _(pages/VisaoGeralEvento.tsx, data/marcos.ts)_
- **EVT-28** Métodos de pagamento: quantidade e percentual ("N% das transações") de Cartão de crédito, Pix, Boleto e Saldo do produtor. Desde 22/11/2026, duas colunas já no celular (eram quatro cartões empilhados em 390 px) e o mesmo desenho de métrica da tela (EVT-157). _(pages/VisaoGeralEvento.tsx, data/vendas.ts)_

### Criar evento (`/backstage/eventos/novo`)
- **EVT-50** "Criar evento" em Eventos abre um menu com os tipos (Futebol, ~~Shows e festas~~ Entretenimento desde 23/11/2026 (EVT-167), Evento esportivo e, desde 14/12/2026, Evento recorrente, EVT-170); cada um abre a tela de criação dele (`/backstage/eventos/novo?tipo=`). Ícones animados do Iconly em traço (Sport ticket, Music ticket, Star medal) tocam uma vez no hover ou foco do item; com reduzir movimento, ficam parados. _(data/tipos-evento.ts, components/foundations/icone-animado.tsx)_ O evento nasce em rascunho, na organização em contexto; o Produtor é o nome da organização. _(pages/Eventos.tsx, data/tipos-evento.ts)_ Desde 14/12/2026 o menu volta a ter três tipos (Futebol, ~~**Show ou festa**~~ **Entretenimento** desde 20/12/2026 (EVT-167), e Evento esportivo): o recorrente deixou de ser tipo e virou um formato do show ou festa (EVT-171).
- ~~**EVT-51** A tela de criação não troca de tipo: o título diz qual é ("Criar evento de futebol", "Criar show ou festa", "Criar evento esportivo"). Sem tipo válido na URL, volta para Eventos. _(pages/CriarEvento.tsx)_~~ Substituída por EVT-163 em 23/11/2026: o tipo é o primeiro campo e se troca na tela.
- **EVT-52** ~~Seções empilhadas (Partida, Informações, Datas, Venda, Divulgação, Configurações avançadas)~~ substituída por EVT-85.
- **EVT-53** Partida: Time mandante e Time visitante obrigatórios; Campeonato e Programa de membros opcionais. O visitante não lista o mandante. As listas são da organização e aceitam opção nova (EVT-132, EVT-133). _(pages/CriarEvento.tsx)_
- **EVT-54** ~~Futebol: o Nome segue "Mandante x Visitante" enquanto a pessoa não digitar outro nome.~~ ~~Desde 14/12/2026 o nome do futebol não se digita: é o confronto montado pelos times (EVT-176).~~ Desde 17/12/2026 o nome do futebol volta a ser editável, e o confronto espera quem está digitando (EVT-200). _(pages/CriarEvento.tsx)_
- **EVT-55** Evento esportivo: Modalidade obrigatória (Corrida, Natação, Trilha, Ciclismo) e vocabulário de inscrição: "Limite geral por participante", "Cronograma de largadas", categoria "Inscrição" no lugar de "Ingresso". _(pages/CriarEvento.tsx)_
- **EVT-56** ~~Cronograma com "Adicionar sessão" e lista de datas~~ substituída por EVT-89.
- **EVT-57** ~~Limites geral e por categoria na criação~~ Limites saíram da criação em 12/11/2026: o evento nasce ilimitado (`geral: null`, nenhuma categoria) e os limites por categoria se definem em Itens › Configurações de ingressos (`itens/rules.md` ITM-67). _(pages/CriarEvento.tsx)_ Desde 14/12/2026, show ou festa e futebol pedem o limite por usuário na criação (EVT-178); o esportivo segue nascendo ilimitado.
- **EVT-58** Mapa: "Enviar imagem" ou "Mapa de assentos", que lista os mapas interativos publicados da organização, com os assentos (MAP-30, desde 21/11/2026). _(pages/CriarEvento.tsx)_
- **EVT-59** Configurações avançadas, com padrão: compras em grupos diferentes Permitir; estoque devolvido Manter no lote de origem; troca de setor desligada; reserva na compra desligada; Bilheteria online Sem limite; política padrão da organização; acesso por face Não usar; QR code no e-mail Incluir. Gravadas na criação com esse padrão; só a política se escolhe na criação (EVT-84). _(data/configuracoes-avancadas.ts)_
- **EVT-62** Campeonatos, times, programas de membros, moedas, políticas, serviços de acesso por face e mapas de assentos vêm do back-end (no protótipo, chamada simulada). Enquanto carregam, os campos ficam desabilitados com "Carregando…". Times, campeonatos, programas e políticas são da organização em contexto (EVT-132). _(data/opcoes-evento.ts)_
- **EVT-63** Banner e mapa: PNG, JPG ou WebP (WebP desde 14/12/2026, pedido do Victor; vale também para a imagem na descrição), gravados no evento (o recorte do banner ~~vira a capa~~ principal vira a capa e os outros vão em `bannersAdicionais`, EVT-164; EVT-81). ~~O banner não tem limite de tamanho (o gravado é o recorte de 1080 × 1350);~~ Desde 17/12/2026 o banner tem o teto de 10 MB das fotos da galeria, que o quadro vazio já prometia (EVT-197); o mapa continua sem teto (desde 13/11/2026) e, enviado, ~~mostra a imagem inteira, sem corte,~~ passa pelo enquadrar (EVT-205, desde 17/12/2026) e aparece inteiro o recorte escolhido, com o nome, trocar e remover ~~embaixo, como o banner~~ ao lado dela, dentro do quadro (EVT-203). Outro formato ou imagem que não abre é recusado com aviso. _(pages/CriarEvento.tsx)_
- **EVT-64** Com algo preenchido, Cancelar e "← Eventos" pedem confirmação: "Descartar o evento?", com "Continuar editando" e "Descartar". _(pages/CriarEvento.tsx)_
- **EVT-79** Banner na página do evento (EVT-85). A partir de 1024 px ocupa a coluna da esquerda, fixa ao rolar, sem rótulo nem borda, com fundo `bg-primary_alt`. Vazio, o bloco ~~4:5~~ 3:4 (desde 14/12/2026, EVT-185) inteiro é o botão de envio, sobre o campo de partículas: ~~"Clique para enviar o banner", "ou arraste a imagem para cá" e "PNG, JPG ou WebP" / "1080 × 1350 px"~~ "Clique para adicionar um banner", "ou arraste a imagem para cá" e ~~"Para um melhor resultado, selecione uma imagem com proporção 3x4." (CEV)~~ "Proporção 3x4, a partir de 1080 × 1440 px. PNG, JPG ou WebP, até 10 MB." (desde 17/12/2026, EVT-197). Partículas translúcidas (alfa 0,132 no escuro e 0,12 no claro). No hover, o fundo vai para o cinza de hover a 10% de opacidade (250 ms) e as partículas passam aos poucos (250 ms) para o vermelho da marca, `#ff271a` (os tokens `brand` deste tema são neutros), sem reiniciar a figura. _(components/campo-banner.tsx, pages/CriarEvento.tsx)_
- **EVT-80** ~~Abaixo de 1024 px, o banner vem antes do formulário, na versão enxuta do desktop: uma caixa sem padding com o banner pequeno (4:5) à esquerda e o texto à direita, centralizado na altura. Vazia, a caixa inteira é o botão de envio ("Enviar o banner", "PNG, JPG ou WebP, 1080 × 1350 px", aceita arrastar), sobre o mesmo campo de partículas, que some para a direita. Enviado, a miniatura recortada, o nome, "Ajustar recorte", "Trocar imagem" e remover. Até 13/11/2026 era a área de envio do DS depois de Quando e Onde.~~ Desde 14/12/2026 (EVT-185), abaixo de 1024 px o pôster vem antes do nome, pequeno (160 px, 192 a partir de sm) e centralizado, no mesmo 3:4 do desktop, só com o ícone e "Clique para adicionar um banner"; enviado, as ações ficam sempre visíveis sobre a imagem. _(components/campo-banner.tsx)_
- **EVT-81** Enviar a imagem abre o modal de recorte do DS ("Recortar banner": `Cropper` de `shared-assets/image-cropper`, no layout do exemplo `image-crop-modal` do Untitled UI PRO) com a área travada em ~~4:5~~ 3:4 (desde 14/12/2026, CEV-39), começando no maior recorte centralizado. "Aplicar recorte" confirma; "Cancelar", X ou Esc descartam a imagem nova (ou mantêm o recorte anterior, num ajuste). A prévia mostra só a parte recortada. Ao criar, o recorte vira um JPEG de ~~1080 × 1350~~ 1080 × 1440 gravado como capa. Banner 4:5 gravado antes volta inteiro e aparece centralizado no 3:4, sem esticar; ajustá-lo começa no maior 3:4 centralizado. _(components/campo-banner.tsx, pages/CriarEvento.tsx)_
- **EVT-82** ~~Na prévia do desktop: clicar na imagem ou em "Ajustar recorte" reabre o modal com o recorte atual; "Trocar imagem" abre o seletor de novo (e o modal); "Remover banner" volta ao estado vazio; desde 23/11/2026 as ações valem para o banner em foco e remover tira só ele; sem nenhum, volta ao estado vazio (EVT-164).~~ Substituída em 14/12/2026 por EVT-191: o quadro é só prévia; trocar e remover ficam no rodapé, e o recorte se escolhe ao enviar. _(components/campo-banner.tsx)_
- **EVT-83** Local: escolher um resultado da busca fixa o local; o campo mostra "Local, Cidade" e não volta a acusar erro. Antes, o ComboBox tirava o item escolhido da lista e isso apagava a escolha. Apagar ou mudar o texto desfaz a escolha. _(pages/CriarEvento.tsx)_
- **EVT-84** ~~Das configurações avançadas, a criação só mostra a Política (em Detalhes do evento › Venda).~~ ~~Desde 14/12/2026 a criação não mostra nenhuma configuração avançada, nem a Política (a Venda segue a especificação CEV, EVT-183); o evento nasce com a política padrão da organização (EVT-59). O resto foi para Itens › Configurações de ingressos (`itens/rules.md` ITM-66), onde a Política também se escolhe.~~ Substituída em 17/12/2026 por EVT-206: todas elas voltaram para a criação, num accordion fechado no fim da página, e continuam em Itens para trocar depois. _(pages/CriarEvento.tsx)_
- **EVT-85** A criação tem o formato da página do evento, editável no lugar (o que se vê é o que o comprador vê): cabeçalho com "← Eventos" e, embaixo, o título da tela ("~~Criar show ou festa~~ Criar evento de entretenimento", EVT-167; segue o tipo escolhido, EVT-163), sem selo nem descrição; banner à esquerda; à direita, o nome num campo do DS ("Nome do evento", com ícone ao lado como as outras linhas); depois dele, no futebol, uma linha com Time mandante e Time visitante lado a lado e uma para Campeonato e outra para Programa de membros, no esportivo a Modalidade e no show ou festa a Categoria, todas com o ícone ao lado como as outras linhas; Quando (dias e horários, EVT-88), Local (cada linha com o ícone do DS alinhado ao campo) e "Sobre o evento". Abaixo, "Detalhes do evento" ("Não aparecem na página do evento, mas definem como ele vende."), com os blocos empilhados: cronograma de sessões (só com mais de um dia), Venda (moeda, idade mínima e política) e Mapa. Usa a largura toda da tela. O banner tem a altura limitada à tela (sem encostar na barra de Criar evento), por isso fica um pouco mais estreito que a coluna em telas baixas. _(pages/CriarEvento.tsx)_ Desde 13/11/2026, à direita do banner os blocos ficam empilhados em cartões: "Informações do evento" (nome, categoria ou partida, Quando, Onde e Sobre o evento, num cartão só) e, abaixo, "Detalhes do evento" com Cronograma, Venda e Mapa. No desktop, a largura do banner sai da altura da tela, para ele e as opções embaixo (nome, ajustar, trocar, remover) caberem acima da barra de Criar evento; o formulário ocupa o resto, à mesma distância do banner que a margem da direita, e para de esticar em telas acima de 1920 px. Os campos não têm ícone ao lado (o padrão não se repetia em outra tela); só Dias do evento (calendário) e Categoria (etiqueta) têm ícone, dentro do campo. Os cartões não têm subtítulo. Desde 14/12/2026 ("Mude o atual para ficar igual ao novo", sobre o artefato "Criar evento — revisão de testes"): uma coluna principal e, à direita, o banner fixo ao rolar com o Instagram do evento embaixo (EVT-168). O nome é o título da página, um campo sem borda em tamanho de título ("Nome do evento"), logo abaixo do título da tela; no futebol, os times e as linhas de campeonato e programa vêm logo depois dele. Os blocos são seções com o título fora do cartão: Quando (cartão), Onde (sem cartão: o campo de local, sem rótulo, "Busque um estabelecimento ou cidade", e as entradas), Sobre o evento (cartão: Classificação indicativa, Categoria principal, Tags, "Como você descreveria seu evento?", Vídeo e, no celular, o Instagram), Venda (cartão: moeda e política) e Mapa. Sem asterisco: o opcional diz "(Opcional)" no rótulo.
- **EVT-86** "Sobre o evento" é obrigatório ("Conte o que vai acontecer no evento.") e é uma linha como Quando e Onde (rótulo do mesmo tamanho) e é rich text do DS (`TextEditor`), com a barra de formatação dentro da caixa de texto, com negrito, itálico, sublinhado, alinhar à esquerda, centralizar e lista; sem cor, fonte nem link. Grava o HTML em `vitrine.descricaoHtml` e o texto em parágrafos em `vitrine.descricao`, para quem só lê texto. A barra também insere imagem (PNG, JPG ou WebP, sem limite de tamanho, gravada como data URL junto do texto); a imagem se redimensiona pelas alças dos cantos, mantendo a proporção, com o visual do recorte do banner (contorno em `utility-brand-600` e alças quadradas brancas), e a largura vai junto no HTML. _(pages/CriarEvento.tsx)_ O editor fica em `components/descricao-rica.tsx` (compartilhado no Backstage), e a descrição do ingresso usa o mesmo (`itens/rules.md` ITM-21).
- **EVT-87** Ao abrir a criação, o cursor já está no nome do evento. _(pages/CriarEvento.tsx)_
- **EVT-88** Quando, no jeito de passagem de ida e volta: "Dias do evento" abre um calendário de intervalo do DS (dois meses no desktop, um no celular, sem datas passadas). O primeiro clique marca o primeiro dia; o segundo, o último. Aplicar só com o primeiro clique vale como evento de um dia ("Sex, 20 de nov, um dia só. Para um período, clique no último dia."); o rodapé diz o intervalo ("Sex, 13 de nov até dom, 15 de nov" ou "evento de um dia só") e só vale ao Aplicar. Depois aparecem "Começa às (dia)" e "Termina às (dia)". Os campos de hora informam o tema ao navegador (`color-scheme`), para o relógio nativo ter contraste no claro e no escuro. Começa às 20:00; no mesmo dia, termina 4 h depois (até 23:59); em dias diferentes, no mesmo horário do início. Trocar o período tira as sessões que ficaram de fora. Um clique num dia e Aplicar vale como evento de um dia: o primeiro dia é o clicado, não o dia sob o cursor (com o primeiro dia marcado, o hover pré-visualiza o intervalo e move o foco). _(components/periodo-do-evento.tsx)_ O calendário abre sempre abaixo do campo e inteiro na tela: se não cabe, a página rola suave antes de abrir (sem animação para quem pede menos movimento), até o "Aplicar" ficar a pelo menos 24 px da borda de baixo ou da barra de ações fixa. _(components/periodo-do-evento.tsx)_ Desde 14/12/2026, o campo de dias não tem rótulo visível ("Escolha o primeiro e o último dia" é o texto dele) e o botão do rodapé do calendário é "Confirmar dias". Desde 14/12/2026 o início não nasce com 20:00, os horários usam o seletor de hora padrão e o fim sugerido segue EVT-174; no futebol o calendário é de um dia só. **Desde 18/12/2026 (pedido do Victor) o campo é outro**: início e fim sempre à vista, um embaixo do outro, cada um com a data e a hora lado a lado, metade da largura para cada uma, como o resto do Backstage escreve data e hora. A data abre o calendário de um mês do campo padrão; mudar o dia de início leva o fim junto quando ele ficaria para trás ~~ou ainda não existe~~. ~~O fim continua sugerido 4 h depois do início enquanto a pessoa não o escreve, com a dica embaixo da dupla ("Fim sugerido 4 h depois do início. Ajuste se precisar." e, virando a meia-noite, em que parte do dia seguinte termina).~~ Desde 18/12/2026 o fim nasce vazio e nada o preenche (EVT-67); embaixo da dupla fica só a dica da virada, quando o fim escrito cai na madrugada do dia seguinte. Saíram o botão de largura inteira que abria o calendário de ida e volta, o "Confirmar dias" e o aviso das sessões que ficavam fora dos novos dias; as sessões fora do período continuam saindo, agora sem avisar antes. `IntervaloDoEvento` e `DiaDoEvento` continuam no arquivo, sem uso, enquanto a decisão não fecha.
- **EVT-89** Cronograma de sessões só existe quando o evento tem mais de um dia, e nada é criado sozinho: o bloco é opcional e começa só com o cartão "Adicionar sessão" ("largada" no esportivo), um retângulo tracejado do tamanho dos cartões de dia, sempre no fim da lista. Adicionar abre um modal do DS ("Nova sessão", com Cancelar, X ou Esc para fechar): Dia (até 9 dias, um cartão por dia do período, "Sex" e "13 Nov"; a partir de 10 dias, o calendário do DS na largura toda do modal, só com os dias do período liberados e os dias que já têm sessão marcados), Começa às e Termina às (fim antes do início = termina no dia seguinte); recusa dia ou horário vazio, fim igual ao início e sessão repetida. As sessões aparecem em cartões por dia, com os horários embaixo ("20:00 às 23:00"); um dia pode ter mais de uma, e cada uma tem "×" para remover. Com sessões, elas são as sessões do evento; sem nenhuma, o evento tem uma sessão só, no início. O fim de cada sessão é gravado (`Sessao.fim`; no evento direto, o fim do evento), para Itens mostrar "das 22:00 às 04:00" (`itens/rules.md` ITM-01). Trocar o período tira as sessões que ficaram de fora. _(components/cronograma-de-sessoes.tsx, pages/CriarEvento.tsx)_ Desde 13/11/2026 o cronograma só aparece com "Em sessões" (EVT-98), dentro de Quando, inclusive num dia só, e deixa de ser opcional: pede ao menos uma sessão. Num evento de um dia, o modal já vem com o dia escolhido, sem a escolha de dia, e o subtítulo diz a data ("Qua, 9 Dez. Escolha os horários de início e de fim."). Desde 14/12/2026 o modal e os cartões de dia saíram: o cronograma é uma linha por dia, com só o horário de início (EVT-175).
- **EVT-93** A barra de Cancelar e Criar evento mostra uma instrução por vez: o próximo campo obrigatório que falta, na ordem da tela (nome, times, modalidade, categoria, dias, horário de fim, local, entradas repetidas (EVT-166), sobre o evento, link de vídeo que não é do YouTube nem do Vimeo (EVT-165), sessões, mapa), com o texto da validação ("Dê um nome ao evento.", "Escolha quando o evento acontece.", "Busque e escolha o local do evento."). Clicar leva ao campo. Sem pendência: "Tudo pronto para criar o evento.". _(pages/CriarEvento.tsx)_ Desde 14/12/2026, a instrução é um botão com uma seta à direita (leva ao campo) e a ordem segue a tela nova (EVT-85): nome, times, modalidade, dias, horário de fim, sessões, local, entradas, categoria, descrição, vídeo, Instagram, mapa. Desde 14/12/2026 (especificação CEV-41): nome ou times, início, fim, sessões, recorrência, local, categoria, descrição, ~~vídeo,~~ Instagram, quantidade de ingressos, meias, limite por usuário, mapa. Futebol sem nenhum time diz "Escolha os times da partida."; o limite pendente, "Defina o limite de itens por comprador.".
- **EVT-94** Idade mínima com as caixas da classificação indicativa (L verde, 10 azul, 12 amarela, 14 laranja, 16 vermelha, 18 preta), na lista e no campo depois de escolher. Cores e siglas do padrão oficial, valores fixos. _(components/classificacao-indicativa.tsx)_
- **EVT-97** ~~Show ou festa: Categoria obrigatória, escolhida numa lista do back-end Desde 17/11/2026: "Tipo de evento" aberto e obrigatório, com a categoria lida por embedding e o texto do campo trocado pelo nome dela Desde 18/11/2026 (iniciativa local): logo depois do nome, **Categoria** é um dropdown obrigatório ("Escolha a categoria.") com as 8 categorias do mapa do Grupo que não são de esporte (`categorias/rules.md` CAT-01, CAT-02); futebol grava Futebol e esportivo grava Esportes, sem campo. Embaixo, **Como é o evento** é um campo aberto e opcional ("Ex.: pagode na laje com open bar") de onde saem as **tags**, junto com o nome, a descrição e o banner, por embedding (CAT-10 a CAT-17). Nada roda enquanto a pessoa digita: a leitura começa ao sair do Como é o evento, do nome ou da descrição, e quando o banner muda (o Claude local lê o recorte). Ao sair de um campo, só busca com o Como é o evento preenchido. Cada saída de campo busca de novo, mesmo sem mudança, e a busca dura no mínimo 2 s (contados desde o início da leitura do banner, quando é ele que dispara). Enquanto busca, o campo fica travado e mostra "Buscando…" com o spinner na ponta direita, como o Local (EVT-65); a dica embaixo não muda durante a busca. Depois da busca, o texto do campo é substituído pelas tags que valem para a categoria e a data (CAT-11, CAT-18), como badges com X ("roda de samba com open bar e área vip" vira os badges Samba, Área VIP e Open bar), e a dica diz de onde vieram ("Tags encontradas a partir de “…”. Clique no campo para editar o texto."; sem texto aberto, "Tags encontradas no nome, na descrição e no banner."). O X tira a tag até a próxima busca, que devolve todas as que valem (CAT-19); tirar todas mostra "Sem tags: as que apareceram foram tiradas.". Com o dropdown ainda vazio, a busca escolhe a categoria que o texto cita ("balada" vira Festas e Baladas) e o dropdown diz "Sugerida pelo que você escreveu. Pode trocar." (CAT-05). Sazonal dita mas fora da data some do campo e a dica soma "Carnaval ficou de fora: a data do evento não é perto dessa data." (CAT-18). Clicar no vazio da caixa, ou chegar nela pelo teclado, volta ao texto que a pessoa escreveu para editar; sair da caixa busca de novo e os badges voltam. O que a pessoa escreveu fica guardado à parte e é o que vai para as buscas e para `categoriaTexto`. Sem tag, o campo mostra o que foi escrito e a dica diz "Nenhuma tag encontrada. Conte o gênero, a ocasião ou o que está incluso."; com erro, "Não deu para ler agora. As tags são lidas de novo quando o evento for criado.". Criar evento espera a leitura em curso (sem os 2 s), lê mesmo com o campo aberto vazio, e grava `evento.categoria`, `evento.tags` (filtradas pela categoria, pela data e pelo X, no máximo por grupo) e `evento.categoriaTexto`; a criação vai para a coleção `criacoes`.~~ Desde 20/11/2026: show ou festa: Categoria no dropdown (as do mapa do Grupo no banco~~, sem as de esporte~~; desde 14/12/2026 as 10, com nome e ícone do Backstage, EVT-189) e, logo abaixo de Sobre o evento, o campo **Tags**, igual ao da edição (EVT-127): as tags ficam dentro do campo, ~~como selos só com o nome e o X~~ como fichas com ícone, nome e X (EVT-189), e a busca no catálogo segue ao lado delas. ~~A leitura por embedding (nome, descrição e banner) roda 1,2 s depois de a pessoa parar de mexer nesses campos e só adiciona tags ao campo (EVT-128); com o dropdown vazio, ela pode sugerir a categoria citada ("Sugerida pelo nome ou pela descrição. Pode trocar.").~~ A leitura preenche categoria, subcategoria, gênero e o que o público vai viver a partir do nome e do banner (EVT-189). Criar grava as tags do campo. Até 20/11/2026 havia o campo aberto "Como é o evento", de onde as tags saíam. _(pages/CriarEvento.tsx, data/tags-do-evento.ts)_
- **EVT-98** Escolhidos os dias (um ou vários), aparece "Como o evento acontece" (controle segmentado do DS, sem texto de apoio) num fundo `bg-secondary` que guarda tudo o que vem depois do campo de dias; o campo de dias fica fora dele. Opções: "Direto, do início ao fim" ("Um horário" num dia só, padrão), que pede o horário de início e de fim, ou "Em sessões" ("Em largadas" no esportivo), que tira os horários gerais deslizando e mostra ali o cronograma (EVT-89), com ao menos uma sessão ("Adicione ao menos uma sessão."). Em sessões, o evento começa na primeira sessão e termina no fim da última; num dia só também dá para ter várias sessões. Direto, as sessões não são gravadas. Mudar os dias com sessões fora do novo intervalo avisa no rodapé do calendário antes do Aplicar ("2 sessões ficam fora destes dias e saem ao aplicar."). _(pages/CriarEvento.tsx, components/periodo-do-evento.tsx)_ Desde 14/12/2026, "Como o evento acontece" vem antes dos dias, em abas sublinhadas do DS: **Um período** ("Acontece uma vez, com um começo e um fim. Quem compra vê um horário só.") e **Várias sessões** ("Várias largadas" no esportivo), com o texto de apoio de cada uma, sem o fundo `bg-secondary` em volta; os horários aparecem embaixo dos dias, lado a lado. Desde 14/12/2026 o show ou festa tem a terceira aba, **Recorrente** (EVT-171); o futebol não tem abas (um dia só, EVT-174). **Desde 18/12/2026 não existe mais escolha de formato** (abas, caixa ou botão, todas tentadas e descartadas no mesmo dia). ~~O evento sempre tem sessões: dita a data e a hora de início, nasce a caixa das sessões.~~ Ainda em 18/12/2026, depois da reunião com o Wander ("eu não colocaria de cara porque a maioria dos eventos não tem sessões; eu deixaria um acionável aí, e viria com isso daí após o clique; toma muito espaço da tela e talvez eu nem precise dela") e do pedido do Victor ("a sessão só aparece via ativador, então primeiro tenho que ter um botão para dividir em sessões"): **o evento nasce com um horário só**. Dita a data e a hora de início, aparece dentro do cartão "Quando", embaixo dos horários, o botão **"Dividir em sessões"** (saiu em 20/12/2026, EVT-215: as sessões vêm do cartão "Datas específicas" e moram na parte 2, numa seção com título "Sessões", ou "Largadas" no esportivo) ("Dividir em largadas" no esportivo; no futebol não existe). Clicado, ele some e nasce **uma caixa própria embaixo e fora do cartão "Quando"**, sem título, com o cronograma já trazendo a primeira sessão, que é o próprio início do evento; dali a pessoa soma horários no dia ("Adicionar horário") e dias (a linha de cada dia do período). Os horários do evento **não saem** quando há sessões: primeiro se diz quando o evento inteiro acontece, depois como ele se divide. Não há mais "Voltar para um horário só". O recorrente segue desligado (`MOSTRAR_RECORRENTE`) e, quando ligar, precisa de um controle próprio. Desde 18/12/2026 a caixa das sessões não some mais quando o dia fica sem nenhum horário: a linha do dia continua lá, com o convite. **Em aberto**: ~~mudar o horário de início depois não mexe na primeira sessão já criada;~~ (resolvido em 20/12/2026: a primeira sessão não nasce mais do início, EVT-219) tirar a última sessão deixa o evento sem nenhuma, e é o erro de criar que avisa; e não há caminho de volta depois de dividir, porque o "Voltar para um horário só" foi tirado antes de o botão existir.
- **EVT-99** Organização sem evento mostra Eventos vazio ("Nenhum evento ainda"), sem herdar os eventos da organização anterior. _(data/eventos.ts, data/vendas.ts)_
- **EVT-100** Organização sem evento: Eventos mostra só o título, o subtítulo e o vazio com "Criar evento". Os números do topo, o "Criar evento" do cabeçalho, a busca e a ordenação saem deslizando e voltam quando há evento. _(pages/Eventos.tsx)_
- **EVT-65** (busca a partir de 3 letras e local escolhido em cartão desde 14/12/2026, EVT-179) ~~Local e Cidade são campos separados~~ Local é um campo só, com busca de endereço (API; no protótipo, `buscarLocais` simulada em `data/opcoes-evento.ts`), conforme UI-FRM-004: a partir de 2 letras busca; a lista abre só com resultados; "Buscando…" e "Nenhum local encontrado" aparecem dentro do campo; escolher um local leva "Local, Cidade" inteiro para o campo, sem nada no hint. A descrição grava os parágrafos como foram digitados. Data e hora ficam em campos separados (UI-FRM-008): os dias no calendário do período (EVT-88) e os horários em campos próprios de hora (24 h), nunca num seletor único de data e hora. _(pages/CriarEvento.tsx)_
- **EVT-67** ~~Data final: vazia, segue o início + 4 h, com a dica "Sugerida 4 h depois do início. Ajuste se precisar."; editada pela pessoa, deixa de seguir o início.~~ _(pages/CriarEvento.tsx)_ ~~Voltou a valer em 14/12/2026 no horário de fim, com 2 h no futebol (EVT-174).~~ **Fora de uso desde 18/12/2026** (pedido do Victor: "quando eu digito a data de início, não deve sugerir a de fim automaticamente"): o fim nasce vazio e só a pessoa o escreve, data e hora. O início mexe no fim em dois casos, que não são sugestão: no futebol, que é de um dia; e quando o fim já escrito ficaria para trás do novo início. A dica "Fim sugerido N h depois do início" saiu junto; a da virada ("Termina na madrugada do dia seguinte") fica, porque fala do que está escrito. O código da sugestão fica comentado em `components/periodo-do-evento.tsx`, e as props `fimSegueInicio`, `horasSugeridas` e `onFimAjustado` continuam na interface, sem efeito no campo em uso. _(components/periodo-do-evento.tsx, pages/CriarEvento.tsx)_
- **EVT-68** ~~Dropdowns opcionais (Campeonato, Programa de membros) mostram um × dentro do campo~~ Desde 21/11/2026, Campeonato ~~e Programa de membros são campos~~ é campo de busca da organização (EVT-133): apagar o texto volta ao vazio. O Programa de membros, desde 14/12/2026, é seleção de vários: desmarcar todos volta ao vazio (EVT-188). Campos com padrão (Moeda, Idade mínima, Política, Acesso por face) não voltam ao vazio: na Política, apagar e sair do campo devolve a escolhida. _(pages/CriarEvento.tsx, components/campo-opcao-da-organizacao.tsx)_
- **EVT-69** ~~O cabeçalho traz a prévia viva do ingresso~~ Removida (decisão Victor, 08/11/2026): a tela não tem prévia do ingresso. _(pages/CriarEvento.tsx)_
- **EVT-71** Cabeçalho da página e das seções só com título e, se preciso, subtítulo, sem sobretítulo nem número de seção (UI-VIS-014). A barra de ações (Cancelar, Criar evento) tem o fundo da página, `bg-primary_alt`, separada por borda, e ocupa a largura da área de conteúdo, fora do limite de 732 px do formulário (UI-VIS-009, UI-VIS-013). Informações não se separam por símbolo: os mapas de assentos mostram o nome e, como texto de apoio, os setores (UI-TXT-010). _(pages/CriarEvento.tsx, data/opcoes-evento.ts)_
- **EVT-72** Data e local dos eventos sem símbolo separador (UI-TXT-010): a data é uma frase do idioma ("6 de dezembro de 2026 às 16:00") e local e cidade vão separados por vírgula ("Estádio Nilton Santos, Rio de Janeiro, RJ"). Vale para Informações do evento, Visão geral e busca, que leem `dataLabel` e `local`. _(data/eventos.ts)_
- **EVT-73** No celular, os três cartões de métrica ficam empilhados, todos visíveis, com gráfico; no desktop, em três colunas. Sem faixa que rola para o lado nem seletor que esconde métricas (UI-MOB-004). _(pages/Eventos.tsx)_
- **EVT-74** Buscar e reordenar fazem os cartões de evento deslizarem até o novo lugar; o estado "Nenhum evento encontrado" entra e sai deslizando. Com movimento reduzido, só troca (UI-VIS-008). _(pages/Eventos.tsx)_
- ~~**EVT-136** A busca (até 320 px, à esquerda) e a ordenação (à direita) usam a barra comum das listas (`../components/tabela.tsx` `BarraDaLista`, BKS-111); no celular, empilham. A lista continua em grade de cartões com capa, não em tabela (EVT-06), e não pagina.~~ Substituída por EVT-142 em 22/11/2026.
- **EVT-142** Barra da lista de eventos (desde 22/11/2026): busca à esquerda (até 320 px) e, à direita, o filtro de status em botões segmentados do DS (Todos, Ativos, Rascunhos, Encerrados; Ativos são privado e publicado, como em EVT-02) e a ordenação (EVT-05), na barra comum das listas (`../components/tabela.tsx` `BarraDaLista`, BKS-111); no celular, empilham e o filtro ocupa a largura toda. A lista continua em grade de cartões com capa, não em tabela (EVT-06), e pagina com a paginação comum (BKS-114: aparece com mais de 10 eventos, 10 por página no padrão; buscar, filtrar ou reordenar volta à página 1). Filtro sem evento mostra "Nenhum evento com esse status." no cartão, sem botão (o filtro está logo acima); busca sem resultado segue EVT-40, e "Limpar busca" também volta o filtro a Todos. Até 22/11/2026 não havia filtro nem paginação. _(pages/Eventos.tsx)_
- **EVT-75** Textos da página em `data/textos-eventos.ts`: frases inteiras, plural pelo idioma ("1 evento ativo", "N eventos ativos"), datas, números e percentuais pelo locale. Períodos sem repetir o mês ("De 1 a 7 de nov."); eixo do gráfico com o mês só nas pontas. A busca tem 320 px no desktop para o placeholder caber inteiro (UI-TXT-009). _(data/textos-eventos.ts, components/CartaoMetrica.tsx)_
- **EVT-76** Enquanto o banco carrega, a página mostra esqueleto no subtítulo, nas métricas e na lista, nunca "0 eventos" nem "Nenhum evento encontrado". Se a sincronização falha depois de carregar, os dados ficam e aparece o aviso "Sem conexão com o banco: os números podem estar desatualizados. A página tenta de novo sozinha." (UI-EST-007). _(pages/Eventos.tsx)_ Desde 22/11/2026 o aviso é o Alert do DS (`AlertFloating`, cor de atenção), com o título "Sem conexão com o banco" e o texto "Os números podem estar desatualizados. A página tenta de novo sozinha."; antes era um parágrafo com fundo feito à mão.
- ~~**EVT-143** A curva dos cartões de métrica tem a cor da série, sempre a mesma (`utility-blue-500`, a primeira da paleta categórica, `relatorios/rules.md` REL-214): cor de série é identidade, não estado (UI-VIS-017). A tendência fica só no indicador embaixo (seta e frase em verde ou vermelho, EVT-03). Até 22/11/2026 a curva inteira ficava verde ou vermelha conforme a semana. _(components/CartaoMetrica.tsx)_~~ Substituída por EVT-158 em 22/11/2026.
- **EVT-158** A curva (barras desde EVT-161) dos cartões de métrica é verde (`fg-success-secondary`) e fica vermelha (`fg-error-secondary`) só quando a variação da semana é uma queda de 3% ou mais; a seta e a frase embaixo seguem a mesma cor (EVT-03). Decisão do Victor em 22/11/2026, que desfez a EVT-143 (curva azul de série). _(components/CartaoMetrica.tsx)_
- **EVT-159** "Publicar evento" bloqueado no rail do evento (rascunho sem abertura de vendas, EVT-130): o texto com link abaixo do botão saiu; o motivo "Programe a abertura de vendas para publicar." aparece num tooltip do DS ao passar o mouse ou focar o botão, sem link. O botão fica com aparência de desativado (opacidade 50%, cursor de bloqueado) mas focável (`aria-disabled`), para o tooltip abrir também pelo teclado, e não faz nada ao clicar. Desde 23/11/2026, pedido do Victor. _(components/Backstage.tsx, `SeletorDeStatus`)_
- **EVT-160** Campo Tags (show e festa, na criação e na edição, EVT-127): clicar ou focar o campo abre a lista com todas as tags que valem ~~para a categoria e~~ para a data do evento (CAT-18; desde 14/12/2026 a categoria não filtra, EVT-189), com o grupo de cada uma como apoio, para escolher sem digitar; digitar filtra a lista pelo nome e pelos termos, como antes. ~~A seta à direita do campo também abre e fecha a lista.~~ (Sem seta desde 14/12/2026, como o campo de fichas do Backstage, EVT-189.) Escolher adiciona a tag e limpa a busca. Antes a lista só abria depois de digitar e mostrava no máximo 30 tags. Desde 23/11/2026, pedido do Victor. _(pages/CriarEvento.tsx, `CampoDeTags`)_
- **EVT-161** Nos cartões de métrica com gráfico (Faturamento, Produtos e Ingressos, na lista de Eventos), a curva vira barras, desde 23/11/2026 (pedido do Victor): uma barra por dia, do zero até o valor, com a cor de EVT-158 (verde, ou vermelha na queda relevante); a barra do dia em foco fica cheia e as outras a 40%. O tooltip, que mostra o último dia por padrão, passa para a barra sob o mouse; o eixo de datas fica centrado nas barras. _(components/CartaoMetrica.tsx, `GraficoDiario`)_
- **EVT-162** Barras empilhadas por evento nos cartões de métrica da lista de Eventos, desde 23/11/2026 (feedback da Design Weekly de 23/11: "stacked bar, com tons de uma mesma cor por evento"): cada barra do dia empilha os eventos ativos, do mais forte (embaixo) ao mais claro, em tons da cor de EVT-158 (100%, 70%, 50%, 35% e 25%); o dia em foco ganha uma faixa de fundo. Embaixo do gráfico, a legenda lista cada evento com o ponto do tom, o nome (cortado, inteiro no `title`) e o valor dele no dia em foco. Com um evento só, volta a barra simples de EVT-161. _(components/CartaoMetrica.tsx, data/vendas.ts, `ritmoDaOrganizacao`)_
- **EVT-144** O esqueleto das métricas tem os blocos do cartão real nas mesmas alturas (rótulo, valor e período, tooltip, curva, eixo e rodapé): 391 px, como o cartão em 1440 px, e a tela não pula quando os números chegam (UI-EST-007). Antes era um bloco de 352 px, 40 px menor. _(components/CartaoMetrica.tsx `EsqueletoDaMetrica`)_
- **EVT-77** O cartão de evento mostra o contorno de foco quando o botão que o cobre recebe foco pelo teclado (WCAG 2.4.7). Títulos escondidos visualmente organizam a página: "Resumo das vendas dos eventos ativos" e "Lista de eventos". _(pages/Eventos.tsx)_
- **EVT-78** Moeda e números pelo idioma (`useFormatos` em `data/textos-eventos.ts`): ritmo compacto "R$ 8,4 mil", sem o "K"; rótulos de ordenação, status e tipo de evento vêm dos textos da página (UI-TXT-009). _(data/textos-eventos.ts)_
- **EVT-70** Textos da tela em `data/textos-criar-evento.ts`: frases inteiras com variáveis nomeadas, vocabulário por tipo em frases completas e datas pelo locale do contexto (UI-TXT-009). `DateTimePicker` recebe `textos` por idioma. _(data/textos-criar-evento.ts)_
- **EVT-66** Textos de ajuda só repetem o que a especificação diz; regra não confirmada (o que cada configuração avançada faz na compra) não aparece na tela. _(pages/CriarEvento.tsx)_
- **EVT-138** Criar e editar evento protegem o que foi preenchido também fora do Cancelar (desde 22/11/2026, T6). Com alteração, qualquer link da tela para outra página (rail da organização, menu do evento, gaveta do celular, "Visão geral" da edição) abre a mesma confirmação de EVT-64 ("Descartar o evento?" ou "Descartar as alterações?", com "As alterações não salvas serão perdidas."); "Descartar" segue para onde a pessoa ia e "Continuar editando" fica na tela. Recarregar ou fechar a aba mostra o aviso do navegador. Link com Ctrl, ⌘ ou para outra aba não pergunta. O voltar do navegador ainda não pergunta (ver Em aberto). Trocar de evento pela shell também pergunta: EVT-149. _(pages/CriarEvento.tsx)_
- **EVT-139** Barra de ações no celular (abaixo de 640 px, desde 22/11/2026): a instrução de EVT-93 numa linha (corta com reticências se não couber) e, embaixo, os dois botões lado a lado, na largura toda. A partir de 640 px, tudo numa linha, com os botões à direita. Antes, em 390 px, a barra quebrava em três linhas desalinhadas (117 px de altura); agora tem 97 px. _(pages/CriarEvento.tsx)_
- **EVT-140** ~~Um desenho só para enviar imagem na criação (desde 22/11/2026): o banner no celular (EVT-80) e o Mapa vazios usam a mesma caixa enxuta, com o ícone à esquerda, o título ("Enviar o banner", "Enviar o mapa"), o texto de apoio e as partículas; a caixa inteira é o botão e aceita arrastar. No desktop, o banner continua no bloco 4:5 (EVT-79). O mapa também recusa o que não é PNG, JPG ou WebP, com o aviso "Escolha uma imagem PNG, JPG ou WebP para o mapa." (EVT-63). Antes, o mapa usava a área de envio genérica do DS, com outro desenho.~~ Substituída em 14/12/2026: o banner no celular é o pôster pequeno (EVT-80) e o mapa tem as duas opções lado a lado (EVT-184); a caixa enxuta saiu do código. O aviso de formato do mapa continua. _(components/campo-banner.tsx, components/campo-do-mapa.tsx)_
- **EVT-141** Modais de edição da criação não fecham com clique fora quando têm o que perder (desde 22/11/2026, T6): o recorte do banner nunca fecha assim (só Cancelar, X ou Esc, EVT-81); "Nova sessão" fecha com clique fora só enquanto nada foi escolhido. _(components/campo-banner.tsx, components/cronograma-de-sessoes.tsx)_
- **EVT-145** Campo com erro tem o mesmo contorno em toda a criação (desde 22/11/2026): Local, times, categoria, modalidade e mapa de assentos (ComboBox e Select do DS) ficam com o contorno de erro do Input do DS (`error_subtle` e, com foco, `ring-2 ring-error`), além do texto de apoio vermelho. Antes, nesses campos só o texto ficava vermelho e o contorno continuava o normal. _(components/campo-opcao-da-organizacao.tsx `CONTORNO_DE_ERRO`, pages/CriarEvento.tsx)_
- **EVT-163** Tipo de evento antes do nome, trocável na criação (desde 23/11/2026, feedback da reunião de design de 23/11: "perguntar que evento está sendo criado e deixar trocar depois, caso a pessoa tenha clicado errado"; substitui EVT-51). O primeiro campo do cartão "Informações do evento" é **Tipo de evento** (Select do DS, obrigatório), já com o tipo escolhido no menu "Criar evento" (EVT-50). Trocar muda os campos do tipo na hora, sem remontar a tela: o título segue o tipo ("Criar evento de futebol", "Criar evento de entretenimento", "Criar evento esportivo") e a URL acompanha (`?tipo=`, sem entrar no histórico). Nome, datas e sessões, local e entradas, descrição, banners, vídeo, venda e mapa continuam. Os campos que só existem num tipo (times, campeonato e programa de membros; categoria e tags; modalidade) ficam guardados no formulário e voltam se a pessoa voltar ao tipo; só os do tipo escolhido são gravados. Abaixo do campo, na largura do cartão, o aviso diz o que muda: o que o tipo novo pede ("Futebol pede os times da partida.", "Entretenimento pede a categoria; as tags são opcionais.", "Evento esportivo pede a modalidade, e as sessões viram largadas."), o que ficou guardado do anterior, quando havia algo preenchido ("Os times ficam guardados se você voltar para Futebol."), e "Nome, datas, local, descrição e banners continuam.". Só trocar o tipo não conta como preenchido para EVT-64. Trocar pela URL (outro item do menu) segue o mesmo caminho. Em Informações do evento, o campo aparece travado, com "O tipo se escolhe na criação e não muda depois." (ver Em aberto). O cursor continua no nome ao abrir (EVT-87). _(pages/CriarEvento.tsx, data/tipos-evento.ts, data/textos-criar-evento.ts)_ Desde 14/12/2026 ("Mude o atual para ficar igual ao novo"), o campo Tipo de evento saiu do formulário: o tipo vem do menu "Criar evento" (EVT-50) e da URL, e o título diz qual é. Trocar pela URL continua mantendo o que foi preenchido. Ver Em aberto.
- **EVT-164** ~~Vários banners (desde 23/11/2026, feedback da reunião de design de 23/11): até 5, todos no recorte ~~4:5~~ 3:4 do modal de EVT-81. O primeiro é o **principal**: vira a capa (`capa`, como antes, e quem só lê `capa` não muda) e é o que a leitura automática das tags olha (EVT-128); os outros vão, recortados e na ordem, em `Evento.bannersAdicionais`. ~~Embaixo do banner em foco ficam o nome ("Banner principal", "Banner 2"…) e o arquivo, as ações dele~~ Desde 14/12/2026 (EVT-185) as ações do banner em foco (Ajustar recorte, "Tornar principal" fora do primeiro, Trocar imagem, Remover) ficam sobre a imagem, e o principal leva o selo "Principal" quando há mais de um; embaixo, a fileira de miniaturas: clicar põe o banner em foco (contorno de seleção) e o quadro tracejado com "+" acrescenta outro (clique ou arrastar), até o máximo. Tornar principal leva o banner para o primeiro lugar, sem mudar a ordem dos outros. No celular, ~~a caixa enxuta de EVT-80~~ o pôster pequeno de EVT-80 mostra o banner em foco, com as mesmas ações, e as miniaturas logo abaixo. No desktop, a largura do banner desconta a fileira (a coluna continua cabendo acima da barra de Criar evento). Na edição, os banners gravados voltam como recortes inteiros e só são regravados se mudarem (como a capa, EVT-125).~~ Substituída em 14/12/2026 por EVT-191 (banner e galeria "Fotos e vídeos" do Backstage local). Segue valendo: a capa é o que a leitura das tags olha, os extras vão recortados e na ordem em `Evento.bannersAdicionais`, e na edição voltam como recortes inteiros, regravados só se mudarem. _(components/campo-banner.tsx, pages/CriarEvento.tsx)_
- **EVT-165** ~~Vídeo opcional (desde 23/11/2026, feedback da reunião de design de 23/11), no fim do cartão da página do evento: campo **Vídeo** (Input do DS, com ícone) que aceita o link do YouTube (watch, youtu.be, shorts, embed, live) ou do Vimeo. Vazio, a dica diz "Opcional. Cole o link de um vídeo do YouTube ou do Vimeo."; reconhecido, "Vídeo do YouTube. Aparece na página do evento, depois dos banners."; outro link, o erro "Cole um link do YouTube ou do Vimeo." (bloqueia criar e salvar, EVT-93). Grava `Evento.video` (`url` e `origem`). Só link, sem envio de arquivo: o banco do protótipo guarda tudo no navegador e um vídeo curto já passa do espaço dele; o link também dispensa conversão e hospedagem.~~ Desde 14/12/2026 o campo saiu: vídeo entra como arquivo na galeria "Fotos e vídeos" (EVT-191). Evento que gravou um link segue com ele (a edição não mostra o campo, e salvar não apaga). _(pages/CriarEvento.tsx, data/video-do-evento.ts)_
- **EVT-166** Entradas do local (desde 23/11/2026, feedback da reunião de design de 23/11), logo depois do Local, opcionais: "Entradas do local", com o apoio "Opcional. Os portões por onde o público entra; os grupos de ingressos mostram essas entradas.", uma linha por entrada com o nome no Input do DS ("Ex.: Portão A", renomeia no próprio campo) e a lixeira para remover, e "Adicionar entrada", que cria a linha e põe o cursor nela. Nome repetido (sem diferenciar maiúsculas) marca as duas linhas com "Já há uma entrada com esse nome." e bloqueia criar e salvar; linha vazia não é gravada. Grava `Evento.entradas` (id e nome). Os grupos de ingressos oferecem essas entradas em "Acesso na portaria" (`itens/rules.md` ITM-162). _(components/campo-entradas.tsx, pages/CriarEvento.tsx)_ **Saiu do cadastro em 14/12/2026** (pedido do Victor): o campo não aparece mais em Criar evento nem na edição, e a validação de nome repetido saiu junto (EVT-93 não lista mais "entradas"). As entradas que um evento já tem continuam gravadas: o formulário as carrega e as devolve ao salvar, sem mostrar. `components/campo-entradas.tsx` fica no repositório, sem uso na página.
- **EVT-167** O tipo `show` se chama **Entretenimento** na interface (desde 23/11/2026, reunião de design de 23/11: "cabem N tipos de evento", não só show e festa): no menu "Criar evento" (EVT-50), no campo Tipo de evento (EVT-163), no título da criação ("Criar evento de entretenimento") e no vazio de Eventos em Categorias e tags (`categorias/rules.md` CAT-43). O id interno (`tipo=show`, `TipoEvento`) não muda. Nas regras anteriores, "show ou festa" quer dizer esse tipo. _(data/tipos-evento.ts, data/textos-eventos.ts)_ ~~Desde 14/12/2026 o tipo volta a se chamar **Show ou festa** ("Criar show ou festa"), como na especificação do cadastro; o vazio de Categorias e tags diz "Criar show ou festa" (`categorias/rules.md` CAT-43).~~ Desde 20/12/2026 (pedido do Victor) o tipo volta a se chamar **Entretenimento** no menu "Criar evento", no título da criação ("Criar evento de entretenimento") e no menu que troca o tipo pelo título (EVT-201). Categorias e tags acompanha no mesmo dia: o vazio diz "Criar evento de entretenimento" e o subtítulo, "entretenimento escolhe entre as outras" (`categorias/rules.md` CAT-43).
- **EVT-168** Instagram do evento (desde 24/11/2026, pedido do Victor): campo opcional **Instagram do evento** (Input do DS com ícone de @), logo depois do Vídeo, na criação e na edição. Aceita "@perfil", "perfil" ou o link do perfil (instagram.com/perfil); grava só o nome do perfil, sem @, em `instagram`. Inválido: "Use o @ do perfil ou o link do Instagram.". Na página do evento do novo site, a seção "Instagram do evento" aparece só com perfil: o cartão "Siga @perfil" leva ao perfil. _(pages/CriarEvento.tsx, data/instagram-do-evento.ts; public/novo-site/evento-bff.js)_ **Fora do formulário desde 20/12/2026** (EVT-222, pedido do Victor): o campo fica comentado na página e a seção do novo site continua lendo o perfil já gravado.
- **EVT-169** Classificação etária é obrigatória (desde 24/11/2026): os eventos da seed nascem com `idadeMinima: 18`, e o novo site mostra a classificação gravada; evento antigo sem o dado aparece como 18 anos. _(src/plataforma/db/seed.ts, eventos-ingresse.ts; public/novo-site/ponte-backstage.js)_
- **EVT-170** Quarto tipo, **Evento recorrente** (desde 14/12/2026, POR-383), para parques, exposições e passeios abertos todo dia: no menu "Criar evento" e no campo Tipo de evento (EVT-163), com o título "Criar evento recorrente". Pede a Categoria como o Entretenimento, e o "Quando" vira a regra da recorrência (período, horários de cada dia da semana, duração da sessão e datas especiais, REC-10 a REC-13 e REC-16) no lugar do período e das sessões. Criar leva para Ingressos e produtos (REC-15), não para a Visão geral. Em Informações do evento, a regra aparece só para leitura (REC-14). Na lista de Eventos, a data do evento recorrente é a da próxima sessão (REC-02). Regras completas em `evento-recorrente/rules.md`. _(data/tipos-evento.ts, pages/CriarEvento.tsx, data/eventos.ts)_ Desde 14/12/2026, os horários se editam no painel de horários, com a prévia do mês (`evento-recorrente/rules.md` REC-18, REC-19). Substituída por EVT-171 em 14/12/2026: o recorrente saiu do menu e virou a aba Recorrente do show ou festa.
- **EVT-171** Recorrente é um formato, não um tipo (desde 14/12/2026, pedido do Victor: "a diferença de shows e festas e o recorrente é só o calendário"). No show ou festa, "Como o evento acontece" tem três abas: Um período, Várias sessões e **Recorrente** ("Abre todo dia ou em dias da semana, com os mesmos horários. Quem compra escolhe o dia e o horário."), com o campo de dias, o resumo e o painel de horários de REC-10 a REC-19. Trocar de aba leva os dias escolhidos junto. Só o show ou festa tem a aba; trocar para futebol ou esportivo volta para Um período. Desde 17/12/2026 a aba não aparece na criação (EVT-207), e a regra inteira continua no código. Na edição a aba não aparece: o evento recorrente mostra a regra só para leitura, sem abas (REC-14). O evento grava `tipo: "show"` com `recorrencia`; o que é recorrente lá embaixo (guia, Itens, Ingressos) já se decidia por `recorrencia`. Documentos antigos com `tipo: "recorrente"` são lidos como show (`src/plataforma/db/index.ts`). _(pages/CriarEvento.tsx, data/tipos-evento.ts, src/plataforma/modelo.ts)_
- **EVT-172** Show ou festa: _(fora da ficha contínua desde 20/12/2026: a categoria aceita até duas nas mesmas pílulas, ver EVT-222; o campo à parte vale só com `FICHA_CONTINUA` desligada)_ ~~**Subcategoria (Opcional)**~~ **Categoria secundária (Opcional)** (o nome do Backstage real desde 17/12/2026; o dado continua `evento.subcategoria`) ao lado da Categoria principal, com a mesma lista sem a principal. Travada enquanto não há principal ("Escolha a principal primeiro"); depois, ~~"Escolha a subcategoria"~~ "Escolha a categoria secundária", ~~com o X para limpar~~ com **Nenhuma** no topo da lista para voltar ao vazio (desde 14/12/2026, EVT-189). Trocar a principal pela que era a subcategoria limpa a subcategoria. Grava `evento.subcategoria`. _(pages/CriarEvento.tsx, src/plataforma/modelo.ts)_
- **EVT-173** Show ou festa: **Quantidade de ingressos** na Venda, com o apoio "O Decreto 13.108 obriga a mostrar na página do evento quantos ingressos foram colocados à venda e quantos são meia-entrada." e dois campos obrigatórios, "Total de ingressos (inclusive meias-entradas)" e "Quantidade de meias-entradas" (só números; sem meias, 0). Meias acima do total acusam na hora: "As meias não podem passar do total.". Grava `evento.quantidadeDeIngressos` (`total`, `meias`). Futebol e esportivo não têm o bloco. _(pages/CriarEvento.tsx)_
- **EVT-174** Horários do período (desde 14/12/2026, CEV-12 a CEV-15): "Começa às" e "Termina às" usam o seletor de hora padrão do Backstage (digitar ou escolher na lista de 15 em 15 min). O início nasce vazio. ~~Escolhido o início, o fim é sugerido 4 h depois (2 h no futebol), virando a meia-noite quando precisa (22:00 vira 02:00), com a dica "Sugerida 4 h depois do início. Ajuste se precisar."; a primeira vez que a pessoa escreve o fim, a sugestão para de vez naquele formulário.~~ Sem sugestão desde 18/12/2026 (EVT-67). ~~Futebol é um dia só: o campo diz "Escolha o dia", o calendário é de um mês e o rodapé diz "Escolha o dia do evento" com "Confirmar dia".~~ Desde EVT-221 o futebol tem o mesmo Quando dos outros tipos. _(components/periodo-do-evento.tsx, pages/CriarEvento.tsx)_
- **EVT-175** Cronograma de sessões em linhas por dia (desde 14/12/2026, CEV-18 a CEV-22): cada dia com sessão é uma linha com a folhinha deitada à esquerda ("Sáb 19 Dez 2026") e os horários de início em etiquetas do DS, cada uma com o X para remover (o X da Tag do DS, no lugar da lixeira do artefato), mais "Adicionar horário" na linha. "Adicionar sessão" abre o calendário do DS limitado aos dias do evento, com os dias que já têm sessão marcados; escolhido o dia, o campo de horário nasce na linha, com o cursor nele, e confirma com o ✓ ou Enter (Esc ou X descarta). Sessão repetida é recusada ("Já existe uma sessão nesse dia e horário."). ~~Sem sessão, o convite "Sem pelo menos uma sessão, o evento não pode ser criado. Adicione a primeira." (vira erro depois de tentar criar).~~ Desde 18/12/2026 esse convite saiu: os botões com as datas já convidam, e o erro de tentar criar sem sessão se diz embaixo do cronograma. Mostra 10 dias por vez, com "Carregar mais (N dias)". Num evento de um dia, ~~"Adicionar sessão"~~ o botão some depois da primeira linha; ~~desde 18/12/2026 ele é o mesmo botão com a data dos outros dias ("+ Sáb, 19 de Dez") e não mais um "Adicionar sessão" de largura inteira, que virava uma faixa atravessada no cartão.~~ Desde 18/12/2026 (referências do Pinterest, o editor de "working hours") não há mais botão de dia nenhum: **todo dia do período é uma linha**, numa grade de duas colunas, a data numa coluna de largura fixa (6,5 rem, "Sáb, 19" em `text-primary` e o mês em `text-tertiary`) e os horários alinhados na coluna da direita, com uma linha fina (`border-secondary`) entre os dias e nenhuma na última. Dia sem horário fica com a data em `text-tertiary` e "+ Adicionar horário" sem moldura (`link-gray`), que começa na mesma coluna das etiquetas; dia com horários mostra as etiquetas e, no fim da fila, só o "+" (`ButtonUtility`, com o dia no tooltip), porque o texto repetido em toda linha virava ruído. Acima de sete dias não há mais calendário: as linhas é que rolam, 10 por vez. A sessão grava só o início (`Sessao.fim` vazio, Itens mostra só o início); o fim do evento é a última sessão mais 4 h. Sessões gravadas antes com fim continuam com ele. _(components/cronograma-de-sessoes.tsx, pages/CriarEvento.tsx)_
- **EVT-176** Futebol (desde 14/12/2026, CEV-03 a CEV-07): ~~sem campo de nome; no lugar do título fica o confronto~~ o campo do nome recebe o confronto escrito (desde 17/12/2026 ele é editável, EVT-200), "Mandante x Visitante" e, com campeonato, "Mandante x Visitante - Campeonato" (antes dos times, "Escolha o time mandante e o visitante" em cinza). O cursor começa no time mandante. Os times se buscam: a lista abre a partir de 2 letras e mostra no máximo 10; sair do campo com texto que não virou time diz "Escolha um time da lista.". ~~A linha "Adicionar “…”" continua nos times (o protótipo só tem a própria organização e "A definir"; a especificação pede só a lista).~~ Desde 14/12/2026 os times são a lista do futebol brasileiro e não têm "Adicionar" (EVT-187). Sobre o evento tem só classificação e descrição (sem Vídeo); Venda, só limite e moeda (sem Política). Na edição, o nome só se remonta se trocar time ou campeonato. _(pages/CriarEvento.tsx, components/campo-opcao-da-organizacao.tsx)_
- **EVT-177** **Fora de uso desde 17/12/2026** (EVT-204): o texto montado na página não entra mais em lugar nenhum, nem sem Claude. A função `montarDescricao` (com o `diaPorExtenso` que só ela usa) fica **comentada** no `pages/CriarEvento.tsx`, a pedido do Victor, enquanto ele não fecha a escolha entre a direção dele de 14/12 e a reunião de 16/12 (ver **Em aberto**). O que valia antes: ~~Show ou festa: a descrição chega escrita (desde 14/12/2026, CEV-32), montada com o que já foi preenchido assim que há nome~~ (desde 14/12/2026 nada se escreve sozinho, EVT-196) o texto montado com o que já foi preenchido é o que entra quando a pessoa envia o texto dela e não há Claude: "**Nome** acontece de 19 a 20 de dezembro, a partir das 22:00 no Local.", "Evento de Categoria com Gênero." e os títulos "Para quem é" (classificação), "Por que ir" (as tags do público) e "Como participar" ("Ingressos por esta página."). ~~A dica diz "Montado com o que você preencheu. Edite à vontade.". O rascunho acompanha o formulário até a pessoa escrever na descrição; dali em diante é dela. Na edição não há rascunho.~~ O texto da pessoa entra depois da abertura. ~~montada [...] assim que há nome~~ Desde 14/12/2026 o rascunho espera o nome e mais o local, a data ou a categoria, e entra pelas etapas do Backstage (EVT-190). Desde 14/12/2026 (EVT-194) quem escreve é o Claude; este texto montado vale só sem ele, e os títulos são `h2`, como no Backstage local. _(pages/CriarEvento.tsx)_
- **EVT-178** **Limite por usuário** obrigatório na criação do show ou festa e do futebol (desde 14/12/2026, CEV-34; antes EVT-57): número maior que zero, com o apoio "Quantos itens uma pessoa pode comprar neste evento." (desde 14/12/2026 no ícone de ajuda do campo, com o placeholder "Defina um limite", EVT-183); vazio, "Defina o limite de itens por comprador.". "Mais opções" (desde 14/12/2026 um botão grudado no campo, como na especificação) abre no lugar os limites por tipo de ingresso (Inteira, Meia-entrada, Gratuidade e, no futebol, Sócio-torcedor), opcionais: vazio segue o limite por usuário. Grava `evento.limites` (`geral` e `porCategoria`), os mesmos de Itens › Configurações de ingressos (ITM-67). A moeda se chama "Real brasileiro (R$)". _(pages/CriarEvento.tsx, data/opcoes-evento.ts)_
- **EVT-179** Local (desde 14/12/2026, CEV-25 a CEV-27): a busca começa com 3 letras ("Digite ao menos 3 letras." antes disso). Escolhido, o local vira um cartão com o nome (cortado em 30 letras, inteiro no title), a cidade, **Renomear** (troca o nome no lugar; vazio ou igual volta ao da busca) e o X, que volta à busca com o cursor nela. ~~Embaixo, "Ver no mapa" abre o Google Maps numa aba nova, buscando "nome, cidade".~~ (saiu em 20/12/2026: embaixo do local fica só o "Adicionar mapa do lugar", EVT-222) Sair da busca com texto que não virou local limpa o campo. O nome renomeado é o que fica gravado em `evento.local`. _(pages/CriarEvento.tsx, data/opcoes-evento.ts)_
- **EVT-180** Show ou festa: o campo Tags (EVT-127) se divide em dois (desde 14/12/2026, CEV-30): **Gênero musical (Opcional)**, ~~uma escolha só (escolher outro troca), que só aparece nas categorias de música (CAT-18) ou sem categoria~~ vários, em qualquer categoria (desde 14/12/2026, EVT-189), e **O que o público vai viver (Opcional)**, com ocasião, sazonais e comodidades, várias. ~~A leitura automática (EVT-128) sugere no máximo um gênero, e só com o campo de gênero vazio.~~ A leitura automática segue EVT-189. As duas listas gravam em `evento.tags`. _(pages/CriarEvento.tsx)_
- **EVT-181** Data ou hora de início que já passou (desde 14/12/2026, CEV-16): "A data de início já passou." ou "O horário de início já passou.". Na edição só conta se a pessoa mexeu no início: evento antigo não fica preso à própria data. _(pages/CriarEvento.tsx)_
- **EVT-182** Cabeçalho compacto na criação (desde 14/12/2026, pedido do Victor com os prints da especificação CEV): o título de verdade da página é o nome do evento (EVT-87), então o título da tela ("Criar evento de futebol", "Criar show ou festa") é menor: "← Eventos" é o voltar sm, na linha do sino e do Guia, e o título vem colado embaixo, em 24 px em qualquer largura. É uma exceção a BKS-101 e BKS-102 (`backstage/rules.md`). A edição (Informações do evento) segue o cabeçalho padrão. _(pages/CriarEvento.tsx, ../components/cabecalho-da-pagina.tsx `compacto`)_ O nome do evento (e o confronto do futebol) sobe na mesma medida: 24 px no celular, 36 px a partir de md e 48 px a partir de lg, na criação e na edição.
- **EVT-183** **Venda** como na especificação (desde 14/12/2026, pedido do Victor com os prints CEV p-12, p-13 e f-08): ~~em show ou festa e no esportivo, "Quantidade de ingressos" em cima (EVT-173) e uma linha separando; depois, Moeda e Limite por usuário lado a lado (no esportivo, só a Moeda), com "Mais opções" grudado no limite (EVT-178), e **Programa de membros (Opcional)** embaixo, fora do futebol (no futebol ele fica com os times, EVT-176).~~ Invertida em 17/12/2026 (EVT-199) e sem o programa de membros, que subiu para debaixo do nome (EVT-198): Moeda e Limite por usuário em cima, lado a lado (no esportivo, só a Moeda), com "Mais opções" grudado no limite (EVT-178); uma linha; e "Quantidade de ingressos" por último (EVT-173). No entretenimento, desde 20/12/2026, o **Programa de membros (Opcional)** fecha o primeiro bloco, embaixo da Moeda e do Limite (EVT-215). A Moeda mostra só o nome, sem a sigla ao lado (CEV-36). O programa fora do futebol grava em `Evento.programaMembrosId` (no futebol, em `partida`); no produto real é `membership_provider_ids`, de várias escolhas, e aqui é uma só. A Política saiu da criação (EVT-84). A linha entre a quantidade e o resto vem do print e contraria o "agrupar por espaço, sem divisores" das outras seções: confirmar. Na ficha contínua (EVT-222) a linha saiu, a Moeda foi para as configurações avançadas e o programa de membros voltou para debaixo do nome, atrás de um "+". _(pages/CriarEvento.tsx, @/plataforma modelo.ts)_
- **EVT-184** **Mapa (Opcional)** com dois caminhos lado a lado (desde 14/12/2026, CEV-38, prints p-15 e m-04): ~~"Clique para enviar uma imagem" ("Uma imagem, sem escolher lugar")~~ **"Envie uma imagem, sem escolher lugar"**, numa linha só, sem texto de apoio (desde 20/12/2026, pedido do Victor; quebra em duas partes parecidas só onde a metade do quadro não comporta a frase, como na edição e em 1024 px) e "Escolha ou cadastre um mapa" ("Quem compra escolhe área ou assento"), separados por "ou"; no celular, um embaixo do outro, com o "ou" entre duas linhas. ~~A imagem aceita arrastar e, enviada, aparece inteira com o nome, Trocar e Remover; remover volta às duas opções.~~ Desde 17/12/2026 os dois caminhos moram dentro de um quadro só, que é o mesmo cheio ou vazio (EVT-203). **"Escolha ou cadastre um mapa" fica bloqueado** (pedido do Victor em 14/12/2026): vai abrir um slideout de seleção do mapa de assentos, que ainda não existe. Evento que já tem mapa de assentos segue mostrando a lista dos mapas publicados, com "Cadastrar um mapa" (Mapas numa aba nova) e o X para voltar às opções. Desde 20/12/2026 (critique da ficha contínua, UI-LST-001), com mais de 7 mapas a lista vira busca ("Busque o mapa", ComboBox do DS, sem acento: "estadio" acha "Estádio"); sem nenhum mapa parecido, "Nenhum mapa com esse nome" aparece dentro do campo e a lista não abre (UI-FRM-004); sair sem escolher devolve o nome do mapa escolhido. Com 7 ou menos, segue o Select. _(components/campo-do-mapa.tsx, pages/CriarEvento.tsx)_
- **EVT-185** **Pôster** (desde 14/12/2026, CEV-07 e CEV-39, prints p-01, f-01 e m-02): 3:4 (1080 × 1440) no lugar do 4:5. Em cima dele, assim que há nome e categoria, o **endereço da página**, só leitura: `ingresse.com/<categoria>/<nome>` (no futebol a categoria é "futebol"; no show ou festa, a principal; sem acento, minúsculo e com hífen), com o fim em destaque, cortado com reticências, e **Copiar** ("Link copiado."). O olho da prévia da especificação ainda não existe. Enviado o banner, a imagem ocupa o quadro ~~e as ações ficam sobre ela, embaixo; com mouse, aparecem no hover ou no foco, e no toque ficam sempre. As miniaturas dos outros banners seguem logo abaixo (EVT-164)~~ (desde 14/12/2026, o rodapé e a galeria de EVT-191). No desktop, a largura da coluna sai da altura da tela ~~com o fator 0,75 do 3:4~~ (desde 14/12/2026, contando também as linhas da galeria, EVT-191). _(components/campo-banner.tsx, pages/CriarEvento.tsx)_
- **EVT-186** **Nome do evento quebra linha** (desde 14/12/2026, pedido do Victor: "quebra de linha sem elipses"): nome comprido aparece inteiro, em quantas linhas precisar, sem reticências nem rolagem de lado, na criação e na edição. O campo cresce com o texto (`field-sizing: content` do navegador; no Safari e no Firefox, a altura acompanha o texto e a largura da tela). Continua sendo uma linha só no dado (CEV-04): Enter não quebra, e quebra de linha colada vira espaço. O confronto do futebol já quebrava. _(pages/CriarEvento.tsx)_
- **EVT-187** **Times e campeonatos do futebol brasileiro, só da lista** (desde 14/12/2026, pedido do Victor: "pegue já a lista de todos os times do Brasil" e "todos os campeonatos no Brasil"; "como essas listas vêm do back, não posso selecionar algo fora da lista"). **Times:** a própria organização, "A definir" e os 246 clubes do Ranking Nacional de Clubes 2027 da CBF (masculino, publicado em 07/12/2026), na ordem do ranking. Nome repetido em outro estado leva o "-UF" ("Botafogo-SP", "Atlético-CE"); fica sem ele só o mais bem colocado, se está entre os 100 primeiros ("Botafogo"); alguns vão pelo nome com que são conhecidos ("Atlético Mineiro", "Athletico Paranaense", "Brasil de Pelotas"). **Campeonatos:** Série A, B, C e D, Copa do Brasil, Supercopa Rei, Libertadores, Sul-Americana, Recopa, as cinco copas regionais (Nordeste, Verde, Norte, Centro-Oeste e Sul-Sudeste), a primeira divisão dos 27 estados, cinco do feminino, cinco da base (Copa São Paulo de Futebol Júnior inclusive) e Amistoso; divisões de acesso estaduais ficam de fora. **Busca:** sem acento; primeiro o nome que começa com o que foi digitado, depois o que tem uma palavra começando assim, depois o resto, e dentro de cada grupo a ordem da lista ("bot" traz Botafogo, Botafogo-SP, Botafogo-PB); o apelido também acha ("Brasileirão", "Paulistão", "Copinha"). **Sem "Adicionar":** o que não está na lista mostra "Nenhum time com esse nome." ou "Nenhum campeonato com esse nome.", sem escolha; sair com texto solto diz "Escolha um time da lista." ou "Escolha um campeonato da lista.", e o campeonato, mesmo opcional, segura a criação até ser escolhido ou apagado (a barra de baixo mostra a instrução). Opções que a organização acrescentou antes continuam aparecendo. Em produção as duas listas vêm do back-end; aqui ficam em `data/futebol-do-brasil.ts`. _(data/futebol-do-brasil.ts, data/opcoes-evento.ts, components/campo-opcao-da-organizacao.tsx, pages/CriarEvento.tsx)_
- **EVT-188** **Programa de membros só da lista** (desde 14/12/2026, pedido do Victor: "sim, só a lista", e "inventa 4 programas de membro"): vem do back-end, como times e campeonatos (EVT-187), e vale o mesmo: sem "Adicionar"~~, "Nenhum programa com esse nome." quando a busca não acha, "Escolha um programa da lista." ao sair com texto solto, e o texto solto segura a criação (no futebol, depois do campeonato; nos outros tipos, depois do limite). O placeholder é "Busque o programa"~~. A lista do protótipo tem quatro programas fictícios, sem nome de clube nem de organização: **Sócio Torcedor**, **Clube de Vantagens**, **Assinatura Premium** e **Fã-clube Oficial**. Evento que gravou o antigo "Programa de membros da organização" segue mostrando esse nome. **Vários, como no Backstage local** (desde 14/12/2026, pedido do Victor: "sim, copiar os três"): o MultiSelect do DS, com o tooltip "Ao selecioná-los, os planos de cada programa poderão ser usados para configurar a visibilidade dos ingressos.". O campo diz a escolha: "Selecione um ou mais", o nome de um só ou "2 selecionados"; lista vazia, "Nenhum provedor de membros disponível"; a busca só aparece com mais de 7 programas; sem rodapé de "Reset" e "Select all" (o DS os escreve em inglês). Grava `programasMembrosIds` (no futebol, na partida); evento de antes com `programaMembrosId` abre com ele marcado e, salvo, passa para a lista. Sem texto solto, nada segura a criação. _(data/opcoes-evento.ts, pages/CriarEvento.tsx, src/plataforma/modelo.ts)_

- **EVT-189** **"Sobre o evento" do show ou festa copiado do Backstage local** (desde 14/12/2026, pedido do Victor: "acesse o link [criação de festa no Backstage local] e veja como você vai estruturando a cópia, incluindo a animação do campo de categoria, subcategoria, gênero e o que o usuário vai viver"). Ordem: **Idade mínima** (antes "Classificação indicativa"); **Categoria principal** e **Subcategoria (Opcional)** lado a lado; **Gênero musical (Opcional)**; **O que o público vai viver (Opcional)**; a descrição.
    - Categoria: as 10 do mapa do Grupo, Futebol e Esportes inclusive, com os nomes e os ícones do Backstage (Shows microfone, Festivais estrelas, Festas e baladas disco, Universitário capelo, Futebol troféu, Esportes medalha, Teatro paleta, Stand-up rosto, Kids e família quebra-cabeça, Feiras e exposições sacola). Placeholder "Escolha a categoria". O nome e o ícone saem de `data/icones-do-evento.ts` pelo id; o banco segue com os nomes dele.
    - Subcategoria: "Nenhuma" no topo, depois as outras categorias com ícone. "Escolha a principal primeiro" enquanto não há principal.
    - Gênero e o que o público vai viver: fichas com ícone, nome e X dentro da caixa, sem seta, sem limite de quantas. Placeholders "Busque ou escolha o gênero" e "Busque ou escolha o que o evento tem". Sem resultado: "Nenhum gênero com esse nome." e "Nada com esse nome.". O gênero aparece em qualquer categoria, com todos os gêneros; o que o público vai viver tem o grupo como apoio (Ocasião, Sazonal, Comodidade) e não oferece Clássico, Final nem Copa do Mundo. Sazonais seguem a janela da data (CAT-18).
    - Leitura automática: o nome espera 0,9 s depois da última tecla e só lê com 3 letras ou mais; o banner lê assim que muda, e os campos entram em "lendo" na hora (EVT-195). Enquanto lê, cada campo que vai mudar fica bloqueado, troca o placeholder pelo que procura ("Encontrando a categoria ideal…", "Vendo se cabe uma segunda categoria…", "Descobrindo o que vai tocar…", "Vendo o que o público vai viver…") e ~~uma borda com dois traços dá a volta no contorno (cor do token `bg-brand-solid`, 1,8 s por volta, entra e sai em fade de 0,45 s; parada com "reduzir movimento")~~ **um skeleton cobre o campo** (desde 20/12/2026, pedido do Victor: "no lugar da borda, conseguimos fazer um efeito semelhante a um skeleton por cima do campo?"): um bloco no formato da caixa do campo, sem o rótulo, com um brilho que atravessa da esquerda para a direita a cada 1,6 s. No claro, `bg-secondary_alt` com brilho `bg-primary`; no escuro, `bg-secondary` com brilho `bg-tertiary`. **Transparente** (no mesmo dia, pedido do Victor: "só deixe transparente para conseguir ver os itens atrás"): o bloco com 35% da cor e o brilho com 55%, e o campo de baixo aparece através dele, com as pílulas e o texto do que a leitura procura; ~~opaco, cobrindo o campo inteiro~~. **Na categoria, linha por linha** (no mesmo dia, pedido do Victor: "o efeito pegue linha por linha para não cobrir partes sem categorias"): um bloco por linha de pílulas, da primeira à última pílula dela, e a sobra à direita da última fica de fora. As linhas são medidas quando o skeleton aparece e de novo quando a largura muda (390 px tem cinco linhas). O brilho anda na largura do campo inteiro, então passa pelas linhas no mesmo lugar que nos outros campos. Os brilhos de todos os campos andam no mesmo compasso, como uma luz só passando pelo formulário. Entra e sai em fade (a duração base da criação) e, ao sair, revela o campo já preenchido; com "reduzir movimento" o bloco fica parado, sem brilho. A borda fica em `components/campo-sugerindo.tsx` como `BordaQueAnda`, sem uso. O leitor de tela ouve a mesma frase.
    - Dono de cada campo: o que a leitura escreveu continua dela e pode ser trocado por um palpite melhor; a pessoa mexeu, o campo é da pessoa e a leitura não muda mais (campo esvaziado volta a ser da leitura). Os quatro são julgados um a um. A principal e a subcategoria saem das categorias que o texto cita, da mais específica para a mais ampla (CAT-05). Campo da leitura que a resposta nova não preenche fica vazio. As marcações e as categorias do rascunho do Claude (EVT-194) entram pela mesma regra.
    - Visto no Backstage local (awa-backstage-web, 14/12/2026): `suggesting-field`, `event-category-field`, `event-tags-field`, `useEventFieldSuggestions`. A leitura do protótipo é a de EVT-97 (embedding e termos), não um modelo, e dura no mínimo 2 s. _(pages/CriarEvento.tsx, components/campo-sugerindo.tsx, data/icones-do-evento.ts, src/plataforma/categorias.ts)_

- **EVT-190** **Etapas do Backstage enquanto a descrição é escrita** (desde 14/12/2026, mesmo pedido de EVT-189; desde 17/12/2026 elas rodam no **aprimorar**, EVT-204, e a primeira é "Lendo o que você escreveu…", 1,1 s, com "Gerando descrição…" virando "Aprimorando a descrição…"; sem resposta do modelo a sequência para no fim da etapa da vez, sem "Tudo pronto!"). ~~O rascunho de EVT-177 espera o nome e mais o local, a data ou a categoria. Quando o formulário muda (1,2 s depois de digitar o nome ou o Instagram; 0,15 s depois de uma escolha),~~ Quando a pessoa envia o texto na caixa do "Sobre" (EVT-196), o texto da caixa recua (opacidade 30%, desfoque de 4 px, bloqueado; desde 20/12/2026 só a barra e o texto recuam, e a borda da caixa fica nítida, pedido do Victor: "durante o aprimoramento, não esconda a borda"; o rodapé com o botão de aprimorar some, guardando o lugar, pedido do Victor: "esconda o botão durante o loading") e por cima dele, com brasas na cor da marca subindo do pé da caixa, um aviso troca a cada etapa: "Extraindo texto da imagem do evento…" (só com banner, 1,2 s), "Lendo as tags…" (1,1 s), "Lendo o local e a data do evento…" (1,8 s), "Destacando diferenciais do evento…" (1,3 s), "Gerando descrição…" (1,1 s), ~~"Otimizando para busca e IA…" (1,6 s)~~ "Otimizando para IA e buscadores…" (2,4 s, desde o critique de 21/12/2026) e "Tudo pronto!" com o check (0,9 s). Com o Claude ainda escrevendo, a sequência dá a volta a partir de "Destacando diferenciais do evento…" (EVT-194). O texto novo entra no editor de apagado e desfocado para nítido em 1,1 s. ~~Mudança no meio recomeça a sequência. Com o texto da pessoa, aparece **Gerar de novo** (varinha) no canto da caixa: o rascunho volta a acompanhar o formulário e guarda o que ela escreveu, depois da abertura. Sem nome, o botão fica desativado e o texto de apoio diz "Dê um nome ao evento para a gente montar o rascunho.".~~ O **Gerar de novo** saiu de dentro da caixa (cobria a última linha) e volta para a caixa de prompt (EVT-196). _(pages/CriarEvento.tsx, components/campo-de-brasas.tsx, ../components/descricao-rica.tsx)_

- **EVT-191** **Banner e "Fotos e vídeos" copiados do Backstage local** (desde 14/12/2026, pedido do Victor: "sim, copiar os três"; visto em awa-backstage-web, `event-banner-field` e `media-crop-modal`). A capa e até **8** fotos ou vídeos depois dela (antes, até 5 banners, EVT-164).
    - **Quadro**: só prévia, não controle. Com mais de uma peça, setas sobre a imagem ("Imagem anterior", "Próxima imagem", somem nas pontas) e o contador "2 de 4" no canto; a troca desliza em 0,22 s (com "reduzir movimento", esmaece). Vídeo no quadro toca mudo, em loop, com os controles do navegador (parado com "reduzir movimento"). Soltar uma imagem no quadro troca o banner.
    - **Rodapé** do quadro, numa linha: ~~o nome do arquivo~~ a descrição da imagem (desde o critique de 21/12/2026, ver "Critique com o Wander") e dois ícones da peça que está à vista, **Trocar** ("Trocar banner", "Trocar imagem", "Trocar vídeo") e **Remover** ("Remover banner", "Remover imagem", "Remover vídeo"). Remover o banner pede confirmação ("Remover banner?", "O banner deixará de ser exibido neste evento. Você pode adicionar outro depois.", "Remover"); as outras peças saem direto. Sem banner a galeria some (o que estava nela fica guardado e volta com outro banner).
    - **Galeria**: aparece com o banner. "Fotos e vídeos" com a conta "3/8"; a fileira, em 4 colunas, começa pela capa (selo "Capa") e mostra o vídeo com o ícone de play; tocar numa peça leva o quadro até ela; o X no canto tira a peça (com mouse, aparece no hover ou no foco; no toque, sempre). No fim, a célula tracejada com "+" ("Adicionar foto ou vídeo") abre o seletor com várias de uma vez e aceita arrastar; some com 8. Fotos PNG, JPG ou WebP até 10 MB; vídeos MP4, WebM ou MOV até 100 MB. A linha embaixo diz "Fotos até 10 MB e vídeos até 100 MB." e, numa recusa, a primeira delas: "lista.txt não é foto nem vídeo.", "Foto.jpg passou do tamanho máximo.", "Cabem oito peças. Foto.jpg ficou de fora." (o lote entra até o teto). No Backstage os tetos ficam dentro do "+" em 10 px; aqui o mínimo é 14 px, então foram para a linha.
    - **Enquadrar**: foto passa pelo modal antes de entrar ("Enquadrar o banner", "Enquadrar a foto" ou, com várias, "Enquadrar as fotos"), com "Proporção 3:4" e, com várias, "1 de 3", as setas "Foto anterior" e "Próxima foto" e as miniaturas ("Ir para …"); **Concluir** guarda todas, a que não foi aberta com o recorte central. Vídeo entra inteiro, sem passar pelo modal. O recorte é o do DS (arrastar a área); o zoom e o giro do Backstage ficaram de fora. Não há mais "Ajustar recorte" nem "Tornar principal" (EVT-82, EVT-164): para mudar o recorte, troca-se a peça.
    - **Coluna no desktop**: a largura sai da altura da tela descontando o que não cresce (endereço, rodapé, títulos, Instagram e a barra de ações, 22rem) e dividindo por 4/3 mais um quarto por linha da galeria, para o Instagram ficar acima da barra com a galeria cheia. No celular, o pôster fica com até 180 px no centro e a galeria na largura da coluna.
    - **Gravação no protótipo**: a capa grava em 1080 × 1440; as fotos da galeria, em 720 × 960 (o banco vive no navegador e 8 fotos no tamanho da capa passariam do espaço). Os vídeos não gravam: só valem na tela, até sair dela. O campo Vídeo por link saiu (EVT-165). _(components/campo-banner.tsx, pages/CriarEvento.tsx)_

- **EVT-192** **Moeda com as seis do Backstage local** (desde 14/12/2026, mesmo pedido): Real brasileiro (R$), Dólar americano (US$), Euro (€), Peso mexicano (MX$), Peso uruguaio ($U) e Libra esterlina (£), nessa ordem. Vêm do back-end (simulado, EVT-62). _(data/opcoes-evento.ts)_

- **EVT-193** **Caixa da descrição com teto, seleção visível e blocos separados** (desde 14/12/2026, pedido do Victor: "A descrição tem que ter uma altura máxima", "Só o text area, além disso quando seleciono o texto mal da para ver" e "A geração da descrição tem que ter pulo de parágrafo"). Vale no editor rico compartilhado (`../components/descricao-rica.tsx`): criar e editar evento, termos de uso (TDU-10) e descrição do ingresso (ITM-21).
    - Só a área de texto tem teto: 400 px, como no editor do Backstage local (`max-h-[400px] overflow-y-auto`). Passou disso, rola por dentro, e a barra de formatação fica parada em cima. A alça de redimensionar também para nos 400 px; o mínimo segue 160 px.
    - **No Criar evento a área de texto tem altura fixa, 280 px** (desde 20/12/2026, pedido do Victor: "mantenha a altura constante do campo, não fique variando quando entra no loading"): antes ela crescia com o texto até os 400 px, e o texto aprimorado, de outro tamanho, fazia a caixa pular (de 489 para 369 px num texto longo). Texto maior rola por dentro; a alça ainda puxa até os 400 px. _(components/descricao-rica.tsx, `h-70` com o modelo)_
    - Seleção com a cor do navegador (`Highlight`), a mesma dos outros campos. A do DS é 10% da cor da marca, que no tema do Backstage é neutra e some no fundo.
    - Respiro entre blocos: 12 px entre parágrafos, listas e títulos, 20 px antes de um título e 4 px entre itens de lista. O Backstage local usa 8 px entre parágrafos; aqui o texto é de 16 px e o rascunho vem em blocos curtos, então ficaram 12. _(../components/descricao-rica.tsx)_

- **EVT-194** **Rascunho da descrição escrito pelo Claude com o prompt do Backstage** (desde 14/12/2026, pedido do Victor: "O prompt certo para gerar a descrição é esse", o mesmo de `scripts/dev-ai-draft.mjs` no awa-backstage-web). O prompt está palavra por palavra em `ia-local/descricao-do-evento.ts` (mudou o prompt, muda lá e aqui). A única diferença: o cartaz vai anexado à mensagem, em vez de um arquivo que o Claude abre.
    - O que o Claude lê: os campos preenchidos, com os nomes do Backstage (`nome`, `onde` com o local e a cidade, `quando` em dd/mm/aaaa, `começa_às`, `termina_às`, `sessões`, `categoria`, `classificação`, `gêneros`, `o_evento_tem`, `instagram` e `o_que_o_produtor_escreveu`, que é ~~o texto da pessoa guardado pelo **Gerar de novo**~~ o texto enviado na caixa do "Sobre", EVT-196); a capa recortada; as marcações que o evento pode ter (gênero, ocasião, sazonal da janela da data e comodidade, sem Clássico, Final e Copa do Mundo) e os ids das 10 categorias.
    - O que volta: o HTML (`h2`, `p`, `ul`, `li`, `strong`), as marcações e até duas categorias. Marcação ou categoria fora da lista é descartada. As duas entram nos campos pela regra de dono de EVT-189, a mesma porta da leitura automática; grupo que veio vazio não mexe no campo. O que isso muda no formulário não pede outro rascunho: o Claude já sabia o que marcou.
    - Quando pede: ~~como em EVT-190, mas o rascunho se refaz quando muda qualquer coisa que o Claude lê (o fim, a cidade e a capa inclusive), e não só o que o texto montado usa.~~ ~~só quando a pessoa envia o texto (EVT-196).~~ Desde 17/12/2026, só quando a pessoa clica em **Aprimorar descrição** (EVT-204). Pedido novo cancela o anterior e encerra o processo do Claude.
    - Espera: as etapas de EVT-190 vão até o fim mesmo com a resposta antes. Se o Claude ainda não respondeu, elas dão a volta a partir de "Destacando diferenciais do evento…" até ele responder, e então "Tudo pronto!".
    - Sem Claude: ele só existe no `npm run dev` (a ponte `/api/ia-local` chama o `claude -p` logado na máquina, modelo Sonnet, sem ferramentas, até 2 minutos). ~~Na Vercel, com erro ou passados os 2 minutos, entra o texto montado de EVT-177, depois da sequência inteira.~~ Desde 17/12/2026 (EVT-204), na Vercel, com erro ou passados os 2 minutos, **nada entra**: o texto do produtor fica como está e a linha de baixo diz "Não deu para aprimorar agora. Seu texto continua como estava.". Como a ponte não existe na Vercel, lá o aprimorar sempre cai nesse caminho (ver **Em aberto**). _(ia-local/descricao-do-evento.ts, ia-local/plugin.ts, data/descricao-do-modelo.ts, pages/CriarEvento.tsx)_

- **EVT-195** **Capa nova lê de novo na hora** (desde 14/12/2026, pedido do Victor: "é para esses campos atualizarem sempre que eu mudar nome ou capa do evento, exceto o campo que eu já tenha alterado manualmente"). Trocar, recortar de novo ou tirar a capa põe em "lendo" na hora os campos que ainda são da leitura (categoria, subcategoria, gênero e o que o público vai viver), enquanto o Claude lê a imagem. Antes a imagem era lida em silêncio e os campos só mudavam de estado quando essa leitura acabava, e parecia que nada tinha acontecido. Campo mexido pela pessoa não entra em "lendo" nem muda (EVT-189). ~~Com o rascunho da descrição ainda do formulário, a capa nova também pede outro rascunho (EVT-194).~~ Desde 14/12/2026 a capa não pede descrição nova; ela é lida quando a pessoa envia o texto (EVT-196). _(data/tags-do-evento.ts)_

- **EVT-196** **Substituída em 17/12/2026 por EVT-204** (reunião de 16/12 com a Viviane): a caixa de prompt saiu, o campo é o editor rico em todo tipo de evento e nada se gera do nada. O componente `components/campo-prompt-do-sobre.tsx` fica **comentado** no arquivo, a pedido do Victor ("mantenha comentado"), enquanto ele não fecha a escolha (ver **Em aberto**). O que valia antes: ~~**"Sobre o evento" começa como caixa de prompt**~~ (desde 14/12/2026, pedido do Victor: "Vamos parar de gerar a descrição no automático. O campo vai ser um input para o usuário escrever sobre o evento e após confirmar que nós cruzamos as outras informações, porém categoria, subcategoria, gênero e o que o usuário vai viver também pode ser modificado a partir desse prompt [...]. O sobre começa como prompt input e depois vira rich text"; referências enviadas: Google AI Mode e um prompt input de chat). Só no show ou festa; nos outros tipos o campo segue sendo o editor rico.
    - **Caixa**: o rótulo "Como você descreveria seu evento?", o texto livre ("Conte sobre o evento: atrações, o que está incluso, regras de entrada…") crescendo com o que se escreve até 15 linhas e, no pé da caixa, **Usar meu texto** à esquerda e o enviar com seta à direita ("Gerar descrição"). **Enter** envia; **Shift+Enter** quebra a linha. Os dois ficam desativados até haver texto; o enviar, também até haver nome.
    - **Dica** embaixo: o que vai ser cruzado com o texto, só o que já está preenchido ("Juntamos seu texto com o nome, a data, o local e a capa."). Sem nome: "Dê um nome ao evento para a gente escrever a descrição.".
    - **Enviar**: a caixa recua com as etapas de EVT-190 por cima; o Claude escreve com o prompt de EVT-194, tendo o texto da pessoa como `o_que_o_produtor_escreveu`; sem Claude, entra o texto montado de EVT-177. A descrição entra revelada no editor rico, com a dica "Escrito a partir do seu texto. Edite à vontade." até a pessoa mexer nela. Evento que já tem descrição abre direto no editor.
    - **Campos cruzados**: enquanto a descrição é escrita, categoria, subcategoria, gênero e o que o público vai viver que ainda são da leitura entram em "lendo" (EVT-189). A resposta do Claude muda esses campos pela regra de dono (campo mexido à mão não muda). O texto enviado também entra na leitura automática (EVT-97), que é quem cruza o texto com os campos quando não há Claude.
    - **Usar meu texto**: o texto da caixa vira a descrição como está, um parágrafo por bloco, sem etapas.
    - **Gerar de novo** (varinha, embaixo do editor, à direita da dica): volta para a caixa com o último texto enviado e, depois dele, o que a pessoa escreveu no editor que não veio da geração. A caixa chega com o cursor e troca "Usar meu texto" por **Voltar ao texto**, que desiste sem mudar nada. O texto do editor só é trocado quando a nova descrição chega.
    - **Criar com texto na caixa e sem enviar**: o erro do campo é "Gere a descrição a partir do seu texto."; sem texto nenhum, segue "Conte o que vai acontecer no evento.". Texto na caixa conta como preenchido para a confirmação de saída (EVT-64). _(components/campo-prompt-do-sobre.tsx, pages/CriarEvento.tsx)_

### Reunião de 16/12/2026 com a Viviane (copiado do Backstage real, 17/12/2026)

Treze ajustes que o Backstage real (`awa-backstage-web`, branch `feat/event-setup-journey`) recebeu depois
da reunião de produto de 16/12. O protótipo é usado em teste de usabilidade com produtores, então o que vale
é o comportamento do produto, não o desenho de perto. A ordem abaixo é a dos pontos da reunião.

- **EVT-197** **O que a capa precisa ser, dito antes de abrir o seletor** (ponto 5). O quadro vazio do banner mostra "Proporção 3x4, a partir de 1080 × 1440 px. PNG, JPG ou WebP, até 10 MB." no lugar de "Para um melhor resultado, selecione uma imagem com proporção 3x4.". O teto de 10 MB passou a valer de verdade: imagem maior é recusada com "… passou do tamanho máximo.", o mesmo aviso da galeria (antes a capa não tinha conferência de tamanho nenhuma, EVT-63). O Backstage diz "JPG ou PNG, até 7 MB"; aqui o formato e o teto são os do protótipo (WebP, EVT-63; 10 MB, EVT-191). A medida de 1080 × 1440 px é recomendação de quem escreveu a nota da reunião, não saiu da reunião (ver **Em aberto**). _(components/campo-banner.tsx)_
- **EVT-198** **Programa de membros debaixo do nome** (ponto 2). Fora do futebol, o **Programa de membros (Opcional)** saiu da Venda e subiu para logo abaixo do nome do evento (no futebol ele já ficava com os times, EVT-176). É o campo que decide quais planos enxergam os ingressos, e não como o evento vende; na Venda ele ficava longe da pergunta que o explica. **No entretenimento ele voltou para a Venda em
  20/12/2026** (pedido do Victor: "Pode descer a informação do programa de membros de entretenimento", EVT-215),
  embaixo da Moeda e do Limite por usuário; no esportivo continua debaixo do nome. _(pages/CriarEvento.tsx)_
- **EVT-199** **Venda invertida** (ponto 4). Moeda e Limite por usuário primeiro, que é a pergunta de todo evento; depois a linha; e o que o Decreto 13.108 manda declarar por último (EVT-173, EVT-183). O respiro entre os dois blocos subiu de 24 para 32 px. _(pages/CriarEvento.tsx)_
- **EVT-200** **Nome do futebol editável, e o confronto espera quem está digitando** (pontos 3 e 13). O nome do jogo volta a ser um campo como o dos outros tipos, preenchido pelo confronto ("Mandante x Visitante", com campeonato "Mandante x Visitante - Campeonato"): enquanto o texto na tela for o que o confronto escreveu, trocar time ou campeonato reescreve; texto que a pessoa escreveu fica dela e não é mais tocado. Apagar tudo com o cursor ainda no campo é o começo de outro nome, então nada é reescrito enquanto o campo tem foco; sair dele vazio devolve o confronto. Com os dois times escolhidos, o campo vazio é um nome a escrever como qualquer outro, e Criar evento cobra "Dê um nome ao evento."; sem time escolhido, quem falta são os times, e a dica do campo é "Escolha o time mandante e o visitante". _(pages/CriarEvento.tsx)_
- **EVT-201** **O tipo do evento no título, e trocável ali** (ponto 6). Na criação, o título da tela (~~"Criar show ou festa"~~ "Criar evento de entretenimento" desde 20/12/2026, "Criar evento de futebol", "Criar evento esportivo") é um botão com seta que abre o menu dos três tipos, com ícone e marca no atual. Trocar troca o `?tipo=` da URL sem remontar a rota: o que já estava preenchido continua lá (EVT-163). Na edição o tipo é travado e o título continua texto. _(pages/CriarEvento.tsx, `TituloDoTipo`)_
- **EVT-202** **Código SEFAZ de volta** (pontos 8 e 12). Dentro do bloco "Onde" (a linha Onde da ficha desde EVT-216), ao lado do endereço, **Código SEFAZ** ("Associe o código aqui"), visível só quando a cidade do local escolhido é Salvador. Entra em dois tempos: o endereço encolhe para o lado abrindo espaço (0,2 s) e só então o campo aparece dentro dele (0,15 s); sair é o inverso. Abaixo do `md` ele desce para baixo do endereço e o que abre é a altura. (Em 20/12/2026 ele chegou a descer para baixo do local em qualquer largura, e voltou para o lado no mesmo dia, EVT-216.) Com "reduzir movimento", só o aparecer. Gravado uma vez, o código fica só para leitura, com o apoio "O código SEFAZ não pode ser alterado." no ícone de ajuda: no produto real a API só sabe criar (`POST /events/{id}/sefaz`), não trocar. Grava `evento.codigoSefaz`, e só onde a pergunta existe: fora de Salvador o campo nem aparece e nada é gravado. A reunião falou em "Bahia"; ficou a cidade, como no Backstage (ver **Em aberto**). _(components/campo-sefaz.tsx, pages/CriarEvento.tsx, src/plataforma/modelo.ts)_
- **EVT-203** **Mapa num quadro só** (pontos 9, 10 e 11). As duas opções (EVT-184) moram dentro de um quadro que é o mesmo cheio ou vazio: tracejado enquanto espera, inteiro com o mapa dentro. Escolher não troca o quadro, só o que está nele, e por isso nada salta de lugar quando a imagem entra.
    - A medida que o arquivo precisa ter está escrita na opção que pede arquivo: "Imagem a partir de 930 × 600 px. PNG, JPG ou WebP." (o Backstage diz "JPG ou PNG, até 7 MB"; aqui vale EVT-63, sem teto para o mapa).
    - Sai em dois tempos: a opção recusada encolhe (`flex-grow` de 1 para 0, 0,22 s) enquanto a escolhida cresce e a linha do "ou" corre para o lado dela; só depois que elas terminam de sair o mapa entra, em fade de 0,2 s. Aí o cartão da seção abre mão do padding (`data-map-filled`) e o quadro cresce de 176 para 224 px, com transição de 0,2 s. Com "reduzir movimento", sem transição.
    - No estreito o mapa fica em cima, da largura toda, e o nome com Trocar e Remover embaixo; no largo, o mapa à esquerda na proporção dele e as informações ao lado.
    - Arrastar um arquivo vale no quadro inteiro, e não só na opção da imagem.
    - **Diferença com o Backstage**: a lista de mapas de assentos continua fora do quadro, porque o protótipo não tem a gaveta de seleção (EVT-184 bloqueia essa opção em evento novo). _(components/campo-do-mapa.tsx, pages/CriarEvento.tsx, `Secao`)_
- **EVT-204** **Descrição sem geração automática: o modelo é dica e o botão aprimora** (ponto 7). Substitui EVT-196 e aposenta o texto montado de EVT-177.
    - **O campo é o editor rico em todo tipo de evento** (EVT-86), com a barra de formatação dentro da caixa.
    - **O modelo como dica**, em cinza, desenhado na caixa vazia e nunca como conteúdo: a abertura ("Conte o que vai rolar: a proposta, para quem é e o que está incluso.") e, com título e uma linha de ajuda cada, **Line-up**, **Regras de entrada**, **Área VIP** e **Reembolso**. Line-up e Área VIP só em show ou festa: num jogo não há atração para listar nem camarote para descrever. A área de escrita tem a altura do modelo (280 px), cheia ou vazia. Um modelo que viesse escrito seria publicável com um clique, e a página do evento passaria a prometer "liste as atrações" para quem vai comprar.
    - **Aprimorar descrição**, um botão só, ~~embaixo da caixa à direita~~ **dentro da caixa, no canto de baixo à direita** (desde 20/12/2026, pedido do Victor), numa faixa própria embaixo da área de texto: não cobre a última linha nem a alça de redimensionar, e não rola com o texto. ~~É uma pílula~~ É um retângulo de cantos arredondados, no sólido da marca e com o símbolo da Ingresse (desde o critique de 21/12/2026), com a borda de metal do Remix, o assistente do Backstage, para dizer que ali é IA (o Victor mandou duas referências de botão de IA com a borda acesa); ~~o anel fica parado e gira só com o mouse ou o foco em cima~~ o anel gira o tempo todo, 4 s por volta, no compasso do Remix (desde 20/12/2026, pedido do Victor: "pode ficar animado mesmo sem hover"), ~~e para quando o botão está desabilitado (sem texto ou durante a reescrita)~~ e continua girando com o botão desabilitado, sem texto, só esmaecido como ele (desde 20/12/2026, pedido do Victor: "a animação do botão pode continuar no estado bloqueado"); para só com movimento reduzido. Durante a reescrita o botão não aparece. "Voltar ao que escrevi" fica ao lado dele, dentro da caixa; embaixo dela, só o que aconteceu com o texto. _(components/botao-de-aprimorar.tsx; `rodape` da DescricaoRica)_ Melhora o que já está escrito, cruzando com a capa e com o resto do formulário (EVT-194), pelas etapas de EVT-190. Sem texto ele fica desabilitado e a linha à esquerda diz "Escreva a descrição e a gente aprimora."; com um texto que saiu daqui, ele vira **Aprimorar de novo**.
    - **Se o modelo não responde, nada entra**: o texto do produtor fica intacto e a linha diz "Não deu para aprimorar agora. Seu texto continua como estava."; a sequência de etapas para no fim da etapa da vez, sem "Tudo pronto!". Não há composição local de reserva: montar um texto a partir dos campos é escrever a descrição, e escrever a descrição não é mais o que este campo faz.
    - **Depois que o texto novo entra**: ele aparece revelado (de apagado e desfocado para nítido em 1,1 s), ~~a linha diz "Aprimorado com o que você escreveu. Edite à vontade."~~ (tirado em 20/12/2026 a pedido do Victor: o texto novo e o "Aprimorar de novo" já dizem que deu certo; embaixo da caixa sobra só o aviso de falha) e ao lado do botão fica **Voltar ao que escrevi**, que devolve as palavras dela. Mexer no texto apaga a dica e o voltar. Escreveu enquanto o modelo lia? O texto que chega atrasado é descartado.
    - **Classificação**: a resposta do modelo continua preenchendo categoria, categoria secundária, gênero e o que o público vai viver pela regra de dono de EVT-189, só no show ou festa, onde esses campos existem. A leitura automática (EVT-97) passa a ler a descrição escrita, junto com o nome e a capa.
    - **Diferenças com o Backstage**: lá o botão flutua no canto de dentro da caixa, e aqui ele fica embaixo dela, onde não cobre a última linha nem a alça de redimensionar (EVT-196 já tinha mudado isso); e o "Escreva a descrição e a gente aprimora." é dito à vista, em vez de num balão de ajuda que só aparece no hover de um botão desabilitado. _(components/modelo-da-descricao.tsx, ../components/descricao-rica.tsx, pages/CriarEvento.tsx)_

### Ajustes de 17/12/2026 (EVT-205 a EVT-212)

- **EVT-205** **Enquadrar o mapa, e perguntar antes de remover** (pedido do Victor, 17/12/2026; no Backstage o mapa usa a mesma `ImageUploadRow` da capa, com `aspectRatio` indefinido).
    - **Enquadrar**: escolhida a imagem, abre o modal "Enquadrar o mapa" ("Recorte livre, do tamanho que o mapa pedir."), a mesma casca do enquadrar da capa (EVT-191), com Cancelar e Concluir. O recorte é **livre**, sem proporção travada: planta de arena não tem formato, e o corte serve para tirar borda branca e legenda de fora. Nasce com a imagem inteira selecionada, então Concluir sem mexer entrega o que foi enviado. Cancelar não deixa mapa nenhum: o mapa do evento só existe depois de Concluir.
    - **O que é gravado**: o recorte, com o lado maior em 2400 px (mapa de 8000 px viraria um data URL que não cabe no banco do protótipo). PNG continua PNG, porque mapa com fundo transparente vira fundo preto em JPEG; o resto sai em JPEG de qualidade 0,9.
    - **Remover pergunta antes**: "Remover mapa?" / "O mapa deixará de ser exibido neste evento. Você pode adicionar outro mapa depois." / Remover, com os textos do Backstage. Sem mandar o arquivo de novo não há como desfazer. _(components/campo-do-mapa.tsx, components/modal-de-confirmacao.tsx)_
- **EVT-206** **Configurações avançadas num accordion no fim da página** (pedido do Victor, 17/12/2026), como no Backstage, que mostra as mesmas seções inline no cadastro e num slideout depois. Fechado quando a página abre, é o último bloco, depois do Mapa. **Sem "Confirmar" dentro**: cada mudança desce para o formulário e quem conclui é o "Criar evento" da barra. As linhas são as mesmas de Itens › Configurações de ingressos (ITM-66), nas mesmas palavras, porque moram num componente só (`components/configuracoes-avancadas-do-evento.tsx`): compras entre grupos, estoque devolvido, troca de setor (futebol com assento marcado), reserva na compra, limite na Bilheteria online, Política, acesso por face (futebol) e QR code no e-mail. Os padrões continuam os de EVT-59, e o que não for mexido nasce assim. As linhas se viram pela largura do cartão (`@container`), não pela da janela: na criação ele divide espaço com a coluna do banner.
    - **Abrir anima e rola** (pedido do Victor, 17/12/2026): a altura desliza em 200 ms com o conteúdo aparecendo junto, como tudo que surge no protótipo (UI-VIS-008), e meio segundo depois, com a altura toda aberta, a página rola até o bloco, deixando um respiro de 96 px para a barra de ações não cobrir o fim dele. Sem a rolagem o clique parecia não fazer nada: o bloco é o último da página e o que ele abre nasce abaixo da dobra. Fechar não rola, e com "reduzir movimento" a rolagem é instantânea. Os limites por pessoa **não** entram aqui: continuam só em Itens (EVT-57, ITM-67). _(pages/CriarEvento.tsx, components/configuracoes-avancadas-do-evento.tsx, ../itens/components/configuracoes-de-ingressos.tsx)_
- **EVT-207** **A aba Recorrente sai da criação** (pedido do Victor, 17/12/2026: "não exiba o tipo de data recorrente por hora"). "Como o evento acontece" fica com Um período e Várias sessões; não há outra porta para criar evento recorrente (o menu já não tem o tipo, EVT-171). Evento já gravado como recorrente abre e edita normalmente, com a regra só para leitura (REC-14). A regra de EVT-171 e tudo o que ela usa continuam no código: a aba volta com `MOSTRAR_RECORRENTE = true` em `pages/CriarEvento.tsx`. _(pages/CriarEvento.tsx)_
- **EVT-208** **Dia passado não se escolhe** (pedido do Victor, 17/12/2026). O calendário dos dias do evento já nascia
    com o mínimo em hoje; desde 17/12 o mínimo é o do Backstage real (`firstSelectableDay`): hoje, ou o próprio
    início do evento quando ele já começou antes. A exceção é para a edição, onde travar em hoje esconderia os dias
    gravados de um evento antigo e impediria de mexer no fim sem perder o início. Vale para o período, para o dia
    único do futebol e para a regra do recorrente (`evento-recorrente/rules.md` REC-10, que já usava hoje); as sessões
    continuam limitadas aos dias do evento (EVT-89). O motivo é o guia: evento com data no passado nasce "realizado"
    e some do guia de configuração, holofote inclusive (`guia-de-configuracao/rules.md` GDC-76). _(components/periodo-do-evento.tsx)_
- **EVT-209** **O mapa se encaixa no quadro, na proporção dele** (17/12/2026). O quadro não muda de altura quando o
    mapa entra: fica na mesma de quando está vazio (176 px no desktop, 224 px no celular, EVT-203), e quem se
    encaixa é a imagem, inteira e na proporção dela. No desktop ela toma a altura do quadro e no máximo 60% da
    largura, com o nome e os botões ao lado, centrados; no celular fica em cima, no que sobra de altura acima da
    faixa de informações. ~~O Backstage faz o quadro crescer com a imagem (ajuste de 17/12 de lá, portado de manhã);
    aqui ficou alto demais e voltou para a altura fixa, pedido do Victor.~~ A imagem não é mais esticada na altura
    toda: com o recorte livre (EVT-205), mapa comprido ou quadrado ficaria deformado ou cortado.
    _(components/campo-do-mapa.tsx)_
- **EVT-210** ~~Partículas atrás do quadro vazio do mapa (17/12/2026), como no banner.~~ Desfeita no mesmo dia,
    minutos depois: na tela ficou pesada e disputando com as duas opções, e o Victor mandou tirar. O quadro vazio
    do mapa não tem partículas; o banner continua com as dele. A faixa de partículas que falta portar é a do topo
    da página, do Backstage (ver Em aberto). _(components/campo-do-mapa.tsx)_
- **EVT-211** **A faixa da capa no topo da criação** (17/12/2026, porte do `heroBand` do Backstage, item 16 da
    reunião de 16/12). Atrás da primeira linha da grade, o nome e o Quando e Onde, e não atrás da página inteira:
    embaixo ficam os campos, e poeira atrás deles atrapalha a leitura. A altura sai da grade (a faixa se ancora em
    `row-start-1 row-end-2` e cresce com o cabeçalho, que no futebol é mais alto), com teto de `max-h-99`; por isso
    as duas linhas são declaradas e as três peças dizem onde moram, senão a colocação automática embaralha as
    colunas. Sangra de ponta a ponta (`left-1/2 w-screen -translate-x-1/2`) e quem corta é o `overflow-x-clip` do
    pai, não `hidden`, que criaria contexto de rolagem e soltaria o pôster grudado. Três camadas: as partículas
    (padrões do componente, branco a 15%, densidade 1, escala 1, parada 0,72), o véu
    `linear-gradient(to right, var(--color-bg-primary), transparent)` que apaga a figura à esquerda, onde se lê, e
    o degrau, que no claro é `bg-alpha-black/2` e no escuro `bg-black/15`, um cinza um pouco mais escuro que a
    página, apagado na ponta esquerda junto com o resto: a máscara também corre para a direita
    (`linear-gradient(to right, transparent 0%, black 38%)`, composta com a de baixo), senão o degrau escurecia o
    começo da faixa e deixava uma borda vertical onde ela devia ser a própria página. A faixa toda se dissolve
    para baixo numa máscara (`linear-gradient(to bottom, black 55%, transparent)`),
    em vez de cortar reto no teto da altura, e começa 16 px abaixo do título da tela, sem encostar nele. Só no desktop, e montada por media query em JS
    (`useBannerNaColuna`): a contagem de partículas se faz uma vez, no tamanho do canvas, e escondida por CSS ela
    nasceria no piso e ficaria rala pelo resto da sessão. _(pages/CriarEvento.tsx, components/campo-de-particulas.tsx)_
- **EVT-212** **O que o teste de 17/12/2026 apontou** (Janaina, primeira pessoa a cadastrar o evento no protótipo).
    Seis ajustes do que ela tropeçou, e nada de um sétimo (ver **Em aberto**).
    - **Quando sem segundo título**: o rótulo "Como o evento acontece" em cima das abas saiu. O título da seção já
      diz do que o cartão trata, e um segundo título dentro dele era uma frase a mais antes da escolha. As abas
      mantêm o nome como `aria-label`.
    - **Dia da sessão nova em botões**: com até 7 dias de evento, "Adicionar sessão" vira um botão por dia
      ("Dom, 20 de Dez"), e o dia que já virou linha sai da lista, porque a linha dele tem "Adicionar horário".
      Passando de 7 dias, segue o calendário de EVT-175. Num evento de duas noites, abrir o mês inteiro com só dois
      dias clicáveis era mandar procurar no mapa o que já estava na mão.
    - **A sessão é de início, dito na letra**: a aba Várias sessões diz "Cada sessão tem o seu horário de início e
      os seus ingressos" e o campo da linha se chama "Horário de início da nova sessão". Ela tentou pôr 22h às 4h
      numa sessão e, sem campo de fim (EVT-175), criou duas sessões no mesmo dia, que a linha mostra em ordem de
      horário ("04:00" antes de "22:00"): parecia que o sistema tinha invertido as horas.
    - **SEFAZ explicado**: o balão de ajuda do campo, antes de ele ficar só para leitura, diz "SEFAZ é a Secretaria
      da Fazenda. Em Salvador ela registra o evento e dá um código, e a venda só é associada a esse registro com
      ele.". Quem produz fora de Salvador nunca viu esse código.
    - **Milhar nas quantidades**: Total de ingressos e Quantidade de meias-entradas mostram o ponto enquanto se
      digita (8.000, 2.000); o formulário continua guardando só os dígitos.
    - **Instagram fora da coluna do banner** (revendo EVT-168): ele fecha o cartão Sobre o evento em qualquer
      largura. Na coluna só o banner chamava atenção, e quem descia o formulário passava direto pelo campo.
    - **Sem o convite para escrever a descrição**: "Escreva a descrição e a gente aprimora." saiu de baixo da
      caixa. O botão desabilitado ao lado já diz que falta escrever, e a frase aparecia em todo evento novo.
      _(pages/CriarEvento.tsx, components/cronograma-de-sessoes.tsx, components/campo-sefaz.tsx)_

### Ajustes de 18/12/2026 (EVT-213)

- **EVT-213** **A tela em duas partes, e o tipo de evento no começo** (desligada em EVT-220: a criação é uma página
  só, e as duas partes ficam no código atrás de `EM_DUAS_PARTES`) (pedido do Victor em 18/12/2026, no porte
  dos modelos do TicketFairy: "vamos fazer em duas partes: 1. nome, programa de membros, endereço e tipo de
  evento; 2. as outras informações").
    - **Parte 1, a abertura**: nome, programa de membros, Onde e **como serão as datas** (o tipo de evento), no alto, com o pôster na
      coluna da direita como sempre. ~~É uma tela inteira, em qualquer largura: a coluna vai de onde começa até a
      dobra (a altura desconta a posição medida da coluna e o espaço até a parte 2), e o resto do formulário
      **nunca aparece na primeira dobra**, nem depois de escolher o tipo; em tela baixa, a parte 2 começa logo
      depois dos campos. Nada da parte 2 existe enquanto o nome e o tipo não estão ditos.~~ Desde 20/12/2026
      (EVT-215) a abertura também traz o Quando, termina no botão de continuar e não ocupa mais a dobra inteira;
      a parte 2 só existe depois dele. No entretenimento o programa de membros desceu para a Venda (EVT-215).
      Na edição a tela abre inteira, sem a dobra, porque o evento já respondeu a essas perguntas.
    - **Como serão as datas do seu evento?** (copy do Victor, 18/12/2026; antes "Tipo de evento"). Desde
      20/12/2026 é a linha **Datas** da ficha, com o rádio do DS, uma frase por opção e a Data única já escolhida
      (EVT-216); o que segue é o desenho até lá. ~~Três cartões
      (radiogroup), cada um com ícone de calendário, título, o que quer dizer e um exemplo:
      **Data única** ("O evento acontece em um dia, com ingresso para essa data." / "Exemplo: um show em 15 de
      março."), **Datas específicas** ("O público compra ingresso para o dia que quiser." / "Exemplo: um festival
      nos dias 10, 11 e 12 de abril, com ingressos por dia.") e **Temporada** ("Ofereça ingressos para várias
      datas ao longo de um período." / "Exemplo: visitas a um museu durante o mês de julho."). Lado a lado quando
      a seção tem 768 px ou mais; abaixo disso, um embaixo do outro. O escolhido fica com o anel da marca, por
      dentro do cartão (por fora, a coluna cortava a borda do primeiro), e o ícone em `bg-brand-solid`. São três
      e só três porque o produto já sabe que é entretenimento (EVT-50); no futebol o campo não existe (um dia,
      sempre). Obrigatório: criar sem escolher diz "Escolha como serão as datas do evento.", entre o local e o
      Quando na ordem dos erros.~~ A mensagem continua no código, mas só um rascunho de antes de EVT-216, sem o
      tipo, chega a vê-la. ~~Os cartões que nomeavam o evento (Show ou festa, Festival ou congresso,
      Exposição ou temporada, com exemplos de evento)~~ e, antes deles, ~~a linha com o traço de confirmado~~
      saíram no mesmo dia.
    - **O cartão desenha o campo de data** (EVT-88, EVT-174): "Data única" dá **uma data** com ~~"Começa às" e
      "Termina às"~~ a hora de começar e a de terminar (o mesmo desenho do futebol; as linhas Início e Fim desde EVT-216); "Temporada" dá o início e o fim em dias diferentes; "Datas
      específicas" abre o Quando com início e fim e, dito o início, a caixa das sessões, com a primeira sessão
      sendo o próprio início (EVT-98); antes do início a caixa não aparece (abria vazia). ~~O botão "Dividir em
      sessões" dentro do Quando continua existindo nos outros dois e, clicado, passa a escolha para "Datas
      específicas": é o mesmo estado, dito de dois lugares.~~ O botão saiu em 20/12/2026 (EVT-215): o cartão
      "Datas específicas" é o único caminho para as sessões, e a caixa delas mora na parte 2.
    - **O cartão palpita a categoria, a do seu exemplo**: "Datas específicas" (o festival) põe **Festivais**;
      "Temporada" (o museu), **Feiras e exposições**; "Data única" não palpita (o show é um entre muitos eventos
      de um dia). O palpite segue a regra de dono de EVT-189: vale com a categoria vazia ou ainda com o palpite
      anterior; escolhida pela pessoa, o cartão não mexe mais.
    - **Rolada a dobra, a abertura se recolhe num cartão** (mockup do Victor, 18/12/2026; desde 20/12/2026 quem
      recolhe é o botão de continuar, e o gesto de rolar saiu, EVT-215): no alto da página, no
      fluxo dela e na largura da coluna do formulário, um cartão (`rounded-2xl`, `bg-primary`, anel `secondary`,
      como as seções) com o nome em destaque e, uma linha cada, o tipo (ícone de calendário), o local (pino) e os
      programas de membros, quando houver. O Quando vem logo embaixo; o pôster fica na coluna da direita, no alto.
      ~~**A troca é um degrau, não uma rolagem**: o primeiro giro para baixo com o fim da abertura à vista (em tela
      baixa, a página rola pela abertura até lá), ou arrastar para cima no celular, ou PageDown, seta para baixo
      e espaço fora de campo de digitar, troca a tela sem rolar a página, e a página fica no topo. No topo, com o
      cartão, o gesto contrário (giro para cima, arrastar para baixo, PageUp, seta para cima, Home) ou o clique no
      cartão abre a abertura de novo. Durante a troca (~~550 ms~~ ~~500 ms desde EVT-214~~ 400 ms desde a critique de 20/12/2026) a rolagem trava, e cada giro da inércia do
      trackpad estende a trava até o gesto acabar, com teto de 1,4 s ("se eu fizer um scroll forte eu passo pela
      animação; trava nessa transição"). Giro dentro de lista, calendário ou janela não troca nada. Como rede
      para o que não é giro (barra de rolagem arrastada), passar 120 px da dobra também recolhe.~~ Saiu em
      20/12/2026 (EVT-215): o gesto prendia a rolagem e o espaço trocava a tela até com um cartão das datas em
      foco, em vez de marcá-lo.
    - **A troca anima peça por peça**, pela View Transitions API do navegador: o nome, o título do tipo
      escolhido, o local e os programas têm o mesmo `view-transition-name` nas duas telas, e cada um vai do lugar
      e do tamanho de lá para os daqui (o nome encolhe pela altura, preso à esquerda); a parte 2 sobe de depois
      da dobra até embaixo do cartão, e o pôster desliza inteiro em vez de aparecer duas vezes. ~~A tela antiga
      some em 0,2 s e a nova entra em 0,38 s.~~ O compasso de cada peça é o de EVT-214. Sem a API, ou com
      "reduzir movimento", a troca é de uma vez.
      Pular para um erro de um campo da abertura (o nome, o local, o tipo) abre a abertura antes.
    - ~~A faixa grudada no topo, com o título encolhendo no compasso da rolagem até ela~~ e, antes dela, ~~a
      abertura inteira esmaecendo~~: as duas primeiras versões do mesmo dia, substituídas pelo cartão do mockup.
      O código delas fica comentado em `components/resumo-da-abertura.tsx` e `pages/CriarEvento.tsx`.
      _(components/resumo-da-abertura.tsx, components/tipo-de-evento.tsx, pages/CriarEvento.tsx,
      components/periodo-do-evento.tsx)_
- **EVT-188 (ajuste)** O Programa de membros marca com **caixa de marcar à esquerda** de cada item da lista
  (`selectionIndicator="checkbox"`, pedido do Victor em 18/12/2026), como no relatório de pedidos das cortesias.
  _(pages/CriarEvento.tsx)_

### Movimento da criação (20/12/2026, EVT-214)

- **EVT-214** **Uma linguagem de movimento para a tela inteira** (pedido do Victor em 20/12/2026: "preciso que as
  animações e transições sejam muito suaves, além de pegar referências no Pinterest"). Medido antes, quadro a
  quadro, a 1440 × 900: a feature juntava 12 durações e 6 curvas; a troca da abertura cruzava dois nomes
  desencontrados, deixava os cartões das datas aparecendo atrás do Quando e apagava o rodapé no meio (a tela
  velha sumia em 200 ms e a nova entrava em 380 ms); escolher o primeiro cartão travava um quadro de 71 ms; o erro
  dos cartões e a instrução do rodapé trocavam de uma vez. Referências do Pinterest: a troca de tela do Family
  (uma peça viaja entre os estados enquanto o resto se coordena), o cartão que vira tela do Trackables, o botão
  que vira campo no lugar e as primitivas em câmera lenta com mola. _(components/movimento.tsx)_
    - **Três durações e duas curvas**: rápida 150 ms (o que sai, o que só muda de cor), base 240 ms (o que entra),
      troca ~~500 ms~~ 400 ms (a abertura virando cartão, a única mudança de cena; baixou na critique de 20/12/2026,
      para ficar mais perto da faixa de 150 a 250 ms sem perder a viagem das peças). Entrada em ease-out, saída em ease-in. A
      troca anda numa mola escrita em CSS (`linear()`, nativo, amortecimento 0,9, sem quique visível).
    - **Surgir da criação** (o da fundação com a coreografia separada, porque o protótipo não mexe no design
      system): ao entrar, a altura abre e o conteúdo entra 60 ms depois, subindo 8 px; ao sair, o conteúdo some
      primeiro (100 ms) e a altura fecha depois, mais rápido do que abriu. Vale para a criação inteira (Quando,
      sessões, banner, mapa e o erro dos cartões das datas). Com "reduzir movimento", a altura muda na hora e o
      conteúdo só aparece ou some.
    - **A troca entre a abertura e o cartão**: o nome, o tipo, o local, os programas, o pôster e a parte 2
      viajam na mola; o texto que viaja troca o de lá pelo daqui numa janela curta (120 ms, no terço do caminho),
      com as duas imagens na mesma caixa, e nunca se veem dois nomes; os campos que saem (programas, Onde, os
      cartões das datas) somem primeiro, subindo 16 px em direção ao cartão, e a parte 2 parte 60 ms depois;
      na volta, eles entram descendo depois que o cartão começa a se desfazer. O resto da página (cabeçalho,
      menu, rodapé, o fundo do cartão) troca o velho pelo novo no mesmo compasso, e fica parado e inteiro. O
      fundo do cartão não tem nome próprio na troca: com nome, o Chrome o pintava por cima do nome e do tipo
      durante a viagem.
    - **As barras fixas ficam por cima de quem viaja** (pedido do Victor em 20/12/2026: "os itens passam por
      cima da barra inferior e não por trás"): a camada da troca é pintada acima da página inteira, então o
      rodapé (Cancelar e Criar evento) e a barra do topo do celular ganham nome próprio na troca, acima das
      peças que viajam. A parte 2 sobe por trás do rodapé, e no celular o nome desce por trás da barra do topo.
      As duas barras do topo do `BackstageLayout` carregam `data-barra-do-topo` (celular e desktop) para a página
      poder achá-las. _(pages/CriarEvento.tsx, ../components/Backstage.tsx)_
    - **A parte 2 é desenhada aos pedaços** (`useDeferredValue`): o cartão escolhido responde na hora e a parte
      2, que nasce depois da dobra, é desenhada entre os quadros.
    - **Cartões das datas**: o anel, o fundo e a cor do ícone mudam em 150 ms, ease-out; o erro embaixo deles
      entra e sai pelo Surgir.
    - **A instrução do rodapé** troca deslizando: a nova entra por baixo e a de antes sai por cima.
    - **Fora da linguagem, até a critique de 20/12/2026**: o campo SEFAZ (200, 150 e 120 ms), a troca de peça do
      banner (220 ms numa curva própria), o brilho do campo que sugere (450 ms), o quadro do mapa (120 e 220 ms em
      easeInOut, `duration-200`) e o aviso do rascunho (400 e 450 ms). Todos passaram para as três durações e as
      duas curvas daqui; o `duration-100` linear dos hovers fica, porque é a regra do projeto para mudança de cor.
      _(components/campo-sefaz.tsx, components/campo-banner.tsx, components/campo-sugerindo.tsx,
      components/campo-do-mapa.tsx, pages/CriarEvento.tsx)_
    - **Medido depois** (1440 × 900): nenhum quadro passou de 33 ms em digitar o nome, escolher o cartão,
      recolher e abrir a abertura (antes: 51, 71, 33 e 50 ms); quadro a quadro, um nome só, nenhum cartão atrás
      do Quando e rodapé inteiro. A 390 px a troca chega no cartão com o Quando embaixo.
      _(components/movimento.tsx, pages/CriarEvento.tsx, components/tipo-de-evento.tsx,
      components/resumo-da-abertura.tsx, components/periodo-do-evento.tsx, components/campo-banner.tsx,
      components/campo-do-mapa.tsx)_

### A primeira parte termina num botão (20/12/2026, EVT-215)

- **EVT-215** **O Quando sobe para a abertura, e um botão leva à parte 2** (perguntas do Victor em 20/12/2026:
  "coloco a data na primeira parte junto com o lugar?" e "como faço ficar óbvio que vai ter uma próxima etapa?";
  plano aprovado com "Onde vem antes do quando. Continuar fica no fluxo da página, vai no descritivo da NN/g").
    - **A abertura pergunta nome, Onde, como serão as datas e Quando**, nessa ordem. Onde vem antes do Quando
      porque o local diz o fuso. ~~O Quando surge embaixo dos cartões das datas, assim que um deles é escolhido,
      pelo Surgir; no futebol, que não tem cartões, ele vem com o título "Quando".~~ Desde EVT-216 o Quando está
      sempre à vista, na ficha, porque a Data única chega escolhida. Os cartões e as datas são uma
      decisão só: com eles em partes diferentes, o "Dividir em sessões" existia para consertar a distância.
    - **Um botão de continuar fecha a abertura**, (desligado em EVT-220) no fluxo da página, embaixo do Quando (não fica preso no
      rodapé; na largura da coluna desde EVT-216), com a seta à direita e o destino no nome: "Continuar para as sessões" ("para as largadas" no
      esportivo) quando o cartão é "Datas específicas", e "Continuar para descrição e venda" nos outros. Fica
      sempre habilitado: clicado com algo faltando, mostra os erros só dos campos da abertura que estavam à
      vista no clique, leva o foco ao primeiro, e o Quando que surge depois nasce sem erro. Com tudo certo, a
      abertura se recolhe no cartão (a troca de EVT-213 e EVT-214) e a parte 2 entra subindo.
    - **O rodapé com Cancelar e Criar evento só existe na parte 2**, (desligado em EVT-220) e entra deslizando de baixo junto com ela.
      Na abertura não há como criar o evento, só continuar.
    - **O gesto de rolar não troca mais nada** (o efeito fica comentado): rolagem que muda de tela é
      scrolljacking, e o espaço num cartão das datas em foco trocava a tela em vez de marcá-lo (critique de
      20/12/2026). Os dois sentidos da troca são clique: o botão de continuar e o cartão do resumo.
    - **O cartão do resumo diz o que foi respondido e como mudar**: (desligado em EVT-220) o nome, o local, o tipo e o Quando por
      extenso ("20 de março de 2027, das 20:00 às 23:30"; "De 20 a 21 de março"; o ano só quando não é o
      corrente), cada um com seu ícone, e "Editar" com o lápis à direita do nome. O cartão inteiro é o botão
      ("…Editar nome, local e datas do evento").
    - **A parte 2 é um endereço**: (desligado em EVT-220) continuar põe `etapa=2` na URL e o Editar a tira, cada um com uma entrada no
      histórico, então o voltar do navegador volta para a abertura e o avançar, para a parte 2. Recarregar com
      `etapa=2` e a abertura incompleta cai na abertura. Depois da troca o foco vai para a parte 2 (uma região
      "Detalhes do evento") ou, na volta, para o nome (no futebol, o time mandante). Pular para um erro da
      abertura, estando na parte 2, abre a abertura antes.
    - **As sessões ganham título** na parte 2, como as outras seções: "Sessões" ("Largadas" no esportivo). A
      primeira sessão continua sendo o início do evento (EVT-98): quem a criava era o "Dividir em sessões"; agora
      é o continuar, se a caixa estiver vazia. E as sessões só saem por mudança de período quando o período está
      inteiro e em ordem: enquanto o ano do fim era digitado ele passava por 0002, e a primeira sessão saía.
    - **O programa de membros do entretenimento desce para a Venda** (pedido do Victor no mesmo dia), embaixo da
      Moeda e do Limite por usuário: é opcional e diz quem vê os ingressos, não quem é o evento, e a abertura
      ficou com o que o define. O cartão do resumo deixa de mostrá-lo nesse tipo. No esportivo ele continua
      debaixo do nome; no futebol, com os times.
    - **Pesquisa que embasou** (20/12/2026): as dores de produção (06/11), o teste de 13/11 e o da Janaina
      (17/12), a critique do mesmo dia; o "Basics" do Ticket Fairy (nome, datas, tipo, local e pôster numa
      etapa, e "Next Step" grava rascunho), Luma (uma página só), Eventbrite (um evento ou recorrente dentro de
      Date & Time); NN/g sobre scrolljacking, wizards (etapas que se bastam e botões com o destino no nome) e
      progressive disclosure; as páginas de pergunta do GOV.UK; Baymard (os campos pesam mais que as etapas);
      Carta e Roselli (não desabilitar o botão de enviar). Sem indicador "1 de 2" por enquanto.
      _(pages/CriarEvento.tsx, components/resumo-da-abertura.tsx)_

### A ficha do evento (20/12/2026, EVT-216)

- **EVT-216** **A primeira parte vira uma ficha** (pedido do Victor em 20/12/2026: "gosto do banner gigante na
  direita, mas a forma como os campos aparecem e estão dispostos não me agrada em nada"; plano aprovado com "Pode
  implementar").
    - **Nome, ficha e botão.** O nome continua sendo o título da página, um campo sem caixa com nome acessível
      ("Nome do evento"). Embaixo, ~~**um cartão só** (os tokens das seções: `bg-primary`, anel `secondary`,
      `rounded-2xl`)~~ **as linhas soltas na página, sem cartão nem padding em volta** (pedido do Victor no mesmo
      dia: "e se tira essa box gigante também, tirando o padding"), alinhadas ao nome, uma para cada pergunta,
      separadas por divisor: **Onde** (pino), ~~**Datas**
      (calendário)~~ (saiu em EVT-217) e **Quando** (relógio). Cada linha tem ~~o ícone e~~ o rótulo do DS em cima e os campos embaixo;
      ~~a partir do `sm` os campos começam na coluna do rótulo, com o ícone sozinho na margem, como na ficha do
      Luma.~~ (sem os ícones desde 20/12/2026, com os containers da ficha: ver EVT-222) A primeira linha começa no respiro do nome e a última termina no do botão. Saíram os títulos soltos
      ("Onde", a pergunta das datas, "Quando"). No futebol a ficha tem só Onde e
      Quando; os times, o campeonato e o programa ficam em cima, como antes. No esportivo, a modalidade e o
      programa em cima, e a ficha igual à do entretenimento. Entre os blocos, `gap-6` (era `gap-8`).
    - **Onde**: a busca na largura da linha; escolhido, o local com o nome, a cidade, Renomear e o X para trocar,
      ~~e "Ver no mapa" embaixo (EVT-179)~~ (sem o "Ver no mapa" desde 20/12/2026). ~~O Código SEFAZ vem **embaixo do local**, da largura do código (EVT-202):
      ao lado ele espremia o endereço e pedia um ajuste de altura para os rótulos se alinharem.~~ O Código SEFAZ
      voltou para **o lado do local** no mesmo dia (pedido do Victor: "gostava no estilo anterior, em que o código
      SEFAZ ficava do lado do campo"): a partir do `md` ele é uma terceira coluna da linha, com o rótulo na altura
      do "Onde" e a caixa na altura do local, da mesma altura do cartão dele; abaixo do `md`, desce para baixo do
      local (EVT-202). A coluna só existe com o campo à vista, então sem Salvador a busca ocupa a linha inteira.
    - ~~**Datas**: o rádio com ícone do DS (`RadioGroupIconSimple`), ~~uma opção por linha~~ **as três lado a
      lado** quando a linha tem 42 rem ou mais (pedido do Victor no mesmo dia: "coloca o seletor de datas aos
      lados"; cabe em 1440 e 1280, e abaixo disso elas ficam uma embaixo da outra), com título e uma frase
      só: Data única ("Um dia, com hora para começar e terminar."), Datas específicas ("Dias escolhidos, com
      ingresso para cada dia.") e Temporada ("Um período, com ingresso para qualquer dia dele."). O exemplo de
      cada cartão saiu. Os cartões feitos à mão ficam no arquivo como `CampoTipoDeEventoAntigo`. O grupo tem o
      nome do rótulo "Datas".~~ A linha saiu em EVT-217; o rádio fica comentado na página.
    - ~~**A Data única chega escolhida** (o NN/g recomenda opção padrão; o GOV.UK, não; o mercado abre nela:
      Eventbrite, Posh, Ticket Tailor e Meetup). O Quando fica à vista desde o começo, e a escolha obrigatória de
      EVT-213 deixa de acontecer na criação. A Data única não palpita categoria (EVT-213), então a escolha padrão
      não mexe na categoria; o palpite continua quando a pessoa escolhe Datas específicas ou Temporada.~~ Sem
      escolha desde EVT-217, e o palpite de categoria saiu junto.
    - **Quando**: duas linhas, **Início** e **Fim**, ligadas por um traço com dois pontos (cheio no início,
      vazado no fim), com a data e a hora em campos separados (UI-FRM-008), cada um da largura do que cabe nele
      (a data com 12 rem a partir do `sm`, a hora com 7 rem). Na ~~Data única~~ **no futebol** (EVT-217) o Fim
      tem só a hora, e no lugar da data diz "No mesmo dia" ou "No dia seguinte", quando a hora de fim é antes da
      de início (EVT-129). No
      celular o rótulo da linha sobe para cima dos campos, e a data cresce até a hora.
    - ~~**A frase que relê o período**, embaixo das duas linhas, com o dia da semana: "Sábado, 20 de março de 2027,
      das 22:00 às 03:30 do dia seguinte." na Data única; "De sábado, 20 de março, às 22:00, a domingo, 21 de
      março de 2027, às 03:30." nos outros. Só aparece com o dia de início escrito; o ano só quando não é o
      corrente. É o que confirma que a data escrita é o dia certo sem abrir o calendário (a frase do Pixsellz
      no Pinterest). Substitui a dica da virada embaixo do fim.~~ Saiu em EVT-218.
    - ~~**Trocar a Data única por outra opção leva o fim para o dia seguinte** quando ele passa da meia-noite: na
      Data única o fim mora no mesmo dia, só com a hora, e "22:00 às 03:30" viraria um período que acaba antes de
      começar.~~ Desde EVT-217 é sair do futebol que leva o fim para o dia seguinte.
    - **O botão de continuar** é o primário grande, na largura da coluna, logo embaixo da ficha, como o "Criar
      evento" do Luma: fecha a ficha. O rótulo continua dizendo o destino (EVT-215).
    - **A troca para o cartão do resumo** continua a de EVT-213 e EVT-214: o nome, o local e o tipo escolhido
      viajam; a ficha e o botão somem subindo. ~~O título do tipo escolhido ganha o nome da troca por CSS, porque
      o rádio do DS não deixa estilizar o título.~~ Sem o tipo desde EVT-217.
    - O desenho de antes (os blocos soltos, os cartões em três colunas, o SEFAZ ao lado, as duplas de data e
      hora) fica comentado em `pages/CriarEvento.tsx`, e `InicioEFim` continua em `periodo-do-evento.tsx`.
    - **Pesquisa que embasou** (20/12/2026): W3C WAI, NN/g e GOV.UK sobre placeholder não ser rótulo; Baymard
      sobre busca de endereço (sugestão enquanto digita, resultado editável) e sobre uma coluna de campos com
      rótulo em cima; NN/g e GOV.UK sobre rádio em vez de segmentado quando a opção tem descrição, e sobre
      campos de data digitáveis com o calendário como apoio; Apple HIG sobre controle segmentado; Luma (ficha
      com Início e Fim ligados, a linha do local, o botão na largura), Partiful e Posh; no Pinterest, a criação
      de evento do Pixsellz (o período relido numa frase) e a do Facebook (início e fim em linhas, data e hora
      separadas).
      _(pages/CriarEvento.tsx, components/periodo-do-evento.tsx, components/tipo-de-evento.tsx,
      components/campo-sefaz.tsx)_

### Sem escolha de datas (20/12/2026, EVT-217)

- **EVT-217** **A linha Datas sai da ficha, e as sessões entram por um interruptor** (pedido do Victor em
  20/12/2026: "mesmo o evento acontecendo em um dia ou vários, eu posso criar sessões; o evento recorrente
  acontece para eventos que têm várias sessões em vários dias, é para ser algo muito escalável"; plano aprovado
  com "Pode implementar").
    - **Todo evento tem início e fim**, num dia ou em vários. Data única, Datas específicas e Temporada não diziam
      nada que o Quando não diga, e a Temporada (um ingresso para qualquer dia do período) é um evento de vários
      dias com uma sessão só. A ficha fica com **Onde** e **Quando** em todos os tipos, como já era no futebol.
    - **O Fim tem data em todo tipo, menos no futebol**, que é de um dia (EVT-174). Vale o que está nos campos:
      22:00 às 03:30 com a mesma data termina antes de começar, e o Continuar diz "O fim está antes do início. Se
      vai até a madrugada, escolha o dia seguinte." O início não sugere o fim (pedido de 18/12/2026); o calendário
      do fim abre no mês do início, que é o primeiro dia que ele aceita, e escrever a hora do fim com a data vazia
      põe nela a data do início.
    - ~~**A frase que relê o período** diz a data uma vez só quando o fim é no mesmo dia ("Sábado, 20 de março de
      2027, das 20:00 às 23:30."). Com o fim antes do início ela relê só o começo ("Começa sábado, 20 de março de
      2027, às 20:00."), para não afirmar um período que não existe.~~ A frase saiu em EVT-218.
    - ~~**"Dividir em sessões"** ("Dividir em largadas" no esportivo) é o `Toggle` do DS embaixo da frase, alinhado
      aos rótulos Início e Fim, com o apoio "Cada sessão tem horário e ingressos próprios." Começa desligado: a
      maioria dos eventos tem um horário só (Wander, 18/12/2026). Ligado, o botão vira "Continuar para as
      sessões" e a parte 2 abre na seção Sessões com a primeira já criada no início do evento (EVT-215).~~
      Substituído por EVT-218 no mesmo dia. Continua valendo: desligado, o evento tem uma sessão só; as sessões
      ficam guardadas no formulário (ligar de novo as traz de volta), mas só são gravadas com ele ligado. É o
      caminho de volta que o "Dividir em sessões" de 18/12 não tinha. No futebol e no evento recorrente gravado,
      ele não aparece.
    - **O cartão do resumo perde a linha do tipo**, e com ela a troca `abertura-tipo` da regra de CSS.
    - **Na edição**, o evento gravado de um horário só volta com a data do fim escrita, mesmo na madrugada
      seguinte; o gravado em sessões volta com o interruptor ligado.
    - **Quando o recorrente voltar** (EVT-207, `MOSTRAR_RECORRENTE`), a escolha volta com duas opções, Evento
      único e Evento recorrente, só no entretenimento, como no Eventbrite.
    - O rádio das datas, a validação "Escolha como serão as datas do evento." e o `formato: "dia"` fora do
      futebol ficam comentados em `pages/CriarEvento.tsx`; `CampoTipoDeEvento` e `escolherTipoDeEvento` continuam
      no código, sem uso.
      _(pages/CriarEvento.tsx, components/periodo-do-evento.tsx)_

### Sessões na ficha e campos com máscara (20/12/2026, EVT-218)

- **EVT-218** **O "Dividir em sessões" abre o cronograma na própria ficha** (pedidos do Victor em 20/12/2026:
  "esse toggle não me convence", "o texto 'Quarta-feira, 23 de dezembro, das 00:00 às 01:15.' não precisa" e "o
  botão dividir em sessões pode ser o que já mostra as configurações na tela"; plano aprovado com "Pode
  implementar").
    - **Sai a frase que relia o período** embaixo do Início e do Fim, em todos os tipos. `fraseDoPeriodo`
      continua em `components/periodo-do-evento.tsx`, sem uso.
    - ~~**"Dividir em sessões"** ("Dividir em largadas" no esportivo) é um `Button` link-gray com o +, alinhado aos
      rótulos Início e Fim: é uma ação, não um ajuste que vale na hora, então não é interruptor (NN/g). Clicado,
      o cronograma das sessões (EVT-175, o mesmo da parte 2) abre no lugar dele, deslizando a altura (`Surgir`,
      240 ms, sem movimento com "reduzir movimento"), com o título "Sessões" ("Largadas") e um X, "Voltar para um
      horário só", que fecha o cronograma sem apagar as sessões.~~ Virou checkbox em EVT-219. Continua valendo:
      ~~a primeira sessão já nasce do início do evento;~~ (desde 20/12/2026 o cronograma abre sem nenhum horário,
      EVT-219) sem data de início, o lugar diz "Os dias aparecem aqui quando o início tiver data.".
    - **A parte 2 perde a seção Sessões** e abre em "Sobre o evento"; o Continuar diz sempre "Continuar para
      descrição e venda". O erro das sessões ("Adicione ao menos uma sessão.") passa a contar no Continuar da
      primeira parte, embaixo do cronograma. A caixa antiga fica comentada em `pages/CriarEvento.tsx`.
    - **Data e hora são campos de texto com máscara** (`CampoData` e `SeletorDeHora`, compartilhados no
      Backstage): cursor, seleção e apagar como em qualquer campo; as barras e os dois-pontos entram sozinhos
      ("29012027" vira 29/01/2027, "2030" vira 20:30) e o celular abre o teclado numérico. A data tem o ícone de
      calendário à esquerda; tocar no campo abre o calendário do DS, que acompanha o que é digitado, e escolher
      um dia preenche e fecha. Ano com dois dígitos vira deste século ao sair ("27" é 2027). Data que não existe
      (31/02/2027) ou incompleta fica com a borda de erro. Na hora, digitar filtra a lista de 15 em 15 minutos
      pelo começo do horário ("2" mostra 02:00 a 02:45 e 20:00 a 23:45; "20" mostra 20:00 a 20:45); sem nada
      igual, a lista some e vale o digitado; ao sair, "20" vira 20:00 e "20:3" vira 20:30. Abrir sem digitar
      mostra a lista inteira rolada até a hora do campo. O Enter vale o que está escrito ("22" é 22:00). As
      versões em segmentos ficam no arquivo como `CampoDataEmSegmentos` e `SeletorDeHoraEmSegmentos`.
      _(pages/CriarEvento.tsx, components/dividir-em-sessoes.tsx, components/periodo-do-evento.tsx,
      components/cronograma-de-sessoes.tsx, ../components/campos-de-data-e-hora.tsx)_

### Sessões como campos (20/12/2026, EVT-219)

- **EVT-219** **"Dividir em sessões" é um checkbox, e cada sessão é um campo de hora** _(o checkbox saiu em EVT-235: a lista
  aparece com o intervalo)_ (pedidos do Victor em
  20/12/2026: "use um checkbox onde a caixa fica alinhada com as bolinhas de início e fim", "essa interação para
  adicionar e editar horário ainda não me pegou", "o tamanho do campo durante a edição e do badge após a edição
  me incomoda" e "se eu não posso criar um horário durante a edição, pode tirar o botão de adição nesse meio
  tempo"; plano aprovado com "Pode implementar").
    - **O checkbox** fica logo abaixo do Fim, na mesma grade do Início e do Fim: a caixa (16 px) no eixo dos
      pontos, o texto na coluna dos rótulos. É escolha que só vale no Continuar, e para isso o NN/g indica
      checkbox, não interruptor. Marcado, o cronograma desliza para baixo dele (`Surgir`); desmarcado, fecha, e as
      sessões ficam guardadas. O foco fica na caixa. Saíram o título "Sessões" e o X de voltar. Composto do DS: o
      `CheckboxBase` dentro do Checkbox do React Aria.
    - **Cada sessão é o mesmo campo de hora do Início e do Fim** (`SeletorDeHora`, 40 px de altura, 112 px de
      largura), sempre editável: do mesmo tamanho antes e depois de mexer, sem etiqueta para ler e campo para
      mudar (dois modos, NN/g) e sem confirmar, como no Calendly e no Cal.com. Ao lado de cada campo, o X de
      tirar (`ButtonUtility` xs, 28 px, acima dos 24 px do WCAG 2.5.8); o foco vai para o "+" da linha.
    - **O "+"** no fim da linha (ou "Adicionar horário", no dia vazio) cria um campo vazio com o cursor e a lista
      aberta: no último horário do dia ou, no dia vazio, no primeiro horário que o evento já usa (lembrar as
      escolhas anteriores, padrão "adicionar outro" do Home Office). Escolher, digitar a hora inteira ou o Enter
      já valem. Enquanto o campo novo está sem hora, o "+" da linha some; sair dele vazio tira o campo.
    - **A ordem fica parada enquanto o foco está na linha**, para nada trocar de lugar sob o cursor; ao sair, os
      campos deslizam para a ordem das horas (240 ms, sem movimento com "reduzir movimento"). Esvaziar o campo de
      uma sessão e sair da linha tira a sessão.
    - **Horário repetido no mesmo dia**: os dois campos com a borda de erro e "Já existe uma sessão às 20:00."
      embaixo da linha; o Continuar não passa ("Tire as sessões repetidas.", "Tire as largadas repetidas.").
    - **Marcar não cria horário** (20/12/2026, pedido do Victor: "ao marcar em Dividir em sessões, não crie o
      primeiro horário automaticamente"): o cronograma abre com os dias vazios, cada um com "Adicionar horário", e
      quem cria cada sessão é a pessoa. Antes, marcar criava a primeira sessão no início do evento (EVT-98), e um
      efeito a recriava sempre que o cronograma ficava vazio, então tirar a última era impossível; o efeito saiu
      junto (fica comentado em `pages/CriarEvento.tsx`). Tirar a última sessão deixa o cronograma vazio, com o foco
      no "Adicionar horário". Sem nenhuma sessão, o "Criar evento" não passa ("Adicione ao menos uma sessão.",
      embaixo do cronograma). Desmarcar e marcar de novo traz as sessões que já havia, sem criar outra.
    - O cronograma de etiquetas fica no arquivo como `CronogramaDeSessoesComEtiquetas` e
      `LinhaDoDiaComEtiquetas`, e o botão de EVT-218 como `DividirEmSessoesComBotao`.
      _(components/dividir-em-sessoes.tsx, components/cronograma-de-sessoes.tsx, pages/CriarEvento.tsx,
      ../components/campos-de-data-e-hora.tsx `abrirAoMontar`, `perto`)_

### Uma página só (20/12/2026, EVT-220)

- **EVT-220** **A criação volta a ser uma página só, como a edição** (pergunta do Victor em 20/12/2026: "ainda faz
  sentido essa divisão em duas partes? Começo a achar que não, porque independente da configuração da primeira,
  não gera consequência para a segunda"; plano aprovado com "Pode continuar").
    - **Por quê**: nada da parte 2 (Sobre o evento, Venda, Mapa) muda com o que a ficha responde. Ela só lia a
      ficha na seção Sessões, que subiu para a ficha em EVT-218; o "Aprimorar" da descrição lê o nome, o local e a
      data, que continuam acima dele. Etapas só se pagam quando uma resposta muda a seguinte (NN/g, wizards), e
      sem isso a divisão só cobrava o clique a mais, o cartão para voltar, o foco levado de uma parte à outra e
      os erros que puxavam de volta para a abertura. A edição já era assim.
    - **A tela**: a ficha (nome, Onde, Quando, banner) no alto e, embaixo, Sobre o evento, Venda e Mapa, com o
      rodapé de Cancelar e Criar evento desde o começo, com a instrução do próximo campo que falta (EVT-93). O
      Criar evento com algo faltando marca os campos e rola até o primeiro (EVT-60). Vale nos três tipos.
    - **Saem**: o botão Continuar, o cartão do resumo e o `?etapa=2`. Um endereço antigo com `?etapa=2` perde a
      etapa e abre a página inteira. O código das duas partes fica no arquivo, atrás da constante
      `EM_DUAS_PARTES` (`false`), e `components/resumo-da-abertura.tsx` fica sem uso.
      _(pages/CriarEvento.tsx)_

### O futebol com o Quando dos outros tipos (20/12/2026, EVT-221)

- **EVT-221** **O futebol tem as mesmas configurações de horário do entretenimento** (pedido do Victor em
  20/12/2026: "Futebol tem que ter as mesmas configurações de horário de entretenimento" e "Inclui o dividir em
  sessões").
    - Início e Fim, cada um com data e hora, e o checkbox "Dividir em sessões" com o mesmo cronograma (EVT-219).
      Antes o futebol era de um dia só (EVT-174): uma data, a hora de começar e a de terminar, e a hora do fim antes
      da do início contava como o dia seguinte.
    - O fim com a mesma data e a hora antes do início pede o dia seguinte, como nos outros tipos. Sem data, o
      Continuar diz "Escolha quando o jogo começa." (antes "Escolha o dia do jogo.").
    - Trocar de tipo não mexe mais nas datas; um rascunho que ainda estava no dia só ganha a data do fim. Na edição,
      o jogo carrega o fim com a data dele.
      _(pages/CriarEvento.tsx)_

### A ficha contínua (20/12/2026, EVT-222)

- **EVT-222** **Sobre o evento e Venda falam a língua da ficha** (pedido do Victor em 20/12/2026: o Onde e o Quando
  "tem visuais muito melhores que o restante, que parece um formulário extenso e cansativo de responder"; e "pense
  como posso chegar ao mesmo resultado de informações preenchidas usando outros tipos de campo, organização e
  afins"). Os mesmos dados de antes, com menos trabalho para preencher. Vale na criação e na edição, nos três tipos.
  O desenho em cartões continua no código, atrás de `FICHA_CONTINUA`.
    - **Linhas da ficha, sem cartão e sem divisor.** Cada pergunta é uma linha como as do Onde e do Quando (EVT-216):
      ~~o ícone na margem,~~ o rótulo e o campo embaixo (sem ícone desde 20/12/2026). As seções mantêm o título e perdem o cartão; o accordion das
      Configurações avançadas também perde a caixa e o recuo. Nenhum divisor, nem entre as linhas da ficha: 32 px
      entre as linhas e 48 px entre as seções, a ficha inclusive (antes 40 a 48 px com divisor entre as linhas e
      32 px entre as seções).
    - **Idade mínima** vira a fileira das seis caixas da classificação indicativa (L, 10, 12, 14, 16 e 18), um toque
      escolhe. Só a escolhida tem a cor oficial e o nome embaixo ("Livre", "14 anos"); as outras ficam cinza (pedido
      do Victor no mesmo dia: "deixa só a opção selecionada colorida, as outras ficam cinza"). Antes era uma lista.
    - **Categoria** (show ou festa) vira pílulas com ícone, as dez à vista. A escolhida segue o padrão de item
      selecionado do Backstage (BKS-123): sólida, preta com texto branco no claro e o inverso no escuro. ~~A
      secundária, opcional e rara, fica atrás de "+ Categoria secundária" e abre como lista; já nasce aberta quando
      tem valor.~~ **Até duas nas mesmas pílulas**, sob o rótulo "Categoria (até duas)" (desde 20/12/2026, pedido do
      Victor: "em Categoria, remova o categoria secundária, permita selecionar até duas"). Com duas marcadas, as outras
      ficam esmaecidas e sem clique até uma sair: trocar pede tirar uma antes, para nenhuma escolha sumir sem a pessoa
      ver. A primeira marcada grava `evento.categoria` e a segunda `evento.subcategoria`; tirar a primeira promove a
      segunda. O campo à parte e o "+" ficam no código, desligados (`SECUNDARIA_A_PARTE`). A ~~borda que anda~~ espera
      da leitura automática (EVT-189; skeleton desde 20/12/2026) cobre as pílulas enquanto a principal ou a segunda
      ainda são da leitura.
    - **Gênero musical e O que o público vai viver** mantêm a busca e ganham, embaixo, até cinco atalhos de um toque
      ("+ Pagode"). Os atalhos seguem a ordem do catálogo, um pouco de cada grupo, sem as que só valem em outra
      categoria e sem sazonal enquanto o evento não tem data. ~~Somem enquanto a leitura automática procura.~~ Enquanto a
      leitura automática procura, ficam no lugar, esmaecidos e sem clique, como o campo (desde 20/12/2026, pedido do
      Victor: "a parte com o botão de aprimorar some e faz a altura do campo pular"). Quando sumiam, as duas fileiras
      (72 px) saíam no clique do aprimorar e a descrição inteira subia.
    - **Descrição** continua o editor rico com o aprimorar (EVT-204), sob o rótulo "Descrição".
    - **Limite por usuário** vem antes das quantidades (EVT-199) e continua o campo de antes: "Defina um limite", o
      apoio no ícone de ajuda e "Mais opções" colado, abrindo os limites por tipo (EVT-178). O rótulo é o da linha.
      Por alguns minutos foi um campo curto com menos e mais, e voltou no mesmo dia (pedido do Victor: "O limite por
      usuário antigo era melhor, porque é uma configuração mais complicada").
    - **Ingressos colocados à venda** (era "Ingressos à venda"; pedido do Victor no mesmo dia): "Total, com as meias" e "Meias-entradas" lado a lado, curtos ~~(160 px cada)~~ ~~(desde 20/12/2026, as duas metades da coluna do limite: 184 px cada, 384 no total)~~ **as duas metades da largura toda do container**, e o limite com "Mais opções" também na largura toda (desde 20/12/2026, pedido do Victor: "coloca o input em full width no container"; por algumas horas do mesmo dia ficaram na coluna de 384 px do limite), com o Decreto 13.108 no
      ícone de ajuda do total. Embaixo das meias, quanto elas são do total ("25% do total"). Só informa: nenhum
      número é sugerido, porque a conta dos 40% é controversa (parecer do Procon-MG) e o teste de 17/12 usou 2.000 de
      8.000.
    - **O opcional atrás de um "+", perto do que ele completa** (pedido do Victor no mesmo dia: "Gostei de alguns
      campos escondidos, mas podemos aproveitar isso para posicionar melhor as coisas"):
        - "+ Programa de membros" logo depois do nome, no entretenimento e no esportivo (no futebol ele segue com os
          times, EVT-176). Volta para onde EVT-198 o pôs; tinha descido para a Venda em EVT-215. Aberto, é uma linha
          da ficha com o ícone ao lado, e a ajuda do campo vai para o rótulo da linha (pedido do Victor: "não segue o
          mesmo padrão dos outros labels com ícone do lado").
        - **Na largura toda do Onde** (20/12/2026, pedido do Victor: "coloque o mapa com largura de 100%"): o "+" e o
          mapa aberto ficam numa linha própria, embaixo do local e do código SEFAZ, de uma borda à outra do container
          (760 px). Antes moravam na coluna do local, e o mapa ficava da largura dela, com o SEFAZ ao lado. No celular a
          ordem é local, código SEFAZ e mapa, a mesma da leitura e do Tab. _(pages/CriarEvento.tsx, `embaixo` da
          `LinhaDaFicha`)_
        - "+ Adicionar mapa do lugar" dentro do Onde, 16 px embaixo do local (era "+ Mapa do lugar", com o
          `aria-label` "Adicionar o mapa do lugar"; o texto passou a dizer a ação em 20/12/2026, pedido do Victor: "troque o
          'Ver no mapa' por 'Adicionar mapa do lugar'", e o "Ver no mapa" do local saiu). Aberto, o bloco toma o lugar do "+": o rótulo do
          campo, sem ícone ("não precisa do ícone ao lado do label"), o quadro do mapa e, embaixo, "Remover mapa do
          lugar", que fecha o bloco, desfaz a escolha e devolve o foco ao "+". Com imagem enviada ele pergunta antes,
          com os textos do lixo do quadro ("Remover mapa?", EVT-141), ~~e o lixo do quadro sai: seriam dois "Remover
          mapa" com efeitos diferentes~~. O lixo do quadro voltou no mesmo dia, ao lado do "Trocar mapa", como
          **"Remover imagem"** (pedido do Victor: "para quem quiser trocar a imagem pelo mapa"): tira só a imagem,
          pergunta antes e devolve as duas opções com o bloco aberto. O "Trocar mapa" fica. O quadro tem o fundo do
          campo de texto, `bg-primary`, como o local logo acima (pedido do Victor, 20/12/2026; era `bg-secondary`). Antes era a seção Mapa, depois da Venda (EVT-184); na
          primeira versão do dia, a linha da ficha "Mapa do lugar", com ícone, logo depois do Onde, e depois o bloco a
          8 px do local, que o Victor pediu para 16.
        - ~~"+ Instagram" no fim do Sobre.~~ O Instagram saiu do formulário no mesmo dia, na criação e na edição
          (pedido do Victor: "Pode tirar o instagram também"). O perfil já gravado continua no evento e deixa de ser
          validado, para um perfil inválido antigo não travar o salvar sem ter onde corrigir.
        - O campo abre deslizando, com o foco nele, e nasce aberto quando tem valor ou erro. O "+" e o campo trocam
          de lugar no mesmo tempo e na mesma curva (o `troca` do `Surgir`), e o que vem embaixo anda numa direção só:
          com o "+" sumindo de uma vez a tela pulava, e com a saída atrasada ela passava do ponto e voltava.
    - **A Moeda vai para as Configurações avançadas**, como primeira linha, já em "Real brasileiro (R$)": quase
      nunca muda. O título do accordion ganha a linha "Já vêm preenchidas. Mude só se precisar." (UI-FRM-006). Sem limite nem quantidade, o esportivo fica sem a seção Venda, e a seção Mapa deixa de existir.
    - **Do critique de 20/12/2026** (ingresse-design-critique, aplicado no mesmo dia):
        - _(Sem efeito desde 20/12/2026: o "+" saiu com a categoria em até duas.)_ "+ Categoria secundária" ~~entra deslizando quando a principal é escolhida~~ fica sempre no lugar, desabilitado
          até haver principal (desde 20/12/2026, pedido do Victor para reservar o espaço: quando a leitura do aprimorar
          escolhia a categoria, o "+" entrava no fim e a descrição descia 36 px), e troca de lugar com o campo no
          `troca` do `Surgir`; antes surgia e sumia de uma vez e o que vinha embaixo pulava 36 px (UI-VIS-008). Se a
          leitura preencher também a secundária, o campo (44 px) ainda troca com o "+" e o que vem embaixo desce 24 px,
          deslizando.
        - O erro da categoria ("Escolha a categoria do evento.") entra e sai deslizando, como o dos campos do DS.
        - O editor da descrição na ficha se chama "Descrição", o rótulo que se vê (WCAG 2.5.3); antes o leitor de
          tela dizia "Como você descreveria seu evento?". Fora da ficha a pergunta continua sendo o rótulo.
    - **A coluna dos campos tem teto de ~~640~~ 800 px** (20/12/2026, pedido do Victor: "estou achando os campos bem largos e
      poderiam ser mais estreitos"; plano aprovado com "Sim, limitar a 640"). A coluna do formulário vai até ~~42rem: os
      2rem do ícone da ficha e 40rem (640 px) dos campos~~ 50rem (800 px) desde o mesmo dia (pedido do Victor: "a largura
      máxima pode mudar para 800px"), com os containers e sem os ícones: os campos ficam com 760 px, entre os 20 px de
      respiro do container. Com o banner ao lado, ela encolhe quando a tela não comporta os dois: 767 px em 1280 e
      572 em 1024; em 1440 e 1920 fica com 800. Antes ela crescia com a tela: 747 px em 1280, 868 em 1440 e
      1207 em 1920, e a descrição passava de 100 caracteres por linha. Os campos curtos não mudam (data 152 px, limite
      até 384 px). Abaixo do lg o teto vai na própria grade (578 px no tablet de 768). Fontes: USWDS (formulário de
      320 a 480 px, tokens até 640), GOV.UK (conteúdo em dois terços, cerca de 640 px, para até 75 caracteres por
      linha), Polaris (página estreita de 662 px), Luma (coluna de campos de 566 px), Atlassian, Baymard, NN/g e Carbon
      (campo do tamanho da resposta) e WCAG 1.4.8 (até 80 caracteres por linha).
    - **O banner se centra na sobra à direita** (no mesmo dia, pedido do Victor: "centralize o banner no espaço que o
      banner tem"): a coluna dele fica com o resto da largura (`1fr`, nunca menor que o banner) e ele no meio dela,
      com o mesmo espaço dos dois lados (53 px em 1280, 114 em 1440, 284 em 1920). Sem sobra (1024 px, ou a edição,
      com a barra do evento à esquerda), ele fica colado como antes. O teto fica na trilha da grade, e não nela, para
      a faixa da capa, centrada na grade, não sair do lugar.
    - **Na criação o banner começa na linha do título da página** (no mesmo dia, pedido do Victor: "na primeira dobra,
      o banner pode ficar mais para cima, porque está sendo cortado"). Antes ele nascia abaixo do cabeçalho, em 130 px,
      e com o endereço à vista a galeria passava por baixo da barra de ações (52 px em 1440 × 690). Agora sobe os 66 px
      do título e do vão, fica logo abaixo do botão Guia e não bate nele em largura nenhuma. A conta da largura reserva
      19rem da altura da tela (eram 22rem) e o piso da largura caiu de 256 para 224 px: a coluna inteira, com endereço,
      pôster, galeria e nota, cabe acima da barra de ações até uns 660 px de altura. Ao rolar, gruda a 24 px do topo,
      como antes. A edição não mudou (340 px fixos, abaixo do cabeçalho).
      _(pages/CriarEvento.tsx, `larguraDaColuna`)_
    - ~~**Sem ícones na margem; o Onde e o Quando viram blocos com fundo**~~ (20/12/2026, com a ficha do Luma de
      referência; desfeito no mesmo dia, pedido do Victor: "volte os campos ao que eram, a faixa etária tá cortada").
      A ficha voltou ao desenho de antes; o dos blocos ficou comentado no código (ver Em aberto).
    - **A ficha em containers** (no mesmo dia, pedido do Victor: "estou sentindo falta é o agrupamento dos campos em
      containers, então onde e quando pode ficar em um container, mas o background pode ser um branco com 5% de
      opacidade", e depois: "Sobre o evento, Venda e Configurações também tem que ter o fundo"). Quatro containers,
      com 32 px entre um e outro (antes, 48 px entre as seções soltas):
        - o Onde e o Quando juntos, sem título: quando e onde o evento acontece é uma pergunta só;
        - Sobre o evento, Venda e Configurações avançadas, cada um com o título dentro, 20 px acima da primeira linha.
          O título das Configurações é o gatilho do accordion, por isso os títulos moram dentro.
      Cada container tem a largura da coluna (42rem), alinhado ao nome do evento, com 20 px de respiro (16 no celular)
      e cantos de 16 px; dentro, as linhas são as de sempre, ~~com o ícone na margem~~ sem o ícone ao lado do rótulo
      (no mesmo dia, pedido do Victor: "ao lado do label pode remover o ícone"): rótulo e campos começam no respiro do
      container, e o código SEFAZ fica na segunda coluna, ao lado do local, com o rótulo na linha do "Onde". Fundo branco a 5% no escuro
      (`dark:bg-alpha-black/5`: o DS inverte o `alpha-black` no tema escuro), translúcido, com a textura do topo passando
      por ele; no claro, branco (`bg-primary`), como o card do evento (pedido do Victor no mesmo dia: "o fundo na
      versão light, tem que ter a cor branca"; por algumas horas foi preto a 5%). Vale na criação e na edição. Com o respiro do container, a idade escolhida não encosta mais
      na margem.
      _(pages/CriarEvento.tsx, `CONTAINER_DA_FICHA`, `Secao`; components/configuracoes-avancadas-do-evento.tsx)_
    - Fontes: NN/g (simplificar a entrada, reduzir a carga cognitiva), Baymard (largura do campo na medida da
      resposta), `research/2026-11-08-accordion-em-formularios.md` (accordion só para o opcional).
      _(pages/CriarEvento.tsx, components/escolhas-da-ficha.tsx, components/classificacao-indicativa.tsx,
      components/campo-sugerindo.tsx, components/configuracoes-avancadas-do-evento.tsx,
      ../components/descricao-rica.tsx)_

### Editar evento (Informações do evento, `/backstage/informacoes-evento`)
- **EVT-120** Informações do evento é o formulário da criação (os mesmos blocos e campos do tipo do evento), preenchido com o evento em contexto, dentro do evento (rail à esquerda), com "Visão geral" para voltar desde 22/11/2026 (a tela saiu do menu, BKS-07; antes não tinha voltar). O link de compra saiu desta tela em 20/11/2026 (EVT-21 e EVT-22 ficam sem lugar na tela). O banner, fixo ao rolar, gruda abaixo da barra do topo (antes o topo dele sumia sob ela). Título da primeira seção na edição: EVT-156. _(pages/InformacoesEvento.tsx, pages/CriarEvento.tsx, `EditarEvento`)_
- **EVT-121** O formulário abre com o que está gravado: tipo (travado, EVT-163), nome, categoria, tags, local e cidade, entradas do local (EVT-166), vídeo (EVT-165; desde 14/12/2026 sem campo na tela, o link antigo só é mantido), banners adicionais como recortes inteiros na galeria (EVT-164, EVT-191), programas de membros (EVT-188), dias e horários (uma sessão, direto; várias, em sessões), moeda, idade mínima, descrição, capa (como recorte inteiro), mapa, configurações avançadas e, no futebol, a partida. _(pages/CriarEvento.tsx, `formularioDoEvento`)_
- **EVT-122** "Salvar alterações" grava no banco (`atualizarEvento`) e mostra o toast "Informações do evento salvas."; a barra passa a "Nenhuma alteração.". Mudar o nome troca o slug do link de compra. Com vendas, o efeito é avisado antes (EVT-150). _(pages/CriarEvento.tsx, `salvarEdicao`)_
- **EVT-123** Sem alteração, "Descartar alterações" e "Salvar alterações" ficam desativados. "Descartar alterações" pede confirmação ("Descartar as alterações?") e volta o formulário ao que está gravado. _(pages/CriarEvento.tsx)_
- **EVT-124** As sessões do formulário ocupam as gravadas na ordem: cada uma mantém o id e o catálogo (grupos e ingressos) e só troca horário; sessão a mais nasce vazia. Tirar uma sessão que já tem ingresso não grava e avisa "Não dá para tirar uma sessão que já tem ingressos. Mude o horário dela em vez de removê-la." _(pages/CriarEvento.tsx, `salvarEdicao`)_
- **EVT-125** A capa só é regravada se a imagem ou o recorte mudarem. Status, ingressos, aberturas e questionário não mudam por aqui. _(pages/CriarEvento.tsx)_
- **EVT-126** As mesmas validações da criação valem para salvar (EVT-60, EVT-93): eventos antigos sem categoria ou descrição pedem esses campos antes de salvar. _(pages/CriarEvento.tsx)_
- **EVT-127** No show ou festa (criação e edição), o campo aberto "Como é o evento" dá lugar a **Tags**, logo abaixo de Sobre o evento. As tags ficam dentro do próprio campo, ~~como selos só com o nome e o X (sem avatar nem ícone)~~ como fichas com ícone, nome e X (desde 14/12/2026, EVT-189), e a busca segue ao lado delas: digitar procura no catálogo de tags (pelo nome e pelos termos, sem acento) só as que valem para a categoria e a data, numa lista logo abaixo do campo; escolher adiciona a tag e limpa a busca. Apagar com a busca vazia tira a última tag. ~~Sem texto de apoio, a não ser "Buscando…" com o spin durante a leitura automática (EVT-128).~~ Sem texto de apoio; durante a leitura, a borda anda (EVT-189). Salvar grava as tags do campo. A criação usa o mesmo campo (EVT-97). _(pages/CriarEvento.tsx, `CampoDeTags`)_
- **EVT-128** ~~A leitura por embedding (criação e edição) só adiciona: roda ao abrir a tela e 1,2 s depois de a pessoa parar de mexer no nome, na descrição ou no banner (sem precisar sair do campo); as tags válidas que ela acha e que ainda não estão no evento entram sozinhas no campo Tags. A categoria não muda. Tirar uma tag pelo X impede que a leitura a traga de volta enquanto a tela está aberta.~~ Substituída em 14/12/2026 por EVT-189: a leitura vem do nome e do banner e cada campo é dela até a pessoa mexer nele. _(pages/CriarEvento.tsx, data/tags-do-evento.ts)_
- **EVT-129** Evento num dia só com o horário de fim antes do de início termina no dia seguinte, como nas sessões: o campo "Termina às" mostra o dia seguinte no rótulo e o texto de apoio "Termina no dia seguinte.", e o fim é gravado no dia seguinte. Fim igual ao início continua com o erro "Escolha um fim depois do início.". O fim sugerido (4 h depois do início) passa da meia-noite em vez de parar em 23:59. Na edição, evento de um dia que termina na madrugada seguinte abre assim. _(components/periodo-do-evento.tsx, pages/CriarEvento.tsx)_ Desde 14/12/2026, o texto diz a parte do dia: "Termina na madrugada do dia seguinte." (antes das 6:00), "na manhã", "na tarde" ou "na noite", e o rótulo não leva mais a data ("Começa às", "Termina às"). _(components/periodo-do-evento.tsx `dicaDaVirada`)_
- **EVT-130** Evento em rascunho só publica com a abertura de vendas programada (ao menos uma abertura com ingresso do evento, a mesma regra do guia, GDC-03). Até lá, "Publicar evento" no card do evento fica desativado, com ~~"Programe a abertura de vendas para publicar." (o link leva a Aberturas de vendas)~~ o motivo no tooltip do botão (EVT-159), e qualquer outro caminho para publicar (celular, guia) mostra o toast "Programe a abertura de vendas antes de publicar o evento." sem abrir o modal. _(components/Backstage.tsx, guia-de-configuracao/data/passos.ts)_
- **EVT-132** Times, campeonatos, programas de membros e políticas da criação e da edição são da organização em contexto: um padrão neutro, sem nome de clube nem de outra organização (times: a própria organização e "A definir" ~~; campeonatos: estadual, nacional, copa nacional, amistoso~~, e desde 14/12/2026 os clubes e os campeonatos do futebol brasileiro, EVT-187; programa: ~~"Programa de membros da organização"~~ quatro fictícios desde 14/12/2026, EVT-188; políticas: padrão, sem reembolso, meia-entrada e gratuidades), mais as opções que os eventos dela já gravaram (partida e política) e as que ela acrescentou. Id gravado num evento antigo e fora dessas listas aparece com o nome da lista fixa de antes ou com o id legível. Itens › Configurações de ingressos lista as mesmas políticas. _(data/opcoes-evento.ts, `opcoesDaOrganizacao`)_
- **EVT-133** Nesses quatro campos, digitar filtra a lista (sem acento); o que não está nela aparece como "Adicionar “…”" (desde 14/12/2026 nenhum campo da criação tem mais o "Adicionar": times, campeonatos e programa de membros vêm do back-end e aceitam só a lista, EVT-187 e EVT-188, e o programa virou seleção de vários; a Política saiu da criação, EVT-84). Escolher grava a opção na organização (`opcoesDeEvento`), seleciona no campo e ela volta nas próximas criações e edições da mesma organização, nunca em outra. Nome que já existe na lista (sem diferenciar maiúsculas) usa a opção existente. _(components/campo-opcao-da-organizacao.tsx, data/opcoes-evento.ts, `adicionarOpcaoDaOrganizacao`)_
- **EVT-134** Marcos & anotações ficam no evento, no banco (`Evento.marcos`). Evento sem lista gravada mostra os marcos iniciais, tirados dos dados dele e só com datas até hoje: início das vendas (primeiro dia da curva, se antes da primeira sessão), cada abertura de vendas ("Abertura de vendas: …", com "Vende até dd/mm."), viradas de lote pela data limite (até 4, as mais recentes, com o preço de antes e depois), sessões realizadas (até 3 em evento de várias sessões; "Dia do evento" em evento de uma) e "Evento encerrado" no status encerrado; sem nada disso, "Evento criado no Backstage". A primeira mudança (adicionar ou remover) grava a lista inteira no evento. _(data/marcos.ts, pages/VisaoGeralEvento.tsx)_
- **EVT-135** Marcos que este navegador guardava no `localStorage` (`backstage-marcos`, até 21/11/2026) vão para o evento na primeira visita à Visão geral dele, se o evento ainda não tem lista no banco, e saem do `localStorage`. _(data/marcos.ts, `migrarDoNavegador`)_
- **EVT-149** Trocar de evento com alteração pendente em Informações do evento pergunta antes (desde 22/11/2026): a troca do rail, da barra do celular ou dos Relatórios (BKS-129) abre a confirmação "Descartar as alterações?" com "Trocar de evento descarta as alterações não salvas deste."; "Descartar" troca o evento (o formulário remonta com o outro) e "Continuar editando" fica no mesmo evento. Sem alteração, troca direto. Antes a troca remontava o formulário e apagava o que foi digitado, sem aviso (era ação de menu, e EVT-138 só pega links). _(pages/CriarEvento.tsx, ../components/troca-de-evento.ts)_
- **EVT-150** Editar evento com vendas avisa o efeito (desde 22/11/2026): com ingressos vendidos, mudar o nome mostra no campo "O link de compra muda com o nome, e o link já divulgado para de funcionar."; e "Salvar alterações" com nome, data e horário, local ou moeda mudados abre "Salvar com vendas no evento?", com "N ingressos já foram vendidos. Ao salvar:" e o que muda (o link, a data para quem já tem ingresso, o local, a moeda das próximas vendas), "Continuar editando" e "Salvar alterações". Sem vendas ou sem essas mudanças, salva direto. _(pages/CriarEvento.tsx)_
- **EVT-156** Na edição, a primeira seção do formulário se chama "Página do evento" (o que aparece na página do evento), para não repetir o título da tela, "Informações do evento" (desde 22/11/2026, UI-VIS-014). Na criação, continua "Informações do evento". _(pages/CriarEvento.tsx)_
- **EVT-131** Em Informações do evento, a imagem do evento (banner) tem largura fixa de 340 px no desktop (a partir de 1024 px). Na criação, a largura continua saindo da altura da tela (EVT-85). _(pages/CriarEvento.tsx)_

### Validações
- **EVT-60** Criar evento: o clique valida, marca cada campo com a mensagem (ligada ao campo), rola até o primeiro. ~~Toast "Revise os campos destacados para criar o evento."~~ Saiu em 12/11/2026: os campos marcados e a instrução da barra (EVT-93) já dizem o que falta. _(pages/CriarEvento.tsx)_
- **EVT-61** Obrigatórios: Nome, Local, Data e hora inicial e final (o fim depois do início); no futebol, mandante e visitante diferentes; no esportivo, Modalidade; no show ou festa, Categoria; local escolhido na busca; sessões extras preenchidas e entre o início e o fim (cada uma marcada); limite desligado com quantidade; mapa de assentos escolhido quando essa for a origem. _(pages/CriarEvento.tsx)_
- **EVT-30** ~~Criar evento: Nome, Data e horário, Local e Produtor obrigatórios, botão desabilitado~~ substituída por EVT-60 e EVT-61.
- **EVT-31** Alterar status: confirmar fica desabilitado enquanto o destino for o status atual. _(components/AlterarStatusModal.tsx)_
- **EVT-32** Encerrar exige marcar "Entendo que essa ação não pode ser desfeita"; o aviso diz "O evento será encerrado e as vendas serão interrompidas. Essa ação não pode ser desfeita." _(components/AlterarStatusModal.tsx)_
- **EVT-33** Marco: "Salvar" fica desabilitado sem título. _(pages/VisaoGeralEvento.tsx)_

### Estados
- **EVT-46** Criar evento: falha ao carregar as listas mostra "Não foi possível carregar as listas (times, moedas, políticas)." e "Tentar de novo". _(pages/CriarEvento.tsx)_ Desde 22/11/2026 é o Alert do DS (`AlertFloating`, cor de erro), começando pelo que fazer: título "Tente carregar as listas de novo", texto "Times, moedas e políticas não carregaram." e a ação "Tentar de novo"; antes era um aviso com fundo feito à mão.
- **EVT-40** Dois vazios: busca sem resultado mostra, num cartão, "Nenhum evento encontrado. Tente outro nome, produtor ou local." com "Limpar busca", que apaga o termo (BKS-118; até 21/11/2026 era um estado vazio sem ação); organização sem nenhum evento mostra "Nenhum evento ainda" / "Crie o primeiro evento da organização para começar a vender." com o botão "Criar evento" e o menu de tipos (UI-EST-006). _(pages/Eventos.tsx)_
- **EVT-41** Encerrado: o menu do evento mostra só o selo e o aviso "Evento encerrado. O status não pode mais ser alterado.", sem dropdown (BKS-72). _(components/Backstage.tsx)_
- **EVT-42** Link de compra não aparece enquanto o documento do evento não carrega do banco. _(pages/InformacoesEvento.tsx)_
- ~~**EVT-43** Visão geral sem dados de venda: só o título e "Este evento ainda não tem vendas para acompanhar."~~ Substituída por EVT-155 em 22/11/2026. _(pages/VisaoGeralEvento.tsx)_
- **EVT-44** Marcos vazio: "Nenhuma anotação ainda." _(pages/VisaoGeralEvento.tsx)_
- **EVT-137** Visão geral: "Editar informações" (botão secundário, abaixo do título) abre Informações do evento, com e sem vendas. Desde 22/11/2026 é o caminho para editar o evento de dentro dele, porque Informações do evento saiu do menu (BKS-07). _(pages/VisaoGeralEvento.tsx)_
- **EVT-45** Visão geral mostra "faltam N dias" ou "evento realizado" quando a data já passou. Com o plural do idioma desde 22/11/2026: EVT-152. _(pages/VisaoGeralEvento.tsx)_
- **EVT-146** Evento realizado na Visão geral (a data já passou, EVT-45; desde 22/11/2026): sem projeção nem "ritmo atual". O primeiro cartão vira "Faturamento final", com a meta atingida ("O evento fechou com N% da meta.") e sem o marcador da projeção; a velocidade vira "Vendas por dia", com Ingressos vendidos e Ticket médio no lugar dos ritmos de 7 e 30 dias, e o gráfico continua. O Guia some em evento realizado (GDC-76). O painel pós-evento completo é decisão humana (Em aberto). _(pages/VisaoGeralEvento.tsx, data/vendas.ts `realizado`)_
- **EVT-147** A série da Visão geral vai até ontem (desde 22/11/2026, como EVT-03): o gráfico, os ritmos de 7 e 30 dias, a variação e a projeção usam só dias fechados (`serieFechada`). O faturamento continua somando tudo, inclusive o pago hoje. Antes a curva despencava a zero no dia de hoje, que ainda não acabou. Sem nenhum dia fechado (primeira venda hoje), o gráfico dá lugar a "As vendas de hoje entram no gráfico amanhã, quando o dia fechar." _(data/vendas.ts, pages/VisaoGeralEvento.tsx)_
- **EVT-148** Marcos com retorno (desde 22/11/2026): a linha entra e sai deslizando a altura (`useTransicao`, só um fade curto com movimento reduzido); salvar mostra "Anotação salva." e remover "Anotação removida.", os dois com "Desfazer" (que tira o que entrou ou devolve o que saiu); falha de gravação mostra "Não foi possível salvar a anotação. Tente de novo." ou "Não foi possível remover a anotação. Tente de novo." e o formulário fica como estava. O "Salvar" mostra carregando enquanto grava. Antes não havia transição nem toast, remover não tinha volta e a falha era ignorada. _(pages/VisaoGeralEvento.tsx, data/marcos.ts)_
- **EVT-151** Datas do gráfico de vendas com `Intl` (desde 22/11/2026): "14 out" no eixo e "14 out 2026" no tooltip, no lugar do "10-14" (mês-dia). _(pages/VisaoGeralEvento.tsx)_
- **EVT-152** A fase do evento no subtítulo da Visão geral usa o plural do idioma (desde 22/11/2026): "Faltam 12 dias.", "Falta 1 dia.", "É hoje." ou "Evento realizado.". Antes saíam "Faltam 1 dias." e "Faltam 0 dias.". _(pages/VisaoGeralEvento.tsx)_
- **EVT-153** O gráfico de vendas marca os marcos (desde 22/11/2026): cada marco do período vira uma linha tracejada na cor do tipo (`TIPO_MARCO_COR`), e o tooltip do dia lista os marcos dele ("Virada de lote: …"). O subtítulo diz "Ingressos por dia, até ontem." e, havendo marcos no período, "As linhas marcam os marcos e anotações." (antes prometia "o efeito de cada marco na curva" sem marcar nada). O gráfico tem um resumo para leitor de tela (período e o maior dia). _(pages/VisaoGeralEvento.tsx)_
- **EVT-154** Visão geral sem meta (desde 22/11/2026): só o faturamento e "Este evento não tem meta de faturamento para comparar.", sem barra, sem porcentagem e sem projeção. Antes saíam "Meta R$ 0", "Infinity% atingido" e, só com cortesias, "NaN%" (e o marcador em `left: NaN%`). A ação para definir a meta espera a decisão de onde ela se define (Em aberto). _(pages/VisaoGeralEvento.tsx)_
- **EVT-155** Visão geral sem vendas (desde 22/11/2026): o estado vazio do DS (EmptyState) com o motivo, lido do estado do evento (o mesmo do Guia), e a ação que resolve: sem ingressos, "O evento ainda não tem ingressos…" com "Criar ingressos"; sem abertura, "Nada está programado para entrar à venda…" com "Programar abertura"; em rascunho, "O evento está em rascunho e não vende…" com "Publicar evento" (abre o modal de status); à venda, "Os ingressos estão à venda…" com "Ver ingressos e produtos". O subtítulo com a data e a fase (EVT-152) e "Editar informações" continuam. Substitui EVT-43. _(pages/VisaoGeralEvento.tsx)_
- **EVT-157** Um desenho de métrica na Visão geral (desde 22/11/2026, UI-DS-009): ritmos, ticket médio, ingressos vendidos e métodos de pagamento usam a mesma peça, com a anatomia do MetricsSimple do DS (rótulo como h3, valor, o indicador de variação do DS) e contorno, em vez do cartão cinza dentro do cartão. Antes eram dois desenhos (velocidade e pagamento) além do `CartaoMetrica` de Eventos. _(pages/VisaoGeralEvento.tsx, `Metrica`)_

## Medição (Criar evento)

- **Hipótese:** Observamos que o produtor cria eventos com campos que não fazem sentido para o tipo (ex.: futebol sem times). Acreditamos que escolher o tipo antes do formulário reduz eventos criados com dados errados. Para verificar, medindo os erros de validação por campo e as edições feitas logo depois de criar. Estaremos certos se as edições na primeira hora após criar caírem. > LACUNA: valor atual dessas edições; buscar no Backstage em produção.
- **Métricas:** tempo do menu até "Criar evento" concluído; erros de validação por campo; taxa de descarte (EVT-64).
- **Eventos a instrumentar:** `evento_tipo_escolhido` (tipo), `evento_criacao_erro` (campos), `evento_criacao_descartada` (tipo, campos preenchidos), `evento_criado` (tipo, tem sessões extras, limites usados, avançadas alteradas).
- **Validar com:** 3 a 5 produtores, um de cada tipo (clube de futebol, casa de shows, organizador de corrida), criando um evento real deles no protótipo.
- **Antes de ir (EVT-223):** Observamos que 10% a 12% dos cerca de 600 mil chamados do SAC por ano são dúvidas sobre o
  próprio evento (documento "Descrição eventos"). Acreditamos que perguntas obrigatórias de resposta pronta põem essas
  respostas na página. Mediremos, por pergunta, a taxa de ~~"Não informar"~~ pergunta em branco (desde o critique de
  21/12/2026 o bloco é opcional) e, por evento, os chamados sobre horário,
  acesso, idade e itens proibidos. Estaremos certos se esses chamados caírem nos eventos criados com o bloco e a
  taxa de branco ficar baixa. Pergunta muito deixada em branco está mal feita ou é opcional de verdade. Eventos:
  `antes_de_ir_respondida` (pergunta, opção), `antes_de_ir_previa_aberta`, `evento_criacao_erro` com `antesDeIr`.
  > LACUNA: chamados por tema hoje, por evento; o documento dá só o total.

## Depende de / afeta

- **Depende de:** banco unificado `@/plataforma` (eventos); mock `data/vendas.ts` para métricas.
- **Afeta:** site (só lista publicados, via `apareceNoSite`); link de compra `/e/<slug>` e seleção (`/comprar/:id`) só vendem em privado ou publicado (`vendeNoLink`); checkout e carteiras recebem pedidos só desses eventos. O evento em contexto escolhido aqui alimenta Ingressos, Informações do evento e o cartão do menu do evento.

## Em aberto

### Das datas do ano (28/12/2026, EVT-244)

- **Carnaval, Réveillon e Festa junina como categoria**: saíram da lista a pedido do Victor, depois de entrarem a
  pedido da Design Weekly de 21/12 (Juliana e Wander). O código está comentado no catálogo; a cor própria das pílulas
  sazonais e a tag que acompanhava a categoria (`comTagsSazonais`) ficaram sem uso. Falta decidir se voltam.

### Da IA grátis (28/12/2026, EVT-243)

- **Voltar ou não ao Claude depois do teste de usabilidade.** A IA grátis escreve pior que o Sonnet (blocos com um
  item só, inferências como "os portões abrem no horário de início"), demora mais (de 16 a 50 s, contra 7 a 10 s) e
  não lê o cartaz, então o line-up que vinha da arte some. O plano grátis do OpenRouter também tem limite diário de
  pedidos. Para voltar: `VITE_IA_DO_CADASTRO=claude`.
- **A IA grátis no site** (29/12/2026): a chave do plano grátis é uma só para todos os participantes do teste, e o
  limite diário de pedidos vale para o site inteiro. No mesmo dia o Particle-1 respondeu limite de uso (429) num
  teste e 35 s no outro; o Nemotron cobriu. Depois do teste, decidir se a função sai do site ou se a chave ganha
  créditos. A chave guardada no banco (30/12) é um atalho para o teste: com acesso às variáveis da Vercel, passar
  para `OPENROUTER_API_KEY` e apagar a linha de `links_curtos`.

### Da semana agrupada (28/12/2026, EVT-237)

- **Dois nomes para a mesma coisa**: no Criar evento (cartão e, desde EVT-241, painel "Ver no calendário") a seção se
  chama "Datas fora da regra", e no evento recorrente, "Datas especiais" (REC-13); desde EVT-242 a legenda do mês do
  painel segue o editor de cada um. Falta escolher um nome só.
- ~~**O painel do calendário não edita as datas fora da regra na criação**~~ Resolvido em EVT-241: o painel usa os
  mesmos sete dias e as datas fora da regra do cartão.
- **A forma da gaveta do dia** (EVT-242): em 28/12/2026 foram três, nesta ordem: por cima do mês, à direita; ao lado,
  empurrando o mês, com uma linha vertical (commit f250f8cc, o código está comentado em `painel-de-horarios.tsx`); e a
  atual, subindo de baixo por cima do mês. Falta o Victor fechar.
- **Várias datas de uma vez**: o Cal.com deixa escolher várias datas no calendário e dar o mesmo horário a todas (fechar
  24, 25 e 31/12). Aqui é uma data por vez, como no evento recorrente.

### Da prévia com a página da main (22/12/2026, EVT-233 e EVT-234)

- **A página da main usa "·" para separar informação** ("Sáb 9 jan 2027 · 20h", "Local · como chegar", "Início às 20h ·
  fim previsto às 03h"), contra a regra do Backstage de não usar símbolo separador. A prévia copia o site como ele é;
  levar ao time do site.
- **A main não tem as linhas das Regras de entrada**: portões, limite, documento, itens proibidos e contato aparecem na
  prévia (pedido do Victor), mas o site de verdade ainda não as mostra. Até o site ter, a prévia promete mais do que a
  página publicada entrega.
- **Menores acompanhados em 18 anos**: a main tira a frase dos menores quando a classificação é 18 ("an 18 rating keeps
  minors out", `page-content.ts` `ageValue`), e o cadastro deixa marcar "Menores de 18 anos entram acompanhados"
  (EVT-231). A prévia mostra o que o produtor marcou. Decidir junto da regra dos menores com o Jurídico (EVT-230).
- **Os títulos da descrição não têm estilo na main**: "Line-up" e "Perguntas frequentes" aparecem como texto comum, quase
  do tamanho dos parágrafos. A prévia copia; levar ao time do site.
- **O mapa é uma busca pelo nome do local**: o Local do cadastro não tem coordenadas nem endereço, então o mapa procura
  "local, cidade" no Google Maps; a main usa o ponto do local.
- **A data no lugar do "Dia 1"** só pode sair quando a sessão de cada dia está nos dados (testado assim). Com o festival
  cadastrado como uma data só, de início a fim, o line-up deve ficar com "Dia 1", "Dia 2" (não testado).

### Da conversa com a Jana (22/12/2026, EVT-232)

- **O cronograma de até 8 dias segue com os botões sem borda** (o + e o mapa de cada dia): a borda entrou só na semana do
  recorrente, onde a Jana apontou. Os dois jeitos do mesmo "Dividir em sessões" estão diferentes; decidir se o
  cronograma acompanha.
- **O gerar continua levando o tempo do modelo** (7 a 14 s). Para parecer mais rápido de verdade, o próximo passo é o texto
  entrar enquanto é escrito (a resposta em partes do `claude -p`), no lugar das etapas.
- **Teste com produtores** (Victor e Jana, 22/12/2026): um evento simples e um mais complexo (lugar marcado, várias
  sessões), em grupos, com as tarefas validadas pela Jana.

### Do critique de 22/12/2026 (EVT-230)

- **A regra dos menores precisa do Jurídico.** Em branco, a página diz que menores abaixo da classificação não entram,
  nem acompanhados; marcado, que entram com pai, mãe ou responsável legal (leitura da Portaria MJSP 502/2021 e do ECA,
  art. 75, já usada desde EVT-223). Confirmar que o produtor pode barrar quem vem acompanhado e qual deve ser o padrão.
  E em 18: se menores de 18 podem entrar acompanhados num evento classificado para 18 (até 22/12/2026 a página dizia
  "Proibido para menores de 18 anos." sem pergunta).
- **Medir a escolha da descrição** (UI-PRC-005): o protótipo não registra nada. Instrumentar `descricao_escolha`, com
  `caminho` (`gerar` ou `escrever`) e `bloqueado` (o gerar tocado sem nome ou local), para saber se o cartão leva mais
  gente à IA. Junto da taxa de descrições geradas publicadas sem mexida (EVT-225).
- **Para revisão humana**: o leitor de tela nos cartões e nos checkboxes, e o peso da borda girando num notebook fraco.

### De 21/12/2026 (EVT-224 a EVT-226)

- **O gerar reabre a reunião de 16/12** (EVT-225 contra EVT-204): a Viviane saiu dela com "a ferramenta não escreve
  descrição do nada" e o modelo como dica, para muito evento não subir com texto genérico. O Victor pediu as duas ações.
  Levar a ela o desenho e, depois, a taxa de descrições geradas que são publicadas sem mexida.
- **Perguntas frequentes repetem o "Informações gerais" do site** (EVT-225 com EVT-224; o bloco "Regras de entrada" do
  texto saiu em EVT-234, as perguntas ficam): classificação e documento
  aparecem nos dois lugares da mesma página. Para a IA que lê a página, a repetição não pesa; para quem lê, sim. Quando
  o site mostrar todo o "Antes de ir", as perguntas podem ficar só com o que não tem lugar próprio.
- **O que o site tem e o cadastro não preenche** (visto na prévia, EVT-224): Atração e "Quem vai" (line-up), "Mesma
  turnê", "Como chegar" e a foto do local, e o "Instagram do evento" (o campo saiu do formulário em 20/12). E o
  inverso: itens proibidos, contato e o horário de fechamento não têm linha própria no "Informações gerais" (só entram
  pela descrição gerada). Na página, os títulos da descrição são parágrafos em negrito, não títulos.
- **A prévia mora no navegador** (EVT-224): outro navegador, ou outra pessoa, não vê a prévia. É um retrato do momento
  em que abre; mudar o formulário com ela aberta não é possível (o modal cobre a tela), e reabrir tira outro retrato.
- **Esportivo sem prévia** (EVT-224): sem link da página (CEV-07), sem o olho.

### De 21/12/2026 (critique com o Wander)

- **Opcional contra a conversa com o Fran.** O Fran pediu que o produtor passasse por todas as perguntas ("se deixarmos
  o preenchimento opcional nas mãos do produtor, as informações necessárias nunca vão ser preenchidas"); o critique
  tirou a obrigação. Medir a taxa de branco (ver Medição) e voltar ao Fran com o número.
- **Recorrência sem fim** (toda semana, sem data de término, como as visitas guiadas de um clube): o recorrente pede o
  último dia. Falta a regra de negócio de quanto à frente as sessões são geradas e vendidas.
- **Conflito com outro evento no mesmo lugar e horário**: o Wander pediu um aviso; depende de saber os eventos da casa,
  e quem pode ocupar o mesmo lugar (dois palcos, por exemplo).
- **Termo de autorização para menores** ("bonus track" do Wander, no modelo da Ingresse com o nome do produtor): fora
  deste corte.
- **Página do evento modular** (estilo iFood), **line-up** e **animação do logo da Ingresse** (o arquivo não veio):
  fora deste corte. O carregando usa os três pontos desenhados aqui.
- **Borda de metal do aprimorar**: continua; o Wander quer estudar melhor.
- **Descrição da imagem não vai para o banco.** O salvar grava só os endereços das imagens; a descrição vive no
  formulário. Quando a página do evento existir, ela precisa ir junto.
- ~~**A descrição da imagem usa a leitura do banner** (o mesmo pedido que lê a categoria), não um pedido próprio de alt:
  o texto pode vir com cara de legenda ("Banner de…"). Um pedido só para a descrição, com o limite de tamanho de alt
  (até 125 caracteres), seria melhor.~~ Resolvido no mesmo dia: pedido próprio de alt.
- **O alt da imagem na descrição não se vê nem se edita no editor.** Ele vai no HTML; conferir ou corrigir pede um
  controle na imagem (um menu ao selecionar, por exemplo). A descrição do ingresso e os termos de uso usam o mesmo
  editor sem o alt.
- **Contraste da secundária.** No sólido a 80%, o texto branco fica perto de 3,2:1 (a principal, 3,8:1); as duas já
  ficavam abaixo de 4,5:1 no tema do DS.
- **"Dividir em sessões" herda o horário uma vez.** Mudar o início depois não move as sessões criadas; é a mesma
  questão de EVT-219.
- **Fechamento dos portões depois do Fim.** A ordem é a pedida (abertura, início, fim, fechamento), mas a hora de fechar
  costuma vir antes do fim (a entrada fecha e o show segue); nesse caso a linha do tempo não está em ordem de relógio.
  Confirmar com quem vende se o fechamento é o fim da entrada (como gravado) ou a hora em que a casa fecha.

### De 21/12/2026 (EVT-223, Antes de ir)

- **Textos com peso legal sem revisão.** As frases de meia-entrada ("para quem tem direito por lei", sem a lista de
  quem), de menores ("só entram com pai, mãe ou responsável legal") e da faixa etária ("Não recomendado para menores de
  X anos"; em Livre, o acompanhante abaixo de 10 pelo ECA, art. 75) são do design. Conferir com o jurídico (Lei
  12.933/2013, ECA) antes de ir para produção; a lista do esboço do Fran (com professores da rede pública) varia por
  estado.
- **A página do evento não existe neste protótipo.** O bloco aparece só na prévia; o resumo na caixa de compra do
  esboço do Fran também fica para quando houver página.
- **Recomendados por tipo ficam de fora** (open bar, cashless, line-up com horários, saída e reentrada, guarda-volumes,
  estacionamento, o que cada setor inclui): o documento os separa do núcleo. Próximo passo provável: atrás de um "+",
  como os opcionais da ficha.
- ~~**Forma de acesso não lê o acesso facial** das configurações avançadas (`acessoFacialId`): as duas podem discordar.~~
  A pergunta saiu no mesmo dia: o acesso vem do ingresso.
- **Ingresso solidário** saiu com a pergunta da meia-entrada; falta decidir onde o produtor diz o que doar (no ingresso,
  provavelmente).
- **A meia-entrada do bloco vem da Venda** só no show (quantidade de meias); no futebol entra sempre, porque a ficha não
  pergunta quantidade. Conferir com o jurídico se o texto vale para todo evento.
- **Evento já criado** fica sem as respostas até alguém editar; a edição não cobra.
- **"Não consta" virou "Não informar"**: diz o que acontece (não vai para a página), em vez de afirmar um fato.

### De 21/12/2026 (branch cadastro-sessoes-e-recorrencia)

- **Mapa desenhado.** O desenho de antes (setores em grade de retângulos), o painel com o "Bloqueado
  nesta sessão" e os assentos em filas de 12 ficam **comentados** em `components/desenho-do-mapa.tsx`,
  `components/mapa-por-sessao.tsx` e `data/setores-do-mapa.ts`, até o Victor fechar o desenho novo. Os assentos não
  se alcançam pelo teclado, só os setores; no celular, a pinça de dois dedos não aproxima (só os botões).
- **Categoria principal.** O plano combinado era marcar "Principal" dentro da pílula; ficou numa linha embaixo, porque
  um selo dentro da pílula a alarga e empurra as outras de linha (pulo, UI-VIS-008). Trocar se for preciso.
- **Sazonais como categoria.** A coleção `categorias` do banco só ganha as três quando `SEED_VERSAO` subir (não subiu:
  a branch é local); até lá o Criar evento lê do catálogo. Aparecem o ano todo, sem a janela de data das tags
  sazonais. A leitura do banner (IA) recebe as 13 e pode escolher uma sazonal; escolhida assim, a tag não entra junto
  (só no toque). O site novo e a página Categorias ainda não as mostram.
- **Usar em todas as sessões.** Vale para as sessões que existem ao salvar; sessão criada depois nasce sem bloqueio. No
  recorrente, o bloqueio vai também para os dias fechados.
- **Compartilhar reservas** segue sem ir gravado no evento. Fora da tela desde EVT-232; volta se um produtor pedir.
- **Feedbacks da Design Weekly fora deste ajuste:** fechar um dia direto no calendário do recorrente (evento privado,
  feriado), com o X no dia (Juliana e Wander); terminar a recorrência depois de N sessões ou nunca (Wander);
  classificação diferente com acompanhante e o termo de autorização para menores em PDF (Juliana e Wander); mínimo de
  caracteres na descrição (Victor, com a Fran); comodidades do local (acessível, estacionamento, praça de alimentação)
  indo para o cadastro de local (Wander); feriados nacionais no calendário a partir da localização (Victor).

### De 20/12/2026 (EVT-222)

- **Qual das duas categorias é a principal.** Na ficha as duas são iguais, mas o evento ainda guarda principal e
  secundária: a primeira tocada vai como principal, e a pessoa não vê essa ordem. Falta saber onde a principal pesa
  (vitrine, busca, relatórios). Se pesar, a ficha precisa mostrar qual é; se não, o dado pode virar uma lista.

- **Onde e Quando em blocos, sem os ícones da margem** (como na ficha do Luma). Feito e desfeito em 20/12/2026 (commit
  d89124b): sem a coluna dos ícones, os campos começavam na margem e o contorno da idade escolhida ficava cortado.
  Parte dele voltou no mesmo dia por outro caminho: os containers da ficha e a `LinhaDaFicha` sem a coluna dos ícones
  (o respiro do container resolveu o corte). O resto segue comentado no código, para voltar se a decisão mudar:
    - `semRotulo` na `LinhaDaFicha` (o rótulo só para o leitor de tela);
    - `CampoLocal` com o bloco "Adicionar local do evento", que abre a busca no clique (`buscaAberta`);
    - o bloco com fundo em volta do Início, do Fim e do "Dividir em sessões";
    - `LinhasDoPeriodo` com 8 px entre as linhas e os campos à direita;
    - o código SEFAZ ao lado do bloco do local (`md:-mt-8`);
    - a coluna de 40rem (hoje é de 800 px).
  Ficaram duas perguntas da referência:
  o fuso horário (o evento não guarda fuso, e o Brasil tem quatro: vem do local? o produtor troca?) e o evento on-line
  (o Luma aceita link virtual; o nosso só busca estabelecimento ou cidade).
- **A régua da base ainda pede cartão** (critique de 20/12/2026): UI-VIS-019 e UI-FRM-006 dizem que cada seção do
  formulário é um cartão e que o opcional recolhe no Accordion do DS. A ficha contínua tira o cartão e usa o "+". Vale
  a decisão do Victor; a régua muda pelo PR em `ingresse/ingresse-design-skills`
  (`skills/ingresse-design/references/formularios.md`, "Um nível de contêiner"), que ainda não foi aberto.
- **Hipótese sem dado: o que fica atrás do "+" é raro.** ~~Programa de membros,~~ Mapa do lugar e categoria secundária
  ficam escondidos porque se supõe que poucos eventos os usam (o programa de membros ficou à vista em 30/12/2026, EVT-245). Para confirmar: a parte dos eventos criados nos
  últimos 12 meses que tem cada um, no banco. Se algum passar de metade, ele volta a ficar à vista.
- **Os atalhos de tag seguem o catálogo, não o uso**: o pedido era "as mais usadas na categoria", mas o protótipo
  não sabe quantos eventos usam cada tag. Falta o dado do banco.
- **O Limite por usuário pode vir preenchido com o do último evento da organização?** Pergunta de negócio sem
  resposta; ele nasce vazio. ~~E o Instagram, do perfil da organização?~~ O Instagram saiu do formulário (EVT-222).
- **Sem o campo, quem informa o Instagram do evento?** A página do evento no novo site convida a seguir o perfil
  (EVT-168), e agora só eventos que já tinham um perfil gravado o mostram. Falta decidir se ele vem do perfil da
  organização ou se volta para outro lugar do Backstage.
- ~~**O apoio do limite saiu**: "Quantos itens uma pessoa pode comprar neste evento." morava no ícone de ajuda do
  campo (EVT-178), e o campo curto não tem rótulo próprio. Falta ver se faz falta.~~ Resolvido no mesmo dia: o campo
  de antes voltou, com o apoio.
- **As Configurações avançadas ainda têm divisor entre as linhas**: o miolo ficou fora do EVT-222 e é o mesmo de
  Itens (ITM-66).

### De 20/12/2026 (EVT-220)

- ~~**A ficha e as seções falam duas línguas na mesma página**: a ficha tem as linhas soltas, sem título e sem
  cartão (EVT-216), e Sobre o evento, Venda e Mapa têm título e cartão. Separadas em duas partes isso não se via
  junto. Falta decidir se uma acompanha a outra.~~ As seções viraram linhas da ficha em EVT-222.
- **O Criar evento com erro não leva o foco**: rola até o primeiro campo marcado e o foco fica no botão (EVT-60),
  enquanto o Continuar levava o foco ao primeiro erro. Falta decidir se o Criar evento passa a levar.

### De 20/12/2026 (EVT-219)

- **A lista do horário novo abre para cima quando não cabe embaixo** e cobre as linhas de cima do cronograma,
  inclusive os horários já escritos. Falta decidir se a página rola para dar espaço embaixo.

### De 20/12/2026 (EVT-218)

- **Uma data que não existe apaga a hora ao lado**: o período guarda data e hora juntas (`juntar` em
  `components/periodo-do-evento.tsx`), e a data inválida ou incompleta conta como vazia ao sair do campo. Com os
  segmentos, só apagar a data fazia isso. Falta decidir se a hora fica guardada à parte até a data voltar.
- ~~**O cartão do resumo não diz que o evento tem sessões** ("De 20 a 22 de março de 2027"), agora que elas não
  aparecem mais na parte 2. Falta decidir se o cartão ganha o número de sessões.~~ O cartão saiu em EVT-220.

### De 20/12/2026 (EVT-217)

- **Desligar o "Dividir em sessões" na edição descarta as sessões gravadas** ao salvar, sem aviso, como já
  acontecia trocando Datas específicas por Data única. Falta decidir se evento com venda pode voltar a ter um
  horário só.
- **Em sessões, a hora de início e a de fim do evento não são conferidas** (vale a das sessões, EVT-98), mas
  continuam à vista e editáveis desde 18/12/2026. Falta decidir se elas somem, viram só leitura ou passam a valer.

### De 20/12/2026 (EVT-167)

- ~~**O tipo `show` tem dois nomes no Backstage.** Em Eventos ele voltou a ser **Entretenimento** (menu "Criar evento", título da criação e menu do título), mas o vazio de Categorias e tags ainda diz "Criar show ou festa" e explica que "show ou festa escolhe entre as outras" (`categorias/pages/categorias.tsx`, `categorias/rules.md` CAT-43). Comentários e regras antigas também chamam o tipo de "show ou festa". Falta decidir se Categorias acompanha.~~ Resolvido no mesmo dia: Categorias e tags também diz Entretenimento (CAT-43). Comentários e regras antigas ainda chamam o tipo de "show ou festa"; leia como o tipo `show`.

### De 20/12/2026 (EVT-216)

- ~~**O cartão do resumo e a frase da ficha dizem o período de jeitos diferentes**: a frase tem o dia da semana e
  "do dia seguinte"; o resumo (`textoDoQuando`) diz "20 de março de 2027, das 22:00 às 03:30", sem dizer que o
  fim é no outro dia. Falta decidir se o resumo passa a usar a frase.~~ A frase saiu em EVT-218.
- **O nome acessível da busca de local é "Local do evento"**, e o rótulo visível da linha é "Onde". Pela WCAG
  2.5.3, o nome deveria conter o texto visível.
- ~~**A Data única pré-escolhida** segue o NN/g e o mercado; o GOV.UK recomenda não pré-escolher. Validar com
  produtores se alguém cria evento de várias datas sem perceber a escolha.~~ A escolha saiu em EVT-217.

### De 20/12/2026 (EVT-215)

- **O programa de membros mora em lugares diferentes por tipo**: no entretenimento, na Venda; no esportivo,
  debaixo do nome; no futebol, com os times. O pedido foi só para o entretenimento. Falta decidir se o
  esportivo acompanha e se a decisão de 16/12 com a Viviane (EVT-198) vale só para o futebol.
- ~~**Mudar o início depois de continuar não mexe na primeira sessão** já criada (o mesmo em aberto de EVT-98),
  e agora é mais fácil cair nele: o Quando fica na abertura, e as sessões, na parte 2.~~ Resolvido em 20/12/2026
  (EVT-219): a primeira sessão não nasce mais do início, então não há sessão presa a ele.

### Da reunião de 16/12/2026 (EVT-197 a EVT-204)

- ~~**A direção de 14/12 do Victor e a reunião de 16/12 se contradizem** (EVT-196 contra EVT-204): em 14/12 ele pediu a caixa de prompt ("Vamos parar de gerar a descrição no automático... o sobre começa como prompt input e depois vira rich text"); em 16/12 a reunião tirou a geração inteira e deixou só o aprimorar, com o modelo como dica. Ficou valendo a reunião, por ser a decisão mais nova e tomada com a gerente de produto, mas a escolha não está fechada: em 17/12 o Victor pediu "mantenha comentado", então `components/campo-prompt-do-sobre.tsx` e a função `montarDescricao` seguem no repositório, comentados, fora da compilação e sem ninguém os importar. Fechada a escolha, ou eles voltam ou saem de vez.~~ Fechado em 21/12/2026 (EVT-225): as duas ficam, gerar ou escrever, e quem escolhe é o produtor.
- **Na Vercel o aprimorar sempre falha** (EVT-204 com EVT-194): a ponte do Claude só existe no `npm run dev`, então no protótipo publicado o botão vai sempre terminar em "Não deu para aprimorar agora.". Antes isso era invisível, porque o texto montado de EVT-177 entrava no lugar. Teste de usabilidade com produtores roda no `npm run dev` ou aceita o botão sem efeito?
- **O prompt ainda diz "Você escreve a descrição"** (EVT-194, `ia-local/descricao-do-evento.ts`): a tarefa agora é aprimorar o que o produtor escreveu, e o texto de `o_que_o_produtor_escreveu` já é tratado como dele. Ajustar a abertura do prompt para "aprimore" é uma linha, e mexe num arquivo da ponte local.
- **Salvador ou Bahia** (EVT-202): a nota da reunião fala em Bahia; o código do Backstage (`isPlaceInSalvador`) e o formulário antigo olham a cidade. Ficou a cidade. Se a regra for o estado, muda `localEmSalvador`.
- **1080 × 1440 px não saiu da reunião** (EVT-197): é recomendação de quem escreveu a nota, derivada da proporção 3:4 que o código já exige e do lado maior de 1440 px da galeria. Confirmar com a Viviane.
- **Formatos e tetos divergem do Backstage** (EVT-197, EVT-203): o Backstage diz "JPG ou PNG, até 7 MB" na capa e no mapa; aqui a frase tem a mesma forma, com a verdade do protótipo (PNG, JPG ou WebP; capa até 10 MB; mapa sem teto). Unificar com o produto ou manter a diferença do protótipo?
- **O protótipo não tem API da SEFAZ** (EVT-202): o código fica no evento do banco local e nada é enviado a lugar nenhum. A trava de só leitura na edição é desenhada a partir do que existe gravado, não de uma resposta da API.
- **A lista de mapas de assentos continua fora do quadro** (EVT-203): no Backstage os dois caminhos moram dentro do quadro porque a escolha abre uma gaveta; aqui a gaveta não existe (EVT-184 bloqueia a opção em evento novo) e a lista dos mapas publicados segue aparecendo embaixo.
- **A medida do mapa, 930 × 600 px** (EVT-203): número do Victor no #design-e-tudo-mais (09/09/2026, thread da Jana sobre o mapa do Botafogo). Na mesma mensagem ele dá a proporção 110:67, que daria ~990 × 603; 930 × 600 é 31:20. Ficou o número concreto, como no Backstage.
- **A mesma configuração em dois lugares** (EVT-206 contra EVT-84): as avançadas voltaram para a criação e continuam em Itens › Configurações de ingressos. É o que o Backstage faz, mas são duas portas para o mesmo ajuste, uma que grava no fim (criação) e outra que grava na hora (Itens). Vale manter as duas ou a criação devia só herdar os padrões?
- **A aba Recorrente está escondida, não removida** (EVT-207): nada na criação leva a um evento recorrente, enquanto `evento-recorrente/` segue inteiro no repositório, com as regras REC-10 a REC-19 e a leitura em Informações do evento. Quando a decisão fechar, a aba volta ou o formato sai de vez.
- **A nota da reunião e o código do Backstage discordam sobre o quadro do mapa** (EVT-203): a nota diz `sm:aspect-[31/20]` com a largura travada em 930 px; o código tem alturas fixas (176 px vazio, 224 px cheio). Copiei o código, que é a fonte da verdade. Desde 17/12/2026 a altura cheia saiu: o quadro fica na altura do vazio também com mapa, e a imagem se encaixa nela (EVT-209).

### De antes

- **O texto montado sem Claude contraria o prompt** (14/12/2026, EVT-177 e EVT-194; na Vercel é ele que entra quando a pessoa envia o texto, EVT-196; sem efeito desde 17/12/2026, que tirou esse texto do caminho, EVT-204): ele abre com a data e a hora, usa os títulos "Para quem é", "Por que ir" e "Como participar" e diz "Ingressos por esta página.", tudo o que o prompt manda não fazer. É o mesmo do Backstage local (`composeEventDescriptionDraft`), por isso ficou. Alinhar ao prompt ou manter igual ao Backstage?
- **Travessão no rascunho** (14/12/2026, EVT-194): o prompt não proíbe e o próprio texto dele usa; a regra do protótipo é não usar travessão na interface. O texto é do produtor, mas chega escrito por nós.

- **Diferenças com o Backstage local que ficaram (14/12/2026, EVT-189 a EVT-192):** ~~o protótipo ainda tem o campo Vídeo (Opcional) por link (EVT-165), e o Backstage tem "Fotos e vídeos" junto do banner; a Moeda tem 3 opções, e o Backstage tem também Peso mexicano, Peso uruguaio e Libra esterlina; o Programa de membros é busca de um só (EVT-188), e no Backstage é seleção de vários ("Selecione um ou mais")~~ (copiados em 14/12/2026). A cor da borda e das brasas segue o token da marca, que no tema do Backstage do protótipo é neutro (preto ou branco), e no Backstage local é coral. A janela de datas das sazonais (CAT-18) continua no protótipo, e o Backstage não filtra por data. O enquadrar não tem zoom nem giro; os vídeos da galeria não gravam e as fotos dela gravam em 720 × 960 (EVT-191). O olho da prévia ao lado do endereço ainda não existe (EVT-185).
- **Entradas do local sem lugar para cadastrar** (EVT-166, 14/12/2026): o campo saiu do cadastro, mas o "Acesso na portaria" dos grupos de ingressos (`itens/rules.md` ITM-162) ainda oferece as entradas do evento. Só os eventos que já as têm mostram a lista; evento novo cai no texto livre. Falta decidir se as entradas vão para outro lugar (Locais, Informações do evento) ou se ITM-162 sai também.

- Instagram do evento (EVT-168): sem prévia das postagens. O perfil não pode ser exibido em outro site (X-Frame-Options: DENY); o embed oficial de posts foi testado e retirado em 24/11/2026 (a pedido do Victor, o visual não agradou). Um bloco de perfil próprio (avatar, seguidores, grade dos últimos posts) pede a API do Instagram com a conta do produtor conectada no Backstage. O campo "Idade mínima" da criação ainda começa em "Livre": com a classificação obrigatória (EVT-169), falta decidir se a criação deve exigir uma escolha ou começar em 18.

- **Reunião de design de 23/11/2026, criação de evento (não aplicado):** "tirar a linha que ocupa uns 20% do espaço" não diz qual campo; falta a liderança apontar a linha antes de mexer. A extração de tags pelo texto do evento já existe: a leitura automática usa o nome e a descrição, além do banner (EVT-128, conferido no código em 23/11/2026); trocar o embedding por uma API de LLM barata é decisão de engenharia.
- **Layout novo da criação (EVT-85, 14/12/2026), o que não veio do artefato:** ~~"Quantidade de ingressos" e "Limite por usuário" pedem decisão; "Subcategoria (Opcional)" não tem dado no mapa de categorias~~ decididos em 14/12/2026 (EVT-172, EVT-173, EVT-178). Seguem sem destino na API real: `subcategoria` e `quantidadeDeIngressos` existem só no banco do protótipo. O fundo de partículas da página não foi trazido.
- **Especificação do cadastro (CEV, 14/12/2026), o que ficou para a próxima rodada:** prévia da página do evento (~~e o endereço com Copiar~~ o endereço veio em EVT-185; falta o olho que abre a prévia); slideout de seleção do mapa de assentos (EVT-184); galeria de 8 imagens com arquivos de vídeo; fundo de partículas atrás do nome; evento encerrado com "vendidos"; fuso horário vindo do local. O esportivo segue como estava. Configurações avançadas continuam em Itens (EVT-84), não no fim da criação. Times aceitam "Adicionar" (EVT-176) até existir a lista de times da API. ~~Sem o campo Tipo de evento (EVT-163), quem clicou no tipo errado volta ao menu: confirmar com o design se o aviso de troca some de vez.~~ Resolvido em 17/12/2026: quem clicou no tipo errado troca no próprio título (EVT-201), e o aviso de troca de EVT-163 não voltou.
- Trocar o tipo de um evento já criado (EVT-163): na edição o campo fica travado. Com vendas, a troca muda o vocabulário dos ingressos (inscrição, largada), a partida e a categoria de quem já comprou; sem vendas, talvez desse para liberar. Decisão humana.
- Banners e vídeo (EVT-164, EVT-165, EVT-191): o site, o link de compra e o checkout ainda só leem `capa`; ninguém mostra `bannersAdicionais` nem `video`. Ficaram de fora o GIF gerado do vídeo~~, o envio de arquivo de vídeo~~ (o envio existe desde 14/12/2026, mas o vídeo não grava no banco do navegador) e o teste de qual banner converte mais (estilo Netflix). ~~O máximo de 5 banners é do protótipo (o banco guarda as imagens no navegador).~~ O máximo agora é o do Backstage, 8 além da capa.
- Entradas do local (EVT-166): só o nome. O endereço de cada entrada e o ponto exato (lat/long), marcado pela operação no app de check-in, com o push de "local de entrada atualizado", a entrada no ingresso e o destino no Uber, ficam para a próxima etapa (Backstage e app de operação). Renomear ou remover uma entrada não muda o "Acesso na portaria" já gravado nos grupos (é texto).
- A grade de eventos pagina desde 22/11/2026 (EVT-142), mas não usa as peças de tabela (BKS-110): é grade de cartões com capa (EVT-06). Rever se, com muitos eventos, carregar mais ao rolar serve melhor que páginas.
- **Eventos de data passada continuam "Publicado".** O status Encerrado existe (BKS-30, EVT-19), mas nenhuma regra encerra o evento quando a data passa, e o encerramento é terminal (EVT-20). No banco do protótipo, 41 dos 42 eventos já aconteceram: encerrar pela data zeraria "eventos ativos" e as métricas da organização (EVT-02, EVT-03). Falta decidir: encerrar sozinho depois do fim (e quanto tempo depois), só mostrar "Realizado" na lista (como a Visão geral, EVT-45) ou mover as datas da seed.
- **Régua de formulários × regras desta tela** (decisão humana, não mexer sem ela): EVT-65 (data e hora em campos separados; ~~hora nativa, 20:00 gravado sem ser pedido, EVT-88~~ resolvidos em 14/12/2026 pelo seletor de hora e o início vazio, EVT-174), EVT-85 (largura toda e espaçamento entre campos), EVT-98 (fundo em volta dos horários, contêiner dentro de contêiner e h2 dentro de h2) e EVT-79 (hex `#ff271a` no banner) contrariam UI-FRM-008, UI-VIS-009, UI-VIS-019 e UI-DS-002 da critique de 22/11/2026. Qual documento muda?
- Categoria e tags (EVT-97): falta decidir se aparecem no site, e se futebol e esportivo também leem tags na criação (`categorias/rules.md`).
- Sessões: desde 14/12/2026 a sessão do cronograma grava só o início, como no produto real (EVT-175); o período continua gravando o fim (ITM-81). Falta decidir se a duração de 4 h usada para o fim do evento em sessões deve ser pedida. **O teste de 17/12/2026 bateu nisso**: a Janaina tentou cadastrar uma sessão das 22h às 4h, não achou onde pôr o fim e acabou criando duas sessões no mesmo dia. Por ora só a copy mudou (EVT-212); devolver o campo de fim é decisão do Victor e da Viviane, não do protótipo.
- Página do evento do novo site (`ingresse-novo-site-prototipo.vercel.app/Evento.dc.html`): hero escuro com pôster, título grande, Quando/Onde/Atração em rótulos pequenos, "Antes de ir" e cartão de compra fixo. A criação ainda não segue esse visual.

- Modal de recorte: o exemplo `src/components/application/modals/image-crop-modal.tsx` do Untitled UI PRO foi instalado como veio (é uma demonstração: galeria fixa, reabre sozinho) e não é usado direto; o modal do banner reproduz o layout dele com o `Cropper` do DS. A CLI também atualizava `modal.tsx`, `button.tsx`, `close-button.tsx`, `file-upload-trigger.tsx`, `featured-icon.tsx`, `is-react-component.ts` e as versões de `react-aria-components`, `@untitledui/icons` e `tailwind-merge`; isso foi desfeito para não mudar as outras telas. Ficou só a dependência nova `react-image-crop`.

- Banner no desktop: no futebol, os times vêm antes do nome, então o banner fica ao lado dos times e do nome.
- Rich text: o site e o checkout ainda mostram `vitrine.descricao` em texto; ninguém lê `descricaoHtml` além da criação.

- **Traduções pt-PT, inglês e espanhol** da página de Eventos (`data/textos-eventos.ts`) e da criação de evento: a estrutura está em `data/textos-criar-evento.ts`; faltam os textos (sem tradução, cai no pt-BR). O resto da tela (rótulos de campos, opções e validações) ainda está em pt-BR no código.

- Evento sem histórico e sem pedido pago continua no estado sem vendas (EVT-155); evento com venda e sem histórico não tem meta (meta só existe no histórico da seed) e mostra EVT-154. **Onde o produtor define a meta** é decisão humana: até lá, a Visão geral não oferece "Definir meta" (seria um botão sem destino).
- **Painel pós-evento (decisão humana):** EVT-146 só tira a projeção e o ritmo atual do evento realizado. O que o resultado final mostra (fechamento por canal, comparação com outros eventos, borderô) e a fase do evento ("Encerrado" pela data) seguem em aberto.
- O slug antigo não redireciona para o novo quando o nome muda (EVT-122, EVT-150): o link já divulgado para de funcionar. Guardar os slugs anteriores é da plataforma (`src/plataforma/acoes.ts`), fora desta área.
- "Capacidade por grupo" e "N grupos em …": EVT-92 diz "por setor"; o vocabulário "grupo" × "setor" é decisão humana (ITM-89).
- O marco inicial "Dia do evento" sai com o tipo "Evento externo" (`data/marcos.ts`): não há tipo "do evento".
- O histórico da seed termina sempre ontem (acompanha o relógio); pedidos reais entram no dia em que foram pagos.
- Status encerrado mostra no link de compra "Publique ou deixe o evento privado…", mas encerrado não pode mais mudar de status.
- Rascunho pode ir direto para encerrado; não há regra que impeça.
- Excluir evento não existe (a opção saiu do menu, EVT-08): falta a regra de quem pode excluir o quê.
- `alertas()` e `alertasPorEvento()` de `data/vendas.ts` não são usados por nenhuma tela.
- Marcos iniciais (EVT-134) não ficam gravados até a primeira mudança: mudam com a data e com o evento (abertura nova, lote com data limite). Nos eventos da seed, já realizados, a curva de vendas acompanha o relógio e começa depois da data do evento, então o "Início das vendas" não aparece; em geral só sobra "Dia do evento". ~~O gráfico de vendas ainda não marca os marcos na curva.~~ Marca desde 22/11/2026 (EVT-153).
- A migração (EVT-135) acontece por evento, quando a Visão geral dele abre: marcos do `localStorage` de evento nunca aberto, ou que não existe mais no banco, continuam no navegador.
- O comentário em `pages/Eventos.tsx` diz que o status também muda pela listagem, mas a listagem não tem esse atalho.

- Criar evento: as listas (campeonatos, times, programas, moedas, políticas, acesso por face, mapas de assentos) são simuladas até existir o endpoint; times, campeonatos, programas e políticas já são por organização (EVT-132), mas o padrão neutro é do protótipo. Opção acrescentada (EVT-133) não se renomeia nem se remove: falta a tela de gestão. Em Configurações de ingressos a política não aceita opção nova. Idade mínima usa as faixas da classificação indicativa (Livre, 10 a 18); confirmar se é a regra.
- Criar evento: o limite de 400 KB das imagens é do protótipo (o banco local guarda a imagem); o limite real depende do back-end.
- Criar evento: o voltar do navegador não pede confirmação (EVT-138 cobre links, recarregar e fechar a aba). O app usa `BrowserRouter`, que não tem bloqueio de navegação (`useBlocker` só existe no roteador de dados); bloquear o voltar pede trocar o roteador em `main.tsx`. "Nova sessão" com algo escolhido fecha por Esc, X ou Cancelar sem perguntar: são três campos, e perguntar custaria mais que refazer.
- Criar evento: os campos novos (tipo, fim, moeda, limites, idade mínima, mapa, partida, avançadas) são gravados no banco ~~, mas ainda não aparecem em Informações do evento,~~ e aparecem em Informações do evento (EVT-121; conferido no código em 22/11/2026: Venda e Mapa ficam no formulário da edição), mas não são aplicados no site, no checkout nem na bilheteria.

## Fontes

Nenhum link de Figma, Confluence ou Jira no código desta pasta. Campos e configurações de Criar evento: especificação enviada pelo Victor em 2026-11-07.
