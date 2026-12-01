import { createClient, SupabaseClient } from '@supabase/supabase-js'
import { GiaoBanSession } from '@/features/giao-ban/types'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null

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
      data: session.type === 'ksnk'
        ? {
            toGiamSat: session.toGiamSat,
            toKhuKhuan: session.toKhuKhuan,
            toDoVai: session.toDoVai,
            toChatThai: session.toChatThai,
          }
        : {
            rankingListB: session.rankingListB,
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
