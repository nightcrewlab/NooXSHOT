@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
title NooXSHOT - Paketleme

echo.
echo  ===============================================
echo   NooXSHOT kurulum paketi hazirlaniyor
echo   (yalnizca paketler, GitHub'a hicbir sey yuklemez)
echo  ===============================================
echo.

where node >nul 2>&1
if errorlevel 1 (
  echo [HATA] Node.js bulunamadi. https://nodejs.org adresinden Node.js 20+ kurun.
  goto :fail
)

echo [1/3] Bagimliliklar kuruluyor (npm install)...
call npm install --no-audit --no-fund
if errorlevel 1 goto :fail

echo.
echo [2/3] Eski dist klasoru temizleniyor...
if exist "dist" rmdir /s /q "dist"

echo.
echo [3/3] Windows kurulum dosyasi olusturuluyor (electron-builder)...
call npx electron-builder --win nsis --x64 --publish never
if errorlevel 1 goto :fail

echo.
echo  ===============================================
echo   TAMAM. dist klasorunde olusan dosyalar:
echo  ===============================================
dir /b "dist\*.exe" "dist\*.blockmap" "dist\latest.yml" 2>nul
echo.
echo  GitHub Release'e su 3 dosyayi yukleyin (otomatik guncelleme icin hepsi gerekli):
echo    - NooXSHOT-Setup-SURUM.exe
echo    - NooXSHOT-Setup-SURUM.exe.blockmap
echo    - latest.yml
echo  Release etiketi package.json'daki surumle ayni olmali (ornek: v1.2.0).
echo.
start "" "%~dp0dist"
pause
exit /b 0

:fail
echo.
echo [HATA] Paketleme tamamlanamadi. Yukaridaki mesajlara bakin.
pause
exit /b 1
