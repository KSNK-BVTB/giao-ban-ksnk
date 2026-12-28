-- ==============================================================================
-- PHASE 4 MIGRATION: THÙNG RÁC (SOFT DELETE), OPTIMISTIC VERSION & AUDIT LOG
-- Chạy script này trong Supabase SQL Editor (an toàn khi chạy lại nhiều lần)
-- ==============================================================================

-- 1. Bổ sung cột quản lý phiên bản, người sửa và xóa mềm cho bảng giao_ban_sessions
alter table public.giao_ban_sessions
  add column if not exists version integer not null default 1,
  add column if not exists updated_by text,
  add column if not exists deleted_at timestamptz,
  add column if not exists deleted_by text;

create index if not exists idx_sessions_active
  on public.giao_ban_sessions (meeting_date desc)
  where deleted_at is null;

create index if not exists idx_sessions_deleted
  on public.giao_ban_sessions (deleted_at desc)
  where deleted_at is not null;

-- 2. Trigger tự động tăng version và cập nhật updated_at mỗi khi update bản ghi
create or replace function public.bump_session_version()
returns trigger
language plpgsql
as $$
begin
  new.version := coalesce(old.version, 0) + 1;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_bump_session_version on public.giao_ban_sessions;
create trigger trg_bump_session_version
  before update on public.giao_ban_sessions
  for each row
  execute function public.bump_session_version();

-- 3. Bảng nhật ký thao tác (Audit Log)
create table if not exists public.session_audit_logs (
  id uuid primary key default gen_random_uuid(),
  session_id text not null,
  session_code text not null,
  action text not null check (
    action in ('create', 'update', 'approve', 'unapprove', 'soft_delete', 'restore', 'hard_delete')
  ),
  actor_name text,
  actor_role text,
  changed_fields jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_session
  on public.session_audit_logs (session_id, created_at desc);

alter table public.session_audit_logs enable row level security;

drop policy if exists "Allow internal read audit logs" on public.session_audit_logs;
create policy "Allow internal read audit logs"
  on public.session_audit_logs for select
  using (true);

drop policy if exists "Allow internal insert audit logs" on public.session_audit_logs;
create policy "Allow internal insert audit logs"
  on public.session_audit_logs for insert
  with check (true);

grant select, insert on table public.session_audit_logs to anon, authenticated;
