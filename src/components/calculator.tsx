"use client";

import { useId, useState } from "react";
import { MinusIcon, PlusIcon, TriangleAlertIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  BRZYCKI_REPS_MAX,
  RELIABLE_REPS_MAX,
  RELIABLE_RIR_MAX,
  brzyckiOneRepMax,
  convertWeight,
  epleyOneRepMax,
  repsToFailure,
  roundToPlate,
  targetRows,
  type Range,
  type WeightUnit,
} from "@/lib/strength";

const ROUNDING_OPTIONS = [
  { label: "不取整", step: "0" },
  { label: "1 kg", step: "1" },
  { label: "1.25 kg", step: "1.25" },
  { label: "2.5 kg", step: "2.5" },
];

const ROUNDING_OPTIONS_BY_UNIT: Record<WeightUnit, typeof ROUNDING_OPTIONS> = {
  kg: ROUNDING_OPTIONS,
  lb: [
    { label: "不取整", step: "0" },
    { label: "2.5 lb", step: "2.5" },
    { label: "5 lb", step: "5" },
  ],
};

function parseNumber(value: string, min: number, max: number, integer: boolean): number | null {
  if (value.trim() === "") return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max) return null;
  if (integer && !Number.isInteger(n)) return null;
  return n;
}

function formatWeight(value: number, step: number): string {
  if (step === 0) return Number.isInteger(value) ? String(value) : value.toFixed(1);
  // 取整後是 0.25 的倍數，浮點數能精確表示，直接轉字串就是 237、236.25、237.5
  return String(roundToPlate(value, step));
}

function formatRange({ from, to }: Range): string {
  return from === to ? String(from) : `${from}～${to}`;
}

function parseRange(from: string, to: string, min: number, max: number) {
  const f = parseNumber(from, min, max, true);
  const t = parseNumber(to, min, max, true);
  const inverted = f !== null && t !== null && f > t;
  return {
    range: f === null || t === null || inverted ? null : { from: f, to: t },
    fromInvalid: f === null || inverted,
    toInvalid: t === null || inverted,
  };
}

type TargetMode = "single" | "range";

export function Calculator() {
  const [weight, setWeight] = useState("");
  const [reps, setReps] = useState("8");
  const [rir, setRir] = useState("2");
  const [targetRepsFrom, setTargetRepsFrom] = useState("8");
  const [targetRepsTo, setTargetRepsTo] = useState("8");
  const [targetRirFrom, setTargetRirFrom] = useState("2");
  const [targetRirTo, setTargetRirTo] = useState("2");
  const [targetMode, setTargetMode] = useState<TargetMode>("single");
  const [rounding, setRounding] = useState("0");
  const [unit, setUnit] = useState<WeightUnit>("kg");
  // 上一次切換單位時的換算前後值，切回去時還原原本的輸入，來回切換不會因四捨五入而偏移
  const [lastConversion, setLastConversion] = useState({ from: "", to: "" });

  const maxWeight = unit === "kg" ? 1000 : convertWeight(1000, "kg", "lb");
  const w = parseNumber(weight, 0.1, maxWeight, false);
  const r = parseNumber(reps, 1, 50, true);
  const ri = parseNumber(rir, 0, 10, true);
  // 單一目標只看「從」，當成從＝到的區間來算
  const isRangeMode = targetMode === "range";
  const targetRepsInput = parseRange(
    targetRepsFrom,
    isRangeMode ? targetRepsTo : targetRepsFrom,
    1,
    50,
  );
  const targetRirInput = parseRange(
    targetRirFrom,
    isRangeMode ? targetRirTo : targetRirFrom,
    0,
    10,
  );
  const tr = targetRepsInput.range;
  const tri = targetRirInput.range;

  function changeUnit(next: WeightUnit) {
    let converted = weight;
    if (weight === lastConversion.to) converted = lastConversion.from;
    else if (w !== null) converted = String(convertWeight(w, unit, next));
    setLastConversion({ from: weight, to: converted });
    setWeight(converted);
    setUnit(next);
    if (!ROUNDING_OPTIONS_BY_UNIT[next].some((option) => option.step === rounding)) {
      setRounding("0");
    }
  }

  // 切回單一時記住「從」；再切回區間時「從」沒改過就沿用原本的「到」，改過就讓「到」等於新的「從」
  const [repsFromWhenSingle, setRepsFromWhenSingle] = useState(targetRepsFrom);
  const [rirFromWhenSingle, setRirFromWhenSingle] = useState(targetRirFrom);
  function changeTargetMode(next: TargetMode) {
    if (next === "range") {
      if (targetRepsFrom !== repsFromWhenSingle) setTargetRepsTo(targetRepsFrom);
      if (targetRirFrom !== rirFromWhenSingle) setTargetRirTo(targetRirFrom);
    } else {
      setRepsFromWhenSingle(targetRepsFrom);
      setRirFromWhenSingle(targetRirFrom);
    }
    setTargetMode(next);
  }

  const ready = w !== null && r !== null && ri !== null && tr !== null && tri !== null;

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 pt-6 pb-10">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">重訓重量換算</h1>
        <p className="mt-1 text-sm text-muted-foreground">輸入這次的訓練，算出下一組該用多少重量</p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>這次的訓練</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-base">單位</span>
            <ToggleGroup
              aria-label="重量單位"
              variant="outline"
              size="lg"
              spacing={0}
              value={[unit]}
              onValueChange={(value) => value[0] && changeUnit(value[0] as WeightUnit)}
            >
              <ToggleGroupItem value="kg" className="w-14">
                kg
              </ToggleGroupItem>
              <ToggleGroupItem value="lb" className="w-14">
                lb
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
          <NumberField
            label="完成重量"
            unit={unit}
            value={weight}
            onChange={setWeight}
            placeholder="例如 60"
            decimal
            invalid={weight !== "" && w === null}
          />
          <NumberField
            label="完成次數"
            unit="下"
            value={reps}
            onChange={setReps}
            min={1}
            invalid={r === null}
          />
          <NumberField
            label="RIR 保留次數"
            unit="下"
            value={rir}
            onChange={setRir}
            min={0}
            invalid={ri === null}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>下一組的目標</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-base">模式</span>
            <ToggleGroup
              aria-label="目標模式"
              variant="outline"
              size="lg"
              spacing={0}
              value={[targetMode]}
              onValueChange={(value) => value[0] && changeTargetMode(value[0] as TargetMode)}
            >
              <ToggleGroupItem value="single" className="w-14">
                單一
              </ToggleGroupItem>
              <ToggleGroupItem value="range" className="w-14">
                區間
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
          {isRangeMode ? (
            <>
              <RangeField
                label="目標次數"
                from={targetRepsFrom}
                to={targetRepsTo}
                onFromChange={setTargetRepsFrom}
                onToChange={setTargetRepsTo}
                min={1}
                fromInvalid={targetRepsInput.fromInvalid}
                toInvalid={targetRepsInput.toInvalid}
              />
              <RangeField
                label="目標 RIR"
                from={targetRirFrom}
                to={targetRirTo}
                onFromChange={setTargetRirFrom}
                onToChange={setTargetRirTo}
                min={0}
                fromInvalid={targetRirInput.fromInvalid}
                toInvalid={targetRirInput.toInvalid}
              />
            </>
          ) : (
            <>
              <NumberField
                label="目標次數"
                unit="下"
                value={targetRepsFrom}
                onChange={setTargetRepsFrom}
                min={1}
                invalid={targetRepsInput.fromInvalid}
              />
              <NumberField
                label="目標 RIR"
                unit="下"
                value={targetRirFrom}
                onChange={setTargetRirFrom}
                min={0}
                invalid={targetRirInput.fromInvalid}
              />
            </>
          )}
        </CardContent>
      </Card>

      {ready ? (
        <Result
          weight={w}
          reps={r}
          rir={ri}
          targetReps={tr}
          targetRir={tri}
          unit={unit}
          rounding={rounding}
          onRoundingChange={setRounding}
        />
      ) : (
        <p className="rounded-xl border border-dashed p-5 text-center text-sm text-muted-foreground">
          {weight === "" ? "輸入完成重量後就會顯示結果" : "請確認每個欄位都填了有效的數字"}
        </p>
      )}

      <footer className="mt-4 text-xs leading-relaxed text-muted-foreground">
        結果為公式估算值，實際重量請依當天狀況調整。公式：Epley（1RM = 重量 × (1 + 次數 /
        30)），搭配 RIR 有效次數疊加（完成次數 + RIR = 力竭總次數）；Brzycki 僅作 10 下以內的參考。
      </footer>
    </main>
  );
}

function Result(props: {
  weight: number;
  reps: number;
  rir: number;
  targetReps: Range;
  targetRir: Range;
  unit: WeightUnit;
  rounding: string;
  onRoundingChange: (step: string) => void;
}) {
  const { weight, reps, rir, targetReps, targetRir, unit, rounding, onRoundingChange } = props;
  const step = Number(rounding);

  const doneRtf = repsToFailure(reps, rir);
  const oneRepMax = epleyOneRepMax(weight, doneRtf);
  const rows = targetRows(oneRepMax, targetReps, targetRir);
  const lightest = rows[0];
  const heaviest = rows[rows.length - 1];
  const isRange = rows.length > 1;
  const showWeight = (format: (value: number) => string) =>
    isRange ? `${format(lightest.weight)}～${format(heaviest.weight)}` : format(lightest.weight);
  const brzycki = doneRtf <= BRZYCKI_REPS_MAX ? brzyckiOneRepMax(weight, doneRtf) : null;

  const warnings: string[] = [];
  if (doneRtf > RELIABLE_REPS_MAX) {
    warnings.push(
      `這組的力竭總次數是 ${doneRtf} 下，超過 ${RELIABLE_REPS_MAX} 下後公式誤差會變大。用較重、次數較少的組來推算會更準。`,
    );
  }
  if (lightest.rm > RELIABLE_REPS_MAX) {
    warnings.push(
      `目標是高次數（${lightest.rm}RM），疲勞的影響變大，實際可能做不到這個重量。建議從稍輕的重量開始，再視狀況調整。`,
    );
  }
  if (rir > RELIABLE_RIR_MAX || targetRir.to > RELIABLE_RIR_MAX) {
    warnings.push(
      `RIR 超過 ${RELIABLE_RIR_MAX} 時主觀判斷的誤差較大，建議用 RIR 0～${RELIABLE_RIR_MAX} 的組來推算。`,
    );
  }

  return (
    <Card className="bg-primary text-primary-foreground ring-0" aria-live="polite">
      <CardContent className="flex flex-col gap-4">
        <div>
          <p className="text-sm opacity-70">
            {formatRange(targetReps)} 下、保留 {formatRange(targetRir)} 下的建議重量
          </p>
          <p
            className={`mt-1 font-bold tracking-tight tabular-nums ${isRange ? "text-4xl" : "text-5xl"}`}
          >
            {showWeight((value) => formatWeight(value, step))}
            <span className="ml-1 text-2xl font-semibold">{unit}</span>
          </p>
          {step !== 0 && (
            <p className="mt-1 text-sm tabular-nums opacity-70">
              計算值 {showWeight((value) => value.toFixed(1))} {unit}
            </p>
          )}
        </div>

        <ToggleGroup
          aria-label="取整方式"
          value={[rounding]}
          onValueChange={(value) => value[0] && onRoundingChange(value[0])}
        >
          {ROUNDING_OPTIONS_BY_UNIT[unit].map((option) => (
            <ToggleGroupItem
              key={option.step}
              value={option.step}
              className="h-9 rounded-full px-3.5 text-primary-foreground/80 transition-none hover:bg-primary-foreground/15 hover:text-primary-foreground aria-pressed:bg-primary-foreground aria-pressed:text-primary aria-pressed:hover:bg-primary-foreground aria-pressed:hover:text-primary"
            >
              {option.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>

        <dl className="flex flex-col gap-2 border-t border-primary-foreground/15 pt-4 tabular-nums">
          <Row label="這次" value={`${reps} 下 + RIR ${rir} = ${doneRtf}RM`} />
          <Row label="估算 1RM（Epley）" value={`${oneRepMax.toFixed(1)} ${unit}`} />
          <Row
            label="Brzycki 參考"
            value={
              brzycki === null
                ? `超過 ${BRZYCKI_REPS_MAX} 下不適用`
                : `${brzycki.toFixed(1)} ${unit}`
            }
          />
          {!isRange && (
            <Row
              label="目標"
              value={`${targetReps.from} 下 + RIR ${targetRir.from} = ${lightest.rm}RM`}
            />
          )}
        </dl>

        {isRange && (
          <table className="w-full border-t border-primary-foreground/15 tabular-nums">
            <thead className="text-left text-xs whitespace-nowrap opacity-70">
              <tr>
                <th className="pt-3 pb-1 font-normal">組合</th>
                <th className="px-2 pt-3 pb-1 text-right font-normal">等效</th>
                {step !== 0 && <th className="pt-3 pb-1 text-right font-normal">計算值</th>}
                <th className="pt-3 pb-1 pl-2 text-right font-normal">建議重量</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ rm, combos, weight }) => {
                // 同 RM 的其他組合放在括號裡；每個組合不斷行，只在組合之間換行
                const labels = combos.map(({ reps, rir }, i) => {
                  const text = `${reps} 下 / RIR ${rir}`;
                  if (i === 0) return text;
                  return `${i === 1 ? "（或 " : ""}${text}${i === combos.length - 1 ? "）" : "、"}`;
                });
                return (
                  <tr key={rm} className="border-t border-primary-foreground/15">
                    <td className="py-1.5">
                      {labels.map((label, i) => (
                        <span
                          key={label}
                          className={`whitespace-nowrap ${i > 0 ? "opacity-70" : ""}`}
                        >
                          {label}
                        </span>
                      ))}
                    </td>
                    <td className="px-2 py-1.5 text-right">{rm}RM</td>
                    {step !== 0 && (
                      <td className="py-1.5 text-right opacity-70">{weight.toFixed(1)}</td>
                    )}
                    <td className="py-1.5 pl-2 text-right font-semibold">
                      {formatWeight(weight, step)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        {warnings.map((text) => (
          <Alert key={text} className="border-amber-300 bg-amber-50 text-amber-900">
            <TriangleAlertIcon />
            <AlertDescription className="text-amber-900">{text}</AlertDescription>
          </Alert>
        ))}
      </CardContent>
    </Card>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="opacity-70">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}

function RangeField(props: {
  label: string;
  from: string;
  to: string;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
  min: number;
  fromInvalid: boolean;
  toInvalid: boolean;
}) {
  const { label, from, to, onFromChange, onToChange, min, fromInvalid, toInvalid } = props;
  const id = useId();

  return (
    <div role="group" aria-labelledby={id} className="flex justify-between gap-3">
      <span id={id} className="pt-2.5 text-base">
        {label}
      </span>
      <div className="flex flex-col gap-2">
        <NumberField
          label="從"
          unit="下"
          value={from}
          onChange={onFromChange}
          min={min}
          invalid={fromInvalid}
        />
        <NumberField
          label="到"
          unit="下"
          value={to}
          onChange={onToChange}
          min={min}
          invalid={toInvalid}
        />
      </div>
    </div>
  );
}

function NumberField(props: {
  label: string;
  unit: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  decimal?: boolean;
  min?: number;
  invalid?: boolean;
}) {
  const {
    label,
    unit,
    value,
    onChange,
    placeholder,
    decimal = false,
    min = 0,
    invalid = false,
  } = props;
  const id = useId();
  const step = (delta: number) => {
    const current = Number(value) || 0;
    onChange(String(Math.max(min, current + delta)));
  };

  return (
    <div className="flex items-center justify-between gap-3">
      <Label htmlFor={id} className="text-base font-normal">
        {label}
      </Label>
      <div className="flex items-center gap-2">
        {!decimal && (
          <Button
            type="button"
            variant="secondary"
            size="icon-lg"
            className="size-11"
            aria-label={`${label}減 1`}
            onClick={() => step(-1)}
          >
            <MinusIcon />
          </Button>
        )}
        <div className={`relative ${decimal ? "w-36" : "w-20"}`}>
          <Input
            id={id}
            type="text"
            inputMode={decimal ? "decimal" : "numeric"}
            value={value}
            placeholder={placeholder}
            onChange={(e) => onChange(e.target.value)}
            aria-invalid={invalid}
            className="h-11 pr-9 text-right text-lg tabular-nums md:text-lg"
          />
          <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground">
            {unit}
          </span>
        </div>
        {!decimal && (
          <Button
            type="button"
            variant="secondary"
            size="icon-lg"
            className="size-11"
            aria-label={`${label}加 1`}
            onClick={() => step(1)}
          >
            <PlusIcon />
          </Button>
        )}
      </div>
    </div>
  );
}
