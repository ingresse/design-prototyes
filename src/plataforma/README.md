# Plataforma: o gêmeo da Ingresse para protótipo

Um banco só e um modelo só para os produtos que fazem parte da mesma jornada:

```
Backstage (cria evento, ingressos, publica)
   └─► Site (lista os publicados)  ─┐
   └─► Link de compra /e/<slug>  ───┴─► Seleção e atribuição ─► Checkout ─► Carteira web e app
```

## Onde fica cada coisa

| Arquivo | O quê |
| --- | --- |
| `modelo.ts` | Tipos: `Evento` (com sessões > grupos > ingressos > lotes), `Pedido`, `IngressoEmitido`, `Usuario`, `HistoricoVendas` |
| `regras.ts` | Regras puras: lote atual, vendidos por lote, preço mínimo, quem vende no link, quem aparece no site |
| `acoes.ts` | Ações que gravam: criar evento, salvar catálogo, mudar status, criar, pagar e cancelar pedido, cancelar ingresso, emitir cortesias, transferir |
| `pacotes-multieventos.ts` | Pacotes multieventos (futebol): jogos mockados com os tipos da plataforma, pacotes, aberturas, situações, descontos e compra, gravados no `localStorage` (`plataforma:pacotes-multieventos:v1`). Regras em `produtos/backstage/pacotes-multieventos/rules.md` |
| `vendidos.ts` | `useVendidos()`: vendidos por lote de todo o banco (emitidos + histórico). Use sempre este, para todo produto contar o mesmo estoque |
| `sessao.ts` | Quem está logado como comprador neste navegador (o e-mail é a chave da carteira) |
| `carteira.ts` | Ingressos de quem está logado, agrupados por evento (base das duas carteiras) |
| `categorias.ts` | Categorias e tags de evento: as 10 categorias do mapa do Grupo (`categorias-catalogo.ts`, coleção `categorias` pela seed), tags por embedding (Hugging Face, no navegador) com citação no texto, e leitura do banner pelo Claude local (`ia-local/plugin.ts`), desligada desde 28/12/2026 sem `VITE_IA_DO_CADASTRO=claude` (`IA_DO_CADASTRO`, EVT-243 de eventos). Coleções `categorias` e `criacoes` |
| `db/index.ts` | Cliente do banco: `useColecao`, `useDoc`, `salvar`, `resetarBanco` |
| `db/seed.ts` | Mundo inicial: eventos do Backstage e do novo site, cada um com catálogo gerado, e o histórico de vendas dos eventos publicados do Backstage |
| `db/eventos-ingresse.ts` | 18 eventos reais do ingresse.com (raspagem leve de 24/11/2026: nome, capa, local, datas, descrição) com ingressos, lotes e vendas do protótipo, cada um com um tipo de data e uma condição de compra diferente |
| `db/pedidos-exemplo.ts` | Compras de exemplo da pessoa do novo site (Pessoa Exemplo, pessoa@exemplo.com): pagos, aguardando pagamento, cancelado e um ingresso transferido. Alimentam Minhas compras e as carteiras |
| `../../scripts/seed-do-novo-site.mjs` | `npm run seed:site`: gera `public/novo-site/_api/seed-backstage.json`, que o novo site usa para completar o banco do navegador. Rode depois de mudar a seed |
| `../../api/db.ts` | API na Vercel, no Supabase das outras APIs (tabelas `plataforma_documentos` e `plataforma_meta`) |

## Compartilhado ou local

- **Na Vercel**, o banco é **compartilhado**: todo mundo que abre o protótipo vê o mesmo mundo.
  Um evento criado no notebook aparece no site aberto no celular.
- **No `npm run dev`**, as funções de `api/` não rodam, então o banco vive no `localStorage` do
  navegador (modo local), com o mesmo comportamento. Para testar o compartilhado na máquina, use
  `vercel dev` com `SUPABASE_URL` e `SUPABASE_SECRET_KEY`.
- A tela atualiza na hora; outros aparelhos recebem a mudança ao focar a janela ou a cada 8 s.

## Histórico de vendas

A coleção `historico` dá aos eventos da seed um passado de vendas sem gravar milhares de pedidos:
vendidos por lote (entram no estoque), divisão por canal, pagamentos e a série diária. A série
termina sempre ontem, para o protótipo não envelhecer. Métricas e relatórios do Backstage somam
histórico e pedidos pagos. Têm histórico 6704, 2871, 3390, 5518 e, desde a seed 2026-11-23.1, o
INCEPTION (4102), que também passou a ser publicado. Banco já gravado ganha o histórico novo ao trocar
de versão (a seed completa o que falta), e o INCEPTION, se ainda estiver em rascunho, passa a publicado (`PUBLICADOS_PELA_SEED`, só no banco local; um status escolhido depois é respeitado).

## Organizações

A coleção `organizacoes` (id, nome, sigla) guarda as contas das produtoras. Cada evento aponta
para uma em `organizacaoId`; `produtora` continua com o nome, para vitrine e listagens. Eventos
gravados antes da coleção não têm o campo: use sempre `organizacaoDoEvento(evento)`, que cai no
id derivado do nome (`idDaOrganizacao`). O Backstage filtra tudo pela organização em contexto
(`src/produtos/backstage/organizacoes/rules.md`); site, checkout e carteiras mostram todas.

## Canais

`site`, `link` e `app` (compra do público), `bilheteria` (venda pelo Backstage; método `saldo`
quando a produtora paga só a taxa) e `cortesia` (sem cobrança, método `cortesia`).

## Regras para quem mexe

- **Produto lê e grava pela plataforma**, nunca monta documento do banco na mão. Precisa de algo
  novo? Crie a ação em `acoes.ts`.
- **Cada produto tem um adaptador** (`data/plataforma.ts` dentro do projeto) que converte o modelo
  da plataforma para os tipos da tela. Assim a tela não muda quando o modelo cresce.
- **Mudou a seed?** Suba `SEED_VERSAO`. O servidor só grava documentos que ainda não existem:
  nada criado por alguém é sobrescrito.
- **Dado fictício sempre.** O banco é aberto (sem login de verdade). Nunca grave nome, e-mail ou
  documento de cliente real.
- **Resetar o mundo** (`resetarBanco()`, também em `window.__banco` no console) apaga o que todo
  mundo criou no modo compartilhado. Avise o time antes.

## O que já está ligado

| Produto | Lê | Grava |
| --- | --- | --- |
| Backstage › Eventos e Visão geral | lista, evento em contexto, métricas (histórico + pedidos) | criar evento, status |
| Backstage › Ingressos | catálogo do evento, emissões | criar ingresso, ordem, ativar, copiar |
| Backstage › Informações do evento | link de compra | — |
| Backstage › Bilheteria | catálogo e lote atual; pedidos do canal bilheteria | pedido (link ou só a taxa) com tipo, emissor e reenvios (`Pedido.bilheteria`), cancelamento |
| Backstage › Cortesias | catálogo e lote atual | pedido por destinatário, cancelamento |
| Backstage › Pedidos | pedidos pagos, ingressos, usuários | transferência de titularidade |
| Backstage › Relatórios › Vendas e Borderô | histórico + pedidos pagos | — |
| Backstage › Marketing › Passkey | Passkeys e catálogo do evento | Passkeys (`Evento.passkeys`) e vínculos em `chaves` de ingresso, lote, combo e produto |
| Backstage › Membros | membros, grupos e cargos da organização (exemplos por organização enquanto ela não grava) | membros, grupos e cargos, no documento da organização |
| Novo site (`public/novo-site`, cópia estática; `ponte-backstage.js`) | eventos publicados no catálogo da home e da busca, nas categorias e na página do evento (`Evento.dc.html?ev=<id>`), com a compra indo para `/comprar/<id>` | — |
| Novo site › área logada (`Compras`, `Conta`, `Dependentes`, `Pagamentos`, `Dispositivos`, `Seguranca`, `Facial`.dc.html; `conta.js`, `scripts/paginas-da-conta.py`) | pedidos e ingressos de quem está logado (`plataforma:sessao:v1` ou a conta do site) | reembolso, dados, cartões, dispositivos, senha e facial só no navegador (`conta:*`) |
| Seleção e atribuição (`/comprar/:id`, `/e/:slug`) | catálogo e lote atual | pedido |
| Checkout (melhorias de compra) | pedido | pagamento (Pix simulado e cartão), emissão |
| Carteira web e carteira do app | ingressos do e-mail logado | — |

Os demais protótipos continuam com os próprios mocks até alguém ligá-los aqui.
