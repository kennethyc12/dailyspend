import { beforeEach, describe, expect, it } from 'vitest'
import { IDBFactory } from 'fake-indexeddb'
import type { Rule } from '@/models/types'
import { builtinRules } from '@/classify/builtinRules'
import { IndexedDbAdapter } from '@/storage'
import {
  listRules,
  loadActiveRules,
  recordHits,
  setRuleActive,
  syncBuiltinRules,
} from '@/services/ruleService'

const NOW = 1_760_000_000_000

describe('ruleService', () => {
  let storage: IndexedDbAdapter

  beforeEach(() => {
    globalThis.indexedDB = new IDBFactory()
    storage = new IndexedDbAdapter()
  })

  it('同步內建規則，重複呼叫不重複寫入', async () => {
    expect(await syncBuiltinRules(storage, NOW)).toEqual({
      added: builtinRules(0).length,
      updated: 0,
      removed: 0,
      purged: 0,
    })
    expect(await syncBuiltinRules(storage, NOW)).toEqual({ added: 0, updated: 0, removed: 0, purged: 0 })
    expect(await storage.count('rules')).toBe(builtinRules(0).length)
  })

  it('依 type 篩選', async () => {
    await syncBuiltinRules(storage, NOW)
    expect((await listRules(storage, { type: 'merchant' })).every((r) => r.type === 'merchant')).toBe(
      true,
    )
  })

  it('停用內建規則：loadActiveRules 不含，資料仍在', async () => {
    await syncBuiltinRules(storage, NOW)
    const [first] = await listRules(storage, { origin: 'builtin' })

    await setRuleActive(storage, first!.id, false)
    const active = await loadActiveRules(storage)
    expect(active.find((r) => r.id === first!.id)).toBeUndefined()
    expect(await storage.get<Rule>('rules', first!.id)).toBeDefined()
  })

  it('recordHits 累計命中次數', async () => {
    await syncBuiltinRules(storage, NOW)
    const rules = await loadActiveRules(storage)
    const target = rules.find((r) => r.pattern === '咖啡')!

    await recordHits(storage, [target.id], NOW + 1)
    await recordHits(storage, [target.id], NOW + 2)

    const after = await storage.get<Rule>('rules', target.id)
    expect(after?.hitCount).toBe(2)
    expect(after?.lastHitAt).toBe(NOW + 2)
  })

  it('recordHits 遇到不存在的 id 不當機', async () => {
    await expect(recordHits(storage, ['nope'])).resolves.toBeUndefined()
  })
})
