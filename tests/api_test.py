"""No dependencies: integration test against a real temporary local server."""
import os, subprocess, sys, tempfile, time, urllib.request, urllib.error, json, http.cookiejar
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]; URL='http://127.0.0.1:18766'
with tempfile.TemporaryDirectory() as tmp:
 env={**os.environ,'TW_TEACHER_PASSWORD':'Test-passwort-2026','TW_CLASS_CODE':'TEST-4711','TW_SECURE_COOKIE':'0','TW_PORT':'18766','TW_HOST':'127.0.0.1','TW_DATA':tmp}
 server=subprocess.Popen([sys.executable,'server.py'],cwd=ROOT,env=env,stdout=subprocess.DEVNULL)
 try:
  for i in range(50):
   try:urllib.request.urlopen(URL+'/api/status',timeout=1);break
   except OSError:time.sleep(.1)
  def client():return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
  def req(c,path,data=None,headers=None):
   h={} if data is None else {'Content-Type':'application/json','X-TW-Request':'1'};h.update(headers or {});r=urllib.request.Request(URL+path,data=None if data is None else json.dumps(data).encode(),headers=h)
   try:
    with c.open(r,timeout=5) as f:return f.status,json.loads(f.read()) if f.headers.get_content_type()=='application/json' else f.read().decode()
   except urllib.error.HTTPError as e:return e.code,json.loads(e.read())
  a,b,t=client(),client(),client();assert req(a,'/api/teacher/students')[0]==401;assert req(a,'/api/student/login',{'name':'Ada','code':'falsch'})[0]==403
  st,ada=req(a,'/api/student/login',{'name':'Test-Ada','code':'TEST-4711'});assert st==200
  st,ben=req(b,'/api/student/login',{'name':'Test-Ben','code':'TEST-4711'});assert st==200 and ada['identity']['id']!=ben['identity']['id']
  assert req(b,'/api/student/me')[1]['identity']['name']=='Test-Ben';assert req(a,'/api/teacher/students')[0]==401
  assert req(a,'/api/student/save',{'state':ada['state']},{'Origin':'https://evil.example'})[0]==403
  assert req(a,'/api/student/save',{'state':ada['state']},{'X-TW-Request':'0'})[0]==403
  assert req(a,'/api/student/save',{'state':{}})[0]==400
  assert req(t,'/api/teacher/login',{'password':'Test-passwort-2026'})[0]==200
  qs=req(t,'/api/teacher/students')[1]['questions'];s=ada['state'];s['answers']={k:m['correct'] for k,m in qs.items()};s['first']={k:(m['correct']+1)%3 for k,m in qs.items()}
  for k,l in s['labs'].items():l.update(hypothesis='Vermutung '+k,conclusion='Erklärung '+k,records=[{'value':i,'power':True} for i in (0,10,20,40)])
  s['models']['Smartphone']={'entry':'Strom','exit':'Bild','process':'Rechnen','built':True};s['models']['Saugroboter']['entry']='Staub';s.update(step=5,confidence=2)
  assert req(a,'/api/student/save',{'state':s})[0]==200
  result=req(t,'/api/teacher/students')[1];r=next(r for r in result['students'] if r['id']==ada['identity']['id']);assert r['metrics']['done']==[True]*5;assert r['metrics']['firstCorrect']==0 and r['metrics']['currentCorrect']==15;assert len(r['metrics']['errors'])==15
  assert req(a,'/api/student/me')[1]['state']['models']['Saugroboter']['entry']=='Staub';assert req(b,'/api/student/me')[1]['state']['answers']=={}
  s['first']=s['answers'];assert req(a,'/api/student/save',{'state':s})[0]==200;assert req(a,'/api/student/me')[1]['state']['first']!=s['first']
  assert req(b,'/api/teacher/delete',{'id':ada['identity']['id']})[0]==401
  for path in ('/server.py','/.env','/data/werkstatt.sqlite3','/../server.py','/%2e%2e/server.py'):assert req(a,path)[0]==404,path
  for path in ('/','/schueler/index.html','/lehrer/index.html','/module/blackbox/beamer.html','/js/student.js','/css/app.css','/module/blackbox/questions.json'):assert req(a,path)[0]==200,path
  assert req(a,'/api/student/logout',{})[0]==200;assert req(a,'/api/student/me')[0]==401
  assert req(t,'/api/teacher/delete',{'id':ada['identity']['id']})[0]==200;assert len(req(t,'/api/teacher/students')[1]['students'])==1
  assert req(t,'/api/teacher/logout',{})[0]==200;assert req(t,'/api/teacher/students')[0]==401
  print('OK: Login, Rollentrennung, eigene Daten, Zugriffsschutz, Validierung, fünf Stationen, 15 Punkte, Erstversuche, Speicherung, Abmeldung, Löschen, statische Dateien.')
 finally:server.terminate();server.wait(timeout=10)
