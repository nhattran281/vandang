# Van Dang - chay bot choi thu tren Windows (T12-10). Goi tu chay_bot.cmd (bam dup), hoac:
#   powershell -NoProfile -ExecutionPolicy Bypass -File chay_bot.ps1 [ch1 ch2 ...]
# Can Node LTS + Google Chrome, khong can Git. Chep chay_bot.cmd + chay_bot.ps1 vao mot thu muc rieng (vd C:\Users\PC\VanDang).
# Viec lam: tai main (zip) -> cai Playwright lan dau (giu node_modules) -> chay bot ch1..ch8 tuan tu (moi chuong toi da 1200 s, Ch.8 2400 s;
# ch5..ch8 dung doi chuan BOT_TEAM=chuan) -> ghi ket_qua_bot.txt (UTF-8, khong BOM), dong cuoi "thang X/8" -> tu cap nhat 2 file nay tu tools/ cua ban vua tai.
# File nay chi dung ky tu ASCII de PowerShell 5.1 doc dung moi ma trang.
param([string[]]$Chapters)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$utf8 = New-Object System.Text.UTF8Encoding($false)
try { [Console]::OutputEncoding = $utf8 } catch { }
$root = $PSScriptRoot
Set-Location $root
$report = Join-Path $root 'ket_qua_bot.txt'
function Say([string]$msg) { Write-Host $msg }
function Log([string]$msg) { [IO.File]::AppendAllText($report, $msg + "`r`n", $utf8) }
function Fail([string]$msg) { Write-Host ('LOI: ' + $msg) -ForegroundColor Red; exit 1 }

# --- Chrome, Node ---
$chrome = $env:CHROME
if (-not $chrome -or -not (Test-Path $chrome)) {
  $chrome = @("$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe", "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe") |
    Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
}
if (-not $chrome) { Fail 'Khong thay Google Chrome. Cai Chrome hoac dat bien CHROME tro toi chrome.exe.' }
$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) { Fail 'Khong thay Node.js. Cai Node LTS tu nodejs.org roi chay lai.' }
$env:CHROME = $chrome

# --- 1/3 Tai main (zip) ---
Say '[1/3] Tai ban main moi nhat tu GitHub...'
$zip = Join-Path $root 'vandang.zip'
$src = Join-Path $root 'vandang-main'
try {
  Invoke-WebRequest -Uri 'https://github.com/nhattran281/vandang/archive/refs/heads/main.zip' -OutFile $zip -UseBasicParsing
  if (Test-Path $src) { Remove-Item -Recurse -Force $src }
  Expand-Archive -Path $zip -DestinationPath $root -Force
} catch { Fail ('Khong tai / giai nen duoc zip: ' + $_.Exception.Message) }
if (-not (Test-Path (Join-Path $src 'tools\bot_play.js'))) { Fail 'Zip khong co tools\bot_play.js.' }

# --- 2/3 Playwright (chi lan dau; node_modules nam ngoai vandang-main nen khong mat khi tai lai) ---
Say '[2/3] Kiem tra Playwright...'
if (-not (Test-Path (Join-Path $root 'node_modules\playwright'))) {
  & npm.cmd install --no-save playwright | Out-Null
  if ($LASTEXITCODE -ne 0) { Fail 'npm install playwright that bai.' }
}
$nm = Join-Path $src 'node_modules'
if (-not (Test-Path $nm)) { New-Item -ItemType Junction -Path $nm -Target (Join-Path $root 'node_modules') | Out-Null }

# --- Tu cap nhat chinh no (co hieu luc tu lan chay sau; ban dang chay da duoc doc xong) ---
foreach ($f in 'chay_bot.ps1', 'chay_bot.cmd') {
  $new = Join-Path $src ('tools\' + $f); $old = Join-Path $root $f
  if ((Test-Path $new) -and ((Get-FileHash $new).Hash -ne (Get-FileHash $old -ErrorAction SilentlyContinue).Hash)) {
    try { Copy-Item -Force $new $old; Say ('Da cap nhat ' + $f + ' tu tools\ (co hieu luc lan chay sau).') } catch { Say ('Khong cap nhat duoc ' + $f + ': ' + $_.Exception.Message) }
  }
}

# --- 3/3 Chay bot tuan tu ---
if (-not $Chapters -or $Chapters.Count -eq 0) { $Chapters = 1..8 | ForEach-Object { "ch$_" } }
[IO.File]::WriteAllText($report, ('Ket qua bot ' + (Get-Date -Format 'yyyy-MM-dd HH:mm:ss') + "`r`n"), $utf8)
$bot = Join-Path $src 'tools\bot_play.js'
$out = Join-Path $root 'bot_out.tmp'; $err = Join-Path $root 'bot_err.tmp'
foreach ($ch in $Chapters) {
  if ($ch -notmatch '^ch[1-8]$') { Fail ('Chuong khong hop le: ' + $ch + ' (dung ch1 ... ch8)') }
  $sec = 1200; if ($ch -eq 'ch8') { $sec = 2400 }
  $env:BOT_CH = $ch
  $env:BOT_MAX_MS = [string]($sec * 1000)
  if ($ch -match '^ch[5-8]$') { $env:BOT_TEAM = 'chuan' } else { $env:BOT_TEAM = 'mau' }
  Say ('--- ' + $ch + ' (doi ' + $env:BOT_TEAM + ', toi da ' + $sec + ' s) ---')
  Log ('--- ' + $ch + ' ---')
  Remove-Item -Force $out, $err -ErrorAction SilentlyContinue
  $p = Start-Process -FilePath $node.Source -ArgumentList @('"' + $bot + '"', '42') -WorkingDirectory $src -NoNewWindow -PassThru -RedirectStandardOutput $out -RedirectStandardError $err
  # bot tu dung va ghi bao cao khi het BOT_MAX_MS; them 120 s roi moi ngat cung
  if (-not $p.WaitForExit(($sec + 120) * 1000)) {
    Log ('NGAT: qua ' + ($sec + 120) + ' s')
    & taskkill.exe /PID $p.Id /T /F | Out-Null
  }
  foreach ($f in $out, $err) { if (Test-Path $f) { $t = [IO.File]::ReadAllText($f, $utf8); if ($t.Trim().Length) { [IO.File]::AppendAllText($report, $t.TrimEnd() + "`r`n", $utf8) } } }
  if (Test-Path $out) { $last = (Get-Content -Tail 1 -Encoding UTF8 $out); if ($last) { Say ('  ' + $last) } }
}
Remove-Item -Force $out, $err -ErrorAction SilentlyContinue
$sum = & $node.Source (Join-Path $src 'tools\bot_tong_ket.js') 2>&1 | Out-String
Log $sum.TrimEnd()   # dong cuoi cua ket_qua_bot.txt: "TONG KET: thang X/8 ..."
Say ''
Say 'Xong. Ket qua trong ket_qua_bot.txt:'
Say $sum.TrimEnd()
