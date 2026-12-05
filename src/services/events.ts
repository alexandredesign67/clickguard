import "server-only";
import type { AppContext } from "@/lib/auth";
import { searchTerm } from "./common";

export async function listEvents(ctx: AppContext, opts: { q?: string }) {
  let query = ctx.supabase
    .from("events")
    .select("id, name, city, event_date, venue, photographer_name, incidents(count), photos(count)")
    .eq("studio_id", ctx.studioId)
    .order("event_date", { ascending: false, nullsFirst: false })
    .limit(200);
  const q = searchTerm(opts.q);
  if (q) query = query.or(`name.ilike.*${q}*,city.ilike.*${q}*,venue.ilike.*${q}*`);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map((e) => ({
    ...e,
    incidentCount: e.incidents?.[0]?.count ?? 0,
    photoCount: e.photos?.[0]?.count ?? 0,
  }));
}

export async function getEvent(ctx: AppContext, id: string) {
  const { data: event } = await ctx.supabase
    .from("events")
    .select("*")
    .eq("studio_id", ctx.studioId)
    .eq("id", id)
    .maybeSingle();
  if (!event) return null;
  const [{ data: incidents }, { count: photoCount }] = await Promise.all([
    ctx.supabase
      .from("incidents")
      .select("id, code, status, identified_at, people(id, full_name, instagram_handle)")
      .eq("event_id", id)
      .order("identified_at", { ascending: false }),
    ctx.supabase.from("photos").select("id", { count: "exact", head: true }).eq("event_id", id),
  ]);
  return { event, incidents: incidents ?? [], photoCount: photoCount ?? 0 };
}

export async function eventOptions(ctx: AppContext) {
  const { data } = await ctx.supabase
    .from("events")
    .select("id, name, event_date")
    .eq("studio_id", ctx.studioId)
    .order("event_date", { ascending: false, nullsFirst: false });
  return (data ?? []).map((e) => ({
    value: e.id,
    label: e.event_date ? `${e.name} · ${e.event_date.split("-").reverse().join("/")}` : e.name,
  }));
}
