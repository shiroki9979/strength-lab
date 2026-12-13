/**
 * 重量訓練換算公式。Epley 與 Brzycki 是比例公式，重量用公斤或磅都適用。
 *
 * 流程：完成次數 + RIR = 力竭總次數（記作 nRM）
 *      → Epley 推算 1RM
 *      → 依目標次數 + 目標 RIR 反推建議重量
 */

/** 預設取整級距：一般健身房槓片能組出的最小重量差 */
export const PLATE_STEP_KG = 2.5;

/** RIR 超過這個值，主觀判斷誤差明顯變大 */
export const RELIABLE_RIR_MAX = 3;

/** 力竭總次數超過這個值，公式誤差明顯變大（見 docs/research/1rm-rir-accuracy.md） */
export const RELIABLE_REPS_MAX = 10;

/** Brzycki 公式建議只用在 10 下以內 */
export const BRZYCKI_REPS_MAX = 10;

/** RIR 有效次數疊加：完成次數 + RIR = 力竭總次數 */
export function repsToFailure(reps: number, rir: number): number {
  return reps + rir;
}

/** Epley：1RM = 完成重量 × (1 + 力竭總次數 / 30)。做 1 下的重量就是 1RM 本身。 */
export function epleyOneRepMax(weight: number, repsToFailure: number): number {
  if (repsToFailure <= 1) return weight;
  return weight * (1 + repsToFailure / 30);
}

/** Epley 反推：建議重量 = 1RM / (1 + 目標力竭總次數 / 30) */
export function epleyWeightFor(oneRepMax: number, repsToFailure: number): number {
  if (repsToFailure <= 1) return oneRepMax;
  return oneRepMax / (1 + repsToFailure / 30);
}

/**
 * Brzycki：1RM = 完成重量 × 36 / (37 − 力竭總次數)。
 * 37 下以上分母為 0 或負數，無法計算，回傳 null。
 */
export function brzyckiOneRepMax(weight: number, repsToFailure: number): number | null {
  if (repsToFailure >= 37) return null;
  return (weight * 36) / (37 - repsToFailure);
}

/** 取整：四捨五入到 step 的倍數（預設 2.5 公斤） */
export function roundToStep(weight: number, step: number = PLATE_STEP_KG): number {
  return Math.round(weight / step) * step;
}

export interface Range {
  from: number;
  to: number;
}

/** 力竭總次數相同的目標組合共用一列：力竭總次數、組合（次數多的在前）與建議重量 */
export interface TargetRow {
  rm: number;
  combos: { reps: number; rir: number }[];
  weight: number;
}

/** 目標次數與目標 RIR 的區間內所有組合，依力竭總次數分組，由輕（RM 大）到重排列 */
export function targetRows(oneRepMax: number, reps: Range, rir: Range): TargetRow[] {
  const rows = new Map<number, TargetRow>();
  for (let r = reps.to; r >= reps.from; r--) {
    for (let ri = rir.to; ri >= rir.from; ri--) {
      const rm = repsToFailure(r, ri);
      const row = rows.get(rm) ?? { rm, combos: [], weight: epleyWeightFor(oneRepMax, rm) };
      row.combos.push({ reps: r, rir: ri });
      rows.set(rm, row);
    }
  }
  return [...rows.values()].sort((a, b) => b.rm - a.rm);
}

export type WeightUnit = "kg" | "lb";

/** 1 磅 = 0.45359237 公斤（國際定義） */
const KG_PER_LB = 0.45359237;

/** 公斤與磅互換，取到小數 1 位（例如 100 kg → 220.5 lb） */
export function convertWeight(weight: number, from: WeightUnit, to: WeightUnit): number {
  if (from === to) return weight;
  const converted = to === "lb" ? weight / KG_PER_LB : weight * KG_PER_LB;
  return Math.round(converted * 10) / 10;
}
