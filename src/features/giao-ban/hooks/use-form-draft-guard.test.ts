import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderHook } from 'vitest-browser-react'
import {
  buildDraftKey,
  defaultSerializeSession,
  prepareSessionForDraft,
  restoreSessionFromDraft,
  useFormDraftGuard,
} from './use-form-draft-guard'
import { runBeforeAutoLockHooks } from './use-leader-idle-lock'

interface MockDoc {
  id: string
  notes: string
  count: number
  updatedAt: string
  signature?: {
    signedBy: string
    roleTitle: string
    signedAt: string
    signatureDataUrl: string
    signatureType: 'draw' | 'upload' | 'preset'
  }
}

describe('useFormDraftGuard', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    localStorage.clear()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('builds consistent draft keys', () => {
    expect(buildDraftKey('ksnk', 'new')).toBe('bvtb_draft_ksnk_new')
    expect(buildDraftKey('ksnk', 'gb-123')).toBe('bvtb_draft_ksnk_gb-123')
    expect(buildDraftKey('nha_sach')).toBe('bvtb_draft_nha_sach_new')
  })

  it('tracks isDirty and auto-saves after debounce', async () => {
    const base: MockDoc = { id: '1', notes: '', count: 0, updatedAt: 't1' }
    const draftKey = buildDraftKey('ksnk', '1')

    const { result, rerender, act } = await renderHook(
      (props?: { current: MockDoc }) =>
        useFormDraftGuard({
          draftKey,
          currentData: props?.current ?? base,
          baseData: base,
          debounceMs: 500,
        }),
      { initialProps: { current: base } }
    )

    expect(result.current.isDirty).toBe(false)
    expect(result.current.draftStatus).toBe('clean')
    expect(localStorage.getItem(draftKey)).toBeNull()

    await rerender({ current: { ...base, notes: 'Số liệu mới', count: 5, updatedAt: 't2' } })
    expect(result.current.isDirty).toBe(true)
    expect(result.current.draftStatus).toBe('dirty')

    await act(async () => {
      await vi.advanceTimersByTimeAsync(600)
    })
    expect(result.current.draftStatus).toBe('saved_local')
    const raw = localStorage.getItem(draftKey)
    expect(raw).not.toBeNull()
    expect(JSON.parse(raw!).data.notes).toBe('Số liệu mới')
  })

  it('detects existing pending draft and supports restore/dismiss', async () => {
    const base: MockDoc = { id: '2', notes: 'gốc', count: 1, updatedAt: 't1' }
    const draftKey = buildDraftKey('ksnk', '2')

    localStorage.setItem(
      draftKey,
      JSON.stringify({
        savedAt: '2026-12-28T01:00:00.000Z',
        data: { ...base, notes: 'chưa lưu', count: 9 },
      })
    )

    const { result, act } = await renderHook(() =>
      useFormDraftGuard({
        draftKey,
        currentData: base,
        baseData: base,
      })
    )

    expect(result.current.pendingDraft).not.toBeNull()
    expect(result.current.pendingDraft?.data.notes).toBe('chưa lưu')

    let restored: MockDoc | null = null
    await act(() => {
      restored = result.current.consumePendingDraft()
    })
    expect(restored).toMatchObject({ notes: 'chưa lưu', count: 9 })
    expect(result.current.pendingDraft).toBeNull()

    await act(() => {
      result.current.clearDraft()
    })
    expect(localStorage.getItem(draftKey)).toBeNull()
  })

  it('flushes unsaved draft right before leader auto-lock', async () => {
    const base: MockDoc = { id: '3', notes: '', count: 0, updatedAt: 't1' }
    const dirty: MockDoc = { id: '3', notes: 'đang gõ dở', count: 7, updatedAt: 't1' }
    const draftKey = buildDraftKey('ksnk', '3')

    await renderHook(() =>
      useFormDraftGuard({
        draftKey,
        currentData: dirty,
        baseData: base,
        debounceMs: 60_000,
      })
    )

    expect(localStorage.getItem(draftKey)).toBeNull()
    runBeforeAutoLockHooks()

    const saved = localStorage.getItem(draftKey)
    expect(saved).not.toBeNull()
    expect(JSON.parse(saved!).data.notes).toBe('đang gõ dở')
  })

  it('strips and restores identical base64 signature data URL', () => {
    const sigUrl = 'data:image/png;base64,ABCDEF123456'
    const base: MockDoc = {
      id: '4',
      notes: '',
      count: 0,
      updatedAt: 't1',
      signature: {
        signedBy: 'A',
        roleTitle: 'Trưởng Khoa',
        signedAt: '2026-12-28T00:00:00.000Z',
        signatureDataUrl: sigUrl,
        signatureType: 'preset',
      },
    }

    const stripped = prepareSessionForDraft({ ...base, notes: 'edited' }, base)
    expect(stripped.signature?.signatureDataUrl).toBe('__SAME_AS_BASE__')

    const restored = restoreSessionFromDraft(stripped, base)
    expect(restored.signature?.signatureDataUrl).toBe(sigUrl)
  })

  it('ignores jsonb key ordering, undefined vs empty string, and legacy issues/proposals', () => {
    const fromSupabase = {
      id: 's1',
      updatedAt: '2026-12-28T01:00:00Z',
      createdAt: '2026-12-28T00:00:00Z',
      nhanXet: 'Tốt',
      issues: 'legacy issue',
      proposals: 'legacy proposal',
      toGiamSat: { caNKBV: 0, otherIssues: undefined, nested: { b: 2, a: 1 } },
    }
    const fromForm = {
      id: 'preview',
      updatedAt: '',
      createdAt: '',
      nhanXet: 'Tốt',
      issues: 'Tốt',
      proposals: '',
      toGiamSat: { nested: { a: 1, b: 2 }, otherIssues: '', caNKBV: 0 },
    }
    expect(defaultSerializeSession(fromSupabase)).toBe(defaultSerializeSession(fromForm))
  })
})
