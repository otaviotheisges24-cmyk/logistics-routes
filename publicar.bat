@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo ==========================================
echo   Publicando RotaClientes no GitHub/Vercel
echo ==========================================
echo.

echo [1/3] Validando build de producao...
call npm.cmd run build
if errorlevel 1 (
  echo.
  echo ERRO no build! Publicacao cancelada.
  pause
  exit /b 1
)

echo.
echo [2/3] Salvando alteracoes no Git...
git add .
git diff --cached --quiet
if %errorlevel%==0 (
  echo Nenhuma alteracao nova para enviar.
  pause
  exit /b 0
)

git commit -m "Atualizacao automatica %date% %time:~0,5%"
if errorlevel 1 (
  echo.
  echo ERRO ao criar commit.
  pause
  exit /b 1
)

echo.
echo [3/3] Enviando para o GitHub (Vercel atualiza automaticamente)...
git push
if errorlevel 1 (
  echo.
  echo ERRO ao enviar para o GitHub.
  pause
  exit /b 1
)

echo.
echo ==========================================
echo   Publicado com sucesso!
echo   Aguarde ~20s e recarregue o site na Vercel.
echo ==========================================
pause
