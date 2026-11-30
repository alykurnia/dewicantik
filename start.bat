@echo off
title IoT Device Mapping & Management System
cd /d "%~dp0"
echo Starting IoT Device Mapping & Management System...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1" -Port 8080
pause
