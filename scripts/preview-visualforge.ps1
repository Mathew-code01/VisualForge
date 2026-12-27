<#
.SYNOPSIS
  Safely preview the VisualForge redesign branch on this machine.

.DESCRIPTION
  * Verifies the canonical project directory (and that it really is VisualForge).
  * Gets the redesign branch from GitHub (origin) and/or from the Git bundle.
  * Fast-forwards the branch only (never forces, never rewrites history).
  * Preserves your work: tracked changes are stashed with a labelled stash only
    when a branch switch needs it; untracked files are never touched.
  * Handles the branch being checked out in another worktree (for example
    VisualForge-Claude-Review) by previewing from that worktree.
  * Installs dependencies only when needed, starts only the processes it
    created, never kills any other Node process, and never prints secrets.
  * Opens the local preview and proves which commit is being served.

  Windows PowerShell 5.1 and PowerShell 7 compatible.
#>
[CmdletBinding()]
param(
  [string]$ProjectDir    = 'C:\Users\MATTHEW\Desktop\larryk',
  [string]$Branch        = 'feat/visualforge-claude-cinematic-redesign',
  [string]$BundlePath    = '',
  [int]   $PreferredPort = 5183,
  [int]   $ApiPort       = 3000,
  [switch]$NoServer,
  [switch]$NoBrowser,
  [switch]$SkipInstall
)

$ErrorActionPreference = 'Stop'
$script:Repo = $null
$script:Started = @()
$script:StashNote = $null

function Say  { param([string]$Text, [string]$Color = 'Cyan') Write-Host $Text -ForegroundColor $Color }
function Warn { param([string]$Text) Write-Host "  ! $Text" -ForegroundColor Yellow }
function Stop-Preview {
  param([string]$Text)
  Write-Host ""
  Write-Host "STOPPED: $Text" -ForegroundColor Red
  Write-Host "Nothing was force-changed. Your files and branches are as they were (see messages above)." -ForegroundColor Red
  exit 1
}

# Native commands write progress to stderr; under 'Stop' Windows PowerShell 5.1 turns that into
# a terminating error. Run them with 'Continue' and judge success by exit code instead.
function Invoke-Native {
  param([string]$Exe, [string[]]$CmdArgs, [string]$WorkDir = $null)
  $prev = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try {
    if ($WorkDir) { Push-Location $WorkDir }
    $lines = & $Exe @CmdArgs 2>&1 | ForEach-Object { "$_" }
    $code = $LASTEXITCODE
  } finally {
    if ($WorkDir) { Pop-Location }
    $ErrorActionPreference = $prev
  }
  return [pscustomobject]@{ Code = $code; Out = (($lines -join "`n").Trim()) }
}

function Invoke-Git {
  param([string[]]$GitArgs, [string]$In = $null, [switch]$AllowFail)
  $dir = $In
  if (-not $dir) { $dir = $script:Repo }
  $r = Invoke-Native -Exe 'git' -CmdArgs (@('-C', $dir) + $GitArgs)
  if ($r.Code -ne 0 -and -not $AllowFail) {
    throw "git $($GitArgs -join ' ') failed (exit $($r.Code)):`n$($r.Out)"
  }
  return $r
}

function Test-PortOpen {
  param([int]$Port)
  $client = New-Object System.Net.Sockets.TcpClient
  try {
    $async = $client.BeginConnect('127.0.0.1', $Port, $null, $null)
    $ok = $async.AsyncWaitHandle.WaitOne(400)
    if ($ok -and $client.Connected) { return $true }
    return $false
  } catch { return $false } finally { $client.Close() }
}

function Get-EnvNames {
  param([string]$File)
  $names = @{}
  if (-not (Test-Path -LiteralPath $File)) { return $names }
  foreach ($line in (Get-Content -LiteralPath $File)) {
    if ($line -match '^\s*([A-Za-z0-9_]+)\s*=\s*(.*)$') {
      $value = $Matches[2].Trim().Trim('"').Trim("'")
      if ($value.Length -gt 0) { $names[$Matches[1]] = $true }   # value is never stored or printed
    }
  }
  return $names
}

function Test-NeedInstall {
  param([string]$Dir)
  $modules = Join-Path $Dir 'node_modules'
  if (-not (Test-Path -LiteralPath $modules)) { return $true }
  $stamp = Join-Path $modules '.package-lock.json'
  $lock  = Join-Path $Dir 'package-lock.json'
  if ((Test-Path -LiteralPath $stamp) -and (Test-Path -LiteralPath $lock)) {
    if ((Get-Item -LiteralPath $lock).LastWriteTimeUtc -gt (Get-Item -LiteralPath $stamp).LastWriteTimeUtc) { return $true }
  }
  return $false
}

function Install-Deps {
  param([string]$Dir, [string]$Label)
  if ($SkipInstall) { Say "  $Label dependencies: skipped (-SkipInstall)" 'DarkGray'; return }
  if (-not (Test-NeedInstall $Dir)) { Say "  $Label dependencies: already up to date" 'Green'; return }
  Say "  $Label dependencies: installing (this can take a minute)..." 'Yellow'
  $npm = 'npm'
  $cmd = Get-Command 'npm.cmd' -ErrorAction SilentlyContinue
  if ($cmd) { $npm = $cmd.Source }
  $mode = 'install'
  if (Test-Path -LiteralPath (Join-Path $Dir 'package-lock.json')) { $mode = 'ci' }
  $r = Invoke-Native -Exe $npm -CmdArgs @($mode, '--no-audit', '--no-fund') -WorkDir $Dir
  if ($r.Code -ne 0 -and $mode -eq 'ci') {
    Warn "npm ci failed; retrying with npm install. (If the output mentions registry.npmmirror.com, that registry is unreachable from your network.)"
    $r = Invoke-Native -Exe $npm -CmdArgs @('install', '--no-audit', '--no-fund') -WorkDir $Dir
  }
  if ($r.Code -ne 0) { Stop-Preview "Installing $Label dependencies failed:`n$($r.Out)" }
  Say "  $Label dependencies: installed" 'Green'
}

# ---------------------------------------------------------------- 1. project
Say "`n== VisualForge preview ==" 'White'
Say "1/8 Checking the project directory"
if (-not (Test-Path -LiteralPath $ProjectDir)) { Stop-Preview "Project directory not found: $ProjectDir" }
$top = Invoke-Git -GitArgs @('rev-parse', '--show-toplevel') -In $ProjectDir -AllowFail
if ($top.Code -ne 0) { Stop-Preview "$ProjectDir is not a Git repository." }
$script:Repo = (Resolve-Path -LiteralPath $ProjectDir).Path
foreach ($marker in @('package.json', 'src\main.jsx', 'server\index.js')) {
  if (-not (Test-Path -LiteralPath (Join-Path $script:Repo $marker))) {
    Stop-Preview "$($script:Repo) does not look like the VisualForge project (missing $marker). Refusing to touch it."
  }
}
$origin = Invoke-Git -GitArgs @('remote', 'get-url', 'origin') -AllowFail
Say "  project : $($script:Repo)"
Say "  origin  : $($origin.Out)" 'DarkGray'

$startBranch = (Invoke-Git -GitArgs @('rev-parse', '--abbrev-ref', 'HEAD')).Out
$startSha    = (Invoke-Git -GitArgs @('rev-parse', '--short', 'HEAD')).Out
$status      = (Invoke-Git -GitArgs @('status', '--porcelain=v1')).Out
$trackedDirty = @()
$untracked = 0
if ($status) {
  foreach ($l in ($status -split "`n")) {
    if ($l.StartsWith('??')) { $untracked++ } elseif ($l.Trim()) { $trackedDirty += $l }
  }
}
Say "  now on  : $startBranch @ $startSha  (tracked changes: $($trackedDirty.Count), untracked files: $untracked)"

# ---------------------------------------------------------------- 2. sources
Say "`n2/8 Finding the latest '$Branch'"
$candidates = @()

$bundle = $BundlePath
if (-not $bundle) {
  $dirs = @()
  if ($env:USERPROFILE) {
    $dirs += (Join-Path $env:USERPROFILE 'Downloads')
    $dirs += (Join-Path $env:USERPROFILE 'Desktop')
  }
  $dirs += (Split-Path -Parent $script:Repo)
  $found = @()
  foreach ($d in $dirs) {
    if (Test-Path -LiteralPath $d) {
      $found += Get-ChildItem -LiteralPath $d -Filter 'visualforge-claude-cinematic-redesign*.bundle' -File -ErrorAction SilentlyContinue
    }
  }
  if ($found.Count -gt 0) { $bundle = ($found | Sort-Object LastWriteTime -Descending | Select-Object -First 1).FullName }
}
if ($bundle) {
  if (-not (Test-Path -LiteralPath $bundle)) { Stop-Preview "Bundle not found: $bundle" }
  $v = Invoke-Git -GitArgs @('bundle', 'verify', $bundle) -AllowFail
  if ($v.Code -ne 0) { Stop-Preview "The bundle cannot be applied to this repository (it needs commits you do not have):`n$($v.Out)" }
  $f = Invoke-Git -GitArgs @('fetch', '--quiet', $bundle, $Branch) -AllowFail
  if ($f.Code -eq 0) {
    $sha = (Invoke-Git -GitArgs @('rev-parse', 'FETCH_HEAD')).Out
    $candidates += [pscustomobject]@{ Label = "bundle ($bundle)"; Sha = $sha }
    Say "  bundle  : $bundle -> $($sha.Substring(0,7))" 'Green'
  } else { Warn "Bundle does not contain '$Branch': $($f.Out)" }
} else {
  Say "  bundle  : none found (pass -BundlePath to use one)" 'DarkGray'
}

$fo = Invoke-Git -GitArgs @('fetch', '--quiet', 'origin', $Branch) -AllowFail
if ($fo.Code -eq 0) {
  $sha = (Invoke-Git -GitArgs @('rev-parse', 'FETCH_HEAD')).Out
  $candidates += [pscustomobject]@{ Label = 'GitHub (origin)'; Sha = $sha }
  Say "  GitHub  : origin/$Branch -> $($sha.Substring(0,7))" 'Green'
} else {
  Say "  GitHub  : branch not on origin (or offline) - that is expected if it was never pushed" 'DarkGray'
}

$localSha = $null
$lv = Invoke-Git -GitArgs @('rev-parse', '--verify', '--quiet', "refs/heads/$Branch") -AllowFail
if ($lv.Code -eq 0) { $localSha = $lv.Out; Say "  local   : $Branch -> $($localSha.Substring(0,7))" }

if ($candidates.Count -eq 0 -and -not $localSha) { Stop-Preview "The branch exists nowhere: not on GitHub, not in a bundle, not locally. Pass -BundlePath <file>." }

# choose the candidate that contains all the others; otherwise prefer the bundle
$target = $null
foreach ($c in $candidates) {
  $containsAll = $true
  foreach ($o in $candidates) {
    if ($o.Sha -eq $c.Sha) { continue }
    $anc = Invoke-Git -GitArgs @('merge-base', '--is-ancestor', $o.Sha, $c.Sha) -AllowFail
    if ($anc.Code -ne 0) { $containsAll = $false }
  }
  if ($containsAll) { $target = $c; break }
}
if (-not $target -and $candidates.Count -gt 0) {
  Warn "GitHub and the bundle have diverged; using the bundle."
  $target = $candidates | Where-Object { $_.Label -like 'bundle*' } | Select-Object -First 1
  if (-not $target) { $target = $candidates[0] }
}

# ---------------------------------------------------------------- 3. branch
Say "`n3/8 Updating the local branch (fast-forward only)"
$wtList = (Invoke-Git -GitArgs @('worktree', 'list', '--porcelain')).Out
$branchWorktree = $null
$curPath = $null
foreach ($l in ($wtList -split "`n")) {
  if ($l.StartsWith('worktree ')) { $curPath = $l.Substring(9).Trim() }
  elseif ($l.Trim() -eq "branch refs/heads/$Branch") { $branchWorktree = $curPath }
}

if ($target) {
  if (-not $localSha) {
    Invoke-Git -GitArgs @('branch', $Branch, $target.Sha) | Out-Null
    Say "  created local branch from $($target.Label)" 'Green'
  } elseif ($localSha -eq $target.Sha) {
    Say "  local branch is already at the latest commit" 'Green'
  } else {
    $ff = Invoke-Git -GitArgs @('merge-base', '--is-ancestor', $localSha, $target.Sha) -AllowFail
    if ($ff.Code -eq 0) {
      if ($branchWorktree) {
        $wtDirty = (Invoke-Git -GitArgs @('status', '--porcelain=v1', '--untracked-files=no') -In $branchWorktree).Out
        if ($wtDirty) { Stop-Preview "The branch is checked out in '$branchWorktree' which has uncommitted tracked changes. Commit or stash them there first, then re-run." }
        $m = Invoke-Git -GitArgs @('merge', '--ff-only', $target.Sha) -In $branchWorktree -AllowFail
        if ($m.Code -ne 0) { Stop-Preview "Could not fast-forward in '$branchWorktree':`n$($m.Out)" }
        Say "  fast-forwarded in worktree $branchWorktree" 'Green'
      } else {
        Invoke-Git -GitArgs @('update-ref', "refs/heads/$Branch", $target.Sha, $localSha) | Out-Null
        Say "  fast-forwarded local branch" 'Green'
      }
    } else {
      $behind = Invoke-Git -GitArgs @('merge-base', '--is-ancestor', $target.Sha, $localSha) -AllowFail
      if ($behind.Code -eq 0) { Warn "Your local branch is AHEAD of $($target.Label). Using your local commits." }
      else { Stop-Preview "Local '$Branch' and $($target.Label) have diverged. Refusing to overwrite either. Compare with: git log --oneline --graph --all -20" }
    }
  }
}

# ---------------------------------------------------------------- 4. checkout
Say "`n4/8 Choosing where to run"
$RunDir = $script:Repo
if ($branchWorktree) {
  $RunDir = (Resolve-Path -LiteralPath $branchWorktree).Path
  Say "  '$Branch' is checked out in a worktree - previewing from there: $RunDir" 'Green'
  Say "  (your main project directory was not switched)" 'DarkGray'
} elseif ($startBranch -eq $Branch) {
  Say "  already on '$Branch'" 'Green'
} else {
  if ($trackedDirty.Count -gt 0) {
    $stamp = (Get-Date).ToString('yyyyMMdd-HHmmss')
    $script:StashNote = "visualforge-preview auto-stash $stamp (from $startBranch)"
    $s = Invoke-Git -GitArgs @('stash', 'push', '-m', $script:StashNote) -AllowFail
    if ($s.Code -ne 0) { Stop-Preview "Could not stash your tracked changes:`n$($s.Out)" }
    Say "  stashed your tracked changes as: $($script:StashNote)" 'Yellow'
  }
  $sw = Invoke-Git -GitArgs @('switch', $Branch) -AllowFail
  if ($sw.Code -ne 0) {
    if ($script:StashNote) { Invoke-Git -GitArgs @('stash', 'pop') -AllowFail | Out-Null; Say "  restored your stashed changes" 'Yellow' }
    Stop-Preview "Could not switch to '$Branch':`n$($sw.Out)`n(An untracked file may collide with a tracked one. Move it aside, then re-run.)"
  }
  Say "  switched to '$Branch'" 'Green'
}

$head     = (Invoke-Git -GitArgs @('rev-parse', '--short', 'HEAD') -In $RunDir).Out
$headFull = (Invoke-Git -GitArgs @('rev-parse', 'HEAD') -In $RunDir).Out
$subject  = (Invoke-Git -GitArgs @('log', '-1', '--format=%s') -In $RunDir).Out
Say "  running : $Branch @ $head - $subject"
if (-not (Test-Path -LiteralPath (Join-Path $RunDir 'src\components\PageHero.jsx'))) {
  Warn "src\components\PageHero.jsx is missing - this checkout does NOT contain the redesign. You would be previewing old code."
}

# ---------------------------------------------------------------- 5. deps
Say "`n5/8 Dependencies"
Install-Deps -Dir $RunDir -Label 'Web app'
Install-Deps -Dir (Join-Path $RunDir 'server') -Label 'API server'

# clear Vite's pre-bundle cache when the commit changed since the last preview (stale cache = "I see the old site")
$marker = Join-Path $RunDir 'node_modules\.vf-preview-head'
$last = ''
if (Test-Path -LiteralPath $marker) { $last = (Get-Content -LiteralPath $marker -Raw).Trim() }
if ($last -ne $headFull) {
  $viteCache = Join-Path $RunDir 'node_modules\.vite'
  if (Test-Path -LiteralPath $viteCache) { Remove-Item -LiteralPath $viteCache -Recurse -Force; Say "  cleared Vite cache (commit changed since last preview)" 'DarkGray' }
  if (Test-Path -LiteralPath (Join-Path $RunDir 'node_modules')) { Set-Content -LiteralPath $marker -Value $headFull }
}

# ---------------------------------------------------------------- 6. env
Say "`n6/8 Configuration check (names only - values are never shown)"
foreach ($rel in @('.env', 'server\.env')) {
  $dest = Join-Path $RunDir $rel
  $src  = Join-Path $script:Repo $rel
  if (-not (Test-Path -LiteralPath $dest) -and ($RunDir -ne $script:Repo) -and (Test-Path -LiteralPath $src)) {
    Copy-Item -LiteralPath $src -Destination $dest
    Say "  copied $rel from the main project into the worktree (git-ignored file)" 'Yellow'
  }
}
$webNeeded = @('VITE_FIREBASE_API_KEY', 'VITE_FIREBASE_AUTH_DOMAIN', 'VITE_FIREBASE_PROJECT_ID', 'VITE_FIREBASE_STORAGE_BUCKET', 'VITE_FIREBASE_MESSAGING_SENDER_ID', 'VITE_FIREBASE_APP_ID')
$webHave = Get-EnvNames (Join-Path $RunDir '.env')
foreach ($k in (Get-EnvNames (Join-Path $RunDir '.env.local')).Keys) { $webHave[$k] = $true }
$webMissing = @($webNeeded | Where-Object { -not $webHave.ContainsKey($_) })
if ($webMissing.Count -eq 0) { Say "  web .env   : all Firebase settings present" 'Green' }
else {
  Warn "web .env is missing: $($webMissing -join ', ')"
  Warn "The pages will load, but films (Firestore) and admin sign-in will not work until you add them to $RunDir\.env"
}
$apiNeeded = @('FIREBASE_PROJECT_ID', 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY', 'PUBLITIO_API_KEY', 'PUBLITIO_API_SECRET', 'VIMEO_ACCESS_TOKEN', 'RESEND_API_KEY', 'CONTACT_TO_EMAIL', 'CONTACT_FROM_EMAIL')
$apiHave = Get-EnvNames (Join-Path $RunDir 'server\.env')
$apiMissing = @($apiNeeded | Where-Object { -not $apiHave.ContainsKey($_) })
if ($apiMissing.Count -eq 0) { Say "  server .env: all settings present" 'Green' }
else { Warn "server\.env is missing: $($apiMissing -join ', ')  (uploads, admin actions and the contact form need these)" }

# ---------------------------------------------------------------- 7. start
Say "`n7/8 Starting the preview"
$logDir = Join-Path ([System.IO.Path]::GetTempPath()) 'visualforge-preview'
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$npmExe = 'npm'
$npmCmd = Get-Command 'npm.cmd' -ErrorAction SilentlyContinue
if ($npmCmd) { $npmExe = $npmCmd.Source }
$nodeExe = (Get-Command 'node' -ErrorAction Stop).Source
$winStyle = @{}
if ($env:OS -eq 'Windows_NT') { $winStyle['WindowStyle'] = 'Hidden' }

if ($NoServer) {
  Say "  API server: not started (-NoServer)" 'DarkGray'
} elseif (Test-PortOpen $ApiPort) {
  Warn "Something is already listening on port $ApiPort. It was NOT started by this script and is left untouched."
  Warn "The preview's /api calls will go to it. If that is another project (e.g. Veyra), stop it yourself or use -NoServer."
} else {
  $apiOut = Join-Path $logDir 'api.out.log'
  $apiErr = Join-Path $logDir 'api.err.log'
  $p = Start-Process -FilePath $nodeExe -ArgumentList 'index.js' -WorkingDirectory (Join-Path $RunDir 'server') `
        -RedirectStandardOutput $apiOut -RedirectStandardError $apiErr -PassThru @winStyle
  $script:Started += [pscustomobject]@{ Name = 'API server'; Pid = $p.Id }
  Start-Sleep -Seconds 4
  if ($p.HasExited) {
    $tail = ''
    if (Test-Path -LiteralPath $apiErr) { $tail = (Get-Content -LiteralPath $apiErr -Tail 8) -join "`n" }
    Warn "The API server exited immediately (usually a missing server\.env value). Last log lines:`n$tail"
    $script:Started = @($script:Started | Where-Object { $_.Pid -ne $p.Id })
  } else { Say "  API server started on port $ApiPort (pid $($p.Id))" 'Green' }
}

$port = $PreferredPort
$limit = $PreferredPort + 30
while ((Test-PortOpen $port) -and $port -lt $limit) { $port++ }
if (Test-PortOpen $port) { Stop-Preview "No free port between $PreferredPort and $limit." }
$webOut = Join-Path $logDir 'web.out.log'
$webErr = Join-Path $logDir 'web.err.log'
$viteArgs = 'run dev -- --host 127.0.0.1 --port ' + $port + ' --strictPort'
$wp = Start-Process -FilePath $npmExe -ArgumentList $viteArgs -WorkingDirectory $RunDir `
        -RedirectStandardOutput $webOut -RedirectStandardError $webErr -PassThru @winStyle
$script:Started += [pscustomobject]@{ Name = 'Web preview'; Pid = $wp.Id }
Say "  web preview starting on port $port (pid $($wp.Id))"

$url = "http://127.0.0.1:$port/"
$ready = $false
for ($i = 0; $i -lt 60; $i++) {
  Start-Sleep -Seconds 1
  if ($wp.HasExited) { break }
  try {
    $resp = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 3
    if ($resp.StatusCode -eq 200) { $ready = $true; break }
  } catch { }
}
if (-not $ready) {
  $tail = ''
  foreach ($f in @($webErr, $webOut)) { if (Test-Path -LiteralPath $f) { $tail += ((Get-Content -LiteralPath $f -Tail 12) -join "`n") + "`n" } }
  Stop-Preview "The web preview did not become ready. Last log lines:`n$tail"
}

# ---------------------------------------------------------------- 8. verify + open
Say "`n8/8 Verifying what is being served"
$served = $false
try {
  $r = Invoke-WebRequest -Uri ($url + 'src/components/PageHero.jsx') -UseBasicParsing -TimeoutSec 5
  if ($r.StatusCode -eq 200 -and $r.Content -match 'ph__grid') { $served = $true }
} catch { }
if ($served) { Say "  redesign code is being served by this preview: YES" 'Green' }
else { Warn "Could not confirm the redesign files are being served. Check that you are on the right branch." }

if (-not $NoBrowser) { Start-Process $url }

Write-Host ""
Say "======================== PREVIEW READY ========================" 'Green'
Say "  URL      : $url" 'White'
Say "  Branch   : $Branch"
Say "  Commit   : $head  ($headFull)"
Say "  Folder   : $RunDir"
Say "  Check    : a small badge at the bottom-left of the page should read:"
Say "             VisualForge . $Branch @ $head" 'White'
Say "             If it shows anything else, you are looking at a different build or a cached tab (hard-refresh: Ctrl+F5)."
Say "  Logs     : $logDir"
foreach ($s in $script:Started) { Say "  Started  : $($s.Name), pid $($s.Pid)" }
Write-Host ""
Say "To stop ONLY what this script started:" 'Yellow'
foreach ($s in $script:Started) {
  if ($env:OS -eq 'Windows_NT') { Say "  taskkill /PID $($s.Pid) /T /F      # $($s.Name)" }
  else { Say "  kill $($s.Pid)      # $($s.Name)" }
}
if ($script:StashNote) {
  Write-Host ""
  Say "Your tracked changes from '$startBranch' were stashed ('$($script:StashNote)')." 'Yellow'
  Say "To go back:  git -C `"$($script:Repo)`" switch $startBranch ; git -C `"$($script:Repo)`" stash pop"
}
Say "Nothing was merged to main and nothing was pushed." 'DarkGray'
