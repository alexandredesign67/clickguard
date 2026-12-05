import { Suspense } from "react";
import type { Metadata } from "next";
import { Card, Notice, PageHeader, Skeleton } from "@/components/ui";
import { PersonForm } from "@/components/forms/person-form";
import { createPerson } from "@/actions/people";
import { firstParam } from "@/services/common";

export const metadata: Metadata = { title: "Nova pessoa" };

export default function NewPersonPage({ searchParams }: PageProps<"/pessoas/nova">) {
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Nova pessoa" back={{ href: "/pessoas", label: "Pessoas" }} />
      <div className="mb-4">
        <Notice tone="info">
          Cadastre somente quem foi identificado em uma ocorrência. Duplicidades por e-mail ou Instagram são bloqueadas.
        </Notice>
      </div>
      <Card className="p-4 md:p-6">
        <Suspense fallback={<Skeleton className="h-72" />}>
          <Form searchParams={searchParams} />
        </Suspense>
      </Card>
    </div>
  );
}

async function Form({ searchParams }: { searchParams: PageProps<"/pessoas/nova">["searchParams"] }) {
  const sp = await searchParams;
  const returnTo = firstParam(sp.retorno) === "ocorrencia" ? "incident" : undefined;
  return <PersonForm action={createPerson} returnTo={returnTo} submitLabel={returnTo ? "Cadastrar e voltar à ocorrência" : "Cadastrar pessoa"} />;
}
