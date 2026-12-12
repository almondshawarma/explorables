@echo off
rem Opens every explorable in your browser. Edit a file in play\, save it, and the page reloads by itself. Ctrl+C here to stop.
cd /d "%~dp0"
start "" http://localhost:4400/preview.html#%1
python scripts\serve.py
