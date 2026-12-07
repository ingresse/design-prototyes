# Cortesias (Backstage Sports): regras

> **Rotas:** `/backstage-sports/cortesias`, `/backstage-sports/itens`, `/backstage-sports/destinatarios`, `/backstage-sports/verificacao`
> **No menu:** Menu do evento › Emissão de ingressos (ou Cortesias) › Cortesia.
> **Versão em uso:** cópia de `src/produtos/backstage-old/cortesias` em 02/12/2026, que é o Backstage de 30/10/2026 (commit `ff22ef8`), com `/backstage-old` trocado por `/backstage-sports` nas rotas e nos links.
> **Revisado em:** 2026-11-30

Este arquivo é a fonte da verdade do comportamento da feature. Mudou uma regra no código, mude
aqui no mesmo commit. Achou divergência entre código e este arquivo, registre em **Em aberto**
em vez de escolher um lado em silêncio.

## O que é

Relatório de cortesias enviadas e o fluxo de envio em três etapas: itens, destinatários e verificação final.

## Dados

| Dado | De onde vem | Grava? |
| --- | --- | --- |
| Envio em andamento e enviados | `data/cortesias-store.tsx` (context) | só em memória (some ao recarregar) |
| Itens, tipos e parceiros | `data/cortesia-items.ts`, `data/item-types.ts`, `data/parceiros.ts` (mock) | não |

Nada vem de `@/plataforma`: a plataforma unificada é de 07/11/2026, depois desta cópia.

## Regras

- **COR-01** A tela é a de 30/10/2026 e não recebe as mudanças do Backstage atual. Mexer aqui só para manter o comportamento daquela data funcionando. _(BSP-01)_
- **COR-02** Os links e redirecionamentos internos levam a `/backstage-sports/...`, nunca ao Backstage atual. _(BSP-03)_

## Em aberto

- Em 30/10 esta pasta não tinha `rules.md`: as regras de comportamento da época não foram escritas, e o código de `ff22ef8` é a referência.
- `pages/GruposParceiros.tsx` não tinha rota em 30/10 e continua sem rota; os links dela para `/backstage-sports/cortesias/emissores` não levam a lugar nenhum, como na época.
