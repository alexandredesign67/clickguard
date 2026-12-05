import type { Metadata } from "next";
import { Card, PageHeader } from "@/components/ui";
import { EventForm } from "@/components/forms/event-form";
import { createEvent } from "@/actions/events";

export const metadata: Metadata = { title: "Novo evento" };

export default function NewEventPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Novo evento" back={{ href: "/eventos", label: "Eventos" }} />
      <Card className="p-4 md:p-6">
        <EventForm action={createEvent} submitLabel="Cadastrar evento" />
      </Card>
    </div>
  );
}
