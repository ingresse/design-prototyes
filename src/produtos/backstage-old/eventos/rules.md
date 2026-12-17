# Eventos (Backstage antigo): regras

> **Rotas:** `/backstage-old/eventos` (página inicial; `/backstage-old` redireciona para cá), `/backstage-old/evento/visao-geral`, `/backstage-old/informacoes-evento`
> **No menu:** Rail do produtor › Eventos; ao abrir um evento, Visão geral; menu do evento › Informações do evento.
> **Versão em uso:** cópia congelada de `src/produtos/backstage/eventos` em 30/10/2026 (commit `ff22ef8`), com `/backstage` trocado por `/backstage-old` nas rotas e nos links. Voltou aqui em 30/11/2026.
> **Revisado em:** 2026-12-02

Este arquivo é a fonte da verdade do comportamento da feature. Mudou uma regra no código, mude
aqui no mesmo commit. Achou divergência entre código e este arquivo, registre em **Em aberto**
em vez de escolher um lado em silêncio.

## O que é

Lista de eventos da organização, painel de visão geral do evento (faturamento, meta, capacidade por sessão, marcos) e informações do evento. O evento aberto e o seu status alimentam o layout inteiro.

## Dados

| Dado | De onde vem | Grava? |
| --- | --- | --- |
| Eventos e status | `data/eventos.ts` (mock) | evento aberto e status no navegador (`backstage-old:evento-atual`, `backstage-old:evento-status:<id>`) |
| Vendas e resumos | `data/vendas.ts` (mock) | não |
| Marcos do evento | `data/marcos.ts` (mock) | no navegador (`backstage-old:marcos`) |

Nada vem de `@/plataforma`: a plataforma unificada é de 07/11/2026, depois desta cópia.

## Regras

- **EVT-01** A tela é a de 30/10/2026 e não recebe as mudanças do Backstage atual. Mexer aqui só para manter o comportamento daquela data funcionando. _(BKO-01)_
- **EVT-02** Os links e redirecionamentos internos levam a `/backstage-old/...`, nunca ao Backstage atual. _(BKO-03)_
- **EVT-03** O evento aberto, o status e os marcos ficam em chaves com prefixo `backstage-old:`, separadas das do Backstage atual. _(BKO-02)_
- **EVT-04** Eventos é a página inicial: `/backstage-old` e o logo do rail levam aqui (BKO-07). _(../components/backstage-old-rotas.tsx, ../components/Backstage.tsx)_

## Em aberto

- Em 30/10 esta pasta não tinha `rules.md`: as regras de comportamento da época não foram escritas, e o código de `ff22ef8` é a referência.

