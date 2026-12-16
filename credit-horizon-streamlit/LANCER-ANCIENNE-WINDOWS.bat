@echo off
cd /d "%~dp0"
py -m pip install -r requirements.txt
py -m streamlit run app_classique.py
pause
