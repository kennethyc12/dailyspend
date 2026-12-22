import type { Rule, RuleOrigin, RuleType } from '@/models/types'
import type { StoragePort, Tx } from '@/storage'
import { builtinRules } from '@/classify/builtinRules'
import { planBuiltinSync } from '@/classify/builtinSync'
import { compareRules } from '@/classify/matching'

export async function syncBuiltinRules(
  storage: StoragePort,
  now = Date.now(),
): Promise<{ added: number; updated: number; removed: number; purged: number }> {
  return storage.transaction(['rules'], async (tx) => {
    const plan = planBuiltinSync(await tx.getAll<Rule>('rules'), builtinRules(now), now)
    // 先刪再寫：手改的備份可能讓使用者規則撞到內建 id，先寫再刪會把內建規則刪掉
    for (const id of [...plan.remove, ...plan.purge]) await tx.delete('rules', id)
    for (const r of plan.put) await tx.put('rules', r)
    return {
      added: plan.added,
      updated: plan.updated,
      removed: plan.remove.length,
      purged: plan.purge.length,
    }
  })
}

export interface RuleFilter {
  type?: RuleType
  origin?: RuleOrigin
  activeOnly?: boolean
}

export async function listRules(storage: StoragePort, filter: RuleFilter = {}): Promise<Rule[]> {
  const all = await storage.getAll<Rule>('rules')
  return all
    .filter(
      (r) =>
        (filter.type === undefined || r.type === filter.type) &&
        (filter.origin === undefined || r.origin === filter.origin) &&
        (filter.activeOnly !== true || r.isActive),
    )
    .sort(compareRules)
}

export function loadActiveRules(storage: StoragePort): Promise<Rule[]> {
  return listRules(storage, { activeOnly: true })
}

export async function setRuleActive(
  storage: StoragePort,
  ruleId: string,
  isActive: boolean,
  now = Date.now(),
): Promise<void> {
  const rule = await storage.get<Rule>('rules', ruleId)
  if (!rule) return
  await storage.put('rules', { ...rule, isActive, updatedAt: now })
}

/**
 * 分類完成後累計命中次數。刻意與 classify 分開：classify 必須是純函式，
 * 才能在 transaction 之外安全呼叫（§2.2）。
 */
export async function recordHits(
  storage: StoragePort,
  ruleIds: string[],
  now = Date.now(),
): Promise<void> {
  if (ruleIds.length === 0) return
  await storage.transaction(['rules'], (tx) => bumpHits(tx, ruleIds, now))
}

/** transaction 內累加命中次數。同一個 id 出現 n 次就加 n（匯入時跨紀錄的重複命中照次數算）。 */
export async function bumpHits(tx: Tx, ruleIds: string[], now: number): Promise<void> {
  const counts = new Map<string, number>()
  for (const id of ruleIds) counts.set(id, (counts.get(id) ?? 0) + 1)
  for (const [id, n] of counts) {
    const rule = await tx.get<Rule>('rules', id)
    if (rule) await tx.put('rules', { ...rule, hitCount: rule.hitCount + n, lastHitAt: now })
  }
}
