/** "+12", "−8" ou "0" (com sinal de menos tipográfico). */
export function comSinal(n: number, menos = "−"): string {
  if (n > 0) return `+${n}`;
  if (n < 0) return `${menos}${Math.abs(n)}`;
  return "0";
}

const fmtData = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});

const fmtDia = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  timeZone: "America/Sao_Paulo",
});

export function dataHora(d: Date): string {
  return fmtData.format(d).replace(",", " às");
}

export function diaMes(d: Date): string {
  return fmtDia.format(d);
}

const fmtHora = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "America/Sao_Paulo" });

/** "30/11 às 05:20": o formato único de dia e hora da coleta nos cartões (horário de Brasília). */
export function diaMesHora(d: Date): string {
  return `${fmtDia.format(d)} às ${fmtHora.format(d)}`;
}

export function taxaVitoria(v: number, d: number): number {
  return v + d === 0 ? 0 : Math.round((v / (v + d)) * 100);
}


/** "▲ 84", "▼ 12" ou "0": o padrão de variação do site (seta verde para cima, vermelha para baixo). */
export function comSeta(n: number): string {
  if (n > 0) return `▲ ${n}`;
  if (n < 0) return `▼ ${Math.abs(n)}`;
  return "0";
}
