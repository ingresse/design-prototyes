# Comissários: regras

> **Cópia no Backstage antigo (BKO-08), feita em 28/12/2026** a partir deste mesmo arquivo em `src/produtos/backstage/`. Onde se lê `/backstage`, `/freepass` e `/comissarios`, aqui é `/backstage-old`, `/backstage-old/freepass` e `/backstage-old/comissarios`. As diferenças estão em `../../rules.md`.

> **Rotas:** `/backstage/relatorios/comissarios` (relatório). `/backstage/comissarios*` (lista, detalhe e cadastro antigos) leva ao relatório; `/backstage/evento/comissarios*`, a Equipe e Comissários; `/backstage/suas-vendas`, a `/freepass/eventos`.
> **No menu:** Backstage › menu da organização › Relatórios › Comissários. O comissário é um grupo de Equipe e Comissários com o canal Comissário (`../equipe-e-comissarios/rules.md`, ECO-09) e "Comissário" é cargo das pessoas (ECO-24); o painel Freepass fica em `freepass/rules.md`.
> **Versão em uso:** única (`comissarios/`), papel de pão para o discovery (Q1/2027)
> **Revisado em:** 2026-11-22

Este arquivo é a fonte da verdade do comportamento da feature. Mudou uma regra no código, mude
aqui no mesmo commit. Achou divergência entre código e este arquivo, registre em **Em aberto**
em vez de escolher um lado em silêncio.

## O que é

> **12/11/2026 (decisão Victor):** não existe mais cadastro de comissário na organização. Ligar o canal Comissário num grupo de Equipe e Comissários transforma o próprio grupo em comissário (nome e pessoas do grupo, código, responsável e condições); cada grupo, em cada evento, é um comissário próprio; "Comissário" virou um cargo aplicado às pessoas do grupo. Saíram `ComissariosOrganizacao.tsx`, `ComissarioForm.tsx` e `ComissarioDetalhe.tsx`. Ficaram aqui as peças reaproveitadas (`components/comuns.tsx`, `components/condicoes.tsx`, `components/RegistrarRepasseModal.tsx`, `data/comissarios.ts`) e as regras de cálculo, repasse e condições abaixo.

Promoters, atléticas e coletivos que vendem ingressos de um evento e ganham comissão por isso. A
organização cadastra o comissário uma vez, com condições padrão, e puxa para cada evento, onde pode
mudar as condições, os canais e os ingressos. Produtor acompanha por evento e somando todos os
eventos; o comissário acompanha as próprias vendas no Freepass, em Minhas vendas.

**Comissário não é sub-evento.** O comprador compra o mesmo evento; o que muda é a atribuição da
venda e quanto o comissário ganha. Sub-evento (evento vinculado que herda ingressos, informações e
validação, como "Anitta em BH") é outra feature. As duas funcionam juntas em formaturas e atléticas:
cada sub-evento é um evento e recebe seus comissários como qualquer evento (decisão Victor e
Viviane, 09/11/2026).

## Dados

| Dado | De onde vem | Grava? |
| --- | --- | --- |
| Organização e eventos | `@/plataforma` (`useOrganizacaoAtual`, `useEventoAtual`) | não |
| Ingressos e setores do evento | `@/plataforma` (`useDoc("eventos", id)`: o espelho de `useEventoAtual` não traz o catálogo) | não |
| Grupos do evento e repasses; comissário e vínculo são leituras do grupo com o canal Comissário | `@/plataforma/comissarios` (store único com Equipe e Comissários, semeado por organização, lido também pelo Freepass); `data/comissarios.ts` é o adaptador | sim, no banco da plataforma: `Evento.equipe` e `Organizacao.equipeSemeadaEm` (COM-117) |
| Vendas atribuídas e pedidos dos grupos | lidos na hora dos pedidos do evento no banco (`Pedido.comissario`, bilheteria, cortesia) e completados com exemplos do catálogo (`../equipe-e-comissarios/rules.md`, ECO-83 a ECO-86) | não (só a condição congelada por pedido, COM-118) |

Desde 21/11/2026 a venda atribuída sai do pedido: o pedido grava `comissario` (grupo, comissário,
código e vendedor) quando o comprador usa o código. Os exemplos continuam por baixo enquanto o banco
tem poucos pedidos assim.

## Regras

### Base de comissários (desde 21/12/2026)

Do briefing de 21/12/2026: a base é da organização, o grupo é do evento e nasce da seleção na base. Substitui a decisão de 12/11/2026 ("não existe mais cadastro").

- **BAS-01** "Comissários" no menu da organização abre a base (`/backstage/comissarios`). O relatório segue em Relatórios. _(pages/base-de-comissarios.tsx)_
- **BAS-02** O cadastro começa pelo e-mail, como na transferência de ingresso: quem já tem conta tem o nome reaproveitado; quem não tem recebe convite. Nunca bloqueia com "não tem cadastro". O comissário é uma pessoa, com um **nome de apresentação** (como é conhecido); poder ter equipe é uma opção. _(components/modais-da-base.tsx)_
- **BAS-03** Nota fiscal é uma regra da organização, marcada uma vez na base ("Exigir nota fiscal dos comissários"). Ligada, o comissário informa o CPF ou CNPJ ao aceitar o convite, antes de vender. Proposta a validar. _(pages/base-de-comissarios.tsx, pages/convite.tsx)_
- **BAS-04** Entra na base por cadastro, importação de planilha (CSV com e-mail, nome e WhatsApp; só o e-mail é obrigatório; linha com problema é listada e não entra) ou link público de inscrição com aprovação. O e-mail do admin não se repete. _(components/modais-da-base.tsx, pages/inscricao.tsx)_
- **BAS-05** A lista busca por nome ou e-mail, filtra por categoria de evento e cidade e ordena por mais vendas, menos vendas ou nome. Mostra quem nunca vendeu. _(pages/base-de-comissarios.tsx)_
- **BAS-07** O cadastro e a inscrição pedem **categorias de evento**, as 10 do cadastro de eventos (`@/plataforma/categorias-catalogo`; desde 22/12/2026, no lugar de "tipo de evento"). Com Shows, Festivais, Festas e Baladas ou Universitário marcada, pedem também **gênero musical** (as mesmas tags do evento), sem limite de quantidade (no evento são até 3). Sem categoria de música, o gênero não é gravado. Os gêneros escolhidos aparecem em tags abaixo do campo, cada uma com um x para desmarcar. O perfil mostra os dois, em "O que vende"; a base e a seleção filtram por categoria. _(components/modais-da-base.tsx)_
- **BAS-06** Recusar uma inscrição pede o motivo (na tela é "Recusar", o mesmo termo do pedido para entrar numa equipe). _(components/modais-da-base.tsx)_
- **BAS-10** Perfil: eventos com vendido, comissão e a repassar; dados; consentimento com a Ingresse; anotação privada. _(pages/perfil-do-comissario.tsx)_
- **BAS-13** A equipe mostra os ingressos de cada pessoa somando os eventos, inclusive quem não vendeu. _(pages/perfil-do-comissario.tsx)_
- **BAS-20** O link de inscrição oferece dois caminhos: ser comissário (o produtor aprova) ou entrar numa equipe (grupo do tipo organização; o admin aprova). Nas telas do comissário, o grupo de pessoas é "equipe"; "grupo" fica para o grupo do evento, no Backstage. _(pages/inscricao.tsx)_
- **BAS-24** O admin convida por nome e e-mail; a pessoa abre o link, confirma o e-mail e passa a vender nos grupos ativos do comissário. _(pages/convite-de-membro.tsx)_
- **BAS-30** O convite do evento abre com capa, momento (quantos dias faltam), local, lote aberto e quanto rende vender 20 ingressos nesse lote (estimativa, sem prometer venda). Depois vêm comissão, desconto, metas, nota fiscal e código. O WhatsApp é obrigatório. _(pages/convite.tsx, data/potencial.ts)_
- **BAS-31** O consentimento para a Ingresse usar os dados é separado, opcional e não trava o aceite. Recusar o convite desativa o grupo. _(pages/convite.tsx)_
- **BAS-35** Em Equipe e comissários, "Meus comissários" (antes "Selecionar da base") abre a escolha em dois passos, com o voltar dizendo para onde vai: quem vende e condições. A lista mostra e-mail e WhatsApp, separados dos dados de venda. _(../equipe-e-comissarios/pages/selecionar-da-base.tsx)_
- **BAS-36** "Repetir rede de eventos" aceita um ou vários outros eventos (capa, nome, data, local, ID e o número de pessoas na rede) e marca quem vendeu em qualquer um deles. Data, local e ID distinguem eventos de mesmo nome. _(../equipe-e-comissarios/components/seletor-de-rede.tsx)_
- **BAS-37** Ao incluir da base, a produtora escolhe um modelo de proposta (BAS-63), que vale para todos os selecionados. Em cada um dá para ajustar os termos, trocar de modelo e voltar ao modelo. Quem vem pelo seletor de rede traz as condições do evento de origem, marcadas como exceção se diferirem. _(../equipe-e-comissarios/pages/selecionar-da-base.tsx)_
- **BAS-38** Cada escolhido vira um grupo com o canal Comissário ligado em todos os ingressos, inclusive individual, para a comissão poder variar. _(@/plataforma/comissarios `adicionarComissariosNoEvento`)_
- **BAS-40** Metas, opcionais e definidas pelo produtor: mínimo de vendas para a comissão valer e 1 cortesia a cada N vendidos até um máximo. A contagem é no evento todo, por setor, por dia ou por dia e setor. Cortesia e cancelado não contam. _(components/metas.tsx, @/plataforma/base-de-comissarios)_
- **BAS-41** O mínimo soma as vendas do grupo. Venda de um recorte abaixo do mínimo não gera comissão. _(@/plataforma/comissarios `marcarAbaixoDoMinimo`)_
- **BAS-45** A Configuração do grupo com comissário mostra o convite (link e resposta), a proposta (modelo aplicado, exceção, ajustar) e as metas, editáveis. _(../equipe-e-comissarios/components/convite-e-metas.tsx)_
- **BAS-46** O pagamento é sempre do saldo inteiro do evento, sem dividir, sem data e sem comprovante. Duas formas: **pagar pela Ingresse** (o produtor aprova e o valor fica reservado do saldo) ou **já paguei por fora** (só marca). No protótipo, as duas só registram o repasse. _(components/RegistrarRepasseModal.tsx)_

### Relatório de Comissários
- **COM-110** O antigo painel de Comissários da organização é um relatório em Relatórios › Comissários (selo "Novo"), dentro do layout dos Relatórios, sem "Cadastrar comissário". _(pages/relatorio-comissarios.tsx, ../components/navegacao-de-secao.tsx)_
- **COM-111** Soma os grupos-comissário do escopo dos Relatórios: "Todos os eventos" soma a organização (com a coluna Evento); um evento escolhido mostra só os dele. _(pages/relatorio-comissarios.tsx)_
- **COM-112** ~~Painel de métricas (REL-221): comissários ativos, vendido, comissão gerada e a repassar.~~ substituída por BAS-87 (cartões do relatório de Vendas). Cada linha da tabela é o comissário num evento: vendas do período e repasses só daquele evento. _(pages/relatorio-comissarios.tsx)_
- **COM-113** ~~Lista: comissário (nome do grupo, código e condição), evento, vendido, comissão e a repassar. Ordena por Mais vendas (padrão, com a posição), A repassar ou Nome; grupos inativos no fim, com o selo "Grupo inativo". Busca por nome, código, e-mail ou evento; "Mostrar mais" acima de 20. No celular, tabela-lista.~~ Substituída por COM-120.
- **COM-120** Lista na tabela do DS: comissário (nome do grupo, código e condição), evento (só em "Todos os eventos"), vendido, comissão e a repassar. Ordena pelo cabeçalho de qualquer coluna, como os outros relatórios (REL-237); abre em Vendido, decrescente. Antes, eram botões "Mais vendas / A repassar / Nome" fora da tabela. Grupos inativos no fim, com o selo "Grupo inativo". Busca por nome, código, e-mail ou evento; "Mostrar mais" acima de 20. No celular, tabela-lista. _(pages/relatorio-comissarios.tsx)_
- **COM-121** A posição (1º, 2º…) aparece num evento escolhido, com a ordem padrão (Vendido, decrescente), e é por linha. Em "Todos os eventos" a posição sai: a mesma pessoa aparece uma vez por evento, e a posição repetia a pessoa (e a chave por pessoa dava a mesma posição em todas as linhas dela). _(pages/relatorio-comissarios.tsx)_
- **COM-114** Clicar num comissário põe o evento dele em contexto e abre o grupo em Equipe e Comissários, na aba Vendas. _(pages/relatorio-comissarios.tsx)_
- **COM-115** Sem grupo-comissário no escopo: "Nenhum comissário na organização" (ou "neste evento"), explicando que um grupo vira comissário pelo canal Comissário. _(pages/relatorio-comissarios.tsx)_
- **COM-119** Vazio e busca sem resultado com as peças comuns (BKS-117, BKS-118): sem grupo-comissário no escopo, o estado vazio do DS com o texto da COM-115 e, num evento escolhido, a ação "Abrir Equipe e Comissários" (`/backstage/evento/equipe`; em "Todos os eventos", sem botão); busca sem resultado, `SemResultados` com "Nenhum comissário encontrado com esse nome, código, e-mail ou evento." e "Limpar busca". Até 22/11/2026 eram textos soltos, sem ação. _(pages/relatorio-comissarios.tsx)_
- **COM-116** Cada linha do relatório soma os mesmos pedidos que o grupo lista na aba Pedidos (pedidos do banco, cortesias do Freepass e exemplos, de todos os canais) e os repasses do evento; as métricas somam as linhas. O vendido da linha é igual ao do grupo em Equipe e Comissários (ECO-87). _(pages/relatorio-comissarios.tsx, @/plataforma/comissarios `totaisDosPedidos`)_

### Linha do tempo de vendas (desde 22/12/2026)

- **BAS-50** O relatório de Comissários tem a linha do tempo de vendas entre os cartões e o mix de receita, no mesmo nível (organização ou evento) e no período do topo (BAS-87): neste relatório o gráfico não mostra seletor de período próprio. Cada série é uma pessoa, somada entre os eventos. _(pages/relatorio-comissarios.tsx, ../components/linha-do-tempo-de-vendas.tsx)_
- **BAS-51** Período: últimos 7, 15 ou 30 dias, todo o período ou datas escolhidas. O padrão é 30 dias no computador e 7 no celular. O gráfico abre em barras e pode virar linhas. Acima de 45 dias, a soma é por semana. _(../components/linha-do-tempo-de-vendas.tsx)_
- **BAS-52** Critério: receita (padrão), ingressos, comissão, cortesias ou metas batidas. O critério muda o gráfico e a ordem do ranking. Cortesia não conta em receita nem em ingressos; cancelado fica de fora. _(idem)_
- **BAS-53** Meta batida é o grupo atingir o mínimo ou uma pessoa ganhar uma cortesia por meta, contada no dia da venda que completou. _(@/plataforma/base-de-comissarios `marcosDeMeta`)_
- **BAS-54** Até 5 séries com cor própria, escolhidas no ranking (por padrão, as 5 primeiras do critério); as outras somam em "Demais". A cor acompanha a pessoa quando o filtro muda. _(../components/linha-do-tempo-de-vendas.tsx)_
- **BAS-55** Anotação: dia, motivo (virada de lote, divulgação de lineup, publicação de influenciador, investimento em mídia ou outro) e detalhe, obrigatório só em "Outro". Entra ao tocar numa barra ou em "Anotar"; pode ser editada e apagada; aparece numerada no gráfico e na lista. A lista abaixo do gráfico, com as anotações e as publicações (BAS-75), fica recolhida por padrão atrás de um botão que mostra quantas são no período. A da produtora e a da equipe são separadas. Anotação feita num evento aparece nele e em "Todos os eventos"; a feita em "Todos" aparece em todos. _(idem, ../components/anotacoes-de-vendas.ts)_
- **BAS-56** O responsável vê a mesma linha do tempo no Freepass, em Minhas vendas, com uma série por pessoa da equipe. O vendedor não vê. _(../freepass/pages/vendas-no-evento.tsx)_
- **BAS-75** Material ou comunicado publicado entra sozinho na linha do tempo no dia em que a rede passou a ver: marca com letra no gráfico e lista com link para a peça ("Ver material" ou "Ver comunicado"). Vale para a produtora (no escopo de um evento ou de todos) e para o admin no Freepass (só o que foi para o grupo dele). Programado só entra quando sai; o que saiu do ar continua no dia, com o aviso. Apagado some. _(../components/linha-do-tempo-de-vendas.tsx, pages/relatorio-comissarios.tsx, ../freepass/pages/vendas-no-evento.tsx)_

### Organização (cadastro e painel)
- **COM-01** ~~Comissários entra no menu da organização, depois de Membros.~~ substituída por COM-110 (o painel virou relatório em Relatórios; "Membros e Comissários" voltou a ser só Membros).
- **COM-02** ~~O painel soma todos os eventos da organização: comissários ativos, vendido por comissários, comissão gerada (com o estornado) e a repassar (com o já repassado). O topo tem só o título e "Cadastrar comissário".~~ substituída por ECO-02.
- **COM-06** ~~Todos os números de Comissários usam o componente de métricas do DS (MetricsIcon03, sem variação nem menu), com ícone por tipo de número e o apoio no rodapé.~~ substituída por ECO-02.
- **COM-03** ~~A lista ordena por Mais vendas (padrão, com a posição no ranking), A repassar ou Nome. Pausados ficam no fim.~~ substituída por ECO-25.
- **COM-04** ~~Busca por nome, código ou e-mail. "Mostrar mais" acima de 20 (UI-LST-001).~~ substituída por ECO-25.
- **COM-05** ~~No celular e com pouco espaço, a tabela vira tabela-lista e o toque abre o comissário (UI-MOB-005).~~ substituída por ECO-25.
- **COM-07** ~~Link direto para um comissário (detalhe ou edição) de outra organização troca a organização em contexto para a dele.~~ substituída por ECO-25.
- **COM-10** ~~Cadastro: nome, e-mail do responsável e telefone; código; condições padrão; vendedores.~~ substituída por ECO-09.
- **COM-11** ~~O código nasce da última palavra do nome e pode ser editado. Só letras e números, em maiúsculas, de 3 a 20, único na organização.~~ substituída por ECO-36.
- **COM-12** O código vira o link de venda (`ingresse.com/e/<evento>?ref=<CODIGO>`) e funciona como cupom no checkout. Cada vendedor do grupo tem o próprio código, que atribui a venda a ele; o do grupo é do responsável (ECO-27, ECO-28). _(components/comuns.tsx)_
- **COM-13** O comissário ganha de um de três jeitos: porcentagem do ingresso (sobre o valor pago já com desconto, sem a taxa de serviço), valor fixo por ingresso ou valor a mais no ingresso. _(components/condicoes.tsx, @/plataforma/comissarios)_
- **COM-16** Valor a mais no ingresso: quem compra com o código paga o preço do ingresso mais esse valor (ex.: R$ 100,00 com R$ 20,00 a mais sai por R$ 120,00), e a diferença é a comissão dele. Vale no link, no cupom e na bilheteria dele. Com valor a mais não há desconto. _(components/condicoes.tsx, @/plataforma/comissarios)_
- **COM-14** Desconto é opcional, em %, e vale no link e no cupom, só nos ingressos que o comissário pode vender. _(components/condicoes.tsx)_
- **COM-15** ~~Vendedores: pessoas que vendem pelo comissário (membros de uma atlética). O responsável vê tudo do comissário; cada vendedor vê só o que vendeu. Vendedor é só o e-mail: o nome vem da conta Ingresse, e quem não tem cria ao receber o convite; até lá, aparece o e-mail. Cada vendedor entra e sai deslizando; remover um e-mail preenchido oferece "Desfazer".~~ substituída por ECO-24.
- **COM-17** ~~"Colar e-mails" adiciona vários vendedores de uma vez: um por linha ou separados por vírgula, ponto e vírgula ou espaço. O que não é e-mail fica de fora (a tela diz quantos), e e-mail repetido ou do responsável não entra de novo.~~ substituída por ECO-08.
- **COM-18** ~~Sair do cadastro com alterações (Cancelar ou voltar) pede confirmação: "Continuar editando" ou "Descartar alterações"; fechar a aba avisa pelo navegador.~~ substituída por ECO-25.
- **COM-19** ~~O cabeçalho e a barra de ações ocupam a área de conteúdo; só as seções ficam no limite de 732 px. Editar por link, enquanto carrega, mostra o esqueleto das seções.~~ substituída por ECO-25.
- **COM-20** ~~Detalhe: vendido, comissão gerada, repassado e a repassar somando os eventos; abas Eventos, Repasses e Pessoas.~~ substituída por ECO-25.
- **COM-21** ~~Aba Eventos: condição em cada evento ("Igual ao cadastro" ou "Só neste evento"), vendido, comissão e a repassar. Abrir troca o evento em contexto e leva ao grupo dele em Equipe e Comissários, na aba Vendas.~~ substituída por ECO-25.
- **COM-24** ~~Na aba Eventos, cada evento mostra o banner ao lado do nome e da data, na tabela e na lista do celular.~~ substituída por ECO-25.
- **COM-22** ~~Pausar pede confirmação e vale em todos os eventos: link e cupom param de dar desconto e de contar vendas, bilheteria e cortesias ficam bloqueadas. O já vendido e o saldo continuam. Reativar é direto.~~ substituída por ECO-05.
- **COM-23** ~~Editar o cadastro muda as condições dos eventos que usam as do cadastro, só para as próximas vendas. Antes de salvar, a seção Condições padrão diz quantos eventos mudam e quantos têm condição própria.~~ substituída por ECO-20.

### Evento

> Desde 12/11/2026 o comissário no evento vive num grupo de Equipe e Comissários (`../equipe-e-comissarios/rules.md`, ECO-*). `ComissariosEvento.tsx`, `ComissarioNoEvento.tsx` e `data/operacao.ts` (ponte COM-70) saíram. O vínculo no evento virou leitura do grupo (`vinculoDoGrupo`).
- **COM-30** ~~Comissários é uma seção própria no menu do evento, com o item Comissários do evento (BKS-07).~~ substituída por ECO-01 (Equipe e Comissários).
- **COM-31** ~~Painel do evento: vendido por comissários (ingressos no link e na bilheteria), cortesias enviadas, comissão gerada e a repassar.~~ substituída por ECO-02 (Equipe e Comissários).
- **COM-32** ~~Lista: comissário com a condição valendo ("só neste evento" quando foi mudada), canais (link do vínculo; cortesia e bilheteria dos grupos de operação, COM-70), vendido, cortesias ("X de Y" com a cota dos grupos), comissão e a repassar. Pausados no fim.~~ substituída por ECO-02 (Equipe e Comissários).
- **COM-33** ~~"Adicionar comissários" escolhe entre os ativos da organização que ainda não estão no evento, com busca acima de 8. Entram com as condições do cadastro, vendendo pelo link em todos os ingressos.~~ substituída por ECO-09 (Equipe e Comissários).
- **COM-34** ~~Do modal dá para ir cadastrar um comissário novo na organização.~~ substituída por ECO-10 (Equipe e Comissários).
- **COM-50** ~~Comissário no evento: abas Vendas e Configuração; copiar link de venda (com o canal ligado) e registrar repasse no topo.~~ substituída por ECO-11 (Equipe e Comissários).
- **COM-51** ~~Vendas: métricas, "Venda por canal" (Link de venda, Bilheteria e Cortesia, sempre com o mesmo contraste, mesmo zerado ou sem canal) e os pedidos (data, pedido e comprador, ingresso, canal, vendedor quando há mais de um, valor com desconto ou valor a mais e comissão).~~ substituída por ECO-70 (Equipe e Comissários).
- **COM-53** ~~Pedidos filtram por número do pedido (uuid; a busca acha por qualquer trecho), canal e vendedor; canal e vendedor só aparecem quando há mais de um. A tabela mostra os 8 primeiros caracteres do pedido ("#daf72950") e o detalhe, o número inteiro. Filtro sem resultado: "Nenhum pedido com esses filtros." com "Limpar filtros".~~ substituída por ECO-70 (Equipe e Comissários).
- **COM-52** ~~Pedido cancelado mostra a comissão "Estornada" e não entra no saldo.~~ substituída por ECO-72 (Equipe e Comissários).
- **COM-60** ~~Condições: "Usar as do cadastro" (acompanha o cadastro) ou "Definir só para este evento", com o mesmo editor do cadastro.~~ substituída por ECO-20 (Equipe e Comissários).
- **COM-61** ~~Canais: Link de venda, Bilheteria e Cortesia, cada um com toggle.~~ substituída por COM-70. No comissário, só o link: "Vende pelo link e pelo cupom". _(pages/ComissarioNoEvento.tsx)_
- **COM-62** ~~Cortesia com cota no comissário.~~ substituída por COM-71. Cortesia não gera comissão.
- **COM-70** ~~Uma permissão, um lugar: quem emite cortesia ou vende na bilheteria (PDV ou Bilheteria Online), com quais ingressos e qual cota, é definido na Equipe de operação. O comissário tem acesso a esses canais quando alguma pessoa dele (e-mail) está ligada num grupo ativo do evento, e o que ela faz pelo grupo conta para ele.~~ substituída por ECO-17 (Equipe e Comissários).
- **COM-71** ~~Seção só de leitura "Cortesia e bilheteria".~~ substituída por COM-75.
- **COM-72** ~~"Configurar" (COM-75) abre a criação de grupo da Equipe de operação já com o canal, o nome ("Cortesia: <comissário>") e os e-mails do comissário; ao salvar, volta para a configuração dele.~~ substituída por ECO-09 (Equipe e Comissários).
- **COM-75** ~~Canais de venda: Link de venda, Cortesia e Bilheteria numa lista só. O link liga e desliga no próprio comissário. Cortesia e Bilheteria (PDV conta como bilheteria) dependem da Equipe de operação: sem grupo, a linha diz "Não configurado" e tem "Configurar"; com grupo, vira toggle com o grupo, o uso e a cota, e o link "Editar itens e cota no grupo". Desligar o toggle desliga as pessoas dele no grupo (os outros operadores seguem); grupo desativado na Equipe deixa o toggle travado, com o aviso. A mudança entra no rascunho e só vale ao salvar.~~ substituída por ECO-13 (Equipe e Comissários).
- **COM-73** ~~Na aba Vendas, "Por canal" e "Cortesias enviadas" usam os mesmos grupos: canal sem grupo aparece como "Sem grupo de operação"; a cota é a soma das cotas dos grupos de cortesia.~~ substituída por ECO-71 (Equipe e Comissários).
- **COM-67** ~~A lista de ingressos vem do catálogo gravado no banco; evento sem ingressos mostra "Este evento ainda não tem ingressos" com o caminho para Itens › Ingressos.~~ substituída por ECO-14 (Equipe e Comissários).
- **COM-63** ~~Ingressos: "Todos" (inclui os criados depois) ou "Só os escolhidos". Os escolhidos ficam numa linha "Ingressos" com o resumo ("3 ingressos em 2 setores") e "Escolher" ou "Editar", que abre o mesmo painel de seleção do Questionário e das Aberturas de vendas (sessão, setor e ingresso, com busca e Selecionados). Os demais ingressos continuam à venda, sem contar para ele.~~ substituída por ECO-15 (Equipe e Comissários).
- **COM-64** ~~Não há pausa própria do evento: os Canais de venda são o único controle. Sem nenhum canal ligado (link desligado e nenhum grupo de operação ativo), o comissário aparece como "Pausado neste evento" no topo e "Pausado" na lista do evento; pausado na organização, "Pausado na organização". O antigo "Pode vender neste evento" saiu em 11/11/2026 porque repetia os canais. O campo `ativo` do vínculo ficou no modelo, mas nenhuma tela lê nem grava.~~ substituída por ECO-05 (Equipe e Comissários).
- **COM-65** ~~Bloco "Remover do evento": remove só sem vendas, com confirmação; com vendas, orienta a desligar os canais de venda (histórico e saldo continuam).~~ substituída por ECO-23 (Equipe e Comissários).
- **COM-66** ~~Mudanças ficam em rascunho com a barra de salvar. Salvar vale para as próximas vendas; as feitas mantêm a condição da hora da venda.~~ substituída por ECO-21 (Equipe e Comissários).

### Repasse
- **COM-40** O pagamento da comissão é feito por fora da Ingresse (Pix, transferência) e registrado aqui para o saldo bater. _(components/RegistrarRepasseModal.tsx)_
- **COM-41** O repasse é de um comissário num evento; o modal sugere o saldo do evento escolhido. _(components/RegistrarRepasseModal.tsx)_
- **COM-42** A repassar = comissão gerada (pedidos confirmados) menos repassado. _(data/comissarios.ts)_
- **COM-117** Repasses e grupos ficam no banco da plataforma, no evento (`Evento.equipe.repasses`), e a organização guarda quando recebeu os exemplos (`Organizacao.equipeSemeadaEm`). O que estava no `localStorage` deste navegador (`backstage-comissarios-v12`) é levado uma vez para o banco e apagado (ECO-82). _(@/plataforma/comissarios `registrarRepasse`, `migrar`)_
- **COM-118** A comissão de cada venda usa a condição da hora da venda: a do pedido do banco é gravada na primeira leitura (`Evento.equipe.condicoes`), a dos exemplos fica nos parâmetros da semente; mudar a condição do grupo só vale para pedidos novos (ECO-85). _(@/plataforma/comissarios)_

### Visão do comissário
- **COM-80** ~~Suas vendas no Backstage, com o seletor "Protótipo: ver como".~~ substituída por COM-85.
- **COM-85** O comissário não é membro da organização: acompanha as vendas no Freepass, o painel do Backstage com acessos a menos (`/freepass/eventos`, regras FCO em `freepass/rules.md`). Sem atalho no Backstage: o botão "Ver como comissário" saiu em 11/11/2026; o Freepass abre pela seleção de produtos.

### Validações
- **COM-90** ~~Nome e e-mail do responsável obrigatórios; e-mail válido ("Informe o e-mail do responsável.").~~ substituída por ECO-36.
- **COM-91** ~~Código de 3 a 20 letras ou números e único: "X já é de outro comissário. Escolha outro código."~~ substituída por ECO-36.
- **COM-92** Comissão maior que zero; porcentagem até 100%. Desconto ligado precisa de valor maior que zero e menor que 100%. _(components/condicoes.tsx)_
- **COM-93** ~~Vendedor precisa de e-mail válido, diferente do e-mail do responsável e sem repetir outro da lista.~~ substituída por ECO-08.
- **COM-94** ~~No evento: ao menos um ingresso escolhido quando é "Só os escolhidos". Link desligado é permitido (ele pode atuar só pelos grupos de operação). A cota é validada na Equipe de operação.~~ substituída por ECO-32 (Equipe e Comissários).
- **COM-95** Repasse maior que zero e até o saldo do evento. _(components/RegistrarRepasseModal.tsx)_
- **COM-96** Salvar com erro mostra os erros nos campos, um toast e rola até o primeiro. _(pages/ComissarioForm.tsx, pages/ComissarioNoEvento.tsx)_

### Estados
- **COM-100** ~~Organização sem comissários: "Nenhum comissário ainda" com "Cadastrar comissário".~~ substituída por ECO-40.
- **COM-101** ~~Evento sem comissários: "Nenhum comissário neste evento" com "Adicionar comissários" (ou "Cadastrar comissário", se a organização não tem nenhum).~~ Substituída por ECO-40 (a página saiu em 12/11/2026; o vazio vive em Equipe e Comissários).
- **COM-102** ~~Comissário sem vendas no evento: "Nenhuma venda ainda."~~ Substituída por ECO-40 ("Nenhum pedido ainda", em Equipe e Comissários).
- **COM-103** ~~Comissário inexistente ou fora do evento em contexto: mensagem e volta para a lista.~~ Substituída por ECO-43 ("Grupo não encontrado").
- **COM-104** ~~Carregando: esqueleto enquanto a organização é semeada.~~ substituída por ECO-42.
- **COM-107** A primeira visita de cada organização (no Backstage ou no Freepass), com o banco carregado, cria em até 3 eventos (primeiro os que estão vendendo) grupos-comissário de exemplo com os canais, código, responsável, pessoas, parâmetros das vendas de exemplo e repasses, e marca a organização (`equipeSemeadaEm`). As vendas não são gravadas: saem do catálogo do evento na leitura (ECO-86). O Vitor Almeida (persona do Freepass) está na Anitta e em algumas outras, e nos eventos além do principal só emite (canal Comissário desligado, sem vendas de exemplo). Cada venda é atribuída pelo código usado: a do código do grupo vai para o responsável; a do código de um vendedor, para ele. _(@/plataforma/comissarios `semear`)_
- **COM-106** ~~Na semente, cada comissário de um evento vira um grupo de Equipe e Comissários com ele, com os canais que ele tinha (link em todos os ingressos, bilheteria com comissão nos ingressos do evento, cortesia nos 3 primeiros com cota 20 ou sem limite) e o uso tirado das vendas semeadas.~~ substituída por COM-107.
- **COM-105** ~~A primeira visita de cada organização (no Backstage ou no Freepass) cria 7 comissários de exemplo (1 pausado), com vendas em até 3 eventos, primeiro os que estão vendendo. O Vitor Almeida (persona do Freepass) está na Anitta e em algumas outras; nas demais, o primeiro exemplo é Lucas Mendes. Nos eventos além do principal, o primeiro exemplo só emite (bilheteria e cortesia, ou só cortesia), sem link e sem vendas.~~ substituída por COM-107.
- **BAS-26** A inscrição explica o que é um comissário (também chamado de promoter, influenciador, vendedor ou agência) e mostra o que há para quem vende no evento, com a produtora e na Ingresse. **A pessoa não escolhe em que eventos vender: quem decide é a produtora** (22/12/2026). Ela informa só o perfil: categorias de evento e gênero musical. O link de um evento (`?evento=id`, copiado em Equipe e comissários > escolher da base) só dá o contexto no título; evento fechado a novos comissários cai no link geral. _(pages/inscricao.tsx)_
- **BAS-27** No perfil, a produtora edita categorias e gêneros, inclusive em cadastro importado. _(components/modais-da-base.tsx)_

- **BAS-62** A anotação pode apontar um material publicado naquele evento; a lista mostra o nome dele. _(../components/linha-do-tempo-de-vendas.tsx)_

### Cortesia ganha por meta (desde 22/12/2026)

- **BAS-57** Quem bate a meta resgata a cortesia em Minhas vendas: para si ou enviando para alguém por nome e e-mail. Cada resgate emite um ingresso sem cobrança, do tipo escolhido pelo produtor (sem escolha, o primeiro do evento), e não consome a cota de envio de cortesias. _(../freepass/components/cortesias-da-meta.tsx, @/plataforma `resgatarCortesiaDeMeta`)_
- **BAS-58** A cortesia não tem limite de transferência próprio: vale a regra do evento, e a partir da segunda transferência há cobrança. O protótipo avisa a cobrança, sem valor e sem cobrar. _(@/plataforma/acoes `transferirIngresso`)_
- **BAS-59** Cortesia não pode ser vendida. Não há ação de venda em nenhuma tela da cortesia. _(idem)_
- **BAS-60** Quem está com a cortesia abre o link dela, vê o ingresso e pode passar adiante. O código anterior deixa de valer. _(pages/cortesia.tsx)_
- **BAS-61** Depois do evento não há novo resgate. _(../freepass/components/cortesias-da-meta.tsx)_

### Ajustes da validação interna (22/12/2026)

- **BAS-63** A produtora cria, edita, lista e exclui **modelos de proposta** na organização (Comissários > Modelos de proposta): nome, comissão (percentual, fixo ou valor a mais), desconto do código, contrato, taxas, formas de pagamento e metas padrão. Substituem o combinado guardado em cada comissário (22/12/2026). Sem modelo criado, valem dois de exemplo. _(components/proposta.tsx, pages/base-de-comissarios.tsx)_
- **BAS-67** O grupo guarda uma cópia do que foi aplicado: mudar ou excluir o modelo não altera evento já aplicado (hipótese, lacuna 50). As metas podem mudar por evento, e isso não conta como exceção. _(@/plataforma/base-de-comissarios `PropostaNoGrupo`)_
- **BAS-68** A exceção é o que difere dessa cópia (comissão, desconto, pagamento, contrato, taxas ou metas) e aparece na seleção, na lista de Equipe e comissários e no grupo, venha a mudança de qual tela for. _(@/plataforma/base-de-comissarios `diferencasDoModelo`)_
- **BAS-69** O comissário vê só as próprias condições, no convite, sem o nome do modelo nem a exceção. _(pages/convite.tsx)_
- **BAS-70** A proposta trava na primeira venda paga vinculada a ela: o modelo não se edita, só se duplica, com o motivo à vista; no grupo, condições e metas só mudam por "Ajustar proposta", que pede confirmação. Editar um comissário depois da venda cria a cópia só dele: o modelo não muda. _(components/proposta.tsx `ModalDeModelo`, equipe-e-comissarios/components/convite-e-metas.tsx e formulario-canal.tsx)_
- **BAS-71** Cada proposta define se mudá-la exige o aceite do comissário (padrão: exige), e o comissário vê isso desde o convite. Trocar a proposta de quem já vende, ou já aceitou o convite, num evento à venda mostra o que muda e pede a confirmação da produtora; se a proposta em vigor exige, pede também o aceite, pela mesma página do convite, e até lá vale a anterior. A pendência aparece na lista, no grupo e no Freepass; a produtora pode cancelar. Vendas feitas mantêm a condição da época. _(components/proposta.tsx `ModalDeConfirmarTroca`, pages/convite.tsx)_
- **BAS-72** Quando há aceite, a produtora escolhe entre seguir vendendo e parar as vendas. A parada vale só para aquele comissário: o código dele não vale no site até o aceite, o motivo aparece para os dois e a recusa mantém parado. _(@/plataforma/base-de-comissarios `vendasPausadas`, marketplace `comissarioDoCodigo`)_
- **BAS-73** Comissão por setor do evento, no mesmo tipo da proposta; setor em branco usa a comissão geral. **Hipótese a testar**, marcada na tela. Só aparece em evento com dois setores ou mais, ao ajustar a proposta; o modelo da organização não tem setor. _(components/proposta.tsx `ComissaoPorSetor`, @/plataforma/comissarios `comissaoNoSetor`)_
- **BAS-74** O modelo se aplica ou se troca em vários de uma vez: ao recrutar ("Marcar todos" e "Aplicar modelo aos marcados") e em Equipe e comissários ("Trocar proposta", a partir de um comissário). A janela mostra, para cada um, o modelo de hoje ao lado do novo, com o que muda, e deixa marcar um, alguns ou todos; quem já está igual não dá para marcar, e quem tem troca aguardando aceite fica de fora. _(equipe-e-comissarios/pages/selecionar-da-base.tsx, components/proposta.tsx `ModalTrocarProposta`)_
- **BAS-34** O comissário vê os convites sem resposta no topo de Eventos, no Freepass, com aceitar (abre o convite) e recusar. _(../freepass/pages/eventos.tsx)_
- **BAS-64** O WhatsApp é obrigatório na inscrição e no aceite. _(pages/inscricao.tsx, pages/convite.tsx)_
- **BAS-65** A base tem a aba "Por evento": comissários, convites sem resposta, vendido por eles e estoque de cada evento não encerrado. Dentro do evento, o produtor só marca e desmarca quem vende; desmarcar desativa o grupo e mantém as vendas. _(components/visao-por-evento.tsx)_

### Ajustes após a conversa de 23/12

- **BAS-76** Comissário não envia cortesia: no grupo que vende pelo link, o canal Cortesia não existe (nem cartão no grupo, nem vendas de exemplo) e Minhas vendas não tem métrica nem atalho de cortesia. A cortesia ganha por meta (BAS-57) continua. _(plataforma/comissarios.ts, grupo.tsx, freepass/pages/vendas-no-evento.tsx)_
- **BAS-77** A proposta diz quais categorias de ingresso geram comissão (padrão: todas; ao menos uma). Produtos e combos não geram. Venda de categoria fora da regra aparece como "categoria fora da regra". _(components/proposta.tsx)_
- **BAS-78** O desconto de quem compra pode mudar por setor; setor em branco usa o geral. Como a comissão por setor (BAS-73), só aparece em evento com dois setores ou mais, ao ajustar a proposta. _(components/proposta.tsx)_
- **BAS-79** No convite, o comissário escolhe o código (sugerido pelo nome; único no evento). Depois do aceite o código fica travado para os dois lados. Quem já vendeu mantém o código. _(pages/convite.tsx, formulario-canal.tsx)_
- **BAS-80** Com um modelo, ele vale para todos. Com dois ou mais, um é o padrão (marcado no modelo; sem marca, o primeiro), e cada evento pode ter o seu ("Usar como padrão neste evento"). _(components/proposta.tsx, selecionar-da-base.tsx)_
- **BAS-81** Ao criar um modelo (ou duplicar um travado), a troca é oferecida na hora, com o modelo novo escolhido e ninguém marcado: na base, para quem vende nos eventos não encerrados; na seleção de um evento, para quem já vende nele. Sem ninguém vendendo, não aparece. "Agora não" deixa todos como estão. _(components/proposta.tsx `ModalDeModelo`, pages/base-de-comissarios.tsx, equipe-e-comissarios/pages/selecionar-da-base.tsx)_
- **BAS-82** Equipe e comissários separa as abas "Comissários" (pessoas), "Grupos e Assessorias" (cadastro do tipo organização) e "Equipe interna" (grupos sem comissário). A aba fica no endereço. As ações ficam abaixo das abas e são da aba escolhida: Meus comissários, Trocar proposta (só quem está na aba) e Materiais e comunicados nas duas primeiras; Criar grupo na equipe interna. Os totais também são da aba. _(equipe-e-comissarios.tsx, data/abas.ts)_
- **BAS-83** A produtora vê quanto cada comissário vendeu em cada evento, em ingressos e em valor: na aba Comissários do evento e em "Por evento" > "Vendas por comissário" (fechado por padrão). _(equipe-e-comissarios.tsx, components/visao-por-evento.tsx)_
- **BAS-84** A regra aplicada aparece ao lado da comissão de cada venda. O que falta pagar se chama "Comissão a pagar" (produtora) ou "Comissão a receber" (comissário), com "sobre vendas já feitas", para não parecer adiantamento.
- **BAS-85** O comissário vê data, quantidade e valor das próprias vendas, sem dado de quem comprou e sem total do evento. _(freepass/pages/vendas-no-evento.tsx)_
- **BAS-86** A tela explica a contagem da meta (inclusive "por dia" e "no evento todo") e cada forma de pagamento: no modelo, no convite e em "Quanto falta".
- **BAS-87** O relatório de Comissários segue o de Vendas: no topo, o nível ("Organização" ou "Este evento") e o período, que valem para o relatório todo (sem escolha, da primeira venda até hoje). Abas "Resumo" e "Comparativos" (no endereço, `?aba=comparativos`). O Resumo traz cartões (valor total, valor total c/ desconto, desconto, ticket médio, quantidade de ingressos, comissão gerada), linha do tempo, mix de receita entre Comissários e Venda para grupos, vendas por ingresso e a tabela por comissário e evento. Cortesias e cancelados não entram nos valores de venda. _(pages/relatorio-comissarios.tsx, components/relatorio-vendas.tsx)_
- **BAS-88** Comparativos: compara eventos ou comissários e grupos, até 4, o primeiro como base. Na organização, abre em eventos; num evento, abre em comissários e grupos daquele evento, e na comparação entre eventos o evento atual é a base fixa. A sugestão inicial são os dois de maior receita. Medida do gráfico: receita, ingressos ou comissão, acumulada; eventos alinhados pela distância até a data de cada um, comissários pela data da venda. A tabela "Os números" mostra a variação sobre a base. Vale o período do topo. _(components/relatorio-comparativos.tsx)_
- **BAS-89** A base explica o link de inscrição e os modelos de proposta, com o que a produtora faz em cada um: dois cartões na aba Base (vazia ou não) e um texto nas abas Inscrições e Modelos de proposta. O onboarding ("Como funcionam os comissários", 3 passos) abre na primeira visita do navegador e volta em "Como funciona". _(components/apresentacao.tsx, pages/base-de-comissarios.tsx)_
- **BAS-90** "Buscar comissários na Ingresse" é um fake door: a busca não existe. O modal diz isso e pede o interesse numa rede de comissários de toda a Ingresse, um comentário, ou os dois. Grava na organização cada clique e cada resposta (`Organizacao.redeIngresse`). _(components/rede-ingresse.tsx)_
- **BAS-91** O botão "Dev", no canto da base, é do protótipo e não do produto: simula a tela vazia (só esconde o que existia ao ligar; o que for criado depois aparece; nada é apagado; vale na aba do navegador), reabre o onboarding e mostra os cliques e respostas do BAS-90. _(components/painel-dev.tsx)_
- **BAS-92** As explicações do link de inscrição e dos modelos de proposta fecham no x do cartão e não voltam naquele navegador; fechar também tira o texto da aba correspondente (Inscrições ou Modelos de proposta). O onboarding segue em "Como funciona". O "Dev" traz as explicações de volta, só para testar. _(components/apresentacao.tsx, pages/base-de-comissarios.tsx)_
- **BAS-66** Cada evento decide se aparece para novos comissários. Fechado, o link de inscrição daquele evento vira o link geral da produtora. _(components/visao-por-evento.tsx, pages/inscricao.tsx)_

## Depende de / afeta

- **Depende de:** organização e eventos em `@/plataforma`; catálogo de ingressos do evento.
- **Afeta:** o pedido já tem `comissario` (grupo, comissário, código, vendedor) e a atribuição é lida dele (COM-116, ECO-83). Ainda não feito: gravar tipo e valor da comissão no próprio pedido (MKT-262; hoje a condição fica congelada no evento, COM-118); Pedidos, Bilheteria, Cortesia e Relatórios mostrarem de qual comissário veio a venda; checkout e página do evento lerem o `?ref=` e o cupom (MKT-333).

## Em aberto

- **Fake door (BAS-90):** falta definir a métrica e o corte que decidem se a rede vale a pena, e se o contato de quem responde precisa de consentimento próprio.

- **Relatório de Comissários (BAS-87):** usa os cartões do Vendas deste Backstage, não o painel de métricas do REL-221. "Comissários ativos" saiu do topo; "Comissão a pagar" segue na tabela. Confirmar.
- **Comparativo entre eventos (BAS-88):** nas vendas de exemplo há vendas depois da data do evento, e o alinhamento mostra "dias depois". É dado de exemplo, não regra.

- **Cortesia do comissário (BAS-76):** li "o comissário não envia cortesia" como fim da cota de cortesia do grupo. A cortesia ganha por meta (BAS-57), pedida antes, ficou. Quem também está num grupo da equipe interna continua enviando por ele. Confirmar.
- **Desconto por setor e categorias (BAS-77, BAS-78):** valem na proposta e nas vendas de exemplo; o checkout do protótipo não calcula o desconto pela proposta.
- **Código escolhido (BAS-79):** "código disponível" virou campo livre com checagem de repetido, não uma lista pronta. Falta decidir se a produtora pode destravar.
- **Liderança e time:** divisão entre líder e time, escalonamento de comissão e sobra para o líder não foram desenhados (aguardam decisão).

- **Troca de proposta:** BAS-70 a BAS-72 são decisões de design de 22/12, ainda sem teste com usuários. Ficam como leitura do protótipo, a confirmar: na recusa sem pausa continua a anterior; o que decide o aceite é a proposta em vigor, não a nova (é a que o comissário viu no convite). Grupo anterior aos modelos conta como "exige aceite".
- **Pausa e outros canais (hipótese, não confirmada):** a pausa bloqueia o código no link e no cupom. Venda na bilheteria e no PDV e envio de cortesia do grupo não são bloqueados.
- **Comissão por setor:** falta testar se o produtor precisa dela e se o comissário entende a conta. A estimativa de ganho do convite usa a comissão geral.
- **Grupo anterior aos modelos:** não tem proposta guardada; o grupo oferece "Aplicar modelo".

- Cortesia por meta (BAS-57 a 61): venda cancelada depois do resgate não cancela a cortesia já emitida. Falta decidir se deve cancelar.
- Cortesia por meta: o link abre sem identificar a pessoa; quem tem o link pode passar adiante. No produto, exigir o login de quem é o titular.
- Cortesia por meta: ninguém é avisado por e-mail (o link é copiado), e a carteira web tem o botão "Revender" com dados próprios, sem saber o que é cortesia. No produto, a revenda precisa recusar cortesia (BAS-59).
- Linha do tempo (BAS-55): as anotações ficam só no navegador de quem escreveu. No produto, falta decidir quem vê, quem pode editar e apagar, e se a virada de lote deve entrar sozinha.
- Linha do tempo: as vendas de exemplo são sorteadas em 30 dias, sem picos reais. Os grupos de exemplo com meta de cortesia e os vendedores do Vitor só aparecem em navegador sem dados antigos do protótipo.

Da base de comissários (21/12/2026):
- **Consentimento com a Ingresse:** só é pedido no convite, à parte e opcional; a inscrição não pede mais. O texto precisa do jurídico (LGPD), e falta decidir como a pessoa retira o consentimento.
- **Benefícios da inscrição:** os textos saíram do que o protótipo faz; a oferta oficial para quem vende ainda precisa ser definida.
- **Resposta da inscrição não chega:** quem se inscreveu não recebe e-mail nem vê a decisão ou o motivo da recusa. As telas não prometem aviso; falta decidir o canal.
- **Decisão de 12/11/2026 substituída:** o texto de "O que é" e o `ECO-25` diziam que não há cadastro. Levar a mudança a `ECO-25` e `COM-110` na base de conhecimento.
- **Contagem do mínimo e da cortesia:** no discovery, o mínimo é "por setor", sem dizer o recorte de soma, e a cortesia do companheiro sai no dobro. O protótipo deixa o produtor escolher a contagem e não separa cortesia de companheiro. "Por dia" usa o dia da sessão do ingresso.
- **Quem ganha a cortesia:** assumido que é quem vendeu (pelo próprio código), e o mínimo é do grupo.
- **Comissão diferente por setor** (pedida por um produtor) não existe: a comissão é do grupo no evento.
- **Venda por lote:** a venda atribuída não guarda o lote, então o comissário vê por dia e por setor, não por lote.
- **Nota fiscal:** guarda só o documento informado. Envio e conferência do arquivo não existem. Falta decidir se a regra é da organização ou por evento, e como fica o documento de empresa sem cadastro de organização.
- **Convite de grupo criado antes da base** não existe; o grupo vende sem aceite.
- **Convite pendente não trava a venda:** o código funciona antes do aceite. Confirmar.
- **Jurídico:** consentimento, dados do cadastro e importação de planilha (quem importa informa dados de terceiros) sem parecer.
- **Persona de exemplo:** a base de exemplo dá ao usuário do Freepass uma equipe com um pedido pendente.

- **Organização x evento:** este protótipo segue a proposta da Viviane (cadastro na organização, condição própria no evento). A "Proposta 2 - Estrutura de Venda por Grupos" (Confluence, Renata) faz tudo dentro do evento, com "salvar como modelo". Decidir na reunião com a Jana.
- **Comissão por lote:** o MKT-262 pede configuração por evento, lote e comissário. Aqui é por evento e comissário; a comissão por lote ou por ingresso (ex.: VIP visível sem comissão) ficou de fora.
- **Comissão sobre cortesia:** assumido que não gera. A Ingresso Nacional pagaria por cortesia emitida (fala da Viviane, 20/10); falta confirmar.
- **Atribuição:** último clique vence e só conta pedido confirmado (MKT-262). Falta definir a janela (o ticket cita 24h) e se o cupom digitado no checkout ganha do link.
- **Repasse e contrato:** a Viviane ainda vai fechar como os comissários entram no contrato e se o repasse passa pela Ingresse. Aqui é registro manual de pagamento feito por fora, por evento, para não sacar o mesmo dinheiro duas vezes (caso relatado pela BT).
- **Venda sem transação:** emissão na bilheteria sem pagamento (Pix por fora) com trava configurável e taxas diferentes por canal foram pedidas pela operação (#produto-ingresse, 21/10). É configuração interna; não está no protótipo.
- **Valor a mais (COM-16):** falta definir se há teto, como o comprador vê o preço maior que o do site (página do evento e checkout, MKT-333) e se a bilheteria do Freepass mostra o preço com o valor a mais (hoje só o cálculo da comissão considera).
- **Acesso do comissário:** a jornada foi para o painel Freepass (o comissário não é membro da organização, como nas Propostas 2 e 3). Falta definir o login (e-mail com código) e o convite. Hoje o paliativo em produção é cadastrar como membro "Vendedor".
- **Metas, ranking com prêmio e sub-comissários:** fora do escopo, como na Proposta 2.
- **Exposição no fluxo de compra** ("Você está comprando com {nome}", MKT-262 e MKT-333): não faz parte deste protótipo.
- O relatório de Comissários usa a tabela do DS (COM-120); as outras tabelas desta pasta são `<table>` feitas à mão, e a tabela-lista vem de `relatorios/components/TabelaLista.tsx`, como nos relatórios. Conferir no AFTER DS.
- Sair do cadastro pelo menu lateral não pede confirmação: o protótipo usa `BrowserRouter`, sem bloqueio de navegação; só Cancelar, voltar e fechar a aba avisam.
- Grupo sem nome do responsável: a pessoa responsável recebe o nome do comissário (ex.: a atlética). Como nos vendedores, o nome poderia vir da conta Ingresse.
- COM-96 cita `ComissarioForm.tsx`, que saiu em 12/11/2026 (COM-101 a COM-103 já foram marcadas como substituídas por ECO-40 e ECO-43). Falta achar o par de COM-96 em Equipe e Comissários.
- **Validação de 22/12, sem resposta:** pagar pela Ingresse (aprovação e reserva de saldo) não se liga ao repasse de Finanças; falta conferir se a cortesia segue o fluxo de transferência em produção.
- **WhatsApp:** a validação pede modelos enviados pela plataforma (convite, link de venda, comunicado). O protótipo não envia; viabilidade, custo e consentimento em aberto. Isso substitui a premissa anterior de que a plataforma não dispara (MAT-07).
- **Venda por lote** e **código de convite pendente que já vende** seguem em aberto.
- **Relatório de acesso por comissário** (pagar só o ingresso que entrou) não está no protótipo.
- **Convites "no Backstage":** o pedido cita a lista com aceitar e recusar no Backstage; ficou no Freepass, onde o comissário entra. Confirmar.
- **Página de venda com capa e lote:** é a página do evento no site, fora deste projeto.

## Fontes

- Reunião "Comissários", Victor e Viviane, 09/11/2026 (transcrição).
- DM Victor e Viviane no Slack (D0A9KAKAMS9), 14/10 a 10/11/2026.
- Jira MKT-262 "Comissários/Grupo de eventos (Atléticas)" e POR-111 "Sistema de Comissários/Grupo de eventos"; MKT-333 "[DESIGN] Fluxo de Compra — Comissários".
- Transcrições "Discovery - Features para Comissários" de 20/10 (operação BT) e 28/10 (Ingresse Live).
- Confluence (Renata Waltrick): "Backstage - Sistema de Comissários", "Proposta 2 - Estrutura de Venda por Grupos", "Proposta 3 - Promotores de Venda", "Validação de Hipóteses com stakeholder", "Entrevista com o time de operações".
- "Bench Comissários — Ticketeiras" (Viviane, 16/10/2026).
