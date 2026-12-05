"use server";

import { revalidatePath } from "next/cache";
import { getContext, isAdmin } from "@/lib/auth";
import { dbError, parseForm, profileSchema, studioSchema, type FormState } from "@/lib/validation";

export async function updateStudio(_prev: FormState, fd: FormData): Promise<FormState> {
  const ctx = await getContext();
  if (!isAdmin(ctx)) return { error: "Somente administradores podem alterar o estúdio." };
  const parsed = parseForm(studioSchema, fd);
  if (!parsed.data) return parsed.state;
  const { error } = await ctx.supabase.from("studios").update(parsed.data).eq("id", ctx.studioId);
  if (error) return { error: dbError(error) };
  revalidatePath("/", "layout");
  return { ok: true, message: "Configurações salvas." };
}

export async function updateProfile(_prev: FormState, fd: FormData): Promise<FormState> {
  const ctx = await getContext();
  const parsed = parseForm(profileSchema, fd);
  if (!parsed.data) return parsed.state;
  const { error } = await ctx.supabase.from("profiles").update(parsed.data).eq("id", ctx.userId);
  if (error) return { error: dbError(error) };
  return { ok: true, message: "Perfil atualizado." };
}
