/* eslint-disable @next/next/no-img-element -- imagens privadas via URL assinada temporária */
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { Metadata } from "next";
import { Badge, Card, CardHeader, DataList, EmptyState, LinkButton, PageHeader, PageSkeleton } from "@/components/ui";
import { getContext } from "@/lib/auth";
import { fmtBytes, fmtDate, fmtDateTime } from "@/lib/format";
import { INCIDENT_STATUS, incidentCode } from "@/lib/labels";
import { UUID_RE } from "@/services/common";
import { getPhoto } from "@/services/photos";

export const metadata: Metadata = { title: "Fotografia" };

export default function PhotoPage({ params }: PageProps<"/fotografias/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Photo params={params} />
    </Suspense>
  );
}

async function Photo({ params }: { params: PageProps<"/fotografias/[id]">["params"] }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  const ctx = await getContext();
  const data = await getPhoto(ctx, id);
  if (!data) notFound();
  const { photo, incidents, url } = data;
  return (
    <>
      <PageHeader
        back={{ href: "/fotografias", label: "Fotografias" }}
        title={<span className="break-all">{photo.file_name}</span>}
        subtitle={photo.events?.name ?? "Sem evento"}
        actions={<LinkButton href={`/ocorrencias/nova?foto=${photo.id}${photo.event_id ? `&evento=${photo.event_id}` : ""}`}>Registrar ocorrência</LinkButton>}
      />
      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <Card className="overflow-hidden">
          {url ? (
            <a href={url} target="_blank" rel="noopener noreferrer">
              <img src={url} alt={photo.file_name} className="max-h-[75vh] w-full bg-surface-2 object-contain" />
            </a>
          ) : (
            <EmptyState title="Pré-visualização indisponível" />
          )}
        </Card>
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader title="Metadados" />
            <DataList
              items={[
                { label: "Evento", value: photo.events ? <Link className="hover:underline" href={`/eventos/${photo.events.id}`}>{photo.events.name}</Link> : "—" },
                { label: "Ref. Foco Radical", value: photo.foco_radical_ref || "—" },
                { label: "Dimensões", value: photo.width && photo.height ? `${photo.width} × ${photo.height}` : "—" },
                { label: "Tamanho", value: fmtBytes(photo.size_bytes) },
                { label: "Capturada em", value: fmtDate(photo.captured_at) },
                { label: "Enviada em", value: fmtDateTime(photo.created_at) },
                { label: "SHA-256", value: <span className="font-mono text-[11px] break-all">{photo.sha256}</span> },
                { label: "Hash perceptual", value: <span className="text-faint">Etapa 3</span> },
              ]}
            />
          </Card>
          <Card className="overflow-hidden">
            <CardHeader title={`Ocorrências (${incidents.length})`} />
            {incidents.length ? (
              <ul className="divide-y divide-line">
                {incidents.map((i) => (
                  <li key={i.id}>
                    <Link href={`/ocorrencias/${i.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-2 md:px-5">
                      <span className="tabular font-mono text-xs text-muted">{incidentCode(i.code)}</span>
                      <span className="min-w-0 flex-1 truncate text-sm">{i.people?.full_name ?? "—"}</span>
                      <Badge tone={INCIDENT_STATUS[i.status].tone}>{INCIDENT_STATUS[i.status].label}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="p-4 text-sm text-muted md:p-5">Nenhuma ocorrência associada.</p>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
