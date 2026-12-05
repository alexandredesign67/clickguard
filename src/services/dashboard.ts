import "server-only";
import type { AppContext } from "@/lib/auth";
import { countsAsConfirmed } from "./common";

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export async function getDashboard(ctx: AppContext) {
  const [peopleRes, incidentsRes, notificationsRes, statsRes] = await Promise.all([
    ctx.supabase.from("people").select("id", { count: "exact", head: true }).eq("studio_id", ctx.studioId),
    ctx.supabase
      .from("incidents")
      .select("id, status, confirmed_at, closed_reason, identified_at, event_id, events(name)")
      .eq("studio_id", ctx.studioId)
      .limit(10000),
    ctx.supabase.from("notifications").select("status, incident_id").eq("studio_id", ctx.studioId).limit(10000),
    ctx.supabase.from("person_stats").select("confirmed_incidents").eq("studio_id", ctx.studioId),
  ]);

  const incidents = incidentsRes.data ?? [];
  const notifications = notificationsRes.data ?? [];

  const sent = notifications.filter((n) => ["enviada", "entregue", "respondida"].includes(n.status));
  const delivered = notifications.filter((n) => ["entregue", "respondida"].includes(n.status));
  const regularized = incidents.filter((i) => i.status === "regularizada" || i.closed_reason === "regularizada");

  // Taxa de regularização após comunicação: das ocorrências que já tiveram
  // comunicação (status "notificação enviada" em diante ou e-mail enviado),
  // quantas foram regularizadas.
  const communicatedIds = new Set(sent.map((n) => n.incident_id));
  for (const i of incidents) if (i.status === "notificacao_enviada" || i.status === "regularizada") communicatedIds.add(i.id);
  const communicated = incidents.filter((i) => communicatedIds.has(i.id));
  const regularizedAfter = communicated.filter((i) => i.status === "regularizada" || i.closed_reason === "regularizada");

  // Ocorrências por evento (top 8)
  const byEvent = new Map<string, { label: string; value: number; href?: string }>();
  for (const i of incidents) {
    const key = i.event_id ?? "none";
    const cur = byEvent.get(key) ?? {
      label: i.events?.name ?? "Sem evento",
      value: 0,
      href: i.event_id ? `/eventos/${i.event_id}` : undefined,
    };
    cur.value++;
    byEvent.set(key, cur);
  }
  const eventSeries = [...byEvent.values()].sort((a, b) => b.value - a.value).slice(0, 8);

  // Ocorrências por mês (últimos 12 meses, pela data de identificação)
  const now = new Date();
  const months: Array<{ key: string; label: string; value: number }> = [];
  for (let k = 11; k >= 0; k--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - k, 1));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    months.push({ key, label: `${MONTHS[d.getUTCMonth()]}${d.getUTCMonth() === 0 || k === 11 ? ` ${String(d.getUTCFullYear()).slice(2)}` : ""}`, value: 0 });
  }
  const monthIdx = new Map(months.map((m, i) => [m.key, i]));
  for (const i of incidents) {
    const idx = monthIdx.get(i.identified_at.slice(0, 7));
    if (idx !== undefined) months[idx]!.value++;
  }

  const stats = statsRes.data ?? [];
  return {
    people: peopleRes.count ?? 0,
    incidents: incidents.length,
    inReview: incidents.filter((i) => i.status === "nova" || i.status === "em_verificacao").length,
    confirmed: incidents.filter(countsAsConfirmed).length,
    pendingCommunication: incidents.filter((i) => i.status === "comunicacao_pendente").length,
    notificationsSent: sent.length,
    notificationsDelivered: delivered.length,
    regularized: regularized.length,
    repeatOffenders: stats.filter((s) => (s.confirmed_incidents ?? 0) >= 2).length,
    regularizationRate: communicated.length ? regularizedAfter.length / communicated.length : null,
    communicatedCount: communicated.length,
    eventSeries,
    monthSeries: months,
  };
}
