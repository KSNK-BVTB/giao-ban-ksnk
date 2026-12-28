import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useBlocker } from '@tanstack/react-router'
import { registerBeforeAutoLock } from './use-leader-idle-lock'

export interface StoredDraft<T> {
  savedAt: string
  data: T
}

export type DraftStatus = 'clean' | 'dirty' | 'saved_local'

interface UseFormDraftGuardOptions<T> {
  draftKey: string
  currentData: T
  baseData: T
  enabled?: boolean
  debounceMs?: number
  /** Chuyển đổi dữ liệu thành bản nhẹ để so sánh thay đổi (bỏ id tạm, createdAt, updatedAt...) */
  serialize?: (data: T) => string
  /** Loại bỏ dữ liệu nặng (như base64 ảnh chữ ký trùng với base) trước khi lưu localStorage */
  prepareForStorage?: (data: T, baseData: T) => T
  /** Khôi phục lại các trường đã rút gọn khi đọc bản nháp từ localStorage */
  restoreFromStorage?: (stored: T, baseData: T) => T
}

export interface UseFormDraftGuardReturn<T> {
  isDirty: boolean
  draftStatus: DraftStatus
  draftSavedAt: string | null
  pendingDraft: StoredDraft<T> | null
  flushDraft: () => boolean
  clearDraft: () => void
  consumePendingDraft: () => T | null
  dismissPendingDraft: () => void
}

export function buildDraftKey(kind: 'ksnk' | 'nha_sach', sessionId?: string): string {
  return `bvtb_draft_${kind}_${sessionId || 'new'}`
}

/**
 * Chuẩn hóa value để so sánh JSON ổn định bất kể thứ tự key từ Postgres jsonb
 * hay sự khác biệt giữa `undefined` và `''` ở các trường văn bản tùy chọn.
 */
function normalizeForComparison(value: unknown): unknown {
  if (value === undefined || value === null || value === '') {
    return null
  }
  if (Array.isArray(value)) {
    return value.map(normalizeForComparison)
  }
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>
    const sorted: Record<string, unknown> = {}
    for (const key of Object.keys(record).sort()) {
      const normalized = normalizeForComparison(record[key])
      if (normalized !== null) {
        sorted[key] = normalized
      }
    }
    return sorted
  }
  return value
}

export function defaultSerializeSession(data: unknown): string {
  if (typeof data !== 'object' || data === null) {
    return JSON.stringify(data)
  }
  const clone = { ...(data as Record<string, unknown>) }
  delete clone.id
  delete clone.createdAt
  delete clone.updatedAt
  // Bỏ qua các trường cũ chỉ giữ để tương thích ngược (đã gộp vào nhanXet)
  delete clone.issues
  delete clone.proposals
  return JSON.stringify(normalizeForComparison(clone))
}

function readDraftFromStorage<T>(key: string): StoredDraft<T> | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<StoredDraft<T>>
    if (!parsed || typeof parsed !== 'object' || !parsed.savedAt || !('data' in parsed)) {
      return null
    }
    return {
      savedAt: String(parsed.savedAt),
      data: parsed.data as T,
    }
  } catch {
    return null
  }
}

export function removeDraftFromStorage(key: string): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(key)
  } catch {
    // Bỏ qua nếu storage không khả dụng
  }
}

function loadValidPendingDraft<T>(
  draftKey: string,
  baseData: T,
  serialize: (data: T) => string,
  restoreFromStorage?: (stored: T, baseData: T) => T
): StoredDraft<T> | null {
  const stored = readDraftFromStorage<T>(draftKey)
  if (!stored) return null

  const hydrated = restoreFromStorage ? restoreFromStorage(stored.data, baseData) : stored.data
  if (serialize(hydrated) === serialize(baseData)) {
    removeDraftFromStorage(draftKey)
    return null
  }

  return {
    savedAt: stored.savedAt,
    data: hydrated,
  }
}

export function useFormDraftGuard<T>({
  draftKey,
  currentData,
  baseData,
  enabled = true,
  debounceMs = 800,
  serialize = defaultSerializeSession,
  prepareForStorage,
  restoreFromStorage,
}: UseFormDraftGuardOptions<T>): UseFormDraftGuardReturn<T> {
  const currentSerialized = useMemo(() => serialize(currentData), [currentData, serialize])
  const baseSerialized = useMemo(() => serialize(baseData), [baseData, serialize])
  const isDirty = enabled && currentSerialized !== baseSerialized

  const [pendingDraft, setPendingDraft] = useState<StoredDraft<T> | null>(() => {
    if (!enabled) return null
    return loadValidPendingDraft(draftKey, baseData, serialize, restoreFromStorage)
  })
  const [savedMeta, setSavedMeta] = useState<{
    serialized: string
    savedAt: string
  } | null>(null)
  const hasEditedRef = useRef(false)

  const latestRef = useRef({
    draftKey,
    currentData,
    baseData,
    currentSerialized,
    isDirty,
    enabled,
    serialize,
    prepareForStorage,
    restoreFromStorage,
  })
  useEffect(() => {
    latestRef.current = {
      draftKey,
      currentData,
      baseData,
      currentSerialized,
      isDirty,
      enabled,
      serialize,
      prepareForStorage,
      restoreFromStorage,
    }
  })

  const timerRef = useRef<number | null>(null)

  const cancelPendingTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const flushDraft = useCallback((): boolean => {
    cancelPendingTimer()
    if (typeof window === 'undefined') return false
    const latest = latestRef.current
    if (!latest.enabled || !latest.isDirty) return false

    try {
      const savedAt = new Date().toISOString()
      const dataToStore = latest.prepareForStorage
        ? latest.prepareForStorage(latest.currentData, latest.baseData)
        : latest.currentData
      const payload: StoredDraft<T> = { savedAt, data: dataToStore }
      window.localStorage.setItem(latest.draftKey, JSON.stringify(payload))
      setSavedMeta({ serialized: latest.currentSerialized, savedAt })
      return true
    } catch {
      return false
    }
  }, [cancelPendingTimer])

  const clearDraft = useCallback(() => {
    cancelPendingTimer()
    hasEditedRef.current = false
    removeDraftFromStorage(latestRef.current.draftKey)
    setPendingDraft(null)
    setSavedMeta(null)
  }, [cancelPendingTimer])

  const consumePendingDraft = useCallback((): T | null => {
    if (!pendingDraft) return null
    const hydrated = pendingDraft.data
    const serialized = latestRef.current.serialize(hydrated)
    hasEditedRef.current = true
    setPendingDraft(null)
    setSavedMeta({ serialized, savedAt: pendingDraft.savedAt })
    return hydrated
  }, [pendingDraft])

  const dismissPendingDraft = useCallback(() => {
    clearDraft()
  }, [clearDraft])

  // Auto-save debounce khi người dùng sửa; tự dọn nháp nếu người dùng hoàn tác đúng về bản gốc
  useEffect(() => {
    if (!enabled) {
      cancelPendingTimer()
      return
    }

    if (!isDirty) {
      cancelPendingTimer()
      if (hasEditedRef.current) {
        hasEditedRef.current = false
        removeDraftFromStorage(latestRef.current.draftKey)
      }
      return
    }

    hasEditedRef.current = true
    cancelPendingTimer()
    timerRef.current = window.setTimeout(() => {
      flushDraft()
    }, debounceMs)

    return cancelPendingTimer
  }, [cancelPendingTimer, currentSerialized, debounceMs, enabled, flushDraft, isDirty])

  // Cảnh báo khi đóng tab / tải lại trang (F5) nếu còn thay đổi chưa lưu
  useEffect(() => {
    if (!enabled || !isDirty) return

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      flushDraft()
      e.preventDefault()
      e.returnValue = ''
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
    }
  }, [enabled, flushDraft, isDirty])

  // Đảm bảo lưu tạm ngay trước khi khóa quyền Lãnh đạo (tự động hoặc thủ công)
  useEffect(() => {
    if (!enabled) return
    return registerBeforeAutoLock(() => {
      flushDraft()
    })
  }, [enabled, flushDraft])

  // Tự ẩn banner nháp cũ nếu người dùng bắt đầu sửa mới hoặc bản máy chủ đã khớp hệt bản nháp
  const pendingMatchesBase = useMemo(() => {
    if (!pendingDraft) return false
    return serialize(pendingDraft.data) === baseSerialized
  }, [baseSerialized, pendingDraft, serialize])

  const visiblePendingDraft =
    enabled && !isDirty && pendingDraft && !pendingMatchesBase ? pendingDraft : null

  const draftStatus: DraftStatus = !isDirty
    ? 'clean'
    : savedMeta && savedMeta.serialized === currentSerialized
      ? 'saved_local'
      : 'dirty'

  return {
    isDirty,
    draftStatus,
    draftSavedAt: draftStatus === 'saved_local' ? savedMeta?.savedAt ?? null : null,
    pendingDraft: visiblePendingDraft,
    flushDraft,
    clearDraft,
    consumePendingDraft,
    dismissPendingDraft,
  }
}

/**
 * Chặn chuyển route nội bộ trong TanStack Router khi form còn thay đổi chưa lưu.
 */
export function useUnsavedNavigationBlocker(
  isDirty: boolean,
  bypassRef: React.MutableRefObject<boolean>
) {
  return useBlocker({
    shouldBlockFn: () => {
      if (bypassRef.current) return false
      return isDirty
    },
    enableBeforeUnload: false,
    withResolver: true,
  })
}

const SAME_SIGNATURE_MARKER = '__SAME_AS_BASE__'

interface HasOptionalSignature {
  signature?: {
    signedBy: string
    roleTitle: string
    signedAt: string
    signatureDataUrl: string
    signatureType: 'draw' | 'upload' | 'preset'
  }
}

/** Rút gọn base64 ảnh chữ ký trùng snapshot gốc khi lưu draft vào localStorage */
export function prepareSessionForDraft<T extends HasOptionalSignature>(
  data: T,
  base: T
): T {
  if (
    data.signature &&
    base.signature &&
    data.signature.signatureDataUrl === base.signature.signatureDataUrl
  ) {
    return {
      ...data,
      signature: {
        ...data.signature,
        signatureDataUrl: SAME_SIGNATURE_MARKER,
      },
    }
  }
  return data
}

/** Khôi phục base64 ảnh chữ ký từ snapshot gốc khi nạp lại draft */
export function restoreSessionFromDraft<T extends HasOptionalSignature>(
  stored: T,
  base: T
): T {
  if (stored.signature?.signatureDataUrl === SAME_SIGNATURE_MARKER) {
    if (base.signature?.signatureDataUrl) {
      return {
        ...stored,
        signature: {
          ...stored.signature,
          signatureDataUrl: base.signature.signatureDataUrl,
        },
      }
    }
    return {
      ...stored,
      signature: undefined,
    }
  }
  return stored
}

export function formatDraftTime(isoStr: string): string {
  try {
    const d = new Date(isoStr)
    if (Number.isNaN(d.getTime())) return ''
    return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}
