import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";

/**
 * Leitura de captura de tela de perfil/publicação com o Claude (visão).
 *
 * Só extrai o que está VISÍVEL na imagem, publicado pela própria pessoa
 * (bio, botão de contato, legenda). Nunca deduz, completa ou "adivinha" e-mails.
 * A chave fica só no servidor (ANTHROPIC_API_KEY); a imagem vai para a API da
 * Anthropic apenas quando o usuário clica em "Ler perfil com IA".
 */

export const profileReadingSchema = z.object({
  legivel: z.boolean().describe("A imagem é uma captura de tela de rede social legível?"),
  instagram_handle: z.string().nullable().describe("Nome de usuário exibido, sem @. null se não aparecer."),
  nome_exibido: z.string().nullable().describe("Nome exibido no perfil. null se não aparecer."),
  email: z.string().nullable().describe("E-mail escrito na imagem, exatamente como aparece. null se não houver."),
  onde_email: z
    .enum(["bio", "botao_contato", "legenda", "comentario", "outro"])
    .nullable()
    .describe("Onde o e-mail aparece na imagem."),
  outros_contatos: z.array(z.string()).describe("Outros contatos visíveis (site, WhatsApp, link na bio). Vazio se nenhum."),
  observacao: z.string().describe("Uma frase curta em português sobre o que foi ou não encontrado."),
});

export type ProfileReading = z.infer<typeof profileReadingSchema>;

const SYSTEM = `Você lê capturas de tela de redes sociais (Instagram, Facebook, TikTok) para um fotógrafo esportivo que precisa notificar quem publicou uma foto dele sem comprar.

Regras:
- Extraia apenas o que está escrito e visível na imagem. Não invente, não complete e não deduza nada.
- E-mail: só informe se um endereço completo aparece na imagem (bio, botão de contato, legenda). Nunca monte um e-mail a partir do nome ou do usuário. Se estiver cortado ou ilegível, use null e explique na observação.
- instagram_handle: o nome de usuário exibido, sem o @.
- Se a imagem não for uma captura de rede social, marque legivel como false.`;

export function aiConfigured() {
  return !!process.env.ANTHROPIC_API_KEY;
}

export async function readProfileImage(image: { data: Uint8Array; mime: "image/jpeg" | "image/png" | "image/webp" }) {
  const client = new Anthropic(); // lê ANTHROPIC_API_KEY do ambiente
  const response = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 4000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: betaZodOutputFormat(profileReadingSchema) },
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: image.mime, data: Buffer.from(image.data).toString("base64") } },
          { type: "text", text: "Extraia os dados de contato visíveis nesta captura de tela." },
        ],
      },
    ],
  });
  if (response.stop_reason === "refusal") throw new Error("A IA não processou esta imagem.");
  if (!response.parsed_output) throw new Error("A IA não retornou um resultado válido.");
  return sanitize(response.parsed_output);
}

const EMAIL_RE = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/;

/** Segunda barreira: descarta qualquer e-mail malformado e normaliza o @usuario. */
export function sanitize(r: ProfileReading): ProfileReading {
  const email = r.email?.trim().toLowerCase() ?? null;
  const handle = r.instagram_handle?.trim().replace(/^@/, "").toLowerCase() ?? null;
  return {
    ...r,
    email: email && EMAIL_RE.test(email) && email.length <= 254 ? email : null,
    onde_email: email && EMAIL_RE.test(email) ? r.onde_email : null,
    instagram_handle: handle && /^[a-z0-9._]{1,30}$/.test(handle) ? handle : null,
    nome_exibido: r.nome_exibido?.trim().slice(0, 160) || null,
    outros_contatos: r.outros_contatos.slice(0, 5).map((c) => c.slice(0, 200)),
    observacao: r.observacao.slice(0, 500),
  };
}
