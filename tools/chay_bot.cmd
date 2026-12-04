@echo off
rem ===== Van Dang - chay bot choi thu tren may Windows (tuan 9 muc 4: them Ch.4, Ch.5; tuan 10 muc 1: them Ch.6; tuan 10 muc 2: them Ch.7) =====
rem Chep file nay vao C:\Users\PC\VanDang roi bam dup. Can Node LTS + Chrome, khong can Git.
rem Tai ban main moi nhat (zip) -> cai Playwright (lan dau) -> chay bot tung chuong Ch.1 -> Ch.7,
rem moi chuong toi da 8 phut (BOT_MAX_MS; tuan 10: Ch.6, Ch.7 dai hon) -> ghi ket qua vao ket_qua_bot.txt.
setlocal
cd /d "%~dp0"
set CHROME=C:\Program Files\Google\Chrome\Application\chrome.exe
if not exist "%CHROME%" set CHROME=C:\Program Files (x86)\Google\Chrome\Application\chrome.exe
set BOT_MAX_MS=480000

echo [1/3] Tai ban moi nhat tu GitHub...
powershell -NoProfile -Command "Invoke-WebRequest -Uri https://github.com/nhattran281/vandang/archive/refs/heads/main.zip -OutFile vandang.zip; if (Test-Path vandang-main) { Remove-Item -Recurse -Force vandang-main }; Expand-Archive vandang.zip -DestinationPath . -Force"
if errorlevel 1 ( echo Loi tai zip & pause & exit /b 1 )

echo [2/3] Cai Playwright (chi lan dau)...
if not exist node_modules\playwright call npm install --no-save playwright >nul
if not exist vandang-main\node_modules mklink /J vandang-main\node_modules node_modules >nul

echo [3/3] Chay bot...
echo Ket qua bot %date% %time% > ket_qua_bot.txt
for %%C in (ch1 ch2 ch3 ch4 ch5 ch6 ch7) do (
  echo --- %%C ---
  echo --- %%C --- >> ket_qua_bot.txt
  set BOT_CH=%%C
  call :chay %%C
)
echo Xong. Xem ket_qua_bot.txt
type ket_qua_bot.txt
pause
exit /b 0

:chay
set BOT_CH=%1
node vandang-main\tools\bot_play.js 42 >> ket_qua_bot.txt 2>&1
exit /b 0
