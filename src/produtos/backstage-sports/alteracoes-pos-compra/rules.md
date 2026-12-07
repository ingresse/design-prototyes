# Pedidos e alterações pós-compra (Backstage Sports): regras

> **Rotas:** `/backstage-sports/pedidos/:pedidoId/transferir`, `/backstage-sports/pedidos/:pedidoId/trocar`, `/backstage-sports/pedidos/:pedidoId/formulario`
> **No menu:** nenhum. A lista e o detalhe do pedido daqui saíram: Rail do produtor › Pedidos abre a Pedidos da troca de inscrição (`../pedidos/`, BSP-07), como no `dev`. Ficam só os três fluxos de alteração, pelo endereço.
> **Versão em uso:** cópia de `src/produtos/backstage-old/alteracoes-pos-compra` em 02/12/2026, que é o Backstage de 30/10/2026 (commit `ff22ef8`), com `/backstage-old` trocado por `/backstage-sports` nas rotas e nos links.
> **Revisado em:** 2026-12-02

Este arquivo é a fonte da verdade do comportamento da feature. Mudou uma regra no código, mude
aqui no mesmo commit. Achou divergência entre código e este arquivo, registre em **Em aberto**
em vez de escolher um lado em silêncio.

## O que é

Lista de pedidos do evento, detalhe do pedido e os três fluxos de alteração: transferir titularidade, trocar itens e editar o formulário.

## Dados

| Dado | De onde vem | Grava? |
| --- | --- | --- |
| Pedidos, itens, solicitações e rascunhos | `data/pos-compra-store.ts` (mock) | só em memória (some ao recarregar) |

Nada vem de `@/plataforma`: a plataforma unificada é de 07/11/2026, depois desta cópia.

## Regras

- **PPC-01** A tela é a de 30/10/2026 e não recebe as mudanças do Backstage atual. Mexer aqui só para manter o comportamento daquela data funcionando. _(BSP-01)_
- **PPC-02** Os links e redirecionamentos internos levam a `/backstage-sports/...`, nunca ao Backstage atual. _(BSP-03)_

## Em aberto

- `pages/Pedidos.tsx` e `pages/DetalhePedido.tsx` continuam na pasta, sem rota (BSP-07); os links deles para a lista e o detalhe levam à Pedidos da troca.
- Em 30/10 esta pasta não tinha `rules.md`: as regras de comportamento da época não foram escritas, e o código de `ff22ef8` é a referência.
- `REGRAS.md` e `MOBILE.md` desta pasta são os documentos da época e citam caminhos de `src/produtos/backstage/`; valem como registro histórico.
