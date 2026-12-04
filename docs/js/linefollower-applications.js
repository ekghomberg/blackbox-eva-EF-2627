'use strict';
(() => {
  const variant = id => (parseInt(String(id)[0],16) || 0) % 4;
  const pick = (a,v) => a[v];
  const n = (key,label,unit='') => ({key,label,unit,type:'number'});
  const s = (key,label,choices) => ({key,label,choices,type:'select'});
  const movement = [['left','Nach links lenken'],['right','Nach rechts lenken'],['straight','Geradeaus fahren'],['stop','Anhalten']];
  const test = [['wire','Motorleitung auf Unterbrechung prüfen'],['polarity','LED-Polung kontrollieren'],['sensor','Sensorhöhe und Kontrast prüfen'],['short','Versorgung trennen und Kurzschluss suchen']];
  const build = (id,studentId) => {
    const v=variant(studentId);
    let title,caseText,fields,expected,reason,visual;
    switch(id){
      case 1:{
        const situation=pick(['Linker Sensor dunkel, rechter hell','Rechter Sensor dunkel, linker hell','Beide Sensoren hell','Beide Sensoren dunkel'],v);
        title='EVA am realen Fahrverhalten';caseText=situation+'. In diesem vereinfachten Modell liegt die Spur normalerweise zwischen den Sensoren. Bei einem dunklen Sensor lenkt der Roboter zu dieser Seite, bei beiden dunklen Sensoren hält er an; bei beiden hellen Sensoren fährt er geradeaus.';
        fields=[s('a','Eingabe des Systems',[['sensor','Helligkeit an beiden Sensoren'],['motor','Drehzahl der Räder'],['control','Steuerentscheidung']]),s('b','Verarbeitung',[['compare','Sensorsignale vergleichen und Fahrbefehl bestimmen'],['wheel','Räder bewegen'],['light','Untergrund beleuchten']]),s('c','Ausgabe / Fahrbefehl',movement)];
        expected={a:'sensor',b:'compare',c:pick(['left','right','straight','stop'],v)};reason='Begründe die Fahrreaktion anhand der Eingabe, Verarbeitung und Ausgabe.';visual={type:'robot',left:v===0||v===3,right:v===1||v===3};break;
      }
      case 2:{
        const u=pick([6,9,12,5],v),r=pick([300,600,400,100],v);
        title='Messlabor: Stromkreis prüfen';caseText='Ein idealer Widerstand von '+r+' Ω liegt an '+u+' V. Berechne die Stromstärke in mA und lege fest, wie du beide Messgeräte anschließt. Formel: U = R · I.';
        fields=[n('a','Berechnete Stromstärke','mA'),s('b','Amperemeter',[['series','In Reihe zum Widerstand'],['parallel','Parallel zum Widerstand'],['none','Ohne Verbindung zum Stromkreis']]),s('c','Voltmeter',[['series','In Reihe zum Widerstand'],['parallel','Parallel zum Widerstand'],['none','Ohne Verbindung zum Stromkreis']])];
        expected={a:String(u/r*1000),b:'series',c:'parallel'};reason='Notiere deinen Rechenweg mit Einheiten und erkläre, weshalb die Messgeräte unterschiedlich angeschlossen werden.';visual={type:'circuit',u,r};break;
      }
      case 3:{
        const u=pick([5,6,9,12],v),led=pick([2,2,2,3],v),ma=pick([10,10,20,15],v),min=(u-led)*1000/ma;
        const values=[220,330,390,470,680,1000],chosen=values.find(x=>x>=min);
        title='Entwicklungsauftrag: LED schützen';caseText='Versorgung '+u+' V, LED-Durchlassspannung '+led+' V, maximal '+ma+' mA. Berechne den Mindestwiderstand und wähle den kleinsten geeigneten Widerstand aus dem Lager. Vereinfachtes Modell mit konstanter LED-Spannung.';
        fields=[n('a','Spannung am Vorwiderstand','V'),n('b','Mindestwiderstand','Ω'),s('c','Bauteil aus dem Lager',values.map(x=>[String(x),x+' Ω']))];
        expected={a:String(u-led),b:String(min),c:String(chosen)};reason='Zeige die Rechnung und begründe, warum der nächstkleinere Widerstand ungeeignet ist.';visual={type:'led',u,led,ma};break;
      }
      case 4:{
        const dark=pick([18,25,30,38],v),light=pick([72,65,58,50],v),gap=light-dark;
        title='Messdaten auswerten';caseText='Im vereinfachten Sensormodell gilt: Dunkel liefert niedrige Werte, hell hohe. Für diese Aufgabe gelten mindestens 25 Prozentpunkte Abstand als zuverlässig. Werte die Messreihe aus.';
        fields=[n('a','Abstand der Mittelwerte','Prozentpunkte'),s('b','Messung bewerten',[['good','Kontrast ausreichend'],['bad','Kontrast zu gering']]),s('c','Nächster Versuch',[['repeat','Messung unter gleichen Bedingungen wiederholen'],['adjust','Sensorhöhe / Abschirmung ändern und erneut messen'],['ignore','Messwerte ignorieren']])];
        expected={a:String(gap),b:gap>=25?'good':'bad',c:gap>=25?'repeat':'adjust'};reason='Begründe anhand der Messwerte und nenne einen Einflussfaktor, der die Messung verändern könnte.';visual={type:'bars',dark,light};break;
      }
      case 5:{
        const dark=pick([24,30,38,44],v),light=dark+40,mid=dark+20,sample=pick([dark-3,light+3,dark-2,light+2],v);
        title='Kalibrierlabor: Schwelle einstellen';caseText='Dunkle Spur: höchstens '+dark+' %. Heller Untergrund: mindestens '+light+' %. Der Sensor meldet dunkel, wenn der Wert kleiner als die Schwelle ist. Berechne die Mitte und kalibriere den Regler auf diese Schwelle.';
        fields=[n('a','Berechnete mittlere Schwelle','%'),{key:'b',label:'Schwellenregler',type:'range',unit:'%'},s('c','Wie wird ein Messwert von '+sample+' % erkannt?',[['dark','Dunkle Spur'],['light','Heller Untergrund']])];
        expected={a:String(mid),b:String(mid),c:sample<mid?'dark':'light'};reason='Erkläre, weshalb die Mitte zwischen den Messbereichen einen sinnvollen Abstand zu beiden Bereichen schafft.';visual={type:'calibrate',dark,light};break;
      }
      case 6:{
        const high=v%2===0,motor=pick([60,80,100,120],v),control=pick([2,4,5,3],v);
        title='Transistor als Motorschalter';caseText='Vereinfachtes Schaltmodell: HIGH schaltet den Transistor vollständig ein, LOW aus. Der Motor benötigt '+motor+' mA, der Steuerausgang darf nur '+control+' mA liefern. Das Steuersignal ist '+(high?'HIGH':'LOW')+'.';
        fields=[s('a','Motorzustand',[['on','Motor läuft'],['off','Motor steht']]),n('b','Motorstrom geteilt durch maximalen Steuerstrom',''),s('c','Schutz gegen Abschaltspitzen',[['diode','Freilaufdiode antiparallel am Motor'],['series','LED in Reihe zum Motor'],['short','Motoranschlüsse direkt überbrücken']])];
        expected={a:high?'on':'off',b:String(motor/control),c:'diode'};reason='Erkläre, warum der Steuerausgang den Motor nicht direkt versorgen soll und wozu die Freilaufdiode dient.';visual={type:'switch',high,motor,control};break;
      }
      case 7:{
        title='Steuerung programmieren';caseText='Baue die Entscheidungstabelle des vereinfachten Linienfolgers. Spur zwischen den Sensoren: beide hell → geradeaus. Ein Sensor dunkel → zu dieser Seite lenken. Beide dunkel → anhalten. Die reale Schaltung kann eine andere Strategie verwenden.';
        fields=[s('a','Links hell · rechts hell',movement),s('b','Links dunkel · rechts hell',movement),s('c','Links hell · rechts dunkel',movement),s('d','Links dunkel · rechts dunkel',movement)];
        expected={a:'straight',b:'left',c:'right',d:'stop'};reason='Erkläre anhand eines Kurvenbeispiels, warum der Roboter nach jeder Korrektur neu messen muss.';visual={type:'drive'};break;
      }
      case 8:{
        title='Werkstattdiagnose und Sicherheitscheck';caseText=pick(['Steuersignal liegt an; Motorleitung ist sichtbar lose.','Versorgung stimmt; LED bleibt dunkel und die Polung ist unklar.','Schwarz und Weiß liefern fast gleiche Sensorwerte.','Beim Einschalten wird die Versorgung ungewöhnlich warm.'],v);
        fields=[s('a','Gezielte erste Prüfung',test),s('b','Vor dem Umstecken',[['off','Spannungsversorgung trennen'],['on','Versorgung eingeschaltet lassen'],['bridge','Anschlüsse überbrücken']]),s('c','Nach der Korrektur',[['controlled','Sichtprüfung und kontrollierter Test mit passender Versorgung'],['max','Sofort maximale Spannung anlegen'],['skip','Ohne Prüfung losfahren']])];
        expected={a:pick(['wire','polarity','sensor','short'],v),b:'off',c:'controlled'};reason='Beschreibe in eigenen Worten: den Weg vom Sensor bis zum Motor, zwei Sicherheitsprüfungen vor dem Einschalten sowie die Prüfreihenfolge und Erfolgskontrolle für deinen Fehlerfall.';visual={type:'diagnostic'};break;
      }
      default: throw Error('Unbekannte Anwendungsmission');
    }
    return {id,title,caseText,fields,expected,reason,visual,variant:v+1};
  };
  const clean = (field,value) => {
    const text=String(value??'').trim();
    if(field.type==='number'||field.type==='range'){
      let numeric=text.replace(/\s+/g,'').replace(/−/g,'-');
      const units={'mA':/mA$/i,'V':/V$/i,'Ω':/(?:Ω|Ohm)$/i,'%':/%$/,'Prozentpunkte':/(?:Prozentpunkte?|PP|%)$/i};
      if(units[field.unit]) numeric=numeric.replace(units[field.unit],'');
      if(!field.unit)numeric=numeric.replace(/(?:fach|x|×)$/i,'');
      if(!/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(numeric))return '';
      const number=Number(numeric.replace(',','.'));
      return Number.isFinite(number)?String(number):'';
    }
    return text;
  };
  const check=(task,values,reason)=>task.fields.every(f=>clean(f,values?.[f.key])===task.expected[f.key])&&String(reason||'').trim().length>=30;
  const labelValue=(f,value)=>f.choices?.find(x=>x[0]===value)?.[1]??(String(value??'')+(value&&f.unit?' '+f.unit:''));
  const explain=(task,field,value)=>{
    const v=task.visual,k=field.key,id=task.id,exp=task.expected[k],ok=clean(field,value)===exp;
    const movement={left:'Der linke Sensor erkennt die Spur: nach links korrigieren.',right:'Der rechte Sensor erkennt die Spur: nach rechts korrigieren.',straight:'Beide Sensoren sehen hellen Untergrund; die Spur liegt in diesem Modell dazwischen.',stop:'Beide Sensoren erkennen dunkel; nach der vorgegebenen Regel anhalten.'};
    let why='';
    switch(id){
      case 1: why=k==='a'?'Die Sensoren erfassen die Helligkeit; das ist die Eingabe, nicht die Motorbewegung.':k==='b'?'Die Steuerung vergleicht Signale und bestimmt daraus den Fahrbefehl.':movement[exp];break;
      case 2: why=k==='a'?'I = U / R = '+v.u+' V / '+v.r+' Ω = '+(v.u/v.r).toLocaleString('de-DE')+' A. Multipliziere mit 1000 für mA.':k==='b'?'Der Laststrom muss durch das Amperemeter fließen. Parallel angeschlossen kann es einen Kurzschluss verursachen.':'Ein Voltmeter misst die Potentialdifferenz zwischen zwei Punkten, deshalb parallel zum Widerstand.';break;
      case 3: why=k==='a'?'Am Widerstand fällt die Versorgungsspannung abzüglich LED-Spannung ab: U_R = U − U_LED.':k==='b'?'R_min = (U − U_LED) / I_max. Wandle '+v.ma+' mA vorher in Ampere um.':'Wähle den kleinsten Lagerwiderstand, der mindestens R_min erreicht. Ein kleinerer lässt zu viel Strom fließen; ein größerer ist sicher, erfüllt aber nicht die Vorgabe „kleinster“.';
        break;
      case 4: why=k==='a'?'Berechne je drei Messungen den Mittelwert und ziehe den dunklen vom hellen Wert ab.':k==='b'?'Vergleiche den Abstand mit der Grenze von 25 Prozentpunkten.':exp==='repeat'?'Bei ausreichendem Kontrast bestätigt eine Wiederholungsmessung die Ergebnisse.':'Bei zu geringem Kontrast zunächst Sensorhöhe oder Abschirmung kontrolliert verändern und erneut messen.';break;
      case 5: why=k==='a'?'Addiere den oberen Dunkelwert und unteren Hellwert und teile durch zwei.':k==='b'?'Stelle den Regler auf genau die berechnete Mitte. Andere Schwellen können zwar funktionieren, hier soll die Sicherheitsreserve zu beiden Messbereichen gleich sein.':'Vergleiche den Testmesswert mit der Schwelle: kleiner bedeutet dunkel, sonst hell.';break;
      case 6: why=k==='a'?'Im vorgegebenen Modell schaltet HIGH den Transistor ein, LOW aus.':k==='b'?'Teile den Motorstrom durch den maximalen Steuerstrom. Beide stehen in mA; das Ergebnis ist ein Faktor ohne Einheit.':'Die antiparallele Freilaufdiode bietet beim Abschalten einen Strompfad und begrenzt die Induktionsspannung.';break;
      case 7: why=movement[exp];break;
      case 8: why=k==='a'?({wire:'Bei sichtbarer Unterbrechung zuerst die Motorleitung prüfen (Versorgung vorher trennen).',polarity:'Bei dunkler LED und unklarer Orientierung zuerst die Polung prüfen.',sensor:'Bei fehlendem Kontrast zunächst Messbedingungen und Sensor kontrollieren.',short:'Ungewöhnliche Erwärmung: sofort Versorgung trennen und erst danach nach Kurzschlüssen suchen.'})[exp]:k==='b'?'Vor jedem Umstecken muss die Versorgung getrennt werden, sonst drohen Kurzschluss und Bauteilschäden.':'Nach der Korrektur erst Sichtprüfung, dann kontrolliert mit geeigneter Versorgung testen.';break;
    }
    return {ok,why,expected:labelValue(field,exp)};
  };
  TW.lineApplications={build,clean,check,labelValue,explain};
})();