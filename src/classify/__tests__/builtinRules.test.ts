import { describe, expect, it } from 'vitest'
import { NEXT_BUILTIN_N, builtinRules } from '../builtinRules'
import { defaultCategories } from '@/storage/defaults'

// 手機上已存在的 id，寫成字面值：從 SEEDS 反推的話，測試會跟著產品程式碼一起錯。
const LEGACY: [string, string][] = [
  ['builtin-itemKeyword-0', '咖啡'],
  ['builtin-itemKeyword-1', '拿鐵'],
  ['builtin-itemKeyword-2', '美式'],
  ['builtin-itemKeyword-3', '卡布奇諾'],
  ['builtin-itemKeyword-4', '奶茶'],
  ['builtin-itemKeyword-5', '紅茶'],
  ['builtin-itemKeyword-6', '綠茶'],
  ['builtin-itemKeyword-7', '珍珠'],
  ['builtin-itemKeyword-8', '可樂'],
  ['builtin-itemKeyword-9', '果汁'],
  ['builtin-itemKeyword-10', '豆漿'],
  ['builtin-itemKeyword-11', '礦泉水'],
  ['builtin-itemKeyword-12', '便當'],
  ['builtin-itemKeyword-13', '飯糰'],
  ['builtin-itemKeyword-14', '炒飯'],
  ['builtin-itemKeyword-15', '滷肉飯'],
  ['builtin-itemKeyword-16', '拉麵'],
  ['builtin-itemKeyword-17', '牛肉麵'],
  ['builtin-itemKeyword-18', '義大利麵'],
  ['builtin-itemKeyword-19', '水餃'],
  ['builtin-itemKeyword-20', '小籠包'],
  ['builtin-itemKeyword-21', '三明治'],
  ['builtin-itemKeyword-22', '吐司'],
  ['builtin-itemKeyword-23', '漢堡'],
  ['builtin-itemKeyword-24', '壽司'],
  ['builtin-itemKeyword-25', '沙拉'],
  ['builtin-itemKeyword-26', '衛生紙'],
  ['builtin-itemKeyword-27', '洗髮精'],
  ['builtin-itemKeyword-28', '沐浴乳'],
  ['builtin-itemKeyword-29', '牙膏'],
  ['builtin-itemKeyword-30', '牙刷'],
  ['builtin-itemKeyword-31', '洗衣精'],
  ['builtin-itemKeyword-32', '洗碗精'],
  ['builtin-itemKeyword-33', '垃圾袋'],
  ['builtin-itemKeyword-34', '電池'],
  ['builtin-itemKeyword-35', '口罩'],
  ['builtin-itemKeyword-36', '維他命'],
  ['builtin-itemKeyword-37', '感冒藥'],
  ['builtin-itemKeyword-38', '酸痛貼布'],
  ['builtin-itemKeyword-39', 'OK繃'],
  ['builtin-itemKeyword-40', '電影票'],
  ['builtin-itemKeyword-41', '門票'],
  ['builtin-itemKeyword-42', '參考書'],
  ['builtin-itemKeyword-43', '講義'],
  ['builtin-itemKeyword-44', '課程'],
  ['builtin-itemKeyword-45', '捷運'],
  ['builtin-itemKeyword-46', '悠遊卡'],
  ['builtin-itemKeyword-47', '加油'],
  ['builtin-itemKeyword-48', '汽油'],
  ['builtin-itemKeyword-49', '停車'],
  ['builtin-itemKeyword-50', '計程車'],
  ['builtin-merchant-51', 'Netflix'],
  ['builtin-merchant-52', 'Spotify'],
  ['builtin-merchant-53', 'Disney+'],
  ['builtin-merchant-54', 'YouTube Premium'],
  ['builtin-merchant-55', 'iCloud'],
  ['builtin-merchant-56', 'Apple One'],
  ['builtin-merchant-57', 'ChatGPT'],
  ['builtin-merchant-58', 'Notion'],
  ['builtin-merchant-59', '中油'],
  ['builtin-merchant-60', '台塑石油'],
  ['builtin-merchant-61', '台灣大車隊'],
  ['builtin-merchant-62', '高鐵'],
  ['builtin-merchant-63', '台鐵'],
]

describe('內建規則的固定 id', () => {
  const rules = builtinRules(0)

  it('既有 64 條的 id 與 pattern 對應不變', () => {
    const byId = new Map(rules.map((r) => [r.id, r.pattern]))
    for (const [id, pattern] of LEGACY) expect(byId.get(id), id).toBe(pattern)
  })

  it('id 不重複，編號都小於 NEXT_BUILTIN_N', () => {
    expect(new Set(rules.map((r) => r.id)).size).toBe(rules.length)
    for (const r of rules) {
      const m = /^builtin-(itemKeyword|merchant)-(\d+)$/.exec(r.id)
      expect(m?.[1], r.id).toBe(r.type)
      expect(Number(m?.[2]), r.id).toBeLessThan(NEXT_BUILTIN_N)
    }
  })

  it('同類型的 pattern 不重複', () => {
    const keys = rules.map((r) => `${r.type}:${r.pattern}`)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('類別都存在', () => {
    const ids = new Set(defaultCategories(0).map((c) => c.id))
    for (const r of rules) expect(ids.has(r.categoryId), r.pattern).toBe(true)
  })
})
