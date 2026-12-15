import { describe, expect, it } from 'vitest'
import type { SpendRecord } from '@/models/types'
import { anchorOf, dataUntil, defaultMonth, monthOptions } from '@/views/analysisPeriod'

const TODAY = '2026-12-15'

function rec(date: string): SpendRecord {
  return {
    id: date,
    date,
    merchant: '店',
    amount: 100,
    items: [],
    categoryId: 'food',
    categorySource: 'rule',
    classifyConfidence: 1,
    recognizeConfidence: null,
    status: 'confirmed',
    pendingReasons: [],
    invoiceNumber: null,
    invoicePeriod: null,
    invoiceKey: null,
    invoiceRandomCode: null,
    sourceType: 'carrier',
    photoId: null,
    rawRecognition: null,
    note: '',
    createdAt: 0,
    updatedAt: 0,
  }
}

describe('monthOptions', () => {
  it('有紀錄的月份加上當月，新到舊', () => {
    const records = [rec('2026-09-03'), rec('2026-11-30'), rec('2026-10-01'), rec('2026-11-02')]
    expect(monthOptions(records, TODAY)).toEqual(['2026-12', '2026-11', '2026-10', '2026-09'])
  })

  it('沒有紀錄時只有當月', () => {
    expect(monthOptions([], TODAY)).toEqual(['2026-12'])
  })

  it('未來日期不進選項', () => {
    expect(monthOptions([rec('2027-02-01'), rec('2026-11-30')], TODAY)).toEqual(['2026-12', '2026-11'])
  })

  it('只有未來日期時只有當月', () => {
    expect(monthOptions([rec('2027-02-01'), rec('2026-12-20')], TODAY)).toEqual(['2026-12'])
  })

  it('跨年排序', () => {
    expect(monthOptions([rec('2025-12-31')], '2026-01-05')).toEqual(['2026-01', '2025-12'])
  })
})

describe('defaultMonth', () => {
  it('最後一筆紀錄所在的月份', () => {
    expect(defaultMonth([rec('2026-09-03'), rec('2026-11-30'), rec('2026-10-01')], TODAY)).toBe('2026-11')
  })

  it('預設是過去月份時，當月仍在選項裡', () => {
    const records = [rec('2026-11-30')]
    expect(defaultMonth(records, TODAY)).toBe('2026-11')
    expect(monthOptions(records, TODAY)).toContain('2026-12')
  })

  it('最後一筆在當月時是當月', () => {
    expect(defaultMonth([rec('2026-11-30'), rec('2026-12-15')], TODAY)).toBe('2026-12')
  })

  it('沒有紀錄時是當月', () => {
    expect(defaultMonth([], TODAY)).toBe('2026-12')
  })

  it('只有未來日期時是當月', () => {
    expect(defaultMonth([rec('2027-02-01'), rec('2026-12-20')], TODAY)).toBe('2026-12')
  })

  it('未來日期不會把預設拉走', () => {
    expect(defaultMonth([rec('2027-02-01'), rec('2026-10-05')], TODAY)).toBe('2026-10')
  })
})

describe('anchorOf', () => {
  it('當月是今天', () => {
    expect(anchorOf('2026-12', TODAY)).toBe(TODAY)
  })

  it('過去月份是月底', () => {
    expect(anchorOf('2026-11', TODAY)).toBe('2026-11-30')
    expect(anchorOf('2026-10', TODAY)).toBe('2026-10-31')
  })

  it('二月與閏年二月', () => {
    expect(anchorOf('2026-02', TODAY)).toBe('2026-02-28')
    expect(anchorOf('2028-02', '2028-12-01')).toBe('2028-02-29')
  })
})

describe('dataUntil', () => {
  it('只看基準日以前', () => {
    const records = [rec('2026-10-31'), rec('2026-11-30'), rec('2026-10-05')]
    expect(dataUntil(records, '2026-10-31')).toBe('2026-10-31')
    expect(dataUntil(records, '2026-10-30')).toBe('2026-10-05')
  })

  it('基準日以前沒有紀錄時是 null', () => {
    expect(dataUntil([rec('2026-11-30')], '2026-10-31')).toBeNull()
    expect(dataUntil([], TODAY)).toBeNull()
  })
})
