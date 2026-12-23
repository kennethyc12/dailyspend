# DailySpend 進度交接

> 最後更新：2026-11-17
> 四份文件的分工：
> - [README.md](./README.md) — 這專案是什麼、怎麼跑起來
> - **這份** — 開發進度（按 Phase）、驗收結果、踩過的坑
> - [FEATURES.md](./FEATURES.md) — 做了哪些功能（按功能）、未完成項目
> - [design.md](./design.md) — 設計決策與理由

---

## 現況

**v1 功能全部完成，Phase 1–9 的程式都已寫完並通過真機驗收**，站台上線中，
929 個測試（2026-12-22）、lint 乾淨。最後一塊（拍發票自動帶入品項）於 2026-10-11 完成。

~~接下來**不需要再寫新功能**~~（2026-11-17 第二次審閱後依使用者的回答又做了五批：還原驗證、月總覽、匯入後備份提示、待確認批次指定類別、店家規則學品牌；2026-11-25 全部真機通過）。仍待用真實資料驗收與校準的：Phase 9b 的欄位
解析已有 2 張合規發票解析正確（其中 1 張走過記一筆）、`invoiceKey` 已在載具匯入時確認；分析門檻則還是憑常識設的預設值。

### 狀態總表

| # | 項目 | 狀態 | 真機驗收 | 還缺什麼 |
|---|---|---|---|---|
| 1 | PWA 骨架與安裝閘門 | ✅ | ✅ | — |
| 2 | 儲存層（IndexedDB） | ✅ | ✅ | — |
| 3 | 快速輸入切詞 | ✅ | ✅ | — |
| 4 | 規則分類與修正學習 | ✅ | ✅ | — |
| 5 | 去重鍵與合併 | ✅ | ✅ | 2026-10-14 載具匯入真機驗收：QR 紀錄＋同一張 CSV → 1 筆 |
| 6 | 備份 / CSV / 還原 | ✅ | ✅ | — |
| 7 | 最小 UI | ✅ | ✅ | — |
| 8 | 分析 | ✅ | ✅ | 兩三週真實資料校準門檻 |
| 8+ | 編輯 / 刪除紀錄 | ✅ | ✅ | — |
| 9a | 拍照管線 | ✅ | ✅ | — |
| 9a+ | 發票樣本蒐集 | ✅ | ✅ | — |
| 9b-1 | QR library 選型 | ✅ | ✅ | — |
| 9b-2 | 欄位解析 + 接進記帳 | ✅ | ✅ | 合規發票已在記一筆解出品項；存檔路徑的 `invoiceKey` 在 2026-10-14 載具匯入驗收時確認能和 CSV 合併 |
| 9b-3 | 驗收：20 張真實發票 100% | ⏳ | — | 20 張實拍 |
| B1 | 頁面測試基礎設施 | ✅ | — | 5 個 view 層 bug 以 `it.fails` 標記，等 B3 修 |
| B2 | 日期／品項／多張發票／還原的資料修正 | ✅ | ✅ | 真機上「還原寫到一半失敗」的回滾未驗（接受的風險） |
| B2.1 | 發票品項的小數數量／單價 | ✅ | ✅ | — |
| B0 | 移除依中文編碼參數產生的錯誤提示 | ✅ | —，由單元測試涵蓋 | — |
| B0.1 | 表頭總計額 0 視為沒有記載，請使用者輸入金額 | ✅ | —，由單元測試與頁面測試涵蓋 | — |
| B3a | 編輯頁：含空白品名被拆開、清空金額存成 $0、其他動作蓋掉未存的修改 | ✅ | ✅ | — |
| B3b | 記一筆頁：讀到發票只剩一條存檔路徑、讀取中鎖定、讀不到時有提示、無表頭要填日期 | ✅ | ✅ | — |
| B4 | design.md §5.4 規格與實作一致（D2a、D2b、D2c，以及「部分成功」條） | ✅ | —，由單元測試涵蓋 | — |
| C1 | 載具 CSV（發票存摺格式）parser | ✅ | —，由單元測試涵蓋（沒有畫面） | 寫入與匯入頁在 C2 |
| C1.5 | 重複購買排除 ≤ 0 的品項、次數以紀錄計 | ✅ | —，由單元測試涵蓋（沒有畫面） | — |
| C2a | 載具匯入的預覽與一次寫入（service 層） | ✅ | —，由單元測試涵蓋（沒有畫面） | — |
| C2b | 備份頁的載具 CSV 匯入 | ✅ | ✅ | 2026-10-14 真機驗收 12 項全過 |
| B4.1 | 店家與發票日期補好後，待確認原因自動解除 | ✅ | ✅ | 2026-10-14 真機：新建缺店家紀錄，編輯補上店家與品項後離開待確認頁 |
| B4.2a | 待確認卡分成「確認」與「確認並記住規則」 | ✅ | ✅ | 2026-10-14 真機 3 項全過：多品項改類別卡片不消失、記住後逐項指定並完成確認、只按「確認」不學規則、「確認並記住」出現「已記住」且設定頁看得到 |
| B4.2b-1 | 待確認卡顯示原始輸入與照片縮圖 | ✅ | ✅ | 2026-10-15 真機 6 項全過：原始輸入照原字顯示、附照片的卡有縮圖、確認一張不影響其他縮圖、載具／QR 卡不顯示原始輸入、切分頁回來縮圖照常、既有確認／記住／逐項／刪除不變 |
| B4.2b-2 | 待確認卡就地編輯欄位，確認時和類別、規則一起寫入 | ✅ | ✅ | 2026-10-15 真機 8 項全過：完成修改不寫入、補店家不自動離開、改店家重分類、改品項後逐項指定、放棄修改、取消修改、金額空白擋下、編輯頁照舊 |
| B5a | 錯誤處理分工：非預期錯誤一定進錯誤紀錄 | ✅ | ✅ | 2026-10-16 真機驗收通過：預期錯誤顯示「情境：原因」不跳橫幅、還原壞檔「讀取失敗：…」、照片處理失敗跳「發生非預期的錯誤」並留在設定頁、設定頁文案、一般操作不受影響 |
| B5b | 設定頁、分析頁與儲存層初始化的錯誤分工，修好照片壓縮存不進去 | ✅ | ✅ | 2026-10-16 真機驗收通過：照片壓縮兩欄都存得住、改參數後 QR 仍讀得到、設定頁規則／樣本操作與分析頁門檻不跳橫幅、環境檢查正常 |
| settings-write | settings 寫入讀新鮮值，分析頁寫入成功才更新畫面 | ✅ | ✅ | 2026-10-17 真機驗收通過：分析頁改門檻後重新進頁仍保留、設定頁快速連改照片壓縮三欄重新進頁都保留、備份後「上次備份」更新 |
| B6a | 分析門檻合法範圍、無效輸入提示、修回已存的壞值 | ✅ | ✅ | 2026-10-17 真機驗收通過：分析頁正常打開、清空最少連續月數出現範圍提示且值不變不跳橫幅、建議條數 0 被擋、增幅門檻 0 存得進去、其他門檻照常保留 |
| B6b | 分析頁佐證紀錄就地展開、連到編輯頁；編輯頁返回回到原頁 | ✅ | ✅ | 2026-10-17 真機驗收通過：依據可展開與收合且日期新到舊、點進編輯頁後返回回到分析頁、從紀錄頁進來返回紀錄頁、重開後返回紀錄頁、刪除後到紀錄頁、依據那一行外觀不變 |
| B7a | `initStorage` 呼叫後保證完成一次完整執行、寫回 persistGranted 不蓋掉並行寫入、還原後紅點立刻更新 | ✅ | ✅ | 2026-10-18 真機驗收通過：冷啟動直接進分析頁正常、記一筆「準備中…」沒有明顯變長、備份後上次備份更新、還原含待確認的備份後紅點立刻正確 |
| backup-reminder | 記帳頁補回備份提醒橫幅（Phase 7 起遺失），點了進備份頁 | ✅ | ✅ | 2026-10-18 真機驗收通過：符合條件時記帳頁出現橫幅、點了進備份頁、完整備份後回記帳頁消失、取消分享時仍在、亮色暗色都清楚 |
| B7b | 刪沒在用的 port 與設定項（D4），`invoiceKey` 改用共用日期檢查 | ✅ | ✅ | 2026-10-22 真機驗收通過：記一筆文字存檔、分析頁、設定頁、匯出備份正常，錯誤紀錄沒有新增 |
| B7c | 「（無店家）」抽常數；沒有類別的紀錄改叫「未分類」，「待確認」只指狀態 | ✅ | ✅ | 2026-10-22 真機驗收通過：待確認卡「確認（目前為 未分類）」、確認後紀錄頁只剩「未分類」、待確認中顯示「未分類 · 待確認」、搜「未分類」找得到、CSV 類別欄是「未分類」、「（無店家）」照常顯示 |
| B8 | 文件、註解與畫面提示對齊現況 | ✅ | ✅ | 2026-10-22 真機驗收通過：記一筆沒有總計額的發票顯示新提示、斷行正常；QR 實驗室頁說明文字是新說法 |
| same-name-items | 編輯品項時同名品項各自保留數量、金額與分類 | ✅ | ✅ | 2026-10-23 真機驗收通過：載具匯入含同名品項的紀錄加一行品項後，兩個同名品項的數量與金額不變 |
| entryservice-tz-test | 「昨天」前綴測試改用本地日期，台北清晨不再必紅 | ✅ | — | 只改測試，不需真機；`TZ=Asia/Taipei` 與 `TZ=UTC` 全套皆 625 passed |
| bulk-delete | 紀錄頁多選刪除，刪除前強制存保險備份 | ✅ | ✅ | 2026-10-26 真機驗收通過：勾選與點整列、全選目前結果、底部列不被分頁列蓋住、確認區塊文案與捲動、iOS 分享保險備份與取消、刪除後回饋與紅點、用保險備份還原。「改搜尋關鍵字後勾選清空」用中文輸入法時勾勾似乎仍在，jsdom（含模擬組字）重現不出來，記 ticket 待重現。2026-12-09 起保險備份可略過，見 bulk-delete-skip-backup |
| prepare-files | 備份頁匯入或還原後重組匯出檔失敗時，不再能匯出重組前的舊檔 | ✅ | ✅ | 2026-10-29 真機驗收通過：進備份頁兩鈕可匯出、匯入載具 CSV 後匯出的 CSV 含匯入的紀錄、完整備份存檔成功且上次備份更新。組檔失敗的情境由頁面測試與突變 M1–M8 涵蓋 |
| record-edit-categories | 直接開啟編輯頁（例如在編輯頁按「有新版本 → 更新」）時，類別選單是空的、目前類別顯示 id | ✅ | ✅ | 2026-10-29 真機驗收通過：停在編輯頁按「有新版本 → 更新」後仍在編輯頁，目前類別顯示名稱、選單可改分類且寫入；從紀錄頁進編輯頁改分類正常 |
| hardening | 還原時逐筆驗證備份內容；CSV 文字欄位加公式前綴；文件對齊現況 | ✅ | ✅ | 2026-11-24 真機驗收通過：匯出最新完整備份後選回該檔，預覽正常（真實資料沒有被新驗證擋下）；匯出 CSV 用 Numbers 開，一般資料正常 |
| month-overview | 紀錄頁頂端「本月」總覽：筆數、總額、其中幾筆待確認、各類別小計 | ✅ | ✅ | 2026-11-24 真機驗收通過：紀錄頁頂端出現「本月 · 11 月」、筆數與總額對得上、待確認那行與類別小計正常、搜尋與選取時數字不變、間距可接受 |
| import-backup-hint | 匯入載具 CSV 完成後提示順手完整備份 | ✅ | ✅ | 2026-11-24 真機驗收通過：匯入一份 CSV 後底部訊息有提示；按完整備份後提示消失 |
| pending-bulk-confirm | 待確認頁多選後一次指定類別並確認，不學規則 | ✅ | ✅ | 2026-11-25 真機驗收通過：選取、勾選同類、選類別、確認 N 筆後卡片消失、紅點減少、紀錄頁類別正確；有其他原因的卡勾不了；底部列不擋最後一張卡 |
| rule-pattern | 記住店家時學品牌，同品牌分店都命中 | ✅ | ✅ | 2026-11-25 真機驗收通過：待確認頁多品項載具發票按「略過，只記住店家」，提示顯示品牌、設定頁「我修正的」新規則是品牌名 |
| pending-polish | 待確認批次確認小修：失敗訊息不說錯、確認後清掉類別、略過文案、工具列停用一致 | ✅ | ✅ | 2026-11-25 真機驗收通過：批次確認後底部類別回到「請選擇」 |
| bulk-delete-skip-backup | 多選刪除的保險備份改成可略過（「不存備份，直接刪除 N 筆」） | ✅ | ✅ | 2026-12-09 真機驗收通過：略過直接刪不跳分享面板、存下保險備份後略過按鈕消失、取消重進又出現、按鈕不擠不易誤觸 |
| analysis-anchor | 分析頁可選月份，預設最後一筆資料的月份；月底基準日比上月整月 | ✅ | ✅ | 2026-12-15 真機驗收通過：預設 11 月與「資料到 11/30」、11 月月對月整月比較、10 月與 9 月的過去月份措辭、選月後改門檻不跳回、選單在手機上正常 |
| large-expense | 單筆大額（預設 ≥ 10,000）不列入月對月，另列「單筆大額支出」 | ✅ | ✅ | 2026-12-15 真機驗收通過：11 月建議不再由修車主導、其他的結論有排除註記、大額區塊列修車並可點進編輯頁、10 月不出現區塊、門檻調高區塊消失 |
| builtin-sync | 內建規則跟著程式碼同步；修正學習不改內建規則 | ✅ | ✅ | 2026-12-16 真機驗收通過：內建仍 64 條、命中次數不變；停用後重開仍停用；改「咖啡」類別另建使用者規則、內建不變、下一筆分到新類別 |
| builtin-content | 內建規則依真實資料擴充到 116 條 | ✅ | ✅ | 2026-12-16 真機驗收通過：內建 116 條、台灣高速鐵路沿用命中次數；「某店 凍頂烏龍茶」→ 飲料、「某店 豚骨烏龍麵」→ 飲食 |
| subscription-split | 同店多種訂閱依品項拆開偵測 | ✅ | ✅ | 2026-12-21 真機驗收通過：分析頁看 11 月，「訂閱與固定支出」多一條「店名 · Digital Storage」，依據 3 筆；原本 4 條不變 |
| foreign-currency | 外幣店家進待確認、改過的載具紀錄重新匯入不再衝突 | ✅ | ✅ | 2026-12-21 真機驗收通過：三筆 Anthropic 改成帳單上的台幣並確認；重新匯入同一份 CSV，三筆都是「已存在」、不回待確認 |
| partial-match-fallback | 多品項發票品項命中不到一半時改用店家規則 | ✅ | ✅ | 2026-12-22 真機驗收通過：快速輸入「好市多 麥茶 拖鞋 毛巾 500」→ 日用品（之前會是飲料），看完刪掉；原本的好市多紀錄類別不變 |
| no-app-learning | 規則不在 App 內學，同步清掉非內建規則，補 4 條內建規則 | ✅ | ✅ | 2026-12-22 真機驗收通過：先匯出備份再更新；設定頁只剩內建 120 條、沒有篩選與刪除；待確認卡只有確認／修改／刪除；編輯頁改類別顯示「已更新分類」；「好市多 麥茶 拖鞋 毛巾 500」→ 日用品（看完刪掉）；還原備份後仍是 120 條 |
| ci-no-audit | CI 的 `npm ci` 不跑 audit | ✅ | 不需要（沒有畫面） | 2026-12-23 達標：連續 3 次 run 的 npm ci 為 3／4／4 秒（原中位數 46 秒），整體 73／65／72 秒（原 108 秒） |
| ci-docs-skip | 只改 `.md` 的 push 不觸發 CI | ✅ | 不需要（沒有畫面） | 含 `.yml` 的 push 照常部署成功（`99a5681`）；本紀錄 commit 只改 `.md`，用來驗證不觸發 |

---

## 重要連結

| 項目 | 位置 |
|---|---|
| 線上站台 | https://kennethyc12.github.io/dailyspend/ |
| Repo | https://github.com/kennethyc12/dailyspend |
| CI | https://github.com/kennethyc12/dailyspend/actions |

iPhone 上要從**主畫面圖示**開啟，不要用 Safari 分頁（App 會擋住，這是刻意的，見 design.md §13.1）。

---

## 已完成

### Phase 1 — PWA 骨架與安裝閘門 ✅

- Vite + Vue 3 + TypeScript + vue-router（hash 模式）
- `vite-plugin-pwa`：manifest、service worker、更新提示橫幅
- standalone 偵測與安裝引導頁，非 standalone 時完全擋住功能
- GitHub Actions 自動部署到 GitHub Pages

**真機驗收通過**：安裝閘門正確擋住 Safari 分頁、主畫面 App 判定為 standalone、service worker 可用。

### Phase 2 — 儲存層 ✅

- `StoragePort` 介面，簽章不含任何 IndexedDB 型別
- `IndexedDbAdapter` 實作
- schema v1：5 個 store，`records` 含 `by_invoiceKey` unique sparse index
- 12 個內建類別 + settings 門檻值，首次開啟 seed
- **15 個測試全過**

**真機驗收通過**：資料庫開啟成功、12 個類別就位、`persist()` 回傳 **true**、Blob 往返位元組一致且 MIME 保留。

### Phase 3 — 快速輸入切詞 ✅

- `parseQuickInput`：金額由後往前取最後一個數字 token、店家取首 token、
  中間為品項、日期前綴選配
- §4.3 純數字 token 保護：中間出現 `55` 時移除並轉待確認，不產生名叫「55」的品項
- 全半形正規化、店家字典比對（不分大小寫）
- **52 個剖析測試全過**，20 筆語料庫 20/20 = 100%（門檻 95%）

**抓到一個真 bug**：`7-11` 原本被當成「7 月 11 日」吃掉。日期前綴的比對改成不對稱——
斜線允許單位數（`10/3`），破折號要求補零兩位（`09-28`），所以 `7-11` 是店家。
已納入回測語料庫。

### Phase 4 — 規則分類與修正學習 ✅

- `RuleClassifier` 實作 `ClassifierPort`，§6.1 五條分支齊備
- 規則優先序：itemKeyword/userCorrection 400 → merchant/builtin 100，
  同層再比 pattern 長度、createdAt
- `planCorrection` 實作 §6.2 四種情境，**多品項改整筆時不自動學品項規則**
- 規則 CRUD：builtin 只能停用、userCorrection 可刪、`recordHits` 累計命中（R3 2026-12-22：修正學習與刪除移除，只剩停用與命中）
- 64 條內建規則（51 品項 + 13 店家），**刻意不含超商與量販店**（§3.3）（R2 後現為 116 條：101 品項 + 15 店家）
- **42 個測試全過**

補定了四處 v0.2 的規格缺口，都寫回 design.md：`Rule.isActive`、
「全部命中但類別分歧」歸入多數決、ambiguous 判定要看 priority、
`ClassifyOutput` 加 `pendingReasons`。

### Phase 5 — 去重鍵與合併 ✅

- `buildInvoiceKey`：民國年 + 期別起始月 + 號碼，例如 `11509-AB12345678`。
  **唯一的產生點**，因為它是 unique index 的 key
- `mergeRecords`：§7.3 欄位級合併，另回報 `discardedPhotoId` /
  `needsReclassify` / `conflicts`
- `saveRecord`：§7.2 寫入判斷，`ConstraintError` 作為最後防線會重讀再合併
- **35 個測試全過**，含「載具匯入去重後重複筆數 0」與「跨年度同號碼視為兩筆」

補定三處規格缺口：號碼格式不做嚴格驗證（樣本未到）、§7.3 第一列的矛盾、
`user` 優先序只適用於 `categoryId`。

### Phase 6 — 備份 / CSV 匯出 / 還原 ✅

- CSV 匯出：UTF-8 with BOM、欄位依 §11、支援日期區間
- 完整備份 zip：`manifest.json` + `data.json` + `photos/<id>.bin`
- 還原**強制兩步驟**：`prepareRestore()` 會一併產出當前資料的保險備份，
  存下它之前「確認覆寫」按鈕是 disabled
- Web Share 優先，`AbortError` 視為取消而非失敗，其他錯誤退回 `<a download>`
- 7 天備份提醒；從未備份時累積到 20 筆才開始提醒（Phase 7 `4045778` 起畫面上消失，backup-reminder 補回）
- `StoragePort` 補上 `clear()`
- **26 個測試全過**，含完整來回（匯出 → 清空資料庫 → 還原後照片位元組一致）

**iOS 限制的處理**：`navigator.share` 必須在使用者手勢的同步呼叫鏈內，
所以進入備份頁時就把 CSV 與 zip 都組好，按鈕只負責呼叫。等按下去才 await
組檔會讓 iOS 擋掉分享。

**真機抓到一個 Vitest 抓不到的 bug**：還原按下去完全沒反應。原因是
`restorePreview` 放在 `ref()` 裡，深層代理把每筆 record 變成 Proxy，
而 IndexedDB 的 structured clone 不接受 Proxy。fake-indexeddb 的實作會
接受，所以單元測試全綠。改用 `shallowRef` 並補上錯誤顯示後通過。

### Phase 7 — 最小 UI ✅

- 四個分頁：記帳 / 紀錄 / 待確認（紅點數字）/ 設定
- `entryService.createFromText`：把 §9 的流程串成一條
  （剖析 → 分類 → 去重 → 存檔 → 累計規則命中）
- 待確認頁逐條列出所有 `pendingReasons`；多品項改整筆時就地展開逐項指定面板
- 設定頁有規則清單（§6.3），可停用內建、刪除修正學來的規則
- **15 個新測試**，涵蓋整條 pipeline 與 §6.2 在真實流程中的四種情境

**第一次啟動要鎖住輸入**：seed 沒跑完就送出會拿到空規則集，每筆都變待確認。
輸入框在 `initStorage()` 完成前是 disabled。

**真機驗收通過**：記帳 → 待確認 → 修正 → 同品項再記一次直接分對，
整條修正學習迴路成立。

所有 async handler 都有 try/catch 並顯示錯誤——Phase 6 的教訓。

### Phase 8 — 分析 ✅

- 四條規則：高頻小額、訂閱與固定支出、月對月暴增、同類重複購買
- 全部換算成「每月等值金額」才排序，不同性質的支出因此可以互相比較（§8.3）
- 冷啟動：資料不足時顯示「還需 N 天 / 再記 N 筆」，分析頁永遠有內容
- 門檻可在分析頁即時調整並重算，設定會存回 settings
- 每條結論都附 `evidence.recordIds`，有測試斷言不得為空
- **27 個測試全過**

補定四處規格缺口（design.md §8.5）：訂閱的連續月份改用「最長連續區段且仍在進行」、
上期為 0 時視為新增支出、「上月有紀錄」指整月而非同期、
重複購買的品項金額用單據總額分攤並標記為估算。

**真機驗收通過**。但門檻參數仍是憑常識設的預設值，需要真實資料回頭校準。

### Phase 8 之後：編輯 / 刪除紀錄 ✅

原本的 Phase 拆分漏了這塊——待確認佇列只處理 pending 的紀錄，一旦確認就
改不動，打錯金額的唯一補救是還原備份。

- 紀錄頁點任一筆進入編輯頁：日期、店家、金額、品項、備註、類別皆可改，可刪除
- 店家或品項變動時重跑分類，但使用者指定過的類別不動（與 §7.3 同一原則）
- 改日期會重算 `invoiceKey`，維持「唯一產生點」的保證
- 金額限制為非負整數，日期限制 `YYYY-MM-DD`
- **10 個新測試**

**真機驗收通過**（2026-10-09）。

### Phase 9a — 拍照管線 ✅

Phase 9 拆成兩半，不依賴樣本的先做。

- 記帳時可附發票照片，編輯頁可更換/移除，列表顯示 📷 標記
- `compressPhoto()`：長邊縮放 + JPEG，產出原圖與縮圖
- **壓縮參數做成可調**（設定頁），因為壓太狠可能讓 QR 解不出來，待實測
- `settings` 新增欄位時自動補鍵（`migrateSettings`），不必寫 migration
- **16 個新測試**

兩個刻意的決定：附照片**不會**把 `sourceType` 改成 `'photo'`（照片只是證據，
金額仍是手打的，不該升級 merge 優先序）；EXIF 方向必須套用，否則 iPhone
拍的照片會躺著存進去。

**真機驗收通過**（2026-10-11，與樣本蒐集一起驗）。

### Phase 9a 之後：發票樣本蒐集 ✅

Phase 9a 留下一個洞：照片只能附在「有金額的紀錄」上，所以想單純蒐集 QR
樣本時反而存不了檔——而樣本正是 Phase 9b 唯一的阻塞項。

- **只存成樣本**（記一筆頁的照片預覽區）：照片寫進 `photos` store，不建紀錄
- 樣本的定義是「沒有任何紀錄的 `photoId` 指向它」。不加旗標是因為
  `removePhoto` 與 `deleteRecord` 都會連帶刪照片，孤兒照片只從這條路徑產生；
  樣本之後被附到紀錄上也會自動從清單消失。不動 schema、不用 migration
- 設定頁新增「發票樣本」清單：縮圖、拍攝時間、尺寸與大小，可刪除
- 拍照入口改成兩個 input：帶 `capture="environment"` 的直開相機，不帶的才跳
  相簿。iOS 上只要有 `capture` 就**只給相機、沒有相簿選項**，所以必須分兩個
- **4 個新測試**

備份 zip 本來就會帶出所有 `photos`，樣本不需要額外的匯出路徑，原檔在
`photos/<id>.bin`。

已知限制：從相簿選舊照片時 `capturedAt` 是匯入時間，不是拍攝時間——
`compressPhoto` 用 `Date.now()`，EXIF 時間在 `createImageBitmap` 之後拿不到。

**真機驗收通過**（2026-10-11）：照片方向正確、相簿來源可選、列表出現 📷、
設定頁看得到樣本、用量有增加。

### Phase 9b — QR 辨識 ✅ 程式完成（待真實發票驗收）

§5.2 的判準是「能不能一次拿到一張圖裡的左右兩個 QR」。兩套都裝起來實測，
**定案 zxing-wasm 3.1.5，jsQR 已移除。**

合成圖（zxing writer 產的並排雙碼）先驗能力，再用真實發票照片驗成功率與耗時：

| 壓縮設定 | 大小 | zxing | jsQR（全圖 / 左 / 右） |
|---|---|---|---|
| 樣本存檔版 | 232 KB | **2 個** · 41 ms | 2 個（0 / 1 / 1）· 183 ms |
| 1600px / q0.8（現行預設） | 232 KB | **2 個** · 15 ms | 2 個（0 / 1 / 1）· 141 ms |
| 1600px / q0.6 | 167 KB | **2 個** · 12 ms | 2 個（0 / 1 / 1）· 120 ms |
| 1200px / q0.8 | 158 KB | **2 個** · 8 ms | 2 個（0 / 1 / 1）· 64 ms |

jsQR 比文件原本的假設更差：不是「單張單碼、取第一個就好」，而是兩碼並排時
locator 被另一半干擾、整張失敗——合成圖與真實照片都是 0。它非切圖不可，而
切分點正是想避免的不確定性來源。zxing 還全面較快，最慢一次仍快於 jsQR 最快
一次，即使 zxing 的耗時含 JPEG 解圖、jsQR 的不含。

**順帶解除一個風險**：現行壓縮預設（1600px / q0.8）解得動，§5.2.1 標記
「沒驗證過」的那條可以劃掉，預設不動。

- `src/recognize/qrDetect.ts`：偵測本體，**不是** `RecognizerPort` 實作
- `/qr-lab`（設定頁 →「發票樣本」→ 連結）：四種壓縮設定各跑一次，列出碼數、
  耗時、payload 的文字/hex/Big5。選型定案後留著，~~因為欄位切法要看真實 payload~~ 用來看新樣本的原始 payload（B8，2026-10-22）
- **5 個測試**，合成圖的斷言在 `qrDetect.test.ts`，不是一次性手測
- 路由 lazy 載入，主 bundle 沒變大（151 kB）；wasm 950 KB 進 precache，
  安裝時多下載約 1.2 MB——離線解不了碼的話這個 App 的前提就破了

兩個量測瑕疵記著：表格第一列不是相機原圖（樣本存檔前已壓過），wasm 載入顯示
2 ms 是模組已在記憶體的數字。樣本數 1 張——再多拍只會修正成功率，不會翻盤。

**第 ④⑤ 步已完成（2026-10-11）**：拍照或選相簿後自動讀 QR，讀到就把品項帶進
記一筆頁，補上店家（與金額）即可存檔，走的是跟手輸同一條去重與分類路徑。

- `einvoicePayload.ts`：結構判別 + `parseEInvoicePayload()`（合併左右 payload、
  跳過表頭後的四個中繼欄位、容忍湊不成三元組的尾巴並留下說明）
- `invoiceService.ts`：`createFromInvoice()`，§5.4 的失敗處理都在這裡
- 記一筆頁新增發票面板；wasm 在進頁時背景暖機（冷啟動 1 秒，實機實測）
- **29 個新測試**

**金額只採信左方 QR 的總計額**，不從品項加總推算。品項第三欄的語意與證據見
design.md §5.3。沒有總計額時由使用者輸入，沒填就不給存。

**當時還缺的（B8 更正：已補齊）**：2026-10-12 起已有合規左方 QR 的實拍樣本，號碼、日期、總計額都解析正確；
~~但從照片**存檔**的路徑還沒用合規發票走過，§7.1 的 `invoiceKey` 也還沒在真機上驗證。~~ 2026-10-14 載具匯入驗收時已確認存檔路徑的 `invoiceKey` 能和 CSV 合併（B8，2026-10-22）。

### 工程基礎：全域錯誤處理 + ESLint ✅

**全域錯誤處理**（`src/errors/`）

- `app.config.errorHandler` + `unhandledrejection` + `window.error` 三個入口
- 漏網的錯誤會跳紅色橫幅，並留在設定頁（最近 20 筆）
- iPhone 上看不到 console，所以錯誤必須留在 App 裡才除得了錯
- 這是**安全網不是替代品**：能在 handler 裡處理的仍然要在那裡處理，
  因為只有那裡知道該顯示什麼訊息
- 9 個測試

**ESLint**（`eslint.config.js`）

目的不是統一風格，是抓 bug。核心是三條型別感知規則：

| 規則 | 擋掉什麼 |
|---|---|
| `no-floating-promises` | 沒 await 也沒 catch 的 Promise → 「按鈕沒反應」 |
| `no-misused-promises` | 把 async function 傳給預期同步回呼的地方 |
| `await-thenable` | await 一個不是 Promise 的值 |

已實測：把 Phase 6 那種 bug 形狀寫進檔案，lint 確實擋下。

刻意關掉 `no-unnecessary-condition` 與 `no-non-null-assertion`——前者會跟
「防禦舊版 Safari 沒有的瀏覽器 API」打架，後者在 `noUncheckedIndexedAccess`
下是慣用寫法。32 個警告會讓人忽略整份輸出。

**順手修到一個真的**：`quickInput.ts` 的正規表示式裡是字面的全形空白
（U+3000），在原始碼中完全看不見。功能正常，但沒人看得出那是什麼。

CI 加上 `npm run lint`，`package.json` 加上 `engines: node >=22`。

**真機驗收通過**（2026-10-09）：設定頁顯示「未處理錯誤 0 筆」。

### 2026-10-12 全專案審閱後的修正（B1 / B2 / B2.1）✅

審閱找出 view 層與 parser 層多條會默默存錯資料的路徑，依嚴重度分批修。每批都在
乾淨 clone 驗證後以 `--ff-only` 推進 `main`（不開 PR）。B1 以「拿掉 `it.fails` 後
5 個都紅在目標斷言」為證據；B2、B2.1 另做突變驗證。修了什麼、
為什麼這樣決定、驗證結果都寫在各自的 commit message，這裡只記驗收。

- **B1**（`5344528`）：頁面測試基礎設施。#1 #2 #3 #4 #12a 寫成 `it.fails`，由 B3 修
- **B2**（`4e78b85`）：日期依真實月份天數驗證、不存在的日期前綴擋下、金額後的字
  併進品項、保存 `rawInput`、多張發票整張不帶入、還原前驗證備份結構
- **B2.1**（`35e5746`）：實拍合規發票的單價是 `370.0`，原本三個品項全被略過

真機驗收（2026-10-12，iPhone）：

| 項目 | 結果 |
|---|---|
| `2/29 全家 55` 被擋下（同時確認手機是新版） | ✅ |
| `全家 咖啡 55 麵包` 轉待確認、顯示新文案 | ✅ |
| `全家 咖啡 55 元` 存成已確認 | ✅ |
| `24/7` 開頭被擋下 | ✅ |
| 發票面板店家欄按 Enter | 移到 B3 驗收（白巷子讀不到 QR，沒有面板可測） |
| 還原壞掉的備份 | 由自動測試覆蓋：`backup.test.ts`「備份檔驗證」「commit 中途寫入失敗時整批回滾」、`BackupView.test.ts` 兩支；iOS 選檔流程 Phase 6 已驗 |
| B2.1：炙燒明太子那張在記一筆解出 3 個品項、沒有「略過」「湊不成」 | ✅ |

### Commit 紀錄

```
beb1fe6 feat(bulk-delete): 紀錄頁多選刪除，刪除前強制存保險備份
0bc9b22 記錄 entryservice-tz-test 完成
02b3763 記錄 same-name-items 真機確認通過
5960912 fix(entryservice-tz-test): 「昨天」前綴測試改用本地日期，台北清晨不再必紅
5895a0e 記錄 B8 真機確認通過
29abfb5 fix(same-name-items): 編輯品項時同名品項各自保留數量、金額與分類
333a9ac 記錄 B7c 真機確認通過
fa21d8b docs(b8): 文件、註解與畫面提示對齊現況
fcbaab7 記錄 B7b 真機確認通過
a505305 refactor(b7c): 「（無店家）」抽成 NO_MERCHANT 常數
60ce50b fix(b7c): 沒有類別的紀錄改叫「未分類」，「待確認」只指狀態
f97790a 記錄 backup-reminder 真機確認通過
251c731 refactor(b7b): 刪掉沒在用的 port 與設定項（D4），invoiceKey 改用共用日期檢查
a5b1b19 fix(backup-reminder): 記帳頁補回備份提醒橫幅，點了進備份頁
b9bd13e 記錄 B7a 真機確認通過
5e828fb fix(b7a): initStorage 呼叫後保證完成一次完整執行，寫回 persistGranted 不再蓋掉並行寫入，還原後紅點立刻更新
851d107 記錄 B6b 真機確認通過
85c3363 feat(b6b): 分析頁的佐證紀錄可以展開並點進編輯頁，編輯頁返回回到原頁
edb94f3 記錄 B6a 真機確認通過
543dee4 fix(b6a): 分析門檻加上合法範圍，擋下無效輸入並修回已存的壞值
22e2cbf 記錄 settings-write 真機確認通過
8b18390 fix(settings-write): settings 寫入改在同一個 transaction 讀新鮮值，分析頁寫入成功才更新畫面
a066734 記錄 B5b 真機確認通過
a355e62 feat(b5b): 設定頁、分析頁與儲存層初始化的錯誤分工，修好照片壓縮存不進去
151bbd4 記錄 B5a 真機確認通過
b53745b feat(b5a): 錯誤處理分工，非預期錯誤一定進錯誤紀錄
a469a5c 記錄 B4.2b-2 真機確認通過
bafff7e feat(b4-2b-2): 待確認卡就地編輯欄位，確認時和類別、規則一起寫入
d597c8d 記錄 B4.2b-1 真機確認通過
7b4c827 feat(b4-2b-1): 待確認卡顯示原始輸入與照片縮圖
17cd579 記錄 B4.2a 真機確認通過
d839379 feat(b4-2a): 待確認卡分成「確認」與「確認並記住規則」
65878bc 記錄 B4.1 真機確認通過
08375ef fix(b4-1): 店家與發票日期補好後，待確認原因自動解除
1568dc2 記錄 C2b 真機驗收通過，invoiceKey 由真實資料證實
ac48e1e feat(c2b): 備份頁可以匯入發票存摺的載具 CSV
bcc8739 feat(c2a): 載具 CSV 匯入的預覽與一次寫入（service 層）
5dd9110 feat(c1-5): 重複購買不再把折扣當商品，也不把一次買多包算成多次
5ad0314 feat(c1): 解析發票存摺匯出的載具 CSV
198a024 fix(b4): 讓 design.md §5.4 的失敗處理規格與實作一致
6bf6b3c feat(b3b): 記一筆頁讀到發票後只剩一條存檔路徑，無表頭時要填日期
c20825a feat(b3a): 編輯頁不再默默改壞品項、金額與未存的修改
ea5cadf feat(b0-1): 表頭總計額是 0 時視為沒有記載，請使用者輸入金額
a89daba feat(b0): 不再依中文編碼參數向使用者斷言編碼
c5aa465 記錄 B1／B2／B2.1 真機驗收，更正品項單價的證據
35e5746 feat(b2-1): 發票品項接受小數數量／單價，容忍 payload 結尾多一個 `:`
4e78b85 feat(b1-b2-p0): B2 修正會默默存錯資料的日期、品項、發票與還原路徑
5344528 feat(b1-b2-p0): B1 頁面測試基礎設施，並把 5 個 view 層 bug 寫成 it.fails
4e9adbf 拍發票自動帶入品項：QR 解析接進記一筆
57460b6 依財政部規格判別 QR payload，讓拍到怪東西時自己說得出問題
56058ec 修正 /qr-lab 的 payload 被裁掉：break-all 擋不住重複字元
425bf8a Phase 9b: 選型定案 zxing-wasm，移除 jsQR
b7caaec Phase 9b: QR library 選型第一輪與 /qr-lab 量測工具
7e9784a 記錄拍照管線與發票樣本真機驗收通過
c338e2a 記錄發票樣本蒐集：拍照與相簿兩條來源
2f53699 發票樣本：只拍照也能存檔，拍照與相簿兩條來源
8e21488 加入 README.md
eccd46c 加入 FEATURES.md：v1 功能開發告一段落的紀錄
0907d40 記錄全域錯誤處理與 ESLint 真機驗收通過
f2df02e 加上全域錯誤處理與 ESLint
a7de182 Phase 9a: 拍照管線（QR 解析待樣本）
f6a875b 記錄編輯/刪除功能真機驗收通過
d27d4d2 補上編輯與刪除既有紀錄
3a0773f 記錄 Phase 8 真機驗收通過；v1 功能已齊
56af00b Phase 8: 分析（四條規則、冷啟動、建議排序）
88baf4d 記錄 Phase 7 真機驗收通過
4045778 Phase 7: 最小 UI（快速輸入、紀錄、待確認、設定）
a556ffb 記錄 Phase 6 真機驗收通過
482cdf4 修正還原按鈕無反應：Vue 深層響應式物件不可寫入 IndexedDB
a58546e Phase 6: 備份、CSV 匯出與還原
242f36f Phase 5: invoiceKey 與去重合併
6e46733 Phase 4: RuleClassifier、規則 CRUD 與修正學習
```

---

## 下一步：用起來，然後驗收

v1 的程式寫完了。接下來最有價值的不是寫功能，是**讓真實資料流過每一條路徑**。
按重要性排：

| # | 做什麼 | 為什麼現在做 | 做完要回填哪裡 |
|---|---|---|---|
| 1 | **每天記帳**（手輸為主） | 長出屬於自己的分類規則，待確認量會自己收斂 | — |
| 2 | **拿到紙本發票就拍** | Phase 9b 的三個假設全靠它驗（見下節） | design.md §5.2 / §5.3 |
| 3 | 累積兩三週後**校準分析門檻** | 30 天 8 次、連續 3 個月、10% 變異都是憑常識設的 | 分析頁可直接改，會存回 settings |
| 4 | 湊滿 **20 張發票**跑驗收 | §12 的驗收門檻：號碼/日期/金額 100% | PROGRESS 狀態總表 9b-3 |

### 審閱後的修正批次（接續）

| 批次 | 內容 | 交接 |
|---|---|---|
| **B0** ✅ | 依編碼參數產生的 Big5 note 移除；規格原文對照後寫進 design.md §5.3.1 | — |
| **B0.1** ✅ | 表頭總計額 `0` 視為沒有記載（境外電商固定記 `00000000`），請使用者輸入金額；規則見 design.md §5.3 | — |
| **B3a** ✅ | 編輯頁 #1 #2 #3：品項欄改為一行一個且沒改不送出、清空金額擋下（「金額不能空白」）、分類與照片動作保留未存的修改 | 真機驗收見狀態總表 |
| **B3b** ✅ | 記一筆頁：讀到可用的發票時隱藏文字框、面板自成 form（Enter = 用發票資料存檔）；讀取中鎖定；讀不到或讀取失敗時提示（含 #12b）；沒有表頭時必填日期（#5）；多張發票被拒絕改走文字框 | 真機驗收見狀態總表 |
| **B4** ✅ | §5.4 規格與實作一致：D2a 改規格（B3b 已實作）、D2b `recognition_failed` 只在 confidence 0 時設、D2c 刪掉 `amount_mismatch` 的產生點、「部分成功」條改規格 | `amount_mismatch` enum 與文案保留，供讀舊資料 |
| **C1** ✅ | 載具匯入第一批：解析發票存摺匯出的 CSV（pure function，沒有畫面、不寫入資料庫），規格見 design.md §11.3 | — |
| **C1.5** ✅ | 重複購買排除 `amount <= 0` 的品項（負數回饋金、0 元附餐），次數改成以紀錄計（同一張發票的同名列只算一次），規則見 design.md §8.5 | 既有紀錄的結論可能變少（手輸或 QR 的同名品項） |
| **C2a** ✅ | 載具匯入的 service 層：`prepareCarrierImport`（新增／合併／已存在／可能重複／無法匯入）、`planWrites`、`commitCarrierImport`（單一 transaction、過期檢查）；`mergeForWrite` 讓合併後重算 `invoiceKey`；抽出 `loadClassifier`、`applyClassification`、`bumpHits` | 匯入不走 `saveRecord`（使用者 2026-10-14 同意，偏離 design.md §7.3 末段），只共用 `mergeForWrite` |
| **C2b** ✅ | 載具匯入的畫面：備份頁「匯入載具 CSV」（選檔 → 預覽 → 逐筆選擇可能重複 → 確認）、寫入後 `initStorage`／`prepareFiles`／`refreshRecords`；文件同步（design.md §1、§3.1、§7.1–§7.3、§9、§11、§11.3、§16，FEATURES，README） | 2026-10-14 真機驗收 12 項全過 |
| **B4.1** ✅ | 狀態型原因（`missing_merchant`、`missing_invoice_date`）在 `prepareRecord` 補好就解除，`correctCategory` 也經過它；合併經過 `mergeForWrite` 一併解除；「確認」維持清空全部原因（Q4）；不做遷移（Q3）；規則見 design.md §3.7 | ~~要先決定哪些原因可自動解除~~（已決定，見 DECISIONS〈B4.1 research 後〉）。交接：已存成「有表頭沒品項」的紀錄仍帶著 `recognition_failed`，它是事件型，由「確認」清掉。~~另外 `carrierImportService.planInsert` 也會加 `missing_merchant`（第三個產生點，另兩個在 `quickInput.ts`、`invoiceService.ts`），統一時要一起收~~（B4.1 Q1 A：產生點維持三處，解除統一在 `prepareRecord`）。一次性例外：B4.1 之前就帶著過時 `missing_merchant` 的紀錄，上線後第一次重新匯入同一份 CSV 會判成「合併」（原因被解除），之後回到「已存在」 |
| **B4.2a** ✅ | 待確認卡的「確認」與「確認並記住規則」：類別改草稿、`resolvePending` 單一 transaction 寫入規則與紀錄、多品項按「記住」才展開逐項面板（修掉改分類後卡片連同面板消失的 bug） | 偏離 design.md §6.2「修正即成規則」與 §10〈實作〉，使用者同意；編輯頁維持選了就學 |
| **B4.2b-1** ✅ | 待確認卡顯示原始輸入（手輸才有）與照片縮圖（`useThumbnails`，以 `photoId` 為 key，讀取中卡片離開或頁面離開不建網址） | 「來源：載具匯入」不做（使用者 2026-10-15 決定，`sourceType` 是合併優先序）；B4.2 研究見 `research-b4-2.md`〈chris-dev 審閱與決定〉 |
| **B4.2b-2** ✅ | 待確認卡就地編輯欄位：編輯也是草稿、確認時和類別與規則同一個 transaction；拆 `updateRecordFields` 算／寫；逐項指定改草稿；`invoiceKey` 衝突訊息講人話 | 見 DECISIONS〈B4.2b research 後〉 |
| **B5a** ✅ | 錯誤處理分工（有頁面測試的四頁）：`handleError` 集中分類，預期錯誤顯示「情境：原因」，非預期錯誤回報進錯誤紀錄並跳橫幅；記一筆、待確認、編輯、備份與照片選擇器改用它；`userMessage` 由它取代；橫幅與設定頁改「非預期」語意；規則見 design.md §15.1 | 業務錯誤仍用例外（偏離 D3「業務結果走回傳值」字面，使用者同意）；錯誤紀錄寫進 IndexedDB 延後 |
| **B5b** ✅ | 錯誤處理分工（其餘）：`initStorage` 失敗回報、設定頁與分析頁的 catch 改用 `handleError`；先補設定頁、分析頁的頁面測試；併入修正「照片壓縮設定從 Phase 9a 起存不進去」（深層 ref 的巢狀 Proxy，改 `toRaw`） | 先補測試再改、併入照片壓縮修正都是使用者決定；QrLab 不做 |
| **settings-write** ✅ | 分析頁門檻樂觀更新 ticket：`updateSettings` 在單一 transaction 讀新鮮 settings 再寫（`markBackedUp` 改用它）；分析頁寫入成功才更新畫面；設定頁照片壓縮指派回傳值、不再靠 `initStorage` 重讀（刪 `toRaw`）；兩頁開頭清 `errorMsg` | 偏離 B5b「存完靠 `initStorage` 重讀」、存檔完成時會重設正在輸入的其他欄位，都是使用者同意；`initStorage` 第 37 行先讀再寫留給 B7 |
| **B6a** ✅ | 分析門檻範圍：`THRESHOLD_RANGES`（全部整數）；分析頁寫入時擋下範圍外、小數與空白並說明；`migrateSettings` 把已存的壞值夾回範圍（修好「最少連續月數存成 0 後分析頁永久打不開」，含還原進來的壞值）；規則見 design.md §8 | B6 拆成 B6a／B6b、範圍值、還原帶字串退回預設都是使用者決定；`analyze` 不改 |
| **B6b** ✅ | 分析：佐證紀錄就地展開（`FindingItem`，日期新到舊、連到編輯頁，`kind:title` 當 key）；編輯頁「← 返回」有站內上一頁就 `router.back()`，否則回 `/records`；刪除後仍回 `/records` | 返回分析頁時展開與捲動消失、不做「再顯示 N 筆」、清單金額 `$1,300`、design.md 不改，都是使用者決定 |
| **B7a** ✅ | `initStorage` 單一入口：呼叫後保證完成一次完整執行，執行中再呼叫就排一輪、排隊前的呼叫合併；第 37 行寫回 `persistGranted` 改用 `updateSettings`（settings 中途被刪就初始化失敗）；還原後待確認紅點立刻更新 | 一支 API（推翻 research 原建議的兩支，chris 判斷、使用者同意）；冷啟動會跑兩輪，重新評估觸發點：真機冷啟動「準備中…」明顯變長；排隊等重讀時又有第三輪，failed 判斷可能漏掉第二輪的失敗，接受（觸發點：真機「還原完成」但資料沒載入） |
| **backup-reminder** ✅ | 備份提醒橫幅補回記帳頁（Phase 7 `4045778` 刪 HomeView 時遺失）：從未備份且 ≥ 20 筆或距上次備份超過 7 天時顯示，點了進 `/backup`，沿用 Phase 6 文案與樣式；design.md §11.2「可一鍵匯出」改成「點橫幅進備份頁匯出」（iOS 手勢限制，使用者委託 chris 判定）；FEATURES 同步；頁面測試補上 7 天邊界與「等 persist 期間備份」 | 不做「稍後提醒」（使用者決定）；還原後立刻跳提醒見 ticket；App 從背景回來不會重新 mount，橫幅可能過期，重新評估觸發點：使用者回報提醒沒出現或沒消失 |
| **B7b** ✅ | 刪 `RuleClassifier`／`ClassifierPort`（偏離 design.md §6.4，使用者同意）、店家字典 `merchantDictionary`／`merchantMatched`、沒有讀取者的設定鍵（`defaults.date`、`defaults.categoryFallback`、`parsing`、`export.encoding`、`repeatPurchase.similarity`）、`categoryCount`／`ruleCount`；`invoiceKey.ts` 改用 `dates.ts` 的 `isValidIsoDate`／`parseIso`；守門測試：帶舊鍵的 settings 第一次 seed 之後不再寫回；`RecognizerPort` 只在文件標「已評估、未採用」 | 不做 migration，舊裝置與備份檔殘留舊鍵、帶舊鍵的裝置第一次開啟寫回 settings 1 次；`close`、`confirmRecord`、`toIdbRange` 轉出、`runBlobRoundTrip`、`isStandardInvoiceNumber` 記成「死 code 清點」ticket |
| **B7c** ✅ | 「（無店家）」7 處改用 `src/models/labels.ts` 的 `NO_MERCHANT`；`categoryId === null` 在畫面與 CSV 改叫「未分類」（`UNCATEGORIZED`），「待確認」只指 `status: pending`；`analyze.ts` 的 `nameOf` 只收 `string`、刪掉走不到的 null 分支；新增 `RecordsView.test.ts`；改 `PendingView.test.ts:242`、`backup.test.ts:109-111` 與 design.md:190（使用者同意） | **使用者可見**：CSV 類別欄的值從「待確認」改為「未分類」，舊匯出檔不會改寫；紀錄頁搜「待確認」不再找到沒有類別的紀錄（搜尋本來就不比對狀態）。null 類別仍是 `warn` 樣式。「null → 標籤」兩份實作記 ticket |
| **B8** ✅ | 文件同步：待確認原因 11 種、design.md §3.7／§4.4 補 `tokens_after_amount`；單價不加總的理由改成「沒有總計額時無法核對品項是否齊全」（FEATURES、註解、記一筆提示、測試名稱）；編碼與合規樣本現況；FEATURES〈數字〉表標統計日期、README 拿掉測試數；開發指令補 lint；清單外同類舊說法一併改（README:27、PROGRESS 現況段、QR 實驗室頁說明） | 〈數字〉表每批都會過時，已標統計日期與 commit；若之後每批都要更新，再考慮刪表 |
| **same-name-items** ✅ | `computeRecordUpdate` 原本用品名建 Map 對回舊品項，同名品項全拿到最後一個的值；改用 `matchItems`（頭尾相同的依位置，中段同名的依舊順序，相鄰同名刪一個保留前面那個）；design.md:979 與 `RecordPatch.itemNames` 註解對齊實況 | **修正前編輯過同名品項的紀錄不會自動修復**；QR 品名頭尾空白、「同名保留 categoryId」與重分類不一致另記 ticket |
| **bulk-delete** ✅ | 紀錄頁「選取」模式：逐筆勾選或全選目前搜尋結果，改關鍵字清空勾選；`prepareBulkDelete`／`commitBulkDelete` 讓保險備份在 API 上強制（同還原；實際只在 UI 守，2026-12-09 起可略過，見 bulk-delete-skip-backup）；確認區塊列筆數、合計、照片數、發票數與規則不刪；`deleteRecords` 為唯一刪除點，讀 DB 當下的 `photoId`（單筆刪除一併修正快照過期時刪到別筆照片、留下孤兒照片） | 單筆刪除不強制保險備份（2026-12-09 起多選也可略過）；依匯入批次撤銷、依月份／來源篩選、`hitCount` 不倒回另記 ticket；merge-provenance、tombstone、規則清單多選刪除已評估、未採用（DECISIONS） |
| **prepare-files** ✅ | `prepareFiles` 一開始重組就把 `csvFile`／`backupFile` 清成 `null`：組檔失敗的那個檔按鈕停用（原本匯出的是匯入或還原前的舊檔，還會 `markBackedUp`），zip 失敗時新 CSV 仍可匯出；失敗文案改「準備匯出檔失敗，請離開本頁再進來重試」；頁面測試以 `IDBObjectStore.prototype.getAll` 製造失敗 | 不加重試鈕；組檔與匯入／還原重疊另記 ticket |
| **record-edit-categories** ✅ | 編輯頁 `onMounted` 先 `refreshRecords()` 再讀紀錄：類別清單是 `useRecords` 的模組單例，其他會顯示紀錄或類別的頁進來都會載入，只有編輯頁要等第一次 `act()`，所以更新 App 後重新載入落在 `#/records/:id` 時類別選單是空的、「目前：」顯示 id；refresh 在 try 內，失敗時整頁「讀取失敗」不顯示半套資料。原 flake ticket（`RecordEditView.test.ts` 在 shuffle 下偶發失敗）同一成因：原推測「第一個測試冷啟動超過 1000ms」**已推翻**，真因是排在任何 `act()` 之前的測試拿不到類別。新增「直接開啟」與「類別讀取失敗」頁面測試；「改整筆分類」補斷言類別確實改變（使用者同意）；`otherOption` 找不到選項時說明原因 | 編輯頁多讀一次全部 records（同其他頁）；`act()` 寫入成功但重新整理失敗另記 ticket |
| **hardening** ✅ | `readBackup` 逐筆驗證：manifest 是物件且 `formatVersion` 整數；紀錄的 `id`／`date`（存在的日期）／`merchant`／`amount`（整數 ≥ 0）／`items` 與品名／`categoryId`／`categorySource`／`classifyConfidence`／`status`／`pendingReasons`／`invoiceNumber`／`invoicePeriod`／`invoiceKey`／`note`，且 `invoiceKey`、`invoicePeriod` 要和 `buildInvoiceKey(date, invoiceNumber)` 一致；規則、類別、照片 meta 的必要欄位。壞一筆整份拒收，訊息指出第幾筆、哪個欄位，在保險備份與寫入之前。B2（`4e78b85`）「接受的風險：備份只驗證結構」的觸發點（支援手改備份檔）就此處理。CSV 的店家、品項、類別、備註，以及 `categorySource`、`status`（手改備份可塞任意字串）以 `=` `+` `-` `@` tab CR 開頭時補 `'`。改 `backup.test.ts`、`BackupView.test.ts` 兩份 fixture 成完整且 key 一致的紀錄（使用者同意，斷言不改） | 不驗 enum 成員、`createdAt`／`updatedAt`／`sourceType`、settings（`migrateSettings` 每次開啟補鍵）；B2 之前「有號碼＋不存在日期」的舊紀錄會被擋（機率極低）；重複 `id`、settings 缺 `key` 已評估、不做；`'` 在試算表是否可見待真機確認 |
| **month-overview** ✅ | 紀錄頁頂端「本月 · N 月」總覽：筆數、總額、其中 N 筆待確認、各類別小計（金額大到小、同額依 `sortOrder`、0 元類別不列）；純函式 `summarizeMonth`（`src/views/monthSummary.ts`），月份比對重用 `monthKey`；不受搜尋與選取影響，本月無紀錄顯示「本月還沒有紀錄」，App 無紀錄不顯示；標題帶月份、待確認那行純文字、金額不加千分位（使用者 2026-11-24 同意草圖與三個選項） | 頁面開著跨午夜不換月；不做月份切換；整頁金額格式不一致另記 ticket |
| **import-backup-hint** ✅ | `confirmImport` 在 zip 組好時，成功訊息後面接「資料剛更新，建議往上捲按「完整備份（zip）」存一份。」；附在 `message` 上，按匯出或備份時被覆蓋；zip 組檔失敗不提示 | research 的「有新增或合併才提示」是死條件（`writes.length === inserted + merged`，0 筆時確認鈕停用），使用者同意拿掉；訊息位置維持頁面底部 |
| **pending-bulk-confirm** ✅ | 待確認頁「選取」模式：勾選後在底部列選類別，`confirmPendingBatch` 單一 transaction 讀 DB 當下值、逐筆判斷 `onlyCategoryReasons`（原因全是分類原因）才寫，類別有變才改來源為 `user`、信心 1，不學規則、不動 items 與 hitCount；有其他原因或未完成修改的卡不能勾；批次寫入時用 `BULK` 鎖住所有卡片動作；失敗「批次確認失敗，資料未變更」勾選保留 | 使用者 2026-11-24 作廢 REVIEW C4 的「全部確認（維持目前分類）」（真實 CSV 49 筆待確認 0 筆有類別），改成多選指定類別；`.with-bar`／`.bar` 樣式和 RecordsView 各一份，等第三處再抽 |
| **rule-pattern** ✅ | `correction.ts` 店家規則：先找已能命中這家店的使用者店家規則並更新它（避免舊全名規則較長而吃掉新修正），沒有才用 `toBrand`（從「股份有限公司」「有限公司」最早位置切掉，少於 2 字用原字串）建品牌規則；品項規則、比對、`record.merchant` 不動。CSV 推估同品牌重複覆蓋從 41 張到 51 張 | 沒有使用者實際規則資料，收益可能較小；2 字品牌可能誤命中；命中舊全名規則不推廣；既有全名規則不遷移 |
| **pending-polish** ✅ | 第二次全專案審閱（REVIEW-2026-11-25）的小修：`run()` 的失敗文案可以是函式，批次確認寫入成功後重新整理失敗說「已寫入，但更新畫面失敗」，寫入失敗才說「資料未變更」；成功後清掉底部類別；「N 筆狀態已變更，略過」（改既有斷言，使用者同意）；「全選可勾的」「完成」任何 busy 都停用；拿掉死 class `month-total` | — |
| **bulk-delete-skip-backup** ✅ | 使用者 2026-12-09 決定（推翻 bulk-delete 的「強制保險備份」）：確認區塊在 ② 與「取消」之間加 `btn-text`「不存備份，直接刪除 N 筆」，呼叫同一個 `confirmDelete`，`v-if="!safetyDelivered"`、`:disabled="deleting"`，不再確認，「刪除中…」沿用 ②。`prepareBulkDelete`／`commitBulkDelete` 行為不變，JSDoc 改成事實（強制原本就只在 UI）。測試 4 條：略過只刪勾選且不叫分享、存下備份後隱藏與取消重進、刪除中停用與連點、刪除失敗可重試 | 略過時仍先組保險備份（組檔失敗連略過也不能刪）；不記 ticket（使用者選） |
| **analysis-anchor** ✅ | 2026-12-15 用真實備份發現：載具延遲讓 12/15 的分析頁月對月、重複購買失效。分析頁頂端「分析月份」原生 select（有紀錄的月份＋當月，預設最後一筆 ≤ 今天的月份，只存頁面狀態）、「資料到 M/D」；基準日當月＝今天、過去月份＝月底，之後的紀錄先過濾；`monthGrowth` 基準日是月底時比上月整月（偏離 §8.1，使用者同意）；`analyze` 加可選 `opts.period`，過去月份改「該期間資料不足」措辭。純函式 `src/views/analysisPeriod.ts` | 選擇不進 settings，從佐證進編輯頁再返回會回到預設；紀錄頁本月總覽的同類延遲記 ticket |
| **large-expense** ✅ | 2026-12-15 真實資料：一筆修車讓 11 月「其他 +6925%」成為第一條建議。`thresholds.monthGrowth.largeAmount`（預設 10,000、`{ min: 1 }`，分析頁門檻可調，舊 settings 由 `migrateSettings` 補鍵）；`monthGrowth` 本期與上期都排除 ≥ 門檻的紀錄，「上月有紀錄」也用排除後的紀錄（改 §8.4 字面）；結論註記該類別兩期排除筆數；`AnalysisResult.largeExpenses`（本期大額 id）→ 分析頁「單筆大額支出」區塊（千分位、可點進編輯頁、沒有就隱藏）。訂閱、重複購買、高頻小額不動 | 上期大額只在註記；月初 d < 7 時區塊不出現；`money` 在 AnalysisView 複製一份，第三處再抽 |
| **builtin-sync** ✅ | R1：內建規則改成固定 id（既有 64 條寫死現有 id，新規則從 `NEXT_BUILTIN_N = 64` 接續、永不重用）；`seedBuiltinRules` 改成 `syncBuiltinRules`，每次 `initStorage` 在單一 `rules` transaction 內依程式碼同步（新增、以程式碼為準更新內容、刪除已移除的；保留 `isActive`／`hitCount`／`lastHitAt`／`createdAt`；純函式 `planBuiltinSync`）；`Tx` 加 `getAll`；修正學習只更新啟用中的使用者規則（過濾移進 `planRule`），撞到內建或停用規則就另建，關掉 `findExisting` ticket；規則內容不變（R2 再調） | 規則維護方式使用者 2026-12-15 決定；Q2＋Q4、過濾放 `planRule` 2026-12-16 決定（DECISIONS〈R1 builtin-sync〉）；design §6.3 新增同步段落、§9 的「seed」改「同步」 |
| **builtin-content** ✅ | R2：依 2026-12-16 備份整理內建規則，新增 52 條（品項 50：烏龍、金萱、麥茶、奶綠、氣泡水、雞塊、雞腿、薯條、泡芙、餐飲、食品、臨停、手續費、健身房、`CD)`、月租費、YouTube…；店家 Anthropic、威摩），修改 2 條（`高鐵` → `台灣高速鐵路`、`台鐵` → `臺灣鐵路`，避免中「…高鐵站分公司」，未經資料驗證）；`NEXT_BUILTIN_N = 116`；測試把新 52 條 id 寫成字面值並檢查總數。手機情境（答案 135 筆）答對 79 → 102、答錯 18 → 11、待確認 38 → 22；9–10 月規則驗 11 月答錯 9 → 4 | 量測是同批資料歸納（chris 指出樣本內），時間切分方向一致；不收 套餐／堡／菠蘿／熱狗／鮮奶；平手 2 筆安靜改類別（信心 0.7）；舊紀錄不重分類、多數決不排除促銷行，各記 ticket |
| **subscription-split** ✅ | A3：`subscription()` 的判斷抽成 `seriesFindings`，店家層通過條件 1、2 但金額不穩時依品項簽名拆開、同一函式再判斷一次；「算購買」抽成 `purchasedKey` 與同類重複購買共用。2026-12-16 備份：訂閱結論 4 → 5（補回每月固定的雲端空間），誤抓 0，建議前三不變 | 不一律依店家＋品項分組（品名每月變動的訂閱會回歸）；每月 3 種以上訂閱、常去店家每月 2 次中一款固定等列為已知限制（design §8.2）；資料只有 3 個月，無法時間切分驗證 |
| **foreign-currency** ✅ | C5：新原因 `foreign_currency`（事件型），`FOREIGN_CURRENCY_MERCHANTS` 只在 `planInsert` 加；`planMerge` 在 `mergeForWrite` 前把等於原始值的日期／金額換成既有值；`indexByOriginalKey` 找回跨期別改日期的紀錄（同原始 key 兩筆以上不猜）；QR 紀錄被載具合併時載具原始列成為頂層、QR 資料存 `qrRecognition`；`originalOfRawRows` 與解析共用 `totalCells`／`toIsoDate` | 使用者決定「解決所有已知問題」；不用統編與英文店名自動判斷（備份誤判 11／14）；不自動換匯；既有 3 筆不遷移、驗收時手動改；「同店上一筆金額」提示不做（觸發點：每月改金額嫌麻煩） |
| **partial-match-fallback** ✅ | C3：`classifyWithRules` 部分命中時，命中列數 < 全部列數一半且店家規則有單一結果 → 店家類別、信心 0.8、店家規則計入命中；店家沒規則或 ambiguous 照舊多數決。備份 242 筆只改變一張量販店發票 | 使用者決定按列數（不改 `ClassifyInput`）；依品項分攤不做（見 ticket）；README 不改；既有紀錄不重跑 |
| **no-app-learning** ✅ | R3：App 內不學規則，刪 `correction.ts`、`writeCorrection`／`applyCorrection`／`deleteRule`／`learnItemRule`；`correctCategory` 只寫紀錄、`resolvePending` 只留草稿類別與 `hitRuleIds`；待確認卡拿掉「確認並記住規則」與逐項面板，編輯頁拿掉逐項面板，設定頁拿掉篩選與刪除（不過濾 origin）；`planBuiltinSync` 多算 `purge`（非內建，含停用），`syncBuiltinRules` 先刪再寫、回傳 `purged`；新增內建 麥香魚／決明子／3rd Party In-Apps／好市多（§3.3 量販店例外），`NEXT_BUILTIN_N = 120`；刪 `multi_item_correction`。119 筆人看過的紀錄：錯 5 → 4、待確認 34 → 30；突變 17 項全紅 | 使用者 2026-12-22 決定全面 A、不先量測、既有規則一次刪；Q1–Q4 chris 代決、使用者確認；`FIN補給` 等 15 條不併（research〈已評估、未採用〉）；規則更新只靠下次上傳備份 |
| **ci-no-audit** ✅ | `deploy.yml` 改 `npm ci --no-audit`：npm ci 中位數從 5 秒（10 月）變成 46 秒（11/17 起），lockfile 沒變，本機對照主因是 audit 重算弱點影響範圍 | CI log 不再列弱點數，要看時在本機跑 `npm audit`；lint／test／build 拆平行 job 不做（重新評估觸發點：改程式的 push 中位數超過 90 秒，或 test 單項超過 30 秒） |
| **ci-docs-skip** ✅ | `deploy.yml` 的 `on.push` 加 `paths-ignore: ['**/*.md']`：11/17 後 28 次 push 有 12 次只改 `.md`，build 產物不變；README〈部署〉、FEATURES 同步 | 純文件 commit 沒有 Actions 紀錄；前一次 run 失敗時純文件 push 不會重跑，要 re-run 或 `workflow_dispatch`；日後 App 若讀 `.md` 要拿掉（使用者 2026-12-23 同意） |

### 真實資料優化清單（2026-12-15）

用真實備份（2026 年 9–11 月載具 242 筆）盤點分類與分析。A1（analysis-anchor）、A2（large-expense）已完成，見上表。

| # | 內容 | 狀態 |
|---|---|---|
| A3 | 訂閱偵測：同店家多種訂閱讓月總額不穩而漏抓 → 店家層金額不穩時才依品項拆開（subscription-split） | ✅ 完成（subscription-split，2026-12-21 真機通過） |
| C5 | 外幣計價店家：載具 CSV 沒有幣別，美元金額被當台幣 → 匯入新增時進待確認；並修好改過的載具紀錄重新匯入會標衝突或多一筆（foreign-currency） | ✅ 完成（foreign-currency，2026-12-21 真機通過） |
| C3 | 好市多整張發票歸日用品（多品項量販店，食物與日用品混在一起）→ 品項命中不到一半時改用店家規則（partial-match-fallback）；依品項分攤不做，見 ticket。真實資料上靠的店家規則 R3 後是內建 `好市多`（2026-12-22） | ✅ 完成（partial-match-fallback，2026-12-22 真機通過） |
| R1 | 內建規則同步：改成每次開 App 依程式碼的內建規則清單補上新規則、更新改過的規則、移除程式碼已刪掉的規則，使用者停用的維持停用；內建規則先改成固定 id（現在是 `builtin-${type}-${index}`，從中間刪一條後面全部錯位）（現在 `seedBuiltinRules` 見到任何內建規則就整個跳過，程式碼加的規則到不了已安裝的 App，見本機 `research-c1.md`）。規則維護方式（使用者 2026-12-15 決定）：使用者照舊在 App 裡自行增減規則（修正學習、刪除、停用），另外由 Claude 讀備份、直接增減或修改程式碼的內建規則，部署後送到 App；使用者的規則程式碼不碰，Claude 只列出建議刪除的清單、由使用者在設定頁刪；使用者規則優先順序較高，不會被內建規則蓋掉。不做設定頁修改規則、不做只匯入規則 | ✅ 完成（builtin-sync，2026-12-16 真機通過） |
| R2 | 依真實資料整理內建規則（取代原 C2「使用者規則學成完整品名、幾乎不命中」）：Claude 讀備份，把使用者規則裡可推廣的寫成內建關鍵字、檢視既有內建規則；使用者自己的舊規則留在 App | ✅ 完成（builtin-content，2026-12-16 真機通過） |
| R3 | 規則不在 App 內學（使用者 2026-12-22 決定，推翻 R1 的 2026-12-15 維護方式）：品項與店家規則都只由 Claude 依使用者上傳的載具 CSV／備份更新程式碼的內建規則；移除編輯頁與待確認頁的修正學習（「確認並記住規則」、逐項面板、「略過，只記住店家」）；設定頁保留停用內建、~~刪除舊使用者規則~~（改成每次開 App 同步清掉非內建規則，含還原舊備份後）；沒有品項的個人小店與超商紀錄進待確認；既有使用者規則這次一次刪掉；好市多改成內建（§3.3 量販店例外，C3 依賴）；新增內建 麥香魚／決明子／3rd Party In-Apps，`FIN補給` 不收（觸發點：累積 ≥ 2 次同類、0 次衝突）。重新評估觸發點：下次上傳 CSV 後，用部署當下規則量使用者看過的新紀錄，答錯率超過 5/119 的 2 倍。見 DECISIONS〈R3〉 | ✅ 完成（no-app-learning，2026-12-22 真機通過） |
| C1 | 速食套餐被分成飲料 | **不做**（使用者 2026-12-15 決定）。研究結果留在本機 `research-c1.md`：~~店家規則救不了（品項有命中就不看店家）~~（C3 後只在命中不到一半、且店家有單一規則時看店家；備份上 C1 的速食紀錄沒有因此改變，多是 2 列中 1 列剛好一半）、補通用關鍵字＋「食物與飲料同時出現算飲食」可救 19/20；舊紀錄不回溯，自己在編輯頁改 |
| C4 | 加值重複 | 查證不存在，不記 |

另外~~四十四、四十、四十二~~四十一張 ticket（R3 關掉 4 張，2026-12-22；ci-no-audit 新增 2 張、ci-docs-skip 關掉 1 張，2026-12-23）：
- 返回分析頁時展開與捲動消失：從佐證清單點進一筆再「← 返回」，清單收合、可能回到頁首（沒有 `keep-alive`、`scrollBehavior`）。使用者 2026-10-17 決定接受。觸發點：真機回報看完一筆回來找不到原本那條
- 設定頁照片壓縮的無效輸入靜默忽略：`updatePhotoSetting` 在 `value <= 0` 時直接 return、沒有提示，`quality` 大於 1 也接受（B6a 只做分析頁）。觸發點：真機改壞照片參數，或 9b-3 驗收時另外：`migrateSettings` 只夾 `thresholds`，`photo.*`、`confidence.pendingBelow`、`backup.remindAfterDays` 沒有範圍，還原手改過的備份（例如 `photo.maxEdge: 1`）會讓之後的照片壞掉（REVIEW-2026-11-17 A5），一起處理
- 記一筆讀 QR 時 `detectQrCodes` 回 `error`（例如 wasm 載入失敗）：畫面顯示原文、不進錯誤紀錄，「讀取發票失敗」字樣在 `onPickPhoto` 寫了兩次（結果分支與 catch）。觸發點：有人遇到 wasm 載入失敗，或 QrLab 下架時（`detectQrCodes` 兩頁共用，正確修法要改它的回傳；使用者 2026-10-16 決定，2026-10-18 改觸發點）
- ~~待確認卡的死角：多品項卡改日期撞到另一張發票的 `invoiceKey`，按「確認並記住規則」展開逐項面板後「完成並確認」會失敗；面板開著時「修改」「放棄修改」停用（避免逐項草稿錯位），卡片上改不回日期，只能離開頁面（草稿全消失）或刪除。使用者 2026-10-15 決定接受。觸發點：有人真的遇到，或要讓逐項面板可以收起時~~（R3 移除逐項面板，2026-12-22 關閉）
- `SettingsView.vue`、`QrLabView.vue` 的 `loadSamples` 在頁面卸載後才 resolve 時，建出的縮圖 object URL 不會被 revoke（小洩漏）。觸發點：QrLab 下架或設定頁樣本區改版時（`useThumbnails` 以 photoId 從 DB 讀縮圖，樣本已帶 `thumbBlob`，不適合硬套）
- ~~`multi_item_correction` 沒有產生點（design.md §6.2「略過」要記它）。P2，之後再評估實作（使用者 2026-10-14 決定，不刪）。卡點：待確認頁的「略過，只記住店家」會直接確認，這個事件型原因加上去會讓剛確認的紀錄立刻回到待確認；要實作得先想清楚它出現在哪裡（例如編輯頁的略過，或另一種不會進待確認的標記）。觸發點：使用者想回頭找「整筆改過分類的多品項紀錄」~~（R3 從型別刪除，2026-12-22 關閉）
- ~~§6.2 的 undo 沒做（B4.2a 正式承認不一致，目前只有提示文字）。觸發點：使用者回報誤記規則要去設定頁刪很麻煩~~（R3 後 App 不學規則，2026-12-22 關閉）
- 改日期後 `invoiceKey` 撞到另一筆時不合併（`saveRecord` 有 catch 後合併，編輯與待確認卡沒有）。訊息已講人話（B4.2b-2 `userMessage`），合併仍未做。觸發點：使用者回報改日期存不了而需要合併
- `rawRecognition` 只存解析後的結果，parser 有 bug 時事後救不回來。要不要另存原始 payload。觸發點：發現某張發票解析錯誤，而且想修回已存的紀錄時（使用者 2026-10-29 補觸發點）
- 依規格把左右 QR 串接後再解析（含 Base64 模式，編碼參數 2）：規格上左右 QR 是一段連續的內容，現在左右分開切三元組，斷點不在品項邊界時會漏品項。P3，目前 0 筆實例。觸發點：第一次遇到參數 2，或合規發票出現「湊不成」note。官方範例 payload 的測試併在這裡做。境外電商（參數 3）在參數之後多兩個 10 碼金額欄位，會讓品項三元組錯位，一併在這裡評估
- QR 品名頭尾空白：`einvoicePayload.ts:171-180` 切品名時沒有 trim，帶頭尾空白的品名在編輯品項後對不上（新品名會 trim），變成新品項，數量與金額遺失。另外「品項欄沒改就不送 `itemNames`」（`formToPatch`）這條不變式在 same-name-items 之後沒有測試保護：既有的「#1 只改備註，同名的兩個品項保持原樣」送不送 `itemNames` 結果都一樣。觸發點：第一次出現帶頭尾空白的 QR 品名
- 「同名品項保留 categoryId」與重分類不一致：店家或品名一改、分類來源不是 `user` 時，`applyClassification` 依索引覆寫所有品項的 `categoryId`；保留只在 user 來源或待確認卡草稿（`reclassify: false`）時成立。觸發點：使用者回報改了品項後逐項分類被重設
- 已有照片和發票時再選一張，取消或壓縮失敗會把發票資料清掉（`onPickPhoto` 一開始就 `clearInvoice()`）。P3，照片仍附著、文字路徑可用，不會存錯資料。觸發點：有人回報重選照片失敗後發票面板不見
- QR 路徑不讀 `needsReclassify`：`createFromInvoice` 合併後品項變了也不會重跑分類（載具匯入已用 `applyClassification` 處理）。觸發點：QR 合併進既有紀錄後分類明顯錯誤
- 組檔與匯入／還原重疊：`importLocked` 與還原選檔都不看 `preparing`，進備份頁那一輪組檔還沒結束就匯入或還原時，兩輪 `prepareFiles` 重疊；舊那一輪較晚結束會用匯入前的資料蓋掉新檔，並在 finally 把 `preparing` 改回 false（prepare-files 擋不住）。照片多、iPhone 組檔要好幾秒時才可能發生。觸發點：真機上匯入或還原後馬上匯出，拿到的是舊資料
- 部分失敗後錯誤訊息被匯出清掉：備份頁重組時 zip 失敗、CSV 成功，使用者點「匯出 CSV」後 `exportCsv` 清掉 `errorMsg`，「完整備份」仍停用卻不再說明原因（prepare-files 不處理，使用者 2026-10-29 決定）。修法：組檔錯誤獨立成一個 ref，不被匯出動作清掉。觸發點：使用者回報完整備份鈕灰掉不知道為什麼
- ~~店家品牌化不處理的格式：英文公司名（Inc.、Ltd.、International）、企業社／商行／工作室等字尾（rule-pattern 不縮短）。觸發點：設定頁「我修正的」看到切錯或沒推廣到分店的店家規則~~（R3 刪除 `toBrand`，2026-12-22 關閉）
- 還原預覽的「將寫入 N 筆紀錄」讀 manifest 宣稱的 `counts.records`，不是 `data.records.length`（照片數卻是實際值）；手改過的備份兩者可能不同（hardening 不處理）。觸發點：預覽筆數和還原後實際筆數對不上
- 寫入成功但重新整理失敗，訊息說成失敗：編輯頁 `act()` 在寫入後 `refreshRecords()`，它失敗時走同一個 catch 顯示「操作失敗」，資料其實已寫入；備份頁匯入的同類情況見 `BackupView.test.ts` 的 `it.todo`（現在可以用 `IDBObjectStore.prototype.getAll` 製造失敗）。觸發點：使用者回報顯示失敗但資料其實改了
- 「用發票資料存檔」沒有檢查儲存層是否初始化完成（文字的「存檔」有檢查 `state !== 'ready'`）。機率低，只記錄
- 重跑時記憶體 settings 被蓋回：`runInit` 的 `settings.value = current` 在 `requestPersist` 之後才執行，這段期間在設定頁改了照片壓縮，記憶體裡的值會被蓋回舊的（DB 是對的）。觸發點：真機回報照片壓縮欄位跳回舊值
- 備份頁不等初始化：`BackupView` 的 `onMounted(prepareFiles)` 不等 `initStorage`，首次安裝後直接冷啟動進 `/backup` 時，匯出檔可能在 seed 之前就組好。機率極低。觸發點：使用者回報第一次的匯出檔是空的
- 還原後立刻跳提醒：備份檔裡的 `lastBackupAt` 是匯出前的值（`markBackedUp` 在匯出之後才寫），`restoreBackup` 整份覆蓋 settings，所以用最新備份還原後可能馬上顯示「該備份了」。使用者 2026-10-18 決定接受。觸發點：真機遇到時覺得吵
- 死 code 清點：`StoragePort.close`（adapter 有實作、正式程式沒呼叫端）、`confirmRecord`（只有 `entryService.test.ts`、`carrierImportService.test.ts`、`RecordsView.test.ts` 在用）、`storage/index.ts` 的 `toIdbRange` 轉出（沒人從 index 匯入）、`runBlobRoundTrip`／`BlobRoundTrip`（Phase 2 真機自檢，沒有呼叫端）、`isStandardInvoiceNumber`（design.md:705 說「只供 UI 提示」，UI 沒接）、`StoragePort.query`／`KeyRange`／`toIdbRange`（只有 `buildCsvFile(range)` 有條件呼叫，UI 從不傳 range；CSV 日期區間使用者 2026-11-17 決定不做）。B7b 不動（使用者 2026-10-18 決定）。另外 `RuleFilter.origin`（R3 後只剩 `ruleService.test.ts` 在用）。觸發點：下一次清理 port 或 storage 介面時；另外 `matchMode: 'regex'` 沒有任何產生點（UI 與內建規則全是 `contains`），卻用使用者字串建 RegExp（REVIEW-2026-11-17 A7）
- 「null 類別 → 標籤，否則查表」有兩份實作：`useRecords.ts` 的 `categoryName` 與 `csv.ts` 的 `toCsv`（B7c 只把文案換成 `UNCATEGORIZED` 常數，沒合併）。觸發點：要改類別名稱的 fallback 時（例如刪除類別後的顯示）
- 依匯入批次撤銷（bulk-delete 評估後不做）：紀錄沒有匯入批次識別，合併過的紀錄也回不到合併前的樣子，要改 schema 與備份格式。目前用「搜尋 → 全選目前結果 → 刪除」代替。觸發點：搜尋加全選圈不出某次匯入的範圍
- 紀錄頁沒有依月份或來源篩選（bulk-delete 不做）：多選刪除只能靠搜尋店家、品項、類別圈範圍。觸發點：要刪某個月或所有載具紀錄時，搜尋加全選不夠用
- 刪紀錄不倒回規則的 `hitCount`／`lastHitAt`（bulk-delete 決定不做）：刪測試資料後設定頁的「命中 N 次」會偏高；`hitCount` 只用於顯示，不影響分類排序（`matching.ts`）。要倒回得記錄每次命中來源。觸發點：使用者覺得命中次數誤導
- 多選刪除：iOS 用中文輸入法改搜尋關鍵字後，列上的勾勾似乎沒清空（2026-10-26 真機驗收回報，當時沒注意底部「已選」列與列表是否已篩選）。jsdom 下一般輸入與模擬組字都會清空；組字中（還沒選字）關鍵字不更新，勾選維持是預期行為。下次照這個順序觀察：勾 2 筆 → 打中文並選字送出 → 看列表是否篩選、底部列是否消失、勾勾是否還在 → 再用英文試一次。底部列還在＝狀態沒清（看 `watch(keyword)`／v-model 組字）；底部列消失但勾勾在＝DOM 的 `checked` 沒同步（可改成依 `selected` 重建 checkbox）。觸發點：再次重現
- 整頁金額千分位：多數頁面金額是 `$4560`，只有分析頁佐證清單是 `$1,300`（B6b）。month-overview 沿用不加千分位，整頁統一要一起改紀錄頁、待確認頁、編輯頁、備份頁與測試斷言。觸發點：使用者覺得大額金額難讀
- 錯誤層反向依賴：`errors/handleError.ts` 為了拿例外型別 import `services/entryService`、`backup/backup`、`services/carrierImportService`，`EXPECTED` 清單要手動維護（`CarrierImportChoiceError`、`BuiltinRuleDeleteError` 沒列，目前被 UI 擋住）。修法：`ExpectedError` 基底類別（REVIEW-2026-11-17 B1）。觸發點：出現沒列進清單的預期例外，或要再新增一種預期例外
- 拆 `entryService.ts`（~~526~~ 433 行，R3 後）：分類載入、文字建檔、~~修正學習、~~待確認解決、批次確認、品項對位、照片、刪除都在一檔；純搬移成 `classifyService`~~／`correctionService`~~，其餘併入既有 `recordService`。~~順手把 `correctCategory` 的規則與紀錄改成同一個 transaction（目前分兩個，紀錄寫入失敗時規則已學成，機率極低；REVIEW-2026-11-17 A1、B2）。~~（R3 後 `correctCategory` 只寫紀錄，這半已消失）R3 碰到下面的觸發點但拆檔不在範圍，未做。觸發點：要動 `resolvePending` 或 `correctCategory` 的邏輯時（使用者 2026-11-25 改的觸發點；原「下一個碰 entryService 的批次」在 pending-bulk-confirm 時已碰到但沒做）
- 寫入後自動重新整理：共用狀態靠每頁 `onMounted(refreshRecords)` 與每個寫入點後手動 refresh，record-edit-categories 修過一次漏呼叫（REVIEW-2026-11-17 B3）。觸發點：下一次又出現「忘了重新整理」的 bug
- 搜尋不轉全形半形：紀錄頁搜尋只 `toLowerCase`，「ＡＢＣ」搜不到「ABC」；分類比對那邊有用 `normalizeInput`（REVIEW-2026-11-17 B8）。觸發點：使用者打全形字搜尋找不到
- 合併時品項金額來源不一致：`mergeRecords` 品項是「項數多者勝」，手輸或 QR 的品項比載具多時，載具的單品小計會被丟掉；QR 品項金額恆 `null`、載具是小計（REVIEW-2026-11-17 A6／C9）。觸發點：分析頁重複購買的金額明顯估錯
- 有讀取者、沒有 UI 的設定：`defaults.qty`、`confidence.pendingBelow`、`export.delimiter`、`backup.remindAfterDays`（REVIEW-2026-11-17 B6）。觸發點：想調整其中一個
- 大頁面與重複樣式：`BackupView.vue` 646 行（匯出、載具匯入、還原）、`PendingView.vue` 641 行；底部固定列 `.with-bar`／`.bar` 在 RecordsView 與 PendingView 各一份（REVIEW-2026-11-17 B7、REVIEW-2026-11-25 C1）。觸發點：出現第三處底部列，或下次大改其中一頁
- 設定頁一半是開發期工具（發票樣本、QR 實驗室、照片壓縮），可收進「進階」（REVIEW-2026-11-17 C7）。觸發點：使用者覺得設定頁太亂
- 小一致性問題：`QrLabView.vue` `run()` 的 catch 直接顯示 `err.message`，沒走 `handleError`、不進錯誤紀錄；`index.html` viewport 的 `user-scalable=no` 在非 iOS 會擋放大（REVIEW-2026-11-17 QrLab、D4）。觸發點：QR 實驗室下架，或有人需要放大畫面
- 紀錄頁「本月」總覽不跟資料延遲：載具每月匯入一次，月初打開紀錄頁時本月總覽是「本月還沒有紀錄」（month-overview 決定不做月份切換；分析頁在 A1 改成可選月份，這裡沒跟）。觸發點：每月匯入後打開紀錄頁，覺得本月總覽是空的很困擾
- 重新套用規則到舊紀錄（R2 不做，使用者 2026-12-16 決定）：新規則只影響之後新增或匯入的紀錄，R2 後手機上舊紀錄仍有約 18 筆分錯、38 筆待確認（以 2026-12-16 備份估）。做法是設定頁一個動作，只重跑 `categorySource === 'rule'` 與待確認的紀錄，先預覽會改變的筆數再寫入；design §6.3 只寫了「刪除規則不回溯修改既有紀錄」（693 行），新規則套用到舊紀錄 design 沒有明講，做之前要另外決定。觸發點：使用者想讓舊紀錄也套用新規則
- 多數決不排除促銷行與 ≤ 0 元的列（R2 發現）：「飲料促」「指定飲料第二件 N 折」這類列也算一票，例如「某花茶×2＋某點心×2＋飲料促」被判成飲料；C1.5 只在重複購買排除 ≤ 0 元。觸發點：真機看到某筆被促銷行拉到錯的類別
- 量販店發票依品項分攤到各類別（C3 研究的做法 B，使用者 2026-12-22 決定不做）：好市多一張發票食物、日用品、居家混在一起，仍整張歸一類（2026-12-16 備份估 9 月約 $11,500 歸錯，9 月真正最大的類別是飲食）。要做之前先解決：(1) 品項類別沒有來源，分不出使用者標的還是規則跑的；整筆修正不改品項類別，分攤會讓過期的品項類別蓋過使用者的整筆指定（備份 5 筆受影響，4 筆是使用者改過的）；重分類時 `applyClassification` 也會覆寫品項類別。(2) 已確認的紀錄沒有逐項標記入口（逐項面板只在改整筆類別時出現）。(3) 逐項標記會建完整品名規則，量販店品名少重複，規則會一直長。分攤細節：負數列併入前一列只對好市多成立（蝦皮的整單折扣在最後幾列），要按比例縮放到紀錄金額（未稅品項、未列出的整單折扣）。觸發點：想看準確的類別分布
- 單筆大額用絕對門檻不認人：月對月的 `largeAmount` 預設 10,000，收入或消費習慣不同的人要自己調；好市多這類每月固定、但低於門檻的大採購（真實資料 $9,264）仍會主導日用品的月對月（A2 已知限制）。觸發點：真機看到某類別的月對月總是被同一種大採購主導
- ~~純文件 push 不觸發 CI：`deploy.yml` 的 `on.push` 加 `paths-ignore: ['**/*.md']`（11/17 後 28 次 push 有 12 次只改 `.md`，build 產物不變）。純文件 commit 之後查不到 Actions 紀錄，「看 Actions 綠燈」的流程與 README〈部署〉要一起改。觸發點：ci-no-audit 連續 3 次 push 的 npm ci ≤ 10 秒~~（ci-docs-skip，2026-12-23 關閉）
- 開發依賴的弱點：2026-12-23 `npm audit` 有 28 個（critical 在 vite、tinypool、cross-spawn），`npm audit --omit=dev` 是 0 個。不跨大版本的 `npm audit fix` 可降到 11 個、只動 lockfile；tinypool 要升 vitest 5。觸發點：下一次動依賴時，或 `--omit=dev` 出現弱點

已評估、未採用：沒有總計額時用品項加總帶入金額（見 design.md §5.3 的觸發點）；待確認卡依原因聚焦欄位（design.md §3.7，使用者 2026-10-29 回覆用起來不覺得找欄位麻煩，關掉 ticket）。

---

## 待驗證的假設

程式已經照規格寫好，但這四件事**還沒有任何真實資料證實過**。寫在這裡是因為
它們錯了的話，修的地方是確定的、而且很小——刻意保留的可調整空間。

| 假設 | 現在怎麼處理 | 證實或推翻後要改哪 |
|---|---|---|
| 品項第三欄是「單價」還是「小計」 | 1 張支持單價、0 張反例，政策未改（見 design.md §5.3） | `createFromInvoice()` 的 items 對應 + 記一筆頁那句說明 |
| 合規左方 QR 的 77 碼表頭 | ✅ 已證實：2 張合規樣本在 /qr-lab、1 張在記一筆解析正確 | — |
| 中文編碼參數 | ✅ 已定案：不依參數判斷，見 design.md §5.3.1 | — |
| `invoiceKey` 能正確去重真實發票 | ✅ 已證實：2026-10-14 真機上，記一筆拍 QR 的紀錄與發票存摺 CSV 的同一張合併成 1 筆 | — |
| 分析四條規則的門檻 | 憑常識設的預設值 | 分析頁即時調整，不必改程式 |

**好消息是目前沒有任何需要遷移的資料**：手輸紀錄的 `invoiceKey` 恆為 `null`，
品項的金額欄位是 `null` 而不是猜出來的數字。假設推翻了也不會留下錯資料。

---

## 之後可做的事

| 項目 | 需要什麼 |
|---|---|
| 店家名稱合併工具（§8.2 已知限制） | 實際遇到 Netflix / 網飛 這類問題時再做 |
| ~~元件測試~~ | ~~無阻塞。記帳頁與編輯頁現在只有 service 層測試~~（B1 起陸續補上，現有 7 個頁面測試；B8 已更正 FEATURES，這裡漏改，hardening 2026-11-17 補） |
| 從相簿選圖時讀 EXIF 拍攝時間 | 現在 `capturedAt` 是匯入時間 |
| OCR、AI 分類、財政部官方載具格式 | 都在 v1 範圍外，需要時先討論（發票存摺 CSV 匯入已在 C2 完成） |

---

## 開發指令

```bash
npm run dev        # 本機開發（會跳過安裝閘門，需按頁面上的 dev bypass）
npm test           # 跑測試（單次）
npm run test:watch # 跑測試（watch）
npm run build      # typecheck + build
npm run typecheck  # 只跑 vue-tsc
npm run lint       # ESLint
```

push 到 `main` 會自動跑 CI（lint → test → build → deploy）。

---

## 需要記住的幾個坑

1. **CI 與本機的依賴差異**：本機 `npm install` 會帶進傳遞依賴，CI 的 `npm ci` 照 lock 安裝不會。`@types/node` 就是這樣漏掉的。要驗 CI 行為，用乾淨 clone + `npm ci`，不要只信本機。

2. **IndexedDB transaction 會自動 commit**：`transaction()` 的 `fn` 裡只能 await 儲存層方法。await 影像壓縮、雜湊、fetch、計時器會讓 transaction 提前結束，之後的寫入直接報錯。前處理一律在開 transaction 之前做完。（design.md §2.2）

3. **iOS Safari 沒有 `display-mode` media query**：standalone 偵測必須同時查 `navigator.standalone`，少了會把主畫面 App 誤判成分頁。

4. **GitHub Pages 沒有 SPA rewrite**：router 用 hash 模式，不要改成 history。

5. **Git remote 走 SSH**：HTTPS 沒有 token，push 會失敗。

6. **Vue 深層響應式物件不可寫進 IndexedDB**：`ref(x).value` 和 `reactive(x)` 都是
   Proxy，structured clone 會丟 `DataCloneError`。任何之後要寫回資料庫的資料，
   一律用 `shallowRef` 或 `toRaw`。fake-indexeddb 接受 Proxy，所以單元測試抓不到，
   只有真機會炸。（design.md §11.3）

7. **UI 的 async handler 一定要 try/catch 並把錯誤顯示出來**。Promise 被吞掉時
   使用者看到的是「按鈕沒反應」，完全無法除錯。Phase 6 就是這樣卡住的。
   現在有兩層防護：`no-floating-promises` 在 lint 擋下，全域 handler 在
   執行期接住漏網的。

8. **iPhone 上沒有 console**。要除錯只能靠設定頁的「未處理的錯誤」清單，
   或接上 Mac Safari 的網頁檢閱器（design.md §13.5）。

9. ~~**`entryService.test.ts:85` 有時區 bug**：用 UTC 的今天比對本地時間算的「昨天」，
   台北時間 00:00–08:00 跑必定失敗（CI 在 UTC 不受影響）。這個時段在本機跑測試用
   `TZ=UTC npm test`。~~（entryservice-tz-test，2026-10-23 已修：改用 `addDays(todayIso(), -1)`）

10. **好市多 App 的「發票開立通知」不是合規發票**：左方 QR 沒有 77 碼表頭，只有品項，
    所以讀不到號碼、日期、總計額，記一筆會請你自己填金額。這是設計上的行為。

11. **熱感紙列印品質差的發票讀不到**：白巷子那張的左方 QR 定位方塊太細、模組斷線，
    zxing 與 iPhone 內建相機都讀不出來。不處理；9b-3 樣本中讀不到的超過一張再評估。

12. **`useRecords` 是模組單例**：紀錄與類別存在模組層的 `shallowRef`，只有 `refreshRecords()` 會填，頁面進來要自己呼叫，不能假設別頁載入過（record-edit-categories）。頁面測試之間也不會重設，測試結果會依賴執行順序；要模擬「沒載入過」就在該條 it 內清 `useRecords().categories.value`。

13. **jsdom 的 `DOMException` 不是 `Error` 子類**：錯誤紀錄的 message 會記成 `{}`（測試因此只斷言 where 與筆數）。推測真機不會（WebIDL 規定原型是 `Error.prototype`）。觸發點：真機錯誤紀錄出現 `{}`（原 ticket，2026-10-29 移到這裡）
