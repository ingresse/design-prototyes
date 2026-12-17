# Início (Backstage Sports): regras

> **Rotas:** nenhuma. `/backstage-sports` e o logo levam a Eventos (`/backstage-sports/eventos`), a página inicial de todo Backstage (BSP-10)
> **No menu:** nenhum. Os arquivos ficam como cópia do Início de 30/10, sem rota.
> **Versão em uso:** cópia de `src/produtos/backstage-old/home` em 02/12/2026, que é o Backstage de 30/10/2026 (commit `ff22ef8`), com `/backstage-old` trocado por `/backstage-sports` nas rotas e nos links.
> **Revisado em:** 2026-12-02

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

- **HOM-01** A tela é a de 30/10/2026 e não recebe as mudanças do Backstage atual. Mexer aqui só para manter o comportamento daquela data funcionando. _(BSP-01)_
- **HOM-02** Os links e redirecionamentos internos levam a `/backstage-sports/...`, nunca ao Backstage atual. _(BSP-03)_

## Em aberto

- Em 30/10 esta pasta não tinha `rules.md`: as regras de comportamento da época não foram escritas, e o código de `ff22ef8` é a referência.

