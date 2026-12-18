# Horitec no Wi-Fi da empresa

Um PC Windows ligado, sem suspensão, atende todos os celulares. PostgreSQL, fotos, API e interface ficam nesse PC. A instalação inicial requer internet para baixar dependências. Depois o roteador e o PC podem operar sem acesso externo. Use uma rede privada de confiança, sem isolamento entre os dispositivos. Mantenha a rede de visitantes separada e evite redirecionar portas do roteador.

## Preparar o PC uma vez

1. Instale Node.js 24 LTS, PostgreSQL 17 com pgAdmin e [mkcert](https://github.com/FiloSottile/mkcert#installation). Baixe a branch `feat/production-ready`, extraia o ZIP e abra a pasta interna `horitech-storage` que contém `Iniciar.cmd`. Na barra de endereço do Explorador, digite `powershell` e pressione Enter.
2. Execute `ipconfig`. Anote o IPv4 da placa conectada ao roteador. Reserve esse endereço no DHCP do roteador. Substitua **192.168.1.50** pelo IPv4 real em todos os passos.
3. No pgAdmin, conecte ao servidor local. Em **Login/Group Roles → Create**, crie `horitech` com login habilitado e senha aleatória longa de letras e números, sem privilégios de superusuário. Em **Databases → Create**, crie a base `horitech` com proprietário `horitech`. Mantenha a porta 5432 acessível apenas localmente. A base nova começa vazia. Para migrar uma base existente, veja [backup e restauração](DEPLOY.md) antes de cadastrar dados.
4. No PowerShell, execute cada linha e pare se houver erro.

```powershell
npm.cmd ci
npm.cmd --prefix server ci
npm.cmd run build
cd server
if (!(Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
```

Salve os valores abaixo com a senha do banco e o IP reservado. Proteja o arquivo com as permissões da conta do servidor. Nunca compartilhe esse arquivo.

```dotenv
DATABASE_URL=postgresql://horitech:SUA_SENHA@127.0.0.1:5432/horitech
LAN_IP=192.168.1.50
LAN_PORT=8443
```

## Preparar HTTPS e criar o primeiro acesso

Ainda em `server`, execute os comandos abaixo. O mkcert adiciona uma autoridade local de confiança ao PC. Faça isso em equipamento autorizado pela empresa.

```powershell
mkcert -install
New-Item -ItemType Directory -Force tls
mkcert -cert-file tls/servidor.pem -key-file tls/chave.pem 192.168.1.50
Copy-Item (Join-Path (mkcert -CAROOT) 'rootCA.pem') tls/Horitec.crt
Get-FileHash tls/Horitec.crt
npm.cmd run migrate
```

Para criar o administrador uma única vez, cole o bloco abaixo. Use uma senha exclusiva de 12 a 128 caracteres. A entrada fica oculta e vai ao processo pelo canal de entrada padrão.

```powershell
$segredo = Read-Host 'Senha do administrador gestor' -AsSecureString
$anterior = $OutputEncoding
try {
  $OutputEncoding = [System.Text.UTF8Encoding]::new($false)
  [System.Net.NetworkCredential]::new('', $segredo).Password | node --env-file=.env database/user.js gestor admin
} finally {
  $OutputEncoding = $anterior
  $segredo.Dispose()
}
```

Para um operador, repita trocando `gestor admin` por um login único e `operator`. Use contas individuais.

Em PowerShell como administrador, com a rede da empresa configurada como privada, libere somente a porta da aplicação para a sub-rede local.

```powershell
New-NetFirewallRule -DisplayName 'Horitec LAN' -Direction Inbound -Action Allow -Protocol TCP -LocalAddress 192.168.1.50 -LocalPort 8443 -RemoteAddress LocalSubnet -Profile Private
```

## Abrir e instalar

1. Dê dois cliques em **Iniciar.cmd** na pasta acima de server. Mantenha a janela aberta. Após reiniciar o PC, abra o arquivo novamente. Para parar, pressione Ctrl+C.
2. No PC, abra o endereço impresso, por exemplo `https://192.168.1.50:8443`. Acesse com `gestor`. A rota `/health` deve devolver `{"ok":true}`.
3. Transfira **somente server/tls/Horitec.crt** por cabo ou canal confiável aos aparelhos autorizados. Essa autoridade pode validar outros sites. Proteja o PC e nunca envie `rootCA-key.pem` ou `chave.pem`. Remova a confiança dos aparelhos ao encerrar o uso.
4. **Android** — Em Configurações, procure “Instalar certificado”, selecione certificado de CA e escolha Horitec.crt. No Chrome, abra o endereço HTTPS do PC. No menu ⋮ toque em **Adicionar à tela inicial → Instalar**.
5. **iPhone** — Abra Horitec.crt e instale o perfil em Ajustes → Geral → VPN e Gerenciamento de Dispositivo. Em Geral → Sobre → Ajustes de Confiança de Certificado, habilite a confiança na CA instalada. No Safari, abra o endereço e toque em **Compartilhar → Adicionar à Tela de Início**.

Se houver alerta de certificado, interrompa o login e confira IP, data e autoridade instalada. Para renovar, repita o comando de geração do certificado com a mesma CA e reinicie o servidor. Se mudar o IP, atualize também o .env, a regra de firewall e o atalho no celular.

## Conferir antes de usar

Desligue os dados móveis e mantenha o Wi-Fi. Confira a mesma consulta no PC e no celular. Após a primeira abertura, desconecte o Wi-Fi e reabra o app para testar a tela de reconexão. Reconecte e toque em **Tentar novamente**. A tela já aberta pode conter informação antiga. Atualize antes de operar. Se faltar confirmação, confira o histórico antes de repetir qualquer baixa. O PWA guarda apenas a página de reconexão no Cache Storage e não enfileira operações.

Programe backups fora do PC e teste a restauração conforme [DEPLOY.md](DEPLOY.md). Para atualizar o sistema, faça backup, pare o servidor, atualize o código preservando .env e tls, repita a instalação de dependências, build e migrations e abra Iniciar.cmd.

## Backup diário no Windows

Na pasta server, com PostgreSQL 19 e o arquivo .env configurado, execute pelo PowerShell da mesma conta do servidor.

```powershell
.\agendar.ps1
Get-ScheduledTaskInfo -TaskName 'Horitec Backup'
explorer.exe "$env:LOCALAPPDATA\Horitec\Backups"
```

A tarefa roda imediatamente e às 16h no horário do PC, com a conta conectada. Se perder o horário, o Agendador tenta executar assim que disponível. Há duas novas tentativas em caso de falha, com intervalo de 30 minutos. Confira LastRunTime e LastTaskResult igual a 0 após a conclusão e a presença de um arquivo .dump recente. Se a política do Windows impedir scripts, peça à TI que registre a tarefa. Para executar manualmente, use `node --env-file=.env backup.js`. Para desativar, use `Disable-ScheduledTask -TaskName 'Horitec Backup'`.

O caminho padrão dos utilitários é C:\Program Files\PostgreSQL\19\bin. Ajuste PG_BIN no .env se necessário. O pg_dump usa a conexão da aplicação e inclui as fotos e contas, exceto os dados das sessões. Depois de ler o arquivo com pg_restore, o programa troca a extensão temporária pela definitiva e registra o SHA-256 em status.json. Só remove arquivos próprios de mais de 30 dias após sucesso, mantendo no mínimo dois quando disponíveis. O administrador recebe alertas por falha, atraso superior a 36 horas e espaço inferior a 5 GiB ou 10% no volume do backup local. Revise espaço no volume do PostgreSQL separadamente se for outro disco.

A cópia local contém dados sensíveis sem criptografia própria. Restrinja a conta e use disco criptografado. Ela não protege contra perda do PC. Em unidade externa criptografada e autorizada, é possível configurar uma segunda cópia com `node --env-file=.env backup.js E:\` trocando a letra pela correta. O programa cria Horitec-Externo, confirma o marcador da unidade e compara os hashes após copiar. Para desligar essa opção renomeie destino.json na pasta local. Não sincronize arquivos .dump puros na nuvem. Prefira cópias criptografadas antes do envio, com chave separada, histórico de versões e autenticação em dois fatores na conta corporativa. Nenhum envio automático à nuvem está habilitado.

### Teste de recuperação

Mensalmente, em uma base nova isolada, use o utilitário da versão instalada. Crie o papel horitech antes se for outro servidor. Evite apontar a aplicação de produção para a base de teste.

```powershell
$bin = 'C:\Program Files\PostgreSQL\19\bin'
$arquivo = Get-ChildItem "$env:LOCALAPPDATA\Horitec\Backups" -Filter 'horitec-*.dump' | Sort-Object Name -Descending | Select-Object -First 1
if (!$arquivo) { throw 'Nenhum backup' }
$base = 'conferencia_' + (Get-Date -Format yyyyMMddHHmmss)
& "$bin\createdb.exe" -h 127.0.0.1 -U postgres -O horitech $base
if ($LASTEXITCODE) { throw 'Falha ao criar base isolada' }
& "$bin\pg_restore.exe" -h 127.0.0.1 -U horitech --no-owner --exit-on-error -d $base $arquivo.FullName
if ($LASTEXITCODE) { throw 'Falha na restauracao' }
& "$bin\psql.exe" -h 127.0.0.1 -U horitech -d $base -c 'select count(*),sum(stock) from horitech.products'
```

Confira saldos, histórico e fotos contra os valores no horário da cópia. Documente o teste e remova somente a base isolada após a conferência.
