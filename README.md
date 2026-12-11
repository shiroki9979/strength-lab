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

## 開發

需要 Node.js 22 以上。

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # 單元測試（Vitest）
npm run lint
npm run build
```

## 技術

- [Next.js](https://nextjs.org)（App Router）+ TypeScript
- [shadcn/ui](https://ui.shadcn.com)（Base UI）+ Tailwind CSS
- [Vitest](https://vitest.dev)

> 結果為公式估算值，實際重量請依當天狀況調整。
