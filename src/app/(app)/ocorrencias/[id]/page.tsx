/* eslint-disable @next/next/no-img-element -- imagens privadas via URL assinada temporária */
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Check, ExternalLink, FileText, X } from "lucide-react";
import type { Metadata } from "next";
import { Badge, Card, CardHeader, DataList, EmptyState, Notice, PageHeader, PageSkeleton, cn } from "@/components/ui";
import { IncidentForm } from "@/components/forms/incident-form";
import { StatusChanger } from "@/components/forms/status-changer";
import { EvidencePanel } from "@/components/forms/evidence-forms";
import { ProfileReader } from "@/components/forms/profile-reader";
import { MessageGenerator } from "@/components/message-generator";
import { aiConfigured } from "@/lib/ai";
import { suggestKind } from "@/lib/messages";
import { updateIncident } from "@/actions/incidents";
import { getContext } from "@/lib/auth";
import { todayISO } from "@/lib/dates";
import { fmtBytes, fmtDate, fmtDateTime } from "@/lib/format";
import {
  CLOSED_REASON,
  EVIDENCE_KIND,
  INCIDENT_STATUS,
  PLATFORM,
  PURCHASE_STATUS,
  TRANSITIONS,
  incidentCode,
} from "@/lib/labels";
import { UUID_RE } from "@/services/common";
import { eventOptions } from "@/services/events";
import { getIncident } from "@/services/incidents";
import { peopleOptions } from "@/services/people";
import { photoOptions } from "@/services/photos";

export const metadata: Metadata = { title: "Ocorrência" };

export default function IncidentPage({ params }: PageProps<"/ocorrencias/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Incident params={params} />
    </Suspense>
  );
}

async function Incident({ params }: { params: PageProps<"/ocorrencias/[id]">["params"] }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  const ctx = await getContext();
  const data = await getIncident(ctx, id);
  if (!data) notFound();
  const { incident: inc, evidence, history, notifications, prior, priorConfirmed, photoUrl } = data;
  const [people, events, photos, { data: studio }] = await Promise.all([
    peopleOptions(ctx),
    eventOptions(ctx),
    photoOptions(ctx),
    ctx.supabase.from("studios").select("name, signature, purchase_url").eq("id", ctx.studioId).single(),
  ]);
  const st = INCIDENT_STATUS[inc.status];
  const aiEnabled = aiConfigured();
  const canNotify = ["confirmada", "comunicacao_pendente", "notificacao_enviada", "contestada", "regularizada"].includes(inc.status);
  const focoRef = inc.photos?.foco_radical_ref ?? null;
  const lastNotice = history.filter((h) => h.to_status === "notificacao_enviada").at(-1);

  const checklist = [
    { ok: !!inc.person_id, label: "Pessoa identificada" },
    { ok: !!inc.photo_id, label: "Fotografia original associada" },
    { ok: inc.purchase_status === "nao_localizada", label: "Aquisição não localizada na Foco Radical" },
    { ok: evidence.length > 0, label: "Ao menos uma evidência anexada" },
  ];
  const showChecklist = inc.status === "nova" || inc.status === "em_verificacao";

  return (
    <>
      <PageHeader
        back={{ href: "/ocorrencias", label: "Ocorrências" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            <span className="tabular font-mono">{incidentCode(inc.code)}</span>
            <Badge tone={st.tone}>{st.label}</Badge>
          </span>
        }
        subtitle={
          <>
            {inc.people?.full_name ?? "Pessoa não identificada"} · {inc.events?.name ?? "Sem evento"} · identificada em{" "}
            {fmtDate(inc.identified_at)}
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="flex min-w-0 flex-col gap-4">
          {/* Comparativo */}
          <Card>
            <CardHeader title="Comparativo" subtitle="Fotografia original × material coletado" />
            <div className="grid grid-cols-2 gap-3 p-4 md:p-5">
              <Figure label="Original (acervo)" url={photoUrl} sub={inc.photos?.file_name} href={inc.photos ? `/fotografias/${inc.photos.id}` : undefined} />
              {(() => {
                const pub = evidence.find((e) => (e.kind === "captura_tela" || e.kind === "foto_publicada") && e.url_signed && e.mime_type?.startsWith("image/"));
                return <Figure label="Publicação (evidência)" url={pub?.url_signed ?? null} sub={pub ? EVIDENCE_KIND[pub.kind] : undefined} />;
              })()}
            </div>
            {inc.post_url ? (
              <div className="border-t border-line px-4 py-3 md:px-5">
                <a href={inc.post_url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1.5 text-sm break-all text-accent hover:underline">
                  <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" /> {inc.post_url}
                </a>
              </div>
            ) : null}
          </Card>

          {/* Evidências */}
          <Card>
            <CardHeader title="Evidências" subtitle={`${evidence.length} registrada(s) · data e responsável registrados automaticamente`} />
            {evidence.length ? (
              <ul className="divide-y divide-line">
                {evidence.map((e) => (
                  <li key={e.id} className="flex gap-3 px-4 py-3 md:px-5">
                    <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-surface-2">
                      {e.url_signed && e.mime_type?.startsWith("image/") ? (
                        <a href={e.url_signed} target="_blank" rel="noopener noreferrer">
                          <img src={e.url_signed} alt={EVIDENCE_KIND[e.kind]} className="size-14 object-cover" />
                        </a>
                      ) : e.storage_path ? (
                        <FileText className="size-5 text-muted" aria-hidden="true" />
                      ) : e.url ? (
                        <ExternalLink className="size-5 text-muted" aria-hidden="true" />
                      ) : (
                        <FileText className="size-5 text-muted" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="font-medium">{EVIDENCE_KIND[e.kind]}</p>
                      {e.url ? (
                        <a href={e.url} target="_blank" rel="noopener noreferrer nofollow" className="block truncate text-xs text-accent hover:underline">
                          {e.url}
                        </a>
                      ) : null}
                      {e.storage_path && e.url_signed ? (
                        <a href={e.url_signed} target="_blank" rel="noopener noreferrer" className="block truncate text-xs text-accent hover:underline">
                          {e.file_name} · {fmtBytes(e.size_bytes)}
                        </a>
                      ) : null}
                      {e.notes ? <p className="mt-0.5 text-xs whitespace-pre-line text-muted">{e.notes}</p> : null}
                      <p className="mt-1 text-[11px] text-faint">
                        Coletada em {fmtDate(e.collected_at)} · registrada {fmtDateTime(e.created_at)}
                        {e.sha256 ? <span className="font-mono"> · sha256 {e.sha256.slice(0, 12)}…</span> : null}
                      </p>
                      {aiEnabled && e.storage_path && e.mime_type?.startsWith("image/") ? (
                        <ProfileReader incidentId={inc.id} evidenceId={e.id} />
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="Nenhuma evidência" description="Anexe a captura de tela da publicação e o link." />
            )}
            <div className="border-t border-line p-4 md:p-5">
              <EvidencePanel incidentId={inc.id} today={todayISO()} />
            </div>
          </Card>

          {/* Mensagem para a pessoa */}
          <Card>
            <CardHeader
              title="Mensagem para a pessoa"
              subtitle={canNotify ? "Gerada com os dados desta ocorrência. Copie e envie pelo Direct ou por e-mail." : undefined}
            />
            <div className="p-4 md:p-5">
              {canNotify ? (
                <MessageGenerator
                  defaultKind={suggestKind(inc.status, priorConfirmed)}
                  instagram={inc.people?.instagram_handle}
                  email={inc.people?.email}
                  input={{
                    personName: inc.people?.full_name.startsWith("@") ? null : inc.people?.full_name,
                    platform: PLATFORM[inc.platform],
                    postUrl: inc.post_url,
                    eventName: inc.events?.name,
                    eventDate: inc.events?.event_date ? fmtDate(inc.events.event_date) : null,
                    studioName: studio?.name ?? ctx.studioName,
                    signature: studio?.signature ?? ctx.studioName,
                    purchaseUrl: focoRef && /^https?:\/\//i.test(focoRef) ? focoRef : (studio?.purchase_url ?? null),
                    previousNoticeDate: lastNotice ? fmtDate(lastNotice.changed_at) : null,
                  }}
                />
              ) : (
                <p className="text-sm text-muted">
                  Disponível depois que a ocorrência for <b>confirmada</b>. Antes disso, ainda não há certeza de que a foto foi usada sem compra.
                </p>
              )}
            </div>
          </Card>

          {/* Linha do tempo */}
          <Card>
            <CardHeader title="Histórico" subtitle="Mudanças de status com responsável e justificativa" />
            <ol className="relative px-4 py-4 md:px-5">
              {history.map((h, idx) => (
                <li key={h.id} className="relative flex gap-3 pb-5 last:pb-0">
                  {idx < history.length - 1 ? <span className="absolute top-3 bottom-0 left-[5px] w-px bg-line" aria-hidden="true" /> : null}
                  <span
                    className={cn("relative mt-1.5 size-[11px] shrink-0 rounded-full border-2 border-bg", idx === history.length - 1 ? "bg-accent" : "bg-line-strong")}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 text-sm">
                    <p>
                      {h.from_status ? (
                        <>
                          <span className="text-muted">{INCIDENT_STATUS[h.from_status].label}</span> →{" "}
                        </>
                      ) : null}
                      <span className="font-medium">{INCIDENT_STATUS[h.to_status].label}</span>
                    </p>
                    {h.note ? <p className="mt-0.5 text-xs whitespace-pre-line text-muted">{h.note}</p> : null}
                    <p className="mt-0.5 text-[11px] text-faint">
                      {fmtDateTime(h.changed_at)}
                      {h.changed_by === ctx.userId ? " · você" : ""}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        {/* Coluna lateral */}
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader title="Status" />
            <div className="flex flex-col gap-4 p-4 md:p-5">
              {showChecklist ? (
                <div>
                  <p className="mb-2 text-xs text-muted">Requisitos para confirmar:</p>
                  <ul className="flex flex-col gap-1.5">
                    {checklist.map((c) => (
                      <li key={c.label} className="flex items-center gap-2 text-[13px]">
                        {c.ok ? (
                          <Check className="size-4 text-success" aria-label="Atendido" />
                        ) : (
                          <X className="size-4 text-faint" aria-label="Pendente" />
                        )}
                        <span className={c.ok ? "text-fg" : "text-muted"}>{c.label}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {inc.status === "comunicacao_pendente" ? (
                <Notice tone="warn">
                  O envio de e-mails pelo sistema chega na Etapa 2. Se você enviou a comunicação por conta própria,
                  registre aqui como “Notificação enviada”.
                </Notice>
              ) : null}
              {inc.status === "encerrada" && inc.closed_reason ? (
                <p className="text-sm text-muted">Motivo: {CLOSED_REASON[inc.closed_reason]}</p>
              ) : null}
              <StatusChanger incidentId={inc.id} current={inc.status} allowed={TRANSITIONS[inc.status]} />
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Pessoa"
              action={inc.people ? <Link href={`/pessoas/${inc.people.id}`} className="text-xs text-accent hover:underline">Ver histórico</Link> : null}
            />
            {inc.people ? (
              <>
                <DataList
                  items={[
                    { label: "Nome", value: inc.people.full_name },
                    { label: "Instagram", value: inc.people.instagram_handle ? `@${inc.people.instagram_handle}` : "—" },
                    { label: "E-mail", value: inc.people.email ?? "—" },
                    { label: "Outras ocorrências", value: prior.length },
                  ]}
                />
                {priorConfirmed > 0 ? (
                  <div className="border-t border-line p-4 md:p-5">
                    <Notice tone="warn">
                      {priorConfirmed} ocorrência(s) anterior(es) confirmada(s) para esta pessoa.
                      {inc.confirmed_at ? " Esta ocorrência caracteriza reincidência." : " Reincidência só se caracteriza se esta também for confirmada."}
                    </Notice>
                  </div>
                ) : null}
              </>
            ) : (
              <p className="p-4 text-sm text-muted md:p-5">Ainda não associada. Use “Editar dados” abaixo.</p>
            )}
          </Card>

          <Card>
            <CardHeader title="Dados" />
            <DataList
              items={[
                { label: "Rede", value: PLATFORM[inc.platform] },
                { label: "Publicada em", value: fmtDate(inc.published_at) },
                { label: "Identificada em", value: fmtDate(inc.identified_at) },
                { label: "Aquisição", value: <Badge tone={PURCHASE_STATUS[inc.purchase_status].tone}>{PURCHASE_STATUS[inc.purchase_status].label}</Badge> },
                { label: "Evento", value: inc.events ? <Link className="hover:underline" href={`/eventos/${inc.events.id}`}>{inc.events.name}</Link> : "—" },
                { label: "Ref. Foco Radical", value: inc.photos?.foco_radical_ref || "—" },
                { label: "Confirmada em", value: fmtDateTime(inc.confirmed_at) },
                { label: "Notificações", value: notifications.length },
              ]}
            />
            {inc.description ? <p className="border-t border-line px-4 py-3 text-sm whitespace-pre-line text-muted md:px-5">{inc.description}</p> : null}
          </Card>
        </div>
      </div>

      <details className="group mt-4 rounded-2xl border border-line bg-surface">
        <summary className="cursor-pointer list-none px-4 py-3.5 text-sm font-semibold md:px-5">
          Editar dados da ocorrência <span className="ml-1 text-muted group-open:hidden">+</span>
        </summary>
        <div className="border-t border-line p-4 md:p-6">
          <IncidentForm
            action={updateIncident}
            submitLabel="Salvar alterações"
            people={people}
            events={events}
            photos={photos}
            defaults={{
              id: inc.id,
              person_id: inc.person_id,
              event_id: inc.event_id,
              photo_id: inc.photo_id,
              post_url: inc.post_url,
              platform: inc.platform,
              identified_at: inc.identified_at,
              published_at: inc.published_at,
              purchase_status: inc.purchase_status,
              description: inc.description,
            }}
          />
        </div>
      </details>
    </>
  );
}

function Figure({ label, url, sub, href }: { label: string; url: string | null; sub?: string | null; href?: string }) {
  const img = url ? (
    <img src={url} alt={label} className="aspect-[4/5] w-full rounded-xl border border-line bg-surface-2 object-cover" />
  ) : (
    <div className="viewfinder flex aspect-[4/5] w-full items-center justify-center rounded-xl bg-surface-2 p-4 text-center text-xs text-faint">
      Não anexada
    </div>
  );
  return (
    <figure className="min-w-0">
      {href && url ? <Link href={href}>{img}</Link> : img}
      <figcaption className="mt-2 text-xs">
        <span className="text-fg/90">{label}</span>
        {sub ? <span className="block truncate text-faint">{sub}</span> : null}
      </figcaption>
    </figure>
  );
}
