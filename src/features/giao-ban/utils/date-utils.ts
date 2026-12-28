const VN_TIMEZONE = 'Asia/Ho_Chi_Minh'

/**
 * Lấy ngày hiện tại theo múi giờ Việt Nam (YYYY-MM-DD),
 * tránh lỗi lùi về ngày hôm qua trong khung 00:00 - 06:59 khi dùng toISOString().
 */
export function getTodayVN(now: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: VN_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const parts = formatter.formatToParts(now)
  const year = parts.find((p) => p.type === 'year')?.value ?? String(now.getFullYear())
  const month = parts.find((p) => p.type === 'month')?.value ?? String(now.getMonth() + 1).padStart(2, '0')
  const day = parts.find((p) => p.type === 'day')?.value ?? String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getCurrentMonthAndYearVN(now: Date = new Date()): { month: number; year: number } {
  const [y, m] = getTodayVN(now).split('-').map(Number)
  return {
    year: y || now.getFullYear(),
    month: m || now.getMonth() + 1,
  }
}

/**
 * Tính số tuần ISO-8601 và NĂM THEO TUẦN ISO (ISO week-year).
 * Ví dụ:
 * - 2025-12-29 -> { week: 1, year: 2026 }
 * - 2027-01-01 -> { week: 53, year: 2026 } (không phải 2027-W53)
 * - 2027-01-04 -> { week: 1, year: 2027 }
 */
export function getISOWeekAndYear(dateStr: string): { week: number; year: number } {
  const clean = dateStr.split('T')[0]
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(clean)
  if (!match) {
    const today = getTodayVN()
    if (dateStr !== today) return getISOWeekAndYear(today)
    return { week: 1, year: new Date().getFullYear() }
  }

  const y = Number(match[1])
  const m = Number(match[2])
  const d = Number(match[3])
  const target = new Date(Date.UTC(y, m - 1, d))
  if (Number.isNaN(target.getTime())) {
    return { week: 1, year: y }
  }

  // Thứ Hai = 1 ... Chủ Nhật = 7
  const dayNum = target.getUTCDay() || 7
  // Chuyển sang thứ Năm cùng tuần ISO để lấy đúng năm ISO
  target.setUTCDate(target.getUTCDate() + 4 - dayNum)
  const isoYear = target.getUTCFullYear()
  const yearStart = new Date(Date.UTC(isoYear, 0, 1))
  const week = Math.ceil(((target.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)

  return { week, year: isoYear }
}

/**
 * Chuẩn hóa mã phiên KSNK: GB-KSNK-YYYY-W01 .. W53
 */
export function formatKSNKSessionCode(year: number, week: number): string {
  return `GB-KSNK-${year}-W${String(week).padStart(2, '0')}`
}

/**
 * Danh sách mã phiên cần tra cứu (cả dạng chuẩn W01 lẫn dạng cũ W1 để tương thích dữ liệu cũ).
 */
export function getKSNKSessionCodeCandidates(
  year: number,
  week: number,
  currentCode?: string
): string[] {
  const padded = formatKSNKSessionCode(year, week)
  const legacy = `GB-KSNK-${year}-W${week}`
  return Array.from(new Set([currentCode, padded, legacy].filter((c): c is string => Boolean(c))))
}

/**
 * Chuẩn hóa mã phiên Tổ Nhà Sạch: GB-NS-YYYY-M01 .. M12
 */
export function formatNhaSachSessionCode(year: number, month: number): string {
  return `GB-NS-${year}-M${String(month).padStart(2, '0')}`
}

export function getNhaSachSessionCodeCandidates(
  year: number,
  month: number,
  currentCode?: string
): string[] {
  const padded = formatNhaSachSessionCode(year, month)
  const legacy = `GB-NS-${year}-M${month}`
  return Array.from(new Set([currentCode, padded, legacy].filter((c): c is string => Boolean(c))))
}

export function formatDatePartsVN(dateStr: string): { day: string; month: string; year: string } {
  const parts = (dateStr || '').split('T')[0].split('-')
  if (parts.length === 3 && parts[0].length === 4) {
    return {
      day: parts[2].padStart(2, '0'),
      month: parts[1].padStart(2, '0'),
      year: parts[0],
    }
  }
  const [year, month, day] = getTodayVN().split('-')
  return { day, month, year }
}

export function formatDateVN(dateStr: string): string {
  if (!dateStr) return ''
  const parts = dateStr.split('T')[0].split('-')
  if (parts.length === 3 && parts[0].length === 4) {
    const [y, m, d] = parts
    return `${d}/${m}/${y}`
  }
  return dateStr
}
