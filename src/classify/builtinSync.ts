import type { Rule } from '@/models/types'

export interface BuiltinSyncPlan {
  put: Rule[]
  remove: string[]
  /** 非內建規則（R3：App 不再學規則，還原舊備份帶回來的也清掉）。remove 只放程式碼移除的內建規則。 */
  purge: string[]
  added: number
  updated: number
}

/** 以程式碼為準的欄位；其餘（`isActive`、`hitCount`、`lastHitAt`、`createdAt`）是手機上的狀態，保留。 */
const CODE_FIELDS = ['type', 'pattern', 'matchMode', 'categoryId', 'priority'] as const

function pick<K extends keyof Rule>(r: Rule, keys: readonly K[]): Pick<Rule, K> {
  const out = {} as Pick<Rule, K>
  for (const k of keys) out[k] = r[k]
  return out
}

export function planBuiltinSync(existing: Rule[], desired: Rule[], now: number): BuiltinSyncPlan {
  const current = new Map(existing.filter((r) => r.origin === 'builtin').map((r) => [r.id, r]))
  const purge = existing.filter((r) => r.origin !== 'builtin').map((r) => r.id)
  const wanted = new Set(desired.map((r) => r.id))
  const put: Rule[] = []
  let added = 0
  let updated = 0
  for (const d of desired) {
    const c = current.get(d.id)
    if (!c) {
      put.push(d)
      added++
    } else if (CODE_FIELDS.some((k) => c[k] !== d[k])) {
      put.push({ ...c, ...pick(d, CODE_FIELDS), updatedAt: now })
      updated++
    }
  }
  const remove = [...current.keys()].filter((id) => !wanted.has(id))
  return { put, remove, purge, added, updated }
}
