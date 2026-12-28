import { type GiaoBanKSNK, type GiaoBanNhaSach, type RankBItem } from '../types'

export interface FieldConflict {
  path: string
  label: string
  baseValue: unknown
  localValue: unknown
  remoteValue: unknown
}

export interface MergeOptions {
  /** Chỉ cho phép hạ trạng thái từ approved -> draft khi Lãnh đạo chủ động xác nhận mở lại */
  allowDowngradeApproved?: boolean
}

export interface MergeResult<T> {
  merged: T
  conflicts: FieldConflict[]
}

const FIELD_LABELS: Record<string, string> = {
  sessionCode: 'Mã phiên',
  weekNumber: 'Tuần',
  month: 'Tháng',
  year: 'Năm',
  meetingDate: 'Ngày họp',
  hostName: 'Người chủ trì',
  secretaryName: 'Thư ký',
  attendeesCount: 'Số người có mặt',
  absentCount: 'Số người vắng',
  absentNames: 'Lý do vắng mặt',
  status: 'Trạng thái duyệt',
  nhanXet: 'Nhận xét & chỉ đạo',
  otherIssues: 'Vấn đề khác',
  signature: 'Chữ ký lãnh đạo',
  'toGiamSat.veSinhTayCacKhoa.total': 'VST các khoa (Tổng lượt)',
  'toGiamSat.veSinhTayCacKhoa.reached': 'VST các khoa (Lượt đạt)',
  'toGiamSat.veSinhTayGMHSQuaCamera.total': 'VST GMHS Camera (Tổng lượt)',
  'toGiamSat.veSinhTayGMHSQuaCamera.reached': 'VST GMHS Camera (Lượt đạt)',
  'toGiamSat.veSinhPhongMo.total': 'Vệ sinh phòng mổ (Tổng lượt)',
  'toGiamSat.veSinhPhongMo.reached': 'Vệ sinh phòng mổ (Lượt đạt)',
  'toGiamSat.caNKBV': 'Ca NKBV phát hiện',
  'toGiamSat.tongDonVeSinhKhoa': 'Tổng dọn vệ sinh',
  'toGiamSat.khuKhuanCacKhoa': 'Khử khuẩn buồng bệnh',
  'toGiamSat.tamTruocPhauThuat': 'Tắm trước phẫu thuật',
  'toGiamSat.otherIssues': 'Tổ Giám sát — Vấn đề khác',
  'toKhuKhuan.noiSoi': 'Tổ Khử khuẩn — Nội soi mềm',
  'toKhuKhuan.khongChiuNhiet': 'Tổ Khử khuẩn — Không chịu nhiệt',
  'toKhuKhuan.chiuNhietDoVai': 'Tổ Khử khuẩn — Hấp đồ vải',
  'toKhuKhuan.chiuNhietDoSắt': 'Tổ Khử khuẩn — Hấp đồ sắt',
  'toKhuKhuan.mucDoCao': 'Tổ Khử khuẩn — Mức độ cao',
  'toKhuKhuan.otherIssues': 'Tổ Khử khuẩn — Vấn đề khác',
  'toDoVai.javenLit': 'Tổ Đồ vải — Javen (lít)',
  'toDoVai.giayPhatRa': 'Tổ Đồ vải — Giấy vệ sinh (cuộn)',
  'toDoVai.otherIssues': 'Tổ Đồ vải — Vấn đề khác',
  'toChatThai.chatThaiSinhHoat.chuyen': 'Rác sinh hoạt (Số chuyến)',
  'toChatThai.chatThaiSinhHoat.kg': 'Rác sinh hoạt (kg)',
  'toChatThai.chatThaiNguyHai.chuyen': 'Rác nguy hại (Số chuyến)',
  'toChatThai.chatThaiNguyHai.kg': 'Rác nguy hại (kg)',
  'toChatThai.nhaVeSinhTac.tongSo': 'Tắc NVS (Tổng sự cố)',
  'toChatThai.nhaVeSinhTac.daXuLy': 'Tắc NVS (Đã xử lý)',
  'toChatThai.otherIssues': 'Tổ Chất thải — Vấn đề khác',
}

const IGNORED_CONFLICT_KEYS = new Set([
  'id',
  'createdAt',
  'updatedAt',
  'issues',
  'proposals',
  'rate',
])

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val)
}

function normalizeScalar(val: unknown): unknown {
  if (val === undefined || val === null || val === '') return null
  return val
}

function isSameValue(a: unknown, b: unknown): boolean {
  const na = normalizeScalar(a)
  const nb = normalizeScalar(b)
  if (Object.is(na, nb)) return true
  if (isPlainObject(na) && isPlainObject(nb)) {
    const keys = new Set([...Object.keys(na), ...Object.keys(nb)])
    for (const key of keys) {
      if (!isSameValue(na[key], nb[key])) return false
    }
    return true
  }
  return false
}

function calcRate(total: number, reached: number): number {
  if (!total || total <= 0) return 0
  return Math.min(Math.round((reached / total) * 1000) / 10, 100)
}

function getLabel(path: string): string {
  return FIELD_LABELS[path] || path
}

/**
 * Gộp thay đổi ở mức từng ô (field-level) và thu thập các trường xung đột
 * (khi cả local và remote đều thay đổi khác với base và khác nhau).
 */
function mergeFieldsInternal<T>(
  base: T,
  current: T,
  target: T,
  prefix: string,
  conflicts: FieldConflict[],
  skipKeys: Set<string> = IGNORED_CONFLICT_KEYS
): T {
  if (isPlainObject(base) && isPlainObject(current) && isPlainObject(target)) {
    const result: Record<string, unknown> = { ...target }
    const keys = new Set([
      ...Object.keys(base),
      ...Object.keys(current),
      ...Object.keys(target),
    ])

    for (const key of keys) {
      const fullPath = prefix ? `${prefix}.${key}` : key
      if (skipKeys.has(key)) {
        if (!isSameValue(current[key], base[key])) {
          result[key] = current[key]
        }
        continue
      }

      const baseVal = base[key]
      const currentVal = current[key]
      const targetVal = target[key]

      // Trường hợp đặc biệt cho object signature: coi như 1 giá trị nguyên khối
      if (key === 'signature') {
        const localChanged = !isSameValue(currentVal, baseVal)
        const remoteChanged = !isSameValue(targetVal, baseVal)
        if (localChanged && remoteChanged && !isSameValue(currentVal, targetVal)) {
          conflicts.push({
            path: fullPath,
            label: getLabel(fullPath),
            baseValue: baseVal,
            localValue: currentVal,
            remoteValue: targetVal,
          })
          result[key] = currentVal
        } else if (localChanged) {
          result[key] = currentVal
        } else if (key in target) {
          result[key] = targetVal
        }
        continue
      }

      if (isPlainObject(baseVal) && isPlainObject(currentVal) && isPlainObject(targetVal)) {
        result[key] = mergeFieldsInternal(baseVal, currentVal, targetVal, fullPath, conflicts, skipKeys)
        continue
      }

      const localChanged = !isSameValue(currentVal, baseVal)
      const remoteChanged = !isSameValue(targetVal, baseVal)

      if (localChanged && remoteChanged && !isSameValue(currentVal, targetVal)) {
        conflicts.push({
          path: fullPath,
          label: getLabel(fullPath),
          baseValue: baseVal,
          localValue: currentVal,
          remoteValue: targetVal,
        })
        result[key] = currentVal
      } else if (localChanged) {
        result[key] = currentVal
      } else if (key in target) {
        result[key] = targetVal
      }
    }

    return result as T
  }

  return !isSameValue(current, base) ? current : target
}

/**
 * Gộp thay đổi ở mức từng ô (giữ tương thích ngược, trả về đối tượng đã gộp).
 */
export function mergeChangedFields<T>(base: T, current: T, target: T): T {
  const conflicts: FieldConflict[] = []
  return mergeFieldsInternal(base, current, target, '', conflicts)
}

/**
 * Gộp hai phiên GiaoBanKSNK ở mức từng ô, phát hiện xung đột, chặn hạ cấp approved -> draft ngoài ý muốn,
 * và tính lại các tỷ lệ % tuân thủ.
 */
export function mergeKSNKSessionWithConflicts(
  base: GiaoBanKSNK,
  current: GiaoBanKSNK,
  target: GiaoBanKSNK,
  options: MergeOptions = {}
): MergeResult<GiaoBanKSNK> {
  const conflicts: FieldConflict[] = []
  const merged = mergeFieldsInternal(base, current, target, '', conflicts)

  // Chặn tab cũ tự hạ cấp biên bản đã ký duyệt về bản nháp nếu không có cờ xác nhận tường minh
  let finalStatus = merged.status
  let finalSignature = merged.signature
  let finalConflicts = conflicts

  if (options.allowDowngradeApproved && current.status !== 'approved') {
    finalStatus = current.status
    finalSignature = current.signature
    finalConflicts = conflicts.filter((c) => c.path !== 'status' && c.path !== 'signature')
  } else if (
    target.status === 'approved' &&
    current.status !== 'approved' &&
    !options.allowDowngradeApproved
  ) {
    finalStatus = 'approved'
    finalSignature = target.signature ?? merged.signature
    finalConflicts = conflicts.filter((c) => c.path !== 'status' && c.path !== 'signature')
  }

  const { veSinhTayCacKhoa, veSinhTayGMHSQuaCamera, veSinhPhongMo } = merged.toGiamSat

  return {
    merged: {
      ...merged,
      status: finalStatus,
      signature: finalSignature,
      toGiamSat: {
        ...merged.toGiamSat,
        veSinhTayCacKhoa: {
          ...veSinhTayCacKhoa,
          rate: calcRate(veSinhTayCacKhoa.total, veSinhTayCacKhoa.reached),
        },
        veSinhTayGMHSQuaCamera: {
          ...veSinhTayGMHSQuaCamera,
          rate: calcRate(veSinhTayGMHSQuaCamera.total, veSinhTayGMHSQuaCamera.reached),
        },
        veSinhPhongMo: {
          ...veSinhPhongMo,
          rate: calcRate(veSinhPhongMo.total, veSinhPhongMo.reached),
        },
      },
      updatedAt: new Date().toISOString(),
    },
    conflicts: finalConflicts,
  }
}

export function mergeKSNKSession(
  base: GiaoBanKSNK,
  current: GiaoBanKSNK,
  target: GiaoBanKSNK,
  options?: MergeOptions
): GiaoBanKSNK {
  return mergeKSNKSessionWithConflicts(base, current, target, options).merged
}

/**
 * Gộp danh sách xếp loại B của Tổ Nhà Sạch theo từng dòng (dựa trên `id`).
 */
export function mergeRankingListB(
  baseList: RankBItem[],
  localList: RankBItem[],
  remoteList: RankBItem[]
): MergeResult<RankBItem[]> {
  const conflicts: FieldConflict[] = []
  const baseMap = new Map(baseList.map((i) => [i.id, i]))
  const localMap = new Map(localList.map((i) => [i.id, i]))
  const remoteMap = new Map(remoteList.map((i) => [i.id, i]))

  const orderedIds: string[] = []
  const seen = new Set<string>()
  for (const list of [remoteList, localList]) {
    for (const item of list) {
      if (!seen.has(item.id)) {
        seen.add(item.id)
        orderedIds.push(item.id)
      }
    }
  }

  const merged: RankBItem[] = []
  for (const id of orderedIds) {
    const baseItem = baseMap.get(id)
    const localItem = localMap.get(id)
    const remoteItem = remoteMap.get(id)

    if (!baseItem) {
      // Dòng mới thêm
      if (localItem && remoteItem && !isSameValue(localItem, remoteItem)) {
        conflicts.push({
          path: `rankingListB.${id}`,
          label: `Loại B — ${localItem.fullName || remoteItem.fullName}`,
          baseValue: undefined,
          localValue: `${localItem.fullName} (${localItem.score}đ): ${localItem.reason}`,
          remoteValue: `${remoteItem.fullName} (${remoteItem.score}đ): ${remoteItem.reason}`,
        })
        merged.push(localItem)
      } else {
        const picked = localItem ?? remoteItem
        if (picked) merged.push(picked)
      }
      continue
    }

    const localChanged = !isSameValue(localItem, baseItem)
    const remoteChanged = !isSameValue(remoteItem, baseItem)

    if (!localChanged && !remoteChanged) {
      if (remoteItem) merged.push(remoteItem)
    } else if (localChanged && !remoteChanged) {
      if (localItem) merged.push(localItem)
      // nếu localItem undefined -> đã xóa ở local
    } else if (!localChanged && remoteChanged) {
      if (remoteItem) merged.push(remoteItem)
      // nếu remoteItem undefined -> đã xóa ở remote
    } else if (isSameValue(localItem, remoteItem)) {
      if (localItem) merged.push(localItem)
    } else {
      conflicts.push({
        path: `rankingListB.${id}`,
        label: `Loại B — ${baseItem.fullName}`,
        baseValue: `${baseItem.fullName} (${baseItem.score}đ): ${baseItem.reason}`,
        localValue: localItem
          ? `${localItem.fullName} (${localItem.score}đ): ${localItem.reason}`
          : '(Đã xóa)',
        remoteValue: remoteItem
          ? `${remoteItem.fullName} (${remoteItem.score}đ): ${remoteItem.reason}`
          : '(Đã xóa)',
      })
      if (localItem) merged.push(localItem)
    }
  }

  return { merged, conflicts }
}

/**
 * Gộp hai phiên GiaoBanNhaSach ở mức từng ô + gộp từng dòng bảng xếp loại B.
 */
export function mergeNhaSachSessionWithConflicts(
  base: GiaoBanNhaSach,
  current: GiaoBanNhaSach,
  target: GiaoBanNhaSach,
  options: MergeOptions = {}
): MergeResult<GiaoBanNhaSach> {
  const conflicts: FieldConflict[] = []
  const skip = new Set([...IGNORED_CONFLICT_KEYS, 'rankingListB'])
  const merged = mergeFieldsInternal(base, current, target, '', conflicts, skip)

  const rankResult = mergeRankingListB(
    base.rankingListB || [],
    current.rankingListB || [],
    target.rankingListB || []
  )
  let finalConflicts = [...conflicts, ...rankResult.conflicts]

  let finalStatus = merged.status
  let finalSignature = merged.signature

  if (options.allowDowngradeApproved && current.status !== 'approved') {
    finalStatus = current.status
    finalSignature = current.signature
    finalConflicts = finalConflicts.filter((c) => c.path !== 'status' && c.path !== 'signature')
  } else if (
    target.status === 'approved' &&
    current.status !== 'approved' &&
    !options.allowDowngradeApproved
  ) {
    finalStatus = 'approved'
    finalSignature = target.signature ?? merged.signature
    finalConflicts = finalConflicts.filter((c) => c.path !== 'status' && c.path !== 'signature')
  }

  return {
    merged: {
      ...merged,
      status: finalStatus,
      signature: finalSignature,
      rankingListB: rankResult.merged,
      updatedAt: new Date().toISOString(),
    },
    conflicts: finalConflicts,
  }
}

export function formatConflictValue(value: unknown): string {
  if (value === undefined || value === null || value === '') return '(Trống)'
  if (typeof value === 'boolean') return value ? 'Có' : 'Không'
  if (typeof value === 'string') {
    if (value === 'draft') return 'Bản nháp'
    if (value === 'pending_approval') return 'Chờ duyệt'
    if (value === 'approved') return 'Đã ký duyệt'
    return value
  }
  if (typeof value === 'number') return String(value)
  if (isPlainObject(value) && 'signedBy' in value) {
    return `Chữ ký: ${String(value.signedBy || '')}`
  }
  return JSON.stringify(value)
}
