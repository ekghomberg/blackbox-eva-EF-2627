"""Local demo with separate test data, never binds to school network."""
import os, getpass, secrets, webbrowser, threading, runpy
from pathlib import Path
print('TechnikWerkstatt 5.0 – lokaler Funktionstest (nur fiktive Daten)')
p=getpass.getpass('Lehrkraft-Passwort (mindestens 12 Zeichen; leer = zufällig): ') or secrets.token_urlsafe(16)
c=getpass.getpass('Kurscode (mindestens 6 Zeichen; leer = zufällig): ') or secrets.token_hex(4)
if len(p)<12 or len(c)<6 or p==c:raise SystemExit('Passwort und Code müssen die Mindestlängen erfüllen und verschieden sein.')
os.environ.update(TW_TEACHER_PASSWORD=p,TW_CLASS_CODE=c,TW_HOST='127.0.0.1',TW_PORT='8080',TW_SECURE_COOKIE='0',TW_DATA=str(Path(__file__).resolve().parent/'data'/'local-demo'))
print('Lehrkraft-Passwort:',p,'\nKurscode:',c,'\nURL: http://127.0.0.1:8080\nBeenden: Strg+C')
threading.Timer(0.7,lambda:webbrowser.open('http://127.0.0.1:8080')).start()
runpy.run_path(str(Path(__file__).with_name('server.py')),run_name='__main__')
