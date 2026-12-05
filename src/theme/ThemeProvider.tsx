import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import {
  colors,
  dinoColor,
  motion,
  opacity,
  radius,
  size,
  sleepColor,
  space,
  stroke,
  type ColorTokens,
  type ThemeName,
} from './tokens';
import { maxFontScale, textStyle } from './typography';

export type ThemeMode = ThemeName | 'system';

export interface Theme {
  name: ThemeName;
  color: ColorTokens;
  dinoColor: typeof dinoColor;
  sleepColor: typeof sleepColor;
  space: typeof space;
  radius: typeof radius;
  size: typeof size;
  stroke: typeof stroke;
  opacity: typeof opacity;
  motion: typeof motion;
  text: typeof textStyle;
  maxFontScale: typeof maxFontScale;
}

export function buildTheme(name: ThemeName): Theme {
  return {
    name,
    color: colors[name],
    dinoColor,
    sleepColor,
    space,
    radius,
    size,
    stroke,
    opacity,
    motion,
    text: textStyle,
    maxFontScale,
  };
}

const ThemeContext = createContext<Theme>(buildTheme('dark'));

export function ThemeProvider({ mode, children }: { mode: ThemeMode; children: ReactNode }) {
  const system = useColorScheme();
  const name: ThemeName = mode === 'system' ? (system === 'light' ? 'light' : 'dark') : mode;
  const theme = useMemo(() => buildTheme(name), [name]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}
