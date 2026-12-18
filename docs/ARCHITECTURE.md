# Arquitetura

## Caminho de uma saída

Imagine uma peça com 8 unidades. Ao pedir uma saída de 3, o operador informa o motivo. O navegador envia `delta: -3` e o identificador da peça. O servidor obtém o responsável pela sessão. O banco decide se o saldo ainda permite essa saída.

```mermaid
sequenceDiagram
    participant UI as React
    participant API as Express
    participant DB as PostgreSQL
    UI->>API: POST /api/movements
    API->>DB: Verificar sessão
    API->>DB: BEGIN e UPDATE condicional
    alt Saldo suficiente
        API->>DB: INSERT no histórico e COMMIT
        API-->>UI: Movimento gravado
        UI->>API: GET /api/snapshot
    else Saldo insuficiente
        API->>DB: ROLLBACK
        API-->>UI: 409 e mensagem do conflito
    end
```

Se dois usuários viram o saldo antigo, a segunda escrita espera o bloqueio da primeira. O PostgreSQL reavalia a condição do UPDATE. A interface só atualiza os dados depois que a API responde.

## Mapa do código

Os caminhos partem de `horitech-storage/`.

| Caminho | Responsabilidade |
|---|---|
| `src/main.tsx` e `App.tsx` | Inicializam o roteador e o cliente de consultas. O componente Gate consulta a sessão antes de mostrar as telas privadas. |
| `src/layouts/MainLayout.tsx` | Navegação, ações, busca e escolha do diálogo. A URL registra a peça selecionada. |
| `src/hooks/useSearch.ts` | Instala e remove o atalho global de teclado. |
| `src/pages` | Dashboard, Estoque, Solicitações e History. A última página atende também aos relatórios. |
| `src/components/Sidebar.tsx` | Exibe identificação, foto, saldo, opções e CODE128 para códigos ASCII de até 32 caracteres. |
| `src/features/Operation.tsx` | Monta os formulários e invalida o cache após uma alteração. |
| `src/services` e `src/types` | Cliente HTTP, compressão de imagens, moeda, datas e contratos TypeScript. |
| `server/server.js` e `routes` | Inicializam segurança, parsing, rotas e tratamento de erros. |
| `server/middlewares` | Resolvem usuário e perfil no banco a cada chamada. |
| `server/controllers` e `validations` | Traduzem HTTP para operações, verificam a entrada com Zod e produzem respostas. |
| `server/services` | Regras de saldo, pedidos, senhas e conversão de imagens. |
| `server/repositories` | SQL para leitura e gravação do catálogo. As escritas transacionais ligadas ao saldo estão junto às regras em `services/inventory.js`. |
| `server/database` | Pool de conexões, transações, migrations e cadastro via terminal. |

## Decisões e limites

- A empresa opera um estoque em unidades inteiras. Localização é um atributo da peça. Não há saldos separados por depósito.
- Operadores consultam, exportam, registram entradas e saídas e pedem peças. Administradores também mantêm o catálogo, ajustam contagens e encerram pedidos. Ambos visualizam preços. O servidor verifica o perfil mesmo se a interface for alterada.
- A consulta `snapshot` usa uma transação somente leitura para combinar dados do mesmo instante. O PostgreSQL calcula o valor. A interface conta ativos, soma unidades e calcula a proporção de ativos acima do mínimo. Saldo igual ao mínimo já gera alerta. Sem ativos, a saúde aparece como traço.
- O painel atualiza ao gravar e a cada 30 segundos com a aba ativa. Recebe quatro movimentos recentes e o total de solicitações pendentes. Histórico e solicitações usam páginas no servidor. O catálogo completo continua no cliente para busca e seleção, com 50 linhas por página. O CSV reúne páginas na memória do navegador. Para bases grandes, filtre por período.
- O preço é o atual do catálogo. O relatório de período filtra movimentos e volume. Valor e alertas são do presente. A aplicação usa reais e o horário de São Paulo.
- Uma solicitação pendente não reserva saldo. A baixa acontece ao atender. Uma entrada ou saída manual representa uma operação nova a cada envio. Em caso de perda da resposta, confira o histórico antes de repetir.
- A sessão usa cookie no mesmo domínio da interface. Vite e Vercel encaminham `/api` ao Express. Nenhuma credencial de banco entra no bundle.
