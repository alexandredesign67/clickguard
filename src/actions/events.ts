"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getContext } from "@/lib/auth";
import { dbError, eventSchema, parseForm, type FormState } from "@/lib/validation";
import { UUID_RE } from "@/services/common";

export async function createEvent(_prev: FormState, fd: FormData): Promise<FormState> {
  const ctx = await getContext();
  const parsed = parseForm(eventSchema, fd);
  if (!parsed.data) return parsed.state;
  const { data, error } = await ctx.supabase
    .from("events")
    .insert({ ...parsed.data, studio_id: ctx.studioId, created_by: ctx.userId })
    .select("id")
    .single();
  if (error) return { error: dbError(error) };
  revalidatePath("/eventos");
  redirect(`/eventos/${data.id}`);
}

export async function updateEvent(_prev: FormState, fd: FormData): Promise<FormState> {
  const ctx = await getContext();
  const id = String(fd.get("id") ?? "");
  if (!UUID_RE.test(id)) return { error: "Registro inválido." };
  const parsed = parseForm(eventSchema, fd);
  if (!parsed.data) return parsed.state;
  const { error } = await ctx.supabase.from("events").update(parsed.data).eq("id", id).eq("studio_id", ctx.studioId);
  if (error) return { error: dbError(error) };
  revalidatePath(`/eventos/${id}`);
  return { ok: true, message: "Evento atualizado." };
}
