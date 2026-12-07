export type NavItem = {
  href: string;
  label: string;
  icon: "overview" | "incidents" | "people" | "photos" | "events" | "notifications" | "prevention" | "reports" | "settings" | "manual";
  /** Módulo ainda não disponível: exibido como roadmap, sem link. */
  stage?: string;
};

export const NAV: NavItem[] = [
  { href: "/", label: "Visão geral", icon: "overview" },
  { href: "/ocorrencias", label: "Ocorrências", icon: "incidents" },
  { href: "/pessoas", label: "Pessoas identificadas", icon: "people" },
  { href: "/fotografias", label: "Fotografias", icon: "photos" },
  { href: "/eventos", label: "Eventos", icon: "events" },
  { href: "/notificacoes", label: "Notificações", icon: "notifications", stage: "Etapa 2" },
  { href: "/prevencao", label: "Prevenção", icon: "prevention", stage: "Etapa 2" },
  { href: "/relatorios", label: "Relatórios", icon: "reports", stage: "Etapa 2" },
  { href: "/configuracoes", label: "Configurações", icon: "settings" },
  { href: "/manual", label: "Manual", icon: "manual" },
];
