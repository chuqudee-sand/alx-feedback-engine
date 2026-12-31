// ALX presentation palette — the single source of truth for every colour in the
// dashboard (light theme, dark theme and all charts). Change a value here and it
// changes everywhere.
//
// The palette has no red, but a score dashboard needs one clear "this is low"
// colour, so `alert` is the only colour that is NOT from the ALX palette.
export const palette = {
  navy: '#03134f',
  blue: '#0452f0',
  grey: '#eeeeee',
  lime: '#c3e979',
  yellow: '#fce792',
  amber: '#eab308',
  green: '#02b75e',
  sky: '#c5e5ff',
  white: '#ffffff',
  black: '#000000',
  alert: '#d92d20', // low scores / detractors only
} as const;

// Categorical colours for charts, in the order they should be used.
export const chartSeries = [palette.blue, palette.green, palette.amber, palette.sky, palette.lime, palette.navy];

export interface ThemeTokens {
  isDark: boolean;
  bg: string;            // page background
  sidebar: string;
  card: string;          // card surface
  cardSolid: string;     // opaque card surface (menus, popovers)
  border: string;
  text: string;          // main text
  muted: string;         // secondary text
  track: string;         // empty part of a bar
  soft: string;          // subtle fill (hover, row backgrounds)
  accent: string;        // active tab / links
  accentText: string;    // text drawn on top of `accent`
  heroFrom: string;
  heroTo: string;
  shadow: string;
}

export function getTheme(isDark: boolean): ThemeTokens {
  if (isDark) {
    return {
      isDark,
      bg: palette.navy,
      sidebar: '#020b34', // navy, one step darker, for depth
      card: 'rgba(255,255,255,0.06)',
      cardSolid: '#0a1d63',
      border: 'rgba(197,229,255,0.16)',
      text: palette.white,
      muted: 'rgba(197,229,255,0.74)',
      track: 'rgba(255,255,255,0.10)',
      soft: 'rgba(255,255,255,0.05)',
      accent: palette.lime,
      accentText: palette.navy,
      heroFrom: '#0a1d63',
      heroTo: palette.blue,
      shadow: '0 10px 30px rgba(0,0,0,0.35)',
    };
  }
  return {
    isDark,
    bg: palette.grey,
    sidebar: palette.navy,
    card: palette.white,
    cardSolid: palette.white,
    border: 'rgba(3,19,79,0.10)',
    text: palette.navy,
    muted: 'rgba(3,19,79,0.62)',
    track: 'rgba(3,19,79,0.08)',
    soft: 'rgba(3,19,79,0.04)',
    accent: palette.blue,
    accentText: palette.white,
    heroFrom: palette.navy,
    heroTo: palette.blue,
    shadow: '0 8px 24px rgba(3,19,79,0.08)',
  };
}

// Score colours used by bars and labels. `bar` fills the bar, `text` colours the
// words next to it (a lighter tint in dark mode so it stays readable on navy).
export function scoreColor(val: number | null, isDark: boolean): { bar: string; text: string } {
  if (val == null) return { bar: palette.grey, text: isDark ? palette.sky : 'rgba(3,19,79,0.5)' };
  if (val >= 4.5) return { bar: palette.green, text: palette.green };
  if (val >= 3.9) return { bar: palette.blue, text: isDark ? palette.sky : palette.blue };
  if (val >= 3.3) return { bar: palette.amber, text: isDark ? palette.amber : '#a16207' };
  return { bar: palette.alert, text: isDark ? '#ff8a80' : palette.alert };
}

// Same idea for percentages (top-box %, CSAT %): >=80 strong, >=60 fair, else low.
export function pctColor(pct: number | null, isDark: boolean): { bar: string; text: string } {
  if (pct == null) return scoreColor(null, isDark);
  if (pct >= 90) return scoreColor(4.6, isDark);
  if (pct >= 80) return scoreColor(4.0, isDark);
  if (pct >= 60) return scoreColor(3.5, isDark);
  return scoreColor(1, isDark);
}
