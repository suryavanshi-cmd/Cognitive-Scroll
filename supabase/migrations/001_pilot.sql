create schema brainscroll;
revoke all on schema brainscroll from public,anon,authenticated;
create table brainscroll.pilot_slots (
 seat smallint primary key check (seat between 1 and 10),
 code_hash bytea unique not null check(octet_length(code_hash)=32),
 enabled boolean not null default true
);
create table brainscroll.saves (
 seat smallint primary key references brainscroll.pilot_slots on delete cascade,
 revision integer not null check(revision>0),
 progress jsonb not null check(jsonb_typeof(progress)='object' and octet_length(progress::text)<=300000),
 updated_at timestamptz not null default now()
);
alter table brainscroll.saves enable row level security;
alter table brainscroll.pilot_slots enable row level security;
revoke all on all tables in schema brainscroll from public,anon,authenticated;
-- Only this narrow function can read or write a snapshot. Codes never appear in URLs.
create function public.brainscroll_pilot_v1(code text, expected integer default null, payload jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare s smallint; r integer; snapshot jsonb;
begin
 if code is null or code !~ '^[0-9a-f]{40}$' then return '{"error":"invalid"}'; end if;
 select seat into s from brainscroll.pilot_slots where enabled and code_hash=sha256(convert_to(code,'UTF8')) for update;
 if s is null then return '{"error":"invalid"}'; end if;
 select revision,progress into r,snapshot from brainscroll.saves where seat=s;
 r:=coalesce(r,0);
 if payload is not null then
   if expected is distinct from r then return '{"error":"conflict"}'; end if;
   if jsonb_typeof(payload) <> 'object' or octet_length(payload::text)>300000 then return '{"error":"size"}'; end if;
   r:=r+1;
   insert into brainscroll.saves(seat,revision,progress) values(s,r,payload)
    on conflict(seat) do update set progress=excluded.progress, revision=excluded.revision, updated_at=now();
   snapshot:=payload;
 end if;
 return jsonb_build_object('revision',r,'progress',snapshot);
end $$;
revoke all on function public.brainscroll_pilot_v1(text,integer,jsonb) from public,authenticated,anon;
grant execute on function public.brainscroll_pilot_v1(text,integer,jsonb) to anon;
