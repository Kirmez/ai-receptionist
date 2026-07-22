-- =====================================================================
-- Migration 0016: version-control rls_auto_enable() + harden its exposure
--
-- public.rls_auto_enable() already exists in the live database (created
-- directly via the SQL Editor at some point, never committed to this
-- project's migration history). It's an event trigger function that
-- automatically enables RLS on any new table created in the public
-- schema — a safety net against a future migration forgetting to do so
-- manually. Recreated here verbatim so it's finally version-controlled.
--
-- Supabase's linter flags it as callable via the public REST API, since
-- every public-schema function is auto-exposed as an RPC endpoint by
-- default. In practice a RETURNS event_trigger function can't actually be
-- invoked as a normal SQL function — Postgres only allows event-trigger
-- functions to run from the event trigger machinery itself; calling it
-- directly errors with "event trigger functions can only be called as
-- event triggers." Revoking EXECUTE from anon/authenticated can't change
-- real behavior here, but it clears the linter warning cleanly and costs
-- nothing.
-- =====================================================================

create or replace function public.rls_auto_enable()
 returns event_trigger
 language plpgsql
 security definer
 set search_path to 'pg_catalog'
as $function$
DECLARE
  cmd record;
BEGIN
  FOR cmd IN
    SELECT *
    FROM pg_event_trigger_ddl_commands()
    WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      AND object_type IN ('table','partitioned table')
  LOOP
     IF cmd.schema_name IS NOT NULL AND cmd.schema_name IN ('public') AND cmd.schema_name NOT IN ('pg_catalog','information_schema') AND cmd.schema_name NOT LIKE 'pg_toast%' AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
      BEGIN
        EXECUTE format('alter table if exists %s enable row level security', cmd.object_identity);
        RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
      END;
     ELSE
        RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
     END IF;
  END LOOP;
END;
$function$;

revoke execute on function public.rls_auto_enable() from public;
revoke execute on function public.rls_auto_enable() from anon;
revoke execute on function public.rls_auto_enable() from authenticated;
