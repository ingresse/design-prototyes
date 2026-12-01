# Início (Backstage antigo): regras

> **Rotas:** `/backstage-old`
> **No menu:** Logo da organização no topo do rail do produtor.
> **Versão em uso:** cópia congelada de `src/produtos/backstage/home` em 30/10/2026 (commit `ff22ef8`), com `/backstage` trocado por `/backstage-old` nas rotas e nos links. Voltou aqui em 30/11/2026.
> **Revisado em:** 2026-11-30

Este arquivo é a fonte da verdade do comportamento da feature. Mudou uma regra no código, mude
aqui no mesmo commit. Achou divergência entre código e este arquivo, registre em **Em aberto**
em vez de escolher um lado em silêncio.

## O que é

Página inicial da organização: "Seus eventos" em cards, com um chat ao lado para conversar sobre os eventos (o mesmo motor do Relatório personalizado).

## Dados

| Dado | De onde vem | Grava? |
| --- | --- | --- |
| Eventos da organização | `../eventos/data/eventos.ts` (mock) | não |
| Respostas do chat | `../relatorios/data/relatorio-ia.ts` e os componentes de `../relatorios/components/` | não |

Nada vem de `@/plataforma`: a plataforma unificada é de 07/11/2026, depois desta cópia.

## Regras

- **HOM-01** A tela é a de 30/10/2026 e não recebe as mudanças do Backstage atual. Mexer aqui só para manter o comportamento daquela data funcionando. _(BKO-01)_
- **HOM-02** Os links e redirecionamentos internos levam a `/backstage-old/...`, nunca ao Backstage atual. _(BKO-03)_

## Em aberto

- Em 30/10 esta pasta não tinha `rules.md`: as regras de comportamento da época não foram escritas, e o código de `ff22ef8` é a referência.

