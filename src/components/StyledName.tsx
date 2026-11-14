import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import {
  DEFAULT_GRADIENT_FROM,
  DEFAULT_GRADIENT_TO,
  NAME_FONTS,
  NAME_STYLES,
  customGradientStyle,
  resolveNameFont,
  resolveNameStyle,
} from '@/lib/name-styles';

type StyledNameProps = {
  name: string;
  font?: string | null;
  style?: string | null;
  gradientFrom?: string | null;
  gradientTo?: string | null;
  className?: string;
};

export function StyledName({ name, font, style, gradientFrom, gradientTo, className }: StyledNameProps) {
  const resolvedFont = resolveNameFont(font);
  const resolvedStyle = resolveNameStyle(style);
  const family = NAME_FONTS[resolvedFont].family;
  const inlineStyle: CSSProperties = {
    ...(family ? { fontFamily: family } : {}),
    ...(resolvedStyle === 'custom'
      ? customGradientStyle(gradientFrom ?? DEFAULT_GRADIENT_FROM, gradientTo ?? DEFAULT_GRADIENT_TO)
      : {}),
  };

  return (
    <span className={cn(className, NAME_STYLES[resolvedStyle].gradientClass)} style={inlineStyle}>
      {name}
    </span>
  );
}
