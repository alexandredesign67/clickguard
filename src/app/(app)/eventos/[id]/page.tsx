import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { Metadata } from "next";
import { Badge, Card, CardHeader, DataList, EmptyState, LinkButton, PageHeader, PageSkeleton } from "@/components/ui";
import { EventForm } from "@/components/forms/event-form";
import { updateEvent } from "@/actions/events";
import { getContext } from "@/lib/auth";
import { fmtDate } from "@/lib/format";
import { INCIDENT_STATUS, incidentCode } from "@/lib/labels";
import { UUID_RE } from "@/services/common";
import { getEvent } from "@/services/events";

export const metadata: Metadata = { title: "Evento" };

export default function EventPage({ params }: PageProps<"/eventos/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EventDetail params={params} />
    </Suspense>
  );
}

async function EventDetail({ params }: { params: PageProps<"/eventos/[id]">["params"] }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  const ctx = await getContext();
  const data = await getEvent(ctx, id);
  if (!data) notFound();
  const { event, incidents, photoCount } = data;
  return (
    <>
      <PageHeader
        back={{ href: "/eventos", label: "Eventos" }}
        title={event.name}
        subtitle={[fmtDate(event.event_date), event.city, event.venue].filter((v) => v && v !== "—").join(" · ")}
        actions={
          <>
            <LinkButton href={`/fotografias/nova?evento=${event.id}`} variant="secondary">Enviar fotografias</LinkButton>
            <LinkButton href={`/ocorrencias/nova?evento=${event.id}`}>Nova ocorrência</LinkButton>
          </>
        }
      />
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <Card className="overflow-hidden">
          <CardHeader title={`Ocorrências (${incidents.length})`} />
          {incidents.length ? (
            <ul className="divide-y divide-line">
              {incidents.map((i) => (
                <li key={i.id}>
                  <Link href={`/ocorrencias/${i.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-2 md:px-5">
                    <span className="tabular w-16 font-mono text-xs text-muted">{incidentCode(i.code)}</span>
                    <span className="min-w-0 flex-1 truncate text-sm">{i.people?.full_name ?? "Pessoa não identificada"}</span>
                    <Badge tone={INCIDENT_STATUS[i.status].tone}>{INCIDENT_STATUS[i.status].label}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Nenhuma ocorrência neste evento" />
          )}
        </Card>
        <Card>
          <CardHeader title="Detalhes" />
          <DataList
            items={[
              { label: "Data", value: fmtDate(event.event_date) },
              { label: "Cidade", value: event.city || "—" },
              { label: "Local", value: event.venue || "—" },
              { label: "Fotógrafo", value: event.photographer_name || "—" },
              { label: "Fotografias no acervo", value: <Link className="text-accent hover:underline" href={`/fotografias?evento=${event.id}`}>{photoCount}</Link> },
            ]}
          />
          {event.description ? <p className="border-t border-line px-4 py-3 text-sm whitespace-pre-line text-muted md:px-5">{event.description}</p> : null}
        </Card>
      </div>
      <details className="group mt-4 rounded-2xl border border-line bg-surface">
        <summary className="cursor-pointer list-none px-4 py-3.5 text-sm font-semibold md:px-5">
          Editar evento <span className="ml-1 text-muted group-open:hidden">+</span>
        </summary>
        <div className="border-t border-line p-4 md:p-6">
          <EventForm action={updateEvent} submitLabel="Salvar" defaults={{ ...event }} />
        </div>
      </details>
    </>
  );
}
