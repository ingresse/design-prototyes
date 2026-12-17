# Eventos (Backstage Sports): regras

> **Rotas:** `/backstage-sports/eventos` (página inicial; `/backstage-sports` redireciona para cá), `/backstage-sports/evento/visao-geral`, `/backstage-sports/informacoes-evento`
> **No menu:** Rail do produtor › Eventos; ao abrir um evento, Visão geral. Menu do evento › Informações do evento abre Editar evento (`../pedidos/`, BSP-08); a tela daqui abre pelos links de Eventos.
> **Versão em uso:** cópia de `src/produtos/backstage-old/eventos` em 02/12/2026, que é o Backstage de 30/10/2026 (commit `ff22ef8`), com `/backstage-old` trocado por `/backstage-sports` nas rotas e nos links.
> **Revisado em:** 2026-12-02

Este arquivo é a fonte da verdade do comportamento da feature. Mudou uma regra no código, mude
aqui no mesmo commit. Achou divergência entre código e este arquivo, registre em **Em aberto**
em vez de escolher um lado em silêncio.

## O que é

Lista de eventos da organização, painel de visão geral do evento (faturamento, meta, capacidade por sessão, marcos) e informações do evento. O evento aberto e o seu status alimentam o layout inteiro.

## Dados

| Dado | De onde vem | Grava? |
| --- | --- | --- |
| Eventos e status | `data/eventos.ts` (mock) | evento aberto e status no navegador (`backstage-sports:evento-atual`, `backstage-sports:evento-status:<id>`) |
| Vendas e resumos | `data/vendas.ts` (mock) | não |
| Marcos do evento | `data/marcos.ts` (mock) | no navegador (`backstage-sports:marcos`) |

Nada vem de `@/plataforma`: a plataforma unificada é de 07/11/2026, depois desta cópia.

## Regras

- **EVT-01** A tela é a de 30/10/2026 e não recebe as mudanças do Backstage atual. Mexer aqui só para manter o comportamento daquela data funcionando. _(BSP-01)_
- **EVT-02** Os links e redirecionamentos internos levam a `/backstage-sports/...`, nunca ao Backstage atual. _(BSP-03)_
- **EVT-03** O evento aberto, o status e os marcos ficam em chaves com prefixo `backstage-sports:`, separadas das do Backstage atual. _(BSP-02)_
- **EVT-04** Criar evento abre o início da criação de evento esportivo (`/backstage-sports/sports/criar-evento`, SCE-347), não o modal de 30/10 (`components/CriarEventoModal.tsx`, que fica sem uso). _(pages/Eventos.tsx)_
- **EVT-05** Eventos é a página inicial: `/backstage-sports` e o logo do rail levam aqui (BSP-10). _(../components/backstage-sports-rotas.tsx, ../components/Backstage.tsx)_

## Em aberto

- Em 30/10 esta pasta não tinha `rules.md`: as regras de comportamento da época não foram escritas, e o código de `ff22ef8` é a referência.

