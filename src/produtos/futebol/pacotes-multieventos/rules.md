# Compra de pacotes multieventos: regras

> **Rotas:** `/futebol/pacotes` (sem id, abre o primeiro pacote multieventos publicado), `/futebol/pacotes/:multieventosId` (`?perfil=geral|ouro`, `?esgota=1`)
> **No menu:** Backstage › Pacotes › pacote multieventos › "Ver no site" (PMV-55)
> **Versão em uso:** única (`pacotes-multieventos/`)
> **Revisado em:** 2026-12-07

Este arquivo é a fonte da verdade do comportamento da feature. Mudou uma regra no código, mude
aqui no mesmo commit. Achou divergência entre código e este arquivo, registre em **Em aberto**
em vez de escolher um lado em silêncio.

## O que é

O torcedor escolhe um pacote, os jogos, os ingressos e a mesma cadeira em todos os jogos, e paga
numa compra só. Sai um ingresso por jogo na carteira. A configuração é feita no
Backstage (`backstage/pacotes-multieventos`, PMV-xx). Fica em futebol porque o checkout do
marketplace não tem mapa de cadeiras e imports entre produtos são proibidos.

## Dados

| Dado | De onde vem | Grava? |
| --- | --- | --- |
| Pacotes multieventos, pacotes, aberturas, jogos | `@/plataforma/pacotes-multieventos.ts` (ver PMV, seção Dados) | não |
| Compra (vendidos por lote, pacotes vendidos, cadeiras) | `registrarCompraDePacote`, no `localStorage` `plataforma:pacotes-multieventos:v1` | sim, no navegador |
| Perfil do torcedor e o que ele já tem | Barra do protótipo (`?perfil=`): ouro já tem ingresso de sócio no jogo e3; geral já comprou 1 pacote | não |

## Regras

- **PMC-01** Só aparecem os pacotes "À venda" (PMV-40) das aberturas vigentes que têm o perfil do torcedor (geral ou sócio) em alguma configuração; da abertura, valem os pacotes das configurações com esse perfil (PMV-52).
- **PMC-02** Sem abertura vigente para o perfil: "Volte na próxima abertura".
- **PMC-03** Passos: pacote › jogos › ingressos › cadeiras › resumo › pronto. Barra fixa embaixo com total e avançar.
- **PMC-04** Limite por CPF (PMV-16): atingido, o torcedor não compra mais ("Esse é o máximo por CPF neste evento").
- **PMC-05** O topo mostra o local, só quando todos os jogos são no mesmo local (PMV-13), e o público do torcedor.
- **PMC-10** Quantidade fixa (todos os jogos): os jogos vêm marcados e travados. O torcedor escolhe: marca entre o mínimo e o máximo efetivos (PMV-08). No máximo, desmarque um para trocar.
- **PMC-11** Jogo em que o sócio já tem ingresso de sócio fica bloqueado (limite de 1 por jogo).
- **PMC-12** O desconto mostrado acompanha a faixa da quantidade escolhida (PMV-09).
- **PMC-20** Ingressos: "o mesmo em todos os jogos" (setor e ingresso); se um jogo não tem esse ingresso, o torcedor escolhe outro só para ele. Ou jogo a jogo. Todos os jogos precisam de ingresso.
- **PMC-30** Cadeiras: um mapa por setor com lugar marcado. A cadeira só está livre se estiver livre em todos os jogos escolhidos. A1 a A4 são de sócio. Reserva de 10 minutos. No celular, o mapa rola para o lado dentro do cartão, com a dica "Arraste o mapa".
- **PMC-40** Resumo: acesso pelo ingresso de cada jogo na carteira (o pacote multieventos não exige face), pagamento (Pix ou cartão com parcelas), total e desconto. Não mostra valor por jogo (depende de validação jurídica). Preços sem centavos quando redondos; desconto escrito como "N% de desconto".
- **PMC-41** "Simular esgotar" (`?esgota=1`): na hora de pagar, um ingresso esgota; os outros jogos continuam reservados e o torcedor troca só aquele.
- **PMC-50** Pronto: um ingresso por jogo na carteira. A compra soma em vendidos, lote e cadeiras.

## Em aberto

- Pagamento e carteira são simulados.
- Perfil do torcedor vem da barra do protótipo, não de login.

## Fontes

- Protótipo v5: `~/PM-Esportes/prototipos/pacotes-multieventos-v5/` (vitrine.js).
