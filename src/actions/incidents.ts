"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getContext } from "@/lib/auth";
import { dbError, incidentSchema, parseForm, statusChangeSchema, type FormState } from "@/lib/validation";
import { UUID_RE } from "@/services/common";

export async function createIncident(_prev: FormState, fd: FormData): Promise<FormState> {
  const ctx = await getContext();
  const parsed = parseForm(incidentSchema, fd);
  if (!parsed.data) return parsed.state;

  // Se a ocorrência veio com link de publicação, ele já é registrado como evidência.
  const { data, error } = await ctx.supabase
    .from("incidents")
    .insert({ ...parsed.data, studio_id: ctx.studioId, created_by: ctx.userId, analyst_id: ctx.userId })
    .select("id")
    .single();
  if (error) return { error: dbError(error), values: Object.fromEntries([...fd.entries()].map(([k, v]) => [k, String(v)])) };

  if (parsed.data.post_url) {
    await ctx.supabase.from("evidence").insert({
      studio_id: ctx.studioId,
      incident_id: data.id,
      kind: "url_publicacao",
      url: parsed.data.post_url,
      collected_at: parsed.data.identified_at,
      created_by: ctx.userId,
    });
  }

  revalidatePath("/ocorrencias");
  redirect(`/ocorrencias/${data.id}?nova=1`);
}

export async function updateIncident(_prev: FormState, fd: FormData): Promise<FormState> {
  const ctx = await getContext();
  const id = String(fd.get("id") ?? "");
  if (!UUID_RE.test(id)) return { error: "Registro inválido." };
  const parsed = parseForm(incidentSchema, fd);
  if (!parsed.data) return parsed.state;

  const { error } = await ctx.supabase
    .from("incidents")
    .update(parsed.data)
    .eq("id", id)
    .eq("studio_id", ctx.studioId);
  if (error) return { error: dbError(error) };
  revalidatePath(`/ocorrencias/${id}`);
  return { ok: true, message: "Ocorrência atualizada." };
}

export async function changeIncidentStatus(_prev: FormState, fd: FormData): Promise<FormState> {
  const ctx = await getContext();
  const parsed = parseForm(statusChangeSchema, fd);
  if (!parsed.data) return parsed.state;
  const { incident_id, to, note, closed_reason } = parsed.data;

  // A função no banco valida a transição, os requisitos de confirmação
  // (pessoa, foto, compra não localizada, evidência) e grava o histórico.
  const { error } = await ctx.supabase.rpc("change_incident_status", {
    p_incident_id: incident_id,
    p_to: to,
    p_note: note,
    ...(closed_reason ? { p_closed_reason: closed_reason } : {}),
  });
  if (error) return { error: dbError(error, "Não foi possível alterar o status.") };

  revalidatePath(`/ocorrencias/${incident_id}`);
  revalidatePath("/ocorrencias");
  return { ok: true, message: "Status atualizado." };
}
