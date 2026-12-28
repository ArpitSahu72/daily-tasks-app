-- Daily Task: Automated Email Reminder Cron Setup
-- Paste this script into your Supabase Dashboard -> SQL Editor and run it.
--
-- Before running, replace the two placeholders below:
--   1. <YOUR_PROJECT_REF>   -> Found in Project Settings -> General -> Reference ID
--                              (e.g., if URL is https://abcdefghijkl.supabase.co, ref is abcdefghijkl)
--   2. <YOUR_ANON_OR_SERVICE_ROLE_KEY>
--                           -> Found in Project Settings -> API Keys.
--                              Using your service_role key (or storing it in Supabase Vault)
--                              is recommended for server-to-server cron jobs.

-- 1. Enable required extensions
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- 1b. Ensure the Edge Function's service_role client can read public.tasks
grant usage on schema public to service_role;
grant select on table public.tasks to service_role;

-- 2. Remove an existing schedule with the same name so this script is safe to re-run
do $$
begin
  if exists (
    select 1 from cron.job where jobname = 'send-daily-task-reminders'
  ) then
    perform cron.unschedule('send-daily-task-reminders');
  end if;
end $$;

-- 3. Schedule the Edge Function to run daily at 8:00 PM IST (14:30 UTC)
--    Cron format: minute hour day-of-month month day-of-week (all times in UTC)
select
  cron.schedule(
    'send-daily-task-reminders',
    '30 14 * * *',
    $$
    select
      net.http_post(
        url := 'https://<YOUR_PROJECT_REF>.supabase.co/functions/v1/send-task-reminders',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer <YOUR_ANON_OR_SERVICE_ROLE_KEY>'
        ),
        body := '{}'::jsonb
      ) as request_id;
    $$
  );

-- ---------------------------------------------------------------------------
-- Helpful verification & management queries (optional — run individually)
-- ---------------------------------------------------------------------------

-- View scheduled jobs:
-- select jobid, jobname, schedule, active from cron.job;

-- Check recent cron execution history:
-- select * from cron.job_run_details order by start_time desc limit 10;

-- Check HTTP responses from pg_net:
-- select id, status_code, content, created from net._http_response order by created desc limit 10;

-- Pause / remove the cron job:
-- select cron.unschedule('send-daily-task-reminders');
