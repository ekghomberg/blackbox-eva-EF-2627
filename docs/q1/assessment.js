'use strict';
(async()=>{
const $=id=>document.getElementById(id), query=new URLSearchParams(location.search), lessonId=query.get('lesson'), courseId=localStorage.getItem('logic:q1-course');
const status=$('submitStatus');let payload=null,assignment=null,answers={},draftKey='';
function say(msg,kind){status.textContent=msg;status.className='status'+(kind?' '+kind:'')}
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
function draftSave(){try{localStorage.setItem(draftKey,JSON.stringify(answers))}catch{}}
function taskCard(task){const section=el('section','panel task');const head=el('div','sectionhead');head.append(el('div','eyebrow small',task.title||'Aufgabe'));if(task.weight)head.append(el('span','pill',task.weight+(payload.lesson.level===3?' %':' Punkt(e)')));section.append(head);section.append(el('p','muted',task.prompt||''));return section}
function renderChoice(task,root){
 const holder=taskCard(task),choices=task.choices||[];
 choices.forEach(choice=>{
  const value=typeof choice==='string'?choice:choice.id,label=typeof choice==='string'?choice:choice.label;
  const row=el('label','choice'),input=el('input');input.type='radio';input.name=task.id;input.value=value;input.checked=answers[task.id]===value;
  input.addEventListener('change',()=>{answers[task.id]=value;draftSave()});row.append(input,el('span','',label));holder.append(row);
 });root.append(holder);
}
function renderVector(task,root){
 const holder=taskCard(task),grid=el('div','grid16'),order=task.order||[];
 let vals=Array.isArray(answers[task.id])?answers[task.id]:Array(16).fill('?');
 order.forEach((n,index)=>{const b=el('button','cellbtn',vals[index]);b.type='button';b.dataset.value=vals[index];b.setAttribute('aria-label','Minterm '+n+', Wert '+vals[index]);b.title='Zeile '+n+' · antippen zum Ändern';b.onclick=()=>{const next=vals[index]==='?'?'0':vals[index]==='0'?'1':'?';vals[index]=next;b.textContent=next;b.dataset.value=next;b.setAttribute('aria-label','Minterm '+n+', Wert '+next);answers[task.id]=vals;draftSave()};grid.append(b)});
 holder.append(grid,el('p','muted','Antippen ändert den Wert: offen → 0 → 1. Alle 16 Felder müssen ausgefüllt sein.'));root.append(holder);
}
function renderPackages(task,root){
 const holder=taskCard(task),choices=task.candidates||[],selected=new Set(answers.packages||[]);
 choices.forEach(c=>{const row=el('label','package'),input=el('input');input.type='checkbox';input.value=c.id;input.checked=selected.has(c.id);input.addEventListener('change',()=>{if(input.checked)selected.add(c.id);else selected.delete(c.id);answers.packages=Array.from(selected);draftSave()});row.append(input,el('span','',c.label));holder.append(row)});
 root.append(holder);
}
function renderCircuit(task,root){
 const holder=taskCard(task),spec=Array.isArray(answers.circuit)?answers.circuit:[{},{},{}],types=task.gateTypes||['AND','OR'];
 for(let i=0;i<3;i++){
  const row=el('div','gate-row');row.append(el('strong','','Gatter '+(i+1)));
  const sources=['A','B','C','D'];for(let j=0;j<i;j++)sources.push('G'+(j+1));
  const makeSelect=(label,opts,value,field)=>{
   const s=el('select');s.setAttribute('aria-label',label);
   const p=el('option','','Bitte wählen');p.value='';s.append(p);
   opts.forEach(o=>{const q=el('option','',o);q.value=o;s.append(q)});
   s.value=value||'';s.addEventListener('change',()=>{spec[i]=spec[i]||{};spec[i][field]=s.value;answers.circuit=spec;draftSave()});return s;
  };
  row.append(makeSelect('Gatter '+(i+1)+' Funktion',types,spec[i]?.op,'op'),
   makeSelect('Gatter '+(i+1)+' Eingang A',sources,spec[i]?.a,'a'),
   makeSelect('Gatter '+(i+1)+' Eingang B',sources,spec[i]?.b,'b'));
  holder.append(row);
 }
 holder.append(el('p','muted','Ein NOT-Gatter verwendet nur Eingang A. Ein späteres Gatter darf den Ausgang eines früheren Gatters nutzen.'));
 root.append(holder);
}
function validAnswers(){
 for(const task of assignment.items){
  if(task.type==='choice'&&(!answers[task.id]||!task.choices.some(c=>(typeof c==='string'?c:c.id)===answers[task.id])))return false;
  if(task.type==='vector'||task.type==='kv'){const v=answers[task.id];if(!Array.isArray(v)||v.length!==16||v.some(x=>x!=='0'&&x!=='1'))return false}
  if(task.type==='packages'&&(!Array.isArray(answers.packages)||answers.packages.length===0))return false;
  if(task.type==='circuit'){
   if(!Array.isArray(answers.circuit)||answers.circuit.length!==3)return false;
   if(answers.circuit.some(g=>!g.op||!g.a||(g.op!=='NOT'&&!g.b)))return false;
  }
 }
 return true;
}
function makeSubmission(){
 const out={};
 for(const task of assignment.items){
  if(task.type==='choice')out[task.id]=answers[task.id];
  if(task.type==='vector'||task.type==='kv')out[task.id]=(answers[task.id]||[]).join('');
  if(task.type==='packages')out.packages=answers.packages||[];
  if(task.type==='circuit')out.circuit=answers.circuit||[];
 }
 return out;
}
function render(){
 assignment=payload.assignment;draftKey='logic:draft:'+lessonId+':'+assignment.attempt;
 try{answers=JSON.parse(localStorage.getItem(draftKey)||'{}')}catch{answers={}}
 $('missionTitle').textContent=payload.lesson.title;
 $('missionMeta').textContent='Level 0'+payload.lesson.level+' · Versuch '+assignment.attempt+(payload.lesson.date?' · '+new Date(payload.lesson.date+'T12:00:00').toLocaleDateString('de-DE'):'');
 $('rubric').textContent=payload.lesson.level===3?'Wahrheitstabelle 20 % · KV-Zellen 20 % · Paketbildung 25 % · minimierte Gleichung 20 % · Schaltungsfunktion 15 %.':'Acht zufällig ausgewählte Fragen aus dem Aufgabenpool. Jede Frage zählt gleich viel.';
 $('competencies').textContent=Array.isArray(payload.lesson.competencies)&&payload.lesson.competencies.length?'Kompetenzen: '+payload.lesson.competencies.join(' · '):'';
 const root=$('tasks');root.replaceChildren();
 assignment.items.forEach(task=>{if(task.type==='choice')renderChoice(task,root);else if(task.type==='vector'||task.type==='kv')renderVector(task,root);else if(task.type==='packages')renderPackages(task,root);else if(task.type==='circuit')renderCircuit(task,root)});
 $('loading').classList.add('hidden');$('missionApp').classList.remove('hidden');
}
$('answerForm').addEventListener('submit',async e=>{
 e.preventDefault();if(!validAnswers()){say('Bitte fülle zuerst jede Teilaufgabe aus.','error');return}
 const b=$('submitButton');b.disabled=true;say('Abgabe wird sicher gespeichert …');
 try{
  const result=await window.TW.api('logic/submit',{assignment:assignment.id,answers:makeSubmission()});
  localStorage.removeItem(draftKey);$('missionApp').classList.add('hidden');$('submitted').classList.remove('hidden');
  $('submittedText').textContent=result.message||'Die Lehrkraft prüft deine Abgabe. Eine Note erscheint erst nach der Freigabe.';
 }catch(err){const released=String(err.message||'').includes('GRADE_RELEASED');say(released?'Diese Note wurde bereits freigegeben. Weitere Versuche sind geschlossen.':(err.status===401?'Deine Sitzung ist abgelaufen. Melde dich auf der Kursübersicht erneut an. ':'Speichern fehlgeschlagen. Deine Antworten bleiben auf diesem Gerät als Entwurf erhalten. ')+(err.message||''),'error');b.disabled=false}
});
try{
 if(!lessonId||!courseId||!window.TW.cloud.hasSession()){location.replace('index.html?login=1');return}
 payload=await window.TW.api('logic/start',{lesson:lessonId});
 render();
}catch(err){$('loading').textContent=String(err.message||'').includes('LEVEL_LOCKED')?'Schließe zuerst den Kernpfad des vorherigen Levels ab.':err.status===401||err.status===403?'Diese Mission ist nicht verfügbar. Prüfe deine Anmeldung, Kursfreigabe und den Status der Stunde.':err.message||'Die Mission konnte nicht geladen werden.'}
})();
