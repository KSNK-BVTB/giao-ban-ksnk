import { describe, expect, it } from 'vitest'
import {
  formatDatePartsVN,
  formatDateVN,
  formatKSNKSessionCode,
  formatNhaSachSessionCode,
  getISOWeekAndYear,
  getKSNKSessionCodeCandidates,
  getTodayVN,
} from './date-utils'

describe('date-utils', () => {
  it('returns today in Vietnam timezone (UTC+7)', () => {
    // 2026-12-31 18:30 UTC == 2027-01-01 01:30 Asia/Ho_Chi_Minh
    const earlyMorningVN = new Date('2026-12-31T18:30:00.000Z')
    expect(getTodayVN(earlyMorningVN)).toBe('2027-01-01')

    // 2026-12-31 16:59 UTC == 2026-12-31 23:59 Asia/Ho_Chi_Minh
    const lateNightVN = new Date('2026-12-31T16:59:00.000Z')
    expect(getTodayVN(lateNightVN)).toBe('2026-12-31')
  })

  it('computes ISO week and ISO week-year accurately across year boundaries', () => {
    expect(getISOWeekAndYear('2025-12-29')).toEqual({ week: 1, year: 2026 })
    expect(getISOWeekAndYear('2026-12-28')).toEqual({ week: 53, year: 2026 })
    expect(getISOWeekAndYear('2027-01-01')).toEqual({ week: 53, year: 2026 })
    expect(getISOWeekAndYear('2027-01-04')).toEqual({ week: 1, year: 2027 })
  })

  it('formats canonical codes W01..W09 and returns both canonical and legacy lookup candidates', () => {
    expect(formatKSNKSessionCode(2027, 1)).toBe('GB-KSNK-2027-W01')
    expect(formatKSNKSessionCode(2027, 9)).toBe('GB-KSNK-2027-W09')
    expect(formatKSNKSessionCode(2027, 10)).toBe('GB-KSNK-2027-W10')
    expect(getKSNKSessionCodeCandidates(2027, 1)).toEqual([
      'GB-KSNK-2027-W01',
      'GB-KSNK-2027-W1',
    ])
    expect(formatNhaSachSessionCode(2027, 3)).toBe('GB-NS-2027-M03')
  })

  it('formats Vietnamese date parts and dd/mm/yyyy cleanly', () => {
    expect(formatDateVN('2027-01-04')).toBe('04/01/2027')
    expect(formatDatePartsVN('2027-01-04')).toEqual({
      day: '04',
      month: '01',
      year: '2027',
    })
  })
})
