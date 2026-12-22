import { beforeEach, describe, expect, it } from 'vitest'
import { IDBFactory } from 'fake-indexeddb'
import type { Rule } from '@/models/types'
import { planBuiltinSync } from '../builtinSync'
import { builtinRules } from '../builtinRules'
import { basePriority } from '../matching'
import { IndexedDbAdapter } from '@/storage'
import { setRuleActive, syncBuiltinRules } from '@/services/ruleService'
import { createBackup, readBackup, restoreBackup } from '@/backup/backup'

const T0 = 1_760_000_000_000
const NOW = T0 + 86_400_000

function rule(id: string, pattern: string, categoryId: string, over: Partial<Rule> = {}): Rule {
  return {
    id,
    type: 'itemKeyword',
    pattern,
    matchMode: 'contains',
    categoryId,
    priority: basePriority('itemKeyword', 'builtin'),
    origin: 'builtin',
    isActive: true,
    hitCount: 0,
    lastHitAt: null,
    createdAt: NOW,
    updatedAt: NOW,
    ...over,
  }
}

describe('planBuiltinSync', () => {
  it('程式碼有、手機沒有 → 新增', () => {
    const plan = planBuiltinSync([], [rule('b1', '咖啡', 'drink')], NOW)
    expect(plan).toEqual({
      put: [rule('b1', '咖啡', 'drink')],
      remove: [],
      purge: [],
      added: 1,
      updated: 0,
    })
  })

  it('內容相同不寫', () => {
    const mine = rule('b1', '咖啡', 'drink', { createdAt: T0, updatedAt: T0, hitCount: 5 })
    expect(planBuiltinSync([mine], [rule('b1', '咖啡', 'drink')], NOW)).toEqual({
      put: [],
      remove: [],
      purge: [],
      added: 0,
      updated: 0,
    })
  })

  it('程式碼改了 → 更新內容，保留停用狀態、命中次數與建立時間', () => {
    const mine = rule('b1', '美式', 'drink', {
      isActive: false,
      hitCount: 13,
      lastHitAt: T0 + 1,
      createdAt: T0,
      updatedAt: T0,
    })
    const plan = planBuiltinSync([mine], [rule('b1', '美式咖啡', 'food')], NOW)
    expect(plan.put).toEqual([
      rule('b1', '美式咖啡', 'food', {
        isActive: false,
        hitCount: 13,
        lastHitAt: T0 + 1,
        createdAt: T0,
        updatedAt: NOW,
      }),
    ])
    expect(plan).toMatchObject({ remove: [], added: 0, updated: 1 })
  })

  it.each([
    ['type', { type: 'merchant' as const }],
    ['matchMode', { matchMode: 'exact' as const }],
    ['priority', { priority: 999 }],
  ])('%s 不同也算更新', (_, over) => {
    const mine = rule('b1', '咖啡', 'drink', { createdAt: T0, updatedAt: T0 })
    const plan = planBuiltinSync([mine], [rule('b1', '咖啡', 'drink', over)], NOW)
    expect(plan.put).toEqual([{ ...mine, ...over, updatedAt: NOW }])
  })

  it('程式碼刪掉的內建規則 → 刪除，停用的也刪', () => {
    const mine = [rule('b1', '咖啡', 'drink'), rule('b2', '舊規則', 'food', { isActive: false })]
    const plan = planBuiltinSync(mine, [rule('b1', '咖啡', 'drink')], NOW)
    expect(plan).toEqual({ put: [], remove: ['b2'], purge: [], added: 0, updated: 0 })
  })

  it('非內建規則全進 purge（含停用），不進 remove、不進 put', () => {
    const user = rule('u1', '拿鐵', 'food', { origin: 'userCorrection' })
    const off = rule('u2', '紅茶', 'food', { origin: 'userCorrection', isActive: false })
    const plan = planBuiltinSync([user, off, rule('b1', '咖啡', 'drink')], [rule('b1', '咖啡', 'drink')], NOW)
    expect(plan).toEqual({ put: [], remove: [], purge: ['u1', 'u2'], added: 0, updated: 0 })
  })

  it('只有內建規則時 purge 是空的', () => {
    expect(planBuiltinSync([rule('b1', '咖啡', 'drink')], [rule('b1', '咖啡', 'drink')], NOW).purge).toEqual([])
  })

  it('使用者規則與內建規則 id 相同：使用者那條進 purge，內建規則照樣補上', () => {
    const user = rule('b1', '咖啡', 'food', { origin: 'userCorrection' })
    const plan = planBuiltinSync([user], [rule('b1', '咖啡', 'drink')], NOW)
    expect(plan).toMatchObject({ put: [rule('b1', '咖啡', 'drink')], remove: [], purge: ['b1'], added: 1 })
  })

  it('套用一次後再算一次，沒有任何變化', () => {
    const desired = [rule('b1', '咖啡', 'drink'), rule('b3', '新規則', 'food')]
    const mine = [rule('b1', '拿鐵', 'drink', { createdAt: T0 }), rule('b2', '舊', 'food')]
    const first = planBuiltinSync(mine, desired, NOW)
    const after = [...mine.filter((r) => !first.remove.includes(r.id) && !first.put.some((p) => p.id === r.id)), ...first.put]
    expect(planBuiltinSync(after, desired, NOW + 1)).toEqual({ put: [], remove: [], purge: [], added: 0, updated: 0 })
  })
})

describe('syncBuiltinRules（IndexedDB）', () => {
  let storage: IndexedDbAdapter

  beforeEach(() => {
    globalThis.indexedDB = new IDBFactory()
    storage = new IndexedDbAdapter()
  })

  it('空的資料庫補上全部內建規則；再同步一次不寫入', async () => {
    expect(await syncBuiltinRules(storage, T0)).toEqual({ added: builtinRules(0).length, updated: 0, removed: 0, purged: 0 })
    expect(await syncBuiltinRules(storage, NOW)).toEqual({ added: 0, updated: 0, removed: 0, purged: 0 })
    const all = await storage.getAll<Rule>('rules')
    expect(all).toHaveLength(builtinRules(0).length)
    expect(all.every((r) => r.updatedAt === T0)).toBe(true)
  })

  it('停用的內建規則同步後仍是停用', async () => {
    await syncBuiltinRules(storage, T0)
    await setRuleActive(storage, 'builtin-itemKeyword-0', false, T0)
    await syncBuiltinRules(storage, NOW)
    expect((await storage.get<Rule>('rules', 'builtin-itemKeyword-0'))?.isActive).toBe(false)
  })

  it('還原舊備份後同步：補上缺的、刪掉已移除的、停用狀態保留', async () => {
    await syncBuiltinRules(storage, T0)
    const parsed = await readBackup(await createBackup(storage, T0))
    parsed.data.rules = [
      ...parsed.data.rules
        .filter((r) => r.id !== 'builtin-merchant-63')
        .map((r) => (r.id === 'builtin-itemKeyword-1' ? { ...r, isActive: false } : r)),
      rule('builtin-itemKeyword-999', '已移除', 'food'),
    ]
    await restoreBackup(storage, parsed)

    expect(await syncBuiltinRules(storage, NOW)).toEqual({ added: 1, updated: 0, removed: 1, purged: 0 })
    expect(await storage.get('rules', 'builtin-merchant-63')).toBeDefined()
    expect(await storage.get('rules', 'builtin-itemKeyword-999')).toBeUndefined()
    expect((await storage.get<Rule>('rules', 'builtin-itemKeyword-1'))?.isActive).toBe(false)
    expect(await storage.count('rules')).toBe(builtinRules(0).length)
  })

  it('同步刪掉使用者規則（含停用），內建規則與停用狀態不受影響', async () => {
    await syncBuiltinRules(storage, T0)
    await setRuleActive(storage, 'builtin-itemKeyword-0', false, T0)
    await storage.put('rules', rule('u1', '拿鐵', 'food', { origin: 'userCorrection' }))
    await storage.put('rules', rule('u2', '紅茶', 'food', { origin: 'userCorrection', isActive: false }))

    expect(await syncBuiltinRules(storage, NOW)).toEqual({ added: 0, updated: 0, removed: 0, purged: 2 })
    const all = await storage.getAll<Rule>('rules')
    expect(all.every((r) => r.origin === 'builtin')).toBe(true)
    expect(all).toHaveLength(builtinRules(0).length)
    expect((await storage.get<Rule>('rules', 'builtin-itemKeyword-0'))?.isActive).toBe(false)
  })

  it('使用者規則撞到內建 id：同步後該 id 是內建規則', async () => {
    await storage.put('rules', rule('builtin-itemKeyword-0', '別的', 'food', { origin: 'userCorrection' }))
    await syncBuiltinRules(storage, NOW)
    expect(await storage.get<Rule>('rules', 'builtin-itemKeyword-0')).toMatchObject({
      origin: 'builtin',
      pattern: '咖啡',
    })
  })

  it('還原帶使用者規則的舊備份 → 下一次同步清掉', async () => {
    await syncBuiltinRules(storage, T0)
    const parsed = await readBackup(await createBackup(storage, T0))
    parsed.data.rules = [...parsed.data.rules, rule('u1', '拿鐵', 'food', { origin: 'userCorrection' })]
    await restoreBackup(storage, parsed)
    expect(await storage.get('rules', 'u1')).toBeDefined()

    expect(await syncBuiltinRules(storage, NOW)).toMatchObject({ purged: 1 })
    expect(await storage.get('rules', 'u1')).toBeUndefined()
  })
})
