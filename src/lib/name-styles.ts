export const NAME_FONTS = {
  default: { label: 'Modern', family: undefined },
  imperial: { label: 'Imperial', family: "'Times New Roman MT', 'Times New Roman', Times, serif" },
  classic: { label: 'Classic', family: "'Playfair Display', serif" },
  lora: { label: 'Lora', family: "'Lora', serif" },
  cormorant: { label: 'Cormorant', family: "'Cormorant Garamond', serif" },
  abril: { label: 'Abril', family: "'Abril Fatface', serif" },
  montserrat: { label: 'Montserrat', family: "'Montserrat', sans-serif" },
  bold: { label: 'Bold', family: "'Oswald', sans-serif" },
  bebas: { label: 'Bebas', family: "'Bebas Neue', sans-serif" },
  righteous: { label: 'Righteous', family: "'Righteous', sans-serif" },
  orbitron: { label: 'Orbitron', family: "'Orbitron', sans-serif" },
  mono: { label: 'Mono', family: "'Space Mono', monospace" },
  script: { label: 'Script', family: "'Great Vibes', cursive" },
  pacifico: { label: 'Pacifico', family: "'Pacifico', cursive" },
  caveat: { label: 'Caveat', family: "'Caveat', cursive" },
  permanent: { label: 'Marker', family: "'Permanent Marker', cursive" },
} as const;

export const NAME_STYLES = {
  plain: { label: 'Plain', gradientClass: null },
  gold: { label: 'Gold', gradientClass: 'name-gradient name-gradient-gold' },
  crimson: { label: 'Crimson', gradientClass: 'name-gradient name-gradient-crimson' },
  ocean: { label: 'Ocean', gradientClass: 'name-gradient name-gradient-ocean' },
  aurora: { label: 'Aurora', gradientClass: 'name-gradient name-gradient-aurora' },
  custom: { label: 'Custom', gradientClass: 'name-gradient' },
} as const;

export type NameFont = keyof typeof NAME_FONTS;
export type NameStyle = keyof typeof NAME_STYLES;

export type NameAppearance = {
  font: NameFont;
  style: NameStyle;
  gradientFrom: string;
  gradientTo: string;
};

export const DEFAULT_GRADIENT_FROM = '#7a4e00';
export const DEFAULT_GRADIENT_TO = '#1f7a8c';

export function resolveNameFont(value: string | null | undefined): NameFont {
  return value && value in NAME_FONTS ? (value as NameFont) : 'default';
}

export function resolveNameStyle(value: string | null | undefined): NameStyle {
  return value && value in NAME_STYLES ? (value as NameStyle) : 'plain';
}

export function customGradientStyle(from: string, to: string) {
  return { backgroundImage: `linear-gradient(90deg, ${from}, ${to}, ${from})` };
}
