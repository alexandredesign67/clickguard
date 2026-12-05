"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton, TextArea, TextField } from "@/components/ui/form";
import type { FormState } from "@/lib/validation";

export function EventForm({
  action,
  defaults,
  submitLabel,
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  defaults?: { id?: string; name?: string; city?: string; event_date?: string | null; venue?: string; description?: string; photographer_name?: string };
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className="grid gap-4 md:grid-cols-2">
      {defaults?.id ? <input type="hidden" name="id" value={defaults.id} /> : null}
      <TextField name="name" label="Nome do evento" required maxLength={160} defaultValue={defaults?.name} state={state} className="md:col-span-2" />
      <TextField name="event_date" label="Data" type="date" defaultValue={defaults?.event_date ?? ""} state={state} />
      <TextField name="city" label="Cidade" maxLength={120} defaultValue={defaults?.city} state={state} />
      <TextField name="venue" label="Local" maxLength={160} defaultValue={defaults?.venue} state={state} />
      <TextField name="photographer_name" label="Fotógrafo responsável" maxLength={120} defaultValue={defaults?.photographer_name} state={state} />
      <TextArea name="description" label="Descrição" maxLength={4000} defaultValue={defaults?.description} state={state} className="md:col-span-2" />
      <div className="md:col-span-2">
        <FormMessage state={state} />
      </div>
      <div className="flex justify-end md:col-span-2">
        <SubmitButton className="w-full md:w-auto">{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
