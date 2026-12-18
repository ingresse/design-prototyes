# Busca do novo site: regras

> **Rotas:** `/novo-site/home/busca`
> **No menu:** Novo site › campo de busca do cabeçalho e da Home
> **Versão em uso:** cópia estática `public/novo-site/Busca.dc.html`, servida por `SiteEstatico` em `src/app/App.tsx`
> **Revisado em:** 2026-11-30

Este arquivo é a fonte da verdade do comportamento da feature. Mudou uma regra no código, mude
aqui no mesmo commit. Achou divergência entre código e este arquivo, registre em **Em aberto**
em vez de escolher um lado em silêncio.

## O que é

A busca do novo site encontra eventos no catálogo inteiro a partir do que a pessoa digita e mostra
primeiro o que está mais perto dela e acontece antes. Ela responde a três perguntas: onde, quando
e o quê.

## Dados

| Dado | De onde vem | Grava? |
| --- | --- | --- |
| Eventos do catálogo | `/api/eventos` (o mesmo catálogo da Home e das Categorias) | não |
| Localização da pessoa | seletor de cidade do cabeçalho ou "Usar minha localização" | não |
| Coordenadas do evento | campo `g` do evento, usado no cálculo de distância (`distMim`) | não |

## Regras

### Comportamento
- **BUS-01** A busca é geral: procura no catálogo inteiro e não corta eventos pela localização da
  pessoa. A localização só serve para ordenar.
- **BUS-02** O termo buscado (o quê) procura no título, na descrição, na categoria e nas tags do
  evento.
- **BUS-03** O resultado vem do evento mais perto da localização da pessoa para o mais distante.
- **BUS-04** Quando dois eventos estão à mesma distância, vem primeiro o de data mais próxima.
- **BUS-05** A data nunca passa na frente da distância: primeiro o lugar, depois o tempo. É a mesma
  diretriz das listagens que a pessoa não buscou, como as Categorias (recorte de data "essa
  semana", "esse mês" e "depois" dentro do lugar) e "Shows em São Paulo nos próximos dias".
- **BUS-06** A ordem é sempre a de BUS-03 e BUS-04. O termo só decide quais eventos entram no
  resultado.

### Estados
- **BUS-20** A busca tem só dois resultados possíveis: a lista ordenada (BUS-03 e BUS-04) ou o
  estado vazio. A intenção é que toda busca traga alguma coisa. O vazio aparece só quando nada do
  catálogo se relaciona com o termo buscado.

## Depende de / afeta

- **Depende de:** catálogo de eventos com título, descrição, categoria, tags e coordenadas;
  localização da pessoa (cidade escolhida no cabeçalho ou localização do navegador).
- **Afeta:** Home e Categorias seguem a mesma diretriz de lugar primeiro e tempo depois (BUS-05).
  Quem implementar a busca de verdade recebe esta regra (combinado na reunião: formalizar e passar
  para o Giovani).

## Em aberto

Divergências com o código atual de `public/novo-site/Busca.dc.html`, conferido em 30/11/2026:

- **BUS-01:** hoje a busca filtra pelo lugar escolhido no cabeçalho (`noLugar`). Evento fora da
  cidade ou do estado escolhido não aparece, em vez de aparecer mais abaixo na lista.
- **BUS-02:** o texto indexado para o termo (`text()`) junta nome, local, cidade, categorias e tags.
  A descrição do evento não entra.
- **BUS-03, BUS-04 e BUS-06:** no escopo Tudo, a ordem padrão é "Mais relevantes" quando há termo e
  "Data mais próxima" quando não há. Distância só existe como opção "Mais perto de mim", e só no
  escopo Esportes. Falta decidir se o seletor "Ordenar por" continua e qual opção fica como padrão.
- **BUS-04:** o código arredonda a distância para quilômetros inteiros (`distMim`), então empate
  exato é raro. Falta definir se "mesma distância" quer dizer o mesmo quilômetro ou uma faixa (mesmo
  bairro, mesma cidade).
- **Sem localização da pessoa:** a regra não diz como ordenar quando a pessoa não escolheu cidade
  nem liberou a localização.
- **Evento sem coordenadas ou online:** a regra não diz em que posição ele entra.

## Fontes

- Reunião "PAPO COM DESIGN" entre Victor Pires e Wander Vieira, 27/11/2026, 16:24, trecho a partir
  de 00:25:00 ([transcrição](https://docs.google.com/document/d/1skRMtmDmJeSWMMchqFkxXw-zv86KcE0gjAYW4SjFzMk/edit)).
  A transcrição é automática. Em BUS-04 ela registra "o quadrato mais próximo", lido aqui como "a
  data mais próxima", porque é o que o Wander confirma em seguida.
