"use client";

import { useRouter } from "next/navigation";
import { useActionState, useRef, useState } from "react";
import { FileUp, Link2, StickyNote } from "lucide-react";
import { addTextEvidence, finalizeEvidence } from "@/actions/uploads";
import { Button, cn } from "@/components/ui";
import { FormMessage, SelectField, SubmitButton, TextArea, TextField } from "@/components/ui/form";
import { EVIDENCE_MAX_BYTES, EVIDENCE_TYPES } from "@/lib/files";
import { uploadToStorage } from "./upload";

type Mode = "arquivo" | "link" | "nota";

export function EvidencePanel({ incidentId, today }: { incidentId: string; today: string }) {
  const [mode, setMode] = useState<Mode>("arquivo");
  const tabs: Array<{ key: Mode; label: string; Icon: typeof FileUp }> = [
    { key: "arquivo", label: "Arquivo", Icon: FileUp },
    { key: "link", label: "Link", Icon: Link2 },
    { key: "nota", label: "Observação", Icon: StickyNote },
  ];
  return (
    <div>
      <div role="tablist" className="mb-4 inline-flex rounded-xl border border-line bg-surface-2 p-1">
        {tabs.map(({ key, label, Icon }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={mode === key}
            onClick={() => setMode(key)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px]",
              mode === key ? "bg-surface-3 text-fg" : "text-muted hover:text-fg",
            )}
          >
            <Icon className="size-3.5" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
      {mode === "arquivo" ? <FileEvidence incidentId={incidentId} today={today} /> : null}
      {mode === "link" ? <TextEvidence incidentId={incidentId} today={today} kind="url_publicacao" /> : null}
      {mode === "nota" ? <TextEvidence incidentId={incidentId} today={today} kind="observacao" /> : null}
    </div>
  );
}

function FileEvidence({ incidentId, today }: { incidentId: string; today: string }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ error?: string; message?: string }>({});

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const file = fd.get("file");
    if (!(file instanceof File) || file.size === 0) return setMsg({ error: "Escolha um arquivo." });
    if (!(EVIDENCE_TYPES as readonly string[]).includes(file.type)) return setMsg({ error: "Use JPG, PNG, WebP ou PDF." });
    if (file.size > EVIDENCE_MAX_BYTES) return setMsg({ error: "Arquivo maior que 20 MB." });
    setBusy(true);
    setMsg({});
    try {
      const path = await uploadToStorage("evidence", file, incidentId);
      const meta = new FormData();
      meta.set("path", path);
      meta.set("file_name", file.name);
      meta.set("incident_id", incidentId);
      for (const k of ["kind", "notes", "collected_at"]) meta.set(k, String(fd.get(k) ?? ""));
      const res = await finalizeEvidence(meta);
      if (!res.ok) throw new Error(res.error);
      formRef.current?.reset();
      setMsg({ message: "Evidência anexada." });
      router.refresh();
    } catch (err) {
      setMsg({ error: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="grid gap-3 md:grid-cols-2">
      <div className="flex flex-col gap-1.5 md:col-span-2">
        <label htmlFor="file" className="text-[13px] font-medium text-fg/90">
          Arquivo
        </label>
        <input
          id="file"
          name="file"
          type="file"
          accept={EVIDENCE_TYPES.join(",")}
          required
          className="block w-full rounded-xl border border-dashed border-line-strong bg-surface-2 p-3 text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-surface-3 file:px-3 file:py-1.5 file:text-fg"
        />
        <p className="text-xs text-faint">JPG, PNG, WebP ou PDF até 20 MB. O tipo real do arquivo é verificado.</p>
      </div>
      <SelectField
        name="kind"
        label="Tipo"
        defaultValue="captura_tela"
        options={[
          { value: "captura_tela", label: "Captura de tela da publicação" },
          { value: "foto_publicada", label: "Fotografia publicada" },
          { value: "foto_original", label: "Fotografia original" },
        ]}
      />
      <TextField name="collected_at" label="Coletada em" type="date" defaultValue={today} required />
      <TextField name="notes" label="Observação" maxLength={2000} className="md:col-span-2" />
      {msg.error || msg.message ? (
        <div className="md:col-span-2">
          <FormMessage state={msg} />
        </div>
      ) : null}
      <div className="md:col-span-2">
        <Button type="submit" disabled={busy} size="lg" className="w-full md:w-auto">
          {busy ? "Enviando…" : "Anexar evidência"}
        </Button>
      </div>
    </form>
  );
}

function TextEvidence({ incidentId, today, kind }: { incidentId: string; today: string; kind: "url_publicacao" | "observacao" }) {
  const [state, action] = useActionState(addTextEvidence, {});
  return (
    <form action={action} className="grid gap-3 md:grid-cols-2" key={state.ok ? state.message : "f"}>
      <input type="hidden" name="incident_id" value={incidentId} />
      <input type="hidden" name="kind" value={kind} />
      {kind === "url_publicacao" ? (
        <TextField name="url" label="Link" type="url" inputMode="url" required placeholder="https://…" className="md:col-span-2" state={state} />
      ) : null}
      <TextArea
        name="notes"
        label={kind === "observacao" ? "Observação" : "Observação (opcional)"}
        required={kind === "observacao"}
        maxLength={2000}
        className="md:col-span-2"
        state={state}
      />
      <TextField name="collected_at" label="Coletada em" type="date" defaultValue={today} required state={state} />
      <div className="md:col-span-2">
        <FormMessage state={state} />
      </div>
      <div className="md:col-span-2">
        <SubmitButton className="w-full md:w-auto">Adicionar evidência</SubmitButton>
      </div>
    </form>
  );
}
