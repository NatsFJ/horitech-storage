# Horitech no Wi-Fi da empresa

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
Copy-Item (Join-Path (mkcert -CAROOT) 'rootCA.pem') tls/Horitech.crt
Get-FileHash tls/Horitech.crt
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
New-NetFirewallRule -DisplayName 'Horitech LAN' -Direction Inbound -Action Allow -Protocol TCP -LocalAddress 192.168.1.50 -LocalPort 8443 -RemoteAddress LocalSubnet -Profile Private
```

## Abrir e instalar

1. Dê dois cliques em **Iniciar.cmd** na pasta acima de server. Mantenha a janela aberta. Após reiniciar o PC, abra o arquivo novamente. Para parar, pressione Ctrl+C.
2. No PC, abra o endereço impresso, por exemplo `https://192.168.1.50:8443`. Acesse com `gestor`. A rota `/health` deve devolver `{"ok":true}`.
3. Transfira **somente server/tls/Horitech.crt** por cabo ou canal confiável aos aparelhos autorizados. Essa autoridade pode validar outros sites. Proteja o PC e nunca envie `rootCA-key.pem` ou `chave.pem`. Remova a confiança dos aparelhos ao encerrar o uso.
4. **Android** — Em Configurações, procure “Instalar certificado”, selecione certificado de CA e escolha Horitech.crt. No Chrome, abra o endereço HTTPS do PC. No menu ⋮ toque em **Adicionar à tela inicial → Instalar**.
5. **iPhone** — Abra Horitech.crt e instale o perfil em Ajustes → Geral → VPN e Gerenciamento de Dispositivo. Em Geral → Sobre → Ajustes de Confiança de Certificado, habilite a confiança na CA instalada. No Safari, abra o endereço e toque em **Compartilhar → Adicionar à Tela de Início**.

Se houver alerta de certificado, interrompa o login e confira IP, data e autoridade instalada. Para renovar, repita o comando de geração do certificado com a mesma CA e reinicie o servidor. Se mudar o IP, atualize também o .env, a regra de firewall e o atalho no celular.

## Conferir antes de usar

Desligue os dados móveis e mantenha o Wi-Fi. Confira a mesma consulta no PC e no celular. Após a primeira abertura, desconecte o Wi-Fi e reabra o app para testar a tela de reconexão. Reconecte e toque em **Tentar novamente**. A tela já aberta pode conter informação antiga. Atualize antes de operar. Se faltar confirmação, confira o histórico antes de repetir qualquer baixa. O PWA guarda apenas a página de reconexão no Cache Storage e não enfileira operações.

Programe backups fora do PC e teste a restauração conforme [DEPLOY.md](DEPLOY.md). Para atualizar o sistema, faça backup, pare o servidor, atualize o código preservando .env e tls, repita a instalação de dependências, build e migrations e abra Iniciar.cmd.
