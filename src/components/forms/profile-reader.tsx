"use client";

import { useState, useTransition } from "react";
import { Sparkles } from "lucide-react";
import { applyProfileReading, readProfileFromEvidence } from "@/actions/ai";
import { Button } from "@/components/ui";
import type { ProfileReading } from "@/lib/ai";

const WHERE: Record<NonNullable<ProfileReading["onde_email"]>, string> = {
  bio: "na bio",
  botao_contato: "no botão de contato",
  legenda: "na legenda",
  comentario: "em um comentário",
  outro: "na imagem",
};

export function ProfileReader({ incidentId, evidenceId }: { incidentId: string; evidenceId: string }) {
  const [reading, setReading] = useState<ProfileReading | null>(null);
  const [msg, setMsg] = useState<{ error?: string; ok?: string }>({});
  const [pending, start] = useTransition();

  function read() {
    setMsg({});
    start(async () => {
      const r = await readProfileFromEvidence(evidenceId);
      if (r.ok) setReading(r.reading);
      else setMsg({ error: r.error });
    });
  }

  function apply() {
    if (!reading) return;
    start(async () => {
      const r = await applyProfileReading({
        incidentId,
        evidenceId,
        email: reading.email,
        instagram: reading.instagram_handle,
        name: reading.nome_exibido,
        source: reading.onde_email ? WHERE[reading.onde_email] : null,
      });
      if (r.ok) {
        setReading(null);
        setMsg({ ok: r.message });
      } else setMsg({ error: r.error });
    });
  }

  const hasData = !!reading && (!!reading.email || !!reading.instagram_handle);

  return (
    <div className="mt-2">
      {!reading ? (
        <Button type="button" variant="secondary" size="sm" onClick={read} disabled={pending}>
          <Sparkles className="size-3.5" aria-hidden="true" />
          {pending ? "Lendo a imagem…" : "Ler perfil com IA"}
        </Button>
      ) : (
        <div className="rounded-xl border border-line bg-surface-2 p-3 text-[13px]">
          <p className="mb-2 text-xs font-medium text-muted">A IA encontrou nesta imagem:</p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
            <dt className="text-muted">E-mail</dt>
            <dd className="break-all">
              {reading.email ? (
                <>
                  <b>{reading.email}</b>
                  {reading.onde_email ? <span className="text-muted"> ({WHERE[reading.onde_email]})</span> : null}
                </>
              ) : (
                <span className="text-muted">não aparece na imagem</span>
              )}
            </dd>
            <dt className="text-muted">Instagram</dt>
            <dd>{reading.instagram_handle ? `@${reading.instagram_handle}` : <span className="text-muted">—</span>}</dd>
            <dt className="text-muted">Nome</dt>
            <dd>{reading.nome_exibido ?? <span className="text-muted">—</span>}</dd>
            {reading.outros_contatos.length ? (
              <>
                <dt className="text-muted">Outros</dt>
                <dd className="break-all">{reading.outros_contatos.join(" · ")}</dd>
              </>
            ) : null}
          </dl>
          {reading.observacao ? <p className="mt-2 text-xs text-muted">{reading.observacao}</p> : null}
          <p className="mt-2 text-xs text-faint">Confira na imagem antes de salvar. A IA pode errar uma letra.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {hasData ? (
              <Button type="button" size="sm" onClick={apply} disabled={pending}>
                {pending ? "Salvando…" : "Salvar na pessoa"}
              </Button>
            ) : null}
            <Button type="button" size="sm" variant="secondary" onClick={() => setReading(null)} disabled={pending}>
              {hasData ? "Descartar" : "Fechar"}
            </Button>
          </div>
        </div>
      )}
      {msg.error ? <p className="mt-1.5 text-xs text-danger">{msg.error}</p> : null}
      {msg.ok ? <p className="mt-1.5 text-xs text-success">{msg.ok}</p> : null}
    </div>
  );
}
