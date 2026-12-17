# Importação em lote: regras

> **Rotas:** `/backstage-sports/importacao-em-lote` (Ingressos) e `/backstage-sports/importacao-em-lote/importar`
> **No menu:** Backstage de 30/10 › evento Seleção Feminina em Campo › Itens › Ingressos
> **Versão em uso:** experimento v1
> **Cópia:** de `src/produtos/backstage-old/importacao-em-lote` em 02/12/2026, com `/backstage-old` trocado por `/backstage-sports` nas rotas e nos links e o prefixo `backstage-old:` trocado por `backstage-sports:` no navegador.
> **Revisado em:** 2026-12-02

## O que é

Experimento da ferramenta externa de importação em lote (batchticket.ingresse.com) dentro do Backstage.
A operação cria, a partir de uma planilha .xlsx, a estrutura de ingressos de um evento: sessões › grupos ›
ingressos › lotes. A referência funcional é o mapeamento no Figma (arquivo ⚽️ Futebol, página Importação em
lote, seção "Ferramenta de importação em lote fora do AWA") e a síntese das entrevistas com Operações de
Futebol, na mesma página.

## Dados

| Dado | De onde vem | Grava? |
| --- | --- | --- |
| Evento Seleção Feminina em Campo (ID 7311) | `data/estrutura.ts`: entra na lista de eventos só em memória, ao abrir o experimento | não |
| Estrutura de ingressos | `data/estrutura.ts`: vazia ou com 1 sessão já cadastrada (cenário do painel) | só em memória |
| Planilha modelo e exemplos | `data/planilha.ts`: arquivos .xlsx gerados no navegador (biblioteca `xlsx`) | não |
| Leitura e validação | `data/planilha.ts`: roda no navegador, com o arquivo enviado de verdade | não |

O cenário do evento (sem ou com ingressos) fica no navegador, com a chave `backstage-sports:importacao-em-lote:cenario`.

## Regras

### Entrada
- **IML-01** Ao abrir o experimento, o evento em contexto vira Seleção Feminina em Campo e o item Ingressos do menu aponta para cá. Ao sair, o evento anterior volta. _(components/ui-importacao.tsx)_
- **IML-05** A experiência segue o tema escolhido no Backstage (claro ou escuro), sem forçar nenhum. No escuro, o fundo da página é preto puro, como nas cotas; no claro, é o fundo do próprio layout. _(tema-importacao.css, components/ui-importacao.tsx)_
- **IML-02** A lista de Ingressos é a tela de 30/10 inteira (cópia de `src/produtos/backstage/ingressos/pages/Ingressos.tsx` em ff22ef8): sessões › grupos › ingressos › lotes, arrastar para reordenar grupos e ingressos com confirmação da nova ordem, duplicar ingresso para outros grupos e ligar/desligar a venda. A estrutura do experimento é convertida para ela em `data/tela-ingressos.ts`. _(components/lista-ingressos.tsx)_
- **IML-03** O estado vazio segue o padrão do Backstage (o do Gerenciamento de cotas): "Defina como seus ingressos" (itálico, cinza) / "poderão ser vendidos" (grande); não promete que o evento fica pronto para venda, porque pode haver outras configurações, legenda "Comece pelos grupos e depois crie os ingressos." (no Backstage, os grupos vêm antes dos ingressos) e dois botões lado a lado (um embaixo do outro no celular), com a mesma largura: "Criar manualmente" (em cima: serve para qualquer evento, sem preparar arquivo) e "Criar automaticamente", os dois secundários, com o mesmo peso. O mesmo verbo nos dois deixa o contraste só no "como". Com o evento vazio, o cabeçalho mostra só o título: não há o que filtrar, ajustar ou editar. _(pages/ingressos.tsx)_
- **IML-04** O verbo é "criar" do botão ao resultado: no vazio, "Criar manualmente" / "Criar automaticamente" (o par manual × automático); no cabeçalho também "Criar automaticamente" (mesmo termo nas duas entradas; completa o título de destino; "Criar por planilha" foi trocado); "Criar ingressos automaticamente" (título), "Revisar e criar" (etapa), "Criar ingressos" (botão da revisão), "Criando ingressos…" e "Ingressos criados". "Importar planilha" falava do meio (o arquivo), não do resultado; "lote" de "Importação em lote" se confunde com lote de ingresso. Textos definidos com o agente de writing.

### Fluxo
- **IML-10** Uma página só, sem wizard (referências no Mobbin: Pipedrive, Square, 7shifts, Remote): cabeçalho fixo com voltar, título "Criar ingressos automaticamente" e, à direita, "Baixar planilha modelo" e "Criar ingressos" (liberado só com a planilha sem erros). Envio, erros e o espelho da planilha ficam na mesma página, soltos (sem cartões), na largura toda do conteúdo. _(pages/importar-planilha.tsx)_
- **IML-11** Sem arquivo: "Envie uma planilha e crie sessões, grupos, ingressos e lotes de uma vez." e a área de envio na largura toda (clicar em qualquer lugar dela abre a escolha do arquivo). Com arquivo: a linha do arquivo com "Trocar arquivo".
- **IML-12** A conferência começa ao soltar ou escolher o arquivo ("Conferindo a planilha…"). Sem erro, o espelho aparece logo abaixo e "Criar ingressos" é liberado no cabeçalho.
- **IML-13** Aceita só .xlsx de até 5 MB. Arquivo de outro tipo ou maior vira erro de arquivo, com o como corrigir (salvar como .xlsx; tirar abas de apoio).
- **IML-14** Com erro, nada é criado. O cartão do arquivo vira o componente do erro: fundo preto e borda vermelha, "N pontos a corrigir", um único botão "Enviar planilha corrigida" (no lugar de "Trocar arquivo") e, dentro dele, "Nada foi criado no evento…" e os erros que não são de uma linha (arquivo, aba, cabeçalho), cada um na caixinha do alerta só com título e como corrigir: o texto já diz a aba, a coluna e o que está errado. O espelho em abas aparece embaixo: a aba com erro ganha um ponto vermelho (e abre primeiro), a linha ganha um traço fino à esquerda e o status "A corrigir" e, embaixo dela, a mesma caixinha com o motivo. Avisos seguem o mesmo desenho, em amarelo, com o status "A conferir" (não bloqueia). Aviso de estrutura (ex.: abas lidas pela ordem) fica no cartão do arquivo, como os erros, com a borda normal (o amarelo fica no ícone) e "Sem erros · N pontos a conferir".
- **IML-15** Cada erro diz onde está (aba, linha, coluna e célula, quando existem), o que é, como corrigir e o que está escrito na planilha. Erros iguais em 3 linhas ou mais viram um item só ("Linhas 2, 3, 4 e 5").
- **IML-16** Aviso não bloqueia (ex.: data limite do lote depois da primeira sessão; grupo sem ingressos). Aparece na revisão, separado dos erros.
- **IML-17** Espelho da planilha (as quantidades ficam só nas abas, sem pílulas de resumo): os avisos; e 4 abas na ordem da estrutura, como a ferramenta de hoje: Sessões → Grupos → Ingressos → Lotes, com a contagem em cada aba e uma tabela por aba na largura toda (linha da planilha, colunas e Status "OK" / "A conferir" / "A corrigir", só texto e cor (sem ícone); linha com aviso marcada e ponto na aba). Sessões: Sessão, Data e horário, Dia. Grupos: Grupo, Sessão, Entrada, Estoque, Acesso. Ingressos: Ingresso, Grupo, Tipo, Item (só se variar), Mín. e Máx. por pessoa, Taxa paga por, Transferência, Portador, Descrição. Lotes: Ingresso, Grupo, Lote, Valor, Estoque, Data limite. Colunas opcionais só aparecem se vierem preenchidas; se a tabela não couber, rola para o lado com o status fixo. _(components/espelho-em-abas.tsx)_
- **IML-18** Criando: modal com um carregamento só, como o Pix do Nubank (referências no Mobbin: Zopa, QuestMobile, Starling): anel que se completa por etapa (sem brilho girando), com o ícone da etapa no centro, e uma frase que troca no lugar ("Criando 3 sessões…" → "Criando 6 grupos…" → "Criando 12 ingressos…" → "Criando 24 lotes…"), apoio "Fique nesta página até terminar." e quatro pontinhos de progresso. No fim, o anel vira check, "Ingressos criados" / "Voltando para Ingressos…", e volta para Ingressos. Não fecha enquanto cria; o botão "Criar ingressos" fica em carregamento.
- **IML-19** Falha: o mesmo modal mostra "Não foi possível criar os ingressos" (nada foi criado; tentar de novo não duplica), com "Cancelar" (volta ao espelho) e "Tentar de novo". Nada de código de erro técnico na tela.
- **IML-20** Sucesso: volta para Ingressos já atualizada com o que foi criado, sem aviso e sem marca de "novo" (no cenário do evento vazio, tudo na tela é novo).

### Validações da planilha _(data/planilha.ts)_
- **IML-30** A planilha segue o formato que a operação já usa: abas Sessões, Grupos e Ingressos, nessa ordem. As abas são achadas pelo nome (sem acento, singular ou plural); se nenhum nome bater e houver 3 abas de dados, são lidas pela ordem, com o aviso "Abas lidas pela ordem". Abas em inglês (sessions, groups, tickets) viram o erro "Essa planilha segue o modelo antigo".
- **IML-31** Colunas obrigatórias: só as de estrutura. Colunas opcionais, lidas e mostradas na revisão sem validação: no ingresso, tipo, item vendido, quantidade mínima e máxima por usuário, pagamento de taxas, transferência, tipo do portador e descrição; no grupo, estoque, nome do acesso e tipo. Outras colunas são ignoradas. Coluna com nome parecido (ex.: "Setor" no lugar de "Nome do Grupo") vira "Coluna com nome diferente do modelo"; coluna obrigatória que falta vira "Falta a coluna …".
- **IML-32** Sessões: uma linha por data, horários nas colunas Sessão 1, Sessão 2… Data em dd/mm/aaaa e horário em hh:mm (ou célula de data e hora do Excel). Sessão repetida na planilha ou já cadastrada no evento é erro.
- **IML-33** Grupos: "Nome do grupo". "Sessão N - Arquibancada" põe o grupo só na sessão N (sessões numeradas linha por linha, da esquerda para a direita); sem esse começo, o grupo entra em todas as sessões. No evento, o grupo aparece sem o "Sessão N - ". Sessão N que não existe é erro.
- **IML-34** Ingressos: "Nome do Grupo" (igual ao da aba Grupos) e "Nome do Ingresso", mais os lotes. Mesmo nome no mesmo grupo é erro.
- **IML-35** Lotes: lado a lado na linha do ingresso, "Nome do lote · Estoque · Valor · Data limite (Opcional)", repetidos sem número (formato da operação); "Lote N - Campo" também é aceito. Lote com nome, estoque ou valor faltando é "Lote N incompleto"; coluna de lote faltando aparece uma vez só. Todo ingresso precisa de pelo menos um lote.
- **IML-36** Estoque é quantidade: texto com R$ ou célula formatada como moeda vira "Estoque em formato de moeda". Valor aceita 80, 80,00, R$ 80,00 e o ponto como decimal (37.5, R$ 0.00), como aparece nas planilhas da operação.
- **IML-37** Aba Lotes: os lotes de um ingresso ficam na mesma linha da planilha, então aparecem agrupados. Só o 1º lote mostra o número da linha, o ingresso e o grupo; os seguintes ficam embaixo, sem repetir, e o divisor só vem depois do último lote da linha. O status continua por lote ("Linha 2" não aparece duas vezes, uma OK e outra a corrigir). _(components/espelho-em-abas.tsx)_

### Reimportação
- **IML-40** Em evento com ingressos, a etapa de envio avisa antes: o que o evento tem hoje e que a importação só adiciona (nada é apagado ou alterado). A revisão repete que a estrutura entra junto com a existente.
- **IML-41** Sessão da planilha que já existe no evento bloqueia a importação ("Essa sessão já existe no evento"). Evita a duplicidade relatada nas entrevistas.

### Simulação (fora do fluxo da operação)
- **IML-50** Shift+D (fora de campos de texto) mostra o painel no canto inferior esquerdo: cenário do evento (sem ou com ingressos), planilhas de exemplo (enviar direto ou baixar) e "Falhar ao importar". _(components/painel-simulacao.tsx)_

## Hipóteses do experimento (confirmar com produto e engenharia)

- Tudo ou nada: com qualquer erro, nada é criado; uma falha no processamento também não deixa nada criado. A ferramenta de hoje cria parte e deixa o resto.
- Nova importação só adiciona. Atualizar, substituir ou excluir a estrutura existente pela planilha não está definido; sessão repetida bloqueia.
- Numeração do "Sessão N - " no nome do grupo: lida na ordem da aba Sessões (linha por linha, da esquerda para a direita). Com várias datas, "Sessão 2" pode ser entendido como a coluna Sessão 2 de cada data: confirmar com a operação.
- Testado com duas planilhas reais da operação (futebol: 3 sessões, 6 grupos, 12 ingressos, 24 lotes; tour: 1 sessão, 19 grupos, 133 ingressos).
- Nomes das abas e colunas em português e o formato dos lotes (4 colunas por lote).
- Campos opcionais (tipo, quantidade por pessoa, taxa, transferência, portador, descrição; estoque, acesso e tipo do grupo) aparecem na revisão, mas se serão aplicados aos ingressos e grupos é decisão de produto. Se não forem, a revisão precisa dizer ("aparecem só para conferência"). Confirmar também se o limite é por pessoa ou por compra.
- Limite de 5 MB e só .xlsx.
- Nome "Criar automaticamente": quem já usa a ferramenta procura por "importar". Vale um aviso de lançamento e incluir "importar" na busca/ajuda.
- "Criar manualmente" precisa levar à criação de grupos (o primeiro passo de verdade). Se abrir "Editar grupos", o título de lá precisa falar em criar quando o evento ainda não tem grupos.
- Datas das sessões contra as datas do evento (a ferramenta de hoje bloqueia sessão fora do período do evento): não validado no experimento.
- Combos e venda vinculada na planilha, e ações em massa depois de importar, ficaram fora.

## Depende de / afeta

- **Depende de:** layout do Backstage de 30/10 (`../components/Backstage.tsx`, com `HrefsDoMenuProvider`) e da biblioteca `xlsx`, já instalada.
- **Afeta:** nada fora do experimento; sem o provider, o menu do Backstage Sports continua igual.
