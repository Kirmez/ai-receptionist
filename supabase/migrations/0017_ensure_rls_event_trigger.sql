-- =====================================================================
-- Migration 0017: version-control the ensure_rls event trigger
--
-- Registers the event trigger that fires public.rls_auto_enable() (see
-- migration 0016) on new table creation — confirmed against production
-- via `select evtname, evtevent, evtenabled, evttags from pg_event_trigger
-- where evtfoid = 'public.rls_auto_enable'::regproc`:
--   evtname:    ensure_rls
--   evtevent:   ddl_command_end
--   evtenabled: O  (origin — the normal enabled state; a plain CREATE
--               EVENT TRIGGER with no ENABLE clause produces this, so no
--               extra ALTER EVENT TRIGGER is needed to match production)
--   evttags:    CREATE TABLE, CREATE TABLE AS, SELECT INTO
--
-- CREATE EVENT TRIGGER has no OR REPLACE/IF NOT EXISTS, so this drops and
-- recreates by the same fixed name to stay safely re-runnable rather than
-- erroring (or silently duplicating) on a second apply.
-- =====================================================================

drop event trigger if exists ensure_rls;

create event trigger ensure_rls
  on ddl_command_end
  when tag in ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
  execute function public.rls_auto_enable();
