/** Data de hoje (YYYY-MM-DD) no fuso de São Paulo. */
export function todayISO() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}
