@echo off

REM Activate venv and start Django
start cmd /k "cd /d G:\runnisng_Project\login_data_Crm\backend && ..\venv\Scripts\activate && python manage.py runserver 0.0.0.0:8000"

REM Start Vite
start cmd /k "cd /d G:\runnisng_Project\login_data_Crm\frontend && npm install && npm run dev -- --host"

exit