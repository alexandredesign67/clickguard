import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { ChevronRight } from "lucide-react";
import { Badge, Card, EmptyState, LinkButton, PageHeader, PageSkeleton } from "@/components/ui";
import { FilterChips, SearchBar } from "@/components/filters";
import { getContext } from "@/lib/auth";
import { PERSON_STATUS } from "@/lib/labels";
import { fmtDate, initials } from "@/lib/format";
import { firstParam } from "@/services/common";
import { listPeople } from "@/services/people";

export const metadata: Metadata = { title: "Pessoas identificadas" };

export default function PeoplePage({ searchParams }: PageProps<"/pessoas">) {
  return (
    <>
      <PageHeader
        title="Pessoas identificadas"
        subtitle="Somente pessoas vinculadas a ocorrências. Não é uma lista de compradores."
        actions={<LinkButton href="/pessoas/nova" variant="secondary">Nova pessoa</LinkButton>}
      />
      <Suspense fallback={<PageSkeleton />}>
        <PeopleList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function PeopleList({ searchParams }: { searchParams: PageProps<"/pessoas">["searchParams"] }) {
  const sp = await searchParams;
  const q = firstParam(sp.q);
  const filter = firstParam(sp.filtro) === "reincidentes" ? "reincidentes" : "todas";
  const ctx = await getContext();
  const rows = await listPeople(ctx, { q, filter });
  const href = (f: string) => {
    const p = new URLSearchParams();
    if (f !== "todas") p.set("filtro", f);
    if (q) p.set("q", q);
    return `/pessoas${p.size ? `?${p}` : ""}`;
  };
  return (
    <div className="flex flex-col gap-4">
      <SearchBar action="/pessoas" q={q} placeholder="Buscar por nome, e-mail ou @instagram" hidden={{ filtro: filter !== "todas" ? filter : undefined }} />
      <FilterChips
        active={filter}
        items={[
          { key: "todas", label: "Todas", href: href("todas") },
          { key: "reincidentes", label: "Reincidentes", href: href("reincidentes") },
        ]}
      />
      <Card className="overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState
            title={q || filter !== "todas" ? "Ninguém encontrado" : "Nenhuma pessoa cadastrada"}
            description="Pessoas entram no cadastro quando existe uma ocorrência que justifique o registro."
          />
        ) : (
          <ul className="divide-y divide-line">
            {rows.map((p) => (
              <li key={p.id}>
                <Link href={`/pessoas/${p.id}`} className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-surface-2 md:px-5">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-3 text-xs font-semibold text-muted">
                    {initials(p.full_name)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium">{p.full_name}</span>
                      {p.confirmed >= 2 ? <Badge tone="danger">Reincidente</Badge> : null}
                    </span>
                    <span className="block truncate text-xs text-muted">
                      {[p.instagram_handle && `@${p.instagram_handle}`, p.email].filter(Boolean).join(" · ") || "Sem contato"}
                    </span>
                  </span>
                  <span className="hidden text-right md:block">
                    <span className="tabular block text-sm">{p.total} ocorr. · {p.confirmed} conf.</span>
                    <span className="block text-xs text-faint">Última: {fmtDate(p.last)}</span>
                  </span>
                  <span className="hidden md:block">
                    <Badge tone={PERSON_STATUS[p.status].tone}>{PERSON_STATUS[p.status].label}</Badge>
                  </span>
                  <span className="tabular font-mono text-xs text-muted md:hidden">{p.total}</span>
                  <ChevronRight className="size-4 text-faint" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
