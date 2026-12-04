'use strict';
(async()=>{
const $=id=>document.getElementById(id), query=new URLSearchParams(location.search), lessonId=query.get('lesson'), courseId=localStorage.getItem('logic:q1-course');
const status=$('submitStatus');let payload=null,assignment=null,answers={},draftKey='';
function say(msg,kind){status.textContent=msg;status.className='status'+(kind?' '+kind:'')}
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
function draftSave(){try{localStorage.setItem(draftKey,JSON.stringify(answers))}catch{}}
function exampleFor(task){
 const examples={
  'l1-and':{text:'A=1 und B=1 ergibt Y=1. Sobald einer der beiden Eingänge 0 ist, wird Y=0.',gate:'AND'},
  'l1-demorgan':{text:'A=1, B=0: ¬(A·B)=¬0=1 und ¬A+¬B=0+1=1.',gate:'AND'},
  'l1-halfadder':{text:'A=1, B=1: Summe = XOR = 0; Übertrag = AND = 1.',gate:'XOR'},
  'l1-nand':{text:'Bei A=1 und B=1 gibt das AND 1 aus; NAND dreht diesen Wert zu 0 um.',gate:'NAND'},
  'l1-nor':{text:'Nur A=0 und B=0 ergibt beim NOR-Ausgang eine 1.',gate:'NOR'},
  'l1-not':{text:'A=0 wird durch NOT zu Y=1. Bei A=1 ist Y=0.',gate:'NOT'},
  'l1-table':{text:'Bei OR und A=0, B=1 reicht die eine 1: Y=1.',gate:'OR'},
  'l1-universal':{text:'NOT A geht mit NAND(A,A). So lassen sich weitere Gatter schrittweise aus NAND aufbauen.',gate:'NAND'},
  'l1-xnor':{text:'A=1, B=1 sind gleich: XNOR=1. Bei A=1, B=0 ist XNOR=0.',gate:'XNOR'},
  'l1-xor':{text:'A=1, B=0: genau ein Eingang ist 1, also XOR=1.',gate:'XOR'},
  'l2-application':{text:'Für eine Lampe, die nur bei A=1 und B=1 leuchtet, passt Y=A·B.',gate:'AND'},
  'l2-boolean':{text:'A·B bedeutet UND: bei A=1, B=0 ist das Ergebnis 0.',gate:'AND'},
  'l2-circuit':{text:'Ein AND-Schaltnetz berechnet Y nur aus A und B; es speichert keinen vorherigen Wert.',gate:'AND'},
  'l2-dnf':{text:'DNF bedeutet ODER aus UND-Termen. Beispiel Y=A ODER B: ¬A·B + A·¬B + A·B; vereinfacht A+B.'},
  'l2-halfadder':{text:'Beim Halbaddierer ist die Summe A XOR B, der Übertrag A AND B.',gate:'XOR'},
  'l2-knf':{text:'Für Y=A·B ist eine kanonische KNF (A+B)(A+¬B)(¬A+B); vereinfacht bleibt A·B.'},
  'l2-not':{text:'A=0, B=0: NOT A wird 1; danach 1 ODER 0 ergibt Y=1.',gate:'OR'},
  'l2-sequence':{text:'Beispiel: erst Ziel beschreiben, dann Tabelle ausfüllen, Gleichung ableiten und daraus Gatter zeichnen.'},
  'l2-terms':{text:'Ein 4er-Paket umfasst vier Nachbarfelder. Zwei wechselnde Variablen entfallen im Term.'},
  'l2-verify':{text:'Bei drei Eingängen gibt es 2³=8 Fälle. Prüfe jede Zeile gegen den Schaltplan.'},
  truth:{text:'Mini-Beispiel: Y=A·B ist nur bei A=1 und B=1 gleich 1. Übertrage dieses Prinzip Zeile für Zeile.'},
  kv:{text:'Zwei benachbarte KV-Zellen unterscheiden sich in genau einer Variable. Diese Variable fällt im vereinfachten Term weg.'},
  packages:{text:'In einem 2×2-Beispiel dürfen zwei benachbarte Einsen ein 2er-Paket bilden. Diagonale Felder sind keine Nachbarn.',visual:'pair'},
  equation:{text:'Beispiel für eine andere Funktion: Z=A·B + C. A und B bilden einen UND-Term; C wird mit ODER ergänzt.'},
  circuit:{text:'Beispiel: G1=A AND B; G2=G1 OR C; Ausgang Y=G2. Ein späteres Gatter darf ein früheres Ergebnis nutzen.',visual:'chain'}
 };
 if(examples[task.id])return examples[task.id];
 if(task.type==='vector'||task.type==='kv')return {text:'Mini-Beispiel: Für Y=A·B wird bei A=1, B=0 der Wert 0 eingetragen; arbeite jede Zeile der Tabelle ab.'};
 if(task.type==='packages')return {text:'Eine Gruppe muss nur Einsen enthalten und 1, 2, 4, 8 oder 16 Zellen groß sein.',visual:'pair'};
 if(task.type==='circuit')return {text:'G1=A AND B; G2=G1 OR C. So wird das Ergebnis eines Gatters zum Eingang des nächsten.',visual:'chain'};
 return {text:'Setze passende Eingangswerte ein und prüfe das Ergebnis Schritt für Schritt.'};
}
function exampleGraphic(kind){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 svg.setAttribute('class','mission-example-svg');svg.setAttribute('role','img');
 const add=(tag,attrs,text)=>{const n=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));if(text)n.textContent=text;svg.append(n);return n};
 if(kind==='pair'){
  svg.setAttribute('viewBox','0 0 310 78');svg.setAttribute('aria-label','Beispiel: zwei benachbarte Einsen bilden ein 2er-Paket');
  for(let i=0;i<4;i++){const x=28+(i%2)*56,y=10+Math.floor(i/2)*34;add('rect',{x,y,width:52,height:30,rx:4,fill:i<2?'#174b3c':'#152b40',stroke:i<2?'#69e0b0':'#526b86','stroke-width':i<2?'3':'1'});add('text',{x:x+26,y:y+20,'text-anchor':'middle',fill:'#eef5ff','font-size':'14'},i<2?'1':'0')}
  add('text',{x:155,y:45,fill:'#c8d8e8','font-size':'14'},'zwei benachbarte Einsen = 2er-Paket');
  return svg;
 }
 if(['AND','OR','NOT','NAND','NOR','XOR','XNOR'].includes(kind)){
  svg.setAttribute('viewBox','0 0 280 78');svg.setAttribute('aria-label',kind+'-Gatter-Beispiel');
  const inv=['NOT','NAND','NOR','XNOR'].includes(kind),one=kind==='NOT';
  add('path',{d:one?'M8 38 H78':'M8 22 H78 M8 54 H78',stroke:'#9bb2ca','stroke-width':'2',fill:'none'});
  add('rect',{x:78,y:10,width:82,height:56,rx:7,fill:'#203c56',stroke:'#70d7f0','stroke-width':'2'});
  add('text',{x:119,y:43,'text-anchor':'middle',fill:'#eef5ff','font-size':'14','font-weight':'700'},kind);
  if(inv)add('circle',{cx:166,cy:38,r:5,fill:'#101827',stroke:'#70d7f0','stroke-width':'2'});
  add('path',{d:'M'+(inv?171:160)+' 38 H246',stroke:'#9bb2ca','stroke-width':'2',fill:'none'});
  add('text',{x:8,y:one?33:17,fill:'#c8d8e8','font-size':'11'},'A');
  if(!one)add('text',{x:8,y:70,fill:'#c8d8e8','font-size':'11'},'B');
  add('text',{x:249,y:34,fill:'#c8d8e8','font-size':'11'},'Y');
  return svg;
 }
 svg.setAttribute('viewBox','0 0 310 78');svg.setAttribute('aria-label','Beispiel einer Schaltung mit zwei Gattern');
 add('path',{d:'M8 22 H74 M8 54 H74 M142 38 H196 M260 38 H300',stroke:'#9bb2ca','stroke-width':'2',fill:'none'});
 add('rect',{x:74,y:10,width:68,height:56,rx:7,fill:'#203c56',stroke:'#70d7f0','stroke-width':'2'});
 add('text',{x:108,y:43,'text-anchor':'middle',fill:'#eef5ff','font-size':'13','font-weight':'700'},'AND');
 add('rect',{x:196,y:16,width:64,height:44,rx:7,fill:'#203c56',stroke:'#70d7f0','stroke-width':'2'});
 add('text',{x:228,y:43,'text-anchor':'middle',fill:'#eef5ff','font-size':'13','font-weight':'700'},'OR');
 add('text',{x:8,y:17,fill:'#c8d8e8','font-size':'11'},'A');
 add('text',{x:8,y:70,fill:'#c8d8e8','font-size':'11'},'B');
 add('text',{x:162,y:28,fill:'#c8d8e8','font-size':'11'},'C');
 add('text',{x:298,y:34,fill:'#c8d8e8','font-size':'11'},'Y');
 return svg;
}
function shuffledChoices(task){
 const choices=task.choices||[];
 if(choices.length<2)return choices;
 const idOf=c=>String(typeof c==='string'?c:c.id);
 const key='logic:choice-order:'+assignment.id+':'+task.id;
 try{
  const saved=JSON.parse(localStorage.getItem(key)||'null');
  if(Array.isArray(saved)&&saved.length===choices.length&&new Set(saved).size===choices.length&&saved.every(id=>choices.some(c=>idOf(c)===id)))return saved.map(id=>choices.find(c=>idOf(c)===id));
 }catch{}
 const mixed=choices.slice();
 for(let i=mixed.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[mixed[i],mixed[j]]=[mixed[j],mixed[i]]}
 try{localStorage.setItem(key,JSON.stringify(mixed.map(idOf)))}catch{}
 return mixed;
}
function taskCard(task){
 const section=el('section','panel task'),head=el('div','sectionhead');
 head.append(el('div','eyebrow small',task.title||'Aufgabe'));
 if(task.weight)head.append(el('span','pill',task.weight+(payload.lesson.level===3?' %':' Punkt(e)')));
 section.append(head,el('p','muted',task.prompt||''));
 const example=exampleFor(task),card=el('aside','example-box'),title=el('strong','','Beispiel · '+(task.title||'zur Frage')),copy=el('p','',example.text);
 card.append(title,copy);
 if(example.gate)card.append(exampleGraphic(example.gate));
 if(example.visual)card.append(exampleGraphic(example.visual));
 section.append(card);return section;
}
function renderChoice(task,root){
 const holder=taskCard(task);
 shuffledChoices(task).forEach(choice=>{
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
