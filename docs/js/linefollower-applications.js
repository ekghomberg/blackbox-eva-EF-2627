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
        title='EVA am realen Fahrverhalten';caseText=situation+'. In diesem vereinfachten Modell liegt die Spur normalerweise zwischen den Sensoren. Bei einem dunklen Sensor lenkt der Roboter zu dieser Seite, bei beiden dunklen Sensoren hält er an.';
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
        expected={a:pick(['wire','polarity','sensor','short'],v),b:'off',c:'controlled'};reason='Beschreibe eine sichere Prüfreihenfolge und wie du erkennst, dass der Fehler behoben wurde.';visual={type:'diagnostic'};break;
      }
      default: throw Error('Unbekannte Anwendungsmission');
    }
    return {title,caseText,fields,expected,reason,visual,variant:v+1};
  };
  const clean = (field,value) => {
    const text=String(value??'').trim();
    if(field.type==='number'||field.type==='range'){
      const number=Number(text.replace(',','.'));
      return text && Number.isFinite(number)?String(number):'';
    }
    return text;
  };
  const check=(task,values,reason)=>task.fields.every(f=>clean(f,values?.[f.key])===task.expected[f.key])&&String(reason||'').trim().length>=30;
  const labelValue=(f,value)=>f.choices?.find(x=>x[0]===value)?.[1]??(String(value??'')+(value&&f.unit?' '+f.unit:''));
  TW.lineApplications={build,clean,check,labelValue};
})();