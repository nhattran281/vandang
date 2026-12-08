@echo off
rem ===== Van Dang - chay bot choi thu tren may Windows (tuan 9 muc 4: them Ch.4, Ch.5; tuan 10 muc 1: them Ch.6; tuan 10 muc 2: them Ch.7; tuan 10 muc 3b-2: them Ch.8 ca 2 hiep) =====
rem Chep file nay vao C:\Users\PC\VanDang roi bam dup. Can Node LTS + Chrome, khong can Git.
rem Tai ban main moi nhat (zip) -> cai Playwright (lan dau) -> chay bot tung chuong Ch.1 -> Ch.8,
rem moi chuong toi da 20 phut (BOT_MAX_MS; rieng Ch.8 40 phut) -> ghi ket qua vao ket_qua_bot.txt, cuoi file co dong tong ket thang X/8.
rem Ch.5 - Ch.8 bot tu dung doi chuan (doi bang BOT_TEAM=mau).
setlocal
cd /d "%~dp0"
set CHROME=C:\Program Files\Google\Chrome\Application\chrome.exe
if not exist "%CHROME%" set CHROME=C:\Program Files (x86)\Google\Chrome\Application\chrome.exe
set BOT_MAX_MS=1200000
rem Ch.8 co 2 hiep + cutscene: 40 phut
set BOT_MAX_MS_CH8=2400000

echo [1/3] Tai ban moi nhat tu GitHub...
powershell -NoProfile -Command "Invoke-WebRequest -Uri https://github.com/nhattran281/vandang/archive/refs/heads/main.zip -OutFile vandang.zip; if (Test-Path vandang-main) { Remove-Item -Recurse -Force vandang-main }; Expand-Archive vandang.zip -DestinationPath . -Force"
if errorlevel 1 ( echo Loi tai zip & pause & exit /b 1 )

echo [2/3] Cai Playwright (chi lan dau)...
if not exist node_modules\playwright call npm install --no-save playwright >nul
if not exist vandang-main\node_modules mklink /J vandang-main\node_modules node_modules >nul

echo [3/3] Chay bot...
echo Ket qua bot %date% %time% > ket_qua_bot.txt
for %%C in (ch1 ch2 ch3 ch4 ch5 ch6 ch7 ch8) do (
  echo --- %%C ---
  echo --- %%C --- >> ket_qua_bot.txt
  set BOT_CH=%%C
  call :chay %%C
)
node vandang-main\tools\bot_tong_ket.js >> ket_qua_bot.txt 2>&1
echo Xong. Xem ket_qua_bot.txt
type ket_qua_bot.txt
pause
exit /b 0

:chay
set BOT_CH=%1
set BOT_MAX_MS=1200000
if /I "%1"=="ch8" set BOT_MAX_MS=%BOT_MAX_MS_CH8%
node vandang-main\tools\bot_play.js 42 >> ket_qua_bot.txt 2>&1
exit /b 0
