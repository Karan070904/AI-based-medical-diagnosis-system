@echo off
rem Double-click to start the app after setup.bat has run once.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start.ps1"
if errorlevel 1 pause
