@echo off
setlocal
set "HERE=%~dp0"
set "PYTHONPATH=%HERE%.."
cd /d "%HERE%..\..\.."
where py >nul 2>&1
if %errorlevel%==0 (
  py -3 -m sim_data_launcher gui
  exit /b %errorlevel%
)
python -m sim_data_launcher gui
