import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { Metadata } from "next";
import { Badge, Card, CardHeader, DataList, EmptyState, LinkButton, Notice, PageHeader, PageSkeleton } from "@/components/ui";
import { PersonForm } from "@/components/forms/person-form";
import { StatTile } from "@/components/stat";
import { updatePerson } from "@/actions/people";
import { getContext } from "@/lib/auth";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { INCIDENT_STATUS, PERSON_STATUS, PURCHASE_STATUS, incidentCode } from "@/lib/labels";
import { countsAsConfirmed, UUID_RE } from "@/services/common";
import { getPerson } from "@/services/people";

export const metadata: Metadata = { title: "Pessoa" };

export default function PersonPage({ params }: PageProps<"/pessoas/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Person params={params} />
    </Suspense>
  );
}

async function Person({ params }: { params: PageProps<"/pessoas/[id]">["params"] }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  const ctx = await getContext();
  const data = await getPerson(ctx, id);
  if (!data) notFound();
  const { person, incidents, notifications, history } = data;

  const confirmed = incidents.filter(countsAsConfirmed);
  const unconfirmed = incidents.length - confirmed.length;
  const regularized = incidents.filter((i) => i.status === "regularizada" || i.closed_reason === "regularizada");
  const eventsMap = new Map(incidents.filter((i) => i.events).map((i) => [i.events!.id, i.events!.name]));
  const photosMap = new Map(incidents.filter((i) => i.photos).map((i) => [i.photos!.id, i.photos!.file_name]));
  const isRepeat = confirmed.length >= 2;

  return (
    <>
      <PageHeader
        back={{ href: "/pessoas", label: "Pessoas" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {person.full_name}
            <Badge tone={PERSON_STATUS[person.status].tone}>{PERSON_STATUS[person.status].label}</Badge>
            {isRepeat ? <Badge tone="danger">Reincidente</Badge> : null}
          </span>
        }
        subtitle={[person.instagram_handle && `@${person.instagram_handle}`, person.email].filter(Boolean).join(" · ") || undefined}
        actions={<LinkButton href={`/ocorrencias/nova?pessoa=${person.id}`}>Nova ocorrência</LinkButton>}
      />

      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="Ocorrências" value={incidents.length} />
        <StatTile label="Confirmadas" value={confirmed.length} emphasis={isRepeat} />
        <StatTile label="Notificações" value={notifications.length} />
        <StatTile label="Regularizadas" value={regularized.length} />
      </div>

      {unconfirmed > 0 && confirmed.length < 2 ? (
        <div className="mb-4">
          <Notice tone="info">
            {unconfirmed} ocorrência(s) ainda não confirmada(s) não contam para reincidência.
          </Notice>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card className="overflow-hidden">
            <CardHeader title="Ocorrências registradas" />
            {incidents.length ? (
              <ul className="divide-y divide-line">
                {incidents.map((i) => (
                  <li key={i.id}>
                    <Link href={`/ocorrencias/${i.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-2 md:px-5">
                      <span className="tabular w-16 shrink-0 font-mono text-xs text-muted">{incidentCode(i.code)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm">{i.events?.name ?? "Sem evento"}</span>
                        <span className="block truncate text-xs text-faint">
                          {fmtDate(i.identified_at)} · {PURCHASE_STATUS[i.purchase_status].label}
                        </span>
                      </span>
                      <Badge tone={INCIDENT_STATUS[i.status].tone}>{INCIDENT_STATUS[i.status].label}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="Sem ocorrências" />
            )}
          </Card>

          <Card>
            <CardHeader title="Linha do tempo" subtitle="Status, comunicações e regularizações" />
            {history.length ? (
              <ol className="px-4 py-4 md:px-5">
                {history.map((h) => (
                  <li key={h.id} className="flex gap-3 border-l border-line pb-4 pl-4 last:pb-0">
                    <div className="min-w-0 text-sm">
                      <p>
                        <span className="tabular font-mono text-xs text-muted">{incidentCode(h.incidents.code)}</span>{" "}
                        <span className="font-medium">{INCIDENT_STATUS[h.to_status].label}</span>
                      </p>
                      {h.note ? <p className="text-xs text-muted">{h.note}</p> : null}
                      <p className="text-[11px] text-faint">{fmtDateTime(h.changed_at)}</p>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyState title="Sem histórico" />
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader title="Cadastro" />
            <DataList
              items={[
                { label: "Cadastrado em", value: fmtDate(person.created_at) },
                { label: "Eventos relacionados", value: eventsMap.size ? [...eventsMap.values()].join(", ") : "—" },
                { label: "Fotografias envolvidas", value: photosMap.size || "—" },
                { label: "Notificações enviadas", value: notifications.filter((n) => n.sent_at).length },
              ]}
            />
            {person.notes ? <p className="border-t border-line px-4 py-3 text-sm whitespace-pre-line text-muted md:px-5">{person.notes}</p> : null}
          </Card>
          <Card>
            <CardHeader title="Notificações e respostas" />
            {notifications.length ? (
              <ul className="divide-y divide-line">
                {notifications.map((n) => (
                  <li key={n.id} className="px-4 py-3 text-sm md:px-5">
                    <p className="truncate">{n.subject}</p>
                    <p className="text-xs text-faint">{n.status} · {fmtDateTime(n.sent_at ?? n.created_at)}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="p-4 text-sm text-muted md:p-5">Nenhuma notificação registrada. O envio por e-mail chega na Etapa 2.</p>
            )}
          </Card>
        </div>
      </div>

      <details className="group mt-4 rounded-2xl border border-line bg-surface">
        <summary className="cursor-pointer list-none px-4 py-3.5 text-sm font-semibold md:px-5">
          Editar cadastro <span className="ml-1 text-muted group-open:hidden">+</span>
        </summary>
        <div className="border-t border-line p-4 md:p-6">
          <PersonForm
            action={updatePerson}
            submitLabel="Salvar"
            defaults={{
              id: person.id,
              full_name: person.full_name,
              email: person.email,
              instagram_handle: person.instagram_handle,
              notes: person.notes,
              status: person.status,
            }}
          />
        </div>
      </details>
    </>
  );
}
