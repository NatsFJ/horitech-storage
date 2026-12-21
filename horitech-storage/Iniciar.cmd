@echo off
cd /d "%~dp0server"
node --env-file=.env lan.js
if errorlevel 1 pause
