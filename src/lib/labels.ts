import type { Database } from "@/lib/database.types";

type E = Database["public"]["Enums"];
export type IncidentStatus = E["incident_status"];
export type PurchaseStatus = E["purchase_status"];
export type PersonStatus = E["person_status"];
export type EvidenceKind = E["evidence_kind"];
export type Platform = E["post_platform"];
export type ClosedReason = E["closed_reason"];

export type Tone = "neutral" | "info" | "warn" | "danger" | "success" | "accent";

export const INCIDENT_STATUS: Record<IncidentStatus, { label: string; tone: Tone; step: number }> = {
  nova: { label: "Nova ocorrência", tone: "neutral", step: 1 },
  em_verificacao: { label: "Em verificação", tone: "info", step: 2 },
  confirmada: { label: "Confirmada", tone: "danger", step: 3 },
  comunicacao_pendente: { label: "Comunicação pendente", tone: "warn", step: 4 },
  notificacao_enviada: { label: "Notificação enviada", tone: "accent", step: 5 },
  regularizada: { label: "Regularizada", tone: "success", step: 6 },
  contestada: { label: "Contestada", tone: "warn", step: 7 },
  encerrada: { label: "Encerrada", tone: "neutral", step: 8 },
};

export const INCIDENT_STATUS_ORDER = Object.keys(INCIDENT_STATUS) as IncidentStatus[];

/** Espelha public.incident_transition_allowed (o banco é quem decide). */
export const TRANSITIONS: Record<IncidentStatus, IncidentStatus[]> = {
  nova: ["em_verificacao", "encerrada"],
  em_verificacao: ["confirmada", "nova", "encerrada"],
  confirmada: ["comunicacao_pendente", "contestada", "encerrada"],
  comunicacao_pendente: ["notificacao_enviada", "confirmada", "contestada", "encerrada"],
  notificacao_enviada: ["regularizada", "contestada", "encerrada"],
  contestada: ["em_verificacao", "regularizada", "encerrada"],
  regularizada: ["encerrada"],
  encerrada: ["em_verificacao"],
};

export const NOTE_REQUIRED: IncidentStatus[] = ["confirmada", "contestada", "encerrada", "regularizada"];

export const PURCHASE_STATUS: Record<PurchaseStatus, { label: string; tone: Tone; hint: string }> = {
  nao_verificada: { label: "Não verificada", tone: "neutral", hint: "Ainda não conferido na Foco Radical" },
  nao_localizada: { label: "Aquisição não localizada", tone: "danger", hint: "Conferido: não há compra correspondente" },
  localizada: { label: "Aquisição localizada", tone: "success", hint: "Compra encontrada — ocorrência improcedente" },
  divergencia_cadastro: { label: "Possível divergência de cadastro", tone: "warn", hint: "Pode haver compra com outro nome/e-mail" },
};

export const PERSON_STATUS: Record<PersonStatus, { label: string; tone: Tone }> = {
  ativo: { label: "Ativo", tone: "info" },
  em_contestacao: { label: "Em contestação", tone: "warn" },
  regularizado: { label: "Regularizado", tone: "success" },
  arquivado: { label: "Arquivado", tone: "neutral" },
};

export const EVIDENCE_KIND: Record<EvidenceKind, string> = {
  captura_tela: "Captura de tela",
  url_publicacao: "URL da publicação",
  foto_original: "Fotografia original",
  foto_publicada: "Fotografia publicada",
  observacao: "Observação",
};

export const PLATFORM: Record<Platform, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  whatsapp: "WhatsApp",
  outro: "Outra",
};

export const CLOSED_REASON: Record<ClosedReason, string> = {
  regularizada: "Regularizada",
  improcedente: "Improcedente (compra localizada / engano)",
  sem_resposta: "Sem resposta",
  outro: "Outro motivo",
};

export function incidentCode(code: number) {
  return `OC-${String(code).padStart(4, "0")}`;
}
