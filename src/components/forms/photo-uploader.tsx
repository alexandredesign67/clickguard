"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckCircle2, CircleAlert, Loader2 } from "lucide-react";
import { finalizePhoto } from "@/actions/uploads";
import { Button } from "@/components/ui";
import { SelectField, TextField } from "@/components/ui/form";
import { PHOTO_MAX_BYTES, PHOTO_TYPES } from "@/lib/files";
import { fmtBytes } from "@/lib/format";
import { uploadToStorage } from "./upload";

type Item = { name: string; size: number; status: "fila" | "enviando" | "ok" | "duplicada" | "erro"; error?: string; id?: string };

export function PhotoUploader({ events, defaultEvent }: { events: Array<{ value: string; label: string }>; defaultEvent?: string }) {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const files = fd.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
    if (!files.length) return;
    const list: Item[] = files.map((f) => ({ name: f.name, size: f.size, status: "fila" }));
    setItems(list);
    setBusy(true);
    const update = (i: number, patch: Partial<Item>) =>
      setItems((cur) => cur.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));

    for (const [i, file] of files.entries()) {
      if (!(PHOTO_TYPES as readonly string[]).includes(file.type)) {
        update(i, { status: "erro", error: "Formato não aceito (JPG, PNG ou WebP)" });
        continue;
      }
      if (file.size > PHOTO_MAX_BYTES) {
        update(i, { status: "erro", error: "Maior que 50 MB" });
        continue;
      }
      update(i, { status: "enviando" });
      try {
        const path = await uploadToStorage("photos", file);
        const meta = new FormData();
        meta.set("path", path);
        meta.set("file_name", file.name);
        meta.set("event_id", String(fd.get("event_id") ?? ""));
        meta.set("foco_radical_ref", files.length === 1 ? String(fd.get("foco_radical_ref") ?? "") : "");
        meta.set("captured_at", "");
        const res = await finalizePhoto(meta);
        if (!res.ok) throw new Error(res.error);
        update(i, { status: res.duplicate ? "duplicada" : "ok", id: res.id });
      } catch (err) {
        update(i, { status: "erro", error: (err as Error).message });
      }
    }
    setBusy(false);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="files" className="text-[13px] font-medium text-fg/90">
          Fotografias originais
        </label>
        <input
          id="files"
          name="files"
          type="file"
          multiple
          required
          accept={PHOTO_TYPES.join(",")}
          className="block w-full rounded-xl border border-dashed border-line-strong bg-surface-2 p-4 text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-surface-3 file:px-3 file:py-1.5 file:text-fg"
        />
        <p className="text-xs text-faint">JPG, PNG ou WebP até 50 MB cada. Armazenamento privado; o sistema calcula a impressão digital (SHA-256) e evita duplicidade.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <SelectField name="event_id" label="Evento" placeholder="— Sem evento —" defaultValue={defaultEvent ?? ""} options={events} />
        <TextField name="foco_radical_ref" label="Referência na Foco Radical" placeholder="Código ou link da foto" maxLength={500} hint="Usada quando enviar uma única foto" />
      </div>
      <Button type="submit" size="lg" disabled={busy} className="w-full md:w-auto md:self-end">
        {busy ? "Enviando…" : "Enviar ao acervo"}
      </Button>

      {items.length ? (
        <ul className="divide-y divide-line rounded-xl border border-line">
          {items.map((it, i) => (
            <li key={i} className="flex items-center gap-3 px-3 py-2.5 text-sm">
              {it.status === "enviando" || it.status === "fila" ? (
                <Loader2 className={`size-4 text-muted ${it.status === "enviando" ? "animate-spin" : ""}`} aria-hidden="true" />
              ) : it.status === "erro" ? (
                <CircleAlert className="size-4 text-danger" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="size-4 text-success" aria-hidden="true" />
              )}
              <span className="min-w-0 flex-1 truncate">{it.name}</span>
              <span className="text-xs text-muted">
                {it.status === "erro"
                  ? it.error
                  : it.status === "duplicada"
                    ? "Já estava no acervo"
                    : it.status === "ok"
                      ? "Enviada"
                      : fmtBytes(it.size)}
              </span>
              {it.id ? (
                <Link href={`/fotografias/${it.id}`} className="text-xs text-accent hover:underline">
                  Abrir
                </Link>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </form>
  );
}
