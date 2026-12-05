import "server-only";
import type { AppContext } from "@/lib/auth";
import { searchTerm, UUID_RE } from "./common";

const SIGNED_URL_TTL = 300; // 5 minutos

export async function signedUrls(ctx: AppContext, bucket: "photos" | "evidence", paths: string[]) {
  const unique = [...new Set(paths.filter(Boolean))];
  if (!unique.length) return new Map<string, string>();
  const { data } = await ctx.supabase.storage.from(bucket).createSignedUrls(unique, SIGNED_URL_TTL);
  return new Map((data ?? []).filter((d) => d.signedUrl && d.path).map((d) => [d.path!, d.signedUrl]));
}

export async function listPhotos(ctx: AppContext, opts: { q?: string; eventId?: string }) {
  let query = ctx.supabase
    .from("photos")
    .select("id, file_name, storage_path, captured_at, foco_radical_ref, created_at, size_bytes, events(id, name), incidents(count)")
    .eq("studio_id", ctx.studioId)
    .order("created_at", { ascending: false })
    .limit(120);
  if (opts.eventId && UUID_RE.test(opts.eventId)) query = query.eq("event_id", opts.eventId);
  const q = searchTerm(opts.q);
  if (q) query = query.or(`file_name.ilike.*${q}*,foco_radical_ref.ilike.*${q}*`);
  const { data, error } = await query;
  if (error) throw error;
  const urls = await signedUrls(ctx, "photos", (data ?? []).map((p) => p.storage_path));
  return (data ?? []).map((p) => ({
    ...p,
    url: urls.get(p.storage_path) ?? null,
    incidentCount: p.incidents?.[0]?.count ?? 0,
  }));
}

export async function getPhoto(ctx: AppContext, id: string) {
  const { data: photo } = await ctx.supabase
    .from("photos")
    .select("*, events(id, name)")
    .eq("studio_id", ctx.studioId)
    .eq("id", id)
    .maybeSingle();
  if (!photo) return null;
  const [{ data: incidents }, urls] = await Promise.all([
    ctx.supabase
      .from("incidents")
      .select("id, code, status, identified_at, people(id, full_name)")
      .eq("photo_id", id)
      .order("identified_at", { ascending: false }),
    signedUrls(ctx, "photos", [photo.storage_path]),
  ]);
  return { photo, incidents: incidents ?? [], url: urls.get(photo.storage_path) ?? null };
}

export async function photoOptions(ctx: AppContext) {
  const { data } = await ctx.supabase
    .from("photos")
    .select("id, file_name, foco_radical_ref, events(name)")
    .eq("studio_id", ctx.studioId)
    .order("created_at", { ascending: false })
    .limit(500);
  return (data ?? []).map((p) => ({
    value: p.id,
    label: [p.file_name, p.events?.name, p.foco_radical_ref].filter(Boolean).join(" · "),
  }));
}
