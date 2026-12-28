import { describe, expect, it } from 'vitest'
import { type GiaoBanKSNK, type GiaoBanNhaSach } from '../types'
import {
  mergeKSNKSessionWithConflicts,
  mergeNhaSachSessionWithConflicts,
  mergeRankingListB,
} from './merge-session'

const BASE_KSNK: GiaoBanKSNK = {
  id: 'gb-1',
  type: 'ksnk',
  sessionCode: 'GB-KSNK-2026-W52',
  weekNumber: 52,
  year: 2026,
  meetingDate: '2026-12-28',
  hostName: '',
  attendeesCount: 0,
  absentCount: 0,
  status: 'draft',
  toGiamSat: {
    veSinhTayCacKhoa: { total: 100, reached: 90, rate: 90 },
    caNKBV: 1,
    tongDonVeSinhKhoa: 2,
    khuKhuanCacKhoa: 5,
    veSinhTayGMHSQuaCamera: { total: 20, reached: 18, rate: 90 },
    tamTruocPhauThuat: 10,
    veSinhPhongMo: { total: 10, reached: 10, rate: 100 },
  },
  toKhuKhuan: {
    noiSoi: 20,
    khongChiuNhiet: 10,
    chiuNhietDoVai: 50,
    chiuNhietDoSắt: 60,
    mucDoCao: 15,
  },
  toDoVai: {
    javenLit: 100,
    giayPhatRa: 200,
  },
  toChatThai: {
    chatThaiSinhHoat: { chuyen: 5, kg: 500 },
    chatThaiNguyHai: { chuyen: 3, kg: 100 },
    nhaVeSinhTac: { tongSo: 2, daXuLy: 2 },
  },
  nhanXet: '',
  createdAt: '2026-12-28T00:00:00.000Z',
  updatedAt: '2026-12-28T00:00:00.000Z',
}

const BASE_NHA_SACH: GiaoBanNhaSach = {
  id: 'ns-1',
  type: 'nha_sach',
  sessionCode: 'GB-NS-2026-M12',
  month: 12,
  year: 2026,
  meetingDate: '2026-12-28',
  hostName: '',
  attendeesCount: 0,
  absentCount: 0,
  status: 'draft',
  rankingListB: [
    { id: 'r1', fullName: 'Nguyễn A', score: 75, rank: 'B', reason: 'Đi muộn' },
  ],
  createdAt: '2026-12-28T00:00:00.000Z',
  updatedAt: '2026-12-28T00:00:00.000Z',
}

describe('mergeKSNKSessionWithConflicts', () => {
  it('merges disjoint edits from two devices without conflicts and recalculates rate', () => {
    const local: GiaoBanKSNK = {
      ...BASE_KSNK,
      toGiamSat: {
        ...BASE_KSNK.toGiamSat,
        veSinhTayCacKhoa: { total: 100, reached: 95, rate: 95 },
      },
    }
    const remote: GiaoBanKSNK = {
      ...BASE_KSNK,
      toDoVai: { ...BASE_KSNK.toDoVai, javenLit: 130 },
    }

    const { merged, conflicts } = mergeKSNKSessionWithConflicts(BASE_KSNK, local, remote)
    expect(conflicts).toHaveLength(0)
    expect(merged.toGiamSat.veSinhTayCacKhoa.reached).toBe(95)
    expect(merged.toGiamSat.veSinhTayCacKhoa.rate).toBe(95)
    expect(merged.toDoVai.javenLit).toBe(130)
  })

  it('reports conflict when both devices edit the same field differently', () => {
    const local: GiaoBanKSNK = {
      ...BASE_KSNK,
      toGiamSat: { ...BASE_KSNK.toGiamSat, caNKBV: 3 },
    }
    const remote: GiaoBanKSNK = {
      ...BASE_KSNK,
      toGiamSat: { ...BASE_KSNK.toGiamSat, caNKBV: 5 },
    }

    const { conflicts } = mergeKSNKSessionWithConflicts(BASE_KSNK, local, remote)
    expect(conflicts).toHaveLength(1)
    expect(conflicts[0].path).toBe('toGiamSat.caNKBV')
    expect(conflicts[0].localValue).toBe(3)
    expect(conflicts[0].remoteValue).toBe(5)
  })

  it('prevents an old draft tab from downgrading an approved remote session', () => {
    const remote: GiaoBanKSNK = {
      ...BASE_KSNK,
      status: 'approved',
      hostName: 'ThS.BS. Phan Thị Mùi',
      signature: {
        signedBy: 'ThS.BS. Phan Thị Mùi',
        roleTitle: 'Trưởng Khoa',
        signedAt: '2026-12-28T02:00:00.000Z',
        signatureDataUrl: 'data:image/png;base64,AAA',
        signatureType: 'preset',
      },
    }
    const local: GiaoBanKSNK = { ...BASE_KSNK, status: 'draft' }

    const { merged } = mergeKSNKSessionWithConflicts(BASE_KSNK, local, remote)
    expect(merged.status).toBe('approved')
    expect(merged.signature?.signedBy).toBe('ThS.BS. Phan Thị Mùi')

    const reopened = mergeKSNKSessionWithConflicts(BASE_KSNK, local, remote, {
      allowDowngradeApproved: true,
    })
    expect(reopened.merged.status).toBe('draft')
  })
})

describe('mergeRankingListB & mergeNhaSachSessionWithConflicts', () => {
  it('keeps rows added on both sides simultaneously', () => {
    const local = [
      ...BASE_NHA_SACH.rankingListB,
      { id: 'r2', fullName: 'Trần B', score: 72, rank: 'B' as const, reason: 'Thiếu biển báo' },
    ]
    const remote = [
      ...BASE_NHA_SACH.rankingListB,
      { id: 'r3', fullName: 'Lê C', score: 70, rank: 'B' as const, reason: 'Quên dụng cụ' },
    ]

    const { merged, conflicts } = mergeRankingListB(BASE_NHA_SACH.rankingListB, local, remote)
    expect(conflicts).toHaveLength(0)
    expect(merged.map((x) => x.id).sort()).toEqual(['r1', 'r2', 'r3'])
  })

  it('reports conflict when one side deletes a row edited by the other side', () => {
    const local = BASE_NHA_SACH.rankingListB.map((r) => ({ ...r, score: 68 }))
    const remote: GiaoBanNhaSach['rankingListB'] = []

    const { conflicts } = mergeRankingListB(BASE_NHA_SACH.rankingListB, local, remote)
    expect(conflicts).toHaveLength(1)
    expect(conflicts[0].remoteValue).toBe('(Đã xóa)')
  })

  it('merges Nha Sach scalar fields and rankingListB together', () => {
    const local: GiaoBanNhaSach = {
      ...BASE_NHA_SACH,
      otherIssues: 'Ghi chú local',
    }
    const remote: GiaoBanNhaSach = {
      ...BASE_NHA_SACH,
      nhanXet: 'Nhận xét remote',
      rankingListB: [
        ...BASE_NHA_SACH.rankingListB,
        { id: 'r-new', fullName: 'Phạm D', score: 71, rank: 'B', reason: 'Bỏ trực' },
      ],
    }

    const { merged, conflicts } = mergeNhaSachSessionWithConflicts(BASE_NHA_SACH, local, remote)
    expect(conflicts).toHaveLength(0)
    expect(merged.otherIssues).toBe('Ghi chú local')
    expect(merged.nhanXet).toBe('Nhận xét remote')
    expect(merged.rankingListB).toHaveLength(2)
  })
})
