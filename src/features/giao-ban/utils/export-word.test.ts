import { describe, expect, it } from 'vitest'
import { type GiaoBanKSNK, type GiaoBanNhaSach } from '../types'
import {
  buildKSNKWordHtml,
  buildNhaSachWordHtml,
  escapeHtml,
  HOSPITAL_NAME,
  HOSPITAL_PARENT_ORG,
  sanitizeSignatureUrl,
} from './export-word'

const DRAFT_KSNK: GiaoBanKSNK = {
  id: 'ksnk-draft',
  type: 'ksnk',
  sessionCode: 'GB-KSNK-2027-W01',
  weekNumber: 1,
  year: 2027,
  meetingDate: '2027-01-04',
  hostName: '',
  attendeesCount: 15,
  absentCount: 1,
  absentNames: '<script>alert("xss")</script> & A',
  status: 'draft',
  toGiamSat: {
    veSinhTayCacKhoa: { total: 10, reached: 9, rate: 90 },
    caNKBV: 0,
    tongDonVeSinhKhoa: 1,
    khuKhuanCacKhoa: 2,
    veSinhTayGMHSQuaCamera: { total: 10, reached: 10, rate: 100 },
    tamTruocPhauThuat: 5,
    veSinhPhongMo: { total: 5, reached: 5, rate: 100 },
    otherIssues: 'Ghi chú <img src=x onerror=alert(1)>',
  },
  toKhuKhuan: {
    noiSoi: 1,
    khongChiuNhiet: 1,
    chiuNhietDoVai: 1,
    chiuNhietDoSắt: 1,
    mucDoCao: 1,
  },
  toDoVai: { javenLit: 10, giayPhatRa: 20 },
  toChatThai: {
    chatThaiSinhHoat: { chuyen: 1, kg: 100 },
    chatThaiNguyHai: { chuyen: 1, kg: 50 },
    nhaVeSinhTac: { tongSo: 1, daXuLy: 1 },
  },
  nhanXet: '<b>Thử nghiệm</b> & "trích dẫn"',
  createdAt: '2027-01-04T00:00:00.000Z',
  updatedAt: '2027-01-04T00:00:00.000Z',
}

const DRAFT_NHA_SACH: GiaoBanNhaSach = {
  id: 'ns-draft',
  type: 'nha_sach',
  sessionCode: 'GB-NS-2027-M01',
  month: 1,
  year: 2027,
  meetingDate: '2027-01-29',
  hostName: '',
  attendeesCount: 20,
  absentCount: 0,
  status: 'draft',
  rankingListB: [
    {
      id: 'rb-1',
      fullName: 'Trần Văn <B>',
      score: 72,
      rank: 'B',
      reason: 'Lỗi & "thiếu biển"',
    },
  ],
  createdAt: '2027-01-29T00:00:00.000Z',
  updatedAt: '2027-01-29T00:00:00.000Z',
}

describe('export-word', () => {
  it('escapes HTML special characters safely', () => {
    expect(escapeHtml(`<script>"a"&'b'</script>`)).toBe(
      '&lt;script&gt;&quot;a&quot;&amp;&#39;b&#39;&lt;/script&gt;'
    )
  })

  it('rejects javascript or invalid signature URLs', () => {
    expect(sanitizeSignatureUrl('javascript:alert(1)')).toBe('')
    expect(sanitizeSignatureUrl('data:text/html;base64,AAAA')).toBe('')
    expect(sanitizeSignatureUrl('data:image/png;base64,iVBORw0KGgo=')).toBe(
      'data:image/png;base64,iVBORw0KGgo='
    )
  })

  it('uses official Nghe An headers, escapes content, and avoids fake leader fallback on KSNK draft', () => {
    const html = buildKSNKWordHtml(DRAFT_KSNK)
    expect(html).toContain(HOSPITAL_PARENT_ORG)
    expect(html).toContain(HOSPITAL_NAME)
    expect(html).toContain('BẢN NHÁP — CHƯA PHÊ DUYỆT')
    expect(html).toContain('(Chưa chọn người chủ trì)')
    expect(html).toContain('(Chưa ký duyệt)')
    expect(html).not.toContain('ThS.BS. Phan Thị Mùi')
    expect(html).not.toContain('<script>')
    expect(html).toContain('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; A')
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;')
    expect(html).toContain('&lt;b&gt;Thử nghiệm&lt;/b&gt; &amp; &quot;trích dẫn&quot;')
  })

  it('uses official Nghe An headers and escapes Rank B fields on Nha Sach draft', () => {
    const html = buildNhaSachWordHtml(DRAFT_NHA_SACH)
    expect(html).toContain(HOSPITAL_PARENT_ORG)
    expect(html).toContain(HOSPITAL_NAME)
    expect(html).toContain('BẢN NHÁP — CHƯA PHÊ DUYỆT')
    expect(html).not.toContain('ThS.BS. Phan Thị Mùi')
    expect(html).toContain('Trần Văn &lt;B&gt;')
    expect(html).toContain('Lỗi &amp; &quot;thiếu biển&quot;')
  })
})
