import type { Rule, RuleType } from '@/models/types'
import { basePriority } from './matching'

type Seed = [id: string, type: RuleType, pattern: string, categoryId: string]

/**
 * id 寫死、永不重用：手機上的停用狀態與命中次數靠 id 對回（`syncBuiltinRules`）。
 * 新規則用 `builtin-${type}-${NEXT_BUILTIN_N}`，之後把 NEXT_BUILTIN_N 加 1；刪掉的號碼不再使用。
 */
export const NEXT_BUILTIN_N = 120

/**
 * App 內不學規則（R3），其餘由 Claude 依使用者的備份補進來。
 *
 * 刻意不收的店家：7-11、全家、萊爾富、OK超商、全聯、家樂福、大潤發。
 * 它們橫跨飲料 / 飲食 / 日用品，猜一個預設值會系統性低估被猜走的那類，
 * 進而污染 §8 的建議排序（§3.3 定案：無品項時直接進待確認）。
 * 品項關鍵字不受此限（依品項判斷，不是替店家猜）。
 * 量販店例外：好市多（§3.3，使用者自己的規則與手改紀錄都是日用品，C3 部分命中時靠它）。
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
  ['builtin-itemKeyword-117', 'itemKeyword', '決明子', 'drink'],
  // 「X-餐飲-茶飲」同時中 餐飲（飲食）與 茶飲（飲料），同長度會 ambiguous；較長的這條勝出
  ['builtin-itemKeyword-78', 'itemKeyword', '餐飲-茶飲', 'drink'],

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
  // 烏龍（飲料）會中烏龍麵；較長的這條勝出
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
  ['builtin-itemKeyword-116', 'itemKeyword', '麥香魚', 'food'],
  // 百貨公司美食街的發票品項常只寫「餐飲」「食品」
  ['builtin-itemKeyword-98', 'itemKeyword', '餐飲', 'food'],
  ['builtin-itemKeyword-99', 'itemKeyword', '食品', 'food'],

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
  ['builtin-itemKeyword-100', 'itemKeyword', '耳塞', 'medical'],

  ['builtin-itemKeyword-40', 'itemKeyword', '電影票', 'fun'],
  ['builtin-itemKeyword-41', 'itemKeyword', '門票', 'fun'],
  // 'CD' 經 norm 轉小寫會中任何含 cd 的字串；載具品名是「(CD)」結尾
  ['builtin-itemKeyword-101', 'itemKeyword', 'CD)', 'fun'],
  ['builtin-itemKeyword-102', 'itemKeyword', '專輯', 'fun'],
  ['builtin-itemKeyword-103', 'itemKeyword', '耳機', 'fun'],

  ['builtin-itemKeyword-42', 'itemKeyword', '參考書', 'education'],
  ['builtin-itemKeyword-43', 'itemKeyword', '講義', 'education'],
  ['builtin-itemKeyword-44', 'itemKeyword', '課程', 'education'],

  ['builtin-itemKeyword-45', 'itemKeyword', '捷運', 'transport'],
  ['builtin-itemKeyword-46', 'itemKeyword', '悠遊卡', 'transport'],
  ['builtin-itemKeyword-47', 'itemKeyword', '加油', 'transport'],
  ['builtin-itemKeyword-48', 'itemKeyword', '汽油', 'transport'],
  ['builtin-itemKeyword-49', 'itemKeyword', '停車', 'transport'],
  ['builtin-itemKeyword-50', 'itemKeyword', '計程車', 'transport'],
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
  ['builtin-itemKeyword-118', 'itemKeyword', '3rd Party In-Apps', 'subscription'],

  ['builtin-merchant-51', 'merchant', 'Netflix', 'subscription'],
  ['builtin-merchant-52', 'merchant', 'Spotify', 'subscription'],
  ['builtin-merchant-53', 'merchant', 'Disney+', 'subscription'],
  ['builtin-merchant-54', 'merchant', 'YouTube Premium', 'subscription'],
  ['builtin-merchant-55', 'merchant', 'iCloud', 'subscription'],
  ['builtin-merchant-56', 'merchant', 'Apple One', 'subscription'],
  ['builtin-merchant-57', 'merchant', 'ChatGPT', 'subscription'],
  ['builtin-merchant-58', 'merchant', 'Notion', 'subscription'],
  ['builtin-merchant-114', 'merchant', 'Anthropic', 'subscription'],

  ['builtin-merchant-59', 'merchant', '中油', 'transport'],
  ['builtin-merchant-60', 'merchant', '台塑石油', 'transport'],
  ['builtin-merchant-61', 'merchant', '台灣大車隊', 'transport'],
  // 2 字會中「…高鐵站分公司」這類店名；改用公司登記名的一段（未經資料驗證）
  ['builtin-merchant-62', 'merchant', '台灣高速鐵路', 'transport'],
  ['builtin-merchant-63', 'merchant', '臺灣鐵路', 'transport'],
  ['builtin-merchant-115', 'merchant', '威摩', 'transport'],

  ['builtin-merchant-119', 'merchant', '好市多', 'daily'],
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
