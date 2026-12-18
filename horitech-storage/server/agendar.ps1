$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$node = (Get-Command node.exe).Source
$acao = New-ScheduledTaskAction -Execute $node -WorkingDirectory $PSScriptRoot -Argument '--env-file=.env backup.js'
$hora = New-ScheduledTaskTrigger -Daily -At '16:00'
$opcoes = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew -RestartCount 2 -RestartInterval (New-TimeSpan -Minutes 30)
$conta = New-ScheduledTaskPrincipal -UserId ([Security.Principal.WindowsIdentity]::GetCurrent().Name) -LogonType Interactive -RunLevel Limited
Register-ScheduledTask -TaskName 'Horitec Backup' -Action $acao -Trigger $hora -Settings $opcoes -Principal $conta -Force
Start-ScheduledTask -TaskName 'Horitec Backup'
