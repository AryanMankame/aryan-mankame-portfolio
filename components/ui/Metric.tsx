/**
 * "30 min → <1 min"  →  caption "was 30 min", big "<1" + small "min".
 * "100k+ records/sec" →  big "100k+" + small "records/sec".
 * Non-numeric metrics ("all services") render as a quiet label.
 */
export function Metric({ value, size = "lg" }: { value: string; size?: "lg" | "sm" }) {
  const [a, b] = value.split("→").map((x) => x.trim());
  const now = b ?? a;
  const m = now.match(/^([~<>]?[\d.,]+(?:[–-][\d.,]+)?[k%+]*\+?)\s*(.*)$/);
  return (
    <div className="tnum">
      {b && <p className={`${size === "lg" ? "mb-2" : "mb-1"} text-[13px] text-faint`}>was {a}</p>}
      {m ? (
        <p className="flex items-baseline gap-2 whitespace-nowrap">
          <span className={`${size === "lg" ? "text-[2.1rem]" : "text-[1.55rem]"} font-semibold leading-none tracking-[-0.04em] text-ink`}>
            <span aria-hidden data-decode={m[1]}>{m[1]}</span>
            <span className="sr-only">{m[1]}</span>
          </span>
          {m[2] && <span className="text-sm text-muted">{m[2]}</span>}
        </p>
      ) : (
        <p className="text-lg font-medium leading-tight tracking-tight text-ink">{now}</p>
      )}
    </div>
  );
}
