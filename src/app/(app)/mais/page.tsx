import Link from "next/link";
import type { Metadata } from "next";
import { ChevronRight } from "lucide-react";
import { Card, PageHeader } from "@/components/ui";
import { NAV } from "@/components/shell/nav-items";

export const metadata: Metadata = { title: "Mais" };

export default function MorePage() {
  const items = NAV.filter((n) => !["/", "/ocorrencias", "/pessoas"].includes(n.href));
  return (
    <>
      <PageHeader title="Mais" />
      <Card className="overflow-hidden">
        <ul className="divide-y divide-line">
          {items.map((n) => (
            <li key={n.href}>
              {n.stage ? (
                <div className="flex items-center justify-between px-4 py-4 text-sm text-faint" aria-disabled="true">
                  {n.label}
                  <span className="rounded-md border border-line px-1.5 text-[10px] uppercase">{n.stage}</span>
                </div>
              ) : (
                <Link href={n.href} className="flex items-center justify-between px-4 py-4 text-sm hover:bg-surface-2">
                  {n.label}
                  <ChevronRight className="size-4 text-faint" aria-hidden="true" />
                </Link>
              )}
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
