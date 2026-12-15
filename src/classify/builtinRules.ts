import type { Rule, RuleType } from '@/models/types'
import { basePriority } from './matching'

type Seed = [id: string, type: RuleType, pattern: string, categoryId: string]

/**
 * id 寫死、永不重用：手機上的停用狀態與命中次數靠 id 對回（`syncBuiltinRules`）。
 * 新規則用 `builtin-${type}-${NEXT_BUILTIN_N}`，之後把 NEXT_BUILTIN_N 加 1；刪掉的號碼不再使用。
 */
export const NEXT_BUILTIN_N = 64

/**
 * 起始規則，只求涵蓋最常見的幾類，其餘交給 §6.2 的修正學習長出來。
 *
 * 刻意不收的店家：7-11、全家、萊爾富、OK超商、全聯、家樂福、大潤發。
 * 它們橫跨飲料 / 飲食 / 日用品，猜一個預設值會系統性低估被猜走的那類，
 * 進而污染 §8 的建議排序（§3.3 定案：無品項時直接進待確認）。
 */
const SEEDS: Seed[] = [
  ['builtin-itemKeyword-0', 'itemKeyword', '咖啡', 'drink'],
  ['builtin-itemKeyword-1', 'itemKeyword', '拿鐵', 'drink'],
  ['builtin-itemKeyword-2', 'itemKeyword', '美式', 'drink'],
  ['builtin-itemKeyword-3', 'itemKeyword', '卡布奇諾', 'drink'],
  ['builtin-itemKeyword-4', 'itemKeyword', '奶茶', 'drink'],
  ['builtin-itemKeyword-5', 'itemKeyword', '紅茶', 'drink'],
  ['builtin-itemKeyword-6', 'itemKeyword', '綠茶', 'drink'],
  ['builtin-itemKeyword-7', 'itemKeyword', '珍珠', 'drink'],
  ['builtin-itemKeyword-8', 'itemKeyword', '可樂', 'drink'],
  ['builtin-itemKeyword-9', 'itemKeyword', '果汁', 'drink'],
  ['builtin-itemKeyword-10', 'itemKeyword', '豆漿', 'drink'],
  ['builtin-itemKeyword-11', 'itemKeyword', '礦泉水', 'drink'],

  ['builtin-itemKeyword-12', 'itemKeyword', '便當', 'food'],
  ['builtin-itemKeyword-13', 'itemKeyword', '飯糰', 'food'],
  ['builtin-itemKeyword-14', 'itemKeyword', '炒飯', 'food'],
  ['builtin-itemKeyword-15', 'itemKeyword', '滷肉飯', 'food'],
  ['builtin-itemKeyword-16', 'itemKeyword', '拉麵', 'food'],
  ['builtin-itemKeyword-17', 'itemKeyword', '牛肉麵', 'food'],
  ['builtin-itemKeyword-18', 'itemKeyword', '義大利麵', 'food'],
  ['builtin-itemKeyword-19', 'itemKeyword', '水餃', 'food'],
  ['builtin-itemKeyword-20', 'itemKeyword', '小籠包', 'food'],
  ['builtin-itemKeyword-21', 'itemKeyword', '三明治', 'food'],
  ['builtin-itemKeyword-22', 'itemKeyword', '吐司', 'food'],
  ['builtin-itemKeyword-23', 'itemKeyword', '漢堡', 'food'],
  ['builtin-itemKeyword-24', 'itemKeyword', '壽司', 'food'],
  ['builtin-itemKeyword-25', 'itemKeyword', '沙拉', 'food'],

  ['builtin-itemKeyword-26', 'itemKeyword', '衛生紙', 'daily'],
  ['builtin-itemKeyword-27', 'itemKeyword', '洗髮精', 'daily'],
  ['builtin-itemKeyword-28', 'itemKeyword', '沐浴乳', 'daily'],
  ['builtin-itemKeyword-29', 'itemKeyword', '牙膏', 'daily'],
  ['builtin-itemKeyword-30', 'itemKeyword', '牙刷', 'daily'],
  ['builtin-itemKeyword-31', 'itemKeyword', '洗衣精', 'daily'],
  ['builtin-itemKeyword-32', 'itemKeyword', '洗碗精', 'daily'],
  ['builtin-itemKeyword-33', 'itemKeyword', '垃圾袋', 'daily'],
  ['builtin-itemKeyword-34', 'itemKeyword', '電池', 'daily'],

  ['builtin-itemKeyword-35', 'itemKeyword', '口罩', 'medical'],
  ['builtin-itemKeyword-36', 'itemKeyword', '維他命', 'medical'],
  ['builtin-itemKeyword-37', 'itemKeyword', '感冒藥', 'medical'],
  ['builtin-itemKeyword-38', 'itemKeyword', '酸痛貼布', 'medical'],
  ['builtin-itemKeyword-39', 'itemKeyword', 'OK繃', 'medical'],

  ['builtin-itemKeyword-40', 'itemKeyword', '電影票', 'fun'],
  ['builtin-itemKeyword-41', 'itemKeyword', '門票', 'fun'],

  ['builtin-itemKeyword-42', 'itemKeyword', '參考書', 'education'],
  ['builtin-itemKeyword-43', 'itemKeyword', '講義', 'education'],
  ['builtin-itemKeyword-44', 'itemKeyword', '課程', 'education'],

  ['builtin-itemKeyword-45', 'itemKeyword', '捷運', 'transport'],
  ['builtin-itemKeyword-46', 'itemKeyword', '悠遊卡', 'transport'],
  ['builtin-itemKeyword-47', 'itemKeyword', '加油', 'transport'],
  ['builtin-itemKeyword-48', 'itemKeyword', '汽油', 'transport'],
  ['builtin-itemKeyword-49', 'itemKeyword', '停車', 'transport'],
  ['builtin-itemKeyword-50', 'itemKeyword', '計程車', 'transport'],

  ['builtin-merchant-51', 'merchant', 'Netflix', 'subscription'],
  ['builtin-merchant-52', 'merchant', 'Spotify', 'subscription'],
  ['builtin-merchant-53', 'merchant', 'Disney+', 'subscription'],
  ['builtin-merchant-54', 'merchant', 'YouTube Premium', 'subscription'],
  ['builtin-merchant-55', 'merchant', 'iCloud', 'subscription'],
  ['builtin-merchant-56', 'merchant', 'Apple One', 'subscription'],
  ['builtin-merchant-57', 'merchant', 'ChatGPT', 'subscription'],
  ['builtin-merchant-58', 'merchant', 'Notion', 'subscription'],

  ['builtin-merchant-59', 'merchant', '中油', 'transport'],
  ['builtin-merchant-60', 'merchant', '台塑石油', 'transport'],
  ['builtin-merchant-61', 'merchant', '台灣大車隊', 'transport'],
  ['builtin-merchant-62', 'merchant', '高鐵', 'transport'],
  ['builtin-merchant-63', 'merchant', '台鐵', 'transport'],
]

export function builtinRules(now = Date.now()): Rule[] {
  return SEEDS.map(([id, type, pattern, categoryId]) => ({
    id,
    type,
    pattern,
    matchMode: 'contains' as const,
    categoryId,
    priority: basePriority(type, 'builtin'),
    origin: 'builtin' as const,
    isActive: true,
    hitCount: 0,
    lastHitAt: null,
    createdAt: now,
    updatedAt: now,
  }))
}
