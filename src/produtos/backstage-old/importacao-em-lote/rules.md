# Importação em lote: regras

> **Rotas:** `/backstage-old/importacao-em-lote` (Ingressos) e `/backstage-old/importacao-em-lote/importar`
> **No menu:** Backstage de 30/10 › evento Seleção Feminina em Campo › Itens › Ingressos
> **Versão em uso:** experimento v1
> **Revisado em:** 2026-11-30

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

O cenário do evento (sem ou com ingressos) fica no navegador, com a chave `backstage-old:importacao-em-lote:cenario`.

## Regras

### Entrada
- **IML-01** Ao abrir o experimento, o evento em contexto vira Seleção Feminina em Campo e o item Ingressos do menu aponta para cá. Ao sair, o evento anterior volta. _(components/ui-importacao.tsx)_
- **IML-02** A tela de Ingressos é a de 30/10 (sessões › grupos › ingressos › lotes), sem arrastar para reordenar nem duplicar. _(components/arvore-ingressos.tsx)_
- **IML-03** O estado vazio segue o padrão do Backstage (o do Gerenciamento de cotas): "Crie os ingressos e deixe" (itálico, cinza) / "o evento pronto para venda" (grande), legenda "Comece pelos grupos e depois crie os ingressos." (no Backstage, os grupos vêm antes dos ingressos) e dois botões um embaixo do outro, com a mesma largura: "Criar manualmente" (em cima: serve para qualquer evento, sem preparar arquivo) e "Criar por planilha", os dois secundários, com o mesmo peso. O mesmo verbo nos dois deixa o contraste só no "como". Com o evento vazio, o cabeçalho mostra só o título: não há o que filtrar, ajustar ou editar. _(pages/ingressos.tsx)_
- **IML-04** O verbo é "criar" do botão ao resultado: "Criar por planilha" (cabeçalho e vazio), "Criar ingressos por planilha" (título), "Revisar e criar" (etapa), "Criar ingressos" (botão da revisão), "Criando ingressos…", "Ingressos criados" e a marca "Criada agora". "Importar planilha" falava do meio (o arquivo), não do resultado; "lote" de "Importação em lote" se confunde com lote de ingresso. Textos definidos com o agente de writing.

### Fluxo
- **IML-10** O fluxo usa o mesmo wizard do Gerenciamento de cotas: cabeçalho fixo com voltar, título centralizado ("Criar ingressos por planilha") e a ação da etapa à direita; passos com círculo e linha pontilhada, "Planilha · Revisão"; conteúdo centralizado em 800 px. O voltar do cabeçalho volta uma etapa; na primeira, sai do fluxo. O evento vem do contexto (some o passo de colar o ID da ferramenta atual). _(pages/importar-planilha.tsx, components/ui-importacao.tsx)_
- **IML-11** Planilha: um cartão só, "Envie a planilha", com a área de envio (clicar em qualquer lugar dela abre a escolha do arquivo; arrastar também funciona) e "Baixar modelo" como botão secundário no canto superior direito do cartão. Sem cartões de explicação das abas: as instruções ficam na aba "Leia antes" do modelo.
- **IML-12** A conferência começa ao soltar ou escolher o arquivo ("Conferindo a planilha…"). Sem erro, o arquivo aparece com "Planilha sem erros" e o "Continuar" do cabeçalho é liberado; antes disso, fica desabilitado.
- **IML-13** Aceita só .xlsx de até 5 MB. Arquivo de outro tipo ou maior vira erro de arquivo, com o como corrigir (salvar como .xlsx; tirar abas de apoio).
- **IML-14** Com erro, nada avança: "A planilha tem N erros", "Nada foi criado no evento" e "Enviar planilha corrigida". Todos os erros aparecem de uma vez.
- **IML-15** Cada erro diz onde está (aba, linha, coluna e célula, quando existem), o que é, como corrigir e o que está escrito na planilha. Erros iguais em 3 linhas ou mais viram um item só ("Linhas 2, 3, 4 e 5").
- **IML-16** Aviso não bloqueia (ex.: data limite do lote depois da primeira sessão; grupo sem ingressos). Aparece na revisão, separado dos erros.
- **IML-17** Revisão: o arquivo, "O que será criado em {evento}" (sessões, grupos, ingressos e lotes, com a conta "2 grupos × 3 sessões"), os avisos, as sessões e os ingressos de cada grupo numa tabela com uma linha por lote (lote, valor, estoque e data limite). "Criar ingressos" fica no cabeçalho, no lugar do "Continuar".
- **IML-18** Importando: progresso por nível (Sessões › Grupos › Ingressos › Lotes) e "Fique nesta página até terminar".
- **IML-19** Falha no processamento: "Não foi possível criar os ingressos", "nada foi criado no evento", "Tentar de novo" e "Voltar para a revisão". Nada de código de erro técnico na tela.
- **IML-20** Sucesso: volta para Ingressos com o aviso "Ingressos criados" (o que foi criado e de qual arquivo) e as sessões novas marcadas com "Criada agora".

### Validações da planilha _(data/planilha.ts)_
- **IML-30** Abas Sessões, Grupos e Ingressos, sem diferenciar acento e maiúscula. Abas em inglês (sessions, groups, tickets) viram o erro "Essa planilha segue o modelo antigo".
- **IML-31** Colunas pelo nome. Coluna com nome parecido (ex.: "Setor" no lugar de "Grupo") vira "Coluna com nome diferente do modelo", com o nome esperado; coluna que não existe vira "Falta a coluna …".
- **IML-32** Sessões: uma linha por data, horários nas colunas Sessão 1, Sessão 2… Data em dd/mm/aaaa e horário em hh:mm (ou célula de data e hora do Excel). Sessão repetida na planilha ou já cadastrada no evento é erro.
- **IML-33** Grupos: um por linha, sem repetir. Cada grupo é criado em todas as sessões.
- **IML-34** Ingressos: só o nome do ingresso e o grupo (igual ao da aba Grupos), mais os lotes. A planilha não pede regras de venda (tipo, modalidade, atribuição, transferência, mínimo e máximo por pessoa): monta só a estrutura sessão › grupo › ingresso › lote. Mesmo nome no mesmo grupo é erro.
- **IML-35** Lotes: 4 colunas por lote, lado a lado, nesta ordem: "Lote N - Nome", "Estoque", "Valor" e "Data limite" (opcional). Lotes numerados em sequência. Lote com nome, estoque ou valor faltando é "Lote N incompleto". Todo ingresso precisa de pelo menos um lote.
- **IML-36** Estoque é quantidade: texto com R$ ou célula formatada como moeda vira "Estoque em formato de moeda". Valor aceita 80, 80,00 ou R$ 80,00.

### Reimportação
- **IML-40** Em evento com ingressos, a etapa de envio avisa antes: o que o evento tem hoje e que a importação só adiciona (nada é apagado ou alterado). A revisão repete que a estrutura entra junto com a existente.
- **IML-41** Sessão da planilha que já existe no evento bloqueia a importação ("Essa sessão já existe no evento"). Evita a duplicidade relatada nas entrevistas.

### Simulação (fora do fluxo da operação)
- **IML-50** Shift+D (fora de campos de texto) mostra o painel no canto inferior esquerdo: cenário do evento (sem ou com ingressos), planilhas de exemplo (enviar direto ou baixar) e "Falhar ao importar". _(components/painel-simulacao.tsx)_

## Hipóteses do experimento (confirmar com produto e engenharia)

- Tudo ou nada: com qualquer erro, nada é criado; uma falha no processamento também não deixa nada criado. A ferramenta de hoje cria parte e deixa o resto.
- Nova importação só adiciona. Atualizar, substituir ou excluir a estrutura existente pela planilha não está definido; sessão repetida bloqueia.
- Grupos e ingressos da planilha valem para todas as sessões (é o que a ferramenta de hoje parece fazer: 4 grupos × 9 sessões = 36 grupos).
- Nomes das abas e colunas em português e o formato dos lotes (4 colunas por lote).
- Regras de venda (tipo, modalidade, atribuição, transferência, limites por pessoa) ficam fora da planilha: a confirmar onde e quando são configuradas depois de criar.
- Limite de 5 MB e só .xlsx.
- Nome "Criar por planilha": quem já usa a ferramenta procura por "importar". Vale um aviso de lançamento e incluir "importar" na busca/ajuda.
- "Criar manualmente" precisa levar à criação de grupos (o primeiro passo de verdade). Se abrir "Editar grupos", o título de lá precisa falar em criar quando o evento ainda não tem grupos.
- Datas das sessões contra as datas do evento (a ferramenta de hoje bloqueia sessão fora do período do evento): não validado no experimento.
- Combos e venda vinculada na planilha, e ações em massa depois de importar, ficaram fora.

## Depende de / afeta

- **Depende de:** layout do Backstage de 30/10 (`../components/Backstage.tsx`, com `HrefsDoMenuProvider`) e da biblioteca `xlsx`, já instalada.
- **Afeta:** nada fora do experimento; sem o provider, o menu do Backstage antigo continua igual.
