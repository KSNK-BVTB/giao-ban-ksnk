import { type GiaoBanKSNK } from '../types'

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val)
}

function calcRate(total: number, reached: number): number {
  if (!total || total <= 0) return 0
  return Math.min(Math.round((reached / total) * 1000) / 10, 100)
}

/**
 * Gộp thay đổi ở mức từng ô (field-level):
 * - Nếu trường ở `current` khác `base` (người dùng đã sửa), lấy giá trị từ `current`.
 * - Nếu trường ở `current` giống `base` (người dùng chưa sửa), giữ giá trị mới nhất từ `target`.
 */
export function mergeChangedFields<T>(base: T, current: T, target: T): T {
  if (isPlainObject(base) && isPlainObject(current) && isPlainObject(target)) {
    const result: Record<string, unknown> = { ...target }
    const keys = new Set([...Object.keys(base), ...Object.keys(current), ...Object.keys(target)])

    for (const key of keys) {
      const baseVal = base[key]
      const currentVal = current[key]
      const targetVal = target[key]

      if (isPlainObject(baseVal) && isPlainObject(currentVal) && isPlainObject(targetVal)) {
        result[key] = mergeChangedFields(baseVal, currentVal, targetVal)
      } else if (!Object.is(currentVal, baseVal)) {
        result[key] = currentVal
      } else if (key in target) {
        result[key] = targetVal
      }
    }

    return result as T
  }

  return !Object.is(current, base) ? current : target
}

/**
 * Gộp hai phiên GiaoBanKSNK ở mức từng ô và tính lại các tỷ lệ % tuân thủ
 */
export function mergeKSNKSession(
  base: GiaoBanKSNK,
  current: GiaoBanKSNK,
  target: GiaoBanKSNK
): GiaoBanKSNK {
  const merged = mergeChangedFields(base, current, target)

  const { veSinhTayCacKhoa, veSinhTayGMHSQuaCamera, veSinhPhongMo } = merged.toGiamSat

  return {
    ...merged,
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
  }
}
