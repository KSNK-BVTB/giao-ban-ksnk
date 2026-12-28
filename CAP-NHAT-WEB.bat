@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo ==================================================
echo   CAP NHAT CODE LEN GITHUB ^& CLOUDFLARE PAGES
echo ==================================================
echo.

git status --short
echo.

set "RAW_MSG="
set /p "RAW_MSG=Nhap mo ta thay doi (nhan Enter de dung mac dinh): "

if defined RAW_MSG set "RAW_MSG=%RAW_MSG:"='%"
set "MSG="
if defined RAW_MSG for /f "tokens=* delims= " %%a in ("%RAW_MSG%") do set "MSG=%%a"
if not defined MSG set "MSG=cap nhat web %date% %time:~0,5%"

echo.
echo [1/3] Dang kiem tra file nhay cam va chuan bi file...
git ls-files --others --exclude-standard | findstr /I /R "^\.env \.key$ ^Chu-ky/" >nul 2>&1
if %errorlevel%==0 (
    echo [CANH BAO] Phat hien file nhay cam ^(.env / *.key / Chu-ky/^) chua duoc loai tru!
    echo Hay kiem tra lai .gitignore truoc khi day len GitHub.
    pause
    exit /b 1
)
git add -A
if errorlevel 1 (
    echo [LOI] Khong the chuan bi file ^(git add^). Vui long kiem tra lai!
    pause
    exit /b 1
)

git diff --cached --quiet
if %errorlevel%==0 (
    echo [THONG BAO] Khong co thay doi nao moi de cap nhat len GitHub.
    pause
    exit /b 0
)

echo [2/3] Dang luu phien ban ^(commit^): "%MSG%"
git commit -m "%MSG%"
if errorlevel 1 (
    echo.
    echo [LOI] Luu phien ban ^(git commit^) that bai! Chua day code len GitHub.
    pause
    exit /b 1
)

echo [3/3] Dang day len GitHub...
git push
if errorlevel 1 (
    echo.
    echo [LOI] Day code len GitHub ^(git push^) that bai! Vui long kiem tra mang hoac dang nhap GitHub.
    pause
    exit /b 1
)

echo.
echo [THANH CONG] Da day code moi len GitHub!
echo Cloudflare Pages se tu dong build va cap nhat web trong 1-2 phut.
echo (Nho bam Ctrl + F5 tren trinh duyet de tai ban moi nhat.)
echo.
pause
