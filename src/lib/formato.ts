import { hashTexto } from "./aleatorio";

/** "+12", "−8" ou "0" (com sinal de menos tipográfico). */
export function comSinal(n: number, menos = "−"): string {
  if (n > 0) return `+${n}`;
  if (n < 0) return `${menos}${Math.abs(n)}`;
  return "0";
}

export function iniciais(nick: string): string {
  const maiusculas = nick.replace(/[^A-Z]/g, "");
  return (maiusculas.slice(0, 2) || nick.slice(0, 2)).toUpperCase();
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

export function taxaVitoria(v: number, d: number): number {
  return v + d === 0 ? 0 : Math.round((v / (v + d)) * 100);
}

const CORES_AVATAR = ["#ffd60a", "#3ddc7a", "#86a3ff", "#ff9f5a", "#f472b6", "#5eead4", "#c4b5fd", "#fca5a5"];

/** Cor de fundo do avatar com iniciais, sempre a mesma para o mesmo nick. */
export function corDoAvatar(nome: string): string {
  return CORES_AVATAR[hashTexto(nome) % CORES_AVATAR.length];
}
