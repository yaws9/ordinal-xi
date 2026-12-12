import {loadFont} from '@remotion/fonts';
import {staticFile} from 'remotion';
export const C = {bg: '#07130F', ink: '#F7F3E8', gold: '#E9C46A', hot: '#FFE14D', up: '#3DDC84', down: '#FF5A4E', muted: 'rgba(247,243,232,0.62)'};
export const DISPLAY = 'Anton, Impact, sans-serif';
export const SANS = 'InterX, Arial, sans-serif';
const LATIN = 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';
export const fontsReady = Promise.all([
  loadFont({family: 'Anton', url: staticFile('fonts/anton.woff2'), unicodeRange: LATIN}),
  loadFont({family: 'Anton', url: staticFile('fonts/anton-ext.woff2'), unicodeRange: 'U+0100-02AF, U+0304, U+0308, U+0329, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF'}),
  ...['600', '800'].flatMap(w => [
    loadFont({family: 'InterX', weight: w, url: staticFile(`fonts/inter-${w}.woff2`), unicodeRange: LATIN}),
    loadFont({family: 'InterX', weight: w, url: staticFile(`fonts/inter-ext-${w}.woff2`), unicodeRange: 'U+0100-02AF, U+0304, U+0308, U+0329, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF'}),
  ]),
]);
export const FPS = 30;
export const TRANSITION = 8; // frames of overlap between scenes
export const SAFE = {x: 84, top: 150};
