# Backstage Sports: regras do produto

> **Rotas:** `/backstage-sports/*` (lista completa em `components/backstage-sports-rotas.tsx`) e `/troca-sports/link/:id` (link de pagamento da troca, no `App.tsx`)
> **Revisado em:** 2026-12-02

O Backstage antigo (`/backstage-old`, o Backstage de 30/10/2026, `ff22ef8`) com o que o branch
`dev` acrescentou em `/backstage` até 24/11/2026 (`39d792c`): Pedidos com a troca de inscrição e
o Criar evento esportivo. Serve de base para o Backstage do esporte sem mexer no Backstage atual
nem no antigo.

## Regras

- **BSP-01** Tudo aqui é a cópia de `src/produtos/backstage-old/` em 02/12/2026: layout de 30/10 em `components/`, cada projeto na pasta com o mesmo nome. `pedidos/` e `sports-criar-evento/` são cópias de `src/produtos/backstage/` no branch `dev` (`39d792c`). Nada aqui importa de `src/produtos/backstage/` nem de `src/produtos/backstage-old/`; o que veio do `dev` e era compartilhado (`components/titulo-pagina.ts`, `components/icones-organizacao.ts`, `eventos/components/classificacao-indicativa.tsx`) foi copiado para cá.
- **BSP-02** O que as telas guardam no navegador usa chaves com o prefixo `backstage-sports:` (layout, evento aberto, status do evento, marcos, vendas da bilheteria, troca de inscrição, rascunho e preferências do Criar evento esportivo), para não trocar o estado do Backstage atual nem o do antigo. A exceção é a chave e o modelo da OpenRouter dos relatórios (REL-03).
- **BSP-03** Os itens do menu e os links das telas levam às rotas de `/backstage-sports`: as do Backstage antigo com `/backstage-old` trocado por `/backstage-sports`, e as do `dev` com `/backstage` trocado por `/backstage-sports`. Item que não tinha destino continua sem destino. Um experimento pode trocar o destino de um item só enquanto está aberto, com `HrefsDoMenuProvider`; fora dele, o menu não muda.
- **BSP-04** O tema segue o do Backstage: começa no escuro e usa a marca neutra (`tema-backstage`), porque a rota começa com `/backstage`. O link de pagamento da troca é página do participante e fica em `/troca-sports/link/:id`, fora de `/backstage`, como no `dev` (`/troca/link/:id`).
- **BSP-05** `/backstage-sports` leva a Eventos (BSP-10). As rotas e os providers (Remix, Cortesias, Perguntas, Pesquisas e as três Equipes de operação) ficam em `components/backstage-sports-rotas.tsx`; o `App.tsx` só aponta `/backstage-sports/*` para lá e registra o link de pagamento.
- **BSP-06** Telas que no Backstage antigo só abriam pelo endereço (Membros v2, Equipe de operação v2, Equipe e Permissões, Transações 2 e 3, Catálogo de itens, Pré-venda, Perguntas, Perguntas por ingresso) continuam assim. O Criar evento esportivo tem o próprio shell (SCE-140) e abre por Eventos › Criar evento (BSP-11).
- **BSP-07** Rail do produtor › Pedidos abre a Pedidos da troca de inscrição (`pedidos/`), como no `dev`. Da lista antiga (`alteracoes-pos-compra/`) ficam só as rotas de transferir, trocar e formulário do pedido, como no `dev`.
- **BSP-08** Menu do evento › Informações do evento abre Editar evento (`/backstage-sports/evento/editar`), o caminho até Configurações avançadas da troca, como no `dev`. A tela antiga de Informações do evento continua em `/backstage-sports/informacoes-evento` para os links das telas de Eventos.
- **BSP-09** O atalho Carteira dos controles do protótipo da Pedidos leva à Carteira web atual (`/carteira-web`), que é de outro produto. A troca de inscrição da carteira do `dev` (`/carteira-web/inscricoes`) não veio para cá.
- **BSP-10** A página inicial é Eventos (`/backstage-sports/eventos`), como em todo Backstage: `/backstage-sports`, o logo do rail e o card da seleção de produtos levam para lá. O Início de 30/10 (`home/`) fica sem rota.
- **BSP-11** Eventos › Criar evento abre o início da criação de evento esportivo (`/backstage-sports/sports/criar-evento`), não o modal de 30/10 (EVT-04). Sair da criação volta a Eventos (SCE-347).

## Projetos

| Pasta | O que é | Entrada |
| --- | --- | --- |
| `eventos/` | Eventos (página inicial), Visão geral e Informações do evento | `/backstage-sports/eventos` |
| `home/` | Início de 30/10, sem rota (BSP-10) | nenhuma |
| `pedidos/` | Pedidos com a troca de inscrição, link de pagamento, relatórios e e-mails da troca, Editar evento (do `dev`) | `/backstage-sports/pedidos` |
| `alteracoes-pos-compra/` | Transferir, trocar e formulário do pedido (a lista e o detalhe saíram para `pedidos/`) | `/backstage-sports/pedidos/:pedidoId/transferir` |
| `sports-criar-evento/` | Criar evento esportivo e Seus eventos (do `dev`) | Eventos › Criar evento (`/backstage-sports/sports/criar-evento`) |
| `membros/` | Membros e cargos | `/backstage-sports/membros` |
| `membros-v2/` | Membros v2 | `/backstage-sports/membros-v2` |
| `equipe-de-operacao/` | Equipe de operação (v1) | `/backstage-sports/equipe-de-operacao` |
| `equipe-de-operacao-v2/` | Equipe de operação v2 | `/backstage-sports/equipe-de-operacao/v2` |
| `equipe-de-operacao-v3/` | Gerenciamento de cotas (publicado em 30/10, 12:49) | `/backstage-sports/equipe-de-operacao/v3` |
| `bilheteria/` | Bilheteria online | `/backstage-sports/bilheteria` |
| `cortesias/` | Cortesias | `/backstage-sports/cortesias` |
| `permissao-envio/` | Permissão de envio | `/backstage-sports/permissao-envio` |
| `equipe-e-permissoes/` | Equipe e Permissões | `/backstage-sports/equipe-e-permissoes` |
| `relatorios/` | Relatórios | `/backstage-sports/relatorios/vendas-por-grupo` |
| `chave-de-acesso/` | Chave de acesso | `/backstage-sports/marketing/chave-de-acesso` |
| `marketing/` | Pré-venda | `/backstage-sports/marketing/pre-venda` |
| `catalogo/` | Catálogo de itens | `/backstage-sports/catalogo/itens` |
| `ingressos/` | Ingressos | `/backstage-sports/catalogo/ingressos` |
| `importacao-em-lote/` | Experimento: criar ingressos automaticamente por planilha (evento fictício Seleção Feminina em Campo) | `/backstage-sports/importacao-em-lote` |
| `aberturas-de-vendas/` | Aberturas de vendas | `/backstage-sports/catalogo/aberturas-de-vendas` |
| `perguntas/` | Perguntas | `/backstage-sports/perguntas` |
| `pesquisas/` | Perguntas por ingresso | `/backstage-sports/pesquisas` |
| `publico/` | Público | `/backstage-sports/publico` |

## Em aberto

- `pedidos/` veio do `dev` sem `rules.md`; o desta pasta foi escrito na cópia, a partir do código, e precisa de revisão de quem desenhou a troca.

## Histórico

- 02/12/2026: criado como cópia do `backstage-old` (que tem o histórico de 25/11 e 30/11), com a troca de inscrição e o Criar evento esportivo do `dev`.
