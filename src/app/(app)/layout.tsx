import Link from "next/link";
import { Suspense } from "react";
import { LogOut } from "lucide-react";
import { Wordmark, LogoMark } from "@/components/brand";
import { BottomTabs, SidebarNav } from "@/components/shell/nav";
import { getContext } from "@/lib/auth";
import { signOut } from "@/actions/auth";
import { initials } from "@/lib/format";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[248px_1fr]">
      {/* Sidebar (desktop/tablet) */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-surface/60 px-3 py-5 md:flex">
        <Link href="/" className="mb-7 px-3">
          <Wordmark />
        </Link>
        <Suspense fallback={null}>
          <SidebarNav />
        </Suspense>
        <div className="mt-auto">
          <Suspense fallback={<div className="h-14" />}>
            <UserCard />
          </Suspense>
        </div>
      </aside>

      <div className="min-w-0">
        {/* App bar (mobile) */}
        <header className="pt-safe sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur-xl md:hidden">
          <div className="flex h-14 items-center justify-between px-4">
            <Link href="/" className="flex items-center gap-2.5" aria-label="ClickGuard — início">
              <LogoMark className="size-7" />
              <span className="text-[14px] font-semibold tracking-[0.14em]">
                CLICK<span className="text-accent">GUARD</span>
              </span>
            </Link>
            <Suspense fallback={null}>
              <StudioChip />
            </Suspense>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 pt-5 pb-28 md:px-8 md:pt-9 md:pb-12">{children}</main>
      </div>

      <Suspense fallback={null}>
        <BottomTabs />
      </Suspense>
    </div>
  );
}

async function UserCard() {
  const ctx = await getContext();
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-surface-2 p-2.5">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface-3 text-xs font-semibold text-accent">
        {initials(ctx.studioName || ctx.email)}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-medium">{ctx.studioName}</p>
        <p className="truncate text-[11px] text-muted">{ctx.email}</p>
      </div>
      <form action={signOut}>
        <button
          type="submit"
          className="rounded-lg p-1.5 text-muted hover:bg-surface-3 hover:text-fg"
          aria-label="Sair"
          title="Sair"
        >
          <LogOut className="size-4" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}

async function StudioChip() {
  const ctx = await getContext();
  return (
    <Link
      href="/configuracoes"
      className="flex size-8 items-center justify-center rounded-lg border border-line bg-surface-2 text-xs font-semibold text-accent"
      aria-label="Configurações"
    >
      {initials(ctx.studioName || ctx.email)}
    </Link>
  );
}
