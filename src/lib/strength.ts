/**
 * 重量訓練換算公式。所有重量單位皆為公斤。
 *
 * 流程：完成次數 + RIR = 力竭總次數（記作 nRM）
 *      → Epley 推算 1RM
 *      → 依目標次數 + 目標 RIR 反推建議重量
 */

/** 預設取整級距：一般健身房槓片能組出的最小重量差 */
export const PLATE_STEP_KG = 2.5;

/** RIR 超過這個值，主觀判斷誤差明顯變大 */
export const RELIABLE_RIR_MAX = 3;

/** 力竭總次數超過這個值，線性公式誤差明顯變大 */
export const RELIABLE_REPS_MAX = 12;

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
