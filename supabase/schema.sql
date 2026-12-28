-- ==============================================================================
-- SCRIPT KHỞI TẠO CƠ SỞ DỮ LIỆU SUPABASE
-- HỆ THỐNG SỔ GIAO BAN ĐIỆN TỬ - KHOA KIỂM SOÁT NHIỄM KHUẨN (KSNK)
-- ==============================================================================

-- 1. BẢNG LƯU TRỮ PHIÊN GIAO BAN (HÀNG TUẦN & TỔ NHÀ SẠCH)
create table if not exists public.giao_ban_sessions (
  id text primary key,
  type text not null check (type in ('ksnk', 'nha_sach')),
  session_code text not null unique,
  week_number integer,
  month integer,
  year integer not null,
  meeting_date date not null,
  host_name text not null,
  secretary_name text,
  attendees_count integer default 0,
  absent_count integer default 0,
  absent_names text,
  status text not null default 'draft' check (status in ('draft', 'pending_approval', 'approved')),
  
  -- Dữ liệu chuyên môn chi tiết (Tổ Giám sát, Khử khuẩn, Đồ vải, Rác thải hoặc Xếp loại B)
  data jsonb not null default '{}'::jsonb,
  
  -- Vấn đề phát sinh và Đề xuất kiến nghị
  issues text,
  proposals text,
  
  -- Thông tin chữ ký điện tử lãnh đạo
  signature jsonb,

  -- Quản lý phiên bản, người sửa và xóa mềm (Thùng rác)
  version integer not null default 1,
  updated_by text,
  deleted_at timestamptz,
  deleted_by text,
  
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Chỉ mục tối ưu tốc độ tìm kiếm
create index if not exists idx_sessions_type on public.giao_ban_sessions (type);
create index if not exists idx_sessions_code on public.giao_ban_sessions (session_code);
create index if not exists idx_sessions_date on public.giao_ban_sessions (meeting_date desc);
create index if not exists idx_sessions_year on public.giao_ban_sessions (year desc);
create index if not exists idx_sessions_active on public.giao_ban_sessions (meeting_date desc) where deleted_at is null;
create index if not exists idx_sessions_deleted on public.giao_ban_sessions (deleted_at desc) where deleted_at is not null;

-- Trigger tự động tăng version và cập nhật updated_at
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

-- 2. BẢNG LƯU TRỮ CHỮ KÝ MẪU LÃNH ĐẠO KHOA
create table if not exists public.preset_signatures (
  id text primary key,
  name text not null,
  role_title text not null,
  signature_data_url text not null,
  created_at timestamptz default now()
);

-- 3. BẢNG NHẬT KÝ THAO TÁC (AUDIT LOG)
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

create index if not exists idx_audit_session on public.session_audit_logs (session_id, created_at desc);

-- 4. KÍCH HOẠT ROW LEVEL SECURITY (RLS)
alter table public.giao_ban_sessions enable row level security;
alter table public.preset_signatures enable row level security;
alter table public.session_audit_logs enable row level security;

-- Policy cho phép đọc và ghi dữ liệu nội bộ
create policy "Allow internal read sessions"
  on public.giao_ban_sessions for select
  using (true);

create policy "Allow internal insert sessions"
  on public.giao_ban_sessions for insert
  with check (true);

create policy "Allow internal update sessions"
  on public.giao_ban_sessions for update
  using (true);

create policy "Allow internal delete sessions"
  on public.giao_ban_sessions for delete
  using (true);

create policy "Allow internal read preset signatures"
  on public.preset_signatures for select
  using (true);

create policy "Allow internal write preset signatures"
  on public.preset_signatures for all
  using (true);

create policy "Allow internal read audit logs"
  on public.session_audit_logs for select
  using (true);

create policy "Allow internal insert audit logs"
  on public.session_audit_logs for insert
  with check (true);

-- Cấp quyền truy cập bảng cho role anon và authenticated (tránh lỗi 401 permission denied)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.giao_ban_sessions to anon, authenticated;
grant select, insert, update, delete on table public.preset_signatures to anon, authenticated;
grant select, insert on table public.session_audit_logs to anon, authenticated;

-- 5. KÍCH HOẠT REALTIME
-- Bật tính năng Realtime để khi 1 máy tính của Tổ Giám sát nhập số liệu, 
-- màn hình máy chiếu phòng giao ban tự động nhảy số theo thời gian thực!
alter publication supabase_realtime add table public.giao_ban_sessions;
