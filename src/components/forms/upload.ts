"use client";

import { createClient } from "@/lib/supabase/client";
import { requestUpload } from "@/actions/uploads";

/** Envia o arquivo direto ao Storage privado usando o ticket emitido pelo servidor. */
export async function uploadToStorage(bucket: "photos" | "evidence", file: File, incidentId?: string) {
  const ticket = await requestUpload({ bucket, mime: file.type, size: file.size, incidentId });
  if (!ticket.ok) throw new Error(ticket.error);
  const supabase = createClient();
  const { error } = await supabase.storage.from(bucket).uploadToSignedUrl(ticket.path, ticket.token, file, {
    contentType: file.type,
  });
  if (error) throw new Error("Falha no envio do arquivo. Verifique a conexão e tente novamente.");
  return ticket.path;
}
