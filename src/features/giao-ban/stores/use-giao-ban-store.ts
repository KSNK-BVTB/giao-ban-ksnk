import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  fetchSessionsFromSupabase,
  fetchDeletedSessionsFromSupabase,
  lookupSessionByIdFromSupabase,
  lookupSessionByCodesFromSupabase,
  syncSessionToSupabase,
  softDeleteSessionOnSupabase,
  restoreSessionOnSupabase,
  deleteSessionFromSupabase,
  logSessionAuditToSupabase,
  fetchPresetSignaturesFromSupabase,
  upsertPresetSignatureToSupabase,
  deletePresetSignatureFromSupabase,
  isSupabaseConfigured,
  type SupabaseWriteResult,
} from '@/lib/supabase'
import {
  mergeKSNKSessionWithConflicts,
  mergeNhaSachSessionWithConflicts,
  type FieldConflict,
  type MergeOptions,
} from '../utils/merge-session'
import {
  getKSNKSessionCodeCandidates,
  getNhaSachSessionCodeCandidates,
} from '../utils/date-utils'
import {
  type AuditAction,
  type GiaoBanSession,
  type GiaoBanKSNK,
  type GiaoBanNhaSach,
  type LeaderPresetSignature,
  type SessionAuditLog,
  type SignatureData,
  isKSNKSession,
  isNhaSachSession,
} from '../types'
import {
  SIGNATURE_PHAN_THI_MUI,
  SIGNATURE_NGUYEN_NHAT_HOANG,
  SIGNATURE_NGUYEN_THI_PHUONG_THAO,
} from '../constants/signatures'

export const DEFAULT_PRESET_SIGNATURES: LeaderPresetSignature[] = [
  {
    id: 'sig-phan-thi-mui',
    name: 'ThS.BS. Phan Thị Mùi',
    roleTitle: 'Trưởng Khoa',
    signatureDataUrl: SIGNATURE_PHAN_THI_MUI,
  },
  {
    id: 'sig-nguyen-nhat-hoang',
    name: 'KS. Nguyễn Nhật Hoàng',
    roleTitle: 'Phó Trưởng Khoa',
    signatureDataUrl: SIGNATURE_NGUYEN_NHAT_HOANG,
  },
  {
    id: 'sig-nguyen-thi-phuong-thao',
    name: 'ĐD. Nguyễn Thị Phương Thảo',
    roleTitle: 'Điều Dưỡng Trưởng',
    signatureDataUrl: SIGNATURE_NGUYEN_THI_PHUONG_THAO,
  },
]

export const AUTHORIZED_LEADERS = [
  {
    name: 'ThS.BS. Phan Thị Mùi',
    roleTitle: 'Trưởng Khoa',
    presetId: 'sig-phan-thi-mui',
    signatureDataUrl: SIGNATURE_PHAN_THI_MUI,
  },
  {
    name: 'KS. Nguyễn Nhật Hoàng',
    roleTitle: 'Phó Trưởng Khoa',
    presetId: 'sig-nguyen-nhat-hoang',
    signatureDataUrl: SIGNATURE_NGUYEN_NHAT_HOANG,
  },
  {
    name: 'ĐD. Nguyễn Thị Phương Thảo',
    roleTitle: 'Điều Dưỡng Trưởng',
    presetId: 'sig-nguyen-thi-phuong-thao',
    signatureDataUrl: SIGNATURE_NGUYEN_THI_PHUONG_THAO,
  },
]

const MAX_LOCAL_AUDIT_LOGS = 100

/**
 * Loại bỏ chuỗi base64 nặng của chữ ký `preset` trước khi ghi vào localStorage
 * (khi mở lại app sẽ tự gắn lại từ AUTHORIZED_LEADERS / presetSignatures theo signedBy).
 */
function stripPresetSignatureForStorage<T extends GiaoBanSession>(session: T): T {
  if (session.signature?.signatureType === 'preset' && session.signature.signatureDataUrl) {
    return {
      ...session,
      signature: {
        ...session.signature,
        signatureDataUrl: '',
      },
    }
  }
  return session
}

function hydratePresetSignature<T extends GiaoBanSession>(
  session: T,
  presets: LeaderPresetSignature[]
): T {
  if (
    session.signature?.signatureType === 'preset' &&
    !session.signature.signatureDataUrl &&
    session.signature.signedBy
  ) {
    const fromPreset = presets.find((p) => p.name === session.signature?.signedBy)
    const fromDefault = AUTHORIZED_LEADERS.find((l) => l.name === session.signature?.signedBy)
    const url = fromPreset?.signatureDataUrl || fromDefault?.signatureDataUrl || ''
    if (url) {
      return {
        ...session,
        signature: {
          ...session.signature,
          signatureDataUrl: url,
        },
      }
    }
  }
  return session
}

// Dữ liệu mẫu tuần 45
const SAMPLE_SESSION_W45: GiaoBanKSNK = {
  id: 'gb-ksnk-2026-w45',
  type: 'ksnk',
  sessionCode: 'GB-KSNK-2026-W45',
  weekNumber: 45,
  year: 2026,
  meetingDate: '2026-11-09',
  hostName: 'ThS.BS. Phan Thị Mùi',
  attendeesCount: 18,
  absentCount: 1,
  absentNames: 'Nguyễn Văn C (Nghỉ phép)',
  status: 'approved',
  toGiamSat: {
    veSinhTayCacKhoa: { total: 120, reached: 110, rate: 91.7 },
    caNKBV: 2,
    tongDonVeSinhKhoa: 4,
    khuKhuanCacKhoa: 12,
    veSinhTayGMHSQuaCamera: { total: 45, reached: 41, rate: 91.1 },
    tamTruocPhauThuat: 38,
    veSinhPhongMo: { total: 30, reached: 29, rate: 96.7 },
    otherIssues: 'Khoa Ngoại TH có 01 ca nghi nhiễm khuẩn vết mổ đã lấy mẫu cấy vi sinh.',
  },
  toKhuKhuan: {
    noiSoi: 42,
    khongChiuNhiet: 35,
    chiuNhietDoVai: 180,
    chiuNhietDoSắt: 240,
    mucDoCao: 65,
    otherIssues: 'Buồng tiệt khuẩn số 2 báo lỗi nhiệt độ nhẹ vào chiều thứ 5, kỹ thuật đã hiệu chuẩn lại.',
  },
  toDoVai: {
    javenLit: 150,
    giayPhatRa: 320,
    tienGiatDichVu: 12500000,
    otherIssues: 'Đề nghị phòng Vật tư bổ sung thêm Javen chuẩn bị cho đợt tổng vệ sinh cuối tháng.',
  },
  toChatThai: {
    chatThaiSinhHoat: { chuyen: 14, kg: 2850 },
    chatThaiNguyHai: { chuyen: 7, kg: 640 },
    nhaVeSinhTac: { tongSo: 5, daXuLy: 5 },
    otherIssues: 'Đã giải quyết 5/5 sự cố tắc nghẽn nhà vệ sinh các tầng.',
  },
  nhanXet:
    '- Khen thưởng tổ Giám sát và tổ Khử khuẩn đã hoàn thành tốt nhiệm vụ tuần qua.\n- Đề nghị phòng CNTT kiểm tra camera hành lang khoa GMHS góc số 3 bị mờ.',
  issues:
    '- Khoa Ngoại TH có 01 ca nghi nhiễm khuẩn vết mổ đã lấy mẫu cấy vi sinh.\n- Buồng tiệt khuẩn số 2 báo lỗi nhiệt độ nhẹ vào chiều thứ 5, đã cho kỹ thuật kiểm tra và hiệu chuẩn lại.',
  proposals:
    '- Đề nghị phòng Vật tư bổ sung 50 can Javen chuẩn bị cho đợt tổng dọn vệ sinh toàn viện cuối tháng.\n- Đề nghị phòng CNTT kiểm tra camera hành lang khoa GMHS góc số 3 bị mờ.',
  signature: {
    signedBy: 'ThS.BS. Phan Thị Mùi',
    roleTitle: 'Trưởng Khoa',
    signedAt: '2026-11-09T14:30:00.000Z',
    signatureDataUrl: SIGNATURE_PHAN_THI_MUI,
    signatureType: 'preset',
  },
  createdAt: '2026-11-09T08:00:00.000Z',
  updatedAt: '2026-11-09T14:30:00.000Z',
}

// Dữ liệu mẫu tuần 46 (Tuần hiện tại)
const SAMPLE_SESSION_W46: GiaoBanKSNK = {
  id: 'gb-ksnk-2026-w46',
  type: 'ksnk',
  sessionCode: 'GB-KSNK-2026-W46',
  weekNumber: 46,
  year: 2026,
  meetingDate: '2026-11-16',
  hostName: 'ThS.BS. Phan Thị Mùi',
  attendeesCount: 19,
  absentCount: 0,
  status: 'pending_approval',
  toGiamSat: {
    veSinhTayCacKhoa: { total: 135, reached: 128, rate: 94.8 },
    caNKBV: 1,
    tongDonVeSinhKhoa: 5,
    khuKhuanCacKhoa: 15,
    veSinhTayGMHSQuaCamera: { total: 50, reached: 47, rate: 94.0 },
    tamTruocPhauThuat: 42,
    veSinhPhongMo: { total: 32, reached: 32, rate: 100.0 },
    otherIssues: 'Công tác kiểm soát vệ sinh tay tại Khoa GMHS qua camera duy trì tỷ lệ đạt rất cao (94%). Tiếp tục giám sát ca NKBV tại HSTC.',
  },
  toKhuKhuan: {
    noiSoi: 48,
    khongChiuNhiet: 38,
    chiuNhietDoVai: 195,
    chiuNhietDoSắt: 260,
    mucDoCao: 70,
    otherIssues: 'Dụng cụ phẫu thuật nội soi được khử khuẩn mức độ cao đúng quy trình, không có sự cố.',
  },
  toDoVai: {
    javenLit: 160,
    giayPhatRa: 340,
    tienGiatDichVu: 14200000,
    otherIssues: 'Đảm bảo đủ đồ vải sạch vô khuẩn cho khối phòng mổ và cấp cứu.',
  },
  toChatThai: {
    chatThaiSinhHoat: { chuyen: 14, kg: 2980 },
    chatThaiNguyHai: { chuyen: 7, kg: 690 },
    nhaVeSinhTac: { tongSo: 3, daXuLy: 3 },
    otherIssues: 'Bàn giao rác y tế đúng lịch hẹn, 3 sự cố tắc nhà vệ sinh đã xử lý ngay trong ngày.',
  },
  nhanXet:
    '- Khen thưởng tổ Giám sát và tổ Khử khuẩn đã hoàn thành tốt khối lượng công việc tăng cao tuần qua.\n- Tiếp tục giám sát chặt chẽ quy trình vệ sinh tay tại các khoa hồi sức và buồng bệnh nặng.',
  issues:
    '- Công tác kiểm soát vệ sinh tay tại Khoa GMHS qua camera duy trì tỷ lệ đạt rất cao (94%).\n- Tiếp tục giám sát ca NKBV tại Hồi sức tích cực.',
  proposals:
    '- Khen thưởng tổ Giám sát và tổ Khử khuẩn đã hoàn thành tốt khối lượng công việc tăng cao tuần qua.',
  signature: {
    signedBy: 'ThS.BS. Phan Thị Mùi',
    roleTitle: 'Trưởng Khoa',
    signedAt: '2026-11-16T11:00:00.000Z',
    signatureDataUrl: SIGNATURE_PHAN_THI_MUI,
    signatureType: 'preset',
  },
  createdAt: '2026-11-16T08:00:00.000Z',
  updatedAt: '2026-11-16T11:00:00.000Z',
}

// Dữ liệu mẫu Giao ban Tổ Nhà sạch Tháng 10
const SAMPLE_SESSION_NHA_SACH: GiaoBanNhaSach = {
  id: 'gb-ns-2026-m10',
  type: 'nha_sach',
  sessionCode: 'GB-NS-2026-M10',
  month: 10,
  year: 2026,
  meetingDate: '2026-10-30',
  hostName: 'ThS.BS. Phan Thị Mùi',
  attendeesCount: 24,
  absentCount: 1,
  absentNames: 'Lê Văn T (ốm)',
  status: 'approved',
  otherIssues:
    'Khu vực sảnh nhà B vào giờ cao điểm còn đọng nước sàn sau khi lau, nhắc nhở đặt biển cảnh báo trơn trượt.',
  nhanXet:
    '- 100% nhân viên đảm bảo ngày công chuyên cần, tinh thần làm việc tốt.\n- Cấp thêm 10 cây lau sàn sợi microfiber và 05 biển cảnh báo trơn trượt gập chữ A.',
  issues:
    '- Khu vực sảnh nhà B vào giờ cao điểm còn đọng nước sàn sau khi lau, nhắc nhở đặt biển cảnh báo trơn trượt.\n- Thu gom rác thải đúng giờ quy định đạt 98%.',
  proposals:
    '- Cấp thêm 10 cây lau sàn sợi microfiber và 05 biển cảnh báo trơn trượt gập chữ A.',
  rankingListB: [
    {
      id: 'rb-1',
      fullName: 'Trần Văn K',
      score: 72,
      rank: 'B',
      reason: 'Đi muộn 02 buổi và để quên dụng cụ vệ sinh tại hành lang khoa Khám bệnh.',
    },
  ],
  signature: {
    signedBy: 'ThS.BS. Phan Thị Mùi',
    roleTitle: 'Trưởng Khoa',
    signedAt: '2026-10-30T16:00:00.000Z',
    signatureDataUrl: SIGNATURE_PHAN_THI_MUI,
    signatureType: 'preset',
  },
  createdAt: '2026-10-30T09:00:00.000Z',
  updatedAt: '2026-10-30T16:00:00.000Z',
}

export interface SaveSessionOptions extends MergeOptions {
  /** Bỏ qua cảnh báo xung đột và ghi đè giá trị local lên máy chủ */
  forceOverwrite?: boolean
}

export interface CreateOrMergeResult<T extends GiaoBanSession> {
  synced: boolean
  error?: string
  session: T
  mergedIntoExisting: boolean
  conflicts: FieldConflict[]
  latestRemote?: T
  blockedByTrash?: boolean
}

export interface SaveWithDiffResult<T extends GiaoBanSession> {
  synced: boolean
  error?: string
  session: T
  conflicts: FieldConflict[]
  latestRemote?: T
}

function addId(list: string[], id: string): string[] {
  return list.includes(id) ? list : [...list, id]
}

function removeId(list: string[], id: string): string[] {
  return list.filter((item) => item !== id)
}

function upsertLocalSession(sessions: GiaoBanSession[], target: GiaoBanSession): GiaoBanSession[] {
  const exists = sessions.some((s) => s.id === target.id)
  if (!exists) return [target, ...sessions]
  return sessions.map((s) => (s.id === target.id ? target : s))
}

interface GiaoBanState {
  sessions: GiaoBanSession[]
  deletedSessions: GiaoBanSession[]
  auditLogs: SessionAuditLog[]
  presetSignatures: LeaderPresetSignature[]
  pendingSyncIds: string[]
  pendingDeleteIds: string[]
  isLoading: boolean
  hasLoadedOnce: boolean
  isSyncedWithCloud: boolean
  trashSupported: boolean
  lastSyncError: string | null

  fetchSessions: () => Promise<void>
  fetchTrash: () => Promise<void>
  syncPresetSignatures: () => Promise<void>
  flushPendingSync: () => Promise<{ syncedCount: number; failedCount: number }>
  recordAudit: (
    sessionId: string,
    sessionCode: string,
    action: AuditAction,
    actorName?: string | null,
    actorRole?: string | null,
    changedFields?: Record<string, unknown>
  ) => void
  addSession: (session: GiaoBanSession) => Promise<SupabaseWriteResult>
  updateSession: (id: string, updated: Partial<GiaoBanSession>) => Promise<SupabaseWriteResult>
  createOrMergeKSNKSession: (
    base: GiaoBanKSNK,
    current: GiaoBanKSNK
  ) => Promise<CreateOrMergeResult<GiaoBanKSNK>>
  saveKSNKSessionWithDiff: (
    id: string,
    base: GiaoBanKSNK,
    current: GiaoBanKSNK,
    options?: SaveSessionOptions
  ) => Promise<SaveWithDiffResult<GiaoBanKSNK>>
  createOrMergeNhaSachSession: (
    base: GiaoBanNhaSach,
    current: GiaoBanNhaSach
  ) => Promise<CreateOrMergeResult<GiaoBanNhaSach>>
  saveNhaSachSessionWithDiff: (
    id: string,
    base: GiaoBanNhaSach,
    current: GiaoBanNhaSach,
    options?: SaveSessionOptions
  ) => Promise<SaveWithDiffResult<GiaoBanNhaSach>>
  /** Xóa mềm (chuyển vào Thùng rác) */
  deleteSession: (id: string, deletedBy?: string) => Promise<SupabaseWriteResult>
  /** Khôi phục từ Thùng rác */
  restoreSession: (id: string, actorName?: string) => Promise<SupabaseWriteResult>
  /** Xóa vĩnh viễn khỏi Thùng rác */
  permanentlyDeleteSession: (id: string, actorName?: string) => Promise<SupabaseWriteResult>
  signSession: (id: string, signature: SignatureData) => Promise<SupabaseWriteResult>

  addPresetSignature: (preset: LeaderPresetSignature) => void
  removePresetSignature: (id: string) => void

  getSessionById: (id: string) => GiaoBanSession | undefined
}

export const useGiaoBanStore = create<GiaoBanState>()(
  persist(
    (set, get) => ({
      sessions: isSupabaseConfigured ? [] : [SAMPLE_SESSION_W46, SAMPLE_SESSION_W45, SAMPLE_SESSION_NHA_SACH],
      deletedSessions: [],
      auditLogs: [],
      presetSignatures: DEFAULT_PRESET_SIGNATURES,
      pendingSyncIds: [],
      pendingDeleteIds: [],
      isLoading: false,
      hasLoadedOnce: !isSupabaseConfigured,
      isSyncedWithCloud: false,
      trashSupported: true,
      lastSyncError: null,

      recordAudit: (sessionId, sessionCode, action, actorName, actorRole, changedFields) => {
        const entry: SessionAuditLog = {
          id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          sessionId,
          sessionCode,
          action,
          actorName: actorName ?? null,
          actorRole: actorRole ?? null,
          changedFields: changedFields || {},
          createdAt: new Date().toISOString(),
        }
        set((state) => ({
          auditLogs: [entry, ...state.auditLogs].slice(0, MAX_LOCAL_AUDIT_LOGS),
        }))
        void logSessionAuditToSupabase({
          sessionId,
          sessionCode,
          action,
          actorName: actorName ?? null,
          actorRole: actorRole ?? null,
          changedFields: changedFields || {},
        })
      },

      fetchSessions: async () => {
        if (!isSupabaseConfigured) return
        set({ isLoading: true })
        const remoteSessions = await fetchSessionsFromSupabase()
        if (remoteSessions !== null) {
          const {
            sessions: localSessions,
            pendingSyncIds,
            pendingDeleteIds,
            presetSignatures,
          } = get()
          const pendingSyncSet = new Set(pendingSyncIds)
          const pendingDeleteSet = new Set(pendingDeleteIds)

          // Giữ lại các bản nháp local chưa đồng bộ được để không bị ghi đè mất khi có mạng lại
          const localPendingMap = new Map<string, GiaoBanSession>()
          for (const local of localSessions) {
            if (pendingSyncSet.has(local.id) && !pendingDeleteSet.has(local.id)) {
              localPendingMap.set(local.id, local)
            }
          }

          const mergedList: GiaoBanSession[] = []
          const seenIds = new Set<string>()
          for (const remote of remoteSessions) {
            if (pendingDeleteSet.has(remote.id)) continue
            seenIds.add(remote.id)
            const picked = localPendingMap.get(remote.id) ?? remote
            mergedList.push(hydratePresetSignature(picked, presetSignatures))
          }
          for (const [id, localPending] of localPendingMap) {
            if (!seenIds.has(id)) {
              mergedList.unshift(hydratePresetSignature(localPending, presetSignatures))
            }
          }

          set({
            sessions: mergedList,
            isLoading: false,
            hasLoadedOnce: true,
            isSyncedWithCloud: true,
            lastSyncError: null,
          })
        } else {
          set({
            isLoading: false,
            hasLoadedOnce: true,
            isSyncedWithCloud: false,
          })
        }
      },

      fetchTrash: async () => {
        if (!isSupabaseConfigured) return
        const res = await fetchDeletedSessionsFromSupabase()
        if (!res.supported) {
          set({ trashSupported: false })
          return
        }
        // Không ghi đè Thùng rác cục bộ nếu đang mất mạng / lỗi tải Supabase
        if (res.error) {
          return
        }
        const presets = get().presetSignatures
        set({
          trashSupported: true,
          deletedSessions: res.sessions.map((s) => hydratePresetSignature(s, presets)),
        })
      },

      syncPresetSignatures: async () => {
        if (!isSupabaseConfigured) return
        const remote = await fetchPresetSignaturesFromSupabase()
        if (remote && remote.length > 0) {
          set({ presetSignatures: remote })
        }
      },

      flushPendingSync: async () => {
        if (!isSupabaseConfigured) return { syncedCount: 0, failedCount: 0 }

        const { pendingSyncIds, pendingDeleteIds, sessions } = get()
        let syncedCount = 0
        let failedCount = 0
        let lastError: string | null = null

        for (const id of [...pendingDeleteIds]) {
          const res = await deleteSessionFromSupabase(id)
          if (res.synced) {
            syncedCount++
            set((state) => ({
              pendingDeleteIds: removeId(state.pendingDeleteIds, id),
            }))
          } else {
            failedCount++
            lastError = res.error || 'Lỗi xóa phiên trên máy chủ'
          }
        }

        for (const id of [...pendingSyncIds]) {
          const target = sessions.find((s) => s.id === id)
          if (!target) {
            set((state) => ({
              pendingSyncIds: removeId(state.pendingSyncIds, id),
            }))
            continue
          }
          const res = await syncSessionToSupabase(target)
          if (res.synced) {
            syncedCount++
            set((state) => ({
              pendingSyncIds: removeId(state.pendingSyncIds, id),
            }))
          } else {
            failedCount++
            lastError =
              res.code === '23505'
                ? `Mã phiên ${target.sessionCode} đã tồn tại trên máy chủ. Hãy mở phiên đó để cập nhật hoặc đổi ngày họp.`
                : res.error || 'Lỗi đồng bộ phiên lên máy chủ'
          }
        }

        set({
          lastSyncError: lastError,
          isSyncedWithCloud: failedCount === 0,
        })

        return { syncedCount, failedCount }
      },

      addSession: async (session) => {
        set((state) => ({
          sessions: upsertLocalSession(state.sessions, session),
        }))
        const res = await syncSessionToSupabase(session)
        set((state) => ({
          pendingSyncIds: res.synced
            ? removeId(state.pendingSyncIds, session.id)
            : res.code === '23505'
              ? state.pendingSyncIds
              : addId(state.pendingSyncIds, session.id),
          lastSyncError: res.synced ? null : res.error || 'Chưa đồng bộ được lên máy chủ',
          isSyncedWithCloud: res.synced ? true : state.isSyncedWithCloud,
        }))
        if (res.synced) {
          get().recordAudit(
            session.id,
            session.sessionCode,
            session.status === 'approved' ? 'approve' : 'create',
            session.hostName || null
          )
        }
        return res
      },

      updateSession: async (id, updated) => {
        let updatedSession: GiaoBanSession | undefined
        set((state) => ({
          sessions: state.sessions.map((s) => {
            if (s.id !== id) return s
            updatedSession = {
              ...s,
              ...updated,
              updatedAt: new Date().toISOString(),
            } as GiaoBanSession
            return updatedSession
          }),
        }))
        if (!updatedSession) {
          return { synced: false, error: 'Không tìm thấy phiên giao ban trên máy' }
        }
        const res = await syncSessionToSupabase(updatedSession)
        set((state) => ({
          pendingSyncIds: res.synced
            ? removeId(state.pendingSyncIds, id)
            : res.code === '23505'
              ? state.pendingSyncIds
              : addId(state.pendingSyncIds, id),
          lastSyncError: res.synced ? null : res.error || 'Chưa đồng bộ được lên máy chủ',
          isSyncedWithCloud: res.synced ? true : state.isSyncedWithCloud,
        }))
        return res
      },

      createOrMergeKSNKSession: async (base, current) => {
        const now = new Date().toISOString()
        const codeCandidates = getKSNKSessionCodeCandidates(
          current.year,
          current.weekNumber,
          current.sessionCode
        )

        if (!isSupabaseConfigured) {
          const newSession: GiaoBanKSNK = {
            ...current,
            id: `gb-ksnk-${Date.now()}`,
            createdAt: now,
            updatedAt: now,
          }
          set((state) => ({
            sessions: upsertLocalSession(state.sessions, newSession),
          }))
          get().recordAudit(
            newSession.id,
            newSession.sessionCode,
            newSession.status === 'approved' ? 'approve' : 'create',
            newSession.hostName || null
          )
          return {
            synced: true,
            session: newSession,
            mergedIntoExisting: false,
            conflicts: [],
          }
        }

        for (let attempt = 0; attempt < 2; attempt++) {
          const lookup = await lookupSessionByCodesFromSupabase(codeCandidates)

          if (lookup.status === 'error') {
            const localNew: GiaoBanKSNK = {
              ...current,
              id: `gb-ksnk-${Date.now()}`,
              createdAt: now,
              updatedAt: now,
            }
            set((state) => ({
              sessions: upsertLocalSession(state.sessions, localNew),
              pendingSyncIds: addId(state.pendingSyncIds, localNew.id),
              lastSyncError: lookup.error,
              isSyncedWithCloud: false,
            }))
            return {
              synced: false,
              error: lookup.error,
              session: localNew,
              mergedIntoExisting: false,
              conflicts: [],
            }
          }

          if (lookup.status === 'found' && isKSNKSession(lookup.session)) {
            if (lookup.session.deletedAt) {
              return {
                synced: false,
                error: `Mã phiên ${lookup.session.sessionCode} đang nằm trong Thùng rác. Vui lòng vào Thùng rác để Khôi phục hoặc Xóa vĩnh viễn trước khi tạo mới!`,
                session: {
                  ...current,
                  id: lookup.session.id,
                  createdAt: lookup.session.createdAt,
                  updatedAt: now,
                },
                mergedIntoExisting: false,
                conflicts: [],
                blockedByTrash: true,
              }
            }
            const { merged, conflicts } = mergeKSNKSessionWithConflicts(
              base,
              current,
              lookup.session
            )
            const mergedWithId: GiaoBanKSNK = {
              ...merged,
              id: lookup.session.id,
              createdAt: lookup.session.createdAt,
            }

            if (conflicts.length > 0) {
              return {
                synced: false,
                session: mergedWithId,
                mergedIntoExisting: true,
                conflicts,
                latestRemote: lookup.session,
              }
            }

            const writeRes = await syncSessionToSupabase(mergedWithId)
            set((state) => ({
              sessions: upsertLocalSession(state.sessions, mergedWithId),
              pendingSyncIds: writeRes.synced
                ? removeId(state.pendingSyncIds, mergedWithId.id)
                : addId(state.pendingSyncIds, mergedWithId.id),
              lastSyncError: writeRes.synced ? null : writeRes.error || 'Chưa đồng bộ được',
              isSyncedWithCloud: writeRes.synced,
            }))
            if (writeRes.synced) {
              get().recordAudit(
                mergedWithId.id,
                mergedWithId.sessionCode,
                mergedWithId.status === 'approved' ? 'approve' : 'update',
                mergedWithId.hostName || null
              )
            }
            return {
              synced: writeRes.synced,
              error: writeRes.error,
              session: mergedWithId,
              mergedIntoExisting: true,
              conflicts: [],
            }
          }

          const newSession: GiaoBanKSNK = {
            ...current,
            id: `gb-ksnk-${Date.now()}`,
            createdAt: now,
            updatedAt: now,
          }
          const writeRes = await syncSessionToSupabase(newSession)

          if (writeRes.code === '23505' && attempt === 0) {
            continue
          }

          set((state) => ({
            sessions: upsertLocalSession(state.sessions, newSession),
            pendingSyncIds: writeRes.synced
              ? removeId(state.pendingSyncIds, newSession.id)
              : addId(state.pendingSyncIds, newSession.id),
            lastSyncError: writeRes.synced ? null : writeRes.error || 'Chưa đồng bộ được',
            isSyncedWithCloud: writeRes.synced,
          }))
          if (writeRes.synced) {
            get().recordAudit(
              newSession.id,
              newSession.sessionCode,
              newSession.status === 'approved' ? 'approve' : 'create',
              newSession.hostName || null
            )
          }
          return {
            synced: writeRes.synced,
            error: writeRes.error,
            session: newSession,
            mergedIntoExisting: false,
            conflicts: [],
          }
        }

        const fallback: GiaoBanKSNK = {
          ...current,
          id: `gb-ksnk-${Date.now()}`,
          createdAt: now,
          updatedAt: now,
        }
        return {
          synced: false,
          error: 'Phát hiện tạo trùng phiên cùng lúc. Vui lòng thử lưu lại!',
          session: fallback,
          mergedIntoExisting: false,
          conflicts: [],
        }
      },

      saveKSNKSessionWithDiff: async (id, base, current, options = {}) => {
        let finalSession: GiaoBanKSNK = {
          ...current,
          id,
          updatedAt: new Date().toISOString(),
        }

        const auditAction: AuditAction = options.allowDowngradeApproved
          ? 'unapprove'
          : finalSession.status === 'approved'
            ? 'approve'
            : 'update'

        if (!isSupabaseConfigured) {
          set((state) => ({
            sessions: upsertLocalSession(state.sessions, finalSession),
          }))
          get().recordAudit(
            finalSession.id,
            finalSession.sessionCode,
            auditAction,
            finalSession.hostName || null
          )
          return { synced: true, session: finalSession, conflicts: [] }
        }

        const lookup = await lookupSessionByIdFromSupabase(id)
        if (lookup.status === 'error') {
          set((state) => ({
            sessions: upsertLocalSession(state.sessions, finalSession),
            pendingSyncIds: addId(state.pendingSyncIds, id),
            lastSyncError: lookup.error,
            isSyncedWithCloud: false,
          }))
          return {
            synced: false,
            error: lookup.error,
            session: finalSession,
            conflicts: [],
          }
        }

        if (lookup.status === 'found' && isKSNKSession(lookup.session)) {
          if (!options.forceOverwrite) {
            const { merged, conflicts } = mergeKSNKSessionWithConflicts(
              base,
              current,
              lookup.session,
              { allowDowngradeApproved: options.allowDowngradeApproved }
            )
            finalSession = {
              ...merged,
              id: lookup.session.id,
              createdAt: lookup.session.createdAt,
            }
            if (conflicts.length > 0) {
              return {
                synced: false,
                session: finalSession,
                conflicts,
                latestRemote: lookup.session,
              }
            }
          } else {
            finalSession = {
              ...current,
              id: lookup.session.id,
              createdAt: lookup.session.createdAt,
              updatedAt: new Date().toISOString(),
            }
          }
        }

        const writeRes = await syncSessionToSupabase(finalSession)
        set((state) => ({
          sessions: upsertLocalSession(state.sessions, finalSession),
          pendingSyncIds: writeRes.synced
            ? removeId(state.pendingSyncIds, finalSession.id)
            : writeRes.code === '23505'
              ? state.pendingSyncIds
              : addId(state.pendingSyncIds, finalSession.id),
          lastSyncError: writeRes.synced ? null : writeRes.error || 'Chưa đồng bộ được',
          isSyncedWithCloud: writeRes.synced,
        }))

        if (writeRes.synced) {
          get().recordAudit(
            finalSession.id,
            finalSession.sessionCode,
            auditAction,
            finalSession.hostName || null
          )
        }

        return {
          synced: writeRes.synced,
          error: writeRes.error,
          session: finalSession,
          conflicts: [],
        }
      },

      createOrMergeNhaSachSession: async (base, current) => {
        const now = new Date().toISOString()
        const codeCandidates = getNhaSachSessionCodeCandidates(
          current.year,
          current.month,
          current.sessionCode
        )

        if (!isSupabaseConfigured) {
          const newSession: GiaoBanNhaSach = {
            ...current,
            id: `gb-ns-${Date.now()}`,
            createdAt: now,
            updatedAt: now,
          }
          set((state) => ({
            sessions: upsertLocalSession(state.sessions, newSession),
          }))
          get().recordAudit(
            newSession.id,
            newSession.sessionCode,
            newSession.status === 'approved' ? 'approve' : 'create',
            newSession.hostName || null
          )
          return {
            synced: true,
            session: newSession,
            mergedIntoExisting: false,
            conflicts: [],
          }
        }

        for (let attempt = 0; attempt < 2; attempt++) {
          const lookup = await lookupSessionByCodesFromSupabase(codeCandidates)

          if (lookup.status === 'error') {
            const localNew: GiaoBanNhaSach = {
              ...current,
              id: `gb-ns-${Date.now()}`,
              createdAt: now,
              updatedAt: now,
            }
            set((state) => ({
              sessions: upsertLocalSession(state.sessions, localNew),
              pendingSyncIds: addId(state.pendingSyncIds, localNew.id),
              lastSyncError: lookup.error,
              isSyncedWithCloud: false,
            }))
            return {
              synced: false,
              error: lookup.error,
              session: localNew,
              mergedIntoExisting: false,
              conflicts: [],
            }
          }

          if (lookup.status === 'found' && isNhaSachSession(lookup.session)) {
            if (lookup.session.deletedAt) {
              return {
                synced: false,
                error: `Mã phiên ${lookup.session.sessionCode} đang nằm trong Thùng rác. Vui lòng vào Thùng rác để Khôi phục hoặc Xóa vĩnh viễn trước khi tạo mới!`,
                session: {
                  ...current,
                  id: lookup.session.id,
                  createdAt: lookup.session.createdAt,
                  updatedAt: now,
                },
                mergedIntoExisting: false,
                conflicts: [],
                blockedByTrash: true,
              }
            }
            const { merged, conflicts } = mergeNhaSachSessionWithConflicts(
              base,
              current,
              lookup.session
            )
            const mergedWithId: GiaoBanNhaSach = {
              ...merged,
              id: lookup.session.id,
              createdAt: lookup.session.createdAt,
            }
            if (conflicts.length > 0) {
              return {
                synced: false,
                session: mergedWithId,
                mergedIntoExisting: true,
                conflicts,
                latestRemote: lookup.session,
              }
            }
            const writeRes = await syncSessionToSupabase(mergedWithId)
            set((state) => ({
              sessions: upsertLocalSession(state.sessions, mergedWithId),
              pendingSyncIds: writeRes.synced
                ? removeId(state.pendingSyncIds, mergedWithId.id)
                : addId(state.pendingSyncIds, mergedWithId.id),
              lastSyncError: writeRes.synced ? null : writeRes.error || 'Chưa đồng bộ được',
              isSyncedWithCloud: writeRes.synced,
            }))
            if (writeRes.synced) {
              get().recordAudit(
                mergedWithId.id,
                mergedWithId.sessionCode,
                mergedWithId.status === 'approved' ? 'approve' : 'update',
                mergedWithId.hostName || null
              )
            }
            return {
              synced: writeRes.synced,
              error: writeRes.error,
              session: mergedWithId,
              mergedIntoExisting: true,
              conflicts: [],
            }
          }

          const newSession: GiaoBanNhaSach = {
            ...current,
            id: `gb-ns-${Date.now()}`,
            createdAt: now,
            updatedAt: now,
          }
          const writeRes = await syncSessionToSupabase(newSession)

          if (writeRes.code === '23505' && attempt === 0) {
            continue
          }

          set((state) => ({
            sessions: upsertLocalSession(state.sessions, newSession),
            pendingSyncIds: writeRes.synced
              ? removeId(state.pendingSyncIds, newSession.id)
              : addId(state.pendingSyncIds, newSession.id),
            lastSyncError: writeRes.synced ? null : writeRes.error || 'Chưa đồng bộ được',
            isSyncedWithCloud: writeRes.synced,
          }))
          if (writeRes.synced) {
            get().recordAudit(
              newSession.id,
              newSession.sessionCode,
              newSession.status === 'approved' ? 'approve' : 'create',
              newSession.hostName || null
            )
          }
          return {
            synced: writeRes.synced,
            error: writeRes.error,
            session: newSession,
            mergedIntoExisting: false,
            conflicts: [],
          }
        }

        const fallback: GiaoBanNhaSach = {
          ...current,
          id: `gb-ns-${Date.now()}`,
          createdAt: now,
          updatedAt: now,
        }
        return {
          synced: false,
          error: 'Phát hiện tạo trùng phiên tháng cùng lúc. Vui lòng thử lưu lại!',
          session: fallback,
          mergedIntoExisting: false,
          conflicts: [],
        }
      },

      saveNhaSachSessionWithDiff: async (id, base, current, options = {}) => {
        let finalSession: GiaoBanNhaSach = {
          ...current,
          id,
          updatedAt: new Date().toISOString(),
        }

        const auditAction: AuditAction = options.allowDowngradeApproved
          ? 'unapprove'
          : finalSession.status === 'approved'
            ? 'approve'
            : 'update'

        if (!isSupabaseConfigured) {
          set((state) => ({
            sessions: upsertLocalSession(state.sessions, finalSession),
          }))
          get().recordAudit(
            finalSession.id,
            finalSession.sessionCode,
            auditAction,
            finalSession.hostName || null
          )
          return { synced: true, session: finalSession, conflicts: [] }
        }

        const lookup = await lookupSessionByIdFromSupabase(id)
        if (lookup.status === 'error') {
          set((state) => ({
            sessions: upsertLocalSession(state.sessions, finalSession),
            pendingSyncIds: addId(state.pendingSyncIds, id),
            lastSyncError: lookup.error,
            isSyncedWithCloud: false,
          }))
          return {
            synced: false,
            error: lookup.error,
            session: finalSession,
            conflicts: [],
          }
        }

        if (lookup.status === 'found' && isNhaSachSession(lookup.session)) {
          if (!options.forceOverwrite) {
            const { merged, conflicts } = mergeNhaSachSessionWithConflicts(
              base,
              current,
              lookup.session,
              { allowDowngradeApproved: options.allowDowngradeApproved }
            )
            finalSession = {
              ...merged,
              id: lookup.session.id,
              createdAt: lookup.session.createdAt,
            }
            if (conflicts.length > 0) {
              return {
                synced: false,
                session: finalSession,
                conflicts,
                latestRemote: lookup.session,
              }
            }
          } else {
            finalSession = {
              ...current,
              id: lookup.session.id,
              createdAt: lookup.session.createdAt,
              updatedAt: new Date().toISOString(),
            }
          }
        }

        const writeRes = await syncSessionToSupabase(finalSession)
        set((state) => ({
          sessions: upsertLocalSession(state.sessions, finalSession),
          pendingSyncIds: writeRes.synced
            ? removeId(state.pendingSyncIds, finalSession.id)
            : writeRes.code === '23505'
              ? state.pendingSyncIds
              : addId(state.pendingSyncIds, finalSession.id),
          lastSyncError: writeRes.synced ? null : writeRes.error || 'Chưa đồng bộ được',
          isSyncedWithCloud: writeRes.synced,
        }))

        if (writeRes.synced) {
          get().recordAudit(
            finalSession.id,
            finalSession.sessionCode,
            auditAction,
            finalSession.hostName || null
          )
        }

        return {
          synced: writeRes.synced,
          error: writeRes.error,
          session: finalSession,
          conflicts: [],
        }
      },

      deleteSession: async (id, deletedBy) => {
        const target = get().sessions.find((s) => s.id === id)
        if (!target) {
          return { synced: false, error: 'Không tìm thấy phiên giao ban' }
        }

        const now = new Date().toISOString()
        const softDeleted: GiaoBanSession = {
          ...target,
          deletedAt: now,
          deletedBy: deletedBy || 'Lãnh đạo Khoa',
        }

        set((state) => ({
          sessions: state.sessions.filter((s) => s.id !== id),
          deletedSessions: upsertLocalSession(state.deletedSessions, softDeleted),
          pendingSyncIds: removeId(state.pendingSyncIds, id),
        }))

        const res = await softDeleteSessionOnSupabase(id, deletedBy)
        if (res.code === 'MIGRATION_MISSING') {
          set({ trashSupported: false })
        }
        get().recordAudit(id, target.sessionCode, 'soft_delete', deletedBy || 'Lãnh đạo Khoa')
        return res
      },

      restoreSession: async (id, actorName) => {
        const target = get().deletedSessions.find((s) => s.id === id)
        if (!target) {
          return { synced: false, error: 'Không tìm thấy phiên trong Thùng rác' }
        }

        const restored: GiaoBanSession = {
          ...target,
          deletedAt: null,
          deletedBy: null,
          updatedAt: new Date().toISOString(),
        }

        set((state) => ({
          deletedSessions: state.deletedSessions.filter((s) => s.id !== id),
          sessions: upsertLocalSession(state.sessions, restored),
        }))

        const res = await restoreSessionOnSupabase(id)
        get().recordAudit(id, target.sessionCode, 'restore', actorName || 'Lãnh đạo Khoa')
        return res
      },

      permanentlyDeleteSession: async (id, actorName) => {
        const target = get().deletedSessions.find((s) => s.id === id)
        set((state) => ({
          deletedSessions: state.deletedSessions.filter((s) => s.id !== id),
          sessions: state.sessions.filter((s) => s.id !== id),
          pendingSyncIds: removeId(state.pendingSyncIds, id),
        }))

        const res = await deleteSessionFromSupabase(id)
        set((state) => ({
          pendingDeleteIds: res.synced
            ? removeId(state.pendingDeleteIds, id)
            : addId(state.pendingDeleteIds, id),
          lastSyncError: res.synced ? null : res.error || 'Chưa xóa vĩnh viễn được trên máy chủ',
        }))
        if (target) {
          get().recordAudit(id, target.sessionCode, 'hard_delete', actorName || 'Lãnh đạo Khoa')
        }
        return res
      },

      signSession: async (id, signature) => {
        let signedSession: GiaoBanSession | undefined
        set((state) => ({
          sessions: state.sessions.map((s) => {
            if (s.id !== id) return s
            signedSession = {
              ...s,
              status: 'approved',
              signature,
              updatedAt: new Date().toISOString(),
            } as GiaoBanSession
            return signedSession
          }),
        }))
        if (!signedSession) {
          return { synced: false, error: 'Không tìm thấy phiên giao ban' }
        }
        const res = await syncSessionToSupabase(signedSession)
        set((state) => ({
          pendingSyncIds: res.synced
            ? removeId(state.pendingSyncIds, id)
            : addId(state.pendingSyncIds, id),
          lastSyncError: res.synced ? null : res.error || 'Chưa đồng bộ được chữ ký',
        }))
        if (res.synced) {
          get().recordAudit(
            signedSession.id,
            signedSession.sessionCode,
            'approve',
            signature.signedBy,
            signature.roleTitle
          )
        }
        return res
      },

      addPresetSignature: (preset) => {
        set((state) => ({
          presetSignatures: [...state.presetSignatures, preset],
        }))
        void upsertPresetSignatureToSupabase(preset)
      },

      removePresetSignature: (id) => {
        set((state) => ({
          presetSignatures: state.presetSignatures.filter((p) => p.id !== id),
        }))
        void deletePresetSignatureFromSupabase(id)
      },

      getSessionById: (id) => {
        return get().sessions.find((s) => s.id === id)
      },
    }),
    {
      name: 'bvtb_giao_ban_store_v6',
      partialize: (state) => ({
        sessions: state.sessions.map(stripPresetSignatureForStorage),
        deletedSessions: state.deletedSessions.map(stripPresetSignatureForStorage),
        auditLogs: state.auditLogs.slice(0, MAX_LOCAL_AUDIT_LOGS),
        presetSignatures: state.presetSignatures,
        pendingSyncIds: state.pendingSyncIds,
        pendingDeleteIds: state.pendingDeleteIds,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return
        const presets = state.presetSignatures || DEFAULT_PRESET_SIGNATURES
        state.sessions = state.sessions.map((s) => hydratePresetSignature(s, presets))
        state.deletedSessions = (state.deletedSessions || []).map((s) =>
          hydratePresetSignature(s, presets)
        )
      },
    }
  )
)
