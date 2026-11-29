"""Small same-origin HTTP application for a single EF class; deploy behind HTTPS."""
import os, json, sqlite3, secrets, hashlib, hmac, time, threading, re, mimetypes
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from http.cookies import SimpleCookie
from urllib.parse import urlsplit, unquote
ROOT=Path(__file__).resolve().parent; WEB=ROOT/'web'
DB=Path(os.environ.get('TW_DATA',str(ROOT/'data')))/'werkstatt.sqlite3'
PASSWORD=os.environ.get('TW_TEACHER_PASSWORD',''); CODE=os.environ.get('TW_CLASS_CODE','')
SECURE=os.environ.get('TW_SECURE_COOKIE','1')!='0'; HOST=os.environ.get('TW_HOST','127.0.0.1'); PORT=int(os.environ.get('TW_PORT','8080'))
TTL=7*86400; MAX_BODY=180_000; LOCK=threading.Lock(); ATTEMPTS={}
CONFIG={'dryer':40,'lamp':100,'water':100}; DEVICES=['Smartphone','Saugroboter','E-Scooter','Waschmaschine']
GROUPS=json.loads((WEB/'module/blackbox/questions.json').read_text())['groups']; META={f"{g['id']}-{i}":{'question':q[0],'correct':q[1],'choices':q[3] if len(q)>3 else g['choices'],'station':g['station'],'topic':g['topic']} for g in GROUPS for i,q in enumerate(g['items'])}
def db():
 c=sqlite3.connect(DB,timeout=10);c.row_factory=sqlite3.Row;return c
def init():
 DB.parent.mkdir(parents=True,exist_ok=True)
 with db() as c:
  c.executescript('''PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS students(id TEXT PRIMARY KEY,name TEXT NOT NULL,state TEXT NOT NULL,updated INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,role TEXT NOT NULL,student TEXT,expires INTEGER NOT NULL);''')
def blank():return {'answers':{},'first':{},'labs':{k:{'value':v//2,'power':True,'hypothesis':'','conclusion':'','records':[]} for k,v in CONFIG.items()},'models':{k:{'entry':'','exit':'','process':'','built':False} for k in DEVICES},'lab':'dryer','device':'Smartphone','step':1,'expert':'','confidence':-1}
def check_state(s):
 if not isinstance(s,dict):raise ValueError('Ungültiger Lernstand')
 b=blank()
 def string(v):
  if not isinstance(v,str) or len(v)>2000:raise ValueError('Ungültiger Text (maximal 2000 Zeichen)')
  return v
 def integer(v,lo,hi):
  if type(v) is not int or not lo<=v<=hi:raise ValueError('Ungültiger Zahlenwert')
  return v
 def boolean(v):
  if type(v) is not bool:raise ValueError('Ungültiger Status')
  return v
 for k in ('answers','first'):
  for key,val in s[k].items():
   if key not in META:raise ValueError('Unbekannte Aufgabe')
   b[k][key]=integer(val,0,len(META[key]['choices'])-1)
 for k,maxv in CONFIG.items():
  l=s['labs'][k]; rec=l['records']; seen=set()
  if not isinstance(rec,list) or len(rec)>40:raise ValueError('Zu viele Messwerte')
  rows=[]
  for r in rec:
   v=integer(r['value'],0,maxv); p=boolean(r['power'])
   if (v,p) not in seen:rows.append({'value':v,'power':p});seen.add((v,p))
  b['labs'][k]={'value':integer(l['value'],0,maxv),'power':boolean(l['power']),'hypothesis':string(l['hypothesis']),'conclusion':string(l['conclusion']),'records':rows}
 for k in DEVICES:
  m=s['models'][k];b['models'][k]={x:string(m[x]) for x in ('entry','exit','process')};b['models'][k]['built']=boolean(m['built'])
 if s['lab'] not in CONFIG or s['device'] not in DEVICES:raise ValueError('Unbekanntes Gerät')
 b.update(lab=s['lab'],device=s['device'],step=integer(s['step'],1,5),expert=string(s['expert']),confidence=integer(s['confidence'],-1,3));return b
def metrics(s):
 correct=lambda n:all(s['answers'].get(k)==m['correct'] for k,m in META.items() if m['station']==n)
 done=[correct(1),all(len(l['records'])>=4 and l['hypothesis'].strip() and l['conclusion'].strip() for l in s['labs'].values()),correct(3),any(m['built'] and all(m[x].strip() for x in ('entry','exit','process')) for m in s['models'].values()),correct(5)]
 return {'done':[bool(x) for x in done],'firstCorrect':sum(s['first'].get(k)==m['correct'] for k,m in META.items()),'firstAnswered':len(s['first']),'currentCorrect':sum(s['answers'].get(k)==m['correct'] for k,m in META.items()),'currentAnswered':len(s['answers']),'errors':[{'id':k,**m,'first':s['first'][k],'current':s['answers'].get(k)} for k,m in META.items() if k in s['first'] and s['first'][k]!=m['correct']]}
def digest(t):return hashlib.sha256(t.encode()).hexdigest()
def equals(a,b):return isinstance(a,str) and hmac.compare_digest(a.encode(),b.encode())
class Handler(BaseHTTPRequestHandler):
 server_version='TechnikWerkstatt/5.0'; sys_version=''
 def log_message(self,fmt,*args):pass # no names/cookies/request bodies in access log
 def headers_common(self):
  self.send_header('X-Content-Type-Options','nosniff');self.send_header('Referrer-Policy','no-referrer');self.send_header('X-Frame-Options','DENY');self.send_header('Cache-Control','no-store');self.send_header('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'")
  if SECURE:self.send_header('Strict-Transport-Security','max-age=31536000')
 def reply(self,obj,status=200,cookie=None):
  b=json.dumps(obj,ensure_ascii=False).encode();self.send_response(status);self.headers_common();self.send_header('Content-Type','application/json; charset=utf-8');self.send_header('Content-Length',str(len(b)))
  if cookie:self.send_header('Set-Cookie',cookie)
  self.end_headers();self.wfile.write(b)
 def fail(self,msg,status=400):self.reply({'error':msg},status)
 def cookie(self,role,t='',age=TTL):return f'tw_{role}={t}; Path=/; Max-Age={age}; HttpOnly; SameSite=Strict'+('; Secure' if SECURE else '')
 def token(self,role):
  try:c=SimpleCookie(self.headers.get('Cookie',''));return c[f'tw_{role}'].value
  except (KeyError,ValueError):return ''
 def session(self,role):
  t=self.token(role)
  if not t:return None
  with db() as c:return c.execute('SELECT * FROM sessions WHERE token=? AND role=? AND expires>?',(digest(t),role,int(time.time()))).fetchone()
 def create_session(self,role,student=None):
  t=secrets.token_urlsafe(32)
  with db() as c:
   c.execute('DELETE FROM sessions WHERE expires<=? OR token=?',(int(time.time()),digest(self.token(role))))
   c.execute('INSERT INTO sessions VALUES (?,?,?,?)',(digest(t),role,student,int(time.time())+(TTL if role=='student' else 12*3600)))
  return self.cookie(role,t,TTL if role=='student' else 12*3600)
 def logout(self,role):
  with db() as c:c.execute('DELETE FROM sessions WHERE token=? AND role=?',(digest(self.token(role)),role))
  self.reply({'ok':True},cookie=self.cookie(role,'',0))
 def rate(self,key,limit):
  # Limit global failed attempts per role (safe behind a reverse proxy); successful logins don't count.
  now=time.monotonic()
  with LOCK:
   a=[t for t in ATTEMPTS.get(key,[]) if now-t<300];ATTEMPTS[key]=a
   if len(a)>=limit:return False
   a.append(now);return True
 def clear_rate(self,key):
  with LOCK:
   if ATTEMPTS.get(key):ATTEMPTS[key].pop()
 def do_GET(self):
  path=urlsplit(self.path).path
  if path.startswith('/api/'):
   if path=='/api/status':return self.reply({'live':True,'module':'blackbox','version':'5.0'})
   if path=='/api/student/me':
    sess=self.session('student')
    if not sess:return self.fail('Bitte anmelden.',401)
    with db() as c:r=c.execute('SELECT * FROM students WHERE id=?',(sess['student'],)).fetchone()
    if not r:return self.fail('Sitzung beendet.',401)
    return self.reply({'identity':{'id':r['id'],'name':r['name']},'state':json.loads(r['state'])})
   if path=='/api/teacher/students':
    if not self.session('teacher'):return self.fail('Lehrkraft-Anmeldung erforderlich.',401)
    with db() as c:rows=c.execute('SELECT * FROM students ORDER BY name,id').fetchall()
    students=[]
    for r in rows:
     s=json.loads(r['state']);students.append({'id':r['id'],'name':r['name'],'updated':r['updated'],'state':s,'metrics':metrics(s)})
    return self.reply({'students':students,'questions':META})
   return self.fail('Nicht gefunden.',404)
  # only public web root, never backend/database/env files
  rel=unquote(path).lstrip('/');p=(WEB/rel).resolve()
  if p.is_dir():p=p/'index.html'
  if not p.is_relative_to(WEB) or not p.is_file() or p.suffix not in ('.html','.css','.js','.json','.svg','.png','.ico'):return self.fail('Nicht gefunden.',404)
  b=p.read_bytes();self.send_response(200);self.headers_common();self.send_header('Content-Type',(mimetypes.guess_type(p.name)[0] or 'application/octet-stream')+('; charset=utf-8' if p.suffix in ('.html','.css','.js','.json','.svg') else ''));self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
 def do_POST(self):
  path=urlsplit(self.path).path
  if self.headers.get('X-TW-Request')!='1' or self.headers.get('Content-Type','').split(';')[0]!='application/json':return self.fail('Ungültige Anfrage.',403)
  # Same-origin custom header; no CORS. Reject browser cross-site origins explicitly.
  origin=self.headers.get('Origin');host=self.headers.get('Host','')
  if origin and urlsplit(origin).netloc!=host:return self.fail('Fremder Ursprung.',403)
  try:
   n=int(self.headers.get('Content-Length','0'))
   if not 0<n<=MAX_BODY:return self.fail('Anfrage zu groß oder leer.',413)
   data=json.loads(self.rfile.read(n))
   if not isinstance(data,dict):raise ValueError('Ungültige Anfrage')
   if path=='/api/student/login':
    if not self.rate('student',25):return self.fail('Zu viele Fehlversuche. Bitte später erneut versuchen.',429)
    if not equals(data.get('code'),CODE):return self.fail('Kurscode stimmt nicht.',403)
    self.clear_rate('student');name=data.get('name','')
    if not isinstance(name,str) or not 1<=len(name.strip())<=40 or any(ord(x)<32 for x in name):return self.fail('Bitte gültigen Vornamen angeben.')
    name=name.strip();sid=secrets.token_hex(8);s=blank()
    with db() as c:c.execute('INSERT INTO students VALUES (?,?,?,?)',(sid,name,json.dumps(s),int(time.time())))
    return self.reply({'identity':{'id':sid,'name':name},'state':s},cookie=self.create_session('student',sid))
   if path=='/api/teacher/login':
    if not self.rate('teacher',8):return self.fail('Zu viele Fehlversuche. Bitte in fünf Minuten erneut versuchen.',429)
    if not equals(data.get('password'),PASSWORD):return self.fail('Passwort stimmt nicht.',403)
    self.clear_rate('teacher');return self.reply({'ok':True},cookie=self.create_session('teacher'))
   if path=='/api/student/logout':return self.logout('student')
   if path=='/api/teacher/logout':return self.logout('teacher')
   if path=='/api/student/save':
    sess=self.session('student')
    if not sess:return self.fail('Sitzung abgelaufen. Lokal gespeicherte Ergebnisse bitte sichern.',401)
    s=check_state(data['state'])
    with db() as c:
     c.execute('BEGIN IMMEDIATE')
     row=c.execute('SELECT state FROM students WHERE id=?',(sess['student'],)).fetchone()
     if not row:return self.fail('Datensatz wurde gelöscht.',401)
     # Preserve first answers already received by server.
     s['first']={**s['first'],**json.loads(row['state'])['first']}
     c.execute('UPDATE students SET state=?,updated=? WHERE id=?',(json.dumps(s,ensure_ascii=False),int(time.time()),sess['student']))
    return self.reply({'ok':True})
   if path=='/api/teacher/delete':
    if not self.session('teacher'):return self.fail('Lehrkraft-Anmeldung erforderlich.',401)
    sid=data.get('id');
    if not isinstance(sid,str) or not re.fullmatch('[a-f0-9]{16}',sid):return self.fail('Ungültige ID')
    with db() as c:c.execute('DELETE FROM sessions WHERE student=?',(sid,));c.execute('DELETE FROM students WHERE id=?',(sid,))
    return self.reply({'ok':True})
   return self.fail('Nicht gefunden.',404)
  except (ValueError,TypeError,KeyError,AttributeError) as e:return self.fail('Ungültige Daten oder Feldlänge.',400)
  except sqlite3.Error:return self.fail('Datenbank vorübergehend nicht verfügbar.',503)
if __name__=='__main__':
 if len(PASSWORD)<12 or len(CODE)<6 or PASSWORD==CODE or PASSWORD.startswith('BITTE-') or CODE.startswith('BITTE-'):raise SystemExit('TW_TEACHER_PASSWORD (mind. 12 Zeichen) und TW_CLASS_CODE (mind. 6 Zeichen, verschieden) setzen.')
 init();print(f'TechnikWerkstatt: http://{HOST}:{PORT} | Daten: {DB.parent}',flush=True);ThreadingHTTPServer((HOST,PORT),Handler).serve_forever()
