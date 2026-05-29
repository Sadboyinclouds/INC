param(
  [string]$Port = "5050",
  [string]$BindHost = "127.0.0.1"
)

$ErrorActionPreference = "Stop"

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$env:PHASE3_PORT = $Port
$env:PHASE3_HOST = $BindHost

Start-Process -FilePath "C:\Program Files\nodejs\node.exe" `
  -ArgumentList "src/web/server.js" `
  -WorkingDirectory $repoRoot `
  -WindowStyle Hidden

Start-Sleep -Seconds 2
Start-Process "http://$BindHost`:$Port"
