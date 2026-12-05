import { Suspense } from "react";
import type { Metadata } from "next";
import { Button, Card, CardHeader, PageHeader, PageSkeleton } from "@/components/ui";
import { ProfileForm, StudioForm } from "@/components/forms/settings-forms";
import { signOut } from "@/actions/auth";
import { getContext, isAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Configurações" };

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Configurações" />
      <Suspense fallback={<PageSkeleton />}>
        <Settings />
      </Suspense>
    </div>
  );
}

async function Settings() {
  const ctx = await getContext();
  const [{ data: studio }, { data: profile }] = await Promise.all([
    ctx.supabase.from("studios").select("name, signature, reply_to_email, purchase_url, retention_days").eq("id", ctx.studioId).single(),
    ctx.supabase.from("profiles").select("full_name").eq("id", ctx.userId).maybeSingle(),
  ]);
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader title="Estúdio" subtitle="Identidade usada nas comunicações e materiais" />
        <div className="p-4 md:p-6">
          {studio ? <StudioForm defaults={studio} canEdit={isAdmin(ctx)} /> : null}
        </div>
      </Card>
      <Card>
        <CardHeader title="Perfil" subtitle={ctx.email} />
        <div className="p-4 md:p-6">
          <ProfileForm fullName={profile?.full_name ?? ""} />
        </div>
      </Card>
      <Card>
        <CardHeader title="Privacidade e segurança" />
        <ul className="list-disc space-y-1.5 p-4 pl-9 text-sm text-muted md:p-6 md:pl-11">
          <li>Seus dados são isolados por estúdio com Row Level Security no banco.</li>
          <li>Fotografias e evidências ficam em armazenamento privado, acessadas por links temporários (5 min).</li>
          <li>Toda criação e alteração é registrada no log de auditoria (quais campos mudaram, por quem e quando).</li>
          <li>O sistema não coleta CPF. Registre somente o necessário para a finalidade.</li>
          <li>Nenhuma comunicação é enviada sem sua aprovação.</li>
        </ul>
      </Card>
      <form action={signOut}>
        <Button type="submit" variant="danger" size="lg" className="w-full md:w-auto">Sair da conta</Button>
      </form>
    </div>
  );
}
