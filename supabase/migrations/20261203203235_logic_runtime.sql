
alter table logic_private.lessons
  add column if not exists lesson_date date,
  add column if not exists competencies jsonb not null default '[]'::jsonb,
  add column if not exists weight numeric(5,2) not null default 1.00,
  add column if not exists opened_at timestamptz,
  add column if not exists closed_at timestamptz;
alter table logic_private.grades
  add column if not exists teacher uuid references auth.users(id),
  add column if not exists updated_at timestamptz not null default now();

create table if not exists logic_private.question_bank(
 level smallint not null check(level in (1,2)), question_id text not null, prompt text not null,
 choices jsonb not null check(jsonb_typeof(choices)='array'), answer text not null, competency text not null,
 primary key(level,question_id));
create table if not exists logic_private.assignments(
 id uuid primary key default gen_random_uuid(), lesson uuid not null references logic_private.lessons(id) on delete cascade,
 student uuid not null references logic_private.students(id) on delete cascade, attempt_no integer not null check(attempt_no between 1 and 20),
 items jsonb not null check(jsonb_typeof(items)='array'), answer_keys jsonb not null check(jsonb_typeof(answer_keys)='object'),
 total_weight integer not null check(total_weight>0), created timestamptz not null default now(), unique(lesson,student,attempt_no));
alter table logic_private.attempts add column if not exists assignment_id uuid references logic_private.assignments(id) on delete set null;
create unique index if not exists logic_attempts_assignment_uidx on logic_private.attempts(assignment_id) where assignment_id is not null;
create index if not exists logic_attempts_best_idx on logic_private.attempts(lesson,student,score desc,created desc);
create table if not exists logic_private.grade_history(
 id bigint generated always as identity primary key, lesson uuid not null references logic_private.lessons(id) on delete cascade,
 student uuid not null references logic_private.students(id) on delete cascade, teacher uuid not null references auth.users(id),
 old_grade integer, new_grade integer not null check(new_grade between 0 and 15), old_published boolean,
 new_published boolean not null, feedback text not null default '', changed_at timestamptz not null default now());
create index if not exists logic_grade_history_lookup_idx on logic_private.grade_history(lesson,student,changed_at desc);
create table if not exists logic_private.xp_challenges(
 level smallint not null check(level between 1 and 4), station smallint not null check(station between 0 and 4),
 question text not null, choices jsonb not null check(jsonb_typeof(choices)='array'), answer text not null,
 explanation text not null, xp integer not null check(xp in (50,100,150,200,300)), primary key(level,station));
create table if not exists logic_private.xp_events(
 id bigint generated always as identity primary key, student uuid not null references logic_private.students(id) on delete cascade,
 event_key text not null check(length(event_key) between 3 and 16), xp integer not null check(xp>0 and xp<=300),
 created timestamptz not null default now(), unique(student,event_key));
create table if not exists logic_private.join_rate(
 uid uuid primary key, window_start timestamptz not null default now(), attempts smallint not null default 0 check(attempts between 0 and 7));

alter table logic_private.question_bank enable row level security;
alter table logic_private.assignments enable row level security;
alter table logic_private.grade_history enable row level security;
alter table logic_private.xp_challenges enable row level security;
alter table logic_private.xp_events enable row level security;
alter table logic_private.join_rate enable row level security;
revoke all on logic_private.question_bank,logic_private.assignments,logic_private.grade_history,
 logic_private.xp_challenges,logic_private.xp_events,logic_private.join_rate from public,anon,authenticated;

insert into logic_private.question_bank(level,question_id,prompt,choices,answer,competency) values
(1,'l1-and','Bei welchen Eingangswerten ist AND = 1?','["A=1, B=1","A=1, B=0","A=0, B=1","A=0, B=0"]','A=1, B=1','Wahrheitstabellen'),
(1,'l1-xor','Was bedeutet XOR?','["Genau ein Eingang ist 1","Beide Eingänge sind 1","Mindestens ein Eingang ist 1","Beide Eingänge sind gleich"]','Genau ein Eingang ist 1','Gatterfunktionen'),
(1,'l1-nand','Wie lautet NAND als boolesche Gleichung?','["¬(A · B)","¬A · ¬B","A + B","A · B"]','¬(A · B)','Negierte Gatter'),
(1,'l1-nor','Wann liefert NOR eine 1?','["Wenn A=0 und B=0","Wenn A=1 oder B=1","Wenn beide 1 sind","Wenn die Eingänge verschieden sind"]','Wenn A=0 und B=0','Gatterfunktionen'),
(1,'l1-xnor','Wann liefert XNOR eine 1?','["Wenn beide Eingänge gleich sind","Wenn genau ein Eingang 1 ist","Nur bei A=1, B=1","Immer"]','Wenn beide Eingänge gleich sind','Gatterfunktionen'),
(1,'l1-demorgan','Welche Gleichung entspricht ¬(A · B)?','["¬A + ¬B","¬A · ¬B","A + B","A · B"]','¬A + ¬B','De-Morgan-Gesetze'),
(1,'l1-universal','Warum ist NAND ein universelles Gatter?','["Mit NAND allein lassen sich alle booleschen Funktionen aufbauen","NAND speichert einen Zustand","NAND hat immer zwei Ausgänge","NAND benötigt keinen Eingang"]','Mit NAND allein lassen sich alle booleschen Funktionen aufbauen','Universelle Gatter'),
(1,'l1-halfadder','Welche Ausgänge hat ein Halbaddierer?','["Summe A XOR B, Übertrag A AND B","Summe A OR B, Übertrag A XOR B","Summe A AND B, Übertrag A OR B","Summe NOT A, Übertrag B"]','Summe A XOR B, Übertrag A AND B','Halbaddierer'),
(1,'l1-not','Was macht ein NOT-Gatter mit A=0?','["Y=1","Y=0","Y=A","Der Ausgang bleibt offen"]','Y=1','Gatterfunktionen'),
(1,'l1-table','Welche Zeile gehört zu OR, wenn A=0 und B=1?','["Y=1","Y=0","Y=2","Nicht definiert"]','Y=1','Wahrheitstabellen'),
(2,'l2-dnf','Welche Form ist die kanonische DNF einer Wahrheitstabelle?','["ODER aller Minterme mit Ausgang 1","UND aller Maxterme mit Ausgang 1","Nur die kürzeste Gleichung","Eine Folge von Zuständen"]','ODER aller Minterme mit Ausgang 1','DNF'),
(2,'l2-knf','Welche Form ist die kanonische KNF?','["UND aller Maxterme mit Ausgang 0","ODER aller Minterme mit Ausgang 0","Eine Liste der Gatter","Ein Zustandsdiagramm"]','UND aller Maxterme mit Ausgang 0','KNF'),
(2,'l2-sequence','Welche Reihenfolge führt von der Anwendung zur Schaltung?','["Anforderung, Wahrheitstabelle, Gleichung, Schaltplan","Schaltplan, Zufall, Wahrheitstabelle, Anforderung","Gleichung, Note, Wahrheitstabelle, Schaltplan","Anforderung, Schaltplan, dann beliebige Tabelle"]','Anforderung, Wahrheitstabelle, Gleichung, Schaltplan','Entwicklungsweg'),
(2,'l2-not','Welche Funktion muss ein Schaltplan zeigen, wenn die Gleichung ¬A + B lautet?','["Ein echtes NOT-Gatter vor A, danach OR mit B","Nur AND mit A und B","Kein Gatter vor A","Ein Flipflop"]','Ein echtes NOT-Gatter vor A, danach OR mit B','Schaltpläne'),
(2,'l2-halfadder','Für welche Funktion ist A XOR B der Ausgang?','["Summe eines Halbaddierers","Übertrag eines Halbaddierers","Speicherzustand","Takt"]','Summe eines Halbaddierers','Addierer'),
(2,'l2-terms','Welche Variablen entfallen in einem KV-4er-Paket?','["Zwei Variablen, die innerhalb des Pakets wechseln","Alle vier Variablen","Keine Variablen","Nur eine Variable"]','Zwei Variablen, die innerhalb des Pakets wechseln','Minimierung'),
(2,'l2-circuit','Was ist eine Funktion eines Schaltnetzes?','["Der Ausgang hängt nur von den aktuellen Eingängen ab","Der Ausgang hängt von einem gespeicherten Zustand ab","Es benötigt immer einen Takt","Es enthält zwingend ein Flipflop"]','Der Ausgang hängt nur von den aktuellen Eingängen ab','Schaltnetz'),
(2,'l2-verify','Wie prüfst du eine entwickelte Schaltung am vollständigsten?','["Alle Eingangskombinationen mit der Wahrheitstabelle vergleichen","Nur eine Eingangskombination testen","Nur die Zeichnung anschauen","Nur die Variablennamen prüfen"]','Alle Eingangskombinationen mit der Wahrheitstabelle vergleichen','Schaltungstest'),
(2,'l2-boolean','Welche Schreibweise bedeutet A UND B?','["A · B","A + B","¬A","A ⊕ B"]','A · B','Boolesche Algebra'),
(2,'l2-application','Eine Warnlampe soll leuchten, wenn A und B gleichzeitig 1 sind. Welche Funktion passt?','["A AND B","A OR B","A XOR B","NOT A"]','A AND B','Anwendungsaufgaben')
on conflict(level,question_id) do update set prompt=excluded.prompt,choices=excluded.choices,answer=excluded.answer,competency=excluded.competency;

insert into logic_private.xp_challenges(level,station,question,choices,answer,explanation,xp) values
(1,0,'Welches Gatter liefert bei A=1 und B=1 eine 0?','["NAND","AND","OR"]','NAND','NAND negiert AND.',50),
(1,1,'Welches Gatter erkennt unterschiedliche Bits?','["XOR","XNOR","AND"]','XOR','XOR liefert nur bei unterschiedlichen Eingängen eine 1.',100),
(1,2,'Wie lässt sich NOT A mit einem NAND bilden?','["NAND(A,A)","NAND(A,0)","NAND(A,1) und danach NOT"]','NAND(A,A)','Beide Eingänge werden mit A verbunden.',150),
(1,3,'Welche Gleichung entspricht ¬(A·B)?','["¬A + ¬B","¬A · ¬B","A + B"]','¬A + ¬B','De Morgan: Die Negation eines Produkts ist die Summe der Negationen.',200),
(1,4,'Welche Ausgänge hat ein Halbaddierer?','["Summe XOR, Übertrag AND","Summe OR, Übertrag XOR","Summe AND, Übertrag OR"]','Summe XOR, Übertrag AND','Die Summe ist A XOR B, der Übertrag A AND B.',300),
(2,0,'Welche Reihenfolge beschreibt eine saubere Entwicklung?','["Anforderung → Wahrheitstabelle → Gleichung → Schaltplan","Schaltplan → zufällige Gatter → Gleichung","Gleichung → Note → Anforderung"]','Anforderung → Wahrheitstabelle → Gleichung → Schaltplan','Beginne mit der Anforderung und prüfe jede Stufe.',50),
(2,1,'Was beschreibt die kanonische DNF?','["ODER aller Minterme mit Ausgang 1","UND aller Maxterme mit Ausgang 0","Nur die kürzeste Gleichung"]','ODER aller Minterme mit Ausgang 1','Die DNF fasst alle Eins-Minterme mit ODER zusammen.',100),
(2,2,'Was muss der Schaltplan bei ¬A + B enthalten?','["NOT vor A und ein OR-Gatter","AND mit A und B","Ein Flipflop"]','NOT vor A und ein OR-Gatter','Negation wird im Schaltplan als NOT-Gatter gezeichnet.',150),
(2,3,'Was ist ein Schaltnetz?','["Ausgänge hängen von aktuellen Eingängen ab","Ausgänge hängen zwingend von einem Speicherzustand ab","Es braucht immer einen Takt"]','Ausgänge hängen von aktuellen Eingängen ab','Ein Schaltnetz hat kein Gedächtnis.',200),
(2,4,'Wie prüfst du ein Schaltnetz systematisch?','["Alle Eingangskombinationen testen","Nur einen Fall testen","Nur die Zeichnung ansehen"]','Alle Eingangskombinationen testen','Vergleiche alle Zeilen mit der Wahrheitstabelle.',300),
(3,0,'Welche Paketgrößen sind in einem KV-Diagramm zulässig?','["1, 2, 4, 8 oder 16","3, 6 oder 9","Nur 4"]','1, 2, 4, 8 oder 16','Pakete haben eine Zweierpotenz an Feldern.',50),
(3,1,'Ein 4er-Paket im KV-Diagramm mit vier Variablen ergibt wie viele Literale?','["2","4","1"]','2','Zwei Variablen wechseln und entfallen.',100),
(3,2,'Darf eine Eins in zwei KV-Paketen liegen?','["Ja","Nein","Nur in Einzelpaketen"]','Ja','Überlappungen können für eine minimale Lösung nötig sein.',150),
(3,3,'Wie darf ein Don’t-Care-Feld bei der Minimierung genutzt werden?','["Als 0 oder 1, je nach Vorteil","Immer als 1","Immer als 0"]','Als 0 oder 1, je nach Vorteil','Die Belegung darf zur Vereinfachung gewählt werden.',200),
(3,4,'Welche Paketgröße ist optimal, wenn eine Eins Teil eines 8er-Pakets ist?','["Ein 8er-Paket","Zwei 4er-Pakete","Acht einzelne Pakete"]','Ein 8er-Paket','Das größte sinnvolle Paket eliminiert mehr Variablen.',300),
(4,0,'Was passiert beim NOR-RS-Latch mit S=R=0 nach einem gültigen Set?','["Q bleibt 1","Q wird 0","Q wechselt ständig"]','Q bleibt 1','Die Rückkopplung hält den gespeicherten Zustand.',50),
(4,1,'D ändert sich ohne aktive Taktflanke. Was passiert mit Q?','["Q bleibt unverändert","Q folgt D","Q wird 0"]','Q bleibt unverändert','Ein D-Flipflop übernimmt D nur an der steigenden Flanke.',100),
(4,2,'Wie viele Bits werden für vier Zustände mindestens benötigt?','["2","4","1"]','2','Zwei Bits bilden vier Kombinationen.',150),
(4,3,'Was tut ein JK-Flipflop bei J=K=1 an der aktiven Flanke?','["Q toggelt","Q bleibt konstant","Q wird immer 1"]','Q toggelt','Bei J=K=1 invertiert sich der Zustand.',200),
(4,4,'Welche Folgezustandslogik zählt mit zwei D-Flipflops von 00 bis 11?','["D0=¬Q0; D1=Q1 XOR Q0","D0=Q0; D1=¬Q1","D0=Q1; D1=Q0"]','D0=¬Q0; D1=Q1 XOR Q0','Das niederwertige Bit toggelt immer, das obere bei Q0=1.',300)
on conflict(level,station) do update set question=excluded.question,choices=excluded.choices,answer=excluded.answer,explanation=excluded.explanation,xp=excluded.xp;

create or replace function logic_private.truth_value(p_n integer)
returns integer language sql immutable set search_path=''
as $function$ select case when ((p_n&1)=1) or (((p_n&8)=8) and (((p_n&4)=4) or ((p_n&2)=2))) then 1 else 0 end $function$;

create or replace function public.logic_grade_points(p_score integer)
returns integer language sql immutable set search_path=''
as $function$
 select case when p_score>=95 then 15 when p_score>=90 then 14 when p_score>=85 then 13
 when p_score>=80 then 12 when p_score>=75 then 11 when p_score>=70 then 10 when p_score>=65 then 9
 when p_score>=60 then 8 when p_score>=55 then 7 when p_score>=50 then 6 when p_score>=45 then 5
 when p_score>=40 then 4 when p_score>=33 then 3 when p_score>=27 then 2 when p_score>=20 then 1 else 0 end
$function$;

create or replace function public.logic_courses()
returns jsonb language plpgsql security definer set search_path=''
as $function$
begin
 if auth.uid() is null or not tw_private.is_teacher() then raise exception 'FORBIDDEN'; end if;
 return coalesce((select jsonb_agg(to_jsonb(c) order by c.title) from logic_private.courses c where c.owner=auth.uid()),'[]'::jsonb);
end $function$;

create or replace function public.logic_create(p_title text,p_code text)
returns uuid language plpgsql security definer set search_path=''
as $function$
declare v_id uuid;
begin
 if auth.uid() is null or not tw_private.is_teacher() then raise exception 'FORBIDDEN'; end if;
 if p_title is null or length(trim(p_title)) not between 1 and 80 or p_code is null or upper(trim(p_code)) !~ '^[A-Z0-9-]{4,32}$' then raise exception 'INVALID'; end if;
 insert into logic_private.courses(owner,title,code) values(auth.uid(),trim(p_title),upper(trim(p_code))) returning id into v_id;
 return v_id;
end $function$;

create or replace function public.logic_join(p_name text,p_code text)
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare v_uid uuid:=auth.uid(); v_course logic_private.courses; v_student logic_private.students; v_tries integer;
begin
 if v_uid is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false)=false then raise exception 'STUDENT_SESSION_REQUIRED'; end if;
 if p_name is null or length(trim(p_name)) not between 1 and 40 or p_name ~ '[[:cntrl:]]' or p_code is null or length(trim(p_code)) not between 4 and 32 then
   return jsonb_build_object('ok',false,'message','Kurscode oder Vorname stimmt nicht.');
 end if;
 insert into logic_private.join_rate as jr(uid,window_start,attempts) values(v_uid,now(),1)
 on conflict(uid) do update set
  window_start=case when jr.window_start<now()-interval '10 minutes' then now() else jr.window_start end,
  attempts=case when jr.window_start<now()-interval '10 minutes' then 1 else least(7,jr.attempts+1) end
 returning attempts into v_tries;
 if v_tries>6 then return jsonb_build_object('ok',false,'message','Kurscode oder Vorname stimmt nicht. Bitte später erneut versuchen.'); end if;
 select c.* into v_course from logic_private.courses c where c.code=upper(trim(p_code)) and c.open=true;
 if not found then return jsonb_build_object('ok',false,'message','Kurscode oder Vorname stimmt nicht.'); end if;
 insert into logic_private.students(course,uid,name) values(v_course.id,v_uid,trim(p_name))
 on conflict(course,uid) do update set name=logic_private.students.name returning * into v_student;
 delete from logic_private.join_rate where uid=v_uid;
 return jsonb_build_object('ok',true,'student',jsonb_build_object('id',v_student.id,'name',v_student.name),
   'course',jsonb_build_object('id',v_course.id,'title',v_course.title,'levels',v_course.levels));
end $function$;

create or replace function public.logic_manage(p_course uuid,p_code text,p_levels integer[],p_open boolean)
returns void language plpgsql security definer set search_path=''
as $function$
begin
 if auth.uid() is null or not tw_private.is_teacher() then raise exception 'FORBIDDEN'; end if;
 if p_code is null or upper(trim(p_code)) !~ '^[A-Z0-9-]{4,32}$' or p_levels is null or cardinality(p_levels) not between 1 and 4
   or not p_levels <@ array[1,2,3,4] or cardinality(p_levels)<>(select count(distinct x) from unnest(p_levels) as u(x)) or p_open is null then raise exception 'INVALID'; end if;
 update logic_private.courses set code=upper(trim(p_code)),levels=p_levels,open=p_open where id=p_course and owner=auth.uid();
 if not found then raise exception 'FORBIDDEN'; end if;
end $function$;

create or replace function public.logic_lesson_create(p_course uuid,p_title text,p_level integer)
returns uuid language plpgsql security definer set search_path=''
as $function$
declare v_id uuid; v_levels integer[];
begin
 if auth.uid() is null or not tw_private.is_teacher() then raise exception 'FORBIDDEN'; end if;
 select levels into v_levels from logic_private.courses where id=p_course and owner=auth.uid();
 if not found then raise exception 'FORBIDDEN'; end if;
 if p_title is null or length(trim(p_title)) not between 1 and 80 or p_level is null or not (p_level=any(v_levels)) then raise exception 'INVALID'; end if;
 insert into logic_private.lessons(course,title,level,open) values(p_course,trim(p_title),p_level,false) returning id into v_id;
 return v_id;
end $function$;

create or replace function public.logic_lesson_create_v2(p_course uuid,p_title text,p_date date,p_level integer,p_competencies jsonb,p_weight numeric)
returns uuid language plpgsql security definer set search_path=''
as $function$
declare v_id uuid; v_levels integer[];
begin
 if auth.uid() is null or not tw_private.is_teacher() then raise exception 'FORBIDDEN'; end if;
 select levels into v_levels from logic_private.courses where id=p_course and owner=auth.uid();
 if not found then raise exception 'FORBIDDEN'; end if;
 if p_title is null or length(trim(p_title)) not between 1 and 80 or p_level is null or not (p_level=any(v_levels))
   or p_competencies is null or jsonb_typeof(p_competencies)<>'array' or jsonb_array_length(p_competencies)>12
   or p_weight is null or p_weight not between 0.1 and 5 then raise exception 'INVALID'; end if;
 insert into logic_private.lessons(course,title,level,open,lesson_date,competencies,weight)
 values(p_course,trim(p_title),p_level,false,p_date,p_competencies,p_weight) returning id into v_id;
 return v_id;
end $function$;

create or replace function public.logic_lesson_set_open(p_lesson uuid,p_open boolean)
returns void language plpgsql security definer set search_path=''
as $function$
begin
 if auth.uid() is null or not tw_private.is_teacher() or p_open is null then raise exception 'FORBIDDEN'; end if;
 update logic_private.lessons l set open=p_open,opened_at=case when p_open then coalesce(l.opened_at,now()) else l.opened_at end,
   closed_at=case when p_open then null else now() end
 from logic_private.courses c where l.id=p_lesson and c.id=l.course and c.owner=auth.uid();
 if not found then raise exception 'FORBIDDEN'; end if;
end $function$;

create or replace function public.logic_overview(p_course uuid)
returns jsonb language plpgsql security definer set search_path=''
as $function$
begin
 if auth.uid() is null or not tw_private.is_teacher() or not exists(select 1 from logic_private.courses c where c.id=p_course and c.owner=auth.uid()) then raise exception 'FORBIDDEN'; end if;
 return jsonb_build_object(
  'students',coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'name',s.name) order by s.name,s.id) from logic_private.students s where s.course=p_course),'[]'::jsonb),
  'lessons',coalesce((select jsonb_agg(jsonb_build_object('id',l.id,'title',l.title,'level',l.level,'open',l.open,'created',l.created,
    'date',l.lesson_date,'competencies',l.competencies,'weight',l.weight,'opened_at',l.opened_at,'closed_at',l.closed_at) order by l.created desc)
    from logic_private.lessons l where l.course=p_course),'[]'::jsonb),
  'results',coalesce((select jsonb_agg(jsonb_build_object('student',s.id,'student_name',s.name,'lesson',l.id,'lesson_title',l.title,'level',l.level,
    'attempts',(select count(*) from logic_private.attempts a where a.student=s.id and a.lesson=l.id),
    'best_score',(select max(a.score) from logic_private.attempts a where a.student=s.id and a.lesson=l.id),
    'suggestion',(select public.logic_grade_points(max(a.score)) from logic_private.attempts a where a.student=s.id and a.lesson=l.id),
    'grade',g.grade,'published',g.published,'feedback',g.feedback,
    'xp',(select coalesce(sum(x.xp),0) from logic_private.xp_events x where x.student=s.id))
    order by s.name,l.created desc)
    from logic_private.students s join logic_private.lessons l on l.course=s.course
    left join logic_private.grades g on g.lesson=l.id and g.student=s.id where s.course=p_course),'[]'::jsonb));
end $function$;

create or replace function public.logic_student_dashboard(p_course uuid default null)
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare v_student logic_private.students; v_course logic_private.courses; v_total integer;
begin
 if auth.uid() is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false)=false then raise exception 'STUDENT_SESSION_REQUIRED'; end if;
 select s.* into v_student from logic_private.students s where s.uid=auth.uid() and (p_course is null or s.course=p_course) order by s.id limit 1;
 if not found then raise exception 'NOT_JOINED'; end if;
 select c.* into v_course from logic_private.courses c where c.id=v_student.course;
 select coalesce(sum(x.xp),0)::integer into v_total from logic_private.xp_events x where x.student=v_student.id;
 return jsonb_build_object('student',jsonb_build_object('id',v_student.id,'name',v_student.name),
  'course',jsonb_build_object('id',v_course.id,'title',v_course.title,'code',v_course.code,'open',v_course.open),
  'levels',v_course.levels,'xp',v_total,
  'badges',to_jsonb(array_remove(array[case when v_total>=150 then 'Signalstarter' end,case when v_total>=500 then 'Schaltungsprofi' end,case when v_total>=1200 then 'Logic-Champion' end],null)),
  'lessons',coalesce((select jsonb_agg(jsonb_build_object('id',l.id,'title',l.title,'level',l.level,'open',l.open,'date',l.lesson_date,
    'competencies',l.competencies,'weight',l.weight,'attempts',(select count(*) from logic_private.attempts a where a.lesson=l.id and a.student=v_student.id),
    'submitted',exists(select 1 from logic_private.attempts a where a.lesson=l.id and a.student=v_student.id))
    order by l.lesson_date nulls last,l.created desc) from logic_private.lessons l where l.course=v_student.course),'[]'::jsonb),
  'grades',coalesce((select jsonb_agg(jsonb_build_object('lesson',l.title,'level',l.level,'grade',g.grade,'feedback',g.feedback,'updated',g.updated_at)
    order by g.updated_at desc) from logic_private.grades g join logic_private.lessons l on l.id=g.lesson
    where g.student=v_student.id and g.published=true),'[]'::jsonb));
end $function$;

create or replace function public.logic_start(p_lesson uuid)
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare v_student logic_private.students; v_lesson logic_private.lessons; v_course logic_private.courses;
 v_assignment logic_private.assignments; v_last integer; v_next integer; v_items jsonb; v_keys jsonb; v_total integer;
begin
 if auth.uid() is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false)=false then raise exception 'STUDENT_SESSION_REQUIRED'; end if;
 select s.* into v_student from logic_private.students s where s.uid=auth.uid()
  and s.course=(select l.course from logic_private.lessons l where l.id=p_lesson) limit 1;
 if not found then raise exception 'FORBIDDEN'; end if;
 select l.* into v_lesson from logic_private.lessons l where l.id=p_lesson;
 select c.* into v_course from logic_private.courses c where c.id=v_lesson.course;
 if not v_course.open or not v_lesson.open or not (v_lesson.level=any(v_course.levels)) then raise exception 'LESSON_CLOSED'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(p_lesson::text),pg_catalog.hashtext(v_student.id::text));
 select max(a.attempt_no) into v_last from logic_private.assignments a where a.lesson=p_lesson and a.student=v_student.id;
 if v_last is not null then
  select a.* into v_assignment from logic_private.assignments a where a.lesson=p_lesson and a.student=v_student.id and a.attempt_no=v_last
   and not exists(select 1 from logic_private.attempts x where x.assignment_id=a.id);
  if found then return jsonb_build_object('assignment',jsonb_build_object('id',v_assignment.id,'attempt',v_assignment.attempt_no,'items',v_assignment.items),
   'lesson',jsonb_build_object('id',v_lesson.id,'title',v_lesson.title,'level',v_lesson.level,'date',v_lesson.lesson_date,'competencies',v_lesson.competencies,'weight',v_lesson.weight)); end if;
 end if;
 v_next:=coalesce(v_last,0)+1;
 if v_next>20 then raise exception 'ATTEMPT_LIMIT'; end if;
 if v_lesson.level=3 then
  v_items:=jsonb_build_array(
   jsonb_build_object('id','truth','type','vector','title','Wahrheitstabelle','prompt','Trage Y für die Zeilennummern 0 bis 15 ein. A ist das höchstwertige Bit.','order',to_jsonb(array(select generate_series(0,15))),'weight',20),
   jsonb_build_object('id','kv','type','kv','title','KV-Diagramm','prompt','Trage dieselben Ausgangswerte in die vorgegebene KV-Reihenfolge ein.','order',to_jsonb(array[15,13,5,7,14,12,4,6,10,8,0,2,11,9,1,3]),'weight',20),
   jsonb_build_object('id','packages','type','packages','title','Paketbildung','prompt','Wähle die gültigen Pakete. Bilde größtmögliche Pakete und decke alle Einsen ab.','weight',25,
    'candidates',jsonb_build_array(
     jsonb_build_object('id','D','label','D · 8 Felder','cells',to_jsonb(array[1,3,5,7,9,11,13,15])),
     jsonb_build_object('id','AB','label','AB · 4 Felder','cells',to_jsonb(array[12,13,14,15])),
     jsonb_build_object('id','AC','label','AC · 4 Felder','cells',to_jsonb(array[10,11,14,15])),
     jsonb_build_object('id','CD','label','CD · 4 Felder','cells',to_jsonb(array[3,7,11,15])),
     jsonb_build_object('id','BCD','label','BCD · 2 Felder','cells',to_jsonb(array[7,15])),
     jsonb_build_object('id','AnBC','label','A¬B C · 2 Felder','cells',to_jsonb(array[10,11])))),
   jsonb_build_object('id','equation','type','choice','title','Minimierte Gleichung','prompt','Welche minimierte Gleichung bildet alle Einsen ab?','weight',20,
    'choices',jsonb_build_array(jsonb_build_object('id','eq1','label','D + AB + AC'),jsonb_build_object('id','eq2','label','A + B + C + D'),
     jsonb_build_object('id','eq3','label','D + A(B + ¬C)'),jsonb_build_object('id','eq4','label','AB + AC'))),
   jsonb_build_object('id','circuit','type','circuit','title','Schaltungsentwicklung','prompt','Baue die Funktion mit drei nacheinander nutzbaren Gattern nach.','weight',15,
    'inputs',jsonb_build_array('A','B','C','D','G1','G2'),'gateTypes',jsonb_build_array('AND','OR','NOT','NAND','NOR','XOR','XNOR')));
  v_keys:=jsonb_build_object('truth',array_to_string(array(select logic_private.truth_value(n)::text from generate_series(0,15) as g(n)),''),
   'kv',array_to_string(array(select logic_private.truth_value(n)::text from unnest(array[15,13,5,7,14,12,4,6,10,8,0,2,11,9,1,3]) as g(n)), ''),
   'packages',jsonb_build_array('D','AB','AC'),'equation','eq1');
  v_total:=100;
 else
  select jsonb_agg(jsonb_build_object('id',q.question_id,'type','choice','title',q.competency,'prompt',q.prompt,'choices',q.choices,'weight',1) order by q.ord),
   jsonb_object_agg(q.question_id,to_jsonb(q.answer)) into v_items,v_keys
  from (select question_id,competency,prompt,choices,answer,row_number() over(order by random()) as ord
    from logic_private.question_bank where level=v_lesson.level) q where q.ord<=8;
  if v_items is null or jsonb_array_length(v_items)<5 then raise exception 'QUESTION_BANK_INCOMPLETE'; end if;
  v_total:=jsonb_array_length(v_items);
 end if;
 insert into logic_private.assignments(lesson,student,attempt_no,items,answer_keys,total_weight)
  values(p_lesson,v_student.id,v_next,v_items,v_keys,v_total) returning * into v_assignment;
 return jsonb_build_object('assignment',jsonb_build_object('id',v_assignment.id,'attempt',v_assignment.attempt_no,'items',v_assignment.items),
  'lesson',jsonb_build_object('id',v_lesson.id,'title',v_lesson.title,'level',v_lesson.level,'date',v_lesson.lesson_date,'competencies',v_lesson.competencies,'weight',v_lesson.weight));
end $function$;

create or replace function public.logic_submit(p_assignment uuid,p_answers jsonb)
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare v_assignment logic_private.assignments; v_student logic_private.students; v_lesson logic_private.lessons; v_course logic_private.courses;
 v_item jsonb; v_gate jsonb; v_candidate jsonb; v_score integer:=0; v_weight integer; v_correct integer:=0; v_n integer; v_idx integer;
 v_key text; v_score_part integer; v_selected text[]; v_expected text[]; v_covered integer[]:=array[]::integer[];
 v_cell integer; v_legal boolean:=true; v_covers boolean:=true; v_gate_op text; v_src_a text; v_src_b text;
 v_a integer; v_b integer; v_g1 integer; v_g2 integer; v_g3 integer; v_result integer; v_circuit_ok boolean:=true;
begin
 if auth.uid() is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false)=false then raise exception 'STUDENT_SESSION_REQUIRED'; end if;
 if p_answers is null or jsonb_typeof(p_answers)<>'object' or octet_length(p_answers::text)>12000 then raise exception 'INVALID_ANSWERS'; end if;
 select a.* into v_assignment from logic_private.assignments a where a.id=p_assignment;
 if not found then raise exception 'FORBIDDEN'; end if;
 select s.* into v_student from logic_private.students s where s.id=v_assignment.student and s.uid=auth.uid();
 if not found then raise exception 'FORBIDDEN'; end if;
 select l.* into v_lesson from logic_private.lessons l where l.id=v_assignment.lesson;
 select c.* into v_course from logic_private.courses c where c.id=v_lesson.course;
 if not v_lesson.open or not v_course.open or not (v_lesson.level=any(v_course.levels)) then raise exception 'LESSON_CLOSED'; end if;
 if exists(select 1 from logic_private.attempts a where a.assignment_id=v_assignment.id) then
  return jsonb_build_object('ok',true,'attempt',v_assignment.attempt_no,'message','Diese Abgabe wurde bereits gespeichert.');
 end if;
 if v_lesson.level=3 then
  if coalesce(p_answers->>'truth','') !~ '^[01]{16}$'
     or coalesce(p_answers->>'kv','') !~ '^[01]{16}$'
     or coalesce(jsonb_typeof(p_answers->'packages'),'')<>'array'
     or coalesce(jsonb_array_length(p_answers->'packages'),0)<1
     or coalesce(p_answers->>'equation','')=''
     or coalesce(jsonb_typeof(p_answers->'circuit'),'')<>'array'
     or coalesce(jsonb_array_length(p_answers->'circuit'),0)<>3 then raise exception 'INCOMPLETE'; end if;
  if p_answers->>'truth'=v_assignment.answer_keys->>'truth' then
 v_score:=v_score+20; end if;
  if p_answers->>'kv'=v_assignment.answer_keys->>'kv' then v_score:=v_score+20; end if;
  if p_answers->>'equation'=v_assignment.answer_keys->>'equation' then v_score:=v_score+20; end if;
  if jsonb_typeof(p_answers->'packages')='array' and jsonb_array_length(p_answers->'packages') between 1 and 6 then
   select array_agg(value order by value) into v_selected from jsonb_array_elements_text(p_answers->'packages') as x(value);
   select array_agg(value order by value) into v_expected from jsonb_array_elements_text(v_assignment.answer_keys->'packages') as x(value);
   if cardinality(v_selected)<>(select count(distinct value) from jsonb_array_elements_text(p_answers->'packages') as x(value)) then v_legal:=false; end if;
   for v_key in select value from jsonb_array_elements_text(p_answers->'packages') as x(value) loop
    select c.value into v_candidate from jsonb_array_elements(v_assignment.items->2->'candidates') as c(value) where c.value->>'id'=v_key;
    if not found then v_legal:=false;
    else
     for v_cell in select value::integer from jsonb_array_elements_text(v_candidate->'cells') as x(value) loop
      if logic_private.truth_value(v_cell)=0 then v_legal:=false; end if;
      v_covered:=array_append(v_covered,v_cell);
     end loop;
    end if;
   end loop;
   for v_n in 0..15 loop if logic_private.truth_value(v_n)=1 and not (v_n=any(v_covered)) then v_covers:=false; end if; end loop;
   if v_selected=v_expected then v_score:=v_score+25; elsif v_legal and v_covers then v_score:=v_score+15; end if;
  end if;
  if jsonb_typeof(p_answers->'circuit')='array' and jsonb_array_length(p_answers->'circuit')=3 then
   for v_n in 0..15 loop
    v_g1:=0; v_g2:=0; v_g3:=0; v_idx:=0;
    for v_gate in select value from jsonb_array_elements(p_answers->'circuit') with ordinality as x(value,ord) order by ord loop
     v_idx:=v_idx+1; v_gate_op:=v_gate->>'op'; v_src_a:=v_gate->>'a'; v_src_b:=v_gate->>'b';
     if v_gate_op not in ('AND','OR','NOT','NAND','NOR','XOR','XNOR') then v_circuit_ok:=false; exit; end if;
     if v_src_a in ('G1','G2','G3') and substring(v_src_a from 2)::integer>=v_idx then v_circuit_ok:=false; exit; end if;
     if v_src_b in ('G1','G2','G3') and substring(v_src_b from 2)::integer>=v_idx then v_circuit_ok:=false; exit; end if;
     v_a:=case v_src_a when 'A' then (v_n>>3)&1 when 'B' then (v_n>>2)&1 when 'C' then (v_n>>1)&1 when 'D' then v_n&1 when 'G1' then v_g1 when 'G2' then v_g2 when 'G3' then v_g3 else null end;
     v_b:=case v_src_b when 'A' then (v_n>>3)&1 when 'B' then (v_n>>2)&1 when 'C' then (v_n>>1)&1 when 'D' then v_n&1 when 'G1' then v_g1 when 'G2' then v_g2 when 'G3' then v_g3 else null end;
     if v_a is null or (v_gate_op<>'NOT' and v_b is null) then v_circuit_ok:=false; exit; end if;
     v_result:=case v_gate_op when 'AND' then v_a & v_b when 'OR' then v_a | v_b when 'NOT' then 1-v_a
      when 'NAND' then 1-(v_a & v_b) when 'NOR' then 1-(v_a | v_b) when 'XOR' then v_a # v_b when 'XNOR' then 1-(v_a # v_b) end;
     if v_idx=1 then v_g1:=v_result; elsif v_idx=2 then v_g2:=v_result; else v_g3:=v_result; end if;
    end loop;
    if not v_circuit_ok then exit; end if;
    if v_g3=logic_private.truth_value(v_n) then v_correct:=v_correct+1; end if;
   end loop;
   if v_circuit_ok then v_score:=v_score+round(v_correct*15.0/16)::integer; end if;
  end if;
 else
  v_weight:=0; v_correct:=0;
  for v_item in select value from jsonb_array_elements(v_assignment.items) as x(value) loop
   if p_answers->>(v_item->>'id') is null then raise exception 'INCOMPLETE'; end if;
   v_weight:=v_weight+coalesce((v_item->>'weight')::integer,1);
   if p_answers->>(v_item->>'id')=v_assignment.answer_keys->>(v_item->>'id') then v_correct:=v_correct+coalesce((v_item->>'weight')::integer,1); end if;
  end loop;
  if v_weight>0 then v_score:=round(v_correct*100.0/v_weight)::integer; end if;
 end if;
 v_score:=greatest(0,least(100,v_score));
 insert into logic_private.attempts(lesson,student,answers,score,assignment_id) values(v_assignment.lesson,v_student.id,p_answers,v_score,v_assignment.id);
 return jsonb_build_object('ok',true,'attempt',v_assignment.attempt_no,'message','Abgabe sicher gespeichert. Deine Lehrkraft gibt die Note nach der Prüfung frei.');
end $function$;

create or replace function public.logic_attempt_detail(p_lesson uuid,p_student uuid)
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare v_course uuid;
begin
 if auth.uid() is null or not tw_private.is_teacher() then raise exception 'FORBIDDEN'; end if;
 select l.course into v_course from logic_private.lessons l join logic_private.courses c on c.id=l.course where l.id=p_lesson and c.owner=auth.uid();
 if not found or not exists(select 1 from logic_private.students s where s.id=p_student and s.course=v_course) then raise exception 'FORBIDDEN'; end if;
 return jsonb_build_object('student',(select jsonb_build_object('id',s.id,'name',s.name) from logic_private.students s where s.id=p_student),
  'lesson',(select jsonb_build_object('id',l.id,'title',l.title,'level',l.level) from logic_private.lessons l where l.id=p_lesson),
  'attempts',coalesce((select jsonb_agg(jsonb_build_object('attempt',a.attempt_no,'started',a.created,'items',a.items,'answer_key',a.answer_keys,
    'answers',t.answers,'score',t.score,'submitted_at',t.created) order by a.attempt_no)
    from logic_private.assignments a left join logic_private.attempts t on t.assignment_id=a.id where a.lesson=p_lesson and a.student=p_student),'[]'::jsonb),
  'grade',(select jsonb_build_object('grade',g.grade,'published',g.published,'feedback',g.feedback,'updated',g.updated_at)
    from logic_private.grades g where g.lesson=p_lesson and g.student=p_student),
  'history',coalesce((select jsonb_agg(jsonb_build_object('old_grade',h.old_grade,'new_grade',h.new_grade,'old_published',h.old_published,
    'published',h.new_published,'feedback',h.feedback,'changed',h.changed_at) order by h.changed_at desc)
    from logic_private.grade_history h where h.lesson=p_lesson and h.student=p_student),'[]'::jsonb));
end $function$;

create or replace function public.logic_review(p_lesson uuid,p_student uuid,p_grade integer,p_publish boolean,p_feedback text)
returns void language plpgsql security definer set search_path=''
as $function$
declare v_old_grade integer; v_old_published boolean; v_feedback text:=left(coalesce(p_feedback,''),2000);
begin
 if auth.uid() is null or not tw_private.is_teacher() or p_grade is null or p_grade not between 0 and 15 or p_publish is null then raise exception 'INVALID'; end if;
 if not exists(select 1 from logic_private.lessons l join logic_private.courses c on c.id=l.course join logic_private.students s on s.course=c.id
   where l.id=p_lesson and s.id=p_student and c.owner=auth.uid()) then raise exception 'FORBIDDEN'; end if;
 if not exists(select 1 from logic_private.attempts a where a.lesson=p_lesson and a.student=p_student) then raise exception 'NOT_SUBMITTED'; end if;
 select g.grade,g.published into v_old_grade,v_old_published from logic_private.grades g where g.lesson=p_lesson and g.student=p_student;
 insert into logic_private.grades(lesson,student,grade,published,feedback,teacher,updated_at)
  values(p_lesson,p_student,p_grade,p_publish,v_feedback,auth.uid(),now())
  on conflict(lesson,student) do update set grade=excluded.grade,published=excluded.published,feedback=excluded.feedback,teacher=excluded.teacher,updated_at=now();
 insert into logic_private.grade_history(lesson,student,teacher,old_grade,new_grade,old_published,new_published,feedback)
  values(p_lesson,p_student,auth.uid(),v_old_grade,p_grade,v_old_published,p_publish,v_feedback);
end $function$;

create or replace function public.logic_grade_my(p_course uuid default null)
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare v_student uuid;
begin
 if auth.uid() is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false)=false then raise exception 'STUDENT_SESSION_REQUIRED'; end if;
 select s.id into v_student from logic_private.students s where s.uid=auth.uid() and (p_course is null or s.course=p_course) order by s.id limit 1;
 if not found then raise exception 'NOT_JOINED'; end if;
 return coalesce((select jsonb_agg(jsonb_build_object('lesson',l.title,'level',l.level,'grade',g.grade,'feedback',g.feedback,'updated',g.updated_at) order by g.updated_at desc)
  from logic_private.grades g join logic_private.lessons l on l.id=g.lesson where g.student=v_student and g.published=true),'[]'::jsonb);
end $function$;

create or replace function public.logic_xp_question(p_level integer,p_station integer,p_course uuid)
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare v_student uuid; v_q logic_private.xp_challenges; v_done boolean;
begin
 if auth.uid() is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false)=false then raise exception 'STUDENT_SESSION_REQUIRED'; end if;
 select s.id into v_student from logic_private.students s where s.uid=auth.uid() and s.course=p_course;
 if not found or not exists(select 1 from logic_private.courses c where c.id=p_course and p_level=any(c.levels)) then raise exception 'FORBIDDEN'; end if;
 select * into v_q from logic_private.xp_challenges where level=p_level and station=p_station;
 if not found then raise exception 'INVALID'; end if;
 select exists(select 1 from logic_private.xp_events e where e.student=v_student and e.event_key=p_level::text||':'||p_station::text) into v_done;
 return jsonb_build_object('level',p_level,'station',p_station,'question',v_q.question,'choices',v_q.choices,'xp',v_q.xp,'done',v_done);
end $function$;

create or replace function public.logic_xp_answer(p_level integer,p_station integer,p_answer text,p_course uuid)
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare v_student uuid; v_q logic_private.xp_challenges; v_awarded boolean:=false; v_correct boolean;
begin
 if auth.uid() is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false)=false then raise exception 'STUDENT_SESSION_REQUIRED'; end if;
 select s.id into v_student from logic_private.students s where s.uid=auth.uid() and s.course=p_course;
 if not found or not exists(select 1 from logic_private.courses c where c.id=p_course and p_level=any(c.levels)) then raise exception 'FORBIDDEN'; end if;
 select * into v_q from logic_private.xp_challenges where level=p_level and station=p_station;
 if not found then raise exception 'INVALID'; end if;
 v_correct:=p_answer=v_q.answer;
 if v_correct then
  insert into logic_private.xp_events(student,event_key,xp) values(v_student,p_level::text||':'||p_station::text,v_q.xp)
   on conflict(student,event_key) do nothing;
  v_awarded:=found;
 end if;
 return jsonb_build_object('correct',v_correct,'awarded',v_awarded,'xp',case when v_awarded then v_q.xp else 0 end,'explanation',case when v_correct then v_q.explanation else null end);
end $function$;

revoke all on function public.logic_courses() from public,anon,authenticated;
revoke all on function public.logic_create(text,text) from public,anon,authenticated;
revoke all on function public.logic_join(text,text) from public,anon,authenticated;
revoke all on function public.logic_manage(uuid,text,integer[],boolean) from public,anon,authenticated;
revoke all on function public.logic_lesson_create(uuid,text,integer) from public,anon,authenticated;
revoke all on function public.logic_lesson_create_v2(uuid,text,date,integer,jsonb,numeric) from public,anon,authenticated;
revoke all on function public.logic_lesson_set_open(uuid,boolean) from public,anon,authenticated;
revoke all on function public.logic_grade_points(integer) from public,anon,authenticated;
revoke all on function public.logic_overview(uuid) from public,anon,authenticated;
revoke all on function public.logic_review(uuid,uuid,integer,boolean,text) from public,anon,authenticated;
revoke all on function public.logic_student_dashboard(uuid) from public,anon,authenticated;
revoke all on function public.logic_start(uuid) from public,anon,authenticated;
revoke all on function public.logic_submit(uuid,jsonb) from public,anon,authenticated;
revoke all on function public.logic_attempt_detail(uuid,uuid) from public,anon,authenticated;
revoke all on function public.logic_grade_my(uuid) from public,anon,authenticated;
revoke all on function public.logic_xp_question(integer,integer,uuid) from public,anon,authenticated;
revoke all on function public.logic_xp_answer(integer,integer,text,uuid) from public,anon,authenticated;

grant execute on function public.logic_courses() to authenticated;
grant execute on function public.logic_create(text,text) to authenticated;
grant execute on function public.logic_join(text,text) to authenticated;
grant execute on function public.logic_manage(uuid,text,integer[],boolean) to authenticated;
grant execute on function public.logic_lesson_create(uuid,text,integer) to authenticated;
grant execute on function public.logic_lesson_create_v2(uuid,text,date,integer,jsonb,numeric) to authenticated;
grant execute on function public.logic_lesson_set_open(uuid,boolean) to authenticated;
grant execute on function public.logic_grade_points(integer) to authenticated;
grant execute on function public.logic_overview(uuid) to authenticated;
grant execute on function public.logic_review(uuid,uuid,integer,boolean,text) to authenticated;
grant execute on function public.logic_student_dashboard(uuid) to authenticated;
grant execute on function public.logic_start(uuid) to authenticated;
grant execute on function public.logic_submit(uuid,jsonb) to authenticated;
grant execute on function public.logic_attempt_detail(uuid,uuid) to authenticated;
grant execute on function public.logic_grade_my(uuid) to authenticated;
grant execute on function public.logic_xp_question(integer,integer,uuid) to authenticated;
grant execute on function public.logic_xp_answer(integer,integer,text,uuid) to authenticated;