export type GiaoBanType = 'ksnk' | 'nha_sach'

export type GiaoBanStatus = 'draft' | 'pending_approval' | 'approved'

export interface SignatureData {
  signedBy: string
  roleTitle: string // e.g. "Trưởng Khoa" | "Phó Trưởng Khoa"
  signedAt: string // ISO date string
  signatureDataUrl: string // base64 / data URL
  signatureType: 'draw' | 'upload' | 'preset'
}

export interface LeaderPresetSignature {
  id: string
  name: string
  roleTitle: string
  signatureDataUrl: string
}

// 1. Tổ Giám sát
export interface ToGiamSatData {
  veSinhTayCacKhoa: {
    total: number
    reached: number
    rate: number // %
  }
  caNKBV: number
  tongDonVeSinhKhoa: number
  khuKhuanCacKhoa: number
  veSinhTayGMHSQuaCamera: {
    total: number
    reached: number
    rate: number // %
  }
  tamTruocPhauThuat: number
  veSinhPhongMo: {
    total: number
    reached: number
    rate: number // %
  }
  otherIssues?: string // Các vấn đề khác trong tuần của tổ
}

// 2. Tổ Khử khuẩn – tiệt khuẩn
export interface ToKhuKhuanData {
  noiSoi: number
  khongChiuNhiet: number
  chiuNhietDoVai: number
  chiuNhietDoSắt: number
  mucDoCao: number
  otherIssues?: string // Các vấn đề khác trong tuần của tổ
}

// 3. Tổ Đồ vải
export interface ToDoVaiData {
  javenLit: number
  giayPhatRa: number
  tienGiatDichVu?: number // Đã bỏ khỏi form, giữ optional để tương thích dữ liệu cũ
  otherIssues?: string // Các vấn đề khác trong tuần của tổ
}

// 4. Tổ Xử lý chất thải
export interface ToXuLyChatThaiData {
  chatThaiSinhHoat: {
    chuyen: number
    kg: number
  }
  chatThaiNguyHai: {
    chuyen: number
    kg: number
  }
  nhaVeSinhTac: {
    tongSo: number
    daXuLy: number
  }
  otherIssues?: string // Các vấn đề khác trong tuần của tổ
}

// Giao ban Khoa KSNK hàng tuần
export interface GiaoBanKSNK {
  id: string
  type: 'ksnk'
  sessionCode: string // e.g. "GB-KSNK-2026-W46"
  weekNumber: number
  year: number
  meetingDate: string // YYYY-MM-DD
  hostName: string // Người chủ trì (ThS.BS. Phan Thị Mùi / KS. Nguyễn Nhật Hoàng / ĐD. Nguyễn Thị Phương Thảo)
  secretaryName?: string // Thư ký cuộc họp (tùy chọn)
  attendeesCount: number // Số thành viên tham gia
  absentCount: number // Số vắng
  absentNames?: string // Danh sách vắng (nếu có)
  status: GiaoBanStatus

  // Dữ liệu các tổ
  toGiamSat: ToGiamSatData
  toKhuKhuan: ToKhuKhuanData
  toDoVai: ToDoVaiData
  toChatThai: ToXuLyChatThaiData

  // Nhận xét chung của phiên họp
  nhanXet?: string // Ô nhận xét, chỉ đạo chung
  issues?: string // Cũ: giữ tương thích
  proposals?: string // Cũ: giữ tương thích

  // Chữ ký lãnh đạo
  signature?: SignatureData

  // Quản lý phiên bản và xóa mềm (Thùng rác)
  version?: number
  updatedBy?: string
  deletedAt?: string | null
  deletedBy?: string | null

  createdAt: string
  updatedAt: string
}

// Xếp loại cá nhân B (Tổ nhà sạch)
export interface RankBItem {
  id: string
  fullName: string
  score: number
  rank: 'B'
  reason: string // Lý do nhiều lỗi nhất trong tuần/tháng
}

// Giao ban Tổ Nhà sạch hàng tháng
export interface GiaoBanNhaSach {
  id: string
  type: 'nha_sach'
  sessionCode: string // e.g. "GB-NS-2026-M11"
  month: number
  year: number
  meetingDate: string
  hostName: string
  secretaryName?: string
  attendeesCount: number
  absentCount: number
  absentNames?: string
  status: GiaoBanStatus

  otherIssues?: string // Các vấn đề khác trong tháng của tổ
  nhanXet?: string // Ô nhận xét, chỉ đạo chung
  issues?: string // Cũ: giữ tương thích
  proposals?: string // Cũ: giữ tương thích
  rankingListB: RankBItem[] // Danh sách xếp loại B

  signature?: SignatureData
  version?: number
  updatedBy?: string
  deletedAt?: string | null
  deletedBy?: string | null
  createdAt: string
  updatedAt: string
}

export type AuditAction =
  | 'create'
  | 'update'
  | 'approve'
  | 'unapprove'
  | 'soft_delete'
  | 'restore'
  | 'hard_delete'

export interface SessionAuditLog {
  id: string
  sessionId: string
  sessionCode: string
  action: AuditAction
  actorName?: string | null
  actorRole?: string | null
  changedFields?: Record<string, unknown>
  createdAt: string
}

export type GiaoBanSession = GiaoBanKSNK | GiaoBanNhaSach

export function isKSNKSession(session: GiaoBanSession): session is GiaoBanKSNK {
  return session.type === 'ksnk'
}

export function isNhaSachSession(session: GiaoBanSession): session is GiaoBanNhaSach {
  return session.type === 'nha_sach'
}
