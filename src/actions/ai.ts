"use server";

import { revalidatePath } from "next/cache";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { getContext } from "@/lib/auth";
import { aiConfigured, readProfileImage, type ProfileReading } from "@/lib/ai";
import { todayISO } from "@/lib/dates";
import { sniffMime } from "@/lib/files";
import { fmtDate } from "@/lib/format";
import { dbError } from "@/lib/validation";
import { UUID_RE } from "@/services/common";
import { findSimilarPeople } from "@/services/people";

export type ReadResult = { ok: true; reading: ProfileReading } | { ok: false; error: string };

/** Lê com IA uma captura de tela já anexada como evidência desta ocorrência. */
export async function readProfileFromEvidence(evidenceId: string): Promise<ReadResult> {
  if (!UUID_RE.test(evidenceId)) return { ok: false, error: "Evidência inválida." };
  if (!aiConfigured()) {
    return { ok: false, error: "A leitura por IA ainda não está ativada: falta configurar ANTHROPIC_API_KEY na Vercel." };
  }
  const ctx = await getContext();
  const { data: ev } = await ctx.supabase
    .from("evidence")
    .select("id, storage_path, mime_type")
    .eq("id", evidenceId)
    .eq("studio_id", ctx.studioId)
    .maybeSingle();
  if (!ev?.storage_path || !ev.mime_type?.startsWith("image/")) return { ok: false, error: "Só dá para ler evidências de imagem." };

  const { data: blob, error } = await ctx.supabase.storage.from("evidence").download(ev.storage_path);
  if (error || !blob) return { ok: false, error: "Não foi possível abrir a imagem." };
  const data = new Uint8Array(await blob.arrayBuffer());
  const mime = sniffMime(data);
  if (mime !== "image/jpeg" && mime !== "image/png" && mime !== "image/webp") return { ok: false, error: "Formato de imagem não suportado." };

  try {
    return { ok: true, reading: await readProfileImage({ data, mime }) };
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) return { ok: false, error: "Chave da IA inválida. Confira ANTHROPIC_API_KEY na Vercel." };
    if (e instanceof Anthropic.RateLimitError) return { ok: false, error: "Muitas leituras seguidas. Tente de novo em um minuto." };
    if (e instanceof Anthropic.APIError) return { ok: false, error: `A IA não respondeu (erro ${e.status ?? "de conexão"}). Tente de novo.` };
    return { ok: false, error: (e as Error).message || "Falha na leitura." };
  }
}

const applySchema = z.object({
  incidentId: z.string().regex(UUID_RE),
  evidenceId: z.string().regex(UUID_RE),
  email: z.email().max(254).nullable(),
  instagram: z.string().regex(/^[a-z0-9._]{1,30}$/).nullable(),
  name: z.string().trim().max(160).nullable(),
  source: z.string().max(40).nullable(),
});

export type ApplyResult = { ok: true; message: string } | { ok: false; error: string };

/**
 * Grava o que a IA leu: completa a pessoa vinculada (ou cria/vincula uma) e
 * registra uma evidência de texto dizendo de onde o dado veio.
 */
export async function applyProfileReading(input: z.input<typeof applySchema>): Promise<ApplyResult> {
  const parsed = applySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Dados inválidos." };
  const { incidentId, evidenceId, email, instagram, name, source } = parsed.data;
  if (!email && !instagram) return { ok: false, error: "Nada para salvar." };
  const ctx = await getContext();

  const [{ data: inc }, { data: ev }] = await Promise.all([
    ctx.supabase.from("incidents").select("id, person_id, people(id, full_name, email, instagram_handle)").eq("id", incidentId).eq("studio_id", ctx.studioId).maybeSingle(),
    ctx.supabase.from("evidence").select("id, collected_at").eq("id", evidenceId).eq("incident_id", incidentId).maybeSingle(),
  ]);
  if (!inc || !ev) return { ok: false, error: "Ocorrência não encontrada." };

  let personLabel: string;
  const changes: string[] = [];
  if (inc.people) {
    const p = inc.people;
    const update: { email?: string; instagram_handle?: string } = {};
    if (email && p.email !== email) update.email = email;
    if (instagram && !p.instagram_handle) update.instagram_handle = instagram;
    if (!Object.keys(update).length) return { ok: true, message: "O cadastro da pessoa já tinha esses dados." };
    const { error } = await ctx.supabase.from("people").update(update).eq("id", p.id).eq("studio_id", ctx.studioId);
    if (error) return { ok: false, error: dbError(error) };
    if (update.email) changes.push(p.email ? `e-mail alterado de ${p.email} para ${update.email}` : `e-mail ${update.email}`);
    if (update.instagram_handle) changes.push(`Instagram @${update.instagram_handle}`);
    personLabel = p.full_name;
  } else {
    // Sem pessoa vinculada: reaproveita um cadastro existente com o mesmo e-mail/@ ou cria um novo.
    const similar = await findSimilarPeople(ctx, { email, instagram });
    let personId: string;
    if (similar[0]) {
      const found = similar[0];
      personId = found.id;
      personLabel = found.full_name;
      changes.push("vinculada a pessoa já cadastrada");
      if (email && !found.email) {
        const { error } = await ctx.supabase.from("people").update({ email }).eq("id", found.id).eq("studio_id", ctx.studioId);
        if (error) return { ok: false, error: dbError(error) };
        changes.push(`e-mail ${email}`);
      }
    } else {
      const { data: created, error } = await ctx.supabase
        .from("people")
        .insert({
          studio_id: ctx.studioId,
          created_by: ctx.userId,
          full_name: name || (instagram ? `@${instagram}` : email!),
          email,
          instagram_handle: instagram,
        })
        .select("id, full_name")
        .single();
      if (error) return { ok: false, error: dbError(error) };
      personId = created.id;
      personLabel = created.full_name;
      changes.push("pessoa cadastrada");
      if (email) changes.push(`e-mail ${email}`);
      if (instagram) changes.push(`Instagram @${instagram}`);
    }
    const { error } = await ctx.supabase.from("incidents").update({ person_id: personId }).eq("id", incidentId).eq("studio_id", ctx.studioId);
    if (error) return { ok: false, error: dbError(error) };
  }

  const where = source ? ` (${source})` : "";
  await ctx.supabase.from("evidence").insert({
    studio_id: ctx.studioId,
    incident_id: incidentId,
    kind: "observacao",
    notes: `Dados de contato lidos por IA na captura de tela de ${fmtDate(ev.collected_at)}, publicados pela própria pessoa${where}: ${changes.join("; ")}.`,
    collected_at: todayISO(),
    created_by: ctx.userId,
  });

  revalidatePath(`/ocorrencias/${incidentId}`);
  return { ok: true, message: `Salvo em ${personLabel}: ${changes.join("; ")}.` };
}
