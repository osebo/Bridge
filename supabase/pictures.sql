-- Pictures: a message can carry one picture. Run this once, after mailbox.sql. It is safe to run again.
-- To remove it: drop function public.teammate_send_picture, public.teammate_picture_ticket,
--   public.teammate_picture_upload, public.teammate_picture; drop function teammate.add_picture;
--   drop table teammate.picture_tickets; alter table teammate.messages drop column picture; drop table teammate.pictures;
--   then run the teammate_claim function from mailbox.sql again.
create table if not exists teammate.pictures (
  id uuid primary key default gen_random_uuid(),   -- random and never listed, so knowing it is what lets you see the picture
  sender uuid not null references teammate.people on delete cascade,
  kind text not null,
  data bytea not null,
  size int not null,
  sent_at timestamptz not null default now()
);
alter table teammate.pictures alter column data set storage external;  -- pictures are already compressed
create index if not exists pictures_sender_sent_at on teammate.pictures (sender, sent_at);
alter table teammate.pictures enable row level security;
alter table teammate.messages add column if not exists picture uuid references teammate.pictures on delete set null;

-- Someone in a project or chat can't hand Claude a file to pass on, so Claude gives them a link to a page that takes it.
create table if not exists teammate.picture_tickets (
  ticket_hash bytea primary key,                   -- the link works once, for 30 minutes
  sender uuid not null references teammate.people on delete cascade,
  recipient uuid not null references teammate.people on delete cascade,
  caption text not null,
  ticket_until timestamptz not null
);
alter table teammate.picture_tickets enable row level security;

-- Checks and stores a picture, then sends the message that carries it.
create or replace function teammate.add_picture(me uuid, them uuid, caption text, picture text) returns text
language plpgsql security definer set search_path = '' as $$
declare bytes bytea; kind text; new_id uuid; words text := coalesce(nullif(trim(caption), ''), '(A picture.)');
begin
  begin bytes := decode(picture, 'base64');
  exception when others then raise exception 'that is not a picture'; end;
  -- The kind comes from the file itself, so only real pictures are stored and shown.
  kind := case when substring(bytes from 1 for 8) = '\x89504e470d0a1a0a' then 'image/png'
               when substring(bytes from 1 for 3) = '\xffd8ff' then 'image/jpeg'
               when substring(bytes from 1 for 4) = '\x47494638' then 'image/gif'
               when substring(bytes from 1 for 4) = '\x52494646' and substring(bytes from 9 for 4) = '\x57454250' then 'image/webp' end;
  if kind is null then raise exception 'only PNG, JPEG, GIF and WebP pictures can be sent'; end if;
  if octet_length(bytes) > 3000000 then raise exception 'that picture is over 3 MB, so make it smaller'; end if;
  if length(words) > 8000 then raise exception 'the message is over 8000 characters'; end if;
  if (select count(*) from teammate.messages m where m.sender = me and m.sent_at > now() - interval '1 hour') >= 60 then
    raise exception 'limit of 60 messages an hour reached'; end if;
  if (select count(*) from teammate.pictures p where p.sender = me and p.sent_at > now() - interval '1 hour') >= 20 then
    raise exception 'limit of 20 pictures an hour reached'; end if;
  -- Pictures are kept for a week, and the mailbox holds 150 MB of them.
  delete from teammate.pictures p where p.sent_at < now() - interval '7 days';
  if (select coalesce(sum(p.size), 0) from teammate.pictures p) + octet_length(bytes) > 150000000 then
    raise exception 'the mailbox is full of pictures, try again later'; end if;
  insert into teammate.pictures (sender, kind, data, size) values (me, kind, bytes, octet_length(bytes)) returning id into new_id;
  insert into teammate.messages (sender, recipient, body, picture) values (me, them, words, new_id);
  return 'ok';
end $$;

-- From Claude Code, which can read the file itself. The picture is base64.
create or replace function public.teammate_send_picture(token text, to_name text, body text, picture text) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := teammate.who(token);
begin
  return teammate.add_picture(me, teammate.find(me, to_name), body, picture);
end $$;

-- From a project or chat: returns a ticket for the page where the person chooses the picture.
create or replace function public.teammate_picture_ticket(token text, to_name text, body text) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := teammate.who(token); them uuid := teammate.find(me, to_name);
  ticket text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if length(coalesce(body, '')) > 8000 then raise exception 'the message is over 8000 characters'; end if;
  delete from teammate.picture_tickets t where t.ticket_until < now();
  if (select count(*) from teammate.picture_tickets t where t.sender = me) >= 20 then
    raise exception 'too many pictures are waiting to be chosen, try again later'; end if;
  insert into teammate.picture_tickets values (sha256(convert_to(ticket, 'UTF8')), me, them, coalesce(body, ''), now() + interval '30 minutes');
  return ticket;
end $$;

create or replace function public.teammate_picture_upload(ticket text, picture text) returns text
language plpgsql security definer set search_path = '' as $$
declare t teammate.picture_tickets;
begin
  select * into t from teammate.picture_tickets x
  where x.ticket_hash = sha256(convert_to(ticket, 'UTF8')) and x.ticket_until > now() for update;
  if not found then raise exception 'this link has expired, so ask Claude for a new one'; end if;
  if not exists (select from teammate.links l where l.person = t.sender and l.teammate = t.recipient) then
    raise exception 'you are no longer connected to that teammate'; end if;
  perform teammate.add_picture(t.sender, t.recipient, t.caption, picture);
  delete from teammate.picture_tickets x where x.ticket_hash = t.ticket_hash;
  return 'ok';
end $$;

-- Returns "<kind> <base64>". Only the sender and the recipient are ever told a picture's id.
create or replace function public.teammate_picture(id uuid) returns text
language sql stable security definer set search_path = '' as $$
  select p.kind || ' ' || translate(encode(p.data, 'base64'), E'\n', '') from teammate.pictures p where p.id = teammate_picture.id
$$;

-- The same as in mailbox.sql, and a message that carries a picture now says which one.
create or replace function public.teammate_claim(token text) returns json
language plpgsql security definer set search_path = '' as $$
declare me uuid := teammate.who(token); waiting json;
begin
  with got as (
    update teammate.messages m set claimed_at = now()
    where m.id in (select w.id from teammate.messages w where w.recipient = me and w.claimed_at is null
                   order by w.sent_at limit 20 for update skip locked)
    returning m.sender, m.body, m.sent_at, m.picture)
  select coalesce(json_agg(json_strip_nulls(json_build_object('from', p.name, 'code', p.code, 'sent_at', g.sent_at,
                           'text', g.body, 'picture', g.picture)) order by g.sent_at), '[]'::json)
  into waiting from got g join teammate.people p on p.id = g.sender;
  return waiting;
end $$;

revoke all on function teammate.add_picture from public;
revoke all on function public.teammate_send_picture, public.teammate_picture_ticket, public.teammate_picture_upload,
  public.teammate_picture, public.teammate_claim from public, authenticated;
grant execute on function public.teammate_send_picture, public.teammate_picture_ticket, public.teammate_picture_upload,
  public.teammate_picture, public.teammate_claim to anon;
