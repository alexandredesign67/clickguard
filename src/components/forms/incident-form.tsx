"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormMessage, SelectField, SubmitButton, TextArea, TextField } from "@/components/ui/form";
import { PLATFORM, PURCHASE_STATUS } from "@/lib/labels";
import type { FormState } from "@/lib/validation";

type Option = { value: string; label: string };

export type IncidentDefaults = {
  id?: string;
  person_id?: string | null;
  event_id?: string | null;
  photo_id?: string | null;
  post_url?: string | null;
  platform?: string;
  identified_at?: string;
  published_at?: string | null;
  purchase_status?: string;
  description?: string;
};

export function IncidentForm({
  action,
  defaults,
  people,
  events,
  photos,
  submitLabel,
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  defaults: IncidentDefaults;
  people: Option[];
  events: Option[];
  photos: Option[];
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, {});
  const isNew = !defaults.id;
  return (
    <form action={formAction} className="flex flex-col gap-6">
      {defaults.id ? <input type="hidden" name="id" value={defaults.id} /> : null}

      <fieldset className="grid gap-4 md:grid-cols-2">
        <legend className="mb-3 text-xs font-medium tracking-wide text-faint uppercase">Publicação encontrada</legend>
        <TextField
          name="post_url"
          label="Link da publicação"
          type="url"
          inputMode="url"
          placeholder="https://www.instagram.com/p/…"
          defaultValue={defaults.post_url ?? ""}
          state={state}
          className="md:col-span-2"
          hint={isNew ? "O link também é salvo como evidência." : undefined}
        />
        <SelectField
          name="platform"
          label="Rede social"
          defaultValue={defaults.platform ?? "instagram"}
          options={Object.entries(PLATFORM).map(([value, label]) => ({ value, label }))}
          state={state}
        />
        <TextField name="identified_at" label="Identificada em" type="date" required defaultValue={defaults.identified_at} state={state} />
        <TextField
          name="published_at"
          label="Data da publicação"
          type="date"
          defaultValue={defaults.published_at ?? ""}
          state={state}
          hint="Se conhecida"
        />
      </fieldset>

      <fieldset className="grid gap-4 md:grid-cols-2">
        <legend className="mb-3 text-xs font-medium tracking-wide text-faint uppercase">Vínculos</legend>
        <div className="md:col-span-2">
          <SelectField
            name="person_id"
            label="Pessoa identificada"
            placeholder="— Ainda não identificada —"
            defaultValue={defaults.person_id ?? ""}
            options={people}
            state={state}
          />
          {isNew ? (
            <Link href="/pessoas/nova?retorno=ocorrencia" className="mt-1.5 inline-block text-xs text-accent hover:underline">
              + Cadastrar nova pessoa
            </Link>
          ) : null}
        </div>
        <div>
          <SelectField
            name="event_id"
            label="Evento"
            placeholder="— Selecione —"
            defaultValue={defaults.event_id ?? ""}
            options={events}
            state={state}
          />
          {isNew ? (
            <Link href="/eventos/novo" className="mt-1.5 inline-block text-xs text-accent hover:underline">
              + Novo evento
            </Link>
          ) : null}
        </div>
        <div>
          <SelectField
            name="photo_id"
            label="Fotografia original"
            placeholder="— Selecione —"
            defaultValue={defaults.photo_id ?? ""}
            options={photos}
            state={state}
          />
          {isNew ? (
            <Link href="/fotografias/nova" className="mt-1.5 inline-block text-xs text-accent hover:underline">
              + Enviar fotografia ao acervo
            </Link>
          ) : null}
        </div>
      </fieldset>

      <fieldset className="grid gap-4">
        <legend className="mb-3 text-xs font-medium tracking-wide text-faint uppercase">Verificação na Foco Radical</legend>
        <SelectField
          name="purchase_status"
          label="Situação da aquisição"
          defaultValue={defaults.purchase_status ?? "nao_verificada"}
          options={Object.entries(PURCHASE_STATUS).map(([value, v]) => ({ value, label: `${v.label} — ${v.hint}` }))}
          state={state}
        />
        <TextArea
          name="description"
          label="Descrição / observações da análise"
          defaultValue={defaults.description ?? ""}
          placeholder="Ex.: conferido por nome, e-mail e número de peito; nenhuma compra no evento."
          state={state}
          maxLength={4000}
        />
      </fieldset>

      <FormMessage state={state} />
      <div className="flex justify-end">
        <SubmitButton className="w-full md:w-auto">{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
