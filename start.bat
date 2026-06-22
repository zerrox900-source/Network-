@echo off
start /B node server.js
timeout /t 3 > nul
type server.log
