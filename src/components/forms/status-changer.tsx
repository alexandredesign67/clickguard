"use client";

import { useActionState, useState } from "react";
import { changeIncidentStatus } from "@/actions/incidents";
import { cn } from "@/components/ui";
import { FormMessage, SelectField, SubmitButton, TextArea } from "@/components/ui/form";
import { CLOSED_REASON, INCIDENT_STATUS, NOTE_REQUIRED, type IncidentStatus } from "@/lib/labels";

export function StatusChanger({
  incidentId,
  current,
  allowed,
}: {
  incidentId: string;
  current: IncidentStatus;
  allowed: IncidentStatus[];
}) {
  const [state, action] = useActionState(changeIncidentStatus, {});
  const [to, setTo] = useState<IncidentStatus | "">("");
  if (!allowed.length) return null;
  return (
    <form action={action} className="flex flex-col gap-3" key={current}>
      <input type="hidden" name="incident_id" value={incidentId} />
      <fieldset>
        <legend className="mb-2 text-[13px] font-medium text-fg/90">Mover para</legend>
        <div className="flex flex-wrap gap-2">
          {allowed.map((s) => (
            <label
              key={s}
              className={cn(
                "cursor-pointer rounded-xl border px-3 py-2 text-[13px] transition-colors",
                to === s ? "border-accent/50 bg-accent/10 text-accent" : "border-line bg-surface-2 text-muted hover:text-fg",
              )}
            >
              <input type="radio" name="to" value={s} className="sr-only" checked={to === s} onChange={() => setTo(s)} />
              {INCIDENT_STATUS[s].label}
            </label>
          ))}
        </div>
      </fieldset>
      {to ? (
        <>
          {to === "encerrada" ? (
            <SelectField
              name="closed_reason"
              label="Motivo do encerramento"
              placeholder="— Selecione —"
              required
              options={Object.entries(CLOSED_REASON).map(([value, label]) => ({ value, label }))}
              state={state}
            />
          ) : null}
          {to === "confirmada" ? (
            <p className="rounded-xl border border-warn/25 bg-warn/10 px-3 py-2 text-xs leading-relaxed text-warn">
              Confirme somente após conferir a Foco Radical, inclusive possíveis divergências de cadastro.
              A confirmação fica registrada com seu usuário e data.
            </p>
          ) : null}
          <TextArea
            name="note"
            label={NOTE_REQUIRED.includes(to) ? "Justificativa (obrigatória)" : "Observação"}
            required={NOTE_REQUIRED.includes(to)}
            maxLength={2000}
            className="[&_textarea]:min-h-20"
            state={state}
          />
          <SubmitButton pendingLabel="Atualizando…" className="w-full">
            Confirmar mudança
          </SubmitButton>
        </>
      ) : null}
      <FormMessage state={state} />
    </form>
  );
}
