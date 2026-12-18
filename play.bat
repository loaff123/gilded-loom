@echo off
setlocal
cd /d "%~dp0" || exit /b 1
if not exist "dist\index.html" (
    echo Building Gilded Loom...
    call pnpm.cmd run build
    if errorlevel 1 goto failed
)
node scripts\serve.mjs --play
if errorlevel 1 goto failed
exit /b 0

:failed
echo Unable to launch. Check Node.js and run pnpm.cmd install --frozen-lockfile before the first build.
if not defined GILDED_LOOM_SMOKE pause
exit /b 1
