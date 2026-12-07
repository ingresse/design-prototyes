# Bilheteria online (Backstage antigo): regras

> **Rotas:** `/backstage-old/bilheteria`, `/backstage-old/bilheteria/vender`, `/backstage-old/bilheteria/ingresso-pdf`
> **No menu:** Menu do evento › Emissão de ingressos (ou Cortesias, conforme a variante) › Bilheteria online.
> **Versão em uso:** cópia congelada de `src/produtos/backstage/bilheteria` em 30/10/2026 (commit `ff22ef8`), com `/backstage` trocado por `/backstage-old` nas rotas e nos links. Voltou aqui em 30/11/2026.
> **Revisado em:** 2026-11-30

Este arquivo é a fonte da verdade do comportamento da feature. Mudou uma regra no código, mude
aqui no mesmo commit. Achou divergência entre código e este arquivo, registre em **Em aberto**
em vez de escolher um lado em silêncio.

## O que é

Pedidos feitos na bilheteria, venda de ingressos no balcão e o ingresso em PDF gerado na venda.

## Dados

| Dado | De onde vem | Grava? |
| --- | --- | --- |
| Catálogo e carrinho | `data/catalogo.ts`, `data/carrinho.ts` (mock) | não |
| Pedidos da bilheteria | `data/pedidos.ts` (mock) e `data/pedidos-store.ts` | vendas novas no navegador (`backstage-old:bilheteria-pedidos`) |

Nada vem de `@/plataforma`: a plataforma unificada é de 07/11/2026, depois desta cópia.

## Regras

- **BIL-01** A tela é a de 30/10/2026 e não recebe as mudanças do Backstage atual. Mexer aqui só para manter o comportamento daquela data funcionando. _(BKO-01)_
- **BIL-02** Os links e redirecionamentos internos levam a `/backstage-old/...`, nunca ao Backstage atual. _(BKO-03)_
- **BIL-03** As vendas feitas aqui ficam em `backstage-old:bilheteria-pedidos`, separadas das do Backstage atual. _(BKO-02)_

## Em aberto

- Em 30/10 esta pasta não tinha `rules.md`: as regras de comportamento da época não foram escritas, e o código de `ff22ef8` é a referência.

