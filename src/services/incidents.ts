import "server-only";
import type { AppContext } from "@/lib/auth";
import { INCIDENT_STATUS_ORDER, type IncidentStatus } from "@/lib/labels";
import { countsAsConfirmed, searchTerm, UUID_RE } from "./common";
import { signedUrls } from "./photos";

export async function listIncidents(ctx: AppContext, opts: { status?: string; q?: string; eventId?: string }) {
  let query = ctx.supabase
    .from("incidents")
    .select(
      "id, code, status, purchase_status, identified_at, platform, post_url, people(id, full_name, instagram_handle), events(id, name), photos(id, file_name)",
    )
    .eq("studio_id", ctx.studioId)
    .order("identified_at", { ascending: false })
    .order("code", { ascending: false })
    .limit(200);

  if (opts.status === "abertas") {
    query = query.in("status", ["nova", "em_verificacao", "confirmada", "comunicacao_pendente", "notificacao_enviada", "contestada"]);
  } else if (opts.status && (INCIDENT_STATUS_ORDER as string[]).includes(opts.status)) {
    query = query.eq("status", opts.status as IncidentStatus);
  }
  if (opts.eventId && UUID_RE.test(opts.eventId)) query = query.eq("event_id", opts.eventId);

  const q = searchTerm(opts.q);
  if (q) {
    // Busca por código (OC-0012), descrição ou link; e por pessoa (nome/@/e-mail)
    const codeMatch = q.match(/^(?:oc-?)?(\d{1,9})$/i);
    const { data: people } = await ctx.supabase
      .from("people")
      .select("id")
      .eq("studio_id", ctx.studioId)
      .or(`full_name.ilike.*${q}*,email.ilike.*${q}*,instagram_handle.ilike.*${q.replace(/^@/, "")}*`)
      .limit(50);
    const ors = [`description.ilike.*${q}*`, `post_url.ilike.*${q}*`];
    if (codeMatch) ors.push(`code.eq.${Number(codeMatch[1])}`);
    if (people?.length) ors.push(`person_id.in.(${people.map((p) => p.id).join(",")})`);
    query = query.or(ors.join(","));
  }

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function statusCounts(ctx: AppContext) {
  const { data } = await ctx.supabase.from("incidents").select("status").eq("studio_id", ctx.studioId);
  const counts = Object.fromEntries(INCIDENT_STATUS_ORDER.map((s) => [s, 0])) as Record<IncidentStatus, number>;
  for (const r of data ?? []) counts[r.status]++;
  return counts;
}

export async function getIncident(ctx: AppContext, id: string) {
  const { data: incident } = await ctx.supabase
    .from("incidents")
    .select(
      "*, people(id, full_name, email, instagram_handle, status), events(id, name, event_date, city), photos(id, file_name, storage_path, foco_radical_ref, sha256)",
    )
    .eq("studio_id", ctx.studioId)
    .eq("id", id)
    .maybeSingle();
  if (!incident) return null;

  const [{ data: evidence }, { data: history }, { data: notifications }, priorRes] = await Promise.all([
    ctx.supabase
      .from("evidence")
      .select("*")
      .eq("incident_id", id)
      .order("created_at", { ascending: true }),
    ctx.supabase
      .from("incident_status_history")
      .select("*")
      .eq("incident_id", id)
      .order("changed_at", { ascending: true }),
    ctx.supabase
      .from("notifications")
      .select("id, subject, status, sent_at, created_at")
      .eq("incident_id", id)
      .order("created_at", { ascending: false }),
    incident.person_id
      ? ctx.supabase
          .from("incidents")
          .select("id, code, status, identified_at, confirmed_at, closed_reason")
          .eq("person_id", incident.person_id)
          .neq("id", id)
          .order("identified_at", { ascending: false })
      : Promise.resolve({ data: [] as never[] }),
  ]);

  const evidencePaths = (evidence ?? []).map((e) => e.storage_path).filter((p): p is string => !!p);
  const [evidenceUrls, photoUrls] = await Promise.all([
    signedUrls(ctx, "evidence", evidencePaths),
    incident.photos ? signedUrls(ctx, "photos", [incident.photos.storage_path]) : Promise.resolve(new Map<string, string>()),
  ]);

  const prior = priorRes.data ?? [];
  return {
    incident,
    evidence: (evidence ?? []).map((e) => ({ ...e, url_signed: e.storage_path ? evidenceUrls.get(e.storage_path) ?? null : null })),
    history: history ?? [],
    notifications: notifications ?? [],
    prior,
    priorConfirmed: prior.filter(countsAsConfirmed).length,
    photoUrl: incident.photos ? photoUrls.get(incident.photos.storage_path) ?? null : null,
  };
}
