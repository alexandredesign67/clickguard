import Link from "next/link";
import { fmtNumber } from "@/lib/format";

// Série única: cor de marca validada para barras sobre a superfície escura
// (L dentro da faixa, contraste ≥ 3:1). Hover destaca com o acento.
const BAR = "bg-[#86a61b] group-hover:bg-accent group-focus-visible:bg-accent";

type Datum = { label: string; value: number; href?: string };

function Tooltip({ label, value, unit }: { label: string; value: number; unit: string }) {
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 rounded-lg border border-line-strong bg-surface-3 px-2.5 py-1.5 text-xs whitespace-nowrap text-fg shadow-xl group-hover:block group-focus-visible:block"
    >
      <span className="text-muted">{label}</span> · <span className="tabular font-medium">{fmtNumber(value)}</span> {unit}
    </span>
  );
}

/** Barras horizontais com rótulo e valor — para categorias (ex.: eventos). */
export function HBarChart({ data, emptyLabel }: { data: Datum[]; emptyLabel: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  if (!data.length) return <p className="py-10 text-center text-sm text-muted">{emptyLabel}</p>;
  return (
    <ul className="flex flex-col gap-3">
      {data.map((d) => {
        const bar = (
          <>
            <span className="flex items-baseline justify-between gap-3 text-[13px]">
              <span className="truncate text-fg/90">{d.label}</span>
              <span className="tabular font-mono text-muted">{fmtNumber(d.value)}</span>
            </span>
            <span className="mt-1.5 block h-2 w-full rounded-full bg-surface-3">
              <span
                className={`block h-full rounded-full transition-colors ${BAR}`}
                style={{ width: `${Math.max(2, (d.value / max) * 100)}%` }}
              />
            </span>
          </>
        );
        return (
          <li key={d.label}>
            {d.href ? (
              <Link href={d.href} className="group block rounded-md outline-offset-4">
                {bar}
              </Link>
            ) : (
              <div className="group">{bar}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Colunas por período — eixo de tempo, uma única escala. */
export function ColumnChart({ data, unit, caption }: { data: Datum[]; unit: string; caption: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const ticks = niceTicks(max);
  const top = ticks[ticks.length - 1]!;
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <figure>
      <div className="relative h-44 pl-7">
        {/* grade recessiva */}
        {ticks.map((t) => (
          <div
            key={t}
            className="absolute right-0 left-7 border-t border-line/70"
            style={{ bottom: `${(t / top) * 100}%` }}
            aria-hidden="true"
          >
            <span className="tabular absolute -top-2 -left-7 w-5 text-right font-mono text-[10px] text-faint">{t}</span>
          </div>
        ))}
        <ul className="relative flex h-full items-end gap-[3px] md:gap-1.5">
          {data.map((d) => (
            <li key={d.label} className="flex h-full flex-1 items-end justify-center">
              <button
                type="button"
                className="group relative flex h-full w-full max-w-7 items-end justify-center focus:outline-none"
                aria-label={`${d.label}: ${d.value} ${unit}`}
              >
                <Tooltip label={d.label} value={d.value} unit={unit} />
                <span
                  className={`block w-full rounded-t-[4px] transition-colors ${BAR}`}
                  style={{ height: d.value ? `${(d.value / top) * 100}%` : 0 }}
                />
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-2 flex gap-[3px] pl-7 md:gap-1.5" aria-hidden="true">
        {data.map((d, i) => (
          <span key={d.label} className="flex-1 truncate text-center text-[10px] text-faint">
            {i % 2 === 0 || data.length <= 6 ? d.label : ""}
          </span>
        ))}
      </div>
      <figcaption className="mt-3 flex items-center justify-between text-xs text-muted">
        <span>{caption}</span>
        <span className="tabular">Total: {fmtNumber(total)}</span>
      </figcaption>
      <details className="mt-2 text-xs text-muted">
        <summary className="cursor-pointer select-none hover:text-fg">Ver tabela</summary>
        <table className="mt-2 w-full">
          <tbody>
            {data.map((d) => (
              <tr key={d.label} className="border-t border-line">
                <td className="py-1">{d.label}</td>
                <td className="tabular py-1 text-right font-mono">{d.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

function niceTicks(max: number) {
  const step = max <= 4 ? 1 : max <= 10 ? 2 : max <= 25 ? 5 : max <= 50 ? 10 : Math.ceil(max / 5 / 10) * 10;
  const out: number[] = [];
  for (let v = step; v < max + step; v += step) out.push(v);
  return out;
}

/** Medidor simples para uma taxa (0–1). */
export function RateMeter({ value, label }: { value: number | null; label: string }) {
  return (
    <div>
      <div className="flex items-baseline gap-2">
        <span className="tabular text-3xl font-semibold tracking-tight">
          {value === null ? "—" : `${Math.round(value * 100)}%`}
        </span>
      </div>
      <div className="mt-3 h-2 rounded-full bg-surface-3" role="img" aria-label={label}>
        <div className="h-full rounded-full bg-[#86a61b]" style={{ width: `${value === null ? 0 : Math.max(2, value * 100)}%` }} />
      </div>
      <p className="mt-2 text-xs text-muted">{label}</p>
    </div>
  );
}
