@echo off
REM Builds dist\Phycit\Phycit.exe as a folder build. Folder builds start faster
REM than single-file builds, because nothing is unpacked to a temp folder on launch.
REM Run from the project folder after: pip install -e ".[dev]"

pip install pyinstaller || goto :error

pyinstaller --noconfirm --onedir --windowed --name Phycit ^
    --paths src ^
    --icon src\phycit\assets\phycit.ico ^
    --add-data "src\phycit\assets;phycit\assets" ^
    --add-data "src\phycit\web;phycit\web" ^
    --exclude-module tkinter ^
    --exclude-module unittest ^
    --exclude-module doctest ^
    --exclude-module pydoc ^
    src\phycit\app.py || goto :error

echo.
echo Build complete: dist\Phycit\Phycit.exe
echo To share it, zip the whole dist\Phycit folder.
exit /b 0

:error
echo.
echo Build failed. Check the messages above.
exit /b 1
