# Banco de dados

## Aplicação das migrations

O esquema privado `horitech` separa o estoque de `public`. Use PostgreSQL 17 e uma identidade com permissão para criar o esquema. Na pasta `horitech-storage/server`, rode `npm ci` e `npm run migrate` após configurar `.env`. A conexão deve ser direta ou de sessão.

O executor ordena os arquivos em `database/migrations`, obtém um bloqueio consultivo e registra o nome em `horitech.migrations` dentro da mesma transação. Falhas desfazem o lote. Uma segunda execução pula nomes aplicados. Para mudar um banco existente, acrescente um novo número e preserve os arquivos já aplicados.

| Versão | Conteúdo |
|---|---|
| 001 | Usuários, sessões, produtos, solicitações, histórico, índices e proteção do histórico |
| 002 | Fotos WebP por produto, com identificador de versão |
| 003 | Nome e código no momento da operação e contagem de tentativas de login |

## Relações e invariantes

- `users.id` identifica o responsável. `sessions.owner` referencia a conta. O banco armazena o resumo do token, a validade e o hash scrypt da senha com sal aleatório. `login_attempts` mantém o limite por conta.
- `products.code` é único em maiúsculas, inclusive entre desativados. `stock` e `minimum` são inteiros não negativos. `price` usa `numeric(12,2)`. Saldo inicial zero obriga o registro de uma entrada ou ajuste. `product_photos.product` é chave primária e estrangeira.
- `requests` guarda produto, quantidade positiva, solicitante, usuário que registrou, status, data e responsável pela decisão. Ao atender, a atualização só afeta um pedido pendente. Se a saída falhar, a transação restaura a pendência.
- `movements.delta` guarda unidades com sinal. Cada saída por solicitação tem `request` único. Alterações, exclusões e truncamento são bloqueados por trigger. Corrija um erro lançando a operação compensatória com justificativa. O proprietário do esquema continua tendo poderes administrativos, por isso separe permissões e mantenha backups.
- A desativação bloqueia a linha da peça e exige saldo zero e ausência de solicitações pendentes. Movimentos e vínculos permanecem. A abertura do pedido usa o mesmo bloqueio.
- O ajuste compara o saldo lido na tela com a linha bloqueada. A diferença entre contagem e saldo vira um movimento. Dois ajustes baseados no mesmo saldo não podem registrar a mesma diferença duas vezes.

## Conferir os saldos

A consulta abaixo deve retornar zero linhas. Se aparecer alguma, suspenda as escritas e investigue as operações antes de corrigir.

```sql
SELECT p.code, p.stock, coalesce(sum(m.delta), 0) AS pelo_historico
FROM horitech.products AS p
LEFT JOIN horitech.movements AS m ON m.product = p.id
GROUP BY p.id
HAVING p.stock <> coalesce(sum(m.delta), 0);
```

Índices cobrem data de movimentação, produto e data, produto e status de pedido, categoria e expiração de sessões e tentativas. Preços e fotografias por URL podem mudar fora do histórico. Registros iniciados antes da versão 003 usam o nome atual se os campos históricos estiverem vazios.

## Ambiente de teste

Configure `TEST_DATABASE_URL` em uma base descartável diferente e terminada em `_test`. Rode `npm run migrate:test` e `npm test`. Cada execução usa códigos e usuários exclusivos. Não copie dados de produção para essa base. Para recuperação e validação após restauração, consulte [DEPLOY](DEPLOY.md).
