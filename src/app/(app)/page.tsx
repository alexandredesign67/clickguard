import { Suspense } from "react";
import { AlertTriangle, CheckCircle2, Mail, Repeat, Search, Users } from "lucide-react";
import { Card, CardHeader, LinkButton, PageHeader, PageSkeleton } from "@/components/ui";
import { ColumnChart, HBarChart, RateMeter } from "@/components/charts";
import { StatTile } from "@/components/stat";
import { getContext } from "@/lib/auth";
import { getDashboard } from "@/services/dashboard";

export default function OverviewPage() {
  return (
    <>
      <PageHeader
        title="Visão geral"
        subtitle="Indicadores calculados a partir das ocorrências registradas."
        actions={
          <LinkButton href="/ocorrencias/nova" className="hidden md:inline-flex">
            Registrar ocorrência
          </LinkButton>
        }
      />
      <Suspense fallback={<PageSkeleton />}>
        <Overview />
      </Suspense>
    </>
  );
}

async function Overview() {
  const ctx = await getContext();
  const d = await getDashboard(ctx);
  const i = "size-4";

  return (
    <div className="flex flex-col gap-4">
      <section aria-label="Indicadores" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Ocorrências" value={d.incidents} href="/ocorrencias" icon={<AlertTriangle className={i} />} />
        <StatTile
          label="Em análise"
          value={d.inReview}
          href="/ocorrencias?status=abertas"
          hint="Novas + em verificação"
          emphasis={d.inReview > 0}
          icon={<Search className={i} />}
        />
        <StatTile label="Confirmadas" value={d.confirmed} hint="Após revisão humana" icon={<CheckCircle2 className={i} />} />
        <StatTile label="Pessoas identificadas" value={d.people} href="/pessoas" icon={<Users className={i} />} />
        <StatTile
          label="Notificações enviadas"
          value={d.notificationsSent}
          hint={`${d.notificationsDelivered} entregues`}
          icon={<Mail className={i} />}
        />
        <StatTile
          label="Comunicação pendente"
          value={d.pendingCommunication}
          href="/ocorrencias?status=comunicacao_pendente"
          icon={<Mail className={i} />}
        />
        <StatTile label="Regularizadas" value={d.regularized} href="/ocorrencias?status=regularizada" icon={<CheckCircle2 className={i} />} />
        <StatTile
          label="Reincidência"
          value={d.repeatOffenders}
          href="/pessoas?filtro=reincidentes"
          hint="Pessoas com 2+ confirmadas"
          icon={<Repeat className={i} />}
        />
      </section>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader title="Ocorrências por período" subtitle="Pela data de identificação · últimos 12 meses" />
          <div className="p-4 md:p-5">
            <ColumnChart data={d.monthSeries} unit="ocorrências" caption="Mês de identificação" />
          </div>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="Ocorrências por evento" subtitle="Eventos com mais registros" />
          <div className="p-4 md:p-5">
            <HBarChart data={d.eventSeries} emptyLabel="Nenhuma ocorrência registrada ainda." />
          </div>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader title="Regularização após comunicação" />
          <div className="p-4 md:p-5">
            <RateMeter
              value={d.regularizationRate}
              label={
                d.communicatedCount
                  ? `${d.communicatedCount} ocorrência(s) já comunicada(s)`
                  : "Ainda não há ocorrências comunicadas."
              }
            />
          </div>
        </Card>
        <Card>
          <CardHeader title="Próximo passo" />
          <div className="p-4 text-sm leading-relaxed text-muted md:p-5">
            {d.inReview > 0 ? (
              <>
                Há <strong className="text-fg">{d.inReview}</strong> ocorrência(s) aguardando verificação na Foco Radical.
                Nenhuma ocorrência é confirmada sem a sua revisão.
              </>
            ) : d.incidents === 0 ? (
              <>Registre a primeira ocorrência encontrada: link da publicação, pessoa, evento e a fotografia original.</>
            ) : (
              <>Nenhuma ocorrência aguardando verificação.</>
            )}
            <div className="mt-4">
              <LinkButton href={d.inReview > 0 ? "/ocorrencias?status=abertas" : "/ocorrencias/nova"} variant="secondary" size="sm">
                {d.inReview > 0 ? "Revisar ocorrências" : "Registrar ocorrência"}
              </LinkButton>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
