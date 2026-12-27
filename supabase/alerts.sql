-- Instant alerts: when a message arrives, start the recipient's own Claude scheduled task, which collects it.
-- Run this once, after mailbox.sql. It is safe to run again.
-- To remove it: drop function public.teammate_alert_ticket, public.teammate_alert_on, public.teammate_alert_off,
--   public.teammate_alert_status;
--   drop function teammate.alert cascade; drop table teammate.alerts;
create extension if not exists pg_net with schema extensions;

create table if not exists teammate.alerts (
  person uuid primary key references teammate.people on delete cascade,
  ticket_hash bytea unique,       -- a link to the setup page that works once, for 30 minutes
  ticket_until timestamptz,
  task text,                      -- the scheduled task to start
  key text,                       -- can only start that one task; it can't read anything
  alerted_at timestamptz
);
alter table teammate.alerts enable row level security;

create or replace function public.teammate_alert_ticket(token text) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := teammate.who(token); ticket text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  insert into teammate.alerts (person, ticket_hash, ticket_until)
  values (me, sha256(convert_to(ticket, 'UTF8')), now() + interval '30 minutes')
  on conflict (person) do update set ticket_hash = excluded.ticket_hash, ticket_until = excluded.ticket_until;
  return ticket;
end $$;

create or replace function public.teammate_alert_on(ticket text, task_url text, task_key text) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid; task_id text := substring(trim(task_url) from '^https://api\.anthropic\.com/v1/claude_code/routines/(trig_[A-Za-z0-9]{10,60})/fire$');
begin
  if task_id is null then raise exception 'that is not a scheduled task''s Fire URL'; end if;
  if trim(task_key) !~ '^sk-ant-[A-Za-z0-9_-]{20,250}$' then raise exception 'that is not a scheduled task''s token'; end if;
  update teammate.alerts a set task = task_id, key = trim(task_key), ticket_hash = null, ticket_until = null, alerted_at = null
  where a.ticket_hash = sha256(convert_to(ticket, 'UTF8')) and a.ticket_until > now() returning a.person into me;
  if me is null then raise exception 'this link has expired, so ask Claude for a new one'; end if;
  insert into teammate.messages (sender, recipient, body) values (me, me, 'Instant alerts are on. This is a test from Bridge.');
  return 'ok';
end $$;

create or replace function public.teammate_alert_off(token text) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := teammate.who(token);
begin
  delete from teammate.alerts a where a.person = me;
  return 'ok';
end $$;

-- Whether this person's alerts are on.
create or replace function public.teammate_alert_status(token text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from teammate.alerts a where a.person = teammate.who(token) and a.task is not null)
$$;

create or replace function teammate.alert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare a teammate.alerts;
begin
  select * into a from teammate.alerts x where x.person = new.recipient and x.task is not null;
  if not found then return null; end if;
  -- A run that is just starting will collect this message too, so don't start another.
  if a.alerted_at > now() - interval '1 minute' and exists (select from teammate.messages m
    where m.recipient = new.recipient and m.id <> new.id and m.claimed_at is null) then return null; end if;
  -- The text of the message is not sent. The task collects it from the mailbox.
  perform net.http_post(
    url := 'https://api.anthropic.com/v1/claude_code/routines/' || a.task || '/fire',
    body := '{"text": "A new Bridge message is waiting."}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || a.key,
                                  'anthropic-version', '2026-10-21'),
    timeout_milliseconds := 15000);
  update teammate.alerts x set alerted_at = now() where x.person = new.recipient;
  return null;
exception when others then
  raise warning 'alert failed: %', sqlerrm;  -- the message is still delivered on the next check
  return null;
end $$;
drop trigger if exists alert on teammate.messages;
create trigger alert after insert on teammate.messages for each row execute function teammate.alert();

revoke all on function teammate.alert from public;
revoke all on function public.teammate_alert_ticket, public.teammate_alert_on, public.teammate_alert_off,
  public.teammate_alert_status from public, authenticated;
grant execute on function public.teammate_alert_ticket, public.teammate_alert_on, public.teammate_alert_off,
  public.teammate_alert_status to anon;
