@echo off
rem Starts a new explorable:   new pendulum
cd /d "%~dp0"
set "name=%~1"
if "%name%"=="" set /p "name=What should it be called? (one lowercase word, like pendulum) "
if "%name%"=="" exit /b 1
if exist "play\%name%.js" (echo There's already a play\%name%.js. & pause & exit /b 1)
powershell -NoProfile -Command "$t = [IO.File]::ReadAllText('play\_template.js'); [IO.File]::WriteAllText((Join-Path $pwd 'play\%name%.js'), $t.Replace('NAME', '%name%'))"
echo Made play\%name%.js. Open that file and change things; run preview.bat %name% to watch it.
