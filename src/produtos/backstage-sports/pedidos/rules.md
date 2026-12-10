# Pedidos e troca de inscrição (Backstage Sports): regras

> **Rotas:** `/backstage-sports/pedidos`, `/backstage-sports/pedidos/:id`, `/backstage-sports/pedidos/:id/revisar`, `/backstage-sports/pedidos/relatorios/transacoes`, `/backstage-sports/pedidos/relatorios/bordero`, `/backstage-sports/pedidos/emails`, `/backstage-sports/evento/editar` e, fora do Backstage, `/troca-sports/link/:id` (link de pagamento)
> **No menu:** Rail do produtor › Pedidos (BSP-07); menu do evento › Informações do evento abre Editar evento (BSP-08). Relatórios e e-mails da troca abrem pelos controles do protótipo
> **Versão em uso:** cópia de `src/produtos/backstage/pedidos` no branch `dev` (`39d792c`, 24/11/2026) em 02/12/2026, com `/backstage` trocado por `/backstage-sports` e `/troca/link` trocado por `/troca-sports/link`
> **Revisado em:** 2026-12-02

Este arquivo é a fonte da verdade do comportamento da feature. Mudou uma regra no código, mude
aqui no mesmo commit. Achou divergência entre código e este arquivo, registre em **Em aberto**
em vez de escolher um lado em silêncio.

## O que é

Pedidos da organização com a troca de inscrição pós-compra (épico TS-1812): quem atende ou administra
o evento troca a inscrição de um pedido por outra modalidade ou lote, o comprador paga a diferença por
um link e o pedido registra o resultado. Inclui o caminho até a configuração da troca no evento, os
relatórios e os e-mails que mudam com ela.

## Dados

| Dado | De onde vem | Grava? |
| --- | --- | --- |
| Evento, perfis, pedidos, modalidades, lotes, atletas e solicitações de troca | `data/troca-store.ts` (mock da spec, Confluence 575995905) | no navegador, chave `backstage-sports:troca-de-inscricao.v5` (BSP-02) |

A Pedidos e o link de pagamento leem a mesma chave: o link aberto em outra aba muda o pedido.

## Regras

### Comportamento
- **PTI-01** A lista mostra os pedidos da organização; o protótipo tem um modo de 2.400 pedidos de várias organizações para avaliar volume. _(pages/pedidos.tsx)_
- **PTI-02** O detalhe do pedido permite trocar cada inscrição; a troca é escolhida num modal que mostra cada opção com o preço do último lote com a taxa e quanto será cobrado, e as indisponíveis no fim, com o motivo. _(pages/pedido.tsx, components/modal-trocar-inscricao.tsx)_
- **PTI-03** Revisar alterações mostra de→para por item e gera um único link de pagamento para todas as trocas do pedido. _(pages/revisar-alteracoes.tsx)_
- **PTI-04** Valor cobrado = diferença da inscrição + diferença da taxa de serviço (10%). No MVP não há taxa de troca e o destino nunca custa menos que o valor pago (RN-23). _(data/troca-store.ts, `calc`)_
- **PTI-05** O link vale 24 horas, limitado à última sessão do evento. Ao abrir, valida o estoque de novo e reserva a vaga por 15 minutos. _(pages/link-pagamento.tsx, data/troca-store.ts)_
- **PTI-06** Editar evento é a réplica da tela de produção; só Configurações avançadas muda: "Permitir troca de setor" vira "Permitir trocas pós-compra", com período (TS-1816). _(pages/editar-evento.tsx, components/configuracoes-avancadas.tsx)_
- **PTI-07** Transações e Borderô são as telas de relatório existentes só com o que muda na troca (TS-1818). _(pages/relatorios-troca.tsx)_
- **PTI-08** E-mails mostra a prévia dos 6 e-mails da troca, no padrão da Ticket Sports (tema claro, cores fixas, porque o cliente de e-mail não tem o tema do Backstage). _(pages/emails.tsx)_

### Validações
- **PTI-20** O destino é validado em cada atleta inscrito, com a configuração vigente (RN-11): atleta já inscrito na sessão (V-14), idade mínima (V-12), lista de CPFs (V-13) e reconhecimento facial (V-15). _(data/troca-store.ts, `elegib`)_
- **PTI-21** Destinos possíveis: ativos, com o mesmo número de inscrições e no último lote (RN-06 a RN-10). _(data/troca-store.ts, `opcoes`)_

### Estados
- **PTI-40** Só pedido pago, da organização do evento, que não seja cortesia, com perfil que pode trocar e evento não encerrado é editável. _(data/troca-store.ts, `editavel`)_
- **PTI-41** Troca do pedido: aguardando (solicitação aberta), não concluída (a última falhou: expirada, cancelada ou reprovada), concluída ou sem troca. _(data/troca-store.ts, `trocaDoPed`)_

### Permissões
- **PTI-60** Quatro perfis no protótipo: Admin Ingresse e Atendimento (globais, trocam), Admin da organização (troca e configura) e Financeiro (não troca). Só Admin Ingresse e Admin da organização abrem Configurações avançadas. _(data/troca-store.ts, `PERFIS`)_

## Depende de / afeta

- **Depende de:** layout do Backstage Sports (`../components/Backstage.tsx`).
- **Afeta:** a troca pela carteira (`../../carteira-web/troca-de-inscricao/`, TS-1819). As duas cópias do `troca-store.ts` usam a mesma chave de storage (`backstage-sports:troca-de-inscricao.v5`): o que muda no Backstage aparece na carteira e vice-versa. Ao mudar uma regra, mude nas duas. O atalho Carteira dos controles do protótipo leva a `/carteira-web/inscricoes`.

## Em aberto

- No `dev` esta pasta não tinha `rules.md`; este foi escrito na cópia, a partir do código, e precisa de revisão de quem desenhou a troca.
- O campo `repro` de `PERFIS` não é usado por nenhuma tela.
- Os controles do protótipo e partes das telas usam `text-xs` (12 px), como no `dev`.
- Os fluxos antigos de transferir, trocar e formulário (`../alteracoes-pos-compra/`) voltam para `/backstage-sports/pedidos/:id`, que agora é o detalhe da troca e usa outro mock, como no `dev`.

## Fontes

- Spec da troca de inscrição: Confluence 575995905. Jira: TS-1812, TS-1816, TS-1818.
