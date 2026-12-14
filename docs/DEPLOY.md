# Implantação e operação

A entrega inclui configurações para revisão. Nenhum ambiente externo foi criado ou contratado. Comece em homologação com dados sintéticos. Confirme se os termos de uso permitem operação comercial e se os limites de custo, memória, banco e disponibilidade atendem à Horitec. Um serviço gratuito pode hibernar. Obtenha autorização antes de contratar um plano ou expor dados reais.

## 1. Banco no Supabase

1. Escolha uma região próxima ao servidor. Use PostgreSQL 17 e uma conexão direta ou Session Pooler. Evite o modo Transaction Pooler porque o pool define `search_path` e fuso por sessão.
2. Obtenha a URL em Connect. Use TLS com verificação do servidor, preferencialmente `sslmode=verify-full`. Configure o certificado CA da conexão quando necessário, por exemplo com `NODE_EXTRA_CA_CERTS` no processo Node. Não desabilite a validação de certificado. Codifique caracteres especiais da senha na URL.
3. Em uma máquina administrativa segura, entre em `horitech-storage/server`, execute `npm ci` e forneça `DATABASE_URL` pelo gerenciador de segredos ou um `.env` local protegido. Com uma identidade de migração que possa criar esquemas, rode `npm run migrate`. Confira `SELECT version FROM horitech.migrations ORDER BY version;`. Aplique migrations antes de subir a versão de API dependente delas.
4. Mantenha `horitech` fora dos esquemas expostos pela Data API. Use uma conta de aplicação com senha exclusiva, sem poderes de proprietário. Crie a role `horitech_api` com login no gerenciador de banco. O exemplo concede as permissões necessárias após a migração, usando o proprietário do esquema.

```sql
GRANT USAGE ON SCHEMA horitech TO horitech_api;
GRANT SELECT ON horitech.users TO horitech_api;
GRANT SELECT, INSERT, DELETE ON horitech.sessions, horitech.product_photos TO horitech_api;
GRANT SELECT, INSERT, UPDATE, DELETE ON horitech.login_attempts TO horitech_api;
GRANT SELECT, INSERT, UPDATE ON horitech.products, horitech.requests TO horitech_api;
GRANT SELECT, INSERT ON horitech.movements TO horitech_api;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA horitech TO horitech_api;
```

Use essa conta apenas no Render. Guarde a conta administrativa separada para migrations e provisionamento. Revise as permissões após cada mudança de tabelas.

## 2. Primeiro administrador

Em `horitech-storage/server`, confirme o destino da conexão administrativa. No Bash, leia uma senha única e aleatória de 12 a 128 caracteres, preferencialmente gerada e guardada num cofre. O comando recebe a senha pela entrada padrão. Não a passe como argumento, commit, variável pública ou mensagem de equipe.

```bash
read -rsp "Senha inicial: " senha && echo
printf '%s' "$senha" | npm run user -- gestor admin
unset senha
```

Troque `gestor` pelo login individual, entre 2 e 50 caracteres minúsculos, dígitos, ponto, hífen ou sublinhado. Repita com outro login e `operator` para o operador. Não há usuário padrão nem cadastro pela internet. A senha recebe hash scrypt com sal aleatório. Para invalidar todas as sessões em uma emergência, um administrador do banco pode executar `DELETE FROM horitech.sessions;`. Isso desconecta todos os usuários. A gestão de contas ainda ocorre fora da interface.

## 3. API no Render

O Blueprint da raiz serve interface e API no mesmo domínio, usando `SERVE_UI=true`. Esse modo evita depender de um segundo provedor de frontend. Se for publicar antes de integrar o PR, selecione a branch `feat/production-ready` como origem do Blueprint e do serviço. Confirme o commit antes de publicar. O build parte de `horitech-storage` e inclui dependências de desenvolvimento para compilar o Vite. Execute as migrations e crie a conta inicial em ambiente seguro antes de abrir acesso. A aplicação publicada não oferece cadastro inicial público.

O `render.yaml` na raiz propõe um serviço Node com plano gratuito e publicação automática desligada. Revise a disponibilidade do plano antes de usar o Blueprint. Para configurar somente a API com a interface na Vercel, deixe `SERVE_UI` desativada e escolha `horitech-storage/server` como raiz, Node 24, build `npm ci`, início `npm start` e verificação de saúde `/health`. O endpoint lê o catálogo sem retornar registros. Não grave fotos em disco efêmero.

| Variável | Onde | Valor |
|---|---|---|
| `DATABASE_URL` | API | Conexão privada com a conta limitada e TLS |
| `NODE_ENV` | API | `production` para cookie Secure |
| `PORT` | API | Fornecida pelo Render. O padrão local é 3000 |
| `NODE_VERSION` | Render | `24` |
| `TEST_DATABASE_URL` | Somente desenvolvimento ou CI | PostgreSQL descartável separado, nome terminado em `_test` |
| `API_TARGET` | Vite local ou preview | Destino do proxy, por padrão `http://localhost:3000` |
| `CHROMIUM_PATH` | Teste local opcional | Caminho de um Chromium instalado |

Confirme `GET /health` com resposta 200 e `GET /api/me` sem sessão com 401. O cookie HttpOnly e SameSite Strict dura oito horas. As escritas exigem JSON e um cabeçalho personalizado. Há limite persistente por conta de 10 tentativas em 15 minutos. O limite adicional em memória considera o endereço da conexão imediata, que pode ser compartilhado por clientes do proxy. Verifique bloqueios em homologação e monitore respostas 429 e 503. Dois cálculos simultâneos de senha podem consumir cerca de 256 MiB além do Node.

## 4. Interface na Vercel (opcional)

Com o Blueprint unificado, pule esta etapa e teste as URLs do próprio Render. Para uso empresarial na Vercel, use apenas um plano que permita uso comercial. O plano Hobby é voltado ao uso pessoal não comercial.

1. Escolha `horitech-storage` como raiz do projeto, Vite, Node 24, instalação `npm ci`, build `npm run build` e saída `dist`.
2. **Substitua `https://api.example.invalid` em `horitech-storage/vercel.json` pelo domínio HTTPS real do Render** mantendo `/api/:path*`. O endereço inicial é deliberadamente inválido. Confira o destino em revisão antes da publicação. Nunca direcione uma prévia pública a um banco real. Mantenha a regra da API antes da regra do React Router.
3. A interface faz chamadas relativas. O proxy evita depender de cookies de terceiros. Confirme no navegador que o Set-Cookie chega no login e o cookie acompanha a chamada a `/api/me`. Não armazene `DATABASE_URL` ou chaves privadas na Vercel nem em variáveis `VITE_*`.
4. Abra `/estoque` diretamente e recarregue. Teste login, imagens, filtros, rotas, saída e negação de acesso pós-logout em desktop e celular. Verifique se respostas da API estão sem cache.

## 5. Fotos e backups

Envios pelo navegador aceitam JPEG, PNG ou WebP de até 15 MB. O cliente reduz para até 960 px e envia JPEG. A API limita a entrada, decodifica e regrava em WebP de até 720 px sem metadados. O arquivo otimizado fica em `horitech.product_photos` e é lido com sessão. O original não é guardado. Links HTTPS externos continuam sob responsabilidade do provedor externo e podem revelar o IP do visualizador. Prefira upload para conteúdo interno.

Defina retenção e perda máxima tolerável com o responsável pela empresa. Como ponto de partida, programe cópia diária e antes de migrations. Confirme se o plano inclui backups e recuperação temporal. Mantenha cópia criptografada fora do banco, acesso restrito e testes periódicos de restauração. Os arquivos incluem hashes e dados de funcionários.

Exemplo com ferramentas PostgreSQL compatíveis, `PGSERVICEFILE` e `.pgpass` fora do repositório, permissões 0600 e dois serviços já configurados. Use um banco de restauração vazio e isolado.

```bash
umask 077
arquivo="horitech-$(date +%Y%m%d-%H%M%S).dump"
PGSERVICE=horitech_backup pg_dump -Fc -n horitech --no-owner --no-acl --exclude-table-data=horitech.sessions --exclude-table-data=horitech.login_attempts -f "$arquivo"
pg_restore --list "$arquivo"
PGSERVICE=horitech_restore pg_restore --exit-on-error -d "service=horitech_restore" --no-owner --no-acl "$arquivo"
```

Compare as contagens, rode a [consulta de conferência](DATABASE.md), valide uma foto e reaplique privilégios com identidades separadas. Os arquivos externos acessados por URL exigem cópia independente. Faça o teste antes da entrada em operação. Em incidente, suspenda escritas, preserve o banco atual, restaure em instância separada, reconcilie movimentos posteriores e só então mude a conexão. Para reversão do código, use uma versão compatível com o esquema restaurado.

## 6. Aceite antes de operar

- Confirmar marca e permissões com o responsável. Testar um operador sem permissão para editar ou atender.
- Simular saídas concorrentes e conferir se um pedido atendido aparece uma vez no histórico.
- Validar horário, CSV, preço e mínimo inclusivo com exemplos controlados.
- Medir latência e volume de `/api/snapshot`, consumo de memória e tamanho das fotos. Conferir logs sem credenciais e definir alertas de indisponibilidade.
- Validar backup e restauração. Planejar a contagem física e o lançamento inicial autorizado por peça. Nunca importar a base de testes.
