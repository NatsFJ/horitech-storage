# Horitec Storage

Controle de peças para a equipe de manutenção de máquinas retilíneas da Horitec. Pelo computador ou celular, a equipe pode localizar uma peça, consultar o saldo e registrar quem fez cada retirada.

**Em validação** · Aplicação de acesso restrito · [Demonstração](docs/DEMO.md) · [Instalação no Windows](docs/REDE.md) · [API](docs/API.md)

![Central de operações com busca de peças, alertas e movimentações recentes](docs/images/desktop-demo.png)

*As capturas usam uma base de demonstração com dados fictícios.*

## Da solicitação à retirada

Imagine que há seis agulhas no estoque e um técnico solicita duas. A solicitação pendente mantém o saldo em seis. Quando o administrador confirma o atendimento, o saldo passa para quatro e o histórico registra a saída. Uma segunda confirmação da mesma solicitação não desconta outras duas unidades.

O PostgreSQL executa a baixa e a gravação do histórico na mesma transação. Se o saldo for insuficiente ou a gravação falhar, a operação é desfeita.

| Área | O que a equipe consegue fazer |
| --- | --- |
| Central de operações | Ver o valor do estoque, as pendências e as peças no mínimo ou abaixo dele |
| Estoque | Buscar com Ctrl + K e consultar foto, localização, fabricante, galga e máquinas compatíveis |
| Movimentações | Registrar entradas e saídas com motivo, data e responsável |
| Solicitações | Acompanhar pedidos pendentes, atendidos e cancelados |
| Relatórios | Filtrar por período, consultar os produtos mais movimentados e exportar CSV |

<details>
<summary><strong>Ver a interface no celular</strong></summary>

<img src="docs/images/mobile-demo.png" width="330" alt="Central de operações do Horitec Storage em tela de celular">

O aplicativo pode ser instalado como PWA. Consultas e alterações exigem conexão com o servidor. Se uma operação ficar sem confirmação, confira o histórico antes de repetir.

</details>

## Como o sistema funciona

- **Interface** — React, TypeScript, Vite, Tailwind CSS, React Router e TanStack Query.
- **API** — Node.js e Express validam os campos, a sessão e as permissões de administrador ou operador.
- **Banco** — PostgreSQL armazena o catálogo, as fotos, os pedidos e o histórico.
- **Hospedagem** — Render serve a interface e a API. A versão online usa PostgreSQL no Supabase.

A instalação local e a online usam bancos independentes. O backup do computador cobre apenas o banco configurado nele.

## Guia do repositório

| Para entender | Consulte |
| --- | --- |
| Organização do código e fluxo dos dados | [Arquitetura](docs/ARCHITECTURE.md) |
| Tabelas, vínculos e migrations | [Banco de dados](docs/DATABASE.md) |
| Rotas, parâmetros e permissões | [API](docs/API.md) |
| Como reproduzir uma funcionalidade | [Guia de estudo](docs/LEARNING_GUIDE.md) |
| HTTPS, PWA e backup no Windows | [Rede local](docs/REDE.md) |
| Publicação e recuperação | [Deploy](docs/DEPLOY.md) |

## Rodar localmente

Use Node.js 24, npm, PostgreSQL 17 com cliente de linha de comando e Bash. A interface está em `horitech-storage/` dentro da raiz do repositório. O servidor Express tem dependências próprias em `horitech-storage/server/`. A instalação começa sem produtos ou usuários.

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

## Testes e qualidade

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

## Sobre o projeto

O projeto surgiu de uma necessidade da Horitec. O desenvolvimento contou com apoio de IA na implementação. A marca circular foi redesenhada em SVG e o fundo industrial é uma ilustração gerada para a interface.
