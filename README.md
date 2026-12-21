![Horitec Storage — Controle de estoque de peças para máquinas retilíneas](docs/images/horitec.png)

![React](https://img.shields.io/badge/React-087EA4?logo=react&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white) ![Node.js](https://img.shields.io/badge/Node.js-397A37?logo=nodedotjs&logoColor=white) ![Express](https://img.shields.io/badge/Express-272727?logo=express&logoColor=white) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white) ![Supabase](https://img.shields.io/badge/Supabase-176448?logo=supabase&logoColor=white) ![Render](https://img.shields.io/badge/Render-222222?logo=render&logoColor=white)

# Horitec Storage

Trabalho na Horitec, onde fazemos manutenção de máquinas retilíneas e vendemos peças. A ideia do Horitec Storage surgiu de uma dúvida do dia a dia na oficina. Quando alguém precisa de uma agulha, como saber se temos a certa e onde ela está guardada?

Queria poder conferir isso pelo celular, ali mesmo ao lado da máquina. Por isso, a ficha da peça mostra a galga, os modelos compatíveis, a quantidade disponível e a localização na prateleira.

Comecei rodando o sistema no computador da empresa. Para consultar o estoque sem depender daquele computador ligado, publiquei a aplicação no Render e passei a usar o PostgreSQL do Supabase na versão online.

**Em validação** · Aplicação de acesso restrito · [Demonstração](docs/DEMO.md) · [Instalação no Windows](docs/REDE.md) · [API](docs/API.md)

![Central de operações com busca de peças, alertas e movimentações recentes](docs/images/desktop-demo.png)

*As capturas usam uma base de demonstração com dados fictícios.*

## Quando uma peça sai do estoque?

Uma das primeiras decisões que precisei tomar foi em que momento descontar uma peça. Se temos seis agulhas e um técnico pede duas, as seis continuam no estoque enquanto o pedido está pendente. Só quando o administrador confirma a retirada é que o saldo cai para quatro.

## Funcionalidades

| Área | O que a equipe consegue fazer |
| --- | --- |
| Central de operações | Ver o valor do estoque, as pendências e as peças no mínimo ou abaixo dele |
| Estoque | Buscar com Ctrl + K e consultar foto, localização, fabricante, galga e máquinas compatíveis |
| Movimentações | Registrar entradas e saídas com motivo, data e responsável |
| Solicitações | Acompanhar pedidos pendentes, atendidos e cancelados |
| Relatórios | Filtrar por período, consultar os produtos mais movimentados e exportar CSV |

## Galeria

| Movimentações | Solicitações | Relatórios |
| --- | --- | --- |
| ![Histórico de entradas e saídas](docs/images/movimentacoes.png) | ![Pedidos aguardando atendimento](docs/images/solicitacoes.png) | ![Volume por peça e saldo crítico](docs/images/relatorios.png) |

<details>
<summary><strong>Ver a interface no celular</strong></summary>

<img src="docs/images/mobile-demo.png" width="330" alt="Central de operações do Horitec Storage em tela de celular">

O aplicativo pode ser instalado como PWA. Consultas e alterações exigem conexão com o servidor. Se uma operação ficar sem confirmação, confira o histórico antes de repetir.

</details>

## Arquitetura da versão online

```mermaid
flowchart LR
    A[Computador ou celular] -->|HTTPS| B
    subgraph Render
        B[Express] -->|Arquivos estáticos| C[Interface React]
        B -->|API REST| D[Sessão e permissões]
        D --> E[Serviços e repositórios]
    end
    E -->|SQL parametrizado| F[(PostgreSQL no Supabase)]
```

- **Interface** — React, TypeScript, Vite, Tailwind CSS, React Router e TanStack Query.
- **API** — Node.js e Express validam os campos, a sessão e as permissões de administrador ou operador.
- **Banco** — PostgreSQL armazena o catálogo, as fotos, os pedidos e o histórico.
- **Hospedagem** — Render serve a interface e a API. A versão online usa PostgreSQL no Supabase.

A instalação local e a online usam bancos independentes. O backup do computador cobre apenas o banco configurado nele.

## E se duas pessoas retirarem a última peça ao mesmo tempo?

Esse foi um dos casos que me ajudaram a entender como o PostgreSQL lida com operações simultâneas. Duas pessoas podem ver uma unidade disponível na tela. O banco confere o saldo no próprio `UPDATE`, então só uma das retiradas passa.

O mesmo cuidado vale para um pedido que alguém tenta atender duas vezes. Só dá para atender um pedido pendente. A mudança de status, a baixa e o registro no histórico fazem parte da mesma transação. Se uma etapa falhar, o banco desfaz as outras.

Na contagem física, o sistema também confere se o saldo mudou desde o início da conferência. Assim, um ajuste não apaga uma retirada feita durante a contagem.

Veja as [regras de estoque](horitech-storage/server/services/inventory.js), o [controle de transações](horitech-storage/server/database/index.js) e os [testes de integração](horitech-storage/server/inventory.test.js).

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
git clone https://github.com/NatsFJ/horitech-storage.git
cd horitech-storage/horitech-storage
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

## O que quero testar a seguir

- [ ] Validar o fluxo de retirada com a equipe durante um atendimento real.
- [ ] Testar a restauração de uma cópia do banco online em ambiente isolado.
- [ ] Avaliar a leitura de códigos de barras pela câmera do celular.

## Autor

**Natanael Félix** · [GitHub](https://github.com/NatsFJ) · [LinkedIn](https://www.linkedin.com/in/natanael-felix-a081b4274)

Usei IA para gerar código e revisar a documentação. A marca circular foi redesenhada em SVG e o fundo industrial é uma ilustração gerada para a interface.
