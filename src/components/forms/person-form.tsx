"use client";

import { useActionState } from "react";
import { FormMessage, SelectField, SubmitButton, TextArea, TextField } from "@/components/ui/form";
import { PERSON_STATUS } from "@/lib/labels";
import type { FormState } from "@/lib/validation";

export function PersonForm({
  action,
  defaults,
  returnTo,
  submitLabel,
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  defaults?: { id?: string; full_name?: string; email?: string | null; instagram_handle?: string | null; notes?: string; status?: string };
  returnTo?: string;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className="grid gap-4 md:grid-cols-2">
      {defaults?.id ? <input type="hidden" name="id" value={defaults.id} /> : null}
      {returnTo ? <input type="hidden" name="return_to" value={returnTo} /> : null}
      <TextField name="full_name" label="Nome" required maxLength={160} defaultValue={defaults?.full_name} state={state} className="md:col-span-2" autoComplete="off" />
      <TextField
        name="instagram_handle"
        label="Instagram"
        placeholder="@usuario"
        defaultValue={defaults?.instagram_handle ? `@${defaults.instagram_handle}` : ""}
        state={state}
        autoCapitalize="none"
        autoComplete="off"
        hint="Aceita @usuario ou o link do perfil"
      />
      <TextField name="email" label="E-mail" type="email" inputMode="email" defaultValue={defaults?.email ?? ""} state={state} autoComplete="off" hint="Opcional" />
      {defaults?.id ? (
        <SelectField
          name="status"
          label="Situação"
          defaultValue={defaults.status}
          options={Object.entries(PERSON_STATUS).map(([value, v]) => ({ value, label: v.label }))}
          state={state}
        />
      ) : null}
      <TextArea
        name="notes"
        label="Observações administrativas"
        defaultValue={defaults?.notes ?? ""}
        state={state}
        maxLength={4000}
        className="md:col-span-2"
        hint="Registre apenas o necessário para a finalidade (LGPD). Não registre CPF."
      />
      <div className="md:col-span-2">
        <FormMessage state={state} />
      </div>
      <div className="flex justify-end md:col-span-2">
        <SubmitButton className="w-full md:w-auto">{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
