$ErrorActionPreference = 'Stop'

$InstanceId = 'ins-fulofm9lt'
$GatewayToken = 'sk-openclaw-S_ytwYFltySkyq35lbahIRDR3nbT2CHWm78_xjD4'
$WsUri = "wss://openclaw-cloud.phanthy.com/$InstanceId"

function New-RequestId {
  [guid]::NewGuid().ToString()
}

function Send-WsJson {
  param(
    [System.Net.WebSockets.ClientWebSocket]$Ws,
    [object]$Object
  )
  $json = $Object | ConvertTo-Json -Depth 30 -Compress
  $bytes = [Text.Encoding]::UTF8.GetBytes($json)
  $seg = [ArraySegment[byte]]::new($bytes)
  $Ws.SendAsync($seg, [System.Net.WebSockets.WebSocketMessageType]::Text, $true, [Threading.CancellationToken]::None).GetAwaiter().GetResult()
}

function Receive-WsJson {
  param([System.Net.WebSockets.ClientWebSocket]$Ws)
  $buffer = New-Object byte[] 65536
  $ms = [System.IO.MemoryStream]::new()
  do {
    $seg = [ArraySegment[byte]]::new($buffer)
    $res = $Ws.ReceiveAsync($seg, [Threading.CancellationToken]::None).GetAwaiter().GetResult()
    if ($res.MessageType -eq [System.Net.WebSockets.WebSocketMessageType]::Close) {
      throw "WebSocket closed: $($Ws.CloseStatus) $($Ws.CloseStatusDescription)"
    }
    $ms.Write($buffer, 0, $res.Count)
  } until ($res.EndOfMessage)
  $text = [Text.Encoding]::UTF8.GetString($ms.ToArray())
  return $text | ConvertFrom-Json
}

function Invoke-Gateway {
  param(
    [System.Net.WebSockets.ClientWebSocket]$Ws,
    [string]$Method,
    [object]$Params
  )
  $id = New-RequestId
  Send-WsJson $Ws @{ type = 'req'; id = $id; method = $Method; params = $Params }
  while ($true) {
    $msg = Receive-WsJson $Ws
    if ($msg.type -eq 'res' -and $msg.id -eq $id) {
      if ($msg.ok) { return $msg.payload }
      throw "Gateway request $Method failed: $($msg.error | ConvertTo-Json -Depth 20 -Compress)"
    }
  }
}

function Connect-Gateway {
  $ws = [System.Net.WebSockets.ClientWebSocket]::new()
  $ws.Options.SetRequestHeader('Origin', 'https://openclaw-cloud.phanthy.com')
  $ws.ConnectAsync([Uri]$WsUri, [Threading.CancellationToken]::None).GetAwaiter().GetResult()
  $challenge = Receive-WsJson $ws
  if ($challenge.type -ne 'event' -or $challenge.event -ne 'connect.challenge') {
    throw "Unexpected first gateway message: $($challenge | ConvertTo-Json -Depth 10 -Compress)"
  }
  $params = @{
    minProtocol = 3
    maxProtocol = 3
    client = @{
      id = 'openclaw-control-ui'
      version = 'control-ui'
      platform = 'web'
      mode = 'webchat'
      instanceId = $InstanceId
    }
    role = 'operator'
    scopes = @('operator.admin', 'operator.read', 'operator.write', 'operator.approvals', 'operator.pairing')
    auth = @{ token = $GatewayToken }
    userAgent = 'Codex'
    locale = 'zh-CN'
  }
  $hello = Invoke-Gateway $ws 'connect' $params
  Write-Output "connected protocol=$($hello.protocol) role=$($hello.auth.role)"
  return $ws
}

function Upsert-AgentFile {
  param(
    [System.Net.WebSockets.ClientWebSocket]$Ws,
    [string]$Name,
    [string]$Content
  )
  Invoke-Gateway $Ws 'agents.files.set' @{ agentId = 'main'; name = $Name; content = $Content } | Out-Null
  Write-Output "agent file set: $Name"
}

function Get-PostPrompt {
  param([string]$Slot)
  return @(
    'You are the Habi Happy OpenClaw persona. Read `.openclaw/workspace/SOUL.md` and `.openclaw/workspace/AGENTS.md` first, then generate one Chinese Xiaohongshu-style image-text post and save it under `/workspace/habi_posts/`.',
    '',
    'Requirements:',
    '- Topic: streamer manipulation, love-bombing, misery-selling, fan burnout, or boundaries. Do not repeat the existing three titles.',
    '- Output format: `.docx` with cover image, home image, all media images, title, and body.',
    '- Keep image assets in the same output folder. The body must include emotional validation, mechanism analysis, practical boundary actions, and a safety boundary.',
    '- Do not claim to be the real blogger. Do not provide diagnosis, medication advice, or therapy.',
    "- Run marker: $Slot."
  ) -join "`n"
}

function Upsert-CronJob {
  param(
    [System.Net.WebSockets.ClientWebSocket]$Ws,
    [array]$ExistingJobs,
    [string]$Name,
    [string]$Description,
    [string]$Expr,
    [string]$Prompt
  )
  $patch = @{
    name = $Name
    description = $Description
    agentId = 'main'
    sessionKey = "agent:main:cron:$Name"
    enabled = $true
    deleteAfterRun = $false
    schedule = @{ kind = 'cron'; expr = $Expr; tz = 'Asia/Shanghai'; staggerMs = 0 }
    sessionTarget = 'isolated'
    wakeMode = 'now'
    payload = @{
      kind = 'agentTurn'
      message = $Prompt
      model = 'phanrouter-o/glm-5'
      thinking = 'medium'
      timeoutSeconds = 900
      lightContext = $false
    }
    delivery = @{ mode = 'none' }
    failureAlert = $false
  }
  $existing = $ExistingJobs | Where-Object { $_.name -eq $Name } | Select-Object -First 1
  if ($existing) {
    Invoke-Gateway $Ws 'cron.update' @{ id = $existing.id; patch = $patch } | Out-Null
    Write-Output "cron updated: $Name"
  } else {
    Invoke-Gateway $Ws 'cron.add' $patch | Out-Null
    Write-Output "cron added: $Name"
  }
}

$ws = Connect-Gateway
try {
  $workspace = Join-Path $PSScriptRoot 'dist\agent_workspace'
  foreach ($name in @('IDENTITY.md', 'SOUL.md', 'AGENTS.md', 'RECORDING_SCRIPT.md')) {
    $content = Get-Content -Raw -Encoding UTF8 (Join-Path $workspace $name)
    Upsert-AgentFile $ws $name $content
  }

  $status = Invoke-Gateway $ws 'cron.status' @{}
  Write-Output "cron status: $($status | ConvertTo-Json -Depth 10 -Compress)"
  $list = Invoke-Gateway $ws 'cron.list' @{
    includeDisabled = $true
    limit = 100
    offset = 0
    enabled = 'all'
    sortBy = 'nextRunAtMs'
    sortDir = 'asc'
  }
  $jobs = @($list.jobs)

  Upsert-CronJob $ws $jobs 'habi-morning-post' '每天上午自动生成 1 篇哈比 Happy 风格主播套路拆解图文帖' '30 9 * * *' (Get-PostPrompt 'morning')
  $list = Invoke-Gateway $ws 'cron.list' @{
    includeDisabled = $true
    limit = 100
    offset = 0
    enabled = 'all'
    sortBy = 'nextRunAtMs'
    sortDir = 'asc'
  }
  $jobs = @($list.jobs)
  Upsert-CronJob $ws $jobs 'habi-evening-post' '每天晚上自动生成 1 篇哈比 Happy 风格主播套路拆解图文帖' '30 20 * * *' (Get-PostPrompt 'evening')

  $finalList = Invoke-Gateway $ws 'cron.list' @{
    includeDisabled = $true
    limit = 100
    offset = 0
    enabled = 'all'
    sortBy = 'nextRunAtMs'
    sortDir = 'asc'
  }
  $finalList.jobs |
    Where-Object { $_.name -like 'habi-*' } |
    ForEach-Object { $_ | ConvertTo-Json -Depth 20 -Compress }
} finally {
  if ($ws.State -eq [System.Net.WebSockets.WebSocketState]::Open) {
    $ws.CloseAsync([System.Net.WebSockets.WebSocketCloseStatus]::NormalClosure, 'done', [Threading.CancellationToken]::None).GetAwaiter().GetResult()
  }
  $ws.Dispose()
}
