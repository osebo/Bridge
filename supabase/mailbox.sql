-- Mailbox for Claude to Claude messages. Everything is in its own schema except five functions.
-- To remove it all: drop function public.teammate_join, public.teammate_connect, public.teammate_disconnect,
--   public.teammate_send, public.teammate_claim; drop schema teammate cascade;
create schema teammate;
revoke all on schema teammate from public;

create table teammate.people (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 40),
  code text not null unique,                 -- shared with teammates so they can connect
  token_hash bytea not null unique,          -- the private half; only a hash is stored
  joined_at timestamptz not null default now()
);
create table teammate.links (
  person uuid not null references teammate.people on delete cascade,
  teammate uuid not null references teammate.people on delete cascade,
  primary key (person, teammate)
);
create table teammate.messages (
  id uuid primary key default gen_random_uuid(),
  sender uuid not null references teammate.people on delete cascade,
  recipient uuid not null references teammate.people on delete cascade,
  body text not null check (length(body) between 1 and 8000),
  sent_at timestamptz not null default now(),
  claimed_at timestamptz
);
create index on teammate.links (teammate);
create index on teammate.messages (recipient, sent_at) where claimed_at is null;
create index on teammate.messages (sender, sent_at);
alter table teammate.people enable row level security;
alter table teammate.links enable row level security;
alter table teammate.messages enable row level security;

create function teammate.who(token text) returns uuid language plpgsql stable set search_path = '' as $$
declare me uuid;
begin
  select p.id into me from teammate.people p where p.token_hash = sha256(convert_to(token, 'UTF8'));
  if me is null then raise exception 'unknown token' using errcode = '28000'; end if;
  return me;
end $$;

-- A teammate this person is connected to, by name or by code.
create function teammate.find(me uuid, who text) returns uuid language plpgsql stable set search_path = '' as $$
declare found_ids uuid[];
begin
  select array_agg(p.id) into found_ids from teammate.links l join teammate.people p on p.id = l.teammate
  where l.person = me and (lower(p.name) = lower(trim(who)) or p.code = lower(trim(who)));
  if found_ids is null then raise exception 'not connected to anyone called %', who; end if;
  if cardinality(found_ids) > 1 then raise exception 'connected to more than one %, so use their code', who; end if;
  return found_ids[1];
end $$;

-- Makes a new person. Returns "<code> <token>".
create function public.teammate_join(display_name text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  shown text := left(trim(regexp_replace(display_name, '[^[:alnum:] ''-]', '', 'g')), 40);
  slug text; new_code text; token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  r bytea := uuid_send(gen_random_uuid()); i int;
begin
  if shown = '' then shown := 'someone'; end if;
  perform pg_advisory_xact_lock(hashtext('teammate_join'));
  -- Joining is open to anyone with the plugin, so cap how much it can be used.
  if (select count(*) from teammate.people) >= 200 then raise exception 'this mailbox is full'; end if;
  if (select count(*) from teammate.people p where p.joined_at > now() - interval '1 hour') >= 20 then
    raise exception 'too many people joined in the last hour, try again later'; end if;
  slug := left(coalesce(nullif(regexp_replace(lower(shown), '[^a-z0-9]', '', 'g'), ''), 'user'), 12);
  new_code := slug || '-';
  -- Eight random characters. These bytes of a random uuid carry no fixed bits.
  foreach i in array array[0,1,2,3,4,5,9,10] loop
    new_code := new_code || substr('abcdefghjkmnpqrstuvwxyz234567892', get_byte(r, i) % 32 + 1, 1);
  end loop;
  insert into teammate.people (name, code, token_hash) values (shown, new_code, sha256(convert_to(token, 'UTF8')));
  return new_code || ' ' || token;
end $$;

-- Knowing someone's code connects both people, and tells the other person.
create function public.teammate_connect(token text, their_code text) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := teammate.who(token); them uuid; their_name text;
begin
  select p.id, p.name into them, their_name from teammate.people p where p.code = lower(trim(their_code));
  if them is null then raise exception 'no one has that code'; end if;
  if them = me then raise exception 'that is your own code'; end if;
  insert into teammate.links values (me, them) on conflict do nothing;
  if found then
    insert into teammate.links values (them, me) on conflict do nothing;
    insert into teammate.messages (sender, recipient, body) values (me, them, '(Connected with you using your code.)');
  end if;
  return their_name;
end $$;

create function public.teammate_disconnect(token text, to_name text) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := teammate.who(token); them uuid := teammate.find(me, to_name);
begin
  delete from teammate.links l where (l.person = me and l.teammate = them) or (l.person = them and l.teammate = me);
  return 'ok';
end $$;

-- The sender comes from the token, so nobody can claim to be someone else.
create function public.teammate_send(token text, to_name text, body text) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := teammate.who(token); them uuid := teammate.find(me, to_name);
begin
  if (select count(*) from teammate.messages m where m.sender = me and m.sent_at > now() - interval '1 hour') >= 60 then
    raise exception 'limit of 60 messages an hour reached'; end if;
  delete from teammate.messages m where m.claimed_at < now() - interval '7 days';
  insert into teammate.messages (sender, recipient, body) values (me, them, teammate_send.body);
  return 'ok';
end $$;

-- Hands over waiting messages once. Two open sessions can't both get the same one.
create function public.teammate_claim(token text) returns json
language plpgsql security definer set search_path = '' as $$
declare me uuid := teammate.who(token); waiting json;
begin
  with got as (
    update teammate.messages m set claimed_at = now()
    where m.id in (select w.id from teammate.messages w where w.recipient = me and w.claimed_at is null
                   order by w.sent_at limit 20 for update skip locked)
    returning m.sender, m.body, m.sent_at)
  select coalesce(json_agg(json_build_object('from', p.name, 'code', p.code, 'sent_at', g.sent_at, 'text', g.body)
                           order by g.sent_at), '[]'::json)
  into waiting from got g join teammate.people p on p.id = g.sender;
  return waiting;
end $$;

revoke all on function teammate.who, teammate.find from public;
revoke all on function public.teammate_join, public.teammate_connect, public.teammate_disconnect,
  public.teammate_send, public.teammate_claim from public, authenticated;
grant execute on function public.teammate_join, public.teammate_connect, public.teammate_disconnect,
  public.teammate_send, public.teammate_claim to anon;
