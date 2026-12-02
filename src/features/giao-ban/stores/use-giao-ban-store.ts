import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  fetchSessionsFromSupabase,
  fetchSessionByIdFromSupabase,
  fetchSessionByCodeFromSupabase,
  syncSessionToSupabase,
  deleteSessionFromSupabase,
  isSupabaseConfigured,
} from '@/lib/supabase'
import { mergeKSNKSession } from '../utils/merge-session'
import {
  type GiaoBanSession,
  type GiaoBanKSNK,
  type GiaoBanNhaSach,
  type LeaderPresetSignature,
  type SignatureData,
  isKSNKSession,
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

interface GiaoBanState {
  sessions: GiaoBanSession[]
  presetSignatures: LeaderPresetSignature[]
  isLoading: boolean
  isSyncedWithCloud: boolean

  fetchSessions: () => Promise<void>
  addSession: (session: GiaoBanSession) => void
  updateSession: (id: string, updated: Partial<GiaoBanSession>) => void
  createOrMergeKSNKSession: (
    base: GiaoBanKSNK,
    current: GiaoBanKSNK
  ) => Promise<{ synced: boolean; session: GiaoBanKSNK; mergedIntoExisting: boolean }>
  saveKSNKSessionWithDiff: (
    id: string,
    base: GiaoBanKSNK,
    current: GiaoBanKSNK
  ) => Promise<{ synced: boolean; session: GiaoBanKSNK }>
  deleteSession: (id: string) => void
  signSession: (id: string, signature: SignatureData) => void

  addPresetSignature: (preset: LeaderPresetSignature) => void
  removePresetSignature: (id: string) => void

  getSessionById: (id: string) => GiaoBanSession | undefined
}

export const useGiaoBanStore = create<GiaoBanState>()(
  persist(
    (set, get) => ({
      sessions: isSupabaseConfigured ? [] : [SAMPLE_SESSION_W46, SAMPLE_SESSION_W45, SAMPLE_SESSION_NHA_SACH],
      presetSignatures: DEFAULT_PRESET_SIGNATURES,
      isLoading: false,
      isSyncedWithCloud: false,

      fetchSessions: async () => {
        if (!isSupabaseConfigured) return
        set({ isLoading: true })
        const remoteSessions = await fetchSessionsFromSupabase()
        if (remoteSessions !== null) {
          set({
            sessions: remoteSessions,
            isLoading: false,
            isSyncedWithCloud: true,
          })
        } else {
          set({ isLoading: false })
        }
      },

      addSession: (session) => {
        set((state) => ({
          sessions: [session, ...state.sessions],
        }))
        void syncSessionToSupabase(session)
      },

      updateSession: (id, updated) => {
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
        if (updatedSession) {
          void syncSessionToSupabase(updatedSession)
        }
      },

      createOrMergeKSNKSession: async (base, current) => {
        if (isSupabaseConfigured) {
          const existing = await fetchSessionByCodeFromSupabase(current.sessionCode)
          if (existing && isKSNKSession(existing)) {
            const merged: GiaoBanKSNK = {
              ...mergeKSNKSession(base, current, existing),
              id: existing.id,
              createdAt: existing.createdAt,
            }
            set((state) => {
              const hasLocal = state.sessions.some((s) => s.id === merged.id)
              return {
                sessions: hasLocal
                  ? state.sessions.map((s) => (s.id === merged.id ? merged : s))
                  : [merged, ...state.sessions],
              }
            })
            const synced = await syncSessionToSupabase(merged)
            return { synced, session: merged, mergedIntoExisting: true }
          }
        }

        const newSession: GiaoBanKSNK = {
          ...current,
          id: `gb-ksnk-${Date.now()}`,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
        set((state) => ({
          sessions: [newSession, ...state.sessions],
        }))
        const synced = isSupabaseConfigured ? await syncSessionToSupabase(newSession) : true
        return { synced, session: newSession, mergedIntoExisting: false }
      },

      saveKSNKSessionWithDiff: async (id, base, current) => {
        let finalSession: GiaoBanKSNK = {
          ...current,
          id,
          updatedAt: new Date().toISOString(),
        }

        if (isSupabaseConfigured) {
          const latest = await fetchSessionByIdFromSupabase(id)
          if (latest && isKSNKSession(latest)) {
            finalSession = {
              ...mergeKSNKSession(base, current, latest),
              id: latest.id,
              createdAt: latest.createdAt,
            }
          }
        }

        set((state) => ({
          sessions: state.sessions.map((s) => (s.id === id ? finalSession : s)),
        }))

        const synced = isSupabaseConfigured ? await syncSessionToSupabase(finalSession) : true
        return { synced, session: finalSession }
      },

      deleteSession: (id) => {
        set((state) => ({
          sessions: state.sessions.filter((s) => s.id !== id),
        }))
        void deleteSessionFromSupabase(id)
      },

      signSession: (id, signature) => {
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
        if (signedSession) {
          void syncSessionToSupabase(signedSession)
        }
      },

      addPresetSignature: (preset) => {
        set((state) => ({
          presetSignatures: [...state.presetSignatures, preset],
        }))
      },

      removePresetSignature: (id) => {
        set((state) => ({
          presetSignatures: state.presetSignatures.filter((p) => p.id !== id),
        }))
      },

      getSessionById: (id) => {
        return get().sessions.find((s) => s.id === id)
      },
    }),
    {
      name: 'bvtb_giao_ban_store_v6',
    }
  )
)
