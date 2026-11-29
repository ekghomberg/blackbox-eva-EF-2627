"""Integration test with isolated fictional data. Requires Playwright + Chromium."""
import os, subprocess, sys, tempfile, time, urllib.request, json
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]; URL='http://127.0.0.1:18765'; PASS='Test-passwort-2026'; CODE='TEST-4711'
with tempfile.TemporaryDirectory() as tmp:
 env={**os.environ,'TW_TEACHER_PASSWORD':PASS,'TW_CLASS_CODE':CODE,'TW_SECURE_COOKIE':'0','TW_PORT':'18765','TW_HOST':'127.0.0.1','TW_DATA':tmp}
 server=subprocess.Popen([sys.executable,'server.py'],cwd=ROOT,env=env,stdout=subprocess.DEVNULL)
 try:
  for i in range(50):
   try:urllib.request.urlopen(URL+'/api/status',timeout=1);break
   except OSError:time.sleep(.1)
  with sync_playwright() as pw:
   kw={}
   browser=pw.chromium.launch(headless=True,args=['--no-sandbox'],**kw); sc=browser.new_context(viewport={'width':1024,'height':768},accept_downloads=True); tc=browser.new_context(); p=sc.new_page(); t=tc.new_page(); errors=[]; p.on('pageerror',lambda e:errors.append(str(e)));t.on('pageerror',lambda e:errors.append(str(e)))
   p.goto(URL);p.get_by_role('link',name='Schülerbereich',exact=False).click();p.locator('#firstName').fill('Test-Ada');p.locator('#classCode').fill(CODE);p.locator('#loginForm button').click();p.locator('#workshop').wait_for();assert p.locator('[data-step="2"]').is_disabled()
   assert p.request.get(URL+'/api/teacher/students').status==401
   assert p.request.post(URL+'/api/student/save',data={'state':{}},headers={'X-TW-Request':'1','Origin':'https://evil.example'}).status==403
   for group in ('q1a','q1b'):
    for i in range(3):
     q=p.locator(f'#{group} .task').nth(i);q.locator('button').nth((i+1)%3).click();q.locator('button').nth(i).click()
   assert p.locator('[data-step="2"]').is_enabled();p.locator('#next').click()
   for key in ('dryer','lamp','water'):
    p.locator(f'[data-lab="{key}"]').click();p.locator('#hypothesis').fill('Vermutung '+key);p.locator('#conclusion').fill('Erklärung '+key)
    for v in (0,10,20,40):
     p.locator('#range').evaluate('(e,v)=>{e.value=v;e.dispatchEvent(new Event("input"))}',v);p.locator('#record').click()
   p.locator('[data-lab="dryer"]').click();assert p.locator('#hypothesis').input_value()=='Vermutung dryer';assert p.locator('#records tr').count()==4
   assert p.locator('#next').is_enabled();p.locator('#next').click()
   for i in range(6):p.locator('#q2 .task').nth(i).locator('button').nth(i%3).click()
   p.locator('#next').click();p.locator('#entry').fill('Elektrische Energie');p.locator('#exit').fill('Bild');p.locator('#process').fill('Daten verarbeiten');p.locator('#modelBtn').click();p.locator('[data-device="Saugroboter"]').click();assert p.locator('#entry').input_value()=='';p.locator('#entry').fill('Staub');p.locator('[data-device="Smartphone"]').click();assert p.locator('#entry').input_value()=='Elektrische Energie';assert p.locator('#model .diagram').count()==1
   p.locator('#next').click();
   for i in range(3):p.locator('#q3 .task').nth(i).locator('button').nth(i).click()
   p.locator('#confidence button').nth(2).click();p.wait_for_function("document.querySelector('#syncStatus').textContent.includes('Ergebnisse gespeichert')");p.reload();p.locator('#finish').wait_for();assert p.locator('#progress').inner_text()=='5 / 5';assert p.locator('#confidence button').nth(2).get_attribute('aria-pressed')=='true'
   with p.expect_download() as dl:p.locator('#exportBtn').click()
   assert dl.value.suggested_filename.endswith('.txt')
   t.goto(URL+'/lehrer/index.html');t.locator('#password').fill(PASS);t.locator('#teacherForm button').click();t.locator('#dashboard').wait_for();assert 'Test-Ada' in t.locator('#students').inner_text();assert '15/15' in t.locator('#students').inner_text();t.locator('#students button').click();assert 'Vermutung dryer' in t.locator('#detailBody').inner_text();assert 'Staub' in t.locator('#detailBody').inner_text()
   with t.expect_download() as dl:t.locator('#csv').click()
   assert dl.value.suggested_filename.endswith('.csv')
   b=tc.new_page();b.goto(URL+'/module/blackbox/beamer.html');b.locator('[data-lab="lamp"]').click();b.locator('#solutionBox summary').click();assert 'Helligkeitssensor' in b.locator('#solution').inner_text();assert b.request.get(URL+'/server.py').status==404
   p.set_viewport_size({'width':390,'height':844});p.locator('[data-step="2"]').click();assert p.evaluate('document.documentElement.scrollWidth <= innerWidth');p.screenshot(path='/tmp/tw-student.png',full_page=True)
   t.screenshot(path='/tmp/tw-teacher.png',full_page=True)
   assert not errors,errors
   p.on('dialog',lambda d:d.accept());p.locator('#restart').click();p.locator('#loginScreen').wait_for();assert p.evaluate("localStorage.getItem('tw5:blackbox:student')") is None;assert p.request.get(URL+'/api/student/me').status==401
   t.on('dialog',lambda d:d.accept());t.locator('#deleteStudent').click();t.wait_for_function("document.querySelector('#total').textContent==='0'");t.locator('#logout').click();t.locator('#teacherLogin').wait_for();assert t.request.get(URL+'/api/teacher/students').status==401
   browser.close();print('OK: 5 Stationen, Gerätewechsel, Reload, Live-Daten, Schutz, Export, Beamer, 390px, Abmeldung und Löschen')
 finally:server.terminate();server.wait(timeout=10)
