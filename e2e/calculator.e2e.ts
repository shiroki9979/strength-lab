import { expect, test, type Page } from "@playwright/test";

async function fillRange(page: Page, label: string, from: string, to: string) {
  const group = page.getByRole("group", { name: label });
  await group.getByLabel("從", { exact: true }).fill(from);
  await group.getByLabel("到", { exact: true }).fill(to);
}

async function fillSet(
  page: Page,
  set: { weight: string; reps: string; rir: string; targetReps: string; targetRir: string },
) {
  await page.getByLabel("完成重量", { exact: true }).fill(set.weight);
  await page.getByLabel("完成次數", { exact: true }).fill(set.reps);
  await page.getByLabel("RIR 保留次數", { exact: true }).fill(set.rir);
  await fillRange(page, "目標次數", set.targetReps, set.targetReps);
  await fillRange(page, "目標 RIR", set.targetRir, set.targetRir);
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("還沒輸入重量時提示先輸入", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1, name: "重訓重量換算" })).toBeVisible();
  await expect(page.getByText("輸入完成重量後就會顯示結果")).toBeVisible();
});

test("依 README 的例子算出建議重量與高次數提醒", async ({ page }) => {
  await fillSet(page, { weight: "240", reps: "6", rir: "3", targetReps: "20", targetRir: "2" });

  await expect(page.getByText("20 下、保留 2 下的建議重量")).toBeVisible();
  await expect(page.getByText("180kg", { exact: true })).toBeVisible();
  await expect(page.getByText("6 下 + RIR 3 = 9RM")).toBeVisible();
  await expect(page.getByText("312.0 kg")).toBeVisible();
  await expect(page.getByText(/目標是高次數（22RM）/)).toBeVisible();
});

test("切換取整方式會改變顯示的重量", async ({ page }) => {
  // 200 kg × 12 下 RIR 3 → 1RM 300 kg → 8RM 為 236.8 kg
  await fillSet(page, { weight: "200", reps: "12", rir: "3", targetReps: "6", targetRir: "2" });
  await expect(page.getByText("236.8kg", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "1 kg" }).click();
  await expect(page.getByText("237kg", { exact: true })).toBeVisible();
  await expect(page.getByText("計算值 236.8 kg")).toBeVisible();

  await page.getByRole("button", { name: "1.25 kg" }).click();
  await expect(page.getByText("236.25kg", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "2.5 kg" }).click();
  await expect(page.getByText("237.5kg", { exact: true })).toBeVisible();
});

test("目標次數與 RIR 填區間時顯示重量區間與對照表", async ({ page }) => {
  // 200 kg × 12 下 RIR 3 → 15RM → 1RM 300 kg
  await fillSet(page, { weight: "200", reps: "12", rir: "3", targetReps: "8", targetRir: "2" });
  await fillRange(page, "目標次數", "6", "8");
  await fillRange(page, "目標 RIR", "2", "3");

  await expect(page.getByText("6～8 下、保留 2～3 下的建議重量")).toBeVisible();
  await expect(page.getByText("219.5～236.8kg", { exact: true })).toBeVisible();
  const cells = (row: number) => page.getByRole("row").nth(row).getByRole("cell");
  await expect(cells(1)).toHaveText(["8 下 / RIR 3", "11RM", "219.5"]);
  await expect(cells(2)).toHaveText(["8 下 / RIR 2（或 7 下 / RIR 3）", "10RM", "225"]);

  await page.getByRole("button", { name: "2.5 kg" }).click();
  await expect(page.getByText("220～237.5kg", { exact: true })).toBeVisible();
  await expect(page.getByText("計算值 219.5～236.8 kg")).toBeVisible();
  await expect(cells(1)).toHaveText(["8 下 / RIR 3", "11RM", "219.5", "220"]);
  await expect(cells(2)).toHaveText(["8 下 / RIR 2（或 7 下 / RIR 3）", "10RM", "225.0", "225"]);
  await expect(cells(3)).toHaveText(["7 下 / RIR 2（或 6 下 / RIR 3）", "9RM", "230.8", "230"]);
  await expect(cells(4)).toHaveText(["6 下 / RIR 2", "8RM", "236.8", "237.5"]);

  await fillRange(page, "目標次數", "9", "8");
  await expect(page.getByText("請確認每個欄位都填了有效的數字")).toBeVisible();
  await expect(
    page.getByRole("group", { name: "目標次數" }).getByLabel("從", { exact: true }),
  ).toHaveAttribute("aria-invalid", "true");
});

test("切換 kg／lb 會換算完成重量並改用該單位顯示結果", async ({ page }) => {
  // 100 kg × 5 下 RIR 0 → 1RM 116.7 kg；換成 220.5 lb → 1RM 257.3 lb
  await fillSet(page, { weight: "100", reps: "5", rir: "0", targetReps: "8", targetRir: "2" });
  const weight = page.getByLabel("完成重量", { exact: true });

  await page.getByRole("button", { name: "lb", exact: true }).click();
  await expect(weight).toHaveValue("220.5");
  await expect(page.getByText("257.3 lb")).toBeVisible();
  await expect(page.getByRole("button", { name: "5 lb", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "kg", exact: true }).click();
  await expect(weight).toHaveValue("100");
  await expect(page.getByText("116.7 kg")).toBeVisible();
});

test("加減按鈕調整次數，且不會低於下限", async ({ page }) => {
  const reps = page.getByLabel("完成次數", { exact: true });
  await expect(reps).toHaveValue("8");

  await page.getByRole("button", { name: "完成次數加 1" }).click();
  await expect(reps).toHaveValue("9");

  await reps.fill("1");
  await page.getByRole("button", { name: "完成次數減 1" }).click();
  await expect(reps).toHaveValue("1");
});

test("無效的輸入不顯示結果並標記欄位", async ({ page }) => {
  await page.getByLabel("完成重量", { exact: true }).fill("abc");

  await expect(page.getByText("請確認每個欄位都填了有效的數字")).toBeVisible();
  await expect(page.getByLabel("完成重量", { exact: true })).toHaveAttribute(
    "aria-invalid",
    "true",
  );
});
