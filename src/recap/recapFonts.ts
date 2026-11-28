// Loaded lazily by shareRecap: inlined so the shared recap file renders offline.
import gochi from '@fontsource/gochi-hand/files/gochi-hand-latin-400-normal.woff2?inline';
import fredoka600 from '@fontsource/fredoka/files/fredoka-latin-600-normal.woff2?inline';
import nunito400 from '@fontsource/nunito/files/nunito-latin-400-normal.woff2?inline';
import nunito700 from '@fontsource/nunito/files/nunito-latin-700-normal.woff2?inline';

const face = (family: string, weight: number, src: string) =>
  `@font-face{font-family:"${family}";font-weight:${weight};font-style:normal;font-display:swap;src:url(${src}) format("woff2")}`;

export const RECAP_FONT_CSS = [
  face('Gochi Hand', 400, gochi),
  face('Fredoka', 600, fredoka600),
  face('Nunito', 400, nunito400),
  face('Nunito', 700, nunito700),
].join('\n');
