<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue'
import { THRESHOLD_RANGES, getStorage, isInThresholdRange, type ThresholdRange } from '@/storage'
import type { Settings } from '@/models/types'
import { analyze } from '@/analysis/analyze'
import { KIND_LABEL } from '@/analysis/types'
import { todayIso } from '@/parsing/quickInput'
import { refreshRecords, useRecords } from '@/composables/useRecords'
import { initStorage } from '@/composables/useStorageStatus'
import { handleError } from '@/errors/handleError'
import { updateSettings } from '@/services/settingsService'
import FindingItem from '@/components/FindingItem.vue'
import { ValidationError } from '@/services/entryService'
import { anchorOf, dataUntil, defaultMonth, monthOptions } from '@/views/analysisPeriod'
import { NO_MERCHANT } from '@/models/labels'

const storage = getStorage()
const { records, categories } = useRecords()

const settings = shallowRef<Settings | null>(null)
const showThresholds = ref(false)
const errorMsg = ref<string | null>(null)
const today = todayIso()
/** 使用者選過才有值；records 重新載入時不會被預設值蓋掉。 */
const pickedMonth = ref<string | null>(null)

onMounted(async () => {
  await initStorage()
  await refreshRecords()
  settings.value = (await storage.get<Settings>('settings', 'settings')) ?? null
})

const options = computed(() => monthOptions(records.value, today))
const month = computed({
  get: () => pickedMonth.value ?? defaultMonth(records.value, today),
  set: (v: string) => {
    pickedMonth.value = v
  },
})
const anchor = computed(() => anchorOf(month.value, today))
const until = computed(() => dataUntil(records.value, anchor.value))

const result = computed(() =>
  settings.value
    ? analyze(
        records.value.filter((r) => r.date <= anchor.value),
        categories.value,
        settings.value.thresholds,
        anchor.value,
        Date.now(),
        { period: anchor.value === today ? 'current' : 'past' },
      )
    : null,
)

function monthLabel(key: string): string {
  return `${key.slice(0, 4)} 年 ${Number(key.slice(5, 7))} 月`
}

function shortDate(iso: string): string {
  return `${Number(iso.slice(5, 7))}/${Number(iso.slice(8, 10))}`
}

// 沿用 records 的排序（日期新到舊）；id 找不到的自然略過
const largeRecords = computed(() => {
  const ids = new Set(result.value?.largeExpenses ?? [])
  return records.value.filter((r) => ids.has(r.id))
})

// 與 FindingItem 的 money 相同；出現第三處再抽成共用
function money(n: number) {
  return n.toLocaleString('zh-TW')
}

const others = computed(() => {
  const picked = new Set(result.value?.suggestions ?? [])
  return (result.value?.findings ?? []).filter((f) => !picked.has(f))
})

/** 門檻改動即時重算並存回 settings，下次開啟沿用。 */
async function updateThreshold(f: ThresholdField, raw: string) {
  errorMsg.value = null
  if (!settings.value) return

  const [group, key] = f.path
  try {
    const range = rangeOf(f.path)
    // 空白先擋：Number('') 是 0，而 0 對變異 %、增幅 % 是合法值
    const value = raw.trim() === '' ? Number.NaN : Number(raw)
    if (!isInThresholdRange(value, range)) {
      throw new ValidationError(`${f.label}要填 ${rangeText(range)}`, key)
    }
    const saved = await updateSettings(storage, (s) => ({
      ...s,
      thresholds: {
        ...s.thresholds,
        [group]: { ...(s.thresholds as never as Record<string, object>)[group], [key]: value },
      } as Settings['thresholds'],
    }))
    // 寫入成功才更新畫面：失敗時畫面與重新進頁一致
    if (saved) settings.value = saved
  } catch (err) {
    errorMsg.value = handleError(err, { where: 'AnalysisView.updateThreshold', failed: '門檻儲存失敗' })
  }
}

interface ThresholdField {
  path: [keyof Settings['thresholds'], string]
  label: string
}

const THRESHOLD_FIELDS: ThresholdField[] = [
  { path: ['smallFrequent', 'windowDays'], label: '高頻小額 · 觀察天數' },
  { path: ['smallFrequent', 'smallAmount'], label: '高頻小額 · 單筆上限（元）' },
  { path: ['smallFrequent', 'minCount'], label: '高頻小額 · 最少次數' },
  { path: ['subscription', 'minMonths'], label: '訂閱 · 最少連續月數' },
  { path: ['subscription', 'maxMonthlyOccurrences'], label: '訂閱 · 每月最多次數' },
  { path: ['subscription', 'amountVariancePct'], label: '訂閱 · 金額變異上限（%）' },
  { path: ['monthGrowth', 'growthPct'], label: '月對月 · 增幅門檻（%）' },
  { path: ['monthGrowth', 'minDelta'], label: '月對月 · 最小增額（元）' },
  { path: ['monthGrowth', 'largeAmount'], label: '月對月 · 單筆大額不列入（元）' },
  { path: ['repeatPurchase', 'windowDays'], label: '重複購買 · 觀察天數' },
  { path: ['repeatPurchase', 'minRepeat'], label: '重複購買 · 最少次數' },
  { path: ['suggestion', 'topN'], label: '建議條數' },
]

function rangeOf(path: ThresholdField['path']): ThresholdRange {
  return (THRESHOLD_RANGES[path[0]] as Record<string, ThresholdRange>)[path[1]]!
}

function rangeText(r: ThresholdRange): string {
  return r.max === undefined ? `${r.min} 以上的整數` : `${r.min}–${r.max} 的整數`
}

function thresholdValue(path: ThresholdField['path']): number {
  const groups = settings.value?.thresholds as never as Record<string, Record<string, number>>
  return groups?.[path[0]]?.[path[1]] ?? 0
}
</script>

<template>
  <main class="page">
    <h1>分析</h1>

    <p v-if="errorMsg" class="result warn">{{ errorMsg }}</p>

    <template v-if="result">
      <label class="field period">
        <span>分析月份</span>
        <select v-model="month">
          <option v-for="m in options" :key="m" :value="m">{{ monthLabel(m) }}</option>
        </select>
      </label>
      <p v-if="until" class="hint">資料到 {{ shortDate(until) }}</p>

      <section v-if="result.suggestions.length" class="panel">
        <h2>可以考慮減少的支出</h2>
        <p class="hint">依「每月等值金額」排序，不同性質的支出才能互相比較。</p>
        <ol class="findings">
          <FindingItem
            v-for="f in result.suggestions"
            :key="`${f.kind}:${f.title}`"
            :finding="f"
            :records="records"
          />
        </ol>
      </section>

      <section v-if="others.length" class="panel">
        <h2>其他觀察</h2>
        <ol class="findings">
          <FindingItem
            v-for="f in others"
            :key="`${f.kind}:${f.title}`"
            :finding="f"
            :records="records"
          />
        </ol>
      </section>

      <section v-if="largeRecords.length" class="panel">
        <h2>單筆大額支出</h2>
        <p v-if="settings" class="hint">
          單筆 ${{ money(settings.thresholds.monthGrowth.largeAmount) }} 以上，不列入月對月。
        </p>
        <ul class="large-list">
          <li v-for="r in largeRecords" :key="r.id">
            <RouterLink :to="`/records/${r.id}`">
              {{ r.date }} · {{ r.merchant || NO_MERCHANT }} · ${{ money(r.amount) }}
            </RouterLink>
          </li>
        </ul>
      </section>

      <section v-if="result.insufficient.length" class="panel">
        <h2>還不能分析的項目</h2>
        <ul class="pending-list">
          <li v-for="(i, idx) in result.insufficient" :key="idx">
            <strong>{{ KIND_LABEL[i.kind] }}</strong> — {{ i.message }}
          </li>
        </ul>
      </section>

      <p v-for="(c, i) in result.caveats" :key="i" class="hint caveat">※ {{ c }}</p>

      <section class="panel">
        <button class="toggle" @click="showThresholds = !showThresholds">
          調整判斷門檻 {{ showThresholds ? '▾' : '▸' }}
        </button>
        <template v-if="showThresholds">
          <p class="hint">改完立刻重算，設定會保留。</p>
          <label v-for="f in THRESHOLD_FIELDS" :key="f.label" class="field">
            <span>{{ f.label }}</span>
            <input
              type="number"
              inputmode="numeric"
              step="1"
              :min="rangeOf(f.path).min"
              :max="rangeOf(f.path).max"
              :value="thresholdValue(f.path)"
              @change="updateThreshold(f, ($event.target as HTMLInputElement).value)"
            />
          </label>
        </template>
      </section>
    </template>
  </main>
</template>

<style scoped>
.findings {
  list-style: none;
  counter-reset: item;
}

.pending-list {
  list-style: none;
  font-size: 13px;
  color: var(--c-text-dim);
}

.pending-list li {
  padding: var(--space-1) 0;
}

.large-list {
  list-style: none;
  margin-top: var(--space-2);
  font-size: 13px;
}

.large-list li {
  padding: var(--space-1) 0;
}

.large-list a {
  color: var(--c-text-dim);
}

.caveat {
  margin-top: var(--space-4);
}

.toggle {
  font-size: 15px;
  font-weight: 600;
}

.field {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-top: var(--space-2);
  font-size: 13px;
}

.period {
  margin-bottom: var(--space-1);
  font-size: 15px;
}

.field select {
  padding: var(--space-2);
  border: 1px solid var(--c-border);
  border-radius: 8px;
  background: var(--c-bg);
  color: var(--c-text);
  font-size: 16px;
}

.field input {
  width: 92px;
  padding: var(--space-2);
  border: 1px solid var(--c-border);
  border-radius: 8px;
  background: var(--c-bg);
  color: var(--c-text);
  font-size: 16px;
  text-align: right;
}
</style>
