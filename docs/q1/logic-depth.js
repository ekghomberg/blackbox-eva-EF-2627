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
  const examples={
    '1-0':{title:'NAND-Beispiel',text:'Bei A=1 und B=1 liefert AND eine 1. NAND kehrt genau diesen Ausgang um: Y=0.',gate:'NAND'},
    '1-1':{title:'XOR-Beispiel',text:'Bei A=1 und B=0 ist genau ein Eingang 1, also Y=1. Bei A=1 und B=1 ist Y=0.',gate:'XOR'},
    '1-2':{title:'NOT mit NAND',text:'Verbinde beide NAND-Eingänge mit A: NAND(0,0)=1 und NAND(1,1)=0. So entsteht ¬A.',gate:'NAND'},
    '1-3':{title:'De-Morgan-Beispiel',text:'A=1, B=0: ¬(A·B)=¬0=1 und ¬A+¬B=0+1=1.',gate:'AND'},
    '1-4':{title:'Halbaddierer-Beispiel',text:'A=1, B=1: Die Summe ist XOR=0, der Übertrag ist AND=1.',gate:'XOR'},
    '2-0':{title:'Entwicklungsweg',text:'Beispiel Türsignal: erst festlegen, wann die Tür öffnen soll; dann alle Eingabefälle notieren; daraus Gleichung und Schaltplan ableiten.'},
    '2-1':{title:'DNF-Beispiel',text:'DNF heißt: UND-Terme werden mit ODER verbunden. Für Y=A ODER B lautet die kanonische DNF ¬A·B + A·¬B + A·B; vereinfacht Y=A+B.'},
    '2-2':{title:'NOT-und-OR-Beispiel',text:'A=0, B=0: NOT macht aus A eine 1; danach gilt 1 ODER 0, also Y=1.',gate:'OR'},
    '2-3':{title:'Schaltnetz-Beispiel',text:'Bei einem AND-Gatter hängt Y nur von den aktuellen Werten A und B ab. Es merkt sich nicht, was vorher geschah.',gate:'AND'},
    '2-4':{title:'Vollständiger Test',text:'Bei drei binären Eingängen gibt es 2³=8 Kombinationen. Vergleiche jede Tabellenzeile mit dem Ausgang der Schaltung.'},
    '3-0':{title:'Paketgrößen',text:'Ein KV-Paket umfasst 1, 2, 4, 8 oder 16 Zellen. Ein Dreierpaket ist nicht zulässig.'},
    '3-1':{title:'4er-Paket',text:'In einem 4er-Paket wechseln zwei von vier Variablen. Diese beiden Variablen verschwinden im vereinfachten Term.'},
    '3-2':{title:'Überlappung',text:'Eine Eins darf in zwei Paketen liegen, wenn dadurch alle Einsen mit größeren Gruppen abgedeckt werden.'},
    '3-3':{title:'Don’t-Care',text:'Ein Don’t-Care-Wert bedeutet: 0 oder 1 ist beides zulässig. Wähle den Wert, der die größeren Gruppen ermöglicht.'},
    '3-4':{title:'Große Gruppen',text:'Ein 8er-Paket lässt nur eine von vier Variablen übrig. Es ist meist günstiger als mehrere kleinere Pakete.'},
    '4-0':{title:'RS-Latch-Beispiel',text:'Nach S=1 und R=0 steht Q auf 1. Werden anschließend S=0 und R=0, hält die Rückkopplung den gespeicherten Wert.'},
    '4-1':{title:'D-Flipflop-Beispiel',text:'Wenn D=1 ist und CLK von 0 auf 1 steigt, übernimmt Q den Wert 1. Danach bleibt Q auch bei D=0 bis zur nächsten steigenden Flanke 1.'},
    '4-2':{title:'Zustände kodieren',text:'Ein Bit unterscheidet 2 Zustände: 0 und 1. Zwei Bits unterscheiden 4: 00, 01, 10 und 11.'},
    '4-3':{title:'JK-Flipflop-Beispiel',text:'Bei J=K=1 wird Q an der aktiven Taktflanke umgeschaltet: 0 wird 1, 1 wird 0.'},
    '4-4':{title:'Zähler-Beispiel',text:'Bei einem 2-Bit-Aufwärtszähler kippt das niedrige Bit bei jedem Takt. Das obere Bit kippt, wenn das niedrige Bit zuvor 1 war.'}
  };
  const score=q=>q.reduce((n,x,i)=>n+(x.done&&i<3?x.xp:0),0);
  function button(label,fn,cls='depth-choice'){
    const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=label;b.addEventListener('click',fn);return b;
  }
  function shuffledChoices(choices,station){
    if(!Array.isArray(choices))return [];
    const key='logic:xp-choice-order:'+course+':'+level+':'+station;
    try{
      const saved=JSON.parse(localStorage.getItem(key)||'null');
      if(Array.isArray(saved)&&saved.length===choices.length&&new Set(saved).size===choices.length&&saved.every(x=>choices.includes(x)))return saved;
    }catch{}
    const mixed=choices.slice();
    for(let i=mixed.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[mixed[i],mixed[j]]=[mixed[j],mixed[i]]}
    try{localStorage.setItem(key,JSON.stringify(mixed))}catch{}
    return mixed;
  }
  function gateDiagram(gate){
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox','0 0 250 76');svg.setAttribute('class','gate-example');svg.setAttribute('role','img');svg.setAttribute('aria-label',gate+'-Gatter-Beispiel');
    const add=(tag,attrs,text)=>{const n=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));if(text)n.textContent=text;svg.append(n);return n};
    add('path',{d:'M8 22 H84 M8 54 H84 M164 38 H232',stroke:'#9bb2ca','stroke-width':'2',fill:'none'});
    add('rect',{x:84,y:10,width:80,height:56,rx:8,fill:'#203c56',stroke:'#70d7f0','stroke-width':'2'});
    add('text',{x:124,y:43,'text-anchor':'middle',fill:'#eef5ff','font-size':'15','font-weight':'700'},gate);
    add('text',{x:8,y:17,fill:'#c8d8e8','font-size':'12'},'A');
    add('text',{x:8,y:70,fill:'#c8d8e8','font-size':'12'},'B');
    add('text',{x:233,y:42,fill:'#c8d8e8','font-size':'12'},'Y');
    if(gate==='NAND'||gate==='NOR'||gate==='XNOR')add('circle',{cx:171,cy:38,r:5,fill:'#101827',stroke:'#70d7f0','stroke-width':'2'});
    return svg;
  }
  function addExample(box,station){
    const example=examples[level+'-'+station];
    if(!example)return;
    const card=document.createElement('aside');card.className='example-box';
    const title=document.createElement('strong');title.textContent='Beispiel · '+example.title;
    const text=document.createElement('p');text.textContent=example.text;
    card.append(title,text);
    if(example.gate)card.append(gateDiagram(example.gate));
    box.append(card);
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
        const a=document.createElement('a');a.className='button quiet';a.href=paths[level];a.textContent='Weiter zu Level 0'+next+' →';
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
          const prompt=document.createElement('p');prompt.className='depth-question';prompt.textContent=q.question;box.append(prompt);
          addExample(box,station);
          const feedback=document.createElement('p');feedback.className='muted depth-feedback';feedback.setAttribute('aria-live','polite');box.append(feedback);
          const choices=document.createElement('div');choices.className='depth-choices';
          shuffledChoices(q.choices||[],station).forEach(choice=>choices.append(button(choice,async event=>{
            const target=event.currentTarget;
            choices.querySelectorAll('button').forEach(b=>b.disabled=true);
            feedback.textContent='Antwort wird geprüft …';
            try{
              const result=await window.TW.api('logic/xpAnswer',{level,station,answer:choice,course});
              if(!result.correct){feedback.textContent='Noch nicht richtig. Vergleiche deine Antwort mit dem Beispiel und probiere es erneut.';choices.querySelectorAll('button').forEach(b=>b.disabled=false);return}
              target.classList.add('answer-good');
              q.done=true;
              feedback.textContent=(result.awarded?'+'+result.xp+' XP · ':'Bereits abgeschlossen · ')+(result.explanation||'Richtig.');
              summary.textContent=names[station]+' · '+q.xp+' XP ✓';
              const completed=questions.slice(0,3).every(x=>x.done);
              if(completed)await refreshUnlock(questions);else progress(questions);
            }catch(err){
              feedback.textContent=err.message||'Die Antwort konnte nicht gespeichert werden.';
              choices.querySelectorAll('button').forEach(b=>b.disabled=false);
            }
          }))));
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