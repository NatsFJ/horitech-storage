# Guia para aprender com o Horitech Storage

Use a [instalação local](../README.md) e dados de teste. Faça cada exercício em uma branch própria, sem auxílio de IA. Primeiro escreva o resultado esperado, depois programe, rode o teste e explique a solução em voz alta.

## 1. Siga uma saída de estoque

1. Cadastre uma peça, registre uma entrada de 8 unidades e abra a aba Rede das ferramentas de desenvolvedor.
2. Registre uma saída de 3. Encontre `POST /api/movements`. Observe `product`, `delta` e `reason`. Verifique que o cliente não escolheu o usuário responsável. Não compartilhe capturas com cookies.
3. Em `src/features/Operation.tsx`, encontre onde a quantidade vira negativa. Siga `api` em `src/services/api.ts`, a rota em `server/routes/index.js` e a validação em `server/validations/index.js`.
4. Leia `move` em `server/services/inventory.js`. Escreva no papel o que acontece com o UPDATE quando uma saída de 6 é tentada agora.
5. Procure `invalidateQueries` e identifique a nova consulta na aba Rede. Compare o saldo 5 com o resultado da consulta de conferência em [DATABASE](DATABASE.md).

## 2. Reproduza recursos em ordem de dificuldade

| Exercício | Ponto de partida | Como saber que terminou |
|---|---|---|
| Indicador de peças zeradas | Escreva uma função TypeScript que receba os produtos | Lista vazia retorna 0. Um inativo zerado é ignorado |
| Filtro por fabricante | Adicione um select em Estoque e combine com a categoria | Limpar o fabricante preserva a categoria escolhida |
| Histórico por período | Implemente a seleção de data inicial e final em uma tela de treino | Uma operação às 23h59 locais entra no dia correto. Os dados do CSV coincidem |
| Impedir estoque negativo | Em uma tabela descartável, implemente um UPDATE condicional dentro de uma transação | Duas saídas de 4 sobre saldo 5 deixam saldo 1 e só um registro |
| Atender um pedido | Desenhe a transição de pendente para atendida e escreva primeiro o teste | Duas chamadas simultâneas devolvem um sucesso e um conflito, com apenas uma baixa |
| Autorizar pelo perfil | Acrescente uma rota de consulta exclusiva para admin em sua branch | Operador recebe 403 mesmo chamando a API diretamente |

## 3. Aprenda a depurar

Escolha um teste de `server/inventory.test.js`. Rode `npm --prefix server test` na pasta interna. Altere apenas o valor esperado, observe o erro e descreva a diferença entre o código HTTP e o campo `status` de uma solicitação. Restaure a expectativa e confira o resultado. Depois acompanhe `e2e/workflow.spec.ts` no Playwright para ver como um teste percorre várias telas.

## 4. Revisão própria

Antes de abrir o PR, confira `git diff`. Explique onde a entrada é validada, qual restrição do banco protege o dado, como uma falha desfaz a operação e qual teste comprova isso. Rode lint, build, testes da API e navegador. Registre o que ainda depende de verificação humana.
