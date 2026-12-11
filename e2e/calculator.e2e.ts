import { expect, test, type Page } from "@playwright/test";

function rangeEnd(page: Page, label: string, end: "從" | "到") {
  return page.getByRole("group", { name: label }).getByLabel(end, { exact: true });
}

async function fillRange(page: Page, label: string, from: string, to: string) {
  await rangeEnd(page, label, "從").fill(from);
  await rangeEnd(page, label, "到").fill(to);
}

async function switchMode(page: Page, mode: "單一" | "區間") {
  await page.getByRole("button", { name: mode, exact: true }).click();
}

async function fillSet(
  page: Page,
  set: { weight: string; reps: string; rir: string; targetReps: string; targetRir: string },
) {
  await page.getByLabel("完成重量", { exact: true }).fill(set.weight);
  await page.getByLabel("完成次數", { exact: true }).fill(set.reps);
  await page.getByLabel("RIR 保留次數", { exact: true }).fill(set.rir);
  await page.getByLabel("目標次數", { exact: true }).fill(set.targetReps);
  await page.getByLabel("目標 RIR", { exact: true }).fill(set.targetRir);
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

test("預設是單一目標：目標次數與 RIR 各一格，結果只顯示單一重量", async ({ page }) => {
  await expect(page.getByRole("button", { name: "單一", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByLabel("從", { exact: true })).toHaveCount(0);
  await expect(page.getByLabel("到", { exact: true })).toHaveCount(0);

  // 200 kg × 12 下 RIR 3 → 1RM 300 kg → 6 下 RIR 2（8RM）為 236.8 kg
  await fillSet(page, { weight: "200", reps: "12", rir: "3", targetReps: "6", targetRir: "2" });
  await expect(page.getByText("6 下、保留 2 下的建議重量")).toBeVisible();
  await expect(page.getByText("236.8kg", { exact: true })).toBeVisible();
  await expect(page.getByText("6 下 + RIR 2 = 8RM")).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(0);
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

test("切到區間模式時顯示重量區間與對照表", async ({ page }) => {
  // 200 kg × 12 下 RIR 3 → 15RM → 1RM 300 kg
  await fillSet(page, { weight: "200", reps: "12", rir: "3", targetReps: "6", targetRir: "2" });
  await switchMode(page, "區間");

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
});

test("區間的「從」大於「到」時不顯示結果並標記欄位", async ({ page }) => {
  await fillSet(page, { weight: "200", reps: "12", rir: "3", targetReps: "6", targetRir: "2" });
  await switchMode(page, "區間");

  await fillRange(page, "目標次數", "9", "8");

  await expect(page.getByText("請確認每個欄位都填了有效的數字")).toBeVisible();
  await expect(rangeEnd(page, "目標次數", "從")).toHaveAttribute("aria-invalid", "true");
});

test("單一 → 區間：「從」沿用單一目標的值，「到」預設等於「從」，結果不變", async ({ page }) => {
  // 200 kg × 12 下 RIR 3 → 1RM 300 kg → 6 下 RIR 2（8RM）為 236.8 kg
  await fillSet(page, { weight: "200", reps: "12", rir: "3", targetReps: "6", targetRir: "2" });

  await switchMode(page, "區間");

  await expect(rangeEnd(page, "目標次數", "從")).toHaveValue("6");
  await expect(rangeEnd(page, "目標次數", "到")).toHaveValue("6");
  await expect(rangeEnd(page, "目標 RIR", "從")).toHaveValue("2");
  await expect(rangeEnd(page, "目標 RIR", "到")).toHaveValue("2");
  await expect(page.getByText("236.8kg", { exact: true })).toBeVisible();
});

test("區間 → 單一：保留「從」的值，結果回到單一重量、不顯示對照表", async ({ page }) => {
  await fillSet(page, { weight: "200", reps: "12", rir: "3", targetReps: "6", targetRir: "2" });
  await switchMode(page, "區間");
  await fillRange(page, "目標次數", "7", "8");
  await fillRange(page, "目標 RIR", "2", "3");

  await switchMode(page, "單一");

  await expect(page.getByLabel("目標次數", { exact: true })).toHaveValue("7");
  await expect(page.getByLabel("目標 RIR", { exact: true })).toHaveValue("2");
  // 1RM 300 kg → 7 下 RIR 2（9RM）為 230.8 kg，預設不取整
  await expect(page.getByText("7 下、保留 2 下的建議重量")).toBeVisible();
  await expect(page.getByText("230.8kg", { exact: true })).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(0);
});

test("區間 → 單一 → 區間，「從」沒改過時還原原本的「到」", async ({ page }) => {
  await fillSet(page, { weight: "200", reps: "12", rir: "3", targetReps: "6", targetRir: "2" });
  await switchMode(page, "區間");
  await fillRange(page, "目標次數", "6", "8");
  await fillRange(page, "目標 RIR", "2", "3");

  await switchMode(page, "單一");
  await switchMode(page, "區間");

  await expect(rangeEnd(page, "目標次數", "從")).toHaveValue("6");
  await expect(rangeEnd(page, "目標次數", "到")).toHaveValue("8");
  await expect(rangeEnd(page, "目標 RIR", "從")).toHaveValue("2");
  await expect(rangeEnd(page, "目標 RIR", "到")).toHaveValue("3");
});

test("單一模式改了「從」再切回區間，只有改過的那一項「到」等於新的「從」", async ({ page }) => {
  await fillSet(page, { weight: "200", reps: "12", rir: "3", targetReps: "6", targetRir: "2" });
  await switchMode(page, "區間");
  await fillRange(page, "目標次數", "6", "8");
  await fillRange(page, "目標 RIR", "2", "3");
  await switchMode(page, "單一");

  await page.getByLabel("目標次數", { exact: true }).fill("10");
  await switchMode(page, "區間");

  await expect(rangeEnd(page, "目標次數", "從")).toHaveValue("10");
  await expect(rangeEnd(page, "目標次數", "到")).toHaveValue("10");
  await expect(rangeEnd(page, "目標 RIR", "從")).toHaveValue("2");
  await expect(rangeEnd(page, "目標 RIR", "到")).toHaveValue("3");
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
