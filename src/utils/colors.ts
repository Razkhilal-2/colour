import chroma from 'chroma-js';

export type ColorHarmony = 'monochromatic' | 'analogous' | 'complementary' | 'triadic' | 'tetradic';

export interface PaletteColor {
  hex: string;
  name: string;
  isDark: boolean;
}

export const getHarmonies = (baseColor: string): Record<ColorHarmony, string[]> => {
  const color = chroma(baseColor);
  
  return {
    monochromatic: [
      color.brighten(1.5).hex(),
      color.brighten(0.7).hex(),
      color.hex(),
      color.darken(0.7).hex(),
      color.darken(1.5).hex(),
    ],
    analogous: [
      color.set('hsl.h', (color.get('hsl.h') - 30 + 360) % 360).hex(),
      color.set('hsl.h', (color.get('hsl.h') - 15 + 360) % 360).hex(),
      color.hex(),
      color.set('hsl.h', (color.get('hsl.h') + 15) % 360).hex(),
      color.set('hsl.h', (color.get('hsl.h') + 30) % 360).hex(),
    ],
    complementary: [
      color.hex(),
      color.set('hsl.h', (color.get('hsl.h') + 180) % 360).hex(),
    ],
    triadic: [
      color.hex(),
      color.set('hsl.h', (color.get('hsl.h') + 120) % 360).hex(),
      color.set('hsl.h', (color.get('hsl.h') + 240) % 360).hex(),
    ],
    tetradic: [
      color.hex(),
      color.set('hsl.h', (color.get('hsl.h') + 90) % 360).hex(),
      color.set('hsl.h', (color.get('hsl.h') + 180) % 360).hex(),
      color.set('hsl.h', (color.get('hsl.h') + 270) % 360).hex(),
    ],
  };
};

export const getContrastRatio = (color1: string, color2: string) => {
  return chroma.contrast(color1, color2);
};

export const getWCAGStatus = (ratio: number) => {
  return {
    AA_Large: ratio >= 3,
    AA_Normal: ratio >= 4.5,
    AAA_Large: ratio >= 4.5,
    AAA_Normal: ratio >= 7,
  };
};

export const getBestContrastText = (bgColor: string) => {
  return chroma(bgColor).luminance() > 0.5 ? '#000000' : '#FFFFFF';
};

export const getGradient = (color1: string, color2: string, steps: number = 5) => {
  return chroma.scale([color1, color2]).mode('lch').colors(steps);
};
