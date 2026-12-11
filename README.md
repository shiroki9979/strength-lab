# strength-lab

Strength training load calculator using Epley 1RM and RIR-based estimation. Built with Next.js and shadcn/ui.

重訓重量換算工具：輸入這次的重量、完成次數與 RIR（保留次數），推算下一組目標次數與 RIR 對應的建議重量。

## 計算方式

1. **力竭總次數** = 完成次數 + RIR（RIR 有效次數疊加，例如 6 下 + RIR 3 = 9RM）
2. **估算 1RM（Epley）** = 重量 × (1 + 力竭總次數 / 30)
3. **建議重量** = 1RM ÷ (1 + 目標力竭總次數 / 30)

例：240 kg 做 6 下、RIR 3 → 1RM 312 kg → 目標 20 下、RIR 2（22RM）→ 180 kg

另外顯示 Brzycki 公式（1RM = 重量 × 36 / (37 − 次數)）作為 10 下以內的參考值，並在高次數（超過 12RM）或 RIR 超過 3 時提示誤差較大。結果可選擇不取整、取整到 1 kg 或 2.5 kg。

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

打開 http://localhost:3000 就能看到畫面，修改程式碼後頁面會自動更新。想在手機上看，讓手機和電腦連同一個 Wi-Fi，打開終端機顯示的 Network 網址。

### 常用指令

| 指令                | 用途                         |
| ------------------- | ---------------------------- |
| `npm run dev`       | 啟動開發伺服器               |
| `npm test`          | 執行單元測試（Vitest）       |
| `npm run typecheck` | TypeScript 型別檢查          |
| `npm run lint`      | ESLint 檢查                  |
| `npm run format`    | 用 Prettier 排版所有檔案     |
| `npm run build`     | 建置正式版本（部署前確認用） |

送出 PR 前，建議跑過 `npm test`、`npm run typecheck`、`npm run lint` 和 `npm run format:check`。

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
