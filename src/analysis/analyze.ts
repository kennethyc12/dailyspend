import type { Category, RecordItem, Settings, SpendRecord } from '@/models/types'
import { normalizeInput } from '@/parsing/quickInput'
import {
  addDays,
  daysBetween,
  daysInMonth,
  inWindow,
  monthKey,
  monthsBetweenKeys,
  parseIso,
  recentWindow,
  shiftMonthKey,
  toIso,
  type Window,
} from './dates'
import type { AnalysisResult, Finding, InsufficientData } from './types'

type Thresholds = Settings['thresholds']

const MERCHANT_CAVEAT =
  '店家名稱不一致會影響訂閱偵測（Netflix / 網飛 / netflix 會被當成三個店家），建議輸入時固定寫法。'

function norm(s: string): string {
  return normalizeInput(s).toLowerCase()
}

function perMonth(total: number, days: number): number {
  return Math.round((total / days) * 30)
}

function mean(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0) / xs.length
}

/** 變異係數（%）。平均為 0 時視為無變異。 */
function variationPct(xs: number[]): number {
  const m = mean(xs)
  if (m === 0) return 0
  const sd = Math.sqrt(mean(xs.map((x) => (x - m) ** 2)))
  return (sd / m) * 100
}

function nameOf(categories: Category[], id: string): string {
  return categories.find((c) => c.id === id)?.name ?? id
}

/** 一個品項算不算「買了一次」，回傳比對用的 key。 */
function purchasedKey(item: RecordItem): string | null {
  const key = norm(item.name)
  if (!key) return null
  // 有金額且 ≤ 0 的是折扣、回饋金或套餐附餐，不是一次購買。
  if (item.amount !== null && item.amount <= 0) return null
  return key
}

// ─── 高頻小額 ────────────────────────────────────────────────────────────────

function smallFrequent(
  records: SpendRecord[],
  categories: Category[],
  t: Thresholds['smallFrequent'],
  today: string,
  past: boolean,
): { findings: Finding[]; insufficient: InsufficientData[] } {
  const w = recentWindow(today, t.windowDays)
  const inRange = records.filter((r) => inWindow(r.date, w))

  if (inRange.length < 10) {
    const short = 10 - inRange.length
    return {
      findings: [],
      insufficient: [
        {
          kind: 'smallFrequent',
          message: past
            ? `該期間資料不足（少 ${short} 筆），無法分析高頻小額`
            : `再記 ${short} 筆就能分析高頻小額`,
        },
      ],
    }
  }

  const groups = new Map<string, SpendRecord[]>()
  for (const r of inRange) {
    if (r.categoryId === null || r.amount > t.smallAmount) continue
    const list = groups.get(r.categoryId)
    if (list) list.push(r)
    else groups.set(r.categoryId, [r])
  }

  const findings: Finding[] = []
  for (const [categoryId, rs] of groups) {
    if (rs.length < t.minCount) continue
    const total = rs.reduce((s, r) => s + r.amount, 0)
    findings.push({
      kind: 'smallFrequent',
      title: `${nameOf(categories, categoryId)}：${t.windowDays} 天內 ${rs.length} 筆小額消費`,
      detail: `每筆不超過 $${t.smallAmount}，合計 $${total}（${w.from} ～ ${w.to}）`,
      monthlyEquivalent: perMonth(total, w.days),
      estimated: false,
      evidence: { recordIds: rs.map((r) => r.id) },
    })
  }
  return { findings, insufficient: [] }
}

// ─── 訂閱與固定支出 ──────────────────────────────────────────────────────────

interface MonthBucket {
  key: string
  records: SpendRecord[]
  total: number
}

/**
 * 取最長的連續月份區段，且必須延伸到本月或上月。
 *
 * 「連續 N 個月」若寫死成「含本月的最近 N 個月」，每個月初都會漏抓——訂閱
 * 那天還沒扣款。改成找最長連續區段、再要求它仍在進行，月初月底結果一致。
 */
function activeRun(buckets: MonthBucket[], thisMonth: string): MonthBucket[] {
  const sorted = [...buckets].sort((a, b) => a.key.localeCompare(b.key))
  const runs: MonthBucket[][] = []
  for (const b of sorted) {
    const current = runs[runs.length - 1]
    if (current && monthsBetweenKeys(current[current.length - 1]!.key, b.key) === 1) current.push(b)
    else runs.push([b])
  }

  const lastMonth = shiftMonthKey(thisMonth, -1)
  const active = runs.filter((run) => {
    const end = run[run.length - 1]!.key
    return end === thisMonth || end === lastMonth
  })
  if (active.length === 0) return []
  return active.reduce((a, b) => (b.length > a.length ? b : a))
}

interface Signature {
  key: string
  /** 原始寫法，和 key 的順序一致。 */
  names: string[]
}

function signatureOf(r: SpendRecord): Signature {
  const names = new Map<string, string>()
  for (const item of r.items) {
    const key = purchasedKey(item)
    if (key !== null && !names.has(key)) names.set(key, item.name)
  }
  const keys = [...names.keys()].sort()
  return { key: JSON.stringify(keys), names: keys.map((k) => names.get(k)!) }
}

function seriesFindings(
  records: SpendRecord[],
  t: Thresholds['subscription'],
  thisMonth: string,
  split: boolean,
): Finding[] {
  const months = new Map<string, SpendRecord[]>()
  for (const r of records) {
    const mk = monthKey(r.date)
    months.set(mk, [...(months.get(mk) ?? []), r])
  }
  const buckets: MonthBucket[] = [...months.entries()].map(([key, rs]) => ({
    key,
    records: rs,
    total: rs.reduce((s, r) => s + r.amount, 0),
  }))

  const run = activeRun(buckets, thisMonth)
  if (run.length < t.minMonths) return []

  // 條件 2：訂閱的特徵是每月固定少數幾次，不是金額穩定。
  // 這條擋掉「每天去、金額一樣」的早餐店，讓它歸到高頻小額。
  if (run.some((b) => b.records.length < 1 || b.records.length > t.maxMonthlyOccurrences)) return []

  const recent = run.slice(-t.minMonths)
  if (variationPct(recent.map((b) => b.total)) > t.amountVariancePct) {
    if (!split) return []
    // 同一家店開多種訂閱時（例如雲端空間每月固定，另有一次性內購），月總額不穩，
    // 每月固定的那筆會跟著漏掉；依品項拆開，各自用同一套條件再判斷一次。
    const groups = new Map<string, SpendRecord[]>()
    for (const r of records) {
      const key = signatureOf(r).key
      groups.set(key, [...(groups.get(key) ?? []), r])
    }
    return [...groups.values()].flatMap((rs) => seriesFindings(rs, t, thisMonth, false))
  }

  const evidenceRecords = recent.flatMap((b) => b.records)
  const last = evidenceRecords[evidenceRecords.length - 1]!
  // 店家層命中時整家店就是一筆固定支出，列品名反而誤導成只有其中一項。
  const itemNames = split ? [] : signatureOf(last).names
  const label = itemNames.length > 0 ? `${last.merchant} · ${itemNames.join('、')}` : last.merchant
  return [
    {
      kind: 'subscription',
      title: `${label}：連續 ${run.length} 個月固定支出`,
      detail: `${recent[0]!.key} ～ ${recent[recent.length - 1]!.key}，每月 ${recent.map((b) => `$${b.total}`).join('、')}`,
      monthlyEquivalent: Math.round(mean(recent.map((b) => b.total))),
      estimated: false,
      evidence: {
        recordIds: evidenceRecords.map((r) => r.id),
        ...(itemNames.length > 0 ? { itemNames } : {}),
      },
    },
  ]
}

function subscription(
  records: SpendRecord[],
  t: Thresholds['subscription'],
  today: string,
  past: boolean,
): { findings: Finding[]; insufficient: InsufficientData[] } {
  const needDays = t.minMonths * 30
  const spanDays =
    records.length === 0
      ? 0
      : daysBetween(records.reduce((a, r) => (r.date < a ? r.date : a), records[0]!.date), today)
  if (spanDays < needDays) {
    const short = needDays - spanDays
    return {
      findings: [],
      insufficient: [
        {
          kind: 'subscription',
          message: past
            ? `該期間資料不足（少 ${short} 天），無法偵測訂閱`
            : `還需 ${short} 天資料才能偵測訂閱`,
        },
      ],
    }
  }

  const byMerchant = new Map<string, SpendRecord[]>()
  for (const r of records) {
    if (!r.merchant) continue
    const key = norm(r.merchant)
    byMerchant.set(key, [...(byMerchant.get(key) ?? []), r])
  }

  const thisMonth = monthKey(today)
  const findings = [...byMerchant.values()].flatMap((rs) => seriesFindings(rs, t, thisMonth, true))

  return { findings, insufficient: [] }
}

// ─── 月對月暴增 ──────────────────────────────────────────────────────────────

function monthGrowth(
  records: SpendRecord[],
  categories: Category[],
  t: Thresholds['monthGrowth'],
  today: string,
  past: boolean,
): { findings: Finding[]; insufficient: InsufficientData[]; largeExpenseIds: string[] } {
  const { y, m, d } = parseIso(today)
  if (d < t.minDaysThisMonth) {
    return {
      findings: [],
      insufficient: [
        { kind: 'monthGrowth', message: `本月還需 ${t.minDaysThisMonth - d} 天資料才能比較` },
      ],
      largeExpenseIds: [],
    }
  }

  const prevY = m === 1 ? y - 1 : y
  const prevM = m === 1 ? 12 : m - 1
  // 基準日是月底時比上月整月（11/30 對 10/1–31）；否則比上月同期，上月天數不足時對齊到月底（3/30 比 2 月只能比到 2/28）。
  const isMonthEnd = d === daysInMonth(y, m)
  const prevD = isMonthEnd ? daysInMonth(prevY, prevM) : Math.min(d, daysInMonth(prevY, prevM))
  const aligned = prevD < d

  const cur: Window = { from: toIso(y, m, 1), to: toIso(y, m, d), days: d }
  const prev: Window = { from: toIso(prevY, prevM, 1), to: toIso(prevY, prevM, prevD), days: prevD }

  // 單筆大額（修車、買家電）會讓整個類別看起來暴增，本期與上期都不算；
  // 只排本期的話，下個月拿這個月比時上期仍含大額，成長會被壓住。
  const isLarge = (r: SpendRecord) => r.amount >= t.largeAmount

  // 門檻看的是「上月整月有沒有紀錄」（§8.4 的字面），比較用的才是對齊區間。
  // 若門檻也用對齊區間，9/25 才花錢的情況會顯示「上個月沒有紀錄」——那是錯的。
  // 只有大額不算有紀錄：排除後上期是空的，每個類別都會變成「新增」。
  const prevMonthKey = `${prevY}-${String(prevM).padStart(2, '0')}`
  if (!records.some((r) => monthKey(r.date) === prevMonthKey && !isLarge(r))) {
    return {
      findings: [],
      insufficient: [
        {
          kind: 'monthGrowth',
          message: past ? '上個月沒有紀錄，無法比較' : '上個月沒有紀錄，下個月開始可比較',
        },
      ],
      largeExpenseIds: [],
    }
  }

  const curAll = records.filter((r) => inWindow(r.date, cur))
  const prevAll = records.filter((r) => inWindow(r.date, prev))
  const curRecords = curAll.filter((r) => !isLarge(r))
  const prevRecords = prevAll.filter((r) => !isLarge(r))
  const curLarge = curAll.filter(isLarge)
  const prevLarge = prevAll.filter(isLarge)

  const sum = (rs: SpendRecord[]) => rs.reduce((s, r) => s + r.amount, 0)
  const ids = new Set<string | null>([
    ...curRecords.map((r) => r.categoryId),
    ...prevRecords.map((r) => r.categoryId),
  ])

  const range = `${cur.from.slice(5)}–${cur.to.slice(5)} vs ${prev.from.slice(5)}–${prev.to.slice(5)}`
  const alignNote = aligned ? `（比較區間已對齊至 ${prev.to.slice(5)}）` : ''

  const findings: Finding[] = []
  for (const categoryId of ids) {
    if (categoryId === null) continue
    const inCur = curRecords.filter((r) => r.categoryId === categoryId)
    const inPrev = prevRecords.filter((r) => r.categoryId === categoryId)
    const curSum = sum(inCur)
    const prevSum = sum(inPrev)
    const delta = curSum - prevSum
    if (delta < t.minDelta) continue

    // 上期為 0 時成長率無定義，視為新增支出，只看絕對增額。
    const isNew = prevSum === 0
    if (!isNew && (delta / prevSum) * 100 < t.growthPct) continue

    const pct = isNew ? '新增' : `+${Math.round((delta / prevSum) * 100)}%`
    const largeNote = noteOf(
      curLarge.filter((r) => r.categoryId === categoryId).length,
      prevLarge.filter((r) => r.categoryId === categoryId).length,
    )
    findings.push({
      kind: 'monthGrowth',
      title: `${nameOf(categories, categoryId)}：${pct}`,
      detail: `${range}，$${prevSum} → $${curSum}（增加 $${delta}）${alignNote}${largeNote}`,
      monthlyEquivalent: perMonth(delta, cur.days),
      estimated: false,
      evidence: { recordIds: inCur.map((r) => r.id) },
    })
  }

  return { findings, insufficient: [], largeExpenseIds: curLarge.map((r) => r.id) }
}

function noteOf(cur: number, prev: number): string {
  const parts = [cur > 0 ? `本期 ${cur} 筆` : '', prev > 0 ? `上期 ${prev} 筆` : ''].filter(Boolean)
  return parts.length ? `（不含單筆大額：${parts.join('、')}）` : ''
}

// ─── 同類重複購買 ────────────────────────────────────────────────────────────

function repeatPurchase(
  records: SpendRecord[],
  t: Thresholds['repeatPurchase'],
  today: string,
  past: boolean,
): { findings: Finding[]; insufficient: InsufficientData[] } {
  const w = recentWindow(today, t.windowDays)
  const inRange = records.filter((r) => inWindow(r.date, w))

  if (inRange.length < 5) {
    const short = 5 - inRange.length
    return {
      findings: [],
      insufficient: [
        {
          kind: 'repeatPurchase',
          message: past
            ? `該期間資料不足（少 ${short} 筆），無法分析重複購買`
            : `再記 ${short} 筆就能分析重複購買`,
        },
      ],
    }
  }

  interface Hit {
    label: string
    /** 以紀錄計次：同一張發票的同名列（一次買好幾包）只算一次購物。 */
    recordIds: Set<string>
    total: number
    estimated: boolean
  }
  const hits = new Map<string, Hit>()

  for (const r of inRange) {
    for (const item of r.items) {
      const key = purchasedKey(item)
      if (key === null) continue
      // v1 手輸沒有單品金額，用單據總額平均分攤。這是估算，僅供排序，
      // 所以標記 estimated，UI 顯示「約」。
      const share = item.amount ?? Math.round(r.amount / r.items.length)
      const hit = hits.get(key) ?? { label: item.name, recordIds: new Set(), total: 0, estimated: false }
      hit.recordIds.add(r.id)
      hit.total += share
      hit.estimated ||= item.amount === null
      hits.set(key, hit)
    }
  }

  const findings: Finding[] = []
  for (const hit of hits.values()) {
    if (hit.recordIds.size < t.minRepeat) continue
    findings.push({
      kind: 'repeatPurchase',
      title: `${hit.label}：${t.windowDays} 天內買了 ${hit.recordIds.size} 次`,
      detail: `合計${hit.estimated ? '約' : ''} $${hit.total}（${w.from} ～ ${w.to}）`,
      monthlyEquivalent: perMonth(hit.total, w.days),
      estimated: hit.estimated,
      evidence: { recordIds: [...hit.recordIds], itemNames: [hit.label] },
    })
  }

  return { findings, insufficient: [] }
}

// ─── 入口 ────────────────────────────────────────────────────────────────────

export interface AnalyzeOptions {
  /** past：看過去的月份，「再記 N 筆」沒有意義，改說該期間資料不足。 */
  period?: 'current' | 'past'
}

export function analyze(
  records: SpendRecord[],
  categories: Category[],
  thresholds: Thresholds,
  today: string,
  now = Date.now(),
  opts: AnalyzeOptions = {},
): AnalysisResult {
  const past = opts.period === 'past'
  const growth = monthGrowth(records, categories, thresholds.monthGrowth, today, past)
  const parts = [
    smallFrequent(records, categories, thresholds.smallFrequent, today, past),
    subscription(records, thresholds.subscription, today, past),
    growth,
    repeatPurchase(records, thresholds.repeatPurchase, today, past),
  ]

  const findings = parts
    .flatMap((p) => p.findings)
    .sort((a, b) => b.monthlyEquivalent - a.monthlyEquivalent)

  return {
    findings,
    suggestions: findings.slice(0, thresholds.suggestion.topN),
    insufficient: parts.flatMap((p) => p.insufficient),
    largeExpenses: growth.largeExpenseIds,
    caveats: records.length > 0 ? [MERCHANT_CAVEAT] : [],
    today,
    generatedAt: now,
  }
}

export { addDays }
