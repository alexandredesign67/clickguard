/**
 * Gerador de mensagens de notificação (copiar e colar).
 *
 * Tom: humano, direto e firme. As consequências citadas são reais e estão ao
 * alcance do fotógrafo (Lei 9.610/98, denúncia ao Instagram, medidas legais);
 * nada de multas inventadas, prazos judiciais ou ameaças pessoais. Toda mensagem
 * oferece a saída honesta ("se você já comprou, me mande o comprovante").
 */

export type MessageKind = "primeira" | "reincidencia" | "ultimo_aviso" | "regularizacao";
export type Channel = "direct" | "email";
export type Deadline = "48 horas" | "3 dias" | "7 dias";

export const MESSAGE_KINDS: Record<MessageKind, { label: string; hint: string }> = {
  primeira: { label: "Primeira notificação", hint: "Primeiro contato com a pessoa" },
  reincidencia: { label: "Reincidência", hint: "A pessoa já teve outra ocorrência confirmada" },
  ultimo_aviso: { label: "Último aviso", hint: "Já notificou e não teve resposta" },
  regularizacao: { label: "Como comprar", hint: "A pessoa respondeu e quer regularizar" },
};

export const DEADLINES: Deadline[] = ["48 horas", "3 dias", "7 dias"];

export type MessageInput = {
  personName?: string | null;
  platform: string; // "Instagram", "Facebook"…
  postUrl?: string | null;
  eventName?: string | null;
  eventDate?: string | null; // já formatada (dd/mm/aaaa)
  studioName: string;
  signature: string;
  purchaseUrl?: string | null;
  previousNoticeDate?: string | null; // dd/mm/aaaa
  deadline: Deadline;
};

export type GeneratedMessage = { subject?: string; body: string };

function firstName(name?: string | null) {
  const n = (name ?? "").trim().split(/\s+/)[0];
  return n ? n.charAt(0).toUpperCase() + n.slice(1) : "";
}

function eventRef(i: MessageInput) {
  if (!i.eventName) return "do evento";
  return `do ${i.eventName}${i.eventDate ? ` (${i.eventDate})` : ""}`;
}

function eventRefShort(i: MessageInput) {
  return i.eventName ? `do ${i.eventName}` : "do evento";
}

/** Remove linhas vazias repetidas que sobram quando um dado opcional falta. */
function tidy(text: string) {
  return text.replace(/\n{3,}/g, "\n\n").trim();
}

export function generateMessage(kind: MessageKind, channel: Channel, i: MessageInput): GeneratedMessage {
  const nome = firstName(i.personName);
  const oi = channel === "direct" ? (nome ? `Oi, ${nome}!` : "Oi!") : nome ? `Olá, ${nome}.` : "Olá.";
  const post = i.postUrl ? (channel === "direct" ? ` (${i.postUrl})` : `\n${i.postUrl}\n`) : "";
  const buy = i.purchaseUrl
    ? channel === "direct"
      ? `comprar a foto original pelo link ${i.purchaseUrl}`
      : `adquirir a foto original neste link: ${i.purchaseUrl}`
    : "comprar a foto original na galeria do evento";
  const rede = i.platform;
  const sign = i.signature.trim() || i.studioName;
  const lei = "Lei de Direitos Autorais (Lei 9.610/98)";

  if (channel === "direct") {
    switch (kind) {
      case "primeira":
        return {
          body: tidy(`${oi} Aqui é ${i.studioName}, fiz as fotos ${eventRef(i)}.

Vi que você publicou uma foto minha desse evento${post}, mas não encontrei a compra dela nas minhas vendas.

As fotos da galeria são só para visualização: elas são protegidas pela ${lei} e só podem ser publicadas depois da compra. Print ou recorte da marca d'água também conta como uso sem autorização.

Já deixei a publicação registrada (link, print e data), mas quero resolver isso direto com você, de forma simples: é só ${buy} ou tirar o post do ar.

Consegue resolver em até ${i.deadline}? Se eu não tiver retorno nesse prazo, vou pedir a remoção ao ${rede} e seguir com as medidas cabíveis para proteger meu trabalho.

Se você já comprou (às vezes sai com outro nome ou e-mail), me manda o comprovante que eu confiro na hora. 🙏

${sign}`),
        };
      case "reincidencia":
        return {
          body: tidy(`${oi} Aqui é ${i.studioName}, fiz as fotos ${eventRef(i)}.

Encontrei mais uma publicação sua com uma foto minha sem a compra${post}. Não é a primeira vez: já houve outro caso registrado com você antes${i.previousNoticeDate ? `, em ${i.previousNoticeDate}` : ""}.

As fotos são protegidas pela ${lei}. Essa publicação também já está registrada (link, print e data), junto com o histórico anterior.

Para resolver, é só ${buy} ou remover o post, em até ${i.deadline}. Por ser reincidência, se não houver regularização nesse prazo vou pedir a remoção ao ${rede} e tomar as medidas legais cabíveis.

Se houver algum engano e você tiver comprado, me envie o comprovante que eu verifico.

${sign}`),
        };
      case "ultimo_aviso":
        return {
          body: tidy(`${oi} Aqui é ${i.studioName} de novo.

Te escrevi${i.previousNoticeDate ? ` em ${i.previousNoticeDate}` : " há alguns dias"} sobre a foto ${eventRefShort(i)} publicada sem a compra${post}, e ainda não tive resposta. A publicação continua no ar.

Este é o último aviso antes de eu pedir a remoção ao ${rede} e seguir com as medidas cabíveis com base na ${lei}.

Ainda dá para resolver de forma simples: ${buy} ou remover o post em até ${i.deadline}.

${sign}`),
        };
      case "regularizacao":
        return {
          body: tidy(`${oi} Obrigado pelo retorno, fico feliz que a gente vai resolver.

Para regularizar, é só ${buy}. A original vem em alta resolução e sem marca d'água, bem melhor para postar. 😉

Depois da compra, pode manter a publicação normalmente. Qualquer dúvida para achar a sua foto, me chama aqui.

${sign}`),
        };
    }
  }

  // E-mail
  switch (kind) {
    case "primeira":
      return {
        subject: `Uso não autorizado de fotografia ${eventRefShort(i)} | ${i.studioName}`,
        body: tidy(`${oi}

Aqui é ${i.studioName}, responsável pela cobertura fotográfica ${eventRef(i)}. Encontrei uma publicação sua no ${rede} com uma fotografia feita por mim nesse evento:
${post}
Conferi as vendas e não localizei a compra dessa foto.

As imagens exibidas na galeria são apenas para visualização e são protegidas pela ${lei}. Publicá-las sem a compra, inclusive por print ou com a marca d'água recortada, é uso não autorizado.

A publicação já está registrada (link, captura de tela e data). Ainda assim, prefiro resolver diretamente com você, de forma simples. Você pode:

• ${buy}; ou
• remover a publicação.

Peço que regularize em até ${i.deadline}. Sem retorno nesse prazo, vou solicitar a remoção ao ${rede} e avaliar as medidas cabíveis para proteger meu trabalho.

Se você já comprou a foto (às vezes a compra fica em outro nome ou e-mail), basta responder a este e-mail com o comprovante, que eu verifico e encerro o caso.

${sign}`),
      };
    case "reincidencia":
      return {
        subject: `Nova utilização de fotografia sem autorização | ${i.studioName}`,
        body: tidy(`${oi}

Aqui é ${i.studioName}. Identifiquei uma nova publicação sua no ${rede} com fotografia minha ${eventRef(i)}, novamente sem a compra correspondente:
${post}
Esta não é a primeira ocorrência: já houve outro caso registrado com você${i.previousNoticeDate ? ` em ${i.previousNoticeDate}` : ""}. As duas publicações estão documentadas (link, captura de tela e data).

As fotografias são protegidas pela ${lei}. Peço que, em até ${i.deadline}:

• ${buy}; ou
• remova a publicação.

Considerando a reincidência, se a situação não for regularizada nesse prazo, vou solicitar a remoção ao ${rede} e tomar as medidas legais cabíveis.

Se houver algum equívoco e a compra tiver sido feita, responda com o comprovante para que eu possa verificar.

${sign}`),
      };
    case "ultimo_aviso":
      return {
        subject: `Último aviso: fotografia publicada sem autorização | ${i.studioName}`,
        body: tidy(`${oi}

Entrei em contato${i.previousNoticeDate ? ` em ${i.previousNoticeDate}` : " anteriormente"} sobre a fotografia ${eventRefShort(i)} publicada no ${rede} sem a compra correspondente e não recebi resposta. A publicação continua disponível:
${post}
Este é o último aviso antes de eu solicitar a remoção ao ${rede} e seguir com as medidas cabíveis com base na ${lei}.

Ainda é possível resolver de forma simples, em até ${i.deadline}:

• ${buy}; ou
• remover a publicação.

${sign}`),
      };
    case "regularizacao":
      return {
        subject: `Como adquirir sua fotografia original | ${i.studioName}`,
        body: tidy(`${oi}

Obrigado pelo retorno. Para regularizar a utilização da fotografia ${eventRefShort(i)}, basta ${buy}.

A versão original vem em alta resolução e sem marca d'água. Após a compra, você pode manter a publicação normalmente.

Se precisar de ajuda para localizar a sua foto, é só responder a este e-mail.

${sign}`),
      };
  }
}

/** Sugere o tipo de mensagem pela situação da ocorrência. */
export function suggestKind(status: string, priorConfirmed: number): MessageKind {
  if (status === "notificacao_enviada") return "ultimo_aviso";
  if (status === "contestada" || status === "regularizada") return "regularizacao";
  return priorConfirmed > 0 ? "reincidencia" : "primeira";
}
