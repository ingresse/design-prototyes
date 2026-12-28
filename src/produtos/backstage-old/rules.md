# Backstage antigo: regras do produto

> **Rotas:** `/backstage-old/*` (lista completa em `components/backstage-old-rotas.tsx`)
> **Revisado em:** 2026-12-02

Guarda o Backstage inteiro como estava publicado em 30/10/2026 (`ff22ef8`), antes da troca de
layout de 10/11, para que as telas que saíram ou mudaram no produto atual continuem funcionando
como eram. Cada projeto aqui é uma cópia congelada: não recebe as mudanças do Backstage atual.

## Regras

- **BKO-01** Tudo aqui é a cópia de `src/produtos/backstage/` em 30/10/2026 (`ff22ef8`): layout em `components/`, cada projeto na pasta com o mesmo nome da época. Nada aqui importa de `src/produtos/backstage/`.
- **BKO-02** O que as telas guardam no navegador usa chaves com o prefixo `backstage-old:` (layout, evento aberto, status do evento, marcos, vendas da bilheteria), para não trocar o estado do Backstage atual. A exceção é a chave e o modelo da OpenRouter dos relatórios (REL-03).
- **BKO-03** Os itens do menu e os links das telas levam às rotas de `/backstage-old`, que são as de 30/10 com `/backstage` trocado por `/backstage-old`. Item que não tinha destino em 30/10 continua sem destino. Um experimento pode trocar o destino de um item só enquanto está aberto, com `HrefsDoMenuProvider`; fora dele, o menu não muda.
- **BKO-04** O tema segue o do Backstage: começa no escuro e usa a marca neutra (`tema-backstage`), porque a rota começa com `/backstage`.
- **BKO-05** `/backstage-old` leva a Eventos (BKO-07). As rotas e os providers (Remix, Cortesias, Perguntas, Pesquisas e as três Equipes de operação) ficam em `components/backstage-old-rotas.tsx`; o `App.tsx` só aponta `/backstage-old/*` para lá.
- **BKO-06** Telas que em 30/10 só abriam pelo endereço (Membros v2, Equipe de operação v2, Equipe e Permissões, Transações 2 e 3, Catálogo de itens, Pré-venda, Perguntas, Perguntas por ingresso) continuam assim.
- **BKO-07** A página inicial é Eventos (`/backstage-old/eventos`), como em todo Backstage: `/backstage-old`, o logo do rail e o card da seleção de produtos levam para lá. O Início de 30/10 (`home/`) fica sem rota.
- **BKO-08** Comissários, Equipe e comissários e o painel de quem vende (Freepass) entraram em 28/12/2026, copiados do Backstage atual para `comissarios-e-equipe/`, com a mesma estrutura de pastas e tudo de que dependem. É a exceção à data de 30/10 (BKO-01): continua sem importar de `src/produtos/backstage/`.
  - `comissarios-e-equipe/components/Backstage.tsx` é um adaptador para o layout antigo. O menu ganhou Comissários (organização), Equipe e comissários (evento) e Relatórios › Comissários.
  - Os dados são os mesmos do Backstage atual (`@/plataforma`): o que se muda numa versão aparece na outra. O que fica só no navegador usa o prefixo `backstage-old:` (BKO-02).
  - O Freepass não existia em 30/10: usa uma barra simples com Eventos e Recebimentos, sem o menu da produtora.
- **BKO-09** O menu do produtor no evento segue a ordem do trabalho: Preparar evento (Descrição, Pixel de rastreamento), O que vender (Ingressos, Combos, Produtos, Etiquetas, Perguntas por ingresso), Como vender (Aberturas de vendas, Bilheteria online, Cortesias, Lotes sincronizados, Códigos e cupons, Lista de espera), Quem vende (Comissários, Venda para grupos, Equipe interna), Acompanhar (Vendas, Comissários, Transações, Transferências, Questionários, Lista de espera) e Depois das vendas (Acesso ao evento, Borderô, Finanças). Os grupos abrem e fecham, um por vez; o da tela atual vem aberto. O que ainda não tem tela aparece desativado. Vale no computador e no celular; o menu da Equipe de operação v3 não muda. _(components/Backstage.tsx)_

## Projetos

| Pasta | O que é | Entrada |
| --- | --- | --- |
| `comissarios-e-equipe/` | Comissários, Equipe e comissários e Freepass (BKO-08) | `/backstage-old/comissarios`, `/backstage-old/evento/equipe`, `/backstage-old/freepass` |
| `home/` | Início de 30/10, sem rota (BKO-07) | nenhuma |
| `eventos/` | Eventos (página inicial), Visão geral e Informações do evento | `/backstage-old/eventos` |
| `alteracoes-pos-compra/` | Pedidos e alterações pós-compra | `/backstage-old/pedidos` |
| `membros/` | Membros e cargos | `/backstage-old/membros` |
| `membros-v2/` | Membros v2 | `/backstage-old/membros-v2` |
| `equipe-de-operacao/` | Equipe de operação (v1) | `/backstage-old/equipe-de-operacao` |
| `equipe-de-operacao-v2/` | Equipe de operação v2 | `/backstage-old/equipe-de-operacao/v2` |
| `equipe-de-operacao-v3/` | Gerenciamento de cotas (publicado em 30/10, 12:49) | `/backstage-old/equipe-de-operacao/v3` |
| `bilheteria/` | Bilheteria online | `/backstage-old/bilheteria` |
| `cortesias/` | Cortesias | `/backstage-old/cortesias` |
| `permissao-envio/` | Permissão de envio | `/backstage-old/permissao-envio` |
| `equipe-e-permissoes/` | Equipe e Permissões | `/backstage-old/equipe-e-permissoes` |
| `relatorios/` | Relatórios | `/backstage-old/relatorios/vendas-por-grupo` |
| `chave-de-acesso/` | Chave de acesso | `/backstage-old/marketing/chave-de-acesso` |
| `marketing/` | Pré-venda | `/backstage-old/marketing/pre-venda` |
| `catalogo/` | Catálogo de itens | `/backstage-old/catalogo/itens` |
| `ingressos/` | Ingressos | `/backstage-old/catalogo/ingressos` |
| `importacao-em-lote/` | Experimento: criar ingressos automaticamente por planilha (evento fictício Seleção Feminina em Campo) | `/backstage-old/importacao-em-lote` |
| `controle-de-entrada/` | Experimento: Controle de entrada (antiga Lista de entrada), 30/11/2026 | `/backstage-old/controle-de-entrada` |
| `aberturas-de-vendas/` | Aberturas de vendas | `/backstage-old/catalogo/aberturas-de-vendas` |
| `perguntas/` | Perguntas | `/backstage-old/perguntas` |
| `pesquisas/` | Perguntas por ingresso | `/backstage-old/pesquisas` |
| `publico/` | Público | `/backstage-old/publico` |

## Histórico

- 25/11/2026: voltou só o Gerenciamento de cotas (`equipe-de-operacao-v3/`), com o layout de 30/10 e os dados de eventos copiados para dentro de `components/`.
- 30/11/2026: voltou o resto do Backstage de 30/10. Os dados de eventos saíram de `components/eventos/` e voltaram para `eventos/`, como eram na época.
- 02/12/2026: a página inicial passa a ser Eventos (BKO-07); o Início de 30/10 sai das rotas.

## Em aberto

- O menu de BKO-09 não lista Equipe de operação, Comparativos e o Relatório personalizado: as telas continuam nas suas rotas, sem entrada no menu do evento.

- A Bilheteria e as Cortesias abertas pelo Freepass antigo são as telas de 30/10: não identificam o comissário na venda nem na cortesia, como faz o Backstage atual (BKO-08).
- A lista de Eventos antiga tem só os eventos de 30/10. Os eventos com vendas de comissários que não estão nela se abrem por Comissários › Por evento (BKO-08).
