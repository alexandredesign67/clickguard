export function LogoMark({ className = "size-7" }: { className?: string }) {
  // Visor de câmera com ponto de foco: proteção + rastreabilidade
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#d4ff3a" />
      <path
        d="M9 13V9h4M19 9h4v4M23 19v4h-4M13 23H9v-4"
        fill="none"
        stroke="#0c1000"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="16" r="2.6" fill="#0c1000" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="text-[15px] font-semibold tracking-[0.14em] text-fg">
        CLICK<span className="text-accent">GUARD</span>
      </span>
    </span>
  );
}
