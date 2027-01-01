import type { Game, Team } from '@/data/api';
import { format, formatDistanceToNowStrict, isValid, parseISO } from 'date-fns';

export const DASH = '\u2013';

export function fmtNumber(value: number | null | undefined, digits?: number): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return DASH;
  return value.toLocaleString('en-US', {
    minimumFractionDigits: digits ?? 0,
    maximumFractionDigits: digits ?? 1,
  });
}

export function fmtDate(value: string | null | undefined, pattern = 'MMM d, yyyy'): string {
  if (!value) return DASH;
  const date = parseISO(value);
  return isValid(date) ? format(date, pattern) : DASH;
}

export function fmtAgo(value: string | null | undefined): string {
  if (!value) return DASH;
  const date = parseISO(value);
  return isValid(date) ? formatDistanceToNowStrict(date, { addSuffix: true }) : DASH;
}

export function fmtHeight(inches: number | null): string {
  if (inches === null) return DASH;
  return `${Math.floor(inches / 12)}\u2032${Math.round(inches % 12)}\u2033`;
}

export function initials(name: string): string {
  const parts = name.split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return (first + last).toUpperCase();
}

export function record(team: Team): string {
  return `${team.wins}-${team.losses}${team.ties > 0 ? `-${team.ties}` : ''}`;
}

export function winPct(team: Team): number | null {
  const games = team.wins + team.losses + team.ties;
  return games === 0 ? null : (team.wins + team.ties / 2) / games;
}

export function fmtPct(value: number | null): string {
  return value === null ? DASH : value.toFixed(3).replace(/^0/, '');
}

export function signed(value: number | null, digits?: number): string {
  if (value === null) return DASH;
  const body = fmtNumber(Math.abs(value), digits);
  if (value > 0) return `+${body}`;
  return value < 0 ? `\u2212${body}` : body;
}

const ROUNDS: Record<string, string> = {
  WC: 'Wild card',
  DIV: 'Divisional',
  CON: 'Conference championship',
  SB: 'Super Bowl',
};

export function gameLabel(game: Game): string {
  return ROUNDS[game.gameType] ?? `Week ${game.week}`;
}

export function hex(color: string | null | undefined): string {
  if (!color) return 'hsl(var(--muted-foreground))';
  return /^[0-9a-f]{3,8}$/i.test(color) ? `#${color}` : color;
}

/** Text color that stays readable on a team color. */
export function inkOn(color: string | null | undefined): string {
  const match = /^#?([0-9a-f]{6})/i.exec(color ?? '');
  if (!match) return 'hsl(var(--card))';
  const n = parseInt(match[1], 16);
  const lin = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const lum = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return lum > 0.19 ? '#21090f' : '#f7efe6';
}
