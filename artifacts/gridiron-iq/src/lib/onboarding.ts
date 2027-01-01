/** Preferences, player search and team colors. No imports, so Node can test it directly. */

export type RosterStatus = 'active' | 'inactive' | 'practice' | 'ir' | 'reserve' | 'exempt';

export interface RosterPlayer {
  id: string;
  name: string;
  position: string | null;
  team: string;
  headshotUrl: string | null;
  jersey: number | null;
  status: RosterStatus;
}

export const STATUS_LABEL: Record<RosterStatus, string> = {
  active: 'Active',
  inactive: 'Inactive',
  practice: 'Practice squad',
  ir: 'Injured reserve',
  reserve: 'Reserve list',
  exempt: 'Exempt list',
};

export interface Preferences {
  /** Onboarding finished or skipped. */
  done: boolean;
  name: string;
  team: string | null;
  player: string | null;
}

export const NEW_PREFERENCES: Preferences = { done: false, name: '', team: null, player: null };

export const cleanName = (value: string) => value.trim().slice(0, 30);

export function parsePreferences(raw: string | null): Preferences {
  try {
    const saved = JSON.parse(raw ?? 'null') as Record<string, unknown> | null;
    if (!saved || typeof saved !== 'object') return NEW_PREFERENCES;
    const text = (value: unknown) => (typeof value === 'string' && value ? value : null);
    return {
      done: saved.done === true,
      name: cleanName(text(saved.name) ?? ''),
      team: text(saved.team),
      player: text(saved.player),
    };
  } catch {
    return NEW_PREFERENCES;
  }
}

const fold = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f.'’]/g, '').toLowerCase();

/** Every word must match the name, position or team; a number matches the jersey. Favorite team first. */
export function searchPlayers(
  players: RosterPlayer[],
  query: string,
  favoriteTeam: string | null,
  teamNames: Map<string, string>,
): RosterPlayer[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  const found = players.filter((p) => {
    const nameWords = fold(`${p.name} ${teamNames.get(p.team) ?? ''}`).split(/[\s-]+/);
    const name = fold(p.name);
    return words.every((word) => {
      if (/^#?\d+$/.test(word)) return p.jersey === Number(word.replace('#', ''));
      return (
        name.includes(word) ||
        nameWords.some((part) => part.startsWith(word)) ||
        fold(p.position ?? '') === word ||
        fold(p.team) === word
      );
    });
  });
  return found.sort(
    (a, b) => Number(b.team === favoriteTeam) - Number(a.team === favoriteTeam) || a.name.localeCompare(b.name),
  );
}

type Hsl = [number, number, number];

function toRgb(hex: string): [number, number, number] | null {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!match) return null;
  const n = parseInt(match[1], 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function toHsl([r, g, b]: [number, number, number]): Hsl {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (!d) return [0, 0, l * 100];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [Math.round(h * 60), Math.round(s * 100), Math.round(l * 100)];
}

function luminance(rgb: [number, number, number]): number {
  const [r, g, b] = rgb.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** A team color that reads on the dark header and dark theme, lightened if neither does. */
function accent(primary: string, secondary: string): Hsl {
  const colors = [secondary, primary].map(toRgb).filter((c) => c !== null);
  // 0.23 is at least 4.5:1 against the darkest surfaces.
  const bright = colors.find((c) => luminance(c) >= 0.23);
  if (bright) return toHsl(bright);
  const hsl = colors.map(toHsl).find(([, s]) => s >= 25) ?? [0, 0, 0];
  return [hsl[0], hsl[1], hsl[1] >= 25 ? 72 : 80];
}

export function teamThemeCss(primary: string, secondary: string): string {
  const rgb = toRgb(primary);
  if (!rgb) return '';
  const [h, s] = toHsl(rgb);
  const [ah, as, al] = accent(primary, secondary);
  const mark = `${ah} ${as}% ${al}%`;
  const sat = Math.min(1, s / 65).toFixed(2);
  return (
    `:root{--brand-hue:${h};--brand-sat:${sat};--sidebar-primary:${mark};--sidebar-ring:${mark}}` +
    `.dark{--sidebar-primary:${mark};--sidebar-ring:${mark};--primary:${mark};--ring:${mark}}`
  );
}
