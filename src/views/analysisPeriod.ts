import type { SpendRecord } from '@/models/types'
import { daysInMonth, monthKey, parseIso, toIso } from '@/analysis/dates'

/** 有紀錄的月份＋當月，新到舊；未來日期不算（不能把選項拉到未來）。 */
export function monthOptions(records: SpendRecord[], today: string): string[] {
  const months = new Set<string>([monthKey(today)])
  for (const r of records) if (r.date <= today) months.add(monthKey(r.date))
  return [...months].sort().reverse()
}

/** 最後一筆（≤ today）紀錄所在的月份；沒有紀錄時是當月。 */
export function defaultMonth(records: SpendRecord[], today: string): string {
  return monthKey(dataUntil(records, today) ?? today)
}

/** 當月以今天為準（§8.1 本月至今）；過去月份以月底為準。 */
export function anchorOf(month: string, today: string): string {
  if (month === monthKey(today)) return today
  const { y, m } = parseIso(`${month}-01`)
  return toIso(y, m, daysInMonth(y, m))
}

/** 基準日以前最後一筆紀錄的日期。 */
export function dataUntil(records: SpendRecord[], anchor: string): string | null {
  let latest: string | null = null
  for (const r of records) if (r.date <= anchor && (latest === null || r.date > latest)) latest = r.date
  return latest
}
