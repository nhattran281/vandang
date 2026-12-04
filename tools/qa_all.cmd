@echo off
setlocal
rem QA tong: nhanh (mac dinh) hoac day_du. Co the dat QA_PYTHON va CHROME.
node "%~dp0qa_summary.js" %*
exit /b %errorlevel%
