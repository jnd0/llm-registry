import { useState } from "react";
import { ArrowRight, Calculator, RotateCcw, SlidersHorizontal } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { estimateFromRequests, validVolume } from "@/lib/pricing";
import styles from "./cost-explorer.module.css";

const presets = [
  ["Prototype", "1", "0.25"],
  ["Startup", "10", "2"],
  ["Scale", "100", "25"],
] as const;

// Use round stops for quick estimates. The number field accepts exact volumes.
const volumes = [
  0,
  ...[0.001, 0.01, 0.1, 1, 10, 100, 1000, 10000, 100000].flatMap((scale) =>
    [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 8, 9].map((step) => +(step * scale).toPrecision(3)),
  ),
  1_000_000,
];
const lastStop = volumes.length - 1;

function Volume({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const valid = validVolume(value);
  const position = valid
    ? volumes.reduce(
        (best, volume, index) =>
          Math.abs(+value - volume) < Math.abs(+value - volumes[best]) ? index : best,
        0,
      )
    : 0;
  return (
    <div>
      <label className={styles.volume}>
        {label}
        <span>
          <input
            type="number"
            inputMode="decimal"
            min={0}
            max={1000000}
            step="any"
            aria-label={label + " in millions"}
            aria-invalid={!valid}
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />{" "}
          <span title="million">M</span>
        </span>
      </label>
      <input
        className={styles.slider}
        type="range"
        min={0}
        max={lastStop}
        value={position}
        style={{ backgroundSize: (position * 100) / lastStop + "% 5px,100% 5px" }}
        aria-label={label + " slider"}
        aria-valuetext={valid ? value + " million tokens" : "Invalid volume"}
        onChange={(e) => onChange(String(volumes[+e.target.value]))}
      />
    </div>
  );
}

function RequestEstimator({ apply }: { apply: (input: string, output: string) => void }) {
  const [open, setOpen] = useState(false);
  const [fields, setFields] = useState(["10000", "1000", "200"]);
  const result = estimateFromRequests(fields[0], fields[1], fields[2]);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className={styles.fromRequests}>
        <Calculator size={16} />
        Estimate from requests
        <ArrowRight size={15} />
      </DialogTrigger>
      <DialogContent className="rounded-2xl bg-card max-h-[92dvh] overflow-y-auto">
        <DialogTitle>Estimate from requests</DialogTitle>
        <DialogDescription>
          Use average tokens per request. Include system prompts and conversation history in the input.
        </DialogDescription>
        <form
          className="grid gap-4 text-sm"
          onSubmit={(e) => {
            e.preventDefault();
            if (result) {
              apply(result.input, result.output);
              setOpen(false);
            }
          }}
        >
          {["Requests per month", "Input tokens per request", "Output tokens per request"].map((label, i) => (
            <label key={label} className="flex justify-between items-center gap-3">
              {label}
              <input
                className="rounded-lg border w-28 p-2 text-right font-mono"
                type="number"
                inputMode="numeric"
                required
                min="0"
                value={fields[i]}
                onChange={(e) => setFields(fields.map((n, j) => (j === i ? e.target.value : n)))}
              />
            </label>
          ))}
          <p className="bg-muted px-3 py-2 rounded-md" aria-live="polite">
            {result
              ? result.input + "M input + " + result.output + "M output per month"
              : "Use non-negative whole numbers up to one trillion tokens per month in each direction."}
          </p>
          <button
            disabled={!result}
            type="submit"
            className="rounded-lg bg-primary text-primary-foreground py-3 font-semibold disabled:opacity-40"
          >
            Apply to calculator
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function UsageControls({
  input,
  output,
  apply,
  reset,
}: {
  input: string;
  output: string;
  apply: (input: string, output: string) => void;
  reset?: () => void;
}) {
  return (
    <section className={styles.inputs}>
      <div className={styles.between}>
        <h2>
          <SlidersHorizontal size={19} />
          Monthly usage
        </h2>
        <button
          className={styles.reset}
          type="button"
          aria-label={reset ? "Reset calculator and model selection" : "Reset monthly usage"}
          title="Reset calculator"
          onClick={reset ?? (() => apply("10", "2"))}
        >
          <RotateCcw size={15} /> Reset
        </button>
      </div>
      <div className={styles.presets}>
        {presets.map(([name, i, o]) => (
          <button key={name} aria-pressed={+input === +i && +output === +o} onClick={() => apply(i, o)}>
            {name}
          </button>
        ))}
      </div>
      <Volume label="Input tokens" value={input} onChange={(v) => apply(v, output)} />
      <Volume label="Output tokens" value={output} onChange={(v) => apply(input, v)} />
      {(!validVolume(input) || !validVolume(output)) && (
        <p role="alert">Enter a non-negative volume up to one trillion tokens per field.</p>
      )}
      <RequestEstimator apply={apply} />
    </section>
  );
}
