@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0app"
set "GARAGE_NODE=..\tools\runtime\node.exe"
if not exist "%GARAGE_NODE%" set "GARAGE_NODE=node"
"%GARAGE_NODE%" serve.mjs --open
if errorlevel 1 (
  echo.
  echo 启动没有成功，请把上面的提示发给制作助手。
  pause
)
endlocal
