import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { Card, Notice, PageHeader, Skeleton } from "@/components/ui";
import { IncidentForm } from "@/components/forms/incident-form";
import { createIncident } from "@/actions/incidents";
import { getContext } from "@/lib/auth";
import { todayISO } from "@/lib/dates";
import { firstParam, UUID_RE } from "@/services/common";
import { eventOptions } from "@/services/events";
import { peopleOptions } from "@/services/people";
import { photoOptions } from "@/services/photos";

export const metadata: Metadata = { title: "Registrar ocorrência" };

export default function NewIncidentPage({ searchParams }: PageProps<"/ocorrencias/nova">) {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Registrar ocorrência"
        subtitle={
          <>
            Toda ocorrência começa como “Nova” e só é confirmada após sua verificação.{" "}
            <Link href="/manual" className="text-accent hover:underline">
              Ver o passo a passo
            </Link>
          </>
        }
        back={{ href: "/ocorrencias", label: "Ocorrências" }}
      />
      <Card className="p-4 md:p-6">
        <Suspense fallback={<Skeleton className="h-96" />}>
          <NewIncident searchParams={searchParams} />
        </Suspense>
      </Card>
    </div>
  );
}

async function NewIncident({ searchParams }: { searchParams: PageProps<"/ocorrencias/nova">["searchParams"] }) {
  const sp = await searchParams;
  const ctx = await getContext();
  const [people, events, photos] = await Promise.all([peopleOptions(ctx), eventOptions(ctx), photoOptions(ctx)]);
  const pick = (k: string) => {
    const v = firstParam(sp[k]);
    return v && UUID_RE.test(v) ? v : null;
  };
  return (
    <>
      {events.length === 0 ? (
        <div className="mb-5">
          <Notice tone="info">Dica: cadastre o evento e envie a fotografia original para conseguir confirmar a ocorrência depois.</Notice>
        </div>
      ) : null}
      <IncidentForm
        action={createIncident}
        submitLabel="Registrar ocorrência"
        people={people}
        events={events}
        photos={photos}
        defaults={{
          identified_at: todayISO(),
          person_id: pick("pessoa"),
          event_id: pick("evento"),
          photo_id: pick("foto"),
        }}
      />
    </>
  );
}
