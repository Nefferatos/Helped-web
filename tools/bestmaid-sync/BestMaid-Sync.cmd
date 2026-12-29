@echo off
setlocal
cd /d "%~dp0"
:menu
echo.
echo Rinzin Agency - BestMaid sync
echo 1. Sign in to both sites and preview
echo 2. Preview again
echo 3. Open latest report
echo 4. Apply current BestMaid data once
echo 5. Enable daily updates at midnight
echo 6. Set midnight task to preview only
echo 7. Remove midnight task
echo 8. Exit
choice /c 12345678 /n /m "Select 1-8 "
set "pick=%errorlevel%"
if "%pick%"=="8" exit /b
if "%pick%"=="1" node run.cjs setup
if "%pick%"=="2" node run.cjs preview
if "%pick%"=="3" if exist "%LOCALAPPDATA%\RinzinBestMaid\latest.jsonl" notepad.exe "%LOCALAPPDATA%\RinzinBestMaid\latest.jsonl"
if "%pick%"=="4" (
 choice /m "Fetch again and write changes to the live Maid List now"
 if not errorlevel 2 node run.cjs apply
)
if "%pick%"=="5" (
 choice /m "Allow live Maid List changes every midnight"
 if not errorlevel 2 powershell.exe -NoProfile -File schedule.ps1 apply
)
if "%pick%"=="6" powershell.exe -NoProfile -File schedule.ps1 preview
if "%pick%"=="7" powershell.exe -NoProfile -File schedule.ps1 remove
goto menu
