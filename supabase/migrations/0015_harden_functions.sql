-- =====================================================================
-- Migration 0015: harden function search_path + RPC exposure
--
-- Supabase's security linter flagged three issues:
--
-- 1/2. public.set_updated_at() and public.set_message_business_id() have
--    a mutable search_path — neither pinned one, so they resolve
--    unqualified names against whatever search_path is active in the
--    calling session, which a sufficiently-privileged caller could
--    manipulate to redirect the function at objects it doesn't expect.
--    Re-created with `set search_path = public`, matching the pattern
--    already used by current_user_business_ids() below.
--
-- 3. public.current_user_business_ids() is SECURITY DEFINER and, because
--    Supabase auto-exposes every public-schema function as a PostgREST
--    RPC endpoint, is callable by both anon and authenticated. Calling it
--    as anon today already safely returns an empty set (auth.uid() is
--    null with no JWT, and `user_id = null` never matches any row) — this
--    is not a live data leak. But the broad EXECUTE grant is unnecessary
--    surface, and SECURITY DEFINER means it runs with the function
--    owner's privileges rather than the caller's, bypassing
--    business_members' own RLS entirely and making the function's WHERE
--    clause the *only* guard. Switching to SECURITY INVOKER makes the
--    members_self_select RLS policy (user_id = auth.uid()) an
--    independent second layer instead — a future bug in this function
--    could no longer bypass it. authenticated still needs EXECUTE (every
--    tenant-table RLS policy calls this as a subquery); anon does not.
-- =====================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.set_message_business_id()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.business_id is null then
    select business_id into new.business_id from public.conversations where id = new.conversation_id;
  end if;
  return new;
end;
$$;

create or replace function public.current_user_business_ids()
returns setof uuid
language sql
stable
security invoker
set search_path = public
as $$
  select business_id from public.business_members where user_id = auth.uid();
$$;

revoke execute on function public.current_user_business_ids() from public;
revoke execute on function public.current_user_business_ids() from anon;
grant execute on function public.current_user_business_ids() to authenticated;
