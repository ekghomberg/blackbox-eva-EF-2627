CREATE FUNCTION public.tw_set_course_code(p_course uuid, p_code text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE candidate text := lower(btrim(p_code));
BEGIN
 IF NOT coalesce(tw_private.owns_course(p_course), false) THEN RAISE EXCEPTION 'TW_FORBIDDEN'; END IF;
 IF candidate IS NULL OR candidate !~ '^[a-z0-9][a-z0-9-]{4,22}[a-z0-9]$' THEN
  RAISE EXCEPTION 'Bitte einen gültigen Kurscode mit 6–24 Zeichen eingeben.';
 END IF;
 UPDATE tw_private.courses SET code=candidate
 WHERE id=p_course AND owner=auth.uid() AND module='energie';
 IF NOT FOUND THEN RAISE EXCEPTION 'TW_FORBIDDEN'; END IF;
 RETURN true;
EXCEPTION WHEN unique_violation THEN
 RAISE EXCEPTION 'Dieser Kurscode ist bereits vergeben.';
END;
$$;
REVOKE ALL ON FUNCTION public.tw_set_course_code(uuid,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tw_set_course_code(uuid,text) TO authenticated;
