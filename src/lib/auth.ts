import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/database.types";

export type MemberRole = Database["public"]["Enums"]["member_role"];

export type AppContext = {
  supabase: Awaited<ReturnType<typeof createClient>>;
  userId: string;
  email: string;
  studioId: string;
  studioName: string;
  role: MemberRole;
};

/**
 * Data Access Layer: resolve o usuário autenticado e o estúdio (tenant) ativo.
 * Toda página e Server Action passa por aqui; o RLS no banco é a segunda barreira.
 */
export const getContext = cache(async (): Promise<AppContext> => {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims;
  if (!claims?.sub) redirect("/login");

  const { data: membership } = await supabase
    .from("studio_members")
    .select("studio_id, role, studios(name)")
    .eq("user_id", claims.sub)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!membership) redirect("/login?erro=sem-estudio");

  return {
    supabase,
    userId: claims.sub,
    email: typeof claims.email === "string" ? claims.email : "",
    studioId: membership.studio_id,
    studioName: membership.studios?.name ?? "",
    role: membership.role,
  };
});

export function isAdmin(ctx: AppContext) {
  return ctx.role === "owner" || ctx.role === "admin";
}
