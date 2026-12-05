import "server-only";
import type { AppContext } from "@/lib/auth";
import { searchTerm } from "./common";

export async function listPeople(ctx: AppContext, opts: { q?: string; filter?: string }) {
  let query = ctx.supabase
    .from("people")
    .select("id, full_name, email, instagram_handle, status, created_at")
    .eq("studio_id", ctx.studioId)
    .order("created_at", { ascending: false })
    .limit(200);
  const q = searchTerm(opts.q);
  if (q) {
    const handle = q.replace(/^@/, "").toLowerCase();
    query = query.or(`full_name.ilike.*${q}*,email.ilike.*${q}*,instagram_handle.ilike.*${handle}*`);
  }
  const [{ data: people, error }, { data: stats }] = await Promise.all([
    query,
    ctx.supabase.from("person_stats").select("*").eq("studio_id", ctx.studioId),
  ]);
  if (error) throw error;
  const byId = new Map((stats ?? []).map((s) => [s.person_id, s]));
  let rows = (people ?? []).map((p) => {
    const s = byId.get(p.id);
    return {
      ...p,
      total: s?.total_incidents ?? 0,
      confirmed: s?.confirmed_incidents ?? 0,
      last: s?.last_identified_at ?? null,
    };
  });
  if (opts.filter === "reincidentes") rows = rows.filter((r) => r.confirmed >= 2);
  return rows;
}

export async function getPerson(ctx: AppContext, id: string) {
  const { data: person } = await ctx.supabase
    .from("people")
    .select("*")
    .eq("studio_id", ctx.studioId)
    .eq("id", id)
    .maybeSingle();
  if (!person) return null;

  const [{ data: incidents }, { data: notifications }, { data: history }] = await Promise.all([
    ctx.supabase
      .from("incidents")
      .select(
        "id, code, status, purchase_status, identified_at, post_url, confirmed_at, closed_reason, events(id, name), photos(id, file_name)",
      )
      .eq("person_id", id)
      .order("identified_at", { ascending: false }),
    ctx.supabase
      .from("notifications")
      .select("id, subject, status, sent_at, delivered_at, created_at, incident_id")
      .eq("person_id", id)
      .order("created_at", { ascending: false }),
    ctx.supabase
      .from("incident_status_history")
      .select("id, incident_id, from_status, to_status, note, changed_at, incidents!inner(person_id, code)")
      .eq("incidents.person_id", id)
      .order("changed_at", { ascending: false })
      .limit(100),
  ]);

  return { person, incidents: incidents ?? [], notifications: notifications ?? [], history: history ?? [] };
}

export async function peopleOptions(ctx: AppContext) {
  const { data } = await ctx.supabase
    .from("people")
    .select("id, full_name, instagram_handle")
    .eq("studio_id", ctx.studioId)
    .neq("status", "arquivado")
    .order("full_name");
  return (data ?? []).map((p) => ({
    value: p.id,
    label: p.instagram_handle ? `${p.full_name} · @${p.instagram_handle}` : p.full_name,
  }));
}

/** Procura possíveis duplicidades antes de cadastrar. */
export async function findSimilarPeople(
  ctx: AppContext,
  { email, instagram, name }: { email?: string | null; instagram?: string | null; name?: string },
) {
  const ors: string[] = [];
  if (email) ors.push(`email.eq.${email}`);
  if (instagram) ors.push(`instagram_handle.eq.${instagram}`);
  const n = searchTerm(name);
  if (n && n.length >= 4) ors.push(`full_name.ilike.${n}`);
  if (!ors.length) return [];
  const { data } = await ctx.supabase
    .from("people")
    .select("id, full_name, email, instagram_handle")
    .eq("studio_id", ctx.studioId)
    .or(ors.join(","))
    .limit(5);
  return data ?? [];
}
