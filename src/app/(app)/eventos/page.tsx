import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { ChevronRight } from "lucide-react";
import { Card, EmptyState, LinkButton, PageHeader, PageSkeleton } from "@/components/ui";
import { SearchBar } from "@/components/filters";
import { getContext } from "@/lib/auth";
import { fmtDate } from "@/lib/format";
import { firstParam } from "@/services/common";
import { listEvents } from "@/services/events";

export const metadata: Metadata = { title: "Eventos" };

export default function EventsPage({ searchParams }: PageProps<"/eventos">) {
  return (
    <>
      <PageHeader title="Eventos" subtitle="Corridas, competições e provas fotografadas." actions={<LinkButton href="/eventos/novo" variant="secondary">Novo evento</LinkButton>} />
      <Suspense fallback={<PageSkeleton />}>
        <EventsList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function EventsList({ searchParams }: { searchParams: PageProps<"/eventos">["searchParams"] }) {
  const q = firstParam((await searchParams).q);
  const ctx = await getContext();
  const rows = await listEvents(ctx, { q });
  return (
    <div className="flex flex-col gap-4">
      <SearchBar action="/eventos" q={q} placeholder="Buscar por nome, cidade ou local" />
      <Card className="overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState title={q ? "Nenhum evento encontrado" : "Nenhum evento cadastrado"} action={q ? undefined : <LinkButton href="/eventos/novo">Cadastrar evento</LinkButton>} />
        ) : (
          <ul className="divide-y divide-line">
            {rows.map((e) => (
              <li key={e.id}>
                <Link href={`/eventos/${e.id}`} className="flex items-center gap-4 px-4 py-3.5 hover:bg-surface-2 md:px-5">
                  <span className="w-14 shrink-0 text-center">
                    {e.event_date ? (
                      <>
                        <span className="tabular block text-lg leading-none font-semibold">{e.event_date.slice(8, 10)}</span>
                        <span className="block text-[11px] text-muted uppercase">{fmtDate(e.event_date).split(" ").slice(1).join(" ")}</span>
                      </>
                    ) : (
                      <span className="text-xs text-faint">s/ data</span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{e.name}</span>
                    <span className="block truncate text-xs text-muted">{[e.city, e.venue].filter(Boolean).join(" · ") || "—"}</span>
                  </span>
                  <span className="tabular text-right text-xs text-muted">
                    <span className="block">{e.incidentCount} ocorr.</span>
                    <span className="block text-faint">{e.photoCount} fotos</span>
                  </span>
                  <ChevronRight className="size-4 text-faint" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
