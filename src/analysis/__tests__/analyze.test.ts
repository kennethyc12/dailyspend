import { describe, expect, it } from 'vitest'
import type { Category, RecordItem, Settings, SpendRecord } from '@/models/types'
import { defaultCategories, defaultSettings } from '@/storage/defaults'
import { analyze } from '../analyze'
import { addDays, daysInMonth, monthsBetweenKeys, shiftMonthKey } from '../dates'

const TODAY = '2026-10-20'
const CATEGORIES: Category[] = defaultCategories(0)
const T: Settings['thresholds'] = defaultSettings(0).thresholds

let seq = 0
function rec(over: Partial<SpendRecord> = {}): SpendRecord {
  seq += 1
  return {
    id: `r${seq}`,
    date: TODAY,
    merchant: '全家',
    amount: 55,
    items: [],
    categoryId: 'drink',
    categorySource: 'rule',
    classifyConfidence: 0.95,
    recognizeConfidence: null,
    status: 'confirmed',
    pendingReasons: [],
    invoiceNumber: null,
    invoicePeriod: null,
    invoiceKey: null,
    invoiceRandomCode: null,
    sourceType: 'manual',
    photoId: null,
    rawRecognition: null,
    note: '',
    createdAt: 0,
    updatedAt: 0,
    ...over,
  }
}

function item(name: string) {
  return { name, qty: 1, unitPrice: null, amount: null, categoryId: null }
}

function priced(name: string, amount: number): RecordItem {
  return { name, qty: 1, unitPrice: null, amount, categoryId: null }
}

/** 填滿冷啟動門檻用的背景雜訊，金額大到不會被小額規則撿走。 */
function filler(n: number, from = TODAY): SpendRecord[] {
  return Array.from({ length: n }, (_, i) =>
    rec({ date: addDays(from, -i), amount: 5000, categoryId: 'home', merchant: `雜${i}` }),
  )
}

function run(records: SpendRecord[], today = TODAY, thresholds = T) {
  return analyze(records, CATEGORIES, thresholds, today, 0)
}

describe('日期工具', () => {
  it('月份位移與距離', () => {
    expect(shiftMonthKey('2026-01', -1)).toBe('2025-12')
    expect(shiftMonthKey('2026-12', 1)).toBe('2027-01')
    expect(monthsBetweenKeys('2026-08', '2026-10')).toBe(2)
  })

  it('閏年二月', () => {
    expect(daysInMonth(2024, 2)).toBe(29)
    expect(daysInMonth(2026, 2)).toBe(28)
  })
})

describe('高頻小額', () => {
  it('達到次數門檻就命中，並換算成每月等值金額', () => {
    const drinks = Array.from({ length: 8 }, (_, i) =>
      rec({ date: addDays(TODAY, -i), amount: 60, categoryId: 'drink' }),
    )
    const r = run([...drinks, ...filler(5)])
    const f = r.findings.find((x) => x.kind === 'smallFrequent')!

    expect(f.title).toContain('飲料')
    expect(f.title).toContain('8 筆')
    // 480 元 / 30 天 * 30 = 480
    expect(f.monthlyEquivalent).toBe(480)
    expect(f.evidence.recordIds).toHaveLength(8)
  })

  it('單筆超過金額上限的不算', () => {
    const big = Array.from({ length: 8 }, (_, i) =>
      rec({ date: addDays(TODAY, -i), amount: 500, categoryId: 'drink' }),
    )
    expect(run([...big, ...filler(5)]).findings.some((f) => f.kind === 'smallFrequent')).toBe(false)
  })

  it('視窗外的不算', () => {
    const old = Array.from({ length: 8 }, (_, i) =>
      rec({ date: addDays(TODAY, -40 - i), amount: 60, categoryId: 'drink' }),
    )
    expect(run([...old, ...filler(12)]).findings.some((f) => f.kind === 'smallFrequent')).toBe(false)
  })
})

describe('訂閱偵測（§8.2）', () => {
  function monthly(merchant: string, amounts: number[], countPerMonth = 1): SpendRecord[] {
    // amounts[0] 是最近的月份，往前推。
    return amounts.flatMap((amount, i) =>
      Array.from({ length: countPerMonth }, (_, k) =>
        rec({
          merchant,
          amount: Math.round(amount / countPerMonth),
          date: `2026-${String(10 - i).padStart(2, '0')}-${String(5 + k).padStart(2, '0')}`,
          categoryId: 'subscription',
        }),
      ),
    )
  }

  it('連續三個月、每月一次、金額穩定 → 命中', () => {
    const r = run([...monthly('Netflix', [390, 390, 390]), ...filler(2, '2026-07-01')])
    const f = r.findings.find((x) => x.kind === 'subscription')!

    expect(f.title).toContain('Netflix')
    expect(f.title).not.toContain(' · ')
    expect(f.evidence.itemNames).toBeUndefined()
    expect(f.monthlyEquivalent).toBe(390)
    expect(f.evidence.recordIds.length).toBeGreaterThan(0)
  })

  it('每天都去的早餐店被次數上限擋掉，不會誤判成訂閱', () => {
    const r = run([...monthly('早餐店', [1950, 1950, 1950], 15), ...filler(2, '2026-07-01')])
    expect(r.findings.some((f) => f.kind === 'subscription')).toBe(false)
  })

  it('金額變異太大 → 不算固定支出', () => {
    const r = run([...monthly('水電', [900, 400, 1500]), ...filler(2, '2026-07-01')])
    expect(r.findings.some((f) => f.kind === 'subscription')).toBe(false)
  })

  it('中斷過的月份不算連續', () => {
    const broken = [
      rec({ merchant: 'Gym', amount: 800, date: '2026-10-05' }),
      rec({ merchant: 'Gym', amount: 800, date: '2026-09-05' }),
      rec({ merchant: 'Gym', amount: 800, date: '2026-07-05' }),
    ]
    expect(run([...broken, ...filler(2, '2026-06-01')]).findings.some((f) => f.kind === 'subscription')).toBe(
      false,
    )
  })

  it('本月還沒扣款時仍抓得到（區段延伸到上月即可）', () => {
    const upTo9 = [
      rec({ merchant: 'Spotify', amount: 149, date: '2026-09-03' }),
      rec({ merchant: 'Spotify', amount: 149, date: '2026-08-03' }),
      rec({ merchant: 'Spotify', amount: 149, date: '2026-07-03' }),
    ]
    const r = run([...upTo9, ...filler(2, '2026-06-01')])
    expect(r.findings.some((f) => f.kind === 'subscription')).toBe(true)
  })

  it('早就停掉的訂閱不再出現', () => {
    const stopped = [
      rec({ merchant: 'OldSub', amount: 200, date: '2026-05-03' }),
      rec({ merchant: 'OldSub', amount: 200, date: '2026-04-03' }),
      rec({ merchant: 'OldSub', amount: 200, date: '2026-03-03' }),
    ]
    expect(run([...stopped, ...filler(2, '2026-02-01')]).findings.some((f) => f.kind === 'subscription')).toBe(
      false,
    )
  })

  it('大小寫不同視為同一家店', () => {
    const mixed = [
      rec({ merchant: 'netflix', amount: 390, date: '2026-10-05' }),
      rec({ merchant: 'Netflix', amount: 390, date: '2026-09-05' }),
      rec({ merchant: 'NETFLIX', amount: 390, date: '2026-08-05' }),
    ]
    expect(run([...mixed, ...filler(2, '2026-07-01')]).findings.some((f) => f.kind === 'subscription')).toBe(
      true,
    )
  })

  describe('依品項拆開（A3）', () => {
    const BG = filler(2, '2026-06-01')
    const cloud = (date: string, items: RecordItem[] = [priced('雲端空間', 300)], amount = 300, merchant = '雲端商店') =>
      rec({ merchant, date, amount, items, categoryId: 'subscription' })
    const oneOff = (date: string, merchant = '雲端商店') =>
      rec({ merchant, date, amount: 1990, items: [priced('一次性內購', 1990)], categoryId: 'subscription' })
    const subs = (records: SpendRecord[], thresholds = T) =>
      run([...records, ...BG], TODAY, thresholds).findings.filter((f) => f.kind === 'subscription')

    it('店家月總額被一次性內購打亂時，每月固定的那筆仍抓得到', () => {
      const months = ['2026-07-05', '2026-08-05', '2026-09-05', '2026-10-05'].map((d) => cloud(d))
      const found = subs([...months, oneOff('2026-08-15')])

      expect(found).toHaveLength(1)
      expect(found[0]!.title).toBe('雲端商店 · 雲端空間：連續 4 個月固定支出')
      expect(found[0]!.evidence.itemNames).toEqual(['雲端空間'])
      expect(found[0]!.evidence.recordIds).toEqual(months.slice(1).map((r) => r.id))
      expect(found[0]!.monthlyEquivalent).toBe(300)
    })

    it('品名每月不同但店家總額穩定 → 店家層照舊命中，不拆', () => {
      const found = subs(
        ['8', '9', '10'].map((m) =>
          cloud(`2026-${m.padStart(2, '0')}-05`, [priced(`月費 ${m} 月`, 390)], 390, '影音站'),
        ),
      )

      expect(found.map((f) => f.title)).toEqual(['影音站：連續 3 個月固定支出'])
      expect(found[0]!.evidence.itemNames).toBeUndefined()
    })

    it('品名每月不同、店家總額又不穩 → 不中', () => {
      const found = subs([
        ...['8', '9', '10'].map((m) => cloud(`2026-${m.padStart(2, '0')}-05`, [priced(`月費 ${m} 月`, 300)])),
        oneOff('2026-09-15'),
      ])
      expect(found).toEqual([])
    })

    it('常去的店某月超過次數上限 → 不拆，固定買的那款也不算訂閱', () => {
      const shop = (date: string, name: string, amount: number) =>
        rec({ merchant: '常去小店', date, amount, items: [priced(name, amount)], categoryId: 'food' })
      const found = subs([
        shop('2026-08-03', '招牌飯', 90),
        shop('2026-08-10', '炒麵', 120),
        shop('2026-08-17', '湯', 40),
        shop('2026-09-03', '招牌飯', 90),
        shop('2026-09-10', '炒麵', 200),
        shop('2026-10-03', '招牌飯', 90),
        shop('2026-10-10', '便當', 300),
      ])
      expect(found).toEqual([])
    })

    it('店家不到 minMonths 個月 → 不拆', () => {
      expect(subs([cloud('2026-09-05'), cloud('2026-10-05'), oneOff('2026-09-15')])).toEqual([])
    })

    it('折扣行不算進品項簽名，簽名也不含金額', () => {
      const found = subs([
        cloud('2026-08-05', [priced('雲端空間', 330), priced('折扣', -30)]),
        cloud('2026-09-05'),
        cloud('2026-10-05'),
        oneOff('2026-09-15'),
      ])

      expect(found).toHaveLength(1)
      expect(found[0]!.evidence.itemNames).toEqual(['雲端空間'])
      expect(found[0]!.monthlyEquivalent).toBe(300)
    })

    it('品項沒有金額（手動輸入）也算進簽名', () => {
      const found = subs([
        ...['2026-08-05', '2026-09-05', '2026-10-05'].map((d) => cloud(d, [item('雲端空間')])),
        oneOff('2026-08-15'),
      ])
      expect(found.map((f) => f.evidence.itemNames)).toEqual([['雲端空間']])
    })

    it('品項順序、全形半形、大小寫、同筆重複都算同一組；品名用最近一筆的寫法', () => {
      const found = subs([
        cloud('2026-08-05', [priced('Ｐｌａｎ', 200), priced('加購', 50)], 250, '方案店'),
        cloud('2026-09-05', [priced('加購', 50), priced('plan', 200)], 250, '方案店'),
        cloud('2026-10-05', [priced('PLAN', 100), priced('加購', 50), priced('plan', 100)], 250, '方案店'),
        oneOff('2026-09-15', '方案店'),
      ])

      expect(found).toHaveLength(1)
      expect(found[0]!.evidence.itemNames).toEqual(['PLAN', '加購'])
      expect(found[0]!.title).toBe('方案店 · PLAN、加購：連續 3 個月固定支出')
    })

    it('金額用紀錄總額，不用品項金額', () => {
      const found = subs([
        ...['2026-08-05', '2026-09-05', '2026-10-05'].map((d) => cloud(d, [priced('雲端空間', 43)], 45)),
        oneOff('2026-08-15'),
      ])
      expect(found.map((f) => f.monthlyEquivalent)).toEqual([45])
    })

    it('同店兩種訂閱各自成一條（每月 3 筆，要放寬次數上限）', () => {
      const records = [
        ...['2026-08-05', '2026-09-05', '2026-10-05'].flatMap((d) => [
          cloud(d),
          cloud(d, [priced('影音', 150)], 150),
        ]),
        oneOff('2026-09-15'),
      ]
      const loose = { ...T, subscription: { ...T.subscription, maxMonthlyOccurrences: 3 } }

      expect(subs(records, loose).map((f) => f.title).sort()).toEqual([
        '雲端商店 · 影音：連續 3 個月固定支出',
        '雲端商店 · 雲端空間：連續 3 個月固定支出',
      ])
      expect(subs(records)).toEqual([])
    })

    it('拆出來的那組沒有品項時，title 只有店名', () => {
      const found = subs([
        ...['2026-08-05', '2026-09-05', '2026-10-05'].map((d) => cloud(d, [], 390, '影音站')),
        oneOff('2026-09-15', '影音站'),
      ])

      expect(found.map((f) => f.title)).toEqual(['影音站：連續 3 個月固定支出'])
      expect(found[0]!.evidence.itemNames).toBeUndefined()
    })
  })
})

describe('月對月暴增（§8.1）', () => {
  it('本月至今 vs 上月同期，結論寫出比較區間', () => {
    const records = [
      rec({ date: '2026-10-10', amount: 3000, categoryId: 'fun' }),
      rec({ date: '2026-09-10', amount: 1000, categoryId: 'fun' }),
    ]
    const f = run(records).findings.find((x) => x.kind === 'monthGrowth')!

    expect(f.title).toContain('娛樂')
    expect(f.detail).toContain('10-01–10-20 vs 09-01–09-20')
    expect(f.detail).toContain('$1000 → $3000')
    expect(f.monthlyEquivalent).toBe(3000) // 2000 / 20 天 * 30
  })

  it('只有本月整段、上月同期沒有 → 不會拿整月比半月', () => {
    const records = [
      rec({ date: '2026-10-10', amount: 3000, categoryId: 'fun' }),
      // 上月同期之外（9/25 > 9/20），不該被算進上期
      rec({ date: '2026-09-25', amount: 9000, categoryId: 'fun' }),
    ]
    const f = run(records).findings.find((x) => x.kind === 'monthGrowth')!
    expect(f.title).toContain('新增')
  })

  it('增額不足門檻不報', () => {
    const records = [
      rec({ date: '2026-10-10', amount: 1400, categoryId: 'fun' }),
      rec({ date: '2026-09-10', amount: 1000, categoryId: 'fun' }),
    ]
    expect(run(records).findings.some((f) => f.kind === 'monthGrowth')).toBe(false)
  })

  it('上月天數不足時對齊到月底並標註', () => {
    const records = [
      rec({ date: '2026-03-30', amount: 5000, categoryId: 'fun' }),
      rec({ date: '2026-02-10', amount: 1000, categoryId: 'fun' }),
    ]
    const f = run(records, '2026-03-31').findings.find((x) => x.kind === 'monthGrowth')!
    expect(f.detail).toContain('已對齊至 02-28')
  })

  it('跨年比較（1 月 vs 去年 12 月）', () => {
    const records = [
      rec({ date: '2027-01-05', amount: 4000, categoryId: 'fun' }),
      rec({ date: '2026-12-05', amount: 1000, categoryId: 'fun' }),
    ]
    const f = run(records, '2027-01-10').findings.find((x) => x.kind === 'monthGrowth')!
    expect(f.detail).toContain('12-01–12-10')
  })
})

describe('月對月：基準日是月底時比上月整月', () => {
  function growth(records: SpendRecord[], today: string) {
    return run(records, today).findings.find((x) => x.kind === 'monthGrowth')
  }

  it('11/30 比 10/1–31，上月最後一天算進去', () => {
    const f = growth(
      [
        rec({ date: '2026-11-10', amount: 3000, categoryId: 'fun' }),
        rec({ date: '2026-10-31', amount: 1000, categoryId: 'fun' }),
      ],
      '2026-11-30',
    )!
    expect(f.title).toBe('娛樂：+200%')
    expect(f.detail).toContain('11-01–11-30 vs 10-01–10-31')
    expect(f.detail).not.toContain('已對齊')
  })

  it('跨年：1/31 比去年 12 月整月', () => {
    const f = growth(
      [
        rec({ date: '2027-01-10', amount: 4000, categoryId: 'fun' }),
        rec({ date: '2026-12-31', amount: 1000, categoryId: 'fun' }),
      ],
      '2027-01-31',
    )!
    expect(f.detail).toContain('01-01–01-31 vs 12-01–12-31')
    expect(f.detail).toContain('$1000 → $4000')
  })

  it('月中仍是同期：3/30 比 2 月只能比到 2/28 並標註', () => {
    const f = growth(
      [
        rec({ date: '2026-03-30', amount: 5000, categoryId: 'fun' }),
        rec({ date: '2026-02-10', amount: 1000, categoryId: 'fun' }),
      ],
      '2026-03-30',
    )!
    expect(f.detail).toContain('03-01–03-30 vs 02-01–02-28')
    expect(f.detail).toContain('已對齊至 02-28')
  })

  it('月底前一天仍是同期：11/29 比 10/1–29，10/30 不算', () => {
    const f = growth(
      [
        rec({ date: '2026-11-10', amount: 3000, categoryId: 'fun' }),
        rec({ date: '2026-10-30', amount: 1000, categoryId: 'fun' }),
      ],
      '2026-11-29',
    )!
    expect(f.title).toBe('娛樂：新增')
    expect(f.detail).toContain('11-01–11-29 vs 10-01–10-29')
  })

  it('2/28 比 1 月整月，不標對齊', () => {
    const f = growth(
      [
        rec({ date: '2026-02-10', amount: 3000, categoryId: 'fun' }),
        rec({ date: '2026-01-31', amount: 1000, categoryId: 'fun' }),
      ],
      '2026-02-28',
    )!
    expect(f.detail).toContain('02-01–02-28 vs 01-01–01-31')
    expect(f.detail).not.toContain('已對齊')
  })
})

describe('月對月：單筆大額', () => {
  const fun = (date: string, amount: number) => rec({ date, amount, categoryId: 'fun' })
  const growthOf = (r: ReturnType<typeof run>, title: string) =>
    r.findings.find((f) => f.kind === 'monthGrowth' && f.title.startsWith(title))

  it('本期的大額不讓類別看起來暴增，另外列出', () => {
    const big = fun('2026-10-06', 20000)
    const r = run([fun('2026-09-05', 1000), fun('2026-10-05', 1500), big])

    expect(growthOf(r, '娛樂')).toBeUndefined()
    expect(r.largeExpenses).toEqual([big.id])
  })

  it('上期的大額不再壓住這個月的成長，只寫在註記', () => {
    const r = run([fun('2026-09-05', 1000), fun('2026-09-06', 20000), fun('2026-10-05', 3000)])

    const f = growthOf(r, '娛樂')!
    expect(f.title).toBe('娛樂：+200%')
    expect(f.detail).toContain('$1000 → $3000')
    expect(f.detail).toContain('（不含單筆大額：上期 1 筆）')
    expect(r.largeExpenses).toEqual([])
  })

  it('兩期都有大額時註記兩期，依據不含大額', () => {
    const kept = fun('2026-10-05', 3000)
    const r = run([fun('2026-09-05', 1000), fun('2026-09-06', 20000), kept, fun('2026-10-06', 30000)])

    const f = growthOf(r, '娛樂')!
    expect(f.detail).toContain('（不含單筆大額：本期 1 筆、上期 1 筆）')
    expect(f.evidence.recordIds).toEqual([kept.id])
  })

  it('註記只算該類別的大額', () => {
    const r = run([
      fun('2026-09-05', 1000),
      fun('2026-10-05', 3000),
      fun('2026-10-06', 20000),
      rec({ date: '2026-09-05', amount: 1000, categoryId: 'home' }),
      rec({ date: '2026-10-05', amount: 3000, categoryId: 'home' }),
    ])

    expect(growthOf(r, '娛樂')!.detail).toContain('（不含單筆大額：本期 1 筆）')
    expect(growthOf(r, '居家')!.detail).not.toContain('不含單筆大額')
  })

  it('沒有大額時不加註記', () => {
    const r = run([fun('2026-09-05', 1000), fun('2026-10-05', 3000)])

    expect(growthOf(r, '娛樂')!.detail).not.toContain('不含單筆大額')
    expect(r.largeExpenses).toEqual([])
  })

  it('剛好等於門檻算大額，少 1 元不算', () => {
    const at = fun('2026-10-06', 10000)
    const below = fun('2026-10-07', 9999)
    const r = run([fun('2026-09-05', 1000), at, below])

    expect(r.largeExpenses).toEqual([at.id])
  })

  it('門檻可以調整', () => {
    const big = fun('2026-10-06', 6000)
    const t = { ...T, monthGrowth: { ...T.monthGrowth, largeAmount: 5000 } }
    const r = run([fun('2026-09-05', 1000), big], TODAY, t)

    expect(r.largeExpenses).toEqual([big.id])
  })

  it('上月只有大額時視為上月沒有紀錄，不列大額', () => {
    const r = run([fun('2026-09-05', 20000), fun('2026-10-05', 20000), fun('2026-10-06', 500)])

    expect(r.insufficient.find((i) => i.kind === 'monthGrowth')!.message).toBe(
      '上個月沒有紀錄，下個月開始可比較',
    )
    expect(r.findings.some((f) => f.kind === 'monthGrowth')).toBe(false)
    expect(r.largeExpenses).toEqual([])
  })

  it('沒有類別的大額也列出', () => {
    const big = rec({ date: '2026-10-06', amount: 20000, categoryId: null })
    const r = run([fun('2026-09-05', 1000), big])

    expect(r.largeExpenses).toEqual([big.id])
  })

  it('本月天數不足時不列大額', () => {
    const r = run([fun('2026-09-01', 1000), fun('2026-10-02', 20000)], '2026-10-03')

    expect(r.insufficient.find((i) => i.kind === 'monthGrowth')!.message).toContain('本月還需')
    expect(r.largeExpenses).toEqual([])
  })
})

describe('同類重複購買', () => {
  it('相同品項達次數門檻就命中，金額標記為估算', () => {
    const records = [
      rec({ date: '2026-10-20', amount: 60, items: [item('手搖飲')] }),
      rec({ date: '2026-10-18', amount: 60, items: [item('手搖飲')] }),
      rec({ date: '2026-10-16', amount: 60, items: [item('手搖飲')] }),
      ...filler(3, '2026-10-15'),
    ]
    const f = run(records).findings.find((x) => x.kind === 'repeatPurchase')!

    expect(f.title).toContain('手搖飲')
    expect(f.title).toContain('3 次')
    expect(f.estimated).toBe(true)
    expect(f.detail).toContain('約')
    expect(f.evidence.itemNames).toEqual(['手搖飲'])
  })

  it('有單品金額時不標記為估算', () => {
    const withAmount = (name: string) => ({ ...item(name), amount: 40 })
    const records = [
      rec({ date: '2026-10-20', amount: 40, items: [withAmount('御飯糰')] }),
      rec({ date: '2026-10-19', amount: 40, items: [withAmount('御飯糰')] }),
      rec({ date: '2026-10-18', amount: 40, items: [withAmount('御飯糰')] }),
      ...filler(3, '2026-10-17'),
    ]
    const f = run(records).findings.find((x) => x.kind === 'repeatPurchase')!
    expect(f.estimated).toBe(false)
    expect(f.detail).toContain('$120')
  })

  const amountItem = (name: string, amount: number) => ({ ...item(name), amount })

  /** 載具形狀：每個品項都有金額，紀錄金額 = 各列加總（含折扣）。 */
  function carrierRec(date: string, items: [name: string, amount: number][]) {
    return rec({
      date,
      amount: items.reduce((s, [, a]) => s + a, 0),
      items: items.map(([n, a]) => amountItem(n, a)),
    })
  }

  const DAYS = ['2026-10-20', '2026-10-19', '2026-10-18']

  function repeatRun(records: SpendRecord[]) {
    const r = run([...records, ...filler(4, '2026-10-15')])
    return {
      ran: !r.insufficient.some((i) => i.kind === 'repeatPurchase'),
      find: (name: string) =>
        r.findings.find((x) => x.kind === 'repeatPurchase' && x.title.startsWith(`${name}：`)),
    }
  }

  it('負數品項（回饋金）不構成重複購買', () => {
    const r = repeatRun(DAYS.map((d) => carrierRec(d, [['咖啡', 100], ['會員回饋金', -90]])))
    expect(r.ran).toBe(true)
    expect(r.find('會員回饋金')).toBeUndefined()
  })

  it('0 元品項（套餐附餐）不構成重複購買', () => {
    const r = repeatRun(DAYS.map((d) => carrierRec(d, [['套餐', 99], ['可樂', 0]])))
    expect(r.ran).toBe(true)
    expect(r.find('可樂')).toBeUndefined()
  })

  it('同一筆紀錄的同名列只算一次購買', () => {
    const r = repeatRun([
      carrierRec('2026-10-20', [
        ['洗衣精', 369],
        ['洗衣精', 369],
        ['洗衣精', 369],
      ]),
    ])
    expect(r.ran).toBe(true)
    expect(r.find('洗衣精')).toBeUndefined()
  })

  it('次數以紀錄計，金額加總所有列', () => {
    const r = repeatRun(
      DAYS.map((d) =>
        carrierRec(d, [
          ['洗衣精', 369],
          ['洗衣精', 369],
        ]),
      ),
    )
    const f = r.find('洗衣精')
    expect(f).toBeDefined()
    expect(f!.title).toContain('3 次')
    expect(f!.detail).toContain('$2214')
  })

  it('排除折扣列不會連帶跳過同一筆紀錄的其他品項', () => {
    const r = repeatRun(DAYS.map((d) => carrierRec(d, [['會員回饋金', -90], ['洗衣精', 369]])))
    const f = r.find('洗衣精')
    expect(f).toBeDefined()
    expect(f!.title).toContain('3 次')
    expect(f!.detail).toContain('$1107')
  })
})

describe('§8.4 冷啟動', () => {
  it('完全沒資料時四條規則都給出「還差多少」，不是空白', () => {
    const r = run([])
    expect(r.findings).toEqual([])
    expect(r.insufficient.map((i) => i.kind).sort()).toEqual([
      'monthGrowth',
      'repeatPurchase',
      'smallFrequent',
      'subscription',
    ])
    expect(r.insufficient.every((i) => i.message.length > 0)).toBe(true)
  })

  it('訂閱提示會說還差幾天', () => {
    const r = run([rec({ date: '2026-10-01' })])
    const msg = r.insufficient.find((i) => i.kind === 'subscription')!.message
    expect(msg).toMatch(/還需 \d+ 天/)
  })

  it('月初資料太少時不比較', () => {
    const r = run([rec({ date: '2026-10-02' })], '2026-10-03')
    expect(r.insufficient.find((i) => i.kind === 'monthGrowth')!.message).toContain('本月還需')
  })

  it('上月完全沒紀錄時說下個月開始可比較', () => {
    const r = run([rec({ date: '2026-10-10' })], '2026-10-20')
    expect(r.insufficient.find((i) => i.kind === 'monthGrowth')!.message).toContain('下個月')
  })
})

describe('過去月份的資料不足措辭', () => {
  const PAST = { period: 'past' } as const

  it('四條規則都說該期間資料不足，不說再記', () => {
    const r = analyze([], CATEGORIES, T, '2026-09-30', 0, PAST)
    const msg = (kind: string) => r.insufficient.find((i) => i.kind === kind)!.message
    expect(msg('smallFrequent')).toBe('該期間資料不足（少 10 筆），無法分析高頻小額')
    expect(msg('repeatPurchase')).toBe('該期間資料不足（少 5 筆），無法分析重複購買')
    expect(msg('subscription')).toBe('該期間資料不足（少 90 天），無法偵測訂閱')
    expect(msg('monthGrowth')).toBe('上個月沒有紀錄，無法比較')
    expect(r.insufficient.some((i) => i.message.includes('再記'))).toBe(false)
  })

  it('訂閱的天數以基準日計', () => {
    const r = analyze([rec({ date: '2026-09-01' })], CATEGORIES, T, '2026-09-30', 0, PAST)
    expect(r.insufficient.find((i) => i.kind === 'subscription')!.message).toBe(
      '該期間資料不足（少 61 天），無法偵測訂閱',
    )
  })

  it('省略 period 時維持當月措辭', () => {
    const r = analyze([], CATEGORIES, T, '2026-09-30', 0)
    expect(r.insufficient.find((i) => i.kind === 'smallFrequent')!.message).toBe('再記 10 筆就能分析高頻小額')
    expect(r.insufficient.find((i) => i.kind === 'subscription')!.message).toBe('還需 90 天資料才能偵測訂閱')
    expect(r.insufficient.find((i) => i.kind === 'monthGrowth')!.message).toBe('上個月沒有紀錄，下個月開始可比較')
  })
})

describe('建議排序（§8.3）', () => {
  it('依每月等值金額排序並取 topN', () => {
    const drinks = Array.from({ length: 8 }, (_, i) =>
      rec({ date: addDays(TODAY, -i), amount: 60, categoryId: 'drink' }),
    )
    const growth = [
      rec({ date: '2026-10-10', amount: 9000, categoryId: 'fun' }),
      rec({ date: '2026-09-10', amount: 1000, categoryId: 'fun' }),
    ]
    const r = run([...drinks, ...growth, ...filler(5)])

    expect(r.suggestions.length).toBeLessThanOrEqual(T.suggestion.topN)
    const values = r.suggestions.map((s) => s.monthlyEquivalent)
    expect([...values].sort((a, b) => b - a)).toEqual(values)
    // 高頻小額（480/月）與月對月暴增（12000/月）必須能互相比較
    expect(r.suggestions[0]!.kind).toBe('monthGrowth')
  })

  it('每條結論都附得出具體紀錄（objectives 的硬性要求）', () => {
    const drinks = Array.from({ length: 8 }, (_, i) =>
      rec({ date: addDays(TODAY, -i), amount: 60, categoryId: 'drink' }),
    )
    const r = run([...drinks, ...filler(5)])
    expect(r.findings.length).toBeGreaterThan(0)
    for (const f of r.findings) {
      expect(f.evidence.recordIds.length).toBeGreaterThan(0)
    }
  })

  it('門檻可調：放寬次數後會多出結論', () => {
    const drinks = Array.from({ length: 4 }, (_, i) =>
      rec({ date: addDays(TODAY, -i), amount: 60, categoryId: 'drink' }),
    )
    const records = [...drinks, ...filler(6)]
    expect(run(records).findings.some((f) => f.kind === 'smallFrequent')).toBe(false)

    const loose = { ...T, smallFrequent: { ...T.smallFrequent, minCount: 4 } }
    expect(run(records, TODAY, loose).findings.some((f) => f.kind === 'smallFrequent')).toBe(true)
  })

  it('有資料時附上店家名稱不一致的提醒', () => {
    expect(run([rec()]).caveats[0]).toContain('店家名稱不一致')
  })
})
