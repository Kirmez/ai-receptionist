-- =====================================================================
-- Migration 0029: delete demo requests after 12 months
--
-- The privacy policy says demo requests are kept for 12 months. This job
-- runs inside the database once a day (03:15 UTC) with pg_cron. Safe to
-- run again: scheduling under the same name replaces the job.
--
-- If "create extension" fails with a permission error, enable pg_cron in
-- the Supabase dashboard (Integrations > Cron) and run this file again.
--
-- To check the job and its latest runs:
--
--   select jobname, schedule, active from cron.job;
--   select status, return_message, start_time from cron.job_run_details
--   order by start_time desc limit 5;
-- =====================================================================

create extension if not exists pg_cron;

select cron.schedule(
  'delete-old-demo-requests',
  '15 3 * * *',
  $$delete from public.demo_requests where created_at < now() - interval '12 months'$$
);
