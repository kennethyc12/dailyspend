import { describe, expect, it } from 'vitest'
import { NEXT_BUILTIN_N, builtinRules } from '../builtinRules'
import { defaultCategories } from '@/storage/defaults'
import type { RuleType } from '@/models/types'
import { classifyWithRules } from '../ruleClassifier'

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
  ['builtin-merchant-62', '台灣高速鐵路'],
  ['builtin-merchant-63', '臺灣鐵路'],
]

describe('內建規則的固定 id', () => {
  const rules = builtinRules(0)

  it('既有 64 條的 id 與 pattern 對應不變（62、63 於 R2 改名）', () => {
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

// R2（2026-12-16）加的規則，部署後也是手機上已存在的 id。
const R2: [string, RuleType, string, string][] = [
  ['builtin-itemKeyword-64', 'itemKeyword', '烏龍', 'drink'],
  ['builtin-itemKeyword-65', 'itemKeyword', '金萱', 'drink'],
  ['builtin-itemKeyword-66', 'itemKeyword', '紅萱', 'drink'],
  ['builtin-itemKeyword-67', 'itemKeyword', '麥茶', 'drink'],
  ['builtin-itemKeyword-68', 'itemKeyword', '奶綠', 'drink'],
  ['builtin-itemKeyword-69', 'itemKeyword', '氣泡水', 'drink'],
  ['builtin-itemKeyword-70', 'itemKeyword', '茉莉', 'drink'],
  ['builtin-itemKeyword-71', 'itemKeyword', '多多', 'drink'],
  ['builtin-itemKeyword-72', 'itemKeyword', '飲料', 'drink'],
  ['builtin-itemKeyword-73', 'itemKeyword', '飲品', 'drink'],
  ['builtin-itemKeyword-74', 'itemKeyword', '茶飲', 'drink'],
  ['builtin-itemKeyword-75', 'itemKeyword', '西米露', 'drink'],
  ['builtin-itemKeyword-76', 'itemKeyword', '冰美', 'drink'],
  ['builtin-itemKeyword-77', 'itemKeyword', '熱美', 'drink'],
  ['builtin-itemKeyword-78', 'itemKeyword', '餐飲-茶飲', 'drink'],
  ['builtin-itemKeyword-79', 'itemKeyword', '烏龍麵', 'food'],
  ['builtin-itemKeyword-80', 'itemKeyword', '雞塊', 'food'],
  ['builtin-itemKeyword-81', 'itemKeyword', '雞腿', 'food'],
  ['builtin-itemKeyword-82', 'itemKeyword', '雞翅', 'food'],
  ['builtin-itemKeyword-83', 'itemKeyword', '脆雞', 'food'],
  ['builtin-itemKeyword-84', 'itemKeyword', '薯條', 'food'],
  ['builtin-itemKeyword-85', 'itemKeyword', '玉米湯', 'food'],
  ['builtin-itemKeyword-86', 'itemKeyword', '可頌', 'food'],
  ['builtin-itemKeyword-87', 'itemKeyword', '泡芙', 'food'],
  ['builtin-itemKeyword-88', 'itemKeyword', '軟法', 'food'],
  ['builtin-itemKeyword-89', 'itemKeyword', '奶酪', 'food'],
  ['builtin-itemKeyword-90', 'itemKeyword', '冰棒', 'food'],
  ['builtin-itemKeyword-91', 'itemKeyword', '霜淇淋', 'food'],
  ['builtin-itemKeyword-92', 'itemKeyword', '蛋黃酥', 'food'],
  ['builtin-itemKeyword-93', 'itemKeyword', '捲餅', 'food'],
  ['builtin-itemKeyword-94', 'itemKeyword', '拌飯', 'food'],
  ['builtin-itemKeyword-95', 'itemKeyword', '涼麵', 'food'],
  ['builtin-itemKeyword-96', 'itemKeyword', '白飯', 'food'],
  ['builtin-itemKeyword-97', 'itemKeyword', '黑輪', 'food'],
  ['builtin-itemKeyword-98', 'itemKeyword', '餐飲', 'food'],
  ['builtin-itemKeyword-99', 'itemKeyword', '食品', 'food'],
  ['builtin-itemKeyword-100', 'itemKeyword', '耳塞', 'medical'],
  ['builtin-itemKeyword-101', 'itemKeyword', 'CD)', 'fun'],
  ['builtin-itemKeyword-102', 'itemKeyword', '專輯', 'fun'],
  ['builtin-itemKeyword-103', 'itemKeyword', '耳機', 'fun'],
  ['builtin-itemKeyword-104', 'itemKeyword', '臨停', 'transport'],
  ['builtin-itemKeyword-105', 'itemKeyword', '洗車', 'transport'],
  ['builtin-itemKeyword-106', 'itemKeyword', '租借費', 'transport'],
  ['builtin-itemKeyword-107', 'itemKeyword', '手續費', 'other'],
  ['builtin-itemKeyword-108', 'itemKeyword', '處理費', 'other'],
  ['builtin-itemKeyword-109', 'itemKeyword', '健身房', 'other'],
  ['builtin-itemKeyword-110', 'itemKeyword', '羽球場', 'other'],
  ['builtin-itemKeyword-111', 'itemKeyword', '月租費', 'subscription'],
  ['builtin-itemKeyword-112', 'itemKeyword', 'Digital Storage', 'subscription'],
  ['builtin-itemKeyword-113', 'itemKeyword', 'YouTube', 'subscription'],
  ['builtin-merchant-114', 'merchant', 'Anthropic', 'subscription'],
  ['builtin-merchant-115', 'merchant', '威摩', 'transport'],
]

describe('R2 新規則', () => {
  const rules = builtinRules(0)
  const classify = (merchant: string | null, items: string[]) =>
    classifyWithRules({ merchant, items: items.map((name) => ({ name })) }, rules)

  it('id、類型、pattern、類別與字面表一致', () => {
    const byId = new Map(rules.map((r) => [r.id, r]))
    for (const [id, type, pattern, categoryId] of R2) {
      expect(byId.get(id), id).toMatchObject({ type, pattern, categoryId })
    }
  })

  it.each(R2)('%s「%s %s」能分到自己的類別', (_id, type, pattern, categoryId) => {
    const name = pattern === 'CD)' ? '爵士名盤 (CD)' : pattern
    const out = type === 'merchant' ? classify(name, []) : classify(null, [name])
    expect(out.categoryId).toBe(categoryId)
  })

  it.each([
    ['凍頂烏龍茶', 'drink'],
    ['豚骨烏龍麵', 'food'],
    ['某某茶坊-餐飲-茶飲', 'drink'],
    ['某某美食-餐飲-餐飲', 'food'],
    ['爵士名盤 (CD)', 'fun'],
    ['行動月租費', 'subscription'],
  ])('品項「%s」→ %s', (name, categoryId) => {
    expect(classify(null, [name]).categoryId).toBe(categoryId)
  })

  it('「CD」不會中英數字串裡的 cd', () => {
    expect(classify(null, ['ABCD 轉接頭'])).toMatchObject({
      categoryId: null,
      pendingReasons: ['no_category_match'],
    })
  })

  it('店名含車站名的分店不會被當成交通', () => {
    expect(classify('某某速食股份有限公司高鐵站分公司', ['不明物'])).toMatchObject({
      categoryId: null,
      pendingReasons: ['no_category_match'],
    })
  })

  it.each([
    ['台灣高速鐵路股份有限公司', 'transport'],
    ['國營臺灣鐵路股份有限公司', 'transport'],
    ['Anthropic PBC', 'subscription'],
  ])('店家「%s」→ %s', (merchant, categoryId) => {
    expect(classify(merchant, []).categoryId).toBe(categoryId)
  })
})

// R3（2026-12-22）加的規則
const R3: [string, RuleType, string, string][] = [
  ['builtin-itemKeyword-116', 'itemKeyword', '麥香魚', 'food'],
  ['builtin-itemKeyword-117', 'itemKeyword', '決明子', 'drink'],
  ['builtin-itemKeyword-118', 'itemKeyword', '3rd Party In-Apps', 'subscription'],
  ['builtin-merchant-119', 'merchant', '好市多', 'daily'],
]

describe('R3 新規則', () => {
  const rules = builtinRules(0)
  const classify = (merchant: string | null, items: string[]) =>
    classifyWithRules({ merchant, items: items.map((name) => ({ name })) }, rules)

  it('id、類型、pattern、類別與字面表一致，總數 = 既有 + R2 + R3', () => {
    const byId = new Map(rules.map((r) => [r.id, r]))
    for (const [id, type, pattern, categoryId] of R3) {
      expect(byId.get(id), id).toMatchObject({ type, pattern, categoryId })
    }
    expect(rules).toHaveLength(LEGACY.length + R2.length + R3.length)
  })

  it.each([
    ['某店', ['麥香魚堡'], 'food'],
    ['某店', ['決明子冷泡'], 'drink'],
    ['某店', ['Subscription 3rd Party In-Apps'], 'subscription'],
  ])('%s %s → %s', (merchant, items, categoryId) => {
    expect(classify(merchant, items)).toMatchObject({ categoryId, pendingReasons: [] })
  })

  it('麥香魚堡＋可樂平手：保留先出現的品項類別，信心 0.7、不進待確認', () => {
    expect(classify('某店', ['麥香魚堡', '可樂'])).toMatchObject({
      categoryId: 'food',
      classifyConfidence: 0.7,
      pendingReasons: [],
    })
  })

  it('好市多分店沒有品項 → 日用品', () => {
    expect(classify('好市多股份有限公司某某分公司', [])).toMatchObject({
      categoryId: 'daily',
      pendingReasons: [],
    })
  })

  it('好市多品項只命中 1/3 → 改用店家規則（C3），日用品、信心 0.8', () => {
    expect(classify('好市多', ['麥茶', '拖鞋', '毛巾'])).toMatchObject({
      categoryId: 'daily',
      classifyConfidence: 0.8,
      pendingReasons: [],
    })
  })
})
