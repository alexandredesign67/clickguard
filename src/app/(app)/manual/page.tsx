import Link from "next/link";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Badge, Card, CardHeader, LinkButton, Notice, PageHeader } from "@/components/ui";
import { CLOSED_REASON, INCIDENT_STATUS, PURCHASE_STATUS, TRANSITIONS } from "@/lib/labels";

export const metadata: Metadata = { title: "Manual" };

type Step = { id: string; title: string; where?: ReactNode; body: ReactNode };

const PREP: Step[] = [
  {
    id: "evento",
    title: "Cadastre o evento",
    where: <>Menu <Ref href="/eventos/novo">Eventos → Novo evento</Ref></>,
    body: (
      <>
        <p>Preencha o <b>nome do evento</b> (obrigatório) e, se quiser, data, cidade, local e fotógrafo responsável.</p>
        <p>Faça isso uma vez por evento: todas as fotos e ocorrências daquela prova ficam ligadas a ele.</p>
      </>
    ),
  },
  {
    id: "foto",
    title: "Envie a fotografia original ao acervo",
    where: <>Menu <Ref href="/fotografias/nova">Fotografias → Enviar fotografias</Ref></>,
    body: (
      <>
        <p>Escolha o arquivo original (JPG, PNG ou WebP, até 50 MB), selecione o <b>evento</b> e, se tiver, informe a <b>referência na Foco Radical</b> (código ou link da foto à venda).</p>
        <p>Dá para enviar várias fotos de uma vez; a referência da Foco Radical só é usada quando você envia uma única foto.</p>
        <Tip>As fotos ficam guardadas de forma privada. Só você vê, por links temporários.</Tip>
      </>
    ),
  },
  {
    id: "pessoa",
    title: "Cadastre a pessoa que publicou",
    where: <>Menu <Ref href="/pessoas/nova">Pessoas identificadas → Nova pessoa</Ref></>,
    body: (
      <>
        <p>Informe o <b>nome</b> (obrigatório), o <b>Instagram</b> (aceita @usuario ou o link do perfil) e, se souber, o e-mail.</p>
        <p>Se a pessoa já estiver cadastrada, não cadastre de novo: basta escolher o nome dela na ocorrência. Assim o app mostra o histórico e as reincidências.</p>
        <Tip>Registre só o necessário (LGPD). Não registre CPF.</Tip>
      </>
    ),
  },
];

const FLOW: Step[] = [
  {
    id: "registrar",
    title: "Registre a ocorrência",
    where: (
      <>
        Botão <Ref href="/ocorrencias/nova">Registrar ocorrência</Ref> (no celular, o botão <b>+</b> no meio da barra de baixo)
      </>
    ),
    body: (
      <>
        <p><b>Publicação encontrada:</b> cole o <b>link da publicação</b>, escolha a rede social, a data em que você encontrou (já vem com a data de hoje) e, se souber, a data em que foi publicada. O link também vira uma evidência automaticamente.</p>
        <p><b>Vínculos:</b> escolha a <b>pessoa</b>, o <b>evento</b> e a <b>fotografia original</b>. Se ainda não souber quem é a pessoa, deixe “Ainda não identificada” e complete depois.</p>
        <p><b>Verificação na Foco Radical:</b> se ainda não conferiu as vendas, deixe “Não verificada”. Use a descrição para anotar o que já sabe.</p>
        <p>Clique em <b>Registrar ocorrência</b>. Ela recebe um código (ex.: <span className="font-mono">OC-0001</span>) e começa sempre como <Status s="nova" />.</p>
        <Tip>
          Atalho: dentro de uma foto, de uma pessoa ou de um evento há o botão “Registrar ocorrência”, que já preenche esse vínculo para você.
        </Tip>
      </>
    ),
  },
  {
    id: "evidencias",
    title: "Anexe as evidências",
    where: <>Na página da ocorrência, cartão <b>Evidências</b></>,
    body: (
      <>
        <p>Há três abas:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li><b>Arquivo</b>: envie a <b>captura de tela da publicação</b> (o mais importante), a fotografia publicada ou a original. JPG, PNG, WebP ou PDF até 20 MB.</li>
          <li><b>Link</b>: outros endereços (perfil, story, repost).</li>
          <li><b>Nota</b>: uma observação por escrito (ex.: “story apagado depois de 24 h”).</li>
        </ul>
        <p>A data e o seu usuário ficam registrados em cada evidência, e cada arquivo recebe uma impressão digital (sha256) que comprova que ele não foi alterado depois.</p>
        <p>Com a captura de tela anexada, o cartão <b>Comparativo</b> mostra lado a lado a sua original e a publicação.</p>
        <Tip>Faça a captura de tela assim que encontrar a publicação, mostrando o perfil, a data e a foto. Stories somem em 24 h.</Tip>
        <p>
          <b>Para achar o e-mail da pessoa:</b> tire também um print do <b>perfil</b> dela (com a bio e, se houver, o botão “E-mail”) e anexe como arquivo. Em cada imagem anexada aparece o botão <b>“Ler perfil com IA”</b>: a IA lê o e-mail, o @ e o nome que a própria pessoa publicou. Confira e clique em <b>“Salvar na pessoa”</b>. O app completa o cadastro e registra de onde o e-mail veio.
        </p>
        <p className="text-muted">
          A IA só lê o que está escrito na imagem. Ela não procura e-mail em outros sites nem “adivinha” endereços. Se a pessoa não publicou um e-mail, a notificação vai pelo Direct.
        </p>
      </>
    ),
  },
  {
    id: "verificar",
    title: "Confira a compra na Foco Radical",
    where: <>Na sua conta da Foco Radical; depois em <b>Editar dados da ocorrência</b>, no fim da página</>,
    body: (
      <>
        <p>Primeiro mova o status para <Status s="em_verificacao" /> (cartão <b>Status</b> → “Mover para”), para saber que está conferindo.</p>
        <p>Procure a venda pelo nome, e-mail, número de peito e evento. Depois, em <b>Editar dados da ocorrência</b>, marque a situação da aquisição:</p>
        <ul className="space-y-1.5">
          {(Object.keys(PURCHASE_STATUS) as Array<keyof typeof PURCHASE_STATUS>).map((k) => (
            <li key={k} className="flex flex-wrap items-center gap-2">
              <Badge tone={PURCHASE_STATUS[k].tone}>{PURCHASE_STATUS[k].label}</Badge>
              <span className="text-muted">{PURCHASE_STATUS[k].hint}</span>
            </li>
          ))}
        </ul>
        <Notice tone="warn">
          Se aparecer “Possível divergência de cadastro” (a compra pode estar em nome de um parente, ou com outro e-mail), investigue antes de confirmar. Na dúvida, não confirme.
        </Notice>
        <p>
          Se a compra foi <b>localizada</b>, a ocorrência não procede: vá direto ao passo 7 e encerre com o motivo “{CLOSED_REASON.improcedente}”.
        </p>
      </>
    ),
  },
  {
    id: "confirmar",
    title: "Confirme a ocorrência",
    where: <>Cartão <b>Status</b> → Mover para → <Status s="confirmada" /></>,
    body: (
      <>
        <p>O app só deixa confirmar quando os 4 requisitos da lista ficam com ✓:</p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>Pessoa identificada</li>
          <li>Fotografia original associada</li>
          <li>Aquisição <b>não localizada</b> na Foco Radical</li>
          <li>Ao menos uma evidência anexada</li>
        </ol>
        <p>Escreva a <b>justificativa</b> (obrigatória), por exemplo: “Conferido na Foco Radical por nome, e-mail e peito 1234; nenhuma compra no evento.” e clique em <b>Confirmar mudança</b>.</p>
        <p>A confirmação fica gravada com seu usuário, data e hora. Se a pessoa já tiver outra ocorrência confirmada, o app avisa que é <b>reincidência</b>.</p>
      </>
    ),
  },
  {
    id: "comunicar",
    title: "Comunique a pessoa",
    where: <>Cartão <b>Status</b></>,
    body: (
      <>
        <p>Mova para <Status s="comunicacao_pendente" /> enquanto prepara a mensagem.</p>
        <p>
          Na página da ocorrência, use o cartão <b>“Mensagem para a pessoa”</b> (aparece depois de confirmar). Escolha o tipo (primeira notificação, reincidência, último aviso ou “como comprar”), o prazo (48 horas, 3 dias ou 7 dias) e o canal (<b>Direct do Instagram</b> ou <b>E-mail</b>). A mensagem já vem com o nome da pessoa, o evento, o link da publicação e o link de compra. Dá para editar antes de copiar.
        </p>
        <p>
          Clique em <b>“Copiar mensagem”</b> e cole no Direct (o botão “Abrir perfil” leva direto ao perfil) ou no seu e-mail (“Abrir no app de e-mail” já preenche assunto e texto).
        </p>
        <Tip>
          O tom é firme e verdadeiro: cita a Lei de Direitos Autorais, o registro da publicação e o que você vai fazer se não houver resposta (pedir a remoção ao Instagram e tomar as medidas cabíveis). Só envie o que você realmente pretende cumprir. E toda mensagem dá à pessoa a chance de mostrar que já comprou.
        </Tip>
        <p>Depois de enviar, mova para <Status s="notificacao_enviada" /> e escreva na observação quando e por onde enviou. Anexe um print da mensagem como evidência.</p>
        <Notice tone="info">O envio de e-mails pelo próprio ClickGuard chega na Etapa 2. Por enquanto, a comunicação é feita por você e registrada aqui.</Notice>
      </>
    ),
  },
  {
    id: "resultado",
    title: "Registre a resposta",
    where: <>Cartão <b>Status</b></>,
    body: (
      <>
        <ul className="space-y-2">
          <li><Status s="regularizada" />: a pessoa comprou a foto ou removeu a publicação. Na justificativa, anote o que foi feito (ex.: “compra feita em 10/12, pedido 5678”).</li>
          <li><Status s="contestada" />: a pessoa diz que comprou ou que a foto não é sua. Volte para <Status s="em_verificacao" />, confira de novo e siga pelo resultado.</li>
        </ul>
      </>
    ),
  },
  {
    id: "encerrar",
    title: "Encerre a ocorrência",
    where: <>Cartão <b>Status</b> → Mover para → <Status s="encerrada" /></>,
    body: (
      <>
        <p>Escolha o <b>motivo do encerramento</b> e escreva a justificativa:</p>
        <ul className="list-disc space-y-1 pl-5">
          {Object.values(CLOSED_REASON).map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        <p>Nada é apagado: a ocorrência continua no histórico da pessoa e pode ser reaberta (volta para “Em verificação”) se surgir algo novo.</p>
      </>
    ),
  },
];

export default function ManualPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Manual"
        subtitle="Passo a passo de uma ocorrência, do cadastro ao encerramento."
        actions={<LinkButton href="/ocorrencias/nova">Registrar ocorrência</LinkButton>}
      />

      <Card className="mb-4">
        <CardHeader title="Resumo" subtitle="O caminho de uma ocorrência que procede" />
        <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-2 p-4 text-sm md:p-5">
          {(["nova", "em_verificacao", "confirmada", "comunicacao_pendente", "notificacao_enviada", "regularizada", "encerrada"] as const).map(
            (s, i, arr) => (
              <li key={s} className="flex items-center gap-1.5">
                <Status s={s} />
                {i < arr.length - 1 ? <span className="text-faint" aria-hidden="true">→</span> : null}
              </li>
            ),
          )}
        </ol>
        <nav aria-label="Índice" className="border-t border-line px-4 py-3 text-sm md:px-5">
          <p className="mb-2 text-xs text-muted">Ir para:</p>
          <ul className="grid gap-1 md:grid-cols-2">
            {[...PREP, ...FLOW].map((s, i) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="text-accent hover:underline">
                  {i < PREP.length ? `Antes · ${String.fromCharCode(65 + i)}` : `Passo ${i - PREP.length + 1}`}: {s.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </Card>

      <Section title="Antes de começar" subtitle="Deixe isto pronto para não precisar sair do formulário da ocorrência no meio do cadastro.">
        {PREP.map((s, i) => (
          <StepCard key={s.id} n={`${String.fromCharCode(65 + i)}`} step={s} />
        ))}
      </Section>

      <Section title="Da ocorrência ao encerramento">
        {FLOW.map((s, i) => (
          <StepCard key={s.id} n={String(i + 1)} step={s} />
        ))}
      </Section>

      <Card className="mt-4">
        <CardHeader title="Quais mudanças de status são permitidas" subtitle="O app só oferece os caminhos válidos em cada situação" />
        <ul className="divide-y divide-line text-sm">
          {(Object.keys(TRANSITIONS) as Array<keyof typeof TRANSITIONS>).map((from) => (
            <li key={from} className="flex flex-col gap-2 px-4 py-3 md:flex-row md:items-center md:px-5">
              <span className="w-48 shrink-0">
                <Status s={from} />
              </span>
              <span className="flex flex-wrap items-center gap-1.5">
                <span className="text-faint" aria-hidden="true">→</span>
                {TRANSITIONS[from].map((to) => (
                  <Status key={to} s={to} />
                ))}
              </span>
            </li>
          ))}
        </ul>
        <p className="border-t border-line px-4 py-3 text-xs text-muted md:px-5">
          Confirmar, contestar, regularizar e encerrar exigem justificativa. Todas as mudanças aparecem no <b>Histórico</b> da ocorrência com data e responsável.
        </p>
      </Card>

      <Card className="mt-4">
        <CardHeader title="Dúvidas comuns" />
        <dl className="divide-y divide-line text-sm">
          {[
            ["Errei um dado. Como corrijo?", "Na página da ocorrência, abra “Editar dados da ocorrência” no fim da página. Só o status não muda por ali: ele muda pelo cartão Status."],
            ["Não sei quem é a pessoa ainda.", "Registre mesmo assim, com “Ainda não identificada”. Você completa depois em “Editar dados”. Só não dá para confirmar sem a pessoa."],
            ["A pessoa apagou a publicação.", "Por isso a captura de tela é importante: ela continua valendo como evidência. Anote o fato numa evidência do tipo Nota."],
            ["Onde vejo se a pessoa é reincidente?", "No cartão Pessoa da ocorrência e na página da pessoa (Pessoas identificadas), com todas as ocorrências dela."],
            ["A IA não achou o e-mail.", "Normal: a maioria dos perfis pessoais não mostra e-mail. Use a mensagem no formato Direct do Instagram, que chega sempre."],
            ["O link de compra não aparece na mensagem.", "Preencha a “Referência na Foco Radical” da fotografia com o link da foto, ou o “Link de compra (galeria)” em Configurações."],
            ["Encontrei pelo celular, na rua.", "Abra o ClickGuard no celular, toque no + e cole o link. O resto (evidências, verificação) dá para fazer depois no computador."],
          ].map(([q, a]) => (
            <div key={q} className="px-4 py-3 md:px-5">
              <dt className="font-medium">{q}</dt>
              <dd className="mt-1 text-muted">{a}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </div>
  );
}

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="text-base font-semibold">{title}</h2>
      {subtitle ? <p className="mt-0.5 text-sm text-muted">{subtitle}</p> : null}
      <div className="mt-3 flex flex-col gap-3">{children}</div>
    </section>
  );
}

function StepCard({ n, step }: { n: string; step: Step }) {
  return (
    <Card id={step.id} className="scroll-mt-20">
      <div className="flex gap-3 p-4 md:gap-4 md:p-5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent/15 text-sm font-semibold text-accent tabular">
          {n}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px] font-semibold">{step.title}</h3>
          {step.where ? <p className="mt-0.5 text-xs text-muted">Onde: {step.where}</p> : null}
          <div className="mt-3 flex flex-col gap-2.5 text-sm leading-relaxed text-fg/90">{step.body}</div>
        </div>
      </div>
    </Card>
  );
}

function Status({ s }: { s: keyof typeof INCIDENT_STATUS }) {
  return <Badge tone={INCIDENT_STATUS[s].tone}>{INCIDENT_STATUS[s].label}</Badge>;
}

function Ref({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="text-accent hover:underline">
      {children}
    </Link>
  );
}

function Tip({ children }: { children: ReactNode }) {
  return <p className="rounded-xl bg-surface-2 px-3.5 py-2.5 text-[13px] text-muted">💡 {children}</p>;
}
