"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getContext } from "@/lib/auth";
import { dbError, parseForm, personSchema, type FormState } from "@/lib/validation";
import { findSimilarPeople } from "@/services/people";
import { UUID_RE } from "@/services/common";

export async function createPerson(_prev: FormState, fd: FormData): Promise<FormState> {
  const ctx = await getContext();
  const parsed = parseForm(personSchema, fd);
  if (!parsed.data) return parsed.state;

  // Bloqueia duplicidade antes do banco (o índice único é a garantia final).
  const similar = await findSimilarPeople(ctx, {
    email: parsed.data.email,
    instagram: parsed.data.instagram_handle,
  });
  if (similar.length) {
    const p = similar[0]!;
    return {
      error: `Já existe um cadastro com estes dados: ${p.full_name}${p.instagram_handle ? ` (@${p.instagram_handle})` : ""}.`,
      values: Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string>,
    };
  }

  const { data, error } = await ctx.supabase
    .from("people")
    .insert({ ...parsed.data, studio_id: ctx.studioId, created_by: ctx.userId })
    .select("id")
    .single();
  if (error) return { error: dbError(error) };

  revalidatePath("/pessoas");
  const returnTo = String(fd.get("return_to") ?? "");
  if (returnTo === "incident") redirect(`/ocorrencias/nova?pessoa=${data.id}`);
  redirect(`/pessoas/${data.id}`);
}

export async function updatePerson(_prev: FormState, fd: FormData): Promise<FormState> {
  const ctx = await getContext();
  const id = String(fd.get("id") ?? "");
  if (!UUID_RE.test(id)) return { error: "Registro inválido." };
  const parsed = parseForm(personSchema, fd);
  if (!parsed.data) return parsed.state;

  const { error } = await ctx.supabase
    .from("people")
    .update(parsed.data)
    .eq("id", id)
    .eq("studio_id", ctx.studioId);
  if (error) return { error: dbError(error) };

  revalidatePath(`/pessoas/${id}`);
  return { ok: true, message: "Dados atualizados." };
}
