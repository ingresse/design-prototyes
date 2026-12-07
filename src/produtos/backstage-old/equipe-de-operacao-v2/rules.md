# Equipe de operação v2 (Backstage antigo): regras

> **Rotas:** `/backstage-old/equipe-de-operacao/v2`, `/backstage-old/equipe-de-operacao/v2/criar`, `/backstage-old/equipe-de-operacao/v2/:grupoId`, `/backstage-old/equipe-de-operacao/v2/:grupoId/editar`
> **No menu:** Não tem entrada no menu; abre-se pelo endereço.
> **Versão em uso:** cópia congelada de `src/produtos/backstage/equipe-de-operacao-v2` em 30/10/2026 (commit `ff22ef8`), com `/backstage` trocado por `/backstage-old` nas rotas e nos links. Voltou aqui em 30/11/2026.
> **Revisado em:** 2026-11-30

Este arquivo é a fonte da verdade do comportamento da feature. Mudou uma regra no código, mude
aqui no mesmo commit. Achou divergência entre código e este arquivo, registre em **Em aberto**
em vez de escolher um lado em silêncio.

## O que é

Variação da Equipe de operação em que o grupo ganha permissões de cortesia, PDV e bilheteria, cada uma com sua cota.

## Dados

| Dado | De onde vem | Grava? |
| --- | --- | --- |
| Grupos de operação | `data/equipe-v2-store.tsx` (context) | só em memória (some ao recarregar) |
| Sessões, itens e membros | `data/equipe-data.ts` (mock) | não |

Nada vem de `@/plataforma`: a plataforma unificada é de 07/11/2026, depois desta cópia.

## Regras

- **EO2-01** A tela é a de 30/10/2026 e não recebe as mudanças do Backstage atual. Mexer aqui só para manter o comportamento daquela data funcionando. _(BKO-01)_
- **EO2-02** Os links e redirecionamentos internos levam a `/backstage-old/...`, nunca ao Backstage atual. _(BKO-03)_

## Em aberto

- Em 30/10 esta pasta não tinha `rules.md`: as regras de comportamento da época não foram escritas, e o código de `ff22ef8` é a referência.
- `PESQUISA-E-BOAS-PRATICAS.md` desta pasta é o documento da época.
