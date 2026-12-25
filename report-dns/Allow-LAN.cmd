@echo off
setlocal
echo Allows DNS and the read-only report on the private Ethernet LAN.
echo If access is denied, right-click this file and select Run as administrator.
if not exist "%~dp0coredns.exe" exit /b 1
if not exist "C:\Program Files\nodejs\node.exe" exit /b 1
netsh advfirewall firewall add rule name="PS5Shi local report DNS UDP" dir=in action=allow program="%~dp0coredns.exe" profile=private protocol=UDP localip=192.168.1.103 localport=53 remoteip=192.168.1.0/24
if errorlevel 1 goto done
netsh advfirewall firewall add rule name="PS5Shi local report DNS TCP" dir=in action=allow program="%~dp0coredns.exe" profile=private protocol=TCP localip=192.168.1.103 localport=53 remoteip=192.168.1.0/24
if errorlevel 1 goto done
netsh advfirewall firewall add rule name="PS5Shi local report HTTP" dir=in action=allow program="C:\Program Files\nodejs\node.exe" profile=private protocol=TCP localip=192.168.1.103 localport=80,8080 remoteip=192.168.1.0/24
:done
pause
