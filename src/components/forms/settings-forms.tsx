"use client";

import { useActionState } from "react";
import { updateProfile, updateStudio } from "@/actions/settings";
import { FormMessage, SubmitButton, TextArea, TextField } from "@/components/ui/form";

export function StudioForm({
  defaults,
  canEdit,
}: {
  defaults: { name: string; signature: string; reply_to_email: string | null; purchase_url: string | null; retention_days: number };
  canEdit: boolean;
}) {
  const [state, action] = useActionState(updateStudio, {});
  return (
    <form action={action} className="grid gap-4 md:grid-cols-2">
      <fieldset disabled={!canEdit} className="contents">
        <TextField name="name" label="Nome do estúdio / marca" required maxLength={120} defaultValue={defaults.name} state={state} />
        <TextField name="reply_to_email" label="E-mail para respostas" type="email" defaultValue={defaults.reply_to_email ?? ""} state={state} hint="Usado na Etapa 2 (e-mails)" />
        <TextField
          name="purchase_url"
          label="Link de compra (galeria)"
          type="url"
          placeholder="https://…"
          defaultValue={defaults.purchase_url ?? ""}
          state={state}
          hint="Usado no modelo de regularização"
          className="md:col-span-2"
        />
        <TextArea name="signature" label="Assinatura das comunicações" maxLength={500} defaultValue={defaults.signature} state={state} className="md:col-span-2" />
        <TextField
          name="retention_days"
          label="Retenção de dados (dias)"
          type="number"
          min={30}
          max={3650}
          defaultValue={String(defaults.retention_days)}
          state={state}
          hint="Prazo de guarda definido na sua política de privacidade"
        />
      </fieldset>
      <div className="md:col-span-2">
        <FormMessage state={state} />
      </div>
      {canEdit ? (
        <div className="flex justify-end md:col-span-2">
          <SubmitButton className="w-full md:w-auto">Salvar</SubmitButton>
        </div>
      ) : null}
    </form>
  );
}

export function ProfileForm({ fullName }: { fullName: string }) {
  const [state, action] = useActionState(updateProfile, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <TextField name="full_name" label="Seu nome" required maxLength={120} defaultValue={fullName} state={state} />
      <FormMessage state={state} />
      <SubmitButton variant="secondary" className="w-full md:w-auto md:self-end">Salvar</SubmitButton>
    </form>
  );
}
