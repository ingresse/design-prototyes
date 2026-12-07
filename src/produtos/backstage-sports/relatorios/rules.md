# Relatórios (Backstage Sports): regras

> **Rotas:** `/backstage-sports/relatorios/vendas-por-grupo`, `.../transacoes`, `.../transacoes2`, `.../transacoes3`, `.../acesso`, `.../bordero`, `.../transferencias`, `.../comparativos`, `.../questionarios`, `.../relatorio-personalizado` (todas em `/backstage-sports/relatorios/`)
> **No menu:** Menu do evento › Relatórios. Transações 2 e 3 não têm entrada no menu; abrem-se pelo endereço.
> **Versão em uso:** cópia de `src/produtos/backstage-old/relatorios` em 02/12/2026, que é o Backstage de 30/10/2026 (commit `ff22ef8`), com `/backstage-old` trocado por `/backstage-sports` nas rotas e nos links.
> **Revisado em:** 2026-11-30

Este arquivo é a fonte da verdade do comportamento da feature. Mudou uma regra no código, mude
aqui no mesmo commit. Achou divergência entre código e este arquivo, registre em **Em aberto**
em vez de escolher um lado em silêncio.

## O que é

Relatórios do evento: vendas por grupo, transações (três versões), acesso, borderô, transferências, comparativos, questionários e o relatório personalizado com IA.

## Dados

| Dado | De onde vem | Grava? |
| --- | --- | --- |
| Dados dos relatórios | `data/event.ts`, `data/questionarios.ts`, `data/export-fields*.ts` (mock) | não |
| Vendas do relatório personalizado | `@/reports/event-dataset` e `@/reports/semantic` (compartilhados) | não |
| Chave e modelo da OpenRouter | `data/relatorio-ia.ts` | no navegador (`openrouter_key`, `openrouter_model`) |

Nada vem de `@/plataforma`: a plataforma unificada é de 07/11/2026, depois desta cópia.

## Regras

- **REL-01** A tela é a de 30/10/2026 e não recebe as mudanças do Backstage atual. Mexer aqui só para manter o comportamento daquela data funcionando. _(BSP-01)_
- **REL-02** Os links e redirecionamentos internos levam a `/backstage-sports/...`, nunca ao Backstage atual. _(BSP-03)_
- **REL-03** A chave e o modelo da OpenRouter usam as mesmas chaves do navegador do Backstage atual (`openrouter_key`, `openrouter_model`): é configuração de quem usa, não estado da tela. _(exceção à BSP-02)_

## Em aberto

- Em 30/10 esta pasta não tinha `rules.md`: as regras de comportamento da época não foram escritas, e o código de `ff22ef8` é a referência.
- `pages/SocioDemografico.tsx` não tinha rota em 30/10 e continua sem rota.
