# Horitech Storage

[Instalar na rede da empresa e no celular (Windows + PWA)](docs/REDE.md)

Sistema de estoque para a equipe de manutenção e venda de peças da Horitec. A central mostra saldos, mínimos, valor atual, solicitações e movimentos. As alterações de saldo ficam registradas com responsável, motivo e data.

[Ver demonstração no computador e celular](docs/DEMO.md) · [Arquitetura](docs/ARCHITECTURE.md) · [Banco](docs/DATABASE.md) · [API](docs/API.md) · [Guia de estudo](docs/LEARNING_GUIDE.md) · [Publicação](docs/DEPLOY.md)

![Central de operações com dados fictícios de demonstração](docs/images/desktop-demo.png)

## Rodar localmente

Use Node.js 24, npm, PostgreSQL 17 com cliente de linha de comando e Bash. A aplicação está em `horitech-storage/` dentro da raiz do repositório. A instalação começa sem produtos ou usuários.

```bash
cd horitech-storage
npm ci
npm ci --prefix server
cp server/.env.example server/.env
createdb horitech
createdb horitech_test
```

Em `server/.env`, ajuste `DATABASE_URL` e `TEST_DATABASE_URL` para o usuário, porta e método de autenticação do PostgreSQL local. As bases devem ser distintas. Se usar senha na URL, codifique os caracteres reservados. Nunca versione o arquivo.

```bash
npm --prefix server run migrate
read -rsp "Senha do administrador: " senha && echo
printf '%s' "$senha" | npm --prefix server run user -- gestor admin
unset senha
npm --prefix server start
```

Escolha uma senha exclusiva de 12 a 128 caracteres. Para outro colaborador, repita a leitura e troque `gestor admin` por um login individual e `operator`. O comando cria contas e recusa nomes repetidos.

Em um segundo terminal na pasta interna, rode `npm run dev`. Acesse http://localhost:5173 e entre com o usuário criado. O Vite encaminha `/api` para http://localhost:3000. Use `+ Produto` e depois `Entrada` para registrar o saldo inicial com motivo. `Ctrl + K` localiza peças, telas e ações.

## Verificar antes de integrar

Na pasta interna, com o servidor de banco ligado, rode os comandos a seguir. Os testes escrevem dados sintéticos persistentes na base descartável com sufixo `_test`. O Playwright inicia API e preview locais nas portas 3187 e 4187.

```bash
npm run lint
npm run build
npm --prefix server run migrate:test
npm --prefix server test
npx playwright install chromium
npm run e2e
```

Com Chromium já instalado, use `CHROMIUM_PATH=/usr/bin/chromium npm run e2e` e dispense o download. O teste usa a versão compilada e confere o resultado no navegador e no servidor.

## Escopo

A funcionalidade de clientes mencionada no planejamento original continua como proposta futura. O escopo atual cobre o estoque e as solicitações. A marca circular foi redesenhada em SVG com base na imagem enviada. O fundo industrial é uma ilustração gerada para a interface. Antes da publicação, valide a marca, configure o domínio da API e siga o [roteiro de homologação](docs/DEPLOY.md).
