@echo off
chcp 65001 >nul
title Sổ Giao Ban Khoa KSNK - Bệnh Viện
cd /d "%~dp0"
cls
echo ===================================================================
echo   HỆ THỐNG SỔ GIAO BAN ĐIỆN TỬ - KHOA KIỂM SOÁT NHIỄM KHUẨN (KSNK)
echo ===================================================================
echo.
echo   * Địa chỉ truy cập : http://localhost:5892
echo   * Cổng máy chủ     : 5892 (độc lập, không lo trùng dự án khác)
echo   * Mã mở khóa sổ    : bvtb@40011
echo.
echo   Đang khởi chạy hệ thống và tự động mở trình duyệt...
echo ===================================================================
echo.

npm run dev -- --port 5892
pause
