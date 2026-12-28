import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import {
  type AuditAction,
  type GiaoBanSession,
  type GiaoBanKSNK,
  type GiaoBanNhaSach,
  type LeaderPresetSignature,
  type SessionAuditLog,
} from '@/features/giao-ban/types'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null

export interface SupabaseWriteResult {
  synced: boolean
  error?: string
  code?: string
}

export type SupabaseLookupResult<T> =
  | { status: 'found'; session: T }
  | { status: 'not_found' }
  | { status: 'error'; error: string }

interface SupabaseSessionRow {
  id: string
  type: 'ksnk' | 'nha_sach'
  session_code: string
  week_number: number | null
  month: number | null
  year: number
  meeting_date: string
  host_name: string
  secretary_name: string | null
  attendees_count: number | null
  absent_count: number | null
  absent_names: string | null
  status: 'draft' | 'pending_approval' | 'approved'
  data: Record<string, unknown> | null
  issues: string | null
  proposals: string | null
  signature: GiaoBanSession['signature'] | null
  version?: number | null
  updated_by?: string | null
  deleted_at?: string | null
  deleted_by?: string | null
  created_at: string | null
  updated_at: string | null
}

interface SupabaseAuditRow {
  id: string
  session_id: string
  session_code: string
  action: AuditAction
  actor_name: string | null
  actor_role: string | null
  changed_fields: Record<string, unknown> | null
  created_at: string
}

interface SupabasePresetRow {
  id: string
  name: string
  role_title: string
  signature_data_url: string
}

function isMissingSchemaError(error?: { code?: string; message?: string } | null): boolean {
  if (!error) return false
  return (
    error.code === '42703' ||
    error.code === '42P01' ||
    error.code === 'PGRST204' ||
    error.code === 'PGRST205'
  )
}

function mapRowToSession(row: SupabaseSessionRow): GiaoBanSession {
  const data = row.data || {}
  const base = {
    id: row.id,
    sessionCode: row.session_code,
    year: row.year,
    meetingDate: row.meeting_date,
    hostName: row.host_name,
    secretaryName: row.secretary_name || undefined,
    attendeesCount: row.attendees_count ?? 0,
    absentCount: row.absent_count ?? 0,
    absentNames: row.absent_names || undefined,
    status: row.status,
    nhanXet: (data.nhanXet as string | undefined) ?? row.issues ?? '',
    issues: row.issues || '',
    proposals: row.proposals || '',
    signature: row.signature || undefined,
    version: row.version ?? undefined,
    updatedBy: row.updated_by ?? undefined,
    deletedAt: row.deleted_at ?? null,
    deletedBy: row.deleted_by ?? null,
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || new Date().toISOString(),
  }

  if (row.type === 'ksnk') {
    return {
      ...base,
      type: 'ksnk',
      weekNumber: row.week_number ?? 1,
      toGiamSat: (data.toGiamSat as GiaoBanKSNK['toGiamSat']) || {
        veSinhTayCacKhoa: { total: 0, reached: 0, rate: 0 },
        caNKBV: 0,
        tongDonVeSinhKhoa: 0,
        khuKhuanCacKhoa: 0,
        veSinhTayGMHSQuaCamera: { total: 0, reached: 0, rate: 0 },
        tamTruocPhauThuat: 0,
        veSinhPhongMo: { total: 0, reached: 0, rate: 0 },
      },
      toKhuKhuan: (data.toKhuKhuan as GiaoBanKSNK['toKhuKhuan']) || {
        noiSoi: 0,
        khongChiuNhiet: 0,
        chiuNhietDoVai: 0,
        chiuNhietDoSắt: 0,
        mucDoCao: 0,
      },
      toDoVai: (data.toDoVai as GiaoBanKSNK['toDoVai']) || {
        javenLit: 0,
        giayPhatRa: 0,
        tienGiatDichVu: 0,
      },
      toChatThai: (data.toChatThai as GiaoBanKSNK['toChatThai']) || {
        chatThaiSinhHoat: { chuyen: 0, kg: 0 },
        chatThaiNguyHai: { chuyen: 0, kg: 0 },
        nhaVeSinhTac: { tongSo: 0, daXuLy: 0 },
      },
    } satisfies GiaoBanKSNK
  }

  return {
    ...base,
    type: 'nha_sach',
    month: row.month ?? 1,
    otherIssues: (data.otherIssues as string | undefined) || undefined,
    rankingListB: (data.rankingListB as GiaoBanNhaSach['rankingListB']) || [],
  } satisfies GiaoBanNhaSach
}

/**
 * Tải danh sách phiên giao ban đang hoạt động (chưa nằm trong Thùng rác).
 * Tự tương thích ngược nếu chưa chạy migration Phase 4 trên Supabase.
 */
export async function fetchSessionsFromSupabase(): Promise<GiaoBanSession[] | null> {
  if (!supabase) return null

  try {
    const query = supabase
      .from('giao_ban_sessions')
      .select('*')
      .is('deleted_at', null)
      .order('meeting_date', { ascending: false })
      .order('created_at', { ascending: false })

    const { data, error } = await query

    if (error) {
      if (isMissingSchemaError(error)) {
        const fallback = await supabase
          .from('giao_ban_sessions')
          .select('*')
          .order('meeting_date', { ascending: false })
          .order('created_at', { ascending: false })
        if (fallback.error) return null
        return ((fallback.data as SupabaseSessionRow[]) || []).map(mapRowToSession)
      }
      return null
    }

    return ((data as SupabaseSessionRow[]) || []).map(mapRowToSession)
  } catch {
    return null
  }
}

/**
 * Tải danh sách phiên đang nằm trong Thùng rác (deleted_at is not null).
 */
export async function fetchDeletedSessionsFromSupabase(): Promise<{
  supported: boolean
  sessions: GiaoBanSession[]
  error?: string
}> {
  if (!supabase) return { supported: true, sessions: [] }

  try {
    const { data, error } = await supabase
      .from('giao_ban_sessions')
      .select('*')
      .not('deleted_at', 'is', null)
      .order('deleted_at', { ascending: false })

    if (error) {
      if (isMissingSchemaError(error)) {
        return { supported: false, sessions: [] }
      }
      return { supported: true, sessions: [], error: error.message }
    }

    return {
      supported: true,
      sessions: ((data as SupabaseSessionRow[]) || []).map(mapRowToSession),
    }
  } catch (err) {
    return {
      supported: true,
      sessions: [],
      error: err instanceof Error ? err.message : 'Lỗi kết nối mạng',
    }
  }
}

/**
 * Tải một phiên giao ban theo ID từ Supabase (phân biệt rõ không tìm thấy vs lỗi mạng)
 */
export async function lookupSessionByIdFromSupabase(
  sessionId: string
): Promise<SupabaseLookupResult<GiaoBanSession>> {
  if (!supabase) return { status: 'error', error: 'Chưa cấu hình Supabase' }

  try {
    const { data, error } = await supabase
      .from('giao_ban_sessions')
      .select('*')
      .eq('id', sessionId)
      .maybeSingle()

    if (error) {
      return { status: 'error', error: error.message }
    }
    if (!data) {
      return { status: 'not_found' }
    }
    const session = mapRowToSession(data as SupabaseSessionRow)
    if (session.deletedAt) {
      return { status: 'not_found' }
    }
    return { status: 'found', session }
  } catch (err) {
    return {
      status: 'error',
      error: err instanceof Error ? err.message : 'Lỗi kết nối mạng',
    }
  }
}

export async function fetchSessionByIdFromSupabase(
  sessionId: string
): Promise<GiaoBanSession | null> {
  const res = await lookupSessionByIdFromSupabase(sessionId)
  return res.status === 'found' ? res.session : null
}

/**
 * Dò phiên giao ban theo một hoặc nhiều mã phiên (hỗ trợ tương thích cả W01 lẫn W1)
 */
export async function lookupSessionByCodesFromSupabase(
  codes: string[]
): Promise<SupabaseLookupResult<GiaoBanSession>> {
  if (!supabase) return { status: 'error', error: 'Chưa cấu hình Supabase' }
  const uniqueCodes = Array.from(new Set(codes.filter(Boolean)))
  if (uniqueCodes.length === 0) return { status: 'not_found' }

  try {
    const { data, error } = await supabase
      .from('giao_ban_sessions')
      .select('*')
      .in('session_code', uniqueCodes)
      .order('created_at', { ascending: true })
      .limit(1)

    if (error) {
      return { status: 'error', error: error.message }
    }
    const first = (data as SupabaseSessionRow[] | null)?.[0]
    if (!first) {
      return { status: 'not_found' }
    }
    const session = mapRowToSession(first)
    return { status: 'found', session }
  } catch (err) {
    return {
      status: 'error',
      error: err instanceof Error ? err.message : 'Lỗi kết nối mạng',
    }
  }
}

export async function fetchSessionByCodeFromSupabase(
  sessionCode: string
): Promise<GiaoBanSession | null> {
  const res = await lookupSessionByCodesFromSupabase([sessionCode])
  return res.status === 'found' ? res.session : null
}

/**
 * Đồng bộ một phiên giao ban lên Supabase (trả chi tiết lỗi & mã lỗi Postgres nếu thất bại)
 */
export async function syncSessionToSupabase(
  session: GiaoBanSession
): Promise<SupabaseWriteResult> {
  if (!supabase) return { synced: true }

  const basePayload = {
    id: session.id,
    type: session.type,
    session_code: session.sessionCode,
    week_number: 'weekNumber' in session ? session.weekNumber : null,
    month: 'month' in session ? session.month : null,
    year: session.year,
    meeting_date: session.meetingDate,
    host_name: session.hostName,
    secretary_name: session.secretaryName || '',
    attendees_count: session.attendeesCount,
    absent_count: session.absentCount,
    absent_names: session.absentNames || '',
    status: session.status,
    data:
      session.type === 'ksnk'
        ? {
            toGiamSat: session.toGiamSat,
            toKhuKhuan: session.toKhuKhuan,
            toDoVai: session.toDoVai,
            toChatThai: session.toChatThai,
            nhanXet: session.nhanXet || '',
          }
        : {
            rankingListB: session.rankingListB,
            otherIssues: session.otherIssues || '',
            nhanXet: session.nhanXet || '',
          },
    issues: session.issues,
    proposals: session.proposals,
    signature: session.signature || null,
    updated_at: new Date().toISOString(),
  }

  try {
    const { error } = await supabase.from('giao_ban_sessions').upsert({
      ...basePayload,
      deleted_at: null,
      deleted_by: null,
      updated_by: session.updatedBy || null,
    })

    if (error) {
      // Tương thích ngược nếu chưa chạy migration Phase 4 trên Supabase
      if (isMissingSchemaError(error)) {
        const retry = await supabase.from('giao_ban_sessions').upsert(basePayload)
        if (retry.error) {
          return { synced: false, error: retry.error.message, code: retry.error.code }
        }
        return { synced: true }
      }
      return { synced: false, error: error.message, code: error.code }
    }
    return { synced: true }
  } catch (err) {
    return {
      synced: false,
      error: err instanceof Error ? err.message : 'Lỗi kết nối mạng',
    }
  }
}

/**
 * Xóa mềm phiên giao ban (chuyển vào Thùng rác trên Supabase).
 */
export async function softDeleteSessionOnSupabase(
  sessionId: string,
  deletedBy?: string
): Promise<SupabaseWriteResult> {
  if (!supabase) return { synced: true }

  try {
    const { error } = await supabase
      .from('giao_ban_sessions')
      .update({
        deleted_at: new Date().toISOString(),
        deleted_by: deletedBy || 'Lãnh đạo Khoa',
      })
      .eq('id', sessionId)

    if (error) {
      if (isMissingSchemaError(error)) {
        return {
          synced: false,
          error: 'Chưa chạy migration Phase 4 (Thùng rác) trên Supabase',
          code: 'MIGRATION_MISSING',
        }
      }
      return { synced: false, error: error.message, code: error.code }
    }
    return { synced: true }
  } catch (err) {
    return {
      synced: false,
      error: err instanceof Error ? err.message : 'Lỗi kết nối mạng',
    }
  }
}

/**
 * Khôi phục phiên giao ban từ Thùng rác trên Supabase.
 */
export async function restoreSessionOnSupabase(
  sessionId: string
): Promise<SupabaseWriteResult> {
  if (!supabase) return { synced: true }

  try {
    const { error } = await supabase
      .from('giao_ban_sessions')
      .update({
        deleted_at: null,
        deleted_by: null,
      })
      .eq('id', sessionId)

    if (error) {
      if (isMissingSchemaError(error)) {
        return {
          synced: false,
          error: 'Chưa chạy migration Phase 4 trên Supabase',
          code: 'MIGRATION_MISSING',
        }
      }
      return { synced: false, error: error.message, code: error.code }
    }
    return { synced: true }
  } catch (err) {
    return {
      synced: false,
      error: err instanceof Error ? err.message : 'Lỗi kết nối mạng',
    }
  }
}

/**
 * Xóa vĩnh viễn phiên giao ban trên Supabase (chỉ dùng trong Thùng rác).
 */
export async function deleteSessionFromSupabase(
  sessionId: string
): Promise<SupabaseWriteResult> {
  if (!supabase) return { synced: true }

  try {
    const { error } = await supabase
      .from('giao_ban_sessions')
      .delete()
      .eq('id', sessionId)
    if (error) {
      return { synced: false, error: error.message, code: error.code }
    }
    return { synced: true }
  } catch (err) {
    return {
      synced: false,
      error: err instanceof Error ? err.message : 'Lỗi kết nối mạng',
    }
  }
}

/**
 * Ghi nhật ký Audit Log lên Supabase (bỏ qua êm nếu chưa chạy migration Phase 4).
 */
export async function logSessionAuditToSupabase(
  entry: Omit<SessionAuditLog, 'id' | 'createdAt'>
): Promise<boolean> {
  if (!supabase) return false

  try {
    const { error } = await supabase.from('session_audit_logs').insert({
      session_id: entry.sessionId,
      session_code: entry.sessionCode,
      action: entry.action,
      actor_name: entry.actorName || null,
      actor_role: entry.actorRole || null,
      changed_fields: entry.changedFields || {},
    })
    return !error
  } catch {
    return false
  }
}

/**
 * Tải nhật ký thay đổi của 1 phiên từ Supabase.
 */
export async function fetchSessionAuditLogsFromSupabase(sessionId: string): Promise<{
  supported: boolean
  logs: SessionAuditLog[]
  error?: string
}> {
  if (!supabase) return { supported: false, logs: [] }

  try {
    const { data, error } = await supabase
      .from('session_audit_logs')
      .select('*')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: false })
      .limit(50)

    if (error) {
      if (isMissingSchemaError(error)) {
        return { supported: false, logs: [] }
      }
      return { supported: true, logs: [], error: error.message }
    }

    return {
      supported: true,
      logs: ((data as SupabaseAuditRow[]) || []).map((row) => ({
        id: row.id,
        sessionId: row.session_id,
        sessionCode: row.session_code,
        action: row.action,
        actorName: row.actor_name,
        actorRole: row.actor_role,
        changedFields: row.changed_fields || {},
        createdAt: row.created_at,
      })),
    }
  } catch (err) {
    return {
      supported: true,
      logs: [],
      error: err instanceof Error ? err.message : 'Lỗi kết nối mạng',
    }
  }
}

/**
 * Đồng bộ chữ ký mẫu lãnh đạo với bảng preset_signatures trên Supabase.
 */
export async function fetchPresetSignaturesFromSupabase(): Promise<LeaderPresetSignature[] | null> {
  if (!supabase) return null

  try {
    const { data, error } = await supabase
      .from('preset_signatures')
      .select('id, name, role_title, signature_data_url')
    if (error) return null
    return ((data as SupabasePresetRow[]) || []).map((row) => ({
      id: row.id,
      name: row.name,
      roleTitle: row.role_title,
      signatureDataUrl: row.signature_data_url,
    }))
  } catch {
    return null
  }
}

export async function upsertPresetSignatureToSupabase(
  preset: LeaderPresetSignature
): Promise<boolean> {
  if (!supabase) return false

  try {
    const { error } = await supabase.from('preset_signatures').upsert({
      id: preset.id,
      name: preset.name,
      role_title: preset.roleTitle,
      signature_data_url: preset.signatureDataUrl,
    })
    return !error
  } catch {
    return false
  }
}

export async function deletePresetSignatureFromSupabase(id: string): Promise<boolean> {
  if (!supabase) return false

  try {
    const { error } = await supabase.from('preset_signatures').delete().eq('id', id)
    return !error
  } catch {
    return false
  }
}

/**
 * Lắng nghe thay đổi realtime từ Supabase để tự động cập nhật giữa các thiết bị
 */
export function subscribeSessionsRealtime(onChange: () => void): () => void {
  if (!supabase) return () => {}

  const channel = supabase
    .channel('giao_ban_sessions_realtime')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'giao_ban_sessions' },
      () => {
        onChange()
      }
    )
    .subscribe()

  return () => {
    void supabase?.removeChannel(channel)
  }
}
