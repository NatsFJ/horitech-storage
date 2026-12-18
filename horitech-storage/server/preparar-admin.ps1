# Gera somente o SQL para o editor do projeto de teste, sem abrir o banco local.
$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath $PSScriptRoot
$encodingAnterior = $OutputEncoding
try {
    $segredo = Read-Host 'Crie a senha de natanael no Horitec Online (12 a 128 caracteres)' -AsSecureString
    $OutputEncoding = [System.Text.UTF8Encoding]::new($false)
    $hash = [System.Net.NetworkCredential]::new('', $segredo).Password | node database/hash-setup.js
    if ($LASTEXITCODE -ne 0 -or $hash -notmatch '^[a-f0-9]{64}\.[a-f0-9]{128}$') {
        throw 'Nao foi possivel preparar a senha.'
    }
    $sql = "INSERT INTO horitech.users(login,role,hash) SELECT 'natanael','admin','$hash' WHERE NOT EXISTS (SELECT 1 FROM horitech.users WHERE role='admin') RETURNING login;"
    Set-Clipboard -Value $sql
    Write-Host 'SQL copiado. Cole no SQL Editor do Supabase do Horitec Storage Online e clique em Run.'
} finally {
    if ($segredo) { $segredo.Dispose() }
    $OutputEncoding = $encodingAnterior
    Pop-Location
}
