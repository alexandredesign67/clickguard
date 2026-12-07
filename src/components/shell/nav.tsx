"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  Camera,
  FileWarning,
  LayoutDashboard,
  Mail,
  Menu,
  Plus,
  Settings,
  ShieldCheck,
  Users,
} from "lucide-react";
import { cn } from "@/components/ui";
import { NAV, type NavItem } from "./nav-items";

const ICONS = {
  overview: LayoutDashboard,
  incidents: FileWarning,
  people: Users,
  photos: Camera,
  events: CalendarDays,
  notifications: Mail,
  prevention: ShieldCheck,
  reports: BarChart3,
  settings: Settings,
  manual: BookOpen,
} as const;

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function SidebarNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Principal" className="flex flex-col gap-0.5">
      {NAV.map((item) => (
        <SidebarLink key={item.href} item={item} active={isActive(pathname, item.href)} />
      ))}
    </nav>
  );
}

function SidebarLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = ICONS[item.icon];
  if (item.stage) {
    return (
      <div
        className="flex h-9 items-center gap-3 rounded-lg px-3 text-[13.5px] text-faint"
        aria-disabled="true"
        title={`Disponível na ${item.stage}`}
      >
        <Icon className="size-4" aria-hidden="true" />
        <span className="flex-1">{item.label}</span>
        <span className="rounded-md border border-line px-1.5 text-[10px] tracking-wide uppercase">{item.stage}</span>
      </div>
    );
  }
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex h-9 items-center gap-3 rounded-lg px-3 text-[13.5px] transition-colors",
        active ? "bg-surface-2 text-fg" : "text-muted hover:bg-surface-2/60 hover:text-fg",
      )}
    >
      {active ? <span className="absolute top-2 bottom-2 left-0 w-0.5 rounded-full bg-accent" aria-hidden="true" /> : null}
      <Icon className={cn("size-4", active && "text-accent")} aria-hidden="true" />
      {item.label}
    </Link>
  );
}

const TABS = [
  { href: "/", label: "Início", Icon: LayoutDashboard },
  { href: "/ocorrencias", label: "Ocorrências", Icon: FileWarning },
  { href: "/ocorrencias/nova", label: "Registrar", Icon: Plus, primary: true },
  { href: "/pessoas", label: "Pessoas", Icon: Users },
  { href: "/mais", label: "Mais", Icon: Menu },
];

export function BottomTabs() {
  const pathname = usePathname();
  const moreActive = ["/mais", "/fotografias", "/eventos", "/configuracoes", "/manual"].some((h) => isActive(pathname, h));
  return (
    <nav
      aria-label="Navegação"
      className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/90 backdrop-blur-xl md:hidden"
    >
      <ul className="mx-auto grid h-16 max-w-md grid-cols-5">
        {TABS.map(({ href, label, Icon, primary }) => {
          const active =
            href === "/mais"
              ? moreActive
              : href === "/ocorrencias"
                ? isActive(pathname, href) && pathname !== "/ocorrencias/nova"
                : isActive(pathname, href);
          if (primary) {
            return (
              <li key={href} className="flex items-center justify-center">
                <Link
                  href={href}
                  aria-label="Registrar ocorrência"
                  className="flex size-12 items-center justify-center rounded-2xl bg-accent text-accent-ink shadow-[0_6px_24px_-6px] shadow-accent/50 active:scale-95"
                >
                  <Icon className="size-6" strokeWidth={2.4} aria-hidden="true" />
                </Link>
              </li>
            );
          }
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-full flex-col items-center justify-center gap-1 text-[10.5px] font-medium",
                  active ? "text-accent" : "text-muted",
                )}
              >
                <Icon className="size-[22px]" strokeWidth={active ? 2.2 : 1.8} aria-hidden="true" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
