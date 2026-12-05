import { Suspense } from "react";
import type { Metadata } from "next";
import { Card, PageHeader, Skeleton } from "@/components/ui";
import { PhotoUploader } from "@/components/forms/photo-uploader";
import { getContext } from "@/lib/auth";
import { firstParam, UUID_RE } from "@/services/common";
import { eventOptions } from "@/services/events";

export const metadata: Metadata = { title: "Enviar fotografias" };

export default function NewPhotoPage({ searchParams }: PageProps<"/fotografias/nova">) {
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Enviar fotografias" back={{ href: "/fotografias", label: "Fotografias" }} subtitle="Envie apenas as originais relacionadas a ocorrências — não é necessário subir o evento inteiro." />
      <Card className="p-4 md:p-6">
        <Suspense fallback={<Skeleton className="h-64" />}>
          <Uploader searchParams={searchParams} />
        </Suspense>
      </Card>
    </div>
  );
}

async function Uploader({ searchParams }: { searchParams: PageProps<"/fotografias/nova">["searchParams"] }) {
  const ev = firstParam((await searchParams).evento);
  const ctx = await getContext();
  const events = await eventOptions(ctx);
  return <PhotoUploader events={events} defaultEvent={ev && UUID_RE.test(ev) ? ev : undefined} />;
}
