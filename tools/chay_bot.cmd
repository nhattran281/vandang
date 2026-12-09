@echo off
rem ===== Van Dang - chay bot choi thu tren Windows (T12-10) =====
rem Chep chay_bot.cmd + chay_bot.ps1 vao mot thu muc rieng (vd C:\Users\PC\VanDang), bam dup file nay. Can Node LTS + Chrome, khong can Git.
rem Chay rieng mot chuong: chay_bot.cmd ch6. Moi viec nam trong chay_bot.ps1 (tai main, cai Playwright, ch1->ch8, ket_qua_bot.txt, tu cap nhat).
chcp 65001 >nul
cd /d "%~dp0"
rem Mot dong duy nhat: cmd doc het dong nay truoc khi chay nen ps1 co the ghi de file nay an toan.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0chay_bot.ps1" %* & if not defined NOPAUSE pause & exit /b
