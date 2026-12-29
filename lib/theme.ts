import { useColorScheme } from 'react-native';

// Series colours were checked for colour-blind separation and 3:1 contrast on their own surface, light and dark.
const light = {
  bg: '#F3F6F1', surface: '#FFFFFF', sunken: '#EBF0E9', ink: '#13231D', soft: '#55655D', line: '#DDE5DA',
  brand: '#0F6B49', onBrand: '#FFFFFF', tint: '#DDF1E7', danger: '#B3362F', warn: '#8A5A00', warnBg: '#FCF1DA',
  protein: '#12936B', carbs: '#D07A1F', fat: '#4A6FD4',
};
const dark: typeof light = {
  bg: '#0C1411', surface: '#15201B', sunken: '#1E2C25', ink: '#EAF2EC', soft: '#A3B5AB', line: '#28372F',
  brand: '#4FD3A5', onBrand: '#0A1A13', tint: '#1B3A2E', danger: '#FF8A80', warn: '#F2C46D', warnBg: '#33290F',
  protein: '#1FA37A', carbs: '#C97A2B', fat: '#5B82E8',
};
/** The dark-green hero looks the same in both modes. */
export const hero = { bg: '#13231D', ink: '#FFFFFF', soft: '#B4C6BC', bar: '#20B486', track: '#22382F' };

export type Colors = typeof light;
export const useColors = () => (useColorScheme() === 'dark' ? dark : light);

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 36 };
export const radius = { sm: 10, md: 14, lg: 20 };
export const font = { regular: 'SG400', medium: 'SG500', bold: 'SG700', black: 'SG800' };
