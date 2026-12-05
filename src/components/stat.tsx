import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/components/ui";
import { fmtNumber } from "@/lib/format";

export function StatTile({
  label,
  value,
  hint,
  href,
  emphasis,
  icon,
}: {
  label: string;
  value: number;
  hint?: ReactNode;
  href?: string;
  emphasis?: boolean;
  icon?: ReactNode;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12.5px] text-muted">{label}</span>
        {icon ? <span className="text-faint">{icon}</span> : null}
      </div>
      <div className={cn("tabular mt-2 text-[28px] leading-none font-semibold tracking-tight", emphasis && "text-accent")}>
        {fmtNumber(value)}
      </div>
      {hint ? <div className="mt-2 text-[11.5px] text-faint">{hint}</div> : null}
    </>
  );
  const cls = "block rounded-2xl border border-line bg-surface p-4 transition-colors";
  return href ? (
    <Link href={href} className={cn(cls, "hover:border-line-strong hover:bg-surface-2")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
