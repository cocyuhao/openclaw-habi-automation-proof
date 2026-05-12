param(
  [string]$Root = 'C:\Users\Yy199\Desktop\mianshiti\openclaw_habi_delivery\dist'
)
$ErrorActionPreference = 'Stop'
$access='sk-openclaw-S_ytwYFltySkyq35lbahIRDR3nbT2CHWm78_xjD4'
$base='https://openclaw-console.phanthy.com/api/v1/cloud/ins-fulofm9lt'
function Invoke-Json($method, $url, $body=$null) {
  $headers=@{Authorization="Bearer $access"}
  if ($body -ne $null) {
    $headers['Content-Type']='application/json'
    return Invoke-WebRequest -Uri $url -Method $method -Headers $headers -Body $body -UseBasicParsing -TimeoutSec 60
  }
  return Invoke-WebRequest -Uri $url -Method $method -Headers $headers -UseBasicParsing -TimeoutSec 60
}
function Ensure-Dir([string]$path) {
  try {
    Invoke-Json 'POST' "$base/files/mkdir" (@{path=$path} | ConvertTo-Json -Compress) | Out-Null
  } catch {
    # Directory may already exist; verify by listing parent later.
  }
}
function Upload-File([string]$local, [string]$remoteDir) {
  $fileName=[IO.Path]::GetFileName($local)
  $uri="$base/files/upload?path=$([uri]::EscapeDataString($remoteDir))"
  $form=@{file=Get-Item -LiteralPath $local}
  Invoke-WebRequest -Uri $uri -Method Post -Headers @{Authorization="Bearer $access"} -Form $form -UseBasicParsing -TimeoutSec 120 | Out-Null
  "uploaded $remoteDir/$fileName"
}
Ensure-Dir '/workspace/habi_posts'
Ensure-Dir '.openclaw/workspace'
Ensure-Dir '.openclaw/workspace/habi_posts'
Get-ChildItem -LiteralPath (Join-Path $Root 'agent_workspace') -File | ForEach-Object {
  Upload-File $_.FullName '.openclaw/workspace'
}
Get-ChildItem -LiteralPath (Join-Path $Root 'habi_posts') -File | ForEach-Object {
  Upload-File $_.FullName '/workspace/habi_posts'
  Upload-File $_.FullName '.openclaw/workspace/habi_posts'
}
Get-ChildItem -LiteralPath (Join-Path $Root 'habi_posts') -Directory | ForEach-Object {
  $remote="/workspace/habi_posts/$($_.Name)"
  $remoteAgent=".openclaw/workspace/habi_posts/$($_.Name)"
  Ensure-Dir $remote
  Ensure-Dir $remoteAgent
  Get-ChildItem -LiteralPath $_.FullName -File | ForEach-Object {
    Upload-File $_.FullName $remote
    Upload-File $_.FullName $remoteAgent
  }
}
"done"
