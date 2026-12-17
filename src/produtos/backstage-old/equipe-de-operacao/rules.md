# Equipe de operação (v1) (Backstage antigo): regras

> **Rotas:** `/backstage-old/equipe-de-operacao`, `/backstage-old/equipe-de-operacao/criar`, `/backstage-old/equipe-de-operacao/:grupoId`, `/backstage-old/equipe-de-operacao/:grupoId/editar-itens`, `/backstage-old/equipe-de-operacao/:grupoId/editar-operadores`
> **No menu:** Menu do evento › Equipe de operação.
> **Versão em uso:** cópia congelada de `src/produtos/backstage/equipe-de-operacao` em 30/10/2026 (commit `ff22ef8`), com `/backstage` trocado por `/backstage-old` nas rotas e nos links. Voltou aqui em 30/11/2026.
> **Revisado em:** 2026-11-30

Este arquivo é a fonte da verdade do comportamento da feature. Mudou uma regra no código, mude
aqui no mesmo commit. Achou divergência entre código e este arquivo, registre em **Em aberto**
em vez de escolher um lado em silêncio.

## O que é

Grupos de operadores com limite de cortesias e permissões de emissão: criar grupo, ver o grupo e editar itens e operadores.

## Dados

| Dado | De onde vem | Grava? |
| --- | --- | --- |
| Grupos de operação | `data/equipe-store.tsx` (context, começa vazio) | só em memória (some ao recarregar) |
| Sessões, itens e membros | `data/equipe-data.ts` (mock) | não |

Nada vem de `@/plataforma`: a plataforma unificada é de 07/11/2026, depois desta cópia.

## Regras

- **EOP-01** A tela é a de 30/10/2026 e não recebe as mudanças do Backstage atual. Mexer aqui só para manter o comportamento daquela data funcionando. _(BKO-01)_
- **EOP-02** Os links e redirecionamentos internos levam a `/backstage-old/...`, nunca ao Backstage atual. _(BKO-03)_

## Em aberto

- Em 30/10 esta pasta não tinha `rules.md`: as regras de comportamento da época não foram escritas, e o código de `ff22ef8` é a referência.

