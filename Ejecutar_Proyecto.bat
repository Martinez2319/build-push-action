@echo off
setlocal
cd /d "%~dp0"
title Proyecto Docker Build Push Action - IDSM41
echo ============================================================
echo   Docker Build Push Action - Demostracion local IDSM41
echo ============================================================
echo Este proyecto es una accion de GitHub, sin interfaz grafica.
echo Se verificara el codigo y se ejecutara el contenedor de ejemplo.
echo.
where node >nul 2>&1
if errorlevel 1 goto falta_node
where corepack >nul 2>&1
if errorlevel 1 goto falta_corepack
if not exist "node_modules\vitest" (
  echo Instalando dependencias del proyecto...
  call corepack yarn install --immutable
  if errorlevel 1 goto error
)
echo [1/5] Comprobando formato y calidad del codigo...
call corepack yarn lint
if errorlevel 1 goto error
echo [2/5] Comprobando tipos de TypeScript...
call corepack yarn exec tsc --noEmit
if errorlevel 1 goto error
echo [3/5] Ejecutando pruebas del proyecto...
call corepack yarn test
if errorlevel 1 goto error
echo [4/5] Compilando la accion...
call corepack yarn build
if errorlevel 1 goto error
echo [5/5] Construyendo y ejecutando la demostracion Docker...
node scripts/run-local-demo.mjs
if errorlevel 1 goto error
echo.
echo CORRECTO: comprobaciones y demostracion completadas.
echo Gemini se prueba por separado en GitHub Actions con su secreto.
if /i not "%~1"=="--sin-pausa" pause
exit /b 0
:falta_node
echo ERROR: se requiere Node.js 24 instalado y disponible en PATH.
goto error
:falta_corepack
echo ERROR: se requiere Corepack para usar la version de Yarn del proyecto.
:error
echo.
echo No se completo la ejecucion. Revisa el error mostrado arriba.
if /i not "%~1"=="--sin-pausa" pause
exit /b 1
