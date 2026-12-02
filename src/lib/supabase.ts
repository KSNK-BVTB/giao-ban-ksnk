import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { type GiaoBanSession, type GiaoBanKSNK, type GiaoBanNhaSach } from '@/features/giao-ban/types'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null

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
  created_at: string | null
  updated_at: string | null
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
 * Tải toàn bộ danh sách phiên giao ban từ Supabase
 */
export async function fetchSessionsFromSupabase(): Promise<GiaoBanSession[] | null> {
  if (!supabase) return null

  try {
    const { data, error } = await supabase
      .from('giao_ban_sessions')
      .select('*')
      .order('meeting_date', { ascending: false })
      .order('created_at', { ascending: false })

    if (error) {
      console.warn('Lỗi tải dữ liệu Supabase:', error.message)
      return null
    }

    return ((data as SupabaseSessionRow[]) || []).map(mapRowToSession)
  } catch (err) {
    console.warn('Lỗi kết nối Supabase:', err)
    return null
  }
}

/**
 * Tải một phiên giao ban theo ID từ Supabase
 */
export async function fetchSessionByIdFromSupabase(sessionId: string): Promise<GiaoBanSession | null> {
  if (!supabase) return null

  try {
    const { data, error } = await supabase
      .from('giao_ban_sessions')
      .select('*')
      .eq('id', sessionId)
      .maybeSingle()

    if (error || !data) return null
    return mapRowToSession(data as SupabaseSessionRow)
  } catch {
    return null
  }
}

/**
 * Tải một phiên giao ban theo mã phiên (sessionCode) từ Supabase để chống tạo trùng tuần
 */
export async function fetchSessionByCodeFromSupabase(sessionCode: string): Promise<GiaoBanSession | null> {
  if (!supabase) return null

  try {
    const { data, error } = await supabase
      .from('giao_ban_sessions')
      .select('*')
      .eq('session_code', sessionCode)
      .maybeSingle()

    if (error || !data) return null
    return mapRowToSession(data as SupabaseSessionRow)
  } catch {
    return null
  }
}

/**
 * Đồng bộ một phiên giao ban lên Supabase (nếu đã cấu hình)
 */
export async function syncSessionToSupabase(session: GiaoBanSession): Promise<boolean> {
  if (!supabase) return false

  try {
    const { error } = await supabase.from('giao_ban_sessions').upsert({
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
    })

    if (error) {
      console.warn('Lỗi đồng bộ Supabase:', error.message)
      return false
    }
    return true
  } catch (err) {
    console.warn('Lỗi kết nối Supabase:', err)
    return false
  }
}

/**
 * Xóa phiên giao ban trên Supabase
 */
export async function deleteSessionFromSupabase(sessionId: string): Promise<boolean> {
  if (!supabase) return false

  try {
    const { error } = await supabase.from('giao_ban_sessions').delete().eq('id', sessionId)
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
