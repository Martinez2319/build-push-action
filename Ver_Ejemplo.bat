@echo off
setlocal
cd /d "%~dp0"
title Tienda de ejemplo Docker - IDSM41
echo Construyendo y arrancando la tienda dentro de Docker...
node scripts/start-web-example.mjs
if errorlevel 1 (
  echo No se pudo iniciar la demostracion.
  pause
  exit /b 1
)
set /p EXAMPLE_URL=<artifacts\web-example-url.txt
if /i not "%~1"=="--sin-navegador" start "" "%EXAMPLE_URL%"
echo.
echo Abre %EXAMPLE_URL% y cambia las cantidades para probarla.
echo El contenedor seguira funcionando al cerrar esta ventana.
if /i not "%~1"=="--sin-navegador" pause
exit /b 0
