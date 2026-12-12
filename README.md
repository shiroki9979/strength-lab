# strength-lab

Strength training load calculator using Epley 1RM and RIR-based estimation. Built with Next.js and shadcn/ui.

重訓重量換算工具：輸入這次的重量、完成次數與 RIR（保留次數），推算下一組目標次數與 RIR 對應的建議重量。

網址：<https://shiro-strength-lab.vercel.app>（部署在 Vercel，`main` 更新後會自動重新部署）

## 計算方式

1. **力竭總次數** = 完成次數 + RIR（RIR 有效次數疊加，例如 6 下 + RIR 3 = 9RM）
2. **估算 1RM（Epley）** = 完成重量 × (1 + 力竭總次數 / 30)
3. **建議重量** = 1RM ÷ (1 + 目標力竭總次數 / 30)

例：240 kg 做 6 下、RIR 3 → 1RM 312 kg → 目標 20 下、RIR 2（22RM）→ 180 kg

「下一組的目標」預設是單一目標，目標次數與目標 RIR 各填一個數字。切到「區間」模式後可以填區間（例如 6～8 下、RIR 2～3），會顯示建議重量區間，並列出每種組合依力竭總次數分組的對照表。切換模式時已填的數字會保留：切到區間時「到」預設等於「從」，切回單一時沿用「從」。

另外顯示 Brzycki 公式（1RM = 完成重量 × 36 / (37 − 力竭總次數)）作為 10 下以內的參考值，並在力竭總次數超過 10 下（10RM）或 RIR 超過 3 時提示誤差較大（依據見 [`docs/research/1rm-rir-accuracy.md`](docs/research/1rm-rir-accuracy.md)）。結果可選擇不取整、取整到 1 kg、1.25 kg 或 2.5 kg。

重量單位可切換 kg／lb，切換時會把輸入的完成重量直接換算成另一個單位（1 lb = 0.45359237 kg），lb 可取整到 2.5 lb 或 5 lb。

計算邏輯在 [`src/lib/strength.ts`](src/lib/strength.ts)，測試在 [`src/lib/strength.test.ts`](src/lib/strength.test.ts)。

## 本機開發

### 事前準備

- **Node.js 22 以上**。建議用 [nvm](https://github.com/nvm-sh/nvm)（Windows 用 [nvm-windows](https://github.com/coreybutler/nvm-windows)）或 [fnm](https://github.com/Schniz/fnm) 安裝，專案根目錄的 `.nvmrc` 已經指定版本，進到資料夾後執行 `nvm use` 即可切換。
- **Git**
- **編輯器**：建議用 VS Code。打開專案時會提示安裝推薦的擴充套件（ESLint、Prettier、Tailwind CSS IntelliSense、Vitest），裝好後存檔就會自動排版。

### 第一次啟動

```bash
git clone https://github.com/shiroki9979/strength-lab.git
cd strength-lab
nvm use
npm install
npm run dev
```

打開 http://localhost:3000 就能看到畫面，修改程式碼後頁面會自動更新。要在手機上測試，請用 Vercel 為每個 PR 產生的預覽網址。

### 常用指令

| 指令                | 用途                                      |
| ------------------- | ----------------------------------------- |
| `npm run dev`       | 啟動開發伺服器                            |
| `npm test`          | 執行單元測試（Vitest）                    |
| `npm run test:e2e`  | 建置正式版本並執行 E2E 測試（Playwright） |
| `npm run typecheck` | TypeScript 型別檢查                       |
| `npm run lint`      | ESLint 檢查                               |
| `npm run format`    | 用 Prettier 排版所有檔案                  |
| `npm run build`     | 建置正式版本（部署前確認用）              |

送出 PR 前，建議跑過 `npm test`、`npm run typecheck`、`npm run lint` 和 `npm run format:check`。

### Makefile

macOS、Linux 或 WSL 上也可以用 `make`（Windows 原生環境沒有 `make`，直接用上面的 npm 指令即可）：

```bash
make          # 列出所有指令
make install  # 依 package-lock.json 安裝相依套件
make dev      # 啟動開發伺服器
make check    # 送 PR 前的完整檢查：排版、lint、型別、測試
make e2e      # 建置正式版本並執行 E2E 測試
```

### E2E 測試

E2E 測試用 [Playwright](https://playwright.dev/)，放在 `e2e/`，檔名以 `.e2e.ts` 結尾（避免被 Vitest 撿去跑）。第一次執行前先下載瀏覽器：

```bash
npx playwright install chromium
```

`npm run test:e2e` 會先 `npm run build`，再在 3100 埠啟動正式版伺服器，分別用桌面版 Chrome 和手機（Pixel 7）尺寸跑一遍。本機若已有伺服器在 3100 埠，會直接沿用而不重新建置。除錯時可以用 `npx playwright test --ui` 開互動介面，失敗後用 `npx playwright show-report` 看報告。

CI 的 `e2e` job 會跑同一組測試，報告會上傳成 `playwright-report` artifact。

### 新增 shadcn/ui 元件

```bash
npx shadcn@latest add <元件名稱>
```

元件會放在 `src/components/ui/`。

## 技術

- [Next.js](https://nextjs.org)（App Router）+ TypeScript
- [shadcn/ui](https://ui.shadcn.com)（Base UI）+ Tailwind CSS
- [Vitest](https://vitest.dev)

> 結果為公式估算值，實際重量請依當天狀況調整。
