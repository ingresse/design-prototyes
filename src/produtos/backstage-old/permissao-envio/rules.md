# Permissão de envio (Backstage antigo): regras

> **Rotas:** `/backstage-old/permissao-envio`, `/backstage-old/permissao-envio/nova`, `/backstage-old/permissao-envio/:id/editar`
> **No menu:** Layout Novo (topbar) › Permissão.
> **Versão em uso:** cópia congelada de `src/produtos/backstage/permissao-envio` em 30/10/2026 (commit `ff22ef8`), com `/backstage` trocado por `/backstage-old` nas rotas e nos links. Voltou aqui em 30/11/2026.
> **Revisado em:** 2026-11-30

Este arquivo é a fonte da verdade do comportamento da feature. Mudou uma regra no código, mude
aqui no mesmo commit. Achou divergência entre código e este arquivo, registre em **Em aberto**
em vez de escolher um lado em silêncio.

## O que é

Define quem pode emitir cortesias, de quais ingressos e com que limite, com criação e edição de permissão.

## Dados

| Dado | De onde vem | Grava? |
| --- | --- | --- |
| Permissões e itens | `data/permissoes.ts` (mock) | só em memória (some ao recarregar) |

Nada vem de `@/plataforma`: a plataforma unificada é de 07/11/2026, depois desta cópia.

## Regras

- **PEN-01** A tela é a de 30/10/2026 e não recebe as mudanças do Backstage atual. Mexer aqui só para manter o comportamento daquela data funcionando. _(BKO-01)_
- **PEN-02** Os links e redirecionamentos internos levam a `/backstage-old/...`, nunca ao Backstage atual. _(BKO-03)_

## Em aberto

- Em 30/10 esta pasta não tinha `rules.md`: as regras de comportamento da época não foram escritas, e o código de `ff22ef8` é a referência.

