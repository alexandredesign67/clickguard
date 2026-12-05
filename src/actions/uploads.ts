"use server";

import { createHash, randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import sharp from "sharp";
import { z } from "zod";
import { getContext, type AppContext } from "@/lib/auth";
import {
  EVIDENCE_MAX_BYTES,
  EVIDENCE_TYPES,
  EXT,
  PHOTO_MAX_BYTES,
  PHOTO_TYPES,
  safeFileName,
  sniffMime,
} from "@/lib/files";
import { dbError, evidenceTextSchema, parseForm, photoMetaSchema, type FormState } from "@/lib/validation";
import { UUID_RE } from "@/services/common";

const ticketSchema = z.object({
  bucket: z.enum(["photos", "evidence"]),
  mime: z.string(),
  size: z.number().int().positive(),
  incidentId: z.string().regex(UUID_RE).optional(),
});

export type UploadTicket = { ok: true; path: string; token: string } | { ok: false; error: string };

/**
 * Passo 1: o servidor valida o pedido e emite uma URL assinada de upload,
 * de uso único, para um caminho controlado pelo servidor dentro do diretório
 * do estúdio. O arquivo vai direto do navegador para o Storage privado
 * (sem passar pelo limite de payload da função serverless).
 */
export async function requestUpload(input: z.input<typeof ticketSchema>): Promise<UploadTicket> {
  const ctx = await getContext();
  const parsed = ticketSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Arquivo inválido." };
  const { bucket, mime, size, incidentId } = parsed.data;

  const types: readonly string[] = bucket === "photos" ? PHOTO_TYPES : EVIDENCE_TYPES;
  const max = bucket === "photos" ? PHOTO_MAX_BYTES : EVIDENCE_MAX_BYTES;
  if (!types.includes(mime)) return { ok: false, error: "Formato não aceito. Use JPG, PNG ou WebP" + (bucket === "evidence" ? " (ou PDF)." : ".") };
  if (size > max) return { ok: false, error: `Arquivo maior que ${max / 1024 / 1024} MB.` };

  let path: string;
  if (bucket === "evidence") {
    if (!incidentId) return { ok: false, error: "Ocorrência não informada." };
    const { data: inc } = await ctx.supabase.from("incidents").select("id").eq("id", incidentId).eq("studio_id", ctx.studioId).maybeSingle();
    if (!inc) return { ok: false, error: "Ocorrência não encontrada." };
    path = `${ctx.studioId}/${incidentId}/${randomUUID()}.${EXT[mime]}`;
  } else {
    const month = new Date().toISOString().slice(0, 7);
    path = `${ctx.studioId}/${month}/${randomUUID()}.${EXT[mime]}`;
  }

  const { data, error } = await ctx.supabase.storage.from(bucket).createSignedUploadUrl(path);
  if (error || !data) return { ok: false, error: "Não foi possível preparar o envio." };
  return { ok: true, path: data.path, token: data.token };
}

/** Passo 2: baixa o objeto enviado, valida o conteúdo real e calcula o SHA-256. */
async function inspectUpload(ctx: AppContext, bucket: "photos" | "evidence", path: string) {
  if (!path.startsWith(`${ctx.studioId}/`) || path.includes("..")) throw new Error("Caminho inválido.");
  const { data: blob, error } = await ctx.supabase.storage.from(bucket).download(path);
  if (error || !blob) throw new Error("Arquivo não encontrado no armazenamento.");
  const buf = new Uint8Array(await blob.arrayBuffer());
  const max = bucket === "photos" ? PHOTO_MAX_BYTES : EVIDENCE_MAX_BYTES;
  const types: readonly string[] = bucket === "photos" ? PHOTO_TYPES : EVIDENCE_TYPES;
  const mime = sniffMime(buf);
  if (!mime || !types.includes(mime) || buf.length === 0 || buf.length > max) {
    await discard(ctx, bucket, path);
    throw new Error("O conteúdo do arquivo não corresponde a um formato aceito.");
  }
  let width: number | null = null;
  let height: number | null = null;
  if (mime.startsWith("image/")) {
    try {
      const meta = await sharp(buf).metadata();
      width = meta.width ?? null;
      height = meta.height ?? null;
    } catch {
      await discard(ctx, bucket, path);
      throw new Error("Imagem corrompida ou ilegível.");
    }
  }
  const sha256 = createHash("sha256").update(buf).digest("hex");
  return { mime, size: buf.length, sha256, width, height };
}

async function discard(ctx: AppContext, bucket: "photos" | "evidence", path: string) {
  await ctx.supabase.storage.from(bucket).remove([path]);
}

export type FinalizeResult = { ok: true; id: string; duplicate?: boolean } | { ok: false; error: string };

export async function finalizePhoto(fd: FormData): Promise<FinalizeResult> {
  const ctx = await getContext();
  const path = String(fd.get("path") ?? "");
  const fileName = safeFileName(String(fd.get("file_name") ?? ""));
  const parsed = parseForm(photoMetaSchema, fd);
  if (!parsed.data) {
    await discard(ctx, "photos", path);
    return { ok: false, error: parsed.state.error ?? "Dados inválidos." };
  }
  let info;
  try {
    info = await inspectUpload(ctx, "photos", path);
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }

  // Mesma fotografia já no acervo? Mantém a existente e descarta a cópia.
  const { data: existing } = await ctx.supabase
    .from("photos")
    .select("id")
    .eq("studio_id", ctx.studioId)
    .eq("sha256", info.sha256)
    .maybeSingle();
  if (existing) {
    await discard(ctx, "photos", path);
    return { ok: true, id: existing.id, duplicate: true };
  }

  const { data, error } = await ctx.supabase
    .from("photos")
    .insert({
      studio_id: ctx.studioId,
      event_id: parsed.data.event_id,
      storage_path: path,
      file_name: fileName,
      mime_type: info.mime,
      size_bytes: info.size,
      width: info.width,
      height: info.height,
      captured_at: parsed.data.captured_at,
      foco_radical_ref: parsed.data.foco_radical_ref,
      sha256: info.sha256,
      created_by: ctx.userId,
    })
    .select("id")
    .single();
  if (error) {
    await discard(ctx, "photos", path);
    return { ok: false, error: dbError(error) };
  }
  revalidatePath("/fotografias");
  return { ok: true, id: data.id };
}

const evidenceFileSchema = z.object({
  incident_id: z.string().regex(UUID_RE),
  kind: z.enum(["captura_tela", "foto_original", "foto_publicada"]),
  notes: z.string().trim().max(2000).default(""),
  collected_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export async function finalizeEvidence(fd: FormData): Promise<FinalizeResult> {
  const ctx = await getContext();
  const path = String(fd.get("path") ?? "");
  const parsed = parseForm(evidenceFileSchema, fd);
  if (!parsed.data) {
    await discard(ctx, "evidence", path);
    return { ok: false, error: "Dados inválidos." };
  }
  if (!path.startsWith(`${ctx.studioId}/${parsed.data.incident_id}/`)) {
    return { ok: false, error: "Caminho inválido." };
  }
  let info;
  try {
    info = await inspectUpload(ctx, "evidence", path);
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
  const { data, error } = await ctx.supabase
    .from("evidence")
    .insert({
      studio_id: ctx.studioId,
      incident_id: parsed.data.incident_id,
      kind: parsed.data.kind,
      storage_path: path,
      file_name: safeFileName(String(fd.get("file_name") ?? "")),
      mime_type: info.mime,
      size_bytes: info.size,
      sha256: info.sha256,
      notes: parsed.data.notes,
      collected_at: parsed.data.collected_at,
      created_by: ctx.userId,
    })
    .select("id")
    .single();
  if (error) {
    await discard(ctx, "evidence", path);
    return { ok: false, error: dbError(error) };
  }
  revalidatePath(`/ocorrencias/${parsed.data.incident_id}`);
  return { ok: true, id: data.id };
}

export async function addTextEvidence(_prev: FormState, fd: FormData): Promise<FormState> {
  const ctx = await getContext();
  const parsed = parseForm(evidenceTextSchema, fd);
  if (!parsed.data) return parsed.state;
  const { kind, url, notes } = parsed.data;
  if (kind === "url_publicacao" && !url) return { error: "Informe o link.", fieldErrors: { url: "Informe o link" } };
  if (kind === "observacao" && !notes) return { error: "Escreva a observação.", fieldErrors: { notes: "Obrigatório" } };
  const { error } = await ctx.supabase.from("evidence").insert({
    studio_id: ctx.studioId,
    incident_id: parsed.data.incident_id,
    kind,
    url: kind === "url_publicacao" ? url : null,
    notes,
    collected_at: parsed.data.collected_at,
    created_by: ctx.userId,
  });
  if (error) return { error: dbError(error) };
  revalidatePath(`/ocorrencias/${parsed.data.incident_id}`);
  return { ok: true, message: "Evidência adicionada." };
}
