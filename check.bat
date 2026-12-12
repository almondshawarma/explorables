@echo off
rem Checks the physics in every explorable, and writes their equations to EQUATIONS.md.
cd /d "%~dp0"
node scripts\check.mjs
pause
