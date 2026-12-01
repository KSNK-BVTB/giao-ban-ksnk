@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo ==================================================
echo   CAP NHAT CODE LEN GITHUB & CLOUDFLARE PAGES
echo ==================================================
echo.

git status --short
echo.

set /p MSG=Nhap mo ta thay doi (nhan Enter de dung mac dinh): 
if "%MSG%"=="" set MSG=cap nhat web %date% %time:~0,5%

echo.
echo [1/3] Dang chuan bi file...
git add -A

echo [2/3] Dang luu phien ban (commit)...
git commit -m "%MSG%"

echo [3/3] Dang day len GitHub...
git push

echo.
if %errorlevel%==0 (
    echo [THANH CONG] Da day code len GitHub!
    echo Cloudflare Pages se tu dong cap nhat web trong 1-2 phut.
) else (
    echo [LOI] Co loi xay ra khi day code. Vui long kiem tra lai!
)
echo.
pause
