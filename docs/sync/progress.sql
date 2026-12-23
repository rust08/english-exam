-- Replace SERVER_KEY_SHA256 with the hex SHA-256 of the server key before applying.
create table public.english_progress (
  id text primary key check (id ~ '^[a-f0-9]{64}$'),
  revision uuid not null default gen_random_uuid(),
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 300000),
  updated_at timestamptz not null default now()
);
alter table public.english_progress enable row level security;
revoke all on public.english_progress from public, anon, authenticated;
grant select, insert, update(payload, revision, updated_at) on public.english_progress to anon;
-- USING also acts as WITH CHECK for writes. No delete permission.
create policy one_course_profile on public.english_progress for all to anon
using (
  id = (select current_setting('request.headers', true)::json ->> 'x-course-id')
  and (select encode(sha256(convert_to(current_setting('request.headers', true)::json ->> 'x-course-server','UTF8')), 'hex')) = 'SERVER_KEY_SHA256'
);
