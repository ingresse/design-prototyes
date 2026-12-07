# Pacotes multieventos: regras

> **Rotas:** `/backstage/pacotes`, `/backstage/pacotes/novo`, `/backstage/pacotes/:multieventosId/informacoes`, `/backstage/pacotes/:multieventosId/pacotes`, `/backstage/pacotes/:multieventosId/pacotes/novo`, `/backstage/pacotes/:multieventosId/pacotes/:pacoteId`, `/backstage/pacotes/:multieventosId/pacotes/:pacoteId/editar`, `/backstage/pacotes/:multieventosId/aberturas`, `/backstage/pacotes/:multieventosId/relatorios`, `/backstage/pacotes/:multieventosId/marketing`
> **No menu:** Backstage › menu da organização › Pacotes (logo abaixo de Eventos, BKS-138)
> **Versão em uso:** única (`pacotes-multieventos/`)
> **Revisado em:** 2026-12-07

Este arquivo é a fonte da verdade do comportamento da feature. Mudou uma regra no código, mude
aqui no mesmo commit. Achou divergência entre código e este arquivo, registre em **Em aberto**
em vez de escolher um lado em silêncio.

## O que é

O clube de futebol vende vários jogos numa compra só. O **pacote multieventos** é o próprio
"evento": junta os jogos (cada um continua sendo um evento com estoque próprio), tem nome, local,
período, limite por CPF, banner e mapa, aberturas de vendas e pixel. Dentro dele, o produtor cria
os **pacotes** que o torcedor compra: quais ingressos, quantos jogos e o desconto. O ingresso
emitido é sempre o do jogo de origem, na carteira do torcedor. A forma de pagamento continua a de
cada evento e não é configurada aqui. A compra fica em `futebol/pacotes-multieventos` (PMC-xx).

## Dados

| Dado | De onde vem | Grava? |
| --- | --- | --- |
| Jogos (Evento, Grupo, TipoIngresso, Lote) | `@/plataforma/pacotes-multieventos.ts` (`JOGOS_DOS_PACOTES`): objetos com os tipos da plataforma, mockados no módulo. Não entram no banco compartilhado, porque o seed não tem temporada de clube e poluiriam Eventos, site e carteiras | não |
| Lote vigente, saldo, moeda | `@/plataforma` (`loteAtual`, `saldoDoLote`, `brl`) | não |
| Pacotes multieventos, pacotes, aberturas, vendidos, cadeiras vendidas | `localStorage` `plataforma:pacotes-multieventos:v1` (`usePacotesMultieventos`) | sim, no navegador |
| Data de hoje | `HOJE_DOS_PACOTES` = 20/03/2027 12h, fixa para o protótipo | não |

## Regras

### Lista

- **PMV-01** Menu da organização › Pacotes abre a lista de pacotes multieventos em cartões com pôster, situação, nome, local, período, jogos restantes e pacotes. Busca por nome. O cartão "Criar pacote multieventos" abre a criação. O menu do cartão leva a Informações, Pacotes, Aberturas e Relatórios.
- **PMV-02** Filtro Em vigência / Encerrados, com contagem. O pacote multieventos vale até o último jogo: sem jogo pela frente (ou status encerrado), vai para Encerrados e fica só leitura.
- **PMV-03** Dentro do pacote multieventos, a moldura tem cara de evento: pôster, situação, nome e local à esquerda, menu com Informações, Pacotes, Aberturas de vendas, Relatórios e Marketing. Na criação, só Informações fica habilitado.
- **PMV-04** Situação do pacote multieventos: Encerrado, Rascunho, À venda (publicado com abertura vigente) ou "Publicado · sem abertura vigente".

### Pacotes (tabela)

- **PMV-05** Tabela com Ligado (toggle), Pacote, Público, Jogos por compra, Desconto, Situação (com o motivo), Vendidos e menu (Ver detalhes, Editar, Duplicar). Alerta no topo quando há pacotes parados.
- **PMV-06** Desligar sempre pede confirmação e diz em quais aberturas o pacote estava. Ligar é direto. Duplicar cria "Cópia de …", desligada e com 0 vendidos.
- **PMV-07** "Seguir com os restantes" só vale quando o torcedor leva todos os jogos (máximo = total de jogos).
- **PMV-08** Seguindo com os restantes, mínimo e máximo caem para os jogos ainda disponíveis. Sem isso, o máximo é limitado aos disponíveis e o mínimo não muda.
- **PMV-09** A faixa de desconto vale para todos os ingressos da compra: vale a maior faixa cujo "a partir de" é menor ou igual à quantidade. Seguindo com os restantes, levar todos os jogos que sobraram dá a maior faixa. O preço nunca fica abaixo de zero.

### Informações (criar e editar)

- **PMV-10** Criar e editar usam o mesmo formulário. Criar termina em "Criar e seguir para os pacotes", que abre a aba Pacotes.
- **PMV-11** Jogos: os próximos jogos já vêm marcados; editando, aparecem os do pacote multieventos e os próximos. Jogo que já aconteceu não marca. Jogo usado em algum pacote fica travado, com o motivo. Mínimo de 2 jogos.
- **PMV-12** Programa de membros (opcional): libera aberturas para sócios.
- **PMV-13** Nome obrigatório.
- **PMV-14** Início e fim obrigatórios, em campos de data e hora separados. O fim é sugerido como o início do último jogo e não pode passar dele. Fim depois do início.
- **PMV-15** Moeda vem fixa em BRL.
- **PMV-16** Limite por CPF de 1 a 20 compras, somando todos os pacotes do pacote multieventos.
- **PMV-17** Banner obrigatório (JPG ou PNG, 1200 × 630 px).
- **PMV-18** Mapa: só o desenho mostrado ao torcedor. Cadeiras e estoque são de cada jogo.
- **PMV-19** "Exigir face cadastrada" vincula a face ao ingresso de cada jogo de origem. Erros aparecem no campo e num resumo com links no topo.

### Assistente do pacote

- **PMV-20** Cinco passos: Jogos, Ingressos, Quantidade, Desconto, Revisar. Jogos: todos os do pacote multieventos já vêm marcados. Mínimo de 2.
- **PMV-21** Ingressos: uma busca só, por nome do ingresso, setor ou jogo, sem filtros. Os resultados aparecem já abertos, com o termo destacado, e "Marcar os N resultados".
- **PMV-22** Árvore jogo › setor › ingresso, com seleção em três estados.
- **PMV-23** Resumo lateral dos ingressos escolhidos, agrupados por setor e tipo, com remover. Avisos: jogos sem ingresso (clicar busca pelo adversário) e mistura de públicos.
- **PMV-24** Cada ingresso mostra a situação no jogo (encerrado, inativo, esgotado ou disponível) e o preço do lote vigente.
- **PMV-25** Quantidade: "Todos os jogos" ou "O torcedor escolhe" (mínimo e máximo). Mínimo 1 ou mais, máximo informado, mínimo ≤ máximo.
- **PMV-26** Todos os jogos: "Continuar vendendo com os jogos que restam", com "parar quando restarem menos de N jogos".
- **PMV-27** Desconto: nenhum, % ou R$ por ingresso, sobre o lote vigente de cada ingresso no jogo de origem.
- **PMV-28** Faixas de desconto: a primeira começa no mínimo. Quem leva mais precisa ter desconto maior.
- **PMV-29** Desconto em R$ com meia-entrada no pacote mostra alerta: o mesmo valor em R$ quebra a proporção da meia. Prefira %.
- **PMV-30** Prévia de preços: por jogo, cada ingresso com a situação, o preço avulso de hoje e o preço em cada faixa.
- **PMV-31** Nome obrigatório e único no pacote multieventos. O assistente sugere um nome.
- **PMV-32** Revisar mostra tudo com "Alterar" em cada bloco e a prévia. Salvar cria o pacote ligado e lembra de incluí-lo numa abertura.
- **PMV-33** Editar abre direto em Revisar, com todos os passos visitados. Pacote com vendas avisa que as mudanças valem para as próximas compras, e os jogos com venda pelo pacote não saem.
- **PMV-34** Cancelar com algo preenchido pede confirmação.
- **PMV-35** Pacote multieventos encerrado não abre o assistente (só leitura).

### Situação do pacote e detalhe

- **PMV-40** Situação, nesta ordem: Encerrado (último jogo passou); Desligado; Parado (menos jogos disponíveis que o mínimo, ou abaixo do "parar quando restarem menos de"); Sem abertura (ligado, fora de qualquer abertura); Agendado (só em abertura fora do período); À venda (com "vendendo com os N jogos restantes", quando reduzido). Parado em vermelho.
- **PMV-41** Toda situação vem com o motivo por escrito.
- **PMV-42** Público do pacote: deduzido dos ingressos (geral, sócio, meia…). Mistura de públicos é avisada.
- **PMV-43** "Jogos por compra" mostra fixo ou faixa, e "segue com os restantes" quando vale.
- **PMV-44** Vendidos = pacotes vendidos. Ingressos emitidos e receita saem das compras registradas.
- **PMV-45** Pacote multieventos encerrado: toggles e ações desabilitados.
- **PMV-46** O detalhe mostra a situação com o motivo e como resolver.
- **PMV-47** Ações: Duplicar, Desligar/Ligar, Editar.
- **PMV-48** Indicadores (vendidos, ingressos, receita), jogos com situação e prévia.
- **PMV-49** Aberturas em que o pacote está (ou alerta quando não há) e histórico de mudanças.

### Aberturas de vendas e publicação

- **PMV-50** A abertura tem nome, para quem vender (geral ou sócios, este só com programa de membros), quais pacotes, canal (Site, fixo), início e fim. Para publicar o pacote multieventos é preciso pelo menos um pacote ligado e uma abertura. O botão Publicar lista o que falta.
- **PMV-51** Na abertura, só podem ser marcados os pacotes com ingressos para o público escolhido. Pacote desligado aparece desabilitado, com o motivo. Pacote parado é avisado.
- **PMV-52** Fim depois do início e não depois do fim do pacote multieventos. Não pode haver duas aberturas para o mesmo público, com o mesmo pacote, em períodos que se sobrepõem.
- **PMV-53** Estado da abertura: vigente, agendada ou encerrada.
- **PMV-54** A tabela mostra o estado e quantos pacotes da abertura não estão vendendo.
- **PMV-55** Publicado, o botão vira "Ver no site" (abre a compra). Encerrado, fica só o selo.
- **PMV-56** Os pacotes só aparecem no site no período de uma abertura vigente para o público do torcedor.

### Relatórios e marketing

- **PMV-60** Relatórios: totais (pacotes vendidos, ingressos emitidos, receita) e a tabela por pacote.
- **PMV-61** Ocupação por jogo: barras de vendidos sobre a capacidade de cada jogo.
- **PMV-62** Marketing: pixel do Meta que registra visitas e compras de pacotes (10 a 20 dígitos).

## Depende de / afeta

- Lote vigente e saldo dos ingressos de cada jogo (`@/plataforma`, regras de lotes).
- Compra do torcedor: `src/produtos/futebol/pacotes-multieventos` (PMC-xx) lê os mesmos dados.
- Menu da organização (BKS-138).

## Em aberto

- Os jogos são mockados no módulo da plataforma, não no banco compartilhado. Vendas de pacotes não aparecem em Eventos, Pedidos nem na carteira.
- Os pacotes multieventos não são separados por organização: toda organização vê os mesmos.
- Divergências do protótipo v5: data e hora em dois campos (UI-FRM-008/ABV-17), não num campo com máscara; fim sugerido logo que há último jogo (no v5, depois do início); passos do assistente não clicáveis (navegação por "Alterar"); o assistente ocupa a tela inteira, fora da moldura; desconto em R$ só inteiro; "Desligado" no lugar de "Inativo"; upload de banner simulado (guarda o nome do arquivo); a moldura é um componente local, não o evento em contexto do BackstageLayout; o seletor de ingressos compartilhado não foi reaproveitado porque não busca por jogo.
- A exibição do valor por jogo na compra depende de validação jurídica.

## Fontes

- Protótipo v5: `~/PM-Esportes/prototipos/pacotes-multieventos-v5/` (store.js, wizard.js, core.js, vitrine.js).
