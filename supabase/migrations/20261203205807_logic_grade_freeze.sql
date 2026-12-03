-- A released grade is final for this student and lesson until a teacher withdraws it.
-- Keep the original guarded implementations private from client roles and expose
-- narrow wrappers that enforce the release state before start/submit.
alter function public.logic_start(uuid) rename to logic_start_unfrozen;
revoke all on function public.logic_start_unfrozen(uuid) from public, anon, authenticated;

create or replace function public.logic_start(p_lesson uuid)
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare v_student uuid;
begin
 if auth.uid() is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false)=false then raise exception 'STUDENT_SESSION_REQUIRED'; end if;
 select s.id into v_student from logic_private.students s join logic_private.lessons l on l.course=s.course
  where s.uid=auth.uid() and l.id=p_lesson limit 1;
 if not found then raise exception 'FORBIDDEN'; end if;
 if exists(select 1 from logic_private.grades g where g.lesson=p_lesson and g.student=v_student and g.published=true) then
  raise exception 'GRADE_RELEASED';
 end if;
 return public.logic_start_unfrozen(p_lesson);
end $function$;

alter function public.logic_submit(uuid,jsonb) rename to logic_submit_unfrozen;
revoke all on function public.logic_submit_unfrozen(uuid,jsonb) from public, anon, authenticated;

create or replace function public.logic_submit(p_assignment uuid,p_answers jsonb)
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare v_student uuid; v_lesson uuid;
begin
 if auth.uid() is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false)=false then raise exception 'STUDENT_SESSION_REQUIRED'; end if;
 select a.student,a.lesson into v_student,v_lesson from logic_private.assignments a
  join logic_private.students s on s.id=a.student where a.id=p_assignment and s.uid=auth.uid();
 if not found then raise exception 'FORBIDDEN'; end if;
 if exists(select 1 from logic_private.grades g where g.lesson=v_lesson and g.student=v_student and g.published=true)
   and not exists(select 1 from logic_private.attempts t where t.assignment_id=p_assignment) then
  raise exception 'GRADE_RELEASED';
 end if;
 return public.logic_submit_unfrozen(p_assignment,p_answers);
end $function$;

-- Let the learner dashboard show that a released mission is closed for further attempts.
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
    'submitted',exists(select 1 from logic_private.attempts a where a.lesson=l.id and a.student=v_student.id),
    'published',coalesce((select g.published from logic_private.grades g where g.lesson=l.id and g.student=v_student.id),false))
    order by l.lesson_date nulls last,l.created desc) from logic_private.lessons l where l.course=v_student.course),'[]'::jsonb),
  'grades',coalesce((select jsonb_agg(jsonb_build_object('lesson',l.title,'level',l.level,'grade',g.grade,'feedback',g.feedback,'updated',g.updated_at)
    order by g.updated_at desc) from logic_private.grades g join logic_private.lessons l on l.id=g.lesson
    where g.student=v_student.id and g.published=true),'[]'::jsonb));
end $function$;

revoke all on function public.logic_start(uuid) from public,anon,authenticated;
revoke all on function public.logic_submit(uuid,jsonb) from public,anon,authenticated;
revoke all on function public.logic_student_dashboard(uuid) from public,anon,authenticated;
grant execute on function public.logic_start(uuid) to authenticated;
grant execute on function public.logic_submit(uuid,jsonb) to authenticated;
grant execute on function public.logic_student_dashboard(uuid) to authenticated;
