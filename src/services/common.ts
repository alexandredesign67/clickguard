import "server-only";

/** Sanitiza termo de busca para filtros PostgREST (`or=` / `ilike`). */
export function searchTerm(q: string | undefined | null) {
  const clean = (q ?? "").replace(/[,()*%\\:"'.]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  return clean.length ? clean : null;
}

export function firstParam(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Ocorrência que conta para reincidência (mesma regra da view person_stats). */
export function countsAsConfirmed(i: { confirmed_at: string | null; status: string; closed_reason: string | null }) {
  return i.confirmed_at !== null && i.status !== "contestada" && i.closed_reason !== "improcedente";
}
