@echo off
echo ==========================================
echo      FinNote - Git Push Automation
echo ==========================================
echo.

:: Check status
git status
echo.

:: Add all changes
echo Adding all changes...
git add .

:: Ask for commit message
set /p commit_msg="Enter commit message: "

if "%commit_msg%"=="" (
    echo.
    echo Error: Commit message cannot be empty.
    echo.
    pause
    exit /b
)

:: Commit
echo.
echo Committing...
git commit -m "%commit_msg%"

:: Push
echo.
echo Pushing to origin main...
git push origin main

echo.
echo ==========================================
echo             Done!
echo ==========================================
pause
