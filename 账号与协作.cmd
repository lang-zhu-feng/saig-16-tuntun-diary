@echo off
cd /d "%~dp0"
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -Command "& (Join-Path (Get-Location).Path (([char]0x542f).ToString()+[char]0x52a8+'.cmd'))"
