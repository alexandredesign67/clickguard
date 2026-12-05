import Link from "next/link";
import { Search } from "lucide-react";
import { cn } from "@/components/ui";

export function SearchBar({
  action,
  q,
  placeholder,
  hidden,
}: {
  action: string;
  q?: string;
  placeholder: string;
  hidden?: Record<string, string | undefined>;
}) {
  return (
    <form action={action} role="search" className="relative flex-1">
      {Object.entries(hidden ?? {}).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-faint" aria-hidden="true" />
      <input
        type="search"
        name="q"
        defaultValue={q}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-11 w-full rounded-xl border border-line bg-surface pr-3 pl-10 text-fg placeholder:text-faint focus:border-accent/60 focus:ring-2 focus:ring-accent/15 focus:outline-none md:h-10"
      />
    </form>
  );
}

export function FilterChips({
  items,
  active,
}: {
  items: Array<{ href: string; label: string; count?: number; key: string }>;
  active: string;
}) {
  return (
    <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
      {items.map((it) => (
        <Link
          key={it.key}
          href={it.href}
          aria-current={active === it.key ? "true" : undefined}
          className={cn(
            "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[12.5px] transition-colors",
            active === it.key
              ? "border-accent/40 bg-accent/10 text-accent"
              : "border-line bg-surface text-muted hover:border-line-strong hover:text-fg",
          )}
        >
          {it.label}
          {it.count !== undefined ? <span className="tabular font-mono text-[11px] opacity-70">{it.count}</span> : null}
        </Link>
      ))}
    </div>
  );
}
