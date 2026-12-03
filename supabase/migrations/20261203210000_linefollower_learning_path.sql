-- Additive EF line-follower learning path. Existing Blackbox states and grades remain untouched.
create table if not exists tw_private.linefollower_progress (
  student_id uuid primary key references public.tw_students(id) on delete cascade,
  state jsonb not null default
    '{"version":1,"activeLevel":1,"completed":[],"answers":{},"attempts":{},"scores":{},"readyForReview":false,"reflection":""}'::jsonb,
  revision integer not null default 0 check (revision >= 0),
  project_released boolean not null default false,
  released_at timestamptz,
  released_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  check (jsonb_typeof(state) = 'object')
);

alter table tw_private.linefollower_progress enable row level security;
revoke all on table tw_private.linefollower_progress from public, anon, authenticated;

create or replace function tw_private.valid_linefollower_state(s jsonb)
returns boolean
language plpgsql
immutable
set search_path to ''
as $function$
declare
  k text;
  v jsonb;
  completed_count integer := 0;
  object_count integer;
begin
  if jsonb_typeof(s) is distinct from 'object' or octet_length(s::text) > 65536 then
    return false;
  end if;
  select count(*) into object_count from jsonb_object_keys(s);
  if object_count <> 8 or not (s ?& array[
    'version','activeLevel','completed','answers','attempts','scores','readyForReview','reflection'
  ]) then
    return false;
  end if;
  if jsonb_typeof(s->'version') is distinct from 'number' or (s->>'version')::integer <> 1 then
    return false;
  end if;
  if jsonb_typeof(s->'activeLevel') is distinct from 'number'
     or (s->>'activeLevel')::integer not between 1 and 8 then
    return false;
  end if;
  if jsonb_typeof(s->'completed') is distinct from 'array'
     or jsonb_array_length(s->'completed') > 7 then
    return false;
  end if;
  for v in select value from jsonb_array_elements(s->'completed') loop
    if jsonb_typeof(v) is distinct from 'number' or (v#>>'{}')::integer not between 1 and 7 then
      return false;
    end if;
    completed_count := completed_count + 1;
  end loop;
  if completed_count <> (
    select count(distinct value) from jsonb_array_elements_text(s->'completed')
  ) then
    return false;
  end if;
  if jsonb_typeof(s->'answers') is distinct from 'object' then return false; end if;
  select count(*) into object_count from jsonb_object_keys(s->'answers');
  if object_count > 32 then return false; end if;
  for k,v in select * from jsonb_each(s->'answers') loop
    if k !~ '^l[1-8]q[1-4]$' or jsonb_typeof(v) is distinct from 'number'
       or (v#>>'{}')::integer not between 0 and 3 then
      return false;
    end if;
  end loop;
  if jsonb_typeof(s->'attempts') is distinct from 'object' then return false; end if;
  select count(*) into object_count from jsonb_object_keys(s->'attempts');
  if object_count > 8 then return false; end if;
  for k,v in select * from jsonb_each(s->'attempts') loop
    if k !~ '^[1-8]$' or jsonb_typeof(v) is distinct from 'number'
       or (v#>>'{}')::integer not between 0 and 100 then
      return false;
    end if;
  end loop;
  if jsonb_typeof(s->'scores') is distinct from 'object' then return false; end if;
  select count(*) into object_count from jsonb_object_keys(s->'scores');
  if object_count > 8 then return false; end if;
  for k,v in select * from jsonb_each(s->'scores') loop
    if k !~ '^[1-8]$' or jsonb_typeof(v) is distinct from 'number'
       or (v#>>'{}')::integer not between 0 and 4 then
      return false;
    end if;
  end loop;
  if jsonb_typeof(s->'readyForReview') is distinct from 'boolean'
     or jsonb_typeof(s->'reflection') is distinct from 'string'
     or length(s->>'reflection') > 1000 then
    return false;
  end if;
  return true;
exception when others then
  return false;
end
$function$;

create or replace function public.tw_linefollower_get()
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  sid uuid := auth.uid();
  cid uuid;
  p tw_private.linefollower_progress;
begin
  if sid is null or not coalesce((auth.jwt()->>'is_anonymous')::boolean, false) then
    raise exception 'TW_FORBIDDEN';
  end if;
  select s.course_id into cid
  from public.tw_students s
  join tw_private.courses c on c.id = s.course_id and c.module = 'blackbox'
  where s.id = sid;
  if cid is null then raise exception 'TW_FORBIDDEN'; end if;

  insert into tw_private.linefollower_progress(student_id)
  values (sid) on conflict (student_id) do nothing;
  select * into p from tw_private.linefollower_progress where student_id = sid;
  return jsonb_build_object(
    'state', p.state,
    'revision', p.revision,
    'project_released', p.project_released,
    'released_at', p.released_at
  );
end
$function$;

create or replace function public.tw_linefollower_save(p_state jsonb, p_revision integer)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  sid uuid := auth.uid();
  cid uuid;
  p tw_private.linefollower_progress;
  new_revision integer;
begin
  if sid is null or not coalesce((auth.jwt()->>'is_anonymous')::boolean, false) then
    raise exception 'TW_FORBIDDEN';
  end if;
  select s.course_id into cid
  from public.tw_students s
  join tw_private.courses c on c.id = s.course_id and c.module = 'blackbox'
  where s.id = sid;
  if cid is null then raise exception 'TW_FORBIDDEN'; end if;
  if p_revision is null or not tw_private.valid_linefollower_state(p_state) then
    raise exception 'Ungültiger Lernstand';
  end if;
  if coalesce((p_state->>'readyForReview')::boolean, false)
     and (
       not coalesce((p_state->'completed') @> '[1,2,3,4,5,6,7]'::jsonb, false)
       or coalesce((p_state#>>'{scores,8}')::integer, 0) < 3
       or length(btrim(p_state->>'reflection')) < 30
     ) then
    raise exception 'Bitte alle Missionen, den Sicherheitscheck und die Erklärung abschließen.';
  end if;

  insert into tw_private.linefollower_progress(student_id)
  values (sid) on conflict (student_id) do nothing;
  select * into p from tw_private.linefollower_progress where student_id = sid for update;
  if p.revision is distinct from p_revision then
    raise exception 'TW_CONFLICT: Neuerer Lernstand vorhanden';
  end if;
  if p.state = p_state then
    return jsonb_build_object('revision', p.revision);
  end if;
  update tw_private.linefollower_progress
  set state = p_state, revision = revision + 1, updated_at = now()
  where student_id = sid returning revision into new_revision;
  return jsonb_build_object('revision', new_revision);
end
$function$;

create or replace function public.tw_linefollower_list(p_course uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $function$
begin
  if not tw_private.owns_course(p_course)
     or not exists(select 1 from tw_private.courses where id = p_course and module = 'blackbox') then
    raise exception 'TW_FORBIDDEN';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', s.id,
      'name', s.name,
      'state', coalesce(p.state,
        '{"version":1,"activeLevel":1,"completed":[],"answers":{},"attempts":{},"scores":{},"readyForReview":false,"reflection":""}'::jsonb),
      'revision', coalesce(p.revision, 0),
      'project_released', coalesce(p.project_released, false),
      'released_at', p.released_at,
      'updated_at', coalesce(p.updated_at, s.updated_at)
    ) order by s.name, s.id)
    from public.tw_students s
    left join tw_private.linefollower_progress p on p.student_id = s.id
    where s.course_id = p_course
  ), '[]'::jsonb);
end
$function$;

create or replace function public.tw_linefollower_release(
  p_course uuid,
  p_student uuid,
  p_release boolean,
  p_revision integer
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  p tw_private.linefollower_progress;
begin
  if not tw_private.owns_course(p_course)
     or not exists(select 1 from tw_private.courses where id = p_course and module = 'blackbox') then
    raise exception 'TW_FORBIDDEN';
  end if;
  if p_release is null or p_revision is null
     or not exists(select 1 from public.tw_students where id = p_student and course_id = p_course) then
    raise exception 'TW_FORBIDDEN';
  end if;

  insert into tw_private.linefollower_progress(student_id)
  values (p_student) on conflict (student_id) do nothing;
  select * into p from tw_private.linefollower_progress
  where student_id = p_student for update;
  if p.revision is distinct from p_revision then
    raise exception 'TW_CONFLICT: Lernstand inzwischen geändert';
  end if;
  if p_release and (
    not coalesce((p.state->>'readyForReview')::boolean, false)
    or not coalesce((p.state->'completed') @> '[1,2,3,4,5,6,7]'::jsonb, false)
    or coalesce((p.state#>>'{scores,8}')::integer, 0) < 3
    or length(btrim(p.state->>'reflection')) < 30
  ) then
    raise exception 'TW_NOT_READY: Der Sicherheitscheck ist noch nicht abgeschlossen.';
  end if;

  update tw_private.linefollower_progress
  set project_released = p_release,
      released_at = case when p_release then now() else null end,
      released_by = case when p_release then auth.uid() else null end,
      updated_at = now()
  where student_id = p_student;
  return jsonb_build_object('project_released', p_release);
end
$function$;

revoke all on function tw_private.valid_linefollower_state(jsonb) from public, anon, authenticated;
revoke all on function public.tw_linefollower_get() from public;
revoke all on function public.tw_linefollower_save(jsonb, integer) from public;
revoke all on function public.tw_linefollower_list(uuid) from public;
revoke all on function public.tw_linefollower_release(uuid, uuid, boolean, integer) from public;
grant execute on function public.tw_linefollower_get() to anon, authenticated;
grant execute on function public.tw_linefollower_save(jsonb, integer) to anon, authenticated;
grant execute on function public.tw_linefollower_list(uuid) to anon, authenticated;
grant execute on function public.tw_linefollower_release(uuid, uuid, boolean, integer) to anon, authenticated;
