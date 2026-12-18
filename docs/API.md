# API HTTP

O cliente usa caminhos relativos com prefixo `/api`. Em desenvolvimento o Express também aceita acesso direto pela porta 3000. Todas as operações de escrita exigem `Content-Type: application/json` e `X-Horitech: 1`, inclusive login e logout. O navegador envia o cookie no mesmo domínio. Não habilite CORS indiscriminado.

## Rotas

| Método e caminho | Permissão | Corpo ou resposta |
|---|---|---|
| GET / | Pública no Express | Identificação da API |
| GET /health | Pública no Express | Confere acesso à tabela de produtos e retorna `{"ok":true}` |
| POST /api/login | Pública | `login` e `password`. Retorna login, perfil e cookie `sid` |
| GET /api/me | Sessão | `id`, `login`, `role` |
| POST /api/logout | Sessão | Envie `{}`. Invalida a sessão atual |
| GET /api/snapshot | Sessão | Produtos com moved, quatro movimentos, pending e value decimal em texto |
| GET /api/products | Sessão | Catálogo completo, inclusive inativos. `GET /products` continua disponível no Express com sessão |
| GET /api/products/:id/photo | Sessão | Binário WebP ou 404 |
| POST /api/products | Admin | Cadastro completo, saldo inicial zero |
| PUT /api/products/:id | Admin | Substitui os campos do cadastro ativo, sem alterar saldo |
| DELETE /api/products/:id | Admin | Envie `{}`. Desativação lógica sujeita a saldo e pendências |
| POST /api/movements | Sessão | `{"product":1,"delta":-3,"reason":"Aplicação em manutenção"}` |
| POST /api/adjustments | Admin | `{"product":1,"expected":8,"counted":7,"reason":"Contagem física"}` |
| POST /api/requests | Sessão | `{"product":1,"quantity":2,"requester":"Oficina"}` |
| PATCH /api/requests/:id | Admin | `{"status":"atendida"}` ou `{"status":"cancelada"}` |

## Contrato de produto

Exemplo para ambiente de teste. Substitua os identificadores pelos retornados na operação anterior. Envie todos os campos abaixo mesmo quando a string for vazia.

```json
{
  "code": "DEMO-7",
  "name": "Peça de teste",
  "description": "",
  "category": "Teste",
  "maker": "",
  "machines": "",
  "gauge": "7GG",
  "location": "A-01",
  "price": "12.50",
  "minimum": 5,
  "photo": ""
}
```

Código, nome e categoria devem ter conteúdo. Limites de 50, 120 e 80 caracteres respectivamente. Preço em reais com ponto decimal e até duas casas. `minimum` é inteiro a partir de zero. `photo` aceita HTTPS ou vazio. `upload` opcional recebe JPEG em base64 sem prefixo, até 1.600.000 caracteres e 1.200.000 pixels. O arquivo substitui a URL. Para remover um upload, envie `removeUpload: true` e `photo` vazia. O cliente usa `version` da listagem para atualizar a foto. Releia o catálogo após salvar.

## Saldos e relatórios

A escrita bem-sucedida retorna HTTP 200 e o registro criado ou atualizado. Quantidades são inteiras. Entrada usa delta positivo e saída usa negativo. A API deriva a data e o responsável da sessão e do banco. O cliente gera o CSV a partir da consulta autenticada, aplica as datas inclusivas no fuso de São Paulo e ordena os produtos pela soma dos valores absolutos das quantidades movimentadas. O arquivo é UTF-8 com BOM e separador ponto e vírgula. Textos com prefixos de fórmula recebem apóstrofo de proteção.

## Erros

A mensagem fica em `error`. 400 indica campos inválidos ou excesso de tamanho, 401 exige autenticação, 403 indica perfil ou cabeçalhos inválidos e 409 sinaliza conflito de negócio. Após um 409, confira o saldo e o pedido antes de reenviar. 429 indica limite de tentativas e 503 sinaliza capacidade de login ocupada. Em falhas internas, o servidor registra somente o tipo ou código do erro. Se a conexão cair durante uma escrita, verifique o histórico antes de repetir.

## Paginação e backup

GET /api/history e GET /api/requests exigem sessão. Receba até 50 itens em `items` e passe `next` como `before` na próxima consulta até receber null. A ordem é de ID decrescente. O histórico aceita product, from e to (datas ISO inclusivas em São Paulo) e rank=1 para totais do período completo. GET /api/backup exige administrador e retorna horários em milissegundos, falhas e espaço disponível em MiB.
