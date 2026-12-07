"use client";

import { useMemo, useState } from "react";
import { AtSign, Check, Copy, Mail, MessageCircle } from "lucide-react";
import { Button, cn } from "@/components/ui";
import {
  DEADLINES,
  MESSAGE_KINDS,
  generateMessage,
  type Channel,
  type Deadline,
  type MessageInput,
  type MessageKind,
} from "@/lib/messages";

export function MessageGenerator({
  input,
  defaultKind,
  instagram,
  email,
}: {
  input: Omit<MessageInput, "deadline">;
  defaultKind: MessageKind;
  instagram?: string | null;
  email?: string | null;
}) {
  const [kind, setKind] = useState<MessageKind>(defaultKind);
  const [channel, setChannel] = useState<Channel>(email ? "email" : "direct");
  const [deadline, setDeadline] = useState<Deadline>("3 dias");
  const generated = useMemo(() => generateMessage(kind, channel, { ...input, deadline }), [kind, channel, deadline, input]);
  // Edições manuais valem só para a combinação atual; trocar tipo, canal ou prazo gera de novo.
  const key = `${kind}|${channel}|${deadline}`;
  const [edits, setEdits] = useState<{ key: string; subject: string; body: string } | null>(null);
  const current = edits?.key === key ? edits : { key, subject: generated.subject ?? "", body: generated.body };
  const { subject, body } = current;
  const setSubject = (v: string) => setEdits({ ...current, subject: v });
  const setBody = (v: string) => setEdits({ ...current, body: v });
  const [copied, setCopied] = useState<"" | "body" | "subject">("");

  async function copy(text: string, what: "body" | "subject") {
    await navigator.clipboard.writeText(text);
    setCopied(what);
    setTimeout(() => setCopied(""), 2000);
  }

  const mailto = email
    ? `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 md:grid-cols-[1fr_auto]">
        <fieldset>
          <legend className="mb-1.5 text-[13px] font-medium text-fg/90">Tipo de mensagem</legend>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(MESSAGE_KINDS) as MessageKind[]).map((k) => (
              <Chip key={k} active={kind === k} onClick={() => setKind(k)} title={MESSAGE_KINDS[k].hint}>
                {MESSAGE_KINDS[k].label}
              </Chip>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-1.5 text-[13px] font-medium text-fg/90">Prazo</legend>
          <div className="flex gap-2">
            {DEADLINES.map((d) => (
              <Chip key={d} active={deadline === d} onClick={() => setDeadline(d)}>
                {d}
              </Chip>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="flex gap-1 rounded-xl border border-line bg-surface-2 p-1 text-[13px]" role="tablist" aria-label="Canal">
        {(
          [
            ["direct", "Direct do Instagram", MessageCircle],
            ["email", "E-mail", Mail],
          ] as const
        ).map(([c, label, Icon]) => (
          <button
            key={c}
            type="button"
            role="tab"
            aria-selected={channel === c}
            onClick={() => setChannel(c)}
            className={cn(
              "flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 transition-colors",
              channel === c ? "bg-surface text-fg shadow-sm" : "text-muted hover:text-fg",
            )}
          >
            <Icon className="size-4" aria-hidden="true" /> {label}
          </button>
        ))}
      </div>

      {channel === "email" ? (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="msg-subject" className="text-[13px] font-medium text-fg/90">
            Assunto
          </label>
          <div className="flex gap-2">
            <input
              id="msg-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="h-10 min-w-0 flex-1 rounded-xl border border-line bg-surface-2 px-3 text-sm outline-none focus:border-accent/60"
            />
            <Button type="button" variant="secondary" onClick={() => copy(subject, "subject")}>
              {copied === "subject" ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
              <span className="sr-only md:not-sr-only">{copied === "subject" ? "Copiado" : "Copiar"}</span>
            </Button>
          </div>
        </div>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="msg-body" className="text-[13px] font-medium text-fg/90">
          Mensagem <span className="font-normal text-faint">(pode editar antes de copiar)</span>
        </label>
        <textarea
          id="msg-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={channel === "direct" ? 14 : 20}
          className="w-full rounded-xl border border-line bg-surface-2 px-3 py-2.5 text-sm leading-relaxed outline-none focus:border-accent/60"
        />
      </div>

      <div className="flex flex-col gap-2 md:flex-row md:flex-wrap">
        <Button type="button" onClick={() => copy(body, "body")} className="md:min-w-48">
          {copied === "body" ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
          {copied === "body" ? "Mensagem copiada" : "Copiar mensagem"}
        </Button>
        {channel === "direct" && instagram ? (
          <a
            href={`https://www.instagram.com/${encodeURIComponent(instagram)}/`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-line px-4 text-sm text-fg hover:bg-surface-2"
          >
            <AtSign className="size-4" aria-hidden="true" /> Abrir perfil @{instagram}
          </a>
        ) : null}
        {channel === "email" && mailto ? (
          <a
            href={mailto}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-line px-4 text-sm text-fg hover:bg-surface-2"
          >
            <Mail className="size-4" aria-hidden="true" /> Abrir no app de e-mail
          </a>
        ) : null}
      </div>

      {channel === "email" && !email ? (
        <p className="text-xs text-warn">
          Esta pessoa ainda não tem e-mail no cadastro. Anexe um print do perfil dela e use “Ler perfil com IA” nas evidências, ou envie pelo Direct.
        </p>
      ) : null}
      <p className="text-xs text-muted">
        Depois de enviar, mova o status para “Notificação enviada” e anexe o print da mensagem enviada como evidência.
      </p>
    </div>
  );
}

function Chip({
  active,
  onClick,
  title,
  children,
}: {
  active: boolean;
  onClick: () => void;
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-pressed={active}
      className={cn(
        "rounded-xl border px-3 py-1.5 text-[13px] transition-colors",
        active ? "border-accent/50 bg-accent/10 text-accent" : "border-line bg-surface-2 text-muted hover:text-fg",
      )}
    >
      {children}
    </button>
  );
}
