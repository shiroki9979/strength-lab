import { describe, expect, it } from "vitest";
import {
  brzyckiOneRepMax,
  convertWeight,
  epleyOneRepMax,
  epleyWeightFor,
  repsToFailure,
  roundToPlate,
  targetRows,
} from "./strength";

// 數字取自教練提供的換算範例
describe("教練範例：240 公斤做 6 下、RIR 3", () => {
  const rtf = repsToFailure(6, 3);
  const oneRepMax = epleyOneRepMax(240, rtf);

  it("6 下 + RIR 3 = 9RM", () => {
    expect(rtf).toBe(9);
  });

  it("Epley 推算 1RM = 312 公斤", () => {
    expect(oneRepMax).toBeCloseTo(312, 6);
  });

  it("Brzycki 參考值約 308.6 公斤", () => {
    expect(brzyckiOneRepMax(240, rtf)).toBeCloseTo(308.57, 2);
  });

  it("目標 20 下 + RIR 2（22RM）= 180 公斤", () => {
    expect(epleyWeightFor(oneRepMax, repsToFailure(20, 2))).toBeCloseTo(180, 6);
  });

  it("目標 20 下 + RIR 1（21RM）= 183.53 公斤", () => {
    expect(epleyWeightFor(oneRepMax, repsToFailure(20, 1))).toBeCloseTo(183.53, 2);
  });
});

describe("教練範例：200 公斤做 12 下、RIR 3", () => {
  const oneRepMax = epleyOneRepMax(200, repsToFailure(12, 3));

  it("15RM 推算 1RM = 300 公斤", () => {
    expect(oneRepMax).toBeCloseTo(300, 6);
  });

  it.each([
    [8, 3, 219.5, 220, 220],
    [8, 2, 225.0, 225, 225],
    [6, 3, 230.8, 230, 231.25],
    [6, 2, 236.8, 237.5, 236.25],
  ])(
    "%i 下 / RIR %i → %f 公斤，取整 2.5 為 %f、取整 1.25 為 %f",
    (reps, rir, raw, rounded, rounded125) => {
      const weight = epleyWeightFor(oneRepMax, repsToFailure(reps, rir));
      expect(weight).toBeCloseTo(raw, 1);
      expect(roundToPlate(weight)).toBe(rounded);
      expect(roundToPlate(weight, 1.25)).toBe(rounded125);
    },
  );
});

describe("目標區間：200 公斤做 12 下、RIR 3，目標 6～8 下、RIR 2～3", () => {
  const rows = targetRows(
    epleyOneRepMax(200, repsToFailure(12, 3)),
    { from: 6, to: 8 },
    { from: 2, to: 3 },
  );

  it("依等效 RM 分組，由輕到重，同 RM 的組合次數多的在前", () => {
    expect(rows.map(({ rm, combos }) => ({ rm, combos }))).toEqual([
      { rm: 11, combos: [{ reps: 8, rir: 3 }] },
      {
        rm: 10,
        combos: [
          { reps: 8, rir: 2 },
          { reps: 7, rir: 3 },
        ],
      },
      {
        rm: 9,
        combos: [
          { reps: 7, rir: 2 },
          { reps: 6, rir: 3 },
        ],
      },
      { rm: 8, combos: [{ reps: 6, rir: 2 }] },
    ]);
  });

  it("每列的重量與 2.5 公斤取整", () => {
    expect(rows.map((row) => row.weight.toFixed(1))).toEqual(["219.5", "225.0", "230.8", "236.8"]);
    expect(rows.map((row) => roundToPlate(row.weight))).toEqual([220, 225, 230, 237.5]);
  });
});

describe("邊界情況", () => {
  it("做 1 下的重量就是 1RM", () => {
    expect(epleyOneRepMax(100, 1)).toBe(100);
    expect(epleyWeightFor(100, 1)).toBe(100);
  });

  it("正推再反推會回到原重量", () => {
    const oneRepMax = epleyOneRepMax(87.5, 7);
    expect(epleyWeightFor(oneRepMax, 7)).toBeCloseTo(87.5, 9);
  });

  it("Brzycki 在 37 下以上無法計算", () => {
    expect(brzyckiOneRepMax(100, 37)).toBeNull();
    expect(brzyckiOneRepMax(100, 40)).toBeNull();
  });

  it("取整到 2.5 公斤", () => {
    expect(roundToPlate(101.2)).toBe(100);
    expect(roundToPlate(101.3)).toBe(102.5);
  });

  it("取整到 1.25 公斤，剛好在中間時往上", () => {
    expect(roundToPlate(100.625, 1.25)).toBe(101.25);
  });
});

describe("公斤與磅換算（取到小數 1 位）", () => {
  it("100 公斤 = 220.5 磅", () => {
    expect(convertWeight(100, "kg", "lb")).toBe(220.5);
  });

  it("220.5 磅 = 100 公斤", () => {
    expect(convertWeight(220.5, "lb", "kg")).toBe(100);
  });

  it("225 磅 = 102.1 公斤", () => {
    expect(convertWeight(225, "lb", "kg")).toBe(102.1);
  });
});
