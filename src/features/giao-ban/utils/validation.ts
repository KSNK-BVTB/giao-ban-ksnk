import { type GiaoBanKSNK, type GiaoBanNhaSach } from '../types'

export interface ValidationResult {
  errors: string[]
  warnings: string[]
}

export function clampNonNegativeInt(raw: string): number {
  const parsed = Number.parseInt(raw, 10)
  if (!Number.isFinite(parsed) || parsed < 0) return 0
  return parsed
}

export function clampNonNegativeFloat(raw: string): number {
  const normalized = raw.replace(',', '.')
  const parsed = Number.parseFloat(normalized)
  if (!Number.isFinite(parsed) || parsed < 0) return 0
  return parsed
}

export function validateRankBScore(score: number): boolean {
  return Number.isFinite(score) && score >= 0 && score <= 100
}

export function validateKSNKSession(
  session: GiaoBanKSNK,
  mode: 'draft' | 'approve'
): ValidationResult {
  const errors: string[] = []
  const warnings: string[] = []

  if (!session.sessionCode.trim()) {
    errors.push('Vui lòng nhập mã phiên giao ban.')
  }

  if (mode === 'approve' && !session.hostName.trim()) {
    errors.push('Vui lòng chọn Người chủ trì phiên họp trước khi hoàn tất & ký duyệt.')
  }

  if (session.attendeesCount < 0 || session.absentCount < 0) {
    errors.push('Số người tham dự / vắng mặt không được là số âm.')
  }

  if (session.absentCount > 0 && !session.absentNames?.trim()) {
    warnings.push('Có người vắng mặt nhưng chưa ghi rõ lý do vắng.')
  }

  const pushComplianceCheck = (label: string, reached: number, total: number) => {
    if (reached < 0 || total < 0) {
      errors.push(`${label}: số lượt không được âm.`)
      return
    }
    if (reached > total) {
      const msg = `${label}: lượt đạt (${reached}) đang lớn hơn tổng lượt (${total}).`
      if (mode === 'approve') errors.push(msg)
      else warnings.push(msg)
    }
  }

  pushComplianceCheck(
    'Vệ sinh tay các khoa',
    session.toGiamSat.veSinhTayCacKhoa.reached,
    session.toGiamSat.veSinhTayCacKhoa.total
  )
  pushComplianceCheck(
    'VST Gây mê hồi sức (Camera)',
    session.toGiamSat.veSinhTayGMHSQuaCamera.reached,
    session.toGiamSat.veSinhTayGMHSQuaCamera.total
  )
  pushComplianceCheck(
    'Vệ sinh phòng mổ',
    session.toGiamSat.veSinhPhongMo.reached,
    session.toGiamSat.veSinhPhongMo.total
  )

  const { tongSo, daXuLy } = session.toChatThai.nhaVeSinhTac
  if (tongSo < 0 || daXuLy < 0) {
    errors.push('Sự cố tắc nhà vệ sinh: số lượng không được âm.')
  } else if (daXuLy > tongSo) {
    const msg = `Sự cố tắc nhà vệ sinh: số đã xử lý (${daXuLy}) đang lớn hơn tổng sự cố (${tongSo}).`
    if (mode === 'approve') errors.push(msg)
    else warnings.push(msg)
  }

  return { errors, warnings }
}

export function validateNhaSachSession(
  session: GiaoBanNhaSach,
  mode: 'draft' | 'approve'
): ValidationResult {
  const errors: string[] = []
  const warnings: string[] = []

  if (!session.sessionCode.trim()) {
    errors.push('Vui lòng nhập mã phiên giao ban.')
  }

  if (mode === 'approve' && !session.hostName.trim()) {
    errors.push('Vui lòng chọn Người chủ trì phiên họp trước khi hoàn tất & ký duyệt.')
  }

  if (session.attendeesCount < 0 || session.absentCount < 0) {
    errors.push('Số người tham dự / vắng mặt không được là số âm.')
  }

  if (session.absentCount > 0 && !session.absentNames?.trim()) {
    warnings.push('Có người vắng mặt nhưng chưa ghi rõ lý do vắng.')
  }

  for (const item of session.rankingListB) {
    if (!validateRankBScore(item.score)) {
      errors.push(`Điểm của ${item.fullName} (${item.score}) phải nằm trong khoảng 0 - 100.`)
    }
  }

  return { errors, warnings }
}
