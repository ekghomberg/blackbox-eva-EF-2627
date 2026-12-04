'use strict';
(() => {
  const root=document.querySelector('[id^="depthCards"]');
  if(!root||!window.TW?.api)return;
  const suffix=Number(root.id.slice('depthCards'.length));
  if(!Number.isFinite(suffix))return;
  const level=suffix+1;
  const course=localStorage.getItem('logic:q1-course')||'';
  const xpLine=document.getElementById('xp'+suffix);
  const names=['Discover','Training','Challenge','Deep Dive','Boss Mission'];
  const paths={1:'anwendung.html',2:'lockdown/index.html',3:'speicher.html'};
  const score=q=>q.reduce((n,x,i)=>n+(x.done&&i<3?x.xp:0),0);
  function button(label,fn){
    const b=document.createElement('button');b.type='button';b.className='quiet';b.textContent=label;b.addEventListener('click',fn);return b;
  }
  function progress(questions,message=''){
    const core=questions.slice(0,3).filter(q=>q.done).length;
    const earned=score(questions);
    if(xpLine)xpLine.textContent=message||earned+' / 300 Kernpfad-XP · '+core+'/3 Pflichtstationen · '+(core===3?'Kernpfad bestanden':'Kernpfad offen');
  }
  async function refreshUnlock(questions){
    progress(questions);
    if(!questions.slice(0,3).every(q=>q.done)||!paths[level])return;
    try{
      const data=await window.TW.api('logic/studentDashboard',{course});
      const next=level+1;
      if((data.levels||[]).includes(next)){
        progress(questions,'Kernpfad bestanden · Level 0'+next+' ist freigeschaltet.');
        const a=document.createElement('a');a.className='button quiet';a.href=paths[level];a.textContent='Weiter zu Level 0'+next;
        root.append(a);
      }else if((data.configuredLevels||[]).includes(next)){
        progress(questions,'Kernpfad bestanden · Level 0'+next+' wird jetzt freigeschaltet.');
      }else{
        progress(questions,'Kernpfad bestanden · Die Lehrkraft hat Level 0'+next+' noch nicht für den Kurs geöffnet.');
      }
    }catch{}
  }
  async function start(){
    root.replaceChildren();
    if(!course){progress([],'Melde dich auf der Kursübersicht an, um den Lernpfad zu öffnen.');return}
    try{
      const questions=await Promise.all(names.map((_,station)=>window.TW.api('logic/xpQuestion',{level,station,course})));
      progress(questions);
      questions.forEach((q,station)=>{
        const box=document.createElement('details');box.className='card depth-station';box.open=!q.done&&station===questions.findIndex(x=>!x.done);
        const summary=document.createElement('summary');summary.textContent=names[station]+' · '+q.xp+' XP'+(q.done?' ✓':'');box.append(summary);
        if(q.done){
          const p=document.createElement('p');p.className='good';p.textContent='Station abgeschlossen.';box.append(p);
        }else{
          const prompt=document.createElement('p');prompt.textContent=q.question;box.append(prompt);
          const feedback=document.createElement('p');feedback.className='muted';feedback.setAttribute('aria-live','polite');box.append(feedback);
          const choices=document.createElement('div');choices.className='row depth-choices';
          (q.choices||[]).forEach(choice=>choices.append(button(choice,async event=>{
            const target=event.currentTarget;
            choices.querySelectorAll('button').forEach(b=>b.disabled=true);
            feedback.textContent='Antwort wird geprüft …';
            try{
              const result=await window.TW.api('logic/xpAnswer',{level,station,answer:choice,course});
              if(!result.correct){feedback.textContent='Noch nicht richtig. Lies die Aufgabe und versuche es erneut.';choices.querySelectorAll('button').forEach(b=>b.disabled=false);return}
              q.done=true;
              feedback.textContent=(result.awarded?'+'+result.xp+' XP · ':'Bereits abgeschlossen · ')+(result.explanation||'Richtig.');
              summary.textContent=names[station]+' · '+q.xp+' XP ✓';
              const completed=questions.slice(0,3).every(x=>x.done);
              if(completed)await refreshUnlock(questions);else progress(questions);
            }catch(err){
              feedback.textContent=err.message||'Die Antwort konnte nicht gespeichert werden.';
              choices.querySelectorAll('button').forEach(b=>b.disabled=false);
            }
          })));
          box.append(choices);
        }
        root.append(box);
      });
      await refreshUnlock(questions);
    }catch(err){
      progress([],'Lernpfad konnte nicht geladen werden: '+(err.message||'Melde dich erneut auf der Kursübersicht an.'));
    }
  }
  start();
})();
