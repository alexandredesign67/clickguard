/* eslint-disable @next/next/no-img-element -- imagens privadas via URL assinada temporária */
import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { Card, EmptyState, LinkButton, PageHeader, PageSkeleton } from "@/components/ui";
import { SearchBar } from "@/components/filters";
import { getContext } from "@/lib/auth";
import { firstParam } from "@/services/common";
import { listPhotos } from "@/services/photos";

export const metadata: Metadata = { title: "Fotografias" };

export default function PhotosPage({ searchParams }: PageProps<"/fotografias">) {
  return (
    <>
      <PageHeader
        title="Fotografias"
        subtitle="Acervo privado das fotografias originais envolvidas em ocorrências."
        actions={<LinkButton href="/fotografias/nova" variant="secondary">Enviar fotografias</LinkButton>}
      />
      <Suspense fallback={<PageSkeleton />}>
        <Grid searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Grid({ searchParams }: { searchParams: PageProps<"/fotografias">["searchParams"] }) {
  const sp = await searchParams;
  const q = firstParam(sp.q);
  const eventId = firstParam(sp.evento);
  const ctx = await getContext();
  const photos = await listPhotos(ctx, { q, eventId });
  return (
    <div className="flex flex-col gap-4">
      <SearchBar action="/fotografias" q={q} placeholder="Buscar por nome do arquivo ou referência" hidden={{ evento: eventId }} />
      {photos.length === 0 ? (
        <Card>
          <EmptyState
            title="Nenhuma fotografia no acervo"
            description="Envie a fotografia original para associá-la às ocorrências."
            action={<LinkButton href="/fotografias/nova">Enviar fotografias</LinkButton>}
          />
        </Card>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {photos.map((p) => (
            <li key={p.id}>
              <Link href={`/fotografias/${p.id}`} className="group block overflow-hidden rounded-2xl border border-line bg-surface hover:border-line-strong">
                <div className="aspect-[4/5] bg-surface-2">
                  {p.url ? <img src={p.url} alt={p.file_name} loading="lazy" className="size-full object-cover transition-transform group-hover:scale-[1.02]" /> : null}
                </div>
                <div className="p-3">
                  <p className="truncate text-[13px] font-medium">{p.file_name}</p>
                  <p className="truncate text-xs text-muted">{p.events?.name ?? "Sem evento"}</p>
                  {p.incidentCount ? <p className="mt-1 text-[11px] text-danger">{p.incidentCount} ocorrência(s)</p> : null}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
