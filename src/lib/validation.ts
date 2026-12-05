import { z } from "zod";
import { Constants } from "@/lib/database.types";

const E = Constants.public.Enums;

export type FormState = {
  ok?: boolean;
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
};

const trimmed = (max: number) => z.string().trim().max(max, `Máximo de ${max} caracteres`);
const optionalText = (max: number) => trimmed(max).default("");
const optionalNullable = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((v) => (v === undefined || (typeof v === "string" && v.trim() === "") ? null : v), schema.nullable());

const uuid = z.uuid("Identificador inválido");
const optionalUuid = optionalNullable(uuid);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida");
const httpUrl = z
  .string()
  .trim()
  .max(2000)
  .refine((v) => {
    try {
      const u = new URL(v);
      return u.protocol === "https:" || u.protocol === "http:";
    } catch {
      return false;
    }
  }, "Informe um link válido (https://…)");

export const instagramHandle = z
  .string()
  .trim()
  .transform((v) => {
    // aceita "@usuario", "usuario" ou "https://instagram.com/usuario"
    let h = v;
    const m = h.match(/instagram\.com\/([^/?#]+)/i);
    if (m) h = m[1]!;
    return h.replace(/^@/, "").toLowerCase();
  })
  .refine((v) => /^[a-z0-9._]{1,30}$/.test(v), "Usuário do Instagram inválido");

export const personSchema = z.object({
  full_name: trimmed(160).min(1, "Informe o nome"),
  email: optionalNullable(z.string().trim().toLowerCase().pipe(z.email("E-mail inválido")).pipe(z.string().max(254))),
  instagram_handle: optionalNullable(instagramHandle),
  notes: optionalText(4000),
  status: z.enum(E.person_status).default("ativo"),
});

export const eventSchema = z.object({
  name: trimmed(160).min(1, "Informe o nome do evento"),
  city: optionalText(120),
  event_date: optionalNullable(isoDate),
  venue: optionalText(160),
  description: optionalText(4000),
  photographer_name: optionalText(120),
});

export const incidentSchema = z.object({
  person_id: optionalUuid,
  event_id: optionalUuid,
  photo_id: optionalUuid,
  post_url: optionalNullable(httpUrl),
  platform: z.enum(E.post_platform).default("instagram"),
  identified_at: isoDate,
  published_at: optionalNullable(isoDate),
  purchase_status: z.enum(E.purchase_status).default("nao_verificada"),
  description: optionalText(4000),
});

export const statusChangeSchema = z.object({
  incident_id: uuid,
  to: z.enum(E.incident_status),
  note: optionalText(2000),
  closed_reason: optionalNullable(z.enum(E.closed_reason)),
});

export const evidenceTextSchema = z.object({
  incident_id: uuid,
  kind: z.enum(["url_publicacao", "observacao"]),
  url: optionalNullable(httpUrl),
  notes: optionalText(2000),
  collected_at: isoDate,
});

export const photoMetaSchema = z.object({
  event_id: optionalUuid,
  captured_at: optionalNullable(z.string().regex(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/, "Data inválida")),
  foco_radical_ref: optionalText(500),
});

export const studioSchema = z.object({
  name: trimmed(120).min(1, "Informe o nome"),
  signature: optionalText(500),
  reply_to_email: optionalNullable(z.string().trim().toLowerCase().pipe(z.email("E-mail inválido"))),
  purchase_url: optionalNullable(
    z.string().trim().refine((v) => v.startsWith("https://"), "Use um link https://"),
  ),
  retention_days: z.coerce.number().int().min(30).max(3650),
});

export const profileSchema = z.object({
  full_name: trimmed(120).min(1, "Informe seu nome"),
});

export function formValues(fd: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of fd.entries()) if (typeof v === "string" && !k.startsWith("$")) out[k] = v;
  return out;
}

export function parseForm<T extends z.ZodTypeAny>(
  schema: T,
  fd: FormData,
): { data: z.infer<T>; state?: undefined } | { data?: undefined; state: FormState } {
  const values = formValues(fd);
  const result = schema.safeParse(values);
  if (result.success) return { data: result.data };
  const fieldErrors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? "_");
    if (!fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return { state: { error: "Revise os campos destacados.", fieldErrors, values } };
}

/** Traduz erros do Postgres/PostgREST para mensagens úteis. */
export function dbError(error: { code?: string; message: string } | null, fallback = "Não foi possível salvar."): string {
  if (!error) return fallback;
  if (error.code === "23505") {
    if (error.message.includes("email")) return "Já existe uma pessoa com este e-mail.";
    if (error.message.includes("instagram")) return "Já existe uma pessoa com este Instagram.";
    if (error.message.includes("sha256")) return "Esta fotografia já está no acervo.";
    return "Registro duplicado.";
  }
  if (error.code === "23503") return "Este registro está vinculado a outros e não pode ser removido.";
  if (error.code === "42501") return "Você não tem permissão para esta ação.";
  // mensagens das nossas funções (P0001/22023) já são amigáveis
  if (error.code === "22023" || error.code === "P0001" || error.code === "P0002") return error.message;
  return fallback;
}
