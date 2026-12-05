import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import { Badge, Card, EmptyState, LinkButton, PageHeader, PageSkeleton } from "@/components/ui";
import { FilterChips, SearchBar } from "@/components/filters";
import { getContext } from "@/lib/auth";
import { INCIDENT_STATUS, INCIDENT_STATUS_ORDER, PLATFORM, PURCHASE_STATUS, incidentCode } from "@/lib/labels";
import { fmtDate } from "@/lib/format";
import { firstParam } from "@/services/common";
import { listIncidents, statusCounts } from "@/services/incidents";

export const metadata: Metadata = { title: "Ocorrências" };

export default function IncidentsPage({ searchParams }: PageProps<"/ocorrencias">) {
  return (
    <>
      <PageHeader
        title="Ocorrências"
        subtitle="Publicações com uso de fotografia sem aquisição localizada."
        actions={<LinkButton href="/ocorrencias/nova" className="hidden md:inline-flex">Registrar ocorrência</LinkButton>}
      />
      <Suspense fallback={<PageSkeleton />}>
        <IncidentsList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function IncidentsList({ searchParams }: { searchParams: PageProps<"/ocorrencias">["searchParams"] }) {
  const sp = await searchParams;
  const status = firstParam(sp.status) ?? "todas";
  const q = firstParam(sp.q);
  const eventId = firstParam(sp.evento);
  const ctx = await getContext();
  const [rows, counts] = await Promise.all([listIncidents(ctx, { status, q, eventId }), statusCounts(ctx)]);

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const open = total - counts.regularizada - counts.encerrada;
  const qs = (s: string) => {
    const p = new URLSearchParams();
    if (s !== "todas") p.set("status", s);
    if (q) p.set("q", q);
    return `/ocorrencias${p.size ? `?${p}` : ""}`;
  };
  const chips = [
    { key: "todas", label: "Todas", count: total, href: qs("todas") },
    { key: "abertas", label: "Em aberto", count: open, href: qs("abertas") },
    ...INCIDENT_STATUS_ORDER.map((s) => ({ key: s, label: INCIDENT_STATUS[s].label, count: counts[s], href: qs(s) })),
  ];

  return (
    <div className="flex flex-col gap-4">
      <SearchBar action="/ocorrencias" q={q} placeholder="Buscar por pessoa, @, código ou link" hidden={{ status: status !== "todas" ? status : undefined }} />
      <FilterChips items={chips} active={status} />

      <Card className="overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState
            title={total === 0 ? "Nenhuma ocorrência registrada" : "Nada encontrado com estes filtros"}
            description={
              total === 0
                ? "Quando encontrar uma publicação suspeita, registre aqui com o link e a fotografia original."
                : undefined
            }
            action={total === 0 ? <LinkButton href="/ocorrencias/nova">Registrar ocorrência</LinkButton> : undefined}
          />
        ) : (
          <ul className="divide-y divide-line">
            <li className="hidden grid-cols-[96px_1.4fr_1.2fr_1fr_170px_24px] gap-4 px-5 py-2.5 text-[11px] tracking-wide text-faint uppercase lg:grid">
              <span>Código</span>
              <span>Pessoa</span>
              <span>Evento</span>
              <span>Aquisição</span>
              <span>Status</span>
              <span />
            </li>
            {rows.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/ocorrencias/${r.id}`}
                  className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 px-4 py-3.5 transition-colors hover:bg-surface-2 lg:grid-cols-[96px_1.4fr_1.2fr_1fr_170px_24px] lg:gap-4 lg:px-5"
                >
                  <span className="tabular font-mono text-xs text-muted lg:text-[13px]">
                    {incidentCode(r.code)} <span className="text-faint lg:hidden">· {fmtDate(r.identified_at)}</span>
                  </span>
                  <span className="row-span-2 self-center lg:hidden">
                    <Badge tone={INCIDENT_STATUS[r.status].tone}>{INCIDENT_STATUS[r.status].label}</Badge>
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">
                      {r.people?.full_name ?? <span className="text-muted italic">Pessoa não identificada</span>}
                    </span>
                    <span className="block truncate text-xs text-muted">
                      {r.people?.instagram_handle ? `@${r.people.instagram_handle}` : PLATFORM[r.platform]}
                    </span>
                  </span>
                  <span className="col-span-2 min-w-0 truncate text-xs text-muted lg:col-span-1 lg:text-sm lg:text-fg/80">
                    {r.events?.name ?? "Sem evento"}
                    <span className="hidden text-xs text-faint lg:block">{fmtDate(r.identified_at)}</span>
                  </span>
                  <span className="hidden lg:block">
                    <span className="text-xs text-muted">{PURCHASE_STATUS[r.purchase_status].label}</span>
                  </span>
                  <span className="hidden lg:block">
                    <Badge tone={INCIDENT_STATUS[r.status].tone}>{INCIDENT_STATUS[r.status].label}</Badge>
                  </span>
                  <ChevronRight className="hidden size-4 text-faint lg:block" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
      {rows.length === 200 ? <p className="text-center text-xs text-muted">Mostrando as 200 mais recentes. Refine a busca.</p> : null}
    </div>
  );
}
