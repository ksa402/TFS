@echo off
title Excel to PDF Web App

echo Setting up the environment...
:: Install required python packages quietly
pip install Flask pywin32 --quiet

echo Starting Python Server in the background...
:: Start the Flask app in a separate command window
start "Flask Server" cmd /c "python app.py"

:: Wait 3 seconds to let the server boot up
timeout /t 3 >nul

echo Opening browser...
start http://127.0.0.1:5000

exit