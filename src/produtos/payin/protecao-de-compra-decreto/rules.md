# Proteção de compra - Decreto: regras

> **Rotas:** `/payin/protecao-de-compra-decreto`, `/payin/protecao-de-compra-decreto/checkout`
> **No menu:** Produtos › PayIn › Proteção de compra - Decreto
> **Versão em uso:** Teste A - Eventos com Atribuição (oferta na atribuição + escolha no checkout)
> **Revisado em:** 2026-12-01

Este arquivo é a fonte da verdade do comportamento da feature. Mudou uma regra no código, mude
aqui no mesmo commit. Achou divergência entre código e este arquivo, registre em **Em aberto**
em vez de escolher um lado em silêncio.

## O que é

Jornada de proteção de compra para eventos com atribuição de ingressos. A oferta aparece no topo da
atribuição e o comprador decide ao continuar: "Continuar com proteção" ou "Prefiro correr o risco".
Quem segue sem proteção encontra no checkout a pergunta "Quer proteger seu ingresso?", sem opção
pré-marcada, e o pagamento só é liberado depois da escolha. Funciona em web e celular.

São três fluxos do Figma em um protótipo só:

1. **Ingresso com proteção:** atribuição → carregamento → checkout com a proteção incluída.
2. **Ingresso sem proteção:** atribuição → carregamento → checkout com a escolha da proteção.
3. **Proteção no checkout:** sem escolha → "Seguir sem proteção adicional" (pagamento liberado) ou
   "Compra protegida" (proteção adicionada ao resumo, com a opção marcada).

## Dados

| Dado | De onde vem | Grava? |
| --- | --- | --- |
| Evento, ingressos e sessões | `data/evento.ts` (mock local) | não |
| Pedido (ingressos, atribuição e escolha da proteção) | `data/pedido-store.ts` (mock local) | só em memória |
| Situações cobertas | `data/coberturas.ts` (mock local) | não |

O evento é o dos frames do Figma (Réveillon Carneiros 2027, dois Night Pass). A proteção vale 1% dos
ingressos (R$ 150,00 para os dois) e as taxas são fixas (R$ 15,00 + R$ 20,00): valores de protótipo.

## Regras

### Atribuição
- **PCD-01** A atribuição abre com os dois ingressos, cada um marcado como "Meu ingresso". O comprador pode trocar para "Atribuir a outro usuário"; a troca só muda a marcação. _(pages/atribuicao.tsx, components/ingresso-card.tsx)_
- **PCD-02** O banner "Imprevistos acontecem. Proteja sua compra." fica acima de "Quem usará estes ingressos?" com o valor da proteção. No desktop tem o escudo verde e o valor à direita; no celular não tem ícone e o valor fica embaixo do texto. _(components/banner-protecao.tsx)_
- **PCD-03** "Conheça as coberturas!" abre o modal "O que a proteção cobre" (quatro grupos; duas colunas no desktop, uma no celular). Fecha no "X", em "Entendi", no Esc ou clicando fora, e não muda nenhuma escolha. _(components/modal-coberturas.tsx)_
- **PCD-04** O resumo traz os dois botões da decisão: "Continuar com proteção" (primário) e "Prefiro correr o risco". Não existe "Continuar" neutro: seguir adiante é escolher. _(components/resumo-atribuicao.tsx)_
- **PCD-05** No desktop o resumo é um card único na lateral, no formato do resumo em produção: itens em cima e, no rodapé, taxas (com "Ocultar/Ver detalhes"), total e os dois botões. No celular é uma folha fixa no rodapé com taxas, total e botões; ali as taxas abrem recolhidas ("Ver detalhes"), para a folha ocupar menos tela, e no desktop abrem expandidas; tocar em "Resumo da compra" abre a lista de itens. _(components/resumo-atribuicao.tsx)_
- **PCD-06** A lixeira do card e o "Remover" do resumo tiram o ingresso; "Remover itens" tira todos. Sem ingressos, o banner some, os botões ficam desativados e a página oferece "Adicionar os ingressos de novo". O valor da proteção acompanha os ingressos que sobraram. _(pages/atribuicao.tsx, data/pedido-store.ts)_
- **PCD-07** "Detalhes" expande lote, período e valor do ingresso. _(components/ingresso-card.tsx)_
- **PCD-08** Qualquer um dos dois botões mostra o carregamento "Preparando seu pagamento…" por 1,5s cobrindo a tela inteira antes de abrir o checkout. Nada atrás dele recebe clique. _(pages/atribuicao.tsx, components/carregando-pagamento.tsx)_

### Checkout
- **PCD-10** Quem veio de "Continuar com proteção" vê o pagamento liberado. Meio segundo depois de o checkout abrir, a linha "Proteção de compra" entra no resumo com a confirmação do PCD-21 (abre, pisca em verde e o total conta de R$ 15.035,00 até R$ 15.185,00). O bloco de escolha não aparece. _(pages/checkout.tsx, components/checkout-resumo.tsx)_
- **PCD-11** Quem veio de "Prefiro correr o risco" vê "Quer proteger seu ingresso?" com duas opções, nenhuma marcada: "Compra protegida por R$ X!" (borda escura e selo "Mais de 200 compradores ativaram") e "Seguir sem proteção adicional". _(components/escolha-protecao.tsx)_
- **PCD-12** Enquanto não há escolha, os meios de pagamento ficam bloqueados (50% de opacidade, sem clique) com o aviso "Escolha uma das opções de proteção acima para liberar o pagamento." _(components/checkout-metodos.tsx)_
- **PCD-13** "Seguir sem proteção adicional" marca a opção (cartão com fundo cinza e borda escura), tira a borda escura da outra, some com o aviso e libera o pagamento. _(components/escolha-protecao.tsx, pages/checkout.tsx)_
- **PCD-14** "Compra protegida" marca a opção e o bloco continua na tela com ela selecionada; a linha "Proteção de compra" entra no resumo e o total sobe. O pagamento fica liberado. _(components/escolha-protecao.tsx, components/checkout-resumo.tsx)_
- **PCD-15** O comprador troca de opção quando quiser: ir de "Compra protegida" para "Seguir sem proteção adicional" tira a linha do resumo e o valor do total, e o caminho inverso coloca de volta. Não há "Remover" no resumo nem como voltar ao estado sem escolha. _(components/escolha-protecao.tsx, components/checkout-resumo.tsx)_
- **PCD-16** "Ver as coberturas" abre o mesmo modal do PCD-03 e não marca a opção. Clicar em qualquer outro ponto do cartão marca. _(components/escolha-protecao.tsx)_
- **PCD-17** No desktop as duas opções ficam lado a lado; no celular, empilhadas. _(components/escolha-protecao.tsx)_
- **PCD-18** No celular o resumo do pedido abre inteiro, como no web, para a entrada da proteção (PCD-10, PCD-21) aparecer; o chevron recolhe para "2 Night Pass • Taxas" (mais "Proteção de compra" quando houver) e o total, e expande de novo. No desktop está sempre inteiro. _(components/checkout-resumo.tsx)_
- **PCD-19** Os meios de pagamento não abrem: o protótipo termina na escolha da proteção. _(components/checkout-metodos.tsx)_

### Animações
- **PCD-20** Enquanto não há escolha, a opção "Compra protegida" chama atenção em loop, seguindo a linha do tempo do Figma: o rádio pisca de forma contínua e suave (a marca de selecionado aparece e some aos poucos, 0,9s para aparecer e 0,9s para sumir, nas duas larguras), a borda escura engrossa de 2 para 2,8px e volta, e uma faixa de luz varre o selo verde. O ciclo da borda e do selo dura 1,5s no desktop e 2,6s no celular, onde a borda também ganha uma sombra em volta. Os três movimentos param assim que o comprador escolhe. _(components/protecao.css, components/escolha-protecao.tsx)_
- **PCD-21** Ao marcar uma opção, a marca do rádio aparece crescendo; a linha da proteção abre no resumo, pisca em verde e o total conta até o novo valor. _(components/protecao.css, components/checkout-resumo.tsx, pages/checkout.tsx)_
- **PCD-22** Com "reduzir movimento" ligado no sistema, nada pisca nem se move: tudo muda direto. _(components/protecao.css)_

### Estados
- **PCD-30** A jornada sempre começa na atribuição: checkout aberto direto (URL ou página recarregada) redireciona para lá. _(pages/checkout.tsx)_
- **PCD-31** Voltar do checkout para a atribuição zera a escolha da proteção. _(pages/atribuicao.tsx)_
- **PCD-32** O tempo restante da reserva conta a partir de 09m15s e para em zero, sem expirar a compra. _(components/checkout-topo.tsx)_
- **PCD-34** A cor principal é o preto, com a mesma escala monocromática do Backstage (`html.tema-backstage`), ligada só enquanto estas páginas estão abertas (`utils/use-tema-neutro.ts`): botões primários, rádios marcados e bordas de seleção usam `bg-brand-solid`; a opção marcada ganha o fundo cinza `bg-brand-primary`; os rádios são o `RadioButtonBase` do design system. Ficam fora disso o selo e a confirmação em verde e a lixeira em vermelho (ação destrutiva). _(todos os componentes)_
- **PCD-35** Enquanto estas páginas estão abertas, o documento se declara em pt-BR e sem tradução automática, para o tradutor do navegador não reescrever os textos (o `index.html` do repositório declara inglês). _(utils/use-tema-neutro.ts)_
- **PCD-36** Um controle flutuante no canto inferior direito alterna entre "Web" e "Mobile" (e volta para o menu do PayIn). No Mobile a jornada roda dentro de uma moldura de celular de 390 × 844, com o comportamento real de celular. A escolha vale para as duas páginas e sobrevive à navegação; `?vista=mobile` ou `?vista=desktop` no link escolhe a vista. O controle não aparece em celular de verdade. Trocar de vista recomeça a jornada na atribuição, porque o pedido fica só na memória de cada vista; no Mobile o endereço do navegador continua o da atribuição enquanto a jornada avança dentro da moldura. _(components/vista-prototipo.tsx)_
- **PCD-33** As páginas ficam sempre em tema claro. _(utils/use-force-light-theme.ts)_

## Depende de / afeta

- **Depende de:** nada da plataforma unificada.
- **Afeta:** nenhuma outra tela. Os testes anteriores seguem em `payin/teste-ab-protecao-de-compra`, `payin/teste-b-protecao-de-compra` e `payin/teste-c-protecao-de-compra`.

## Em aberto

- Os frames de celular do checkout (`10355:27201`, `10360:31016`) mostram o resumo recolhido ao abrir; a pedido (2026-12-01) ele abre inteiro (PCD-18).
- O frame de celular da atribuição (`10352:20892`) mostra as taxas expandidas na folha do rodapé; a pedido (2026-12-01) elas abrem recolhidas, porque a folha cobria quase toda a tela.
- O Figma desenha esta jornada com o vermelho Ingresse (botões, links, borda e rádio da opção, etapa "Pagamento", "Suporte"). A pedido (2026-12-01) o protótipo usa preto e cinza (PCD-34). Falta decidir se o Figma acompanha.
- A entrada animada da proteção para quem aceitou na atribuição (PCD-10) não está no Figma: lá o checkout já abre com a linha.
- No Figma a marca do rádio fica cheia por ~1s e some encolhendo, voltando de uma vez. A pedido (2026-12-01) o protótipo faz um piscar suave e contínuo (PCD-20). Falta levar para o Figma.
- O Figma (`10352:20597`) desenha o resumo da atribuição em dois cards e com o total em cinza; a pedido (2026-12-01) o protótipo usa um card único como em produção, com o total em negrito. Falta levar para o Figma.
- No Figma (`10363:33873`), ao escolher "Compra protegida" o bloco de escolha some e o resumo ganha "Proteção de compra • Remover". A pedido (2026-12-01) o bloco fica na tela com a opção marcada e o "Remover" saiu (PCD-14, PCD-15). Falta levar para o Figma.
- Quem aceita a proteção na atribuição não vê os rádios no checkout e não tem como tirá-la ali (frame `10355:27095`); só voltando à atribuição. Confirmar se esse caso também deve mostrar os rádios com "Compra protegida" marcada.
- "Prefiro correr o risco" na atribuição não vale como recusa: o checkout pergunta de novo. Segue o frame `10360:30910`; confirmar se o decreto pede as duas confirmações.
- Na atribuição do Figma o "Total" mostra R$ 15.150,00 (ingressos + proteção, sem taxas) antes de qualquer escolha. O protótipo mostra ingressos + taxas (R$ 15.035,00), o mesmo total do checkout sem proteção.
- Na atribuição o Figma chama os R$ 35,00 de "Taxa de serviço"; no checkout eles viram R$ 15,00 de serviço + R$ 20,00 de processamento. O protótipo repete cada tela como está.
- No frame web `10360:30910` a opção diz "Compra protegida por R$ 24,00!"; no celular e no resto do fluxo o valor é R$ 150,00. O protótipo usa o valor do pedido.
- O frame "01 Checkout — Com proteção selecionada" (`10622:19205`) mostra "Seguir sem proteção adicional" marcada. O protótipo trata como o estado sem proteção (PCD-13).
- Os frames "Com proteção" e "Sem proteção" da atribuição são iguais; a diferença é só o botão escolhido.
- O conteúdo de "Detalhes" (PCD-07), o estado sem ingressos (PCD-06) e a lista de itens na folha do celular não estão no Figma.
- "Atribuir a outro usuário" não abre campos para informar a pessoa: o Figma não traz esse estado.
- No Figma, o rádio que pisca ("Marca selecionada (anim)", `10784:42742`) só existe no frame web; o frame de celular anima só a borda e o selo. O protótipo pisca o rádio nas duas larguras.
- A borda que engrossa (PCD-20) é feita com um anel por fora do cartão, para o texto não se mexer; no Figma é a própria borda que cresce.
- A confirmação em verde no resumo veio do Teste C e não está neste fluxo do Figma.
- No celular, o Figma centraliza as etapas e coloca "Suporte" e idioma nas pontas; o protótipo herdou o cabeçalho do Teste C (alinhado à esquerda).
- Ícones (escudo, lixeira, info, chevrons, coberturas) vêm de `@untitledui/icons`, não dos SVGs exportados do Figma. No frame de celular o grupo Saúde usa um check em círculo; o protótipo usa o mesmo ícone do web.
- Os casos cobertos e o texto "Mais de 200 compradores ativaram" vêm do Figma e precisam de validação do jurídico.
- A capa do evento no checkout é o placeholder verde do Figma.

## Fontes

- Figma: Checkout AWA, seção "Teste A - Eventos com Atribuição" (`10352:17246`): atribuição (`10352:20445`, `10352:20748`), coberturas (`10355:25901`, `10360:30172`), carregamento (`10355:26455`, `10355:26784`), checkout com proteção (`10355:27095`, `10355:27201`), escolha da proteção (`10360:30910`, `10360:31016`), sem proteção selecionada (`10622:19205`, `10622:19357`) e proteção adicionada (`10363:33873`, `10363:34405`)
