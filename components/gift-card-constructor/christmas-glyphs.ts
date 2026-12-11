import { christmasFamilies, GlyphAdvance } from 'src/modules/gift-card/helpers/christmas-text-fit';

let fontsLoading: Promise<void> | undefined;
let context: CanvasRenderingContext2D | null = null;
const advances = new Map<string, number>();

/** Resolves once the shipped faces are usable; a failed load still resolves so the preview shows its text. */
export function loadChristmasFonts (): Promise<void> {
  fontsLoading = fontsLoading || Promise.all(christmasFamilies.map(family => document.fonts.load(`16px ${family}`)))
    .then(() => undefined, () => undefined);
  return fontsLoading;
}

/** Isolated glyph advance at 1000 px, as Dompdf's per-mille font metrics; control characters have no width. */
export const measureChristmasGlyph: GlyphAdvance = (family, char) => {
  // eslint-disable-next-line no-control-regex
  if (/[\x00-\x1F\x7F]/.test(char)) return 0;
  const key = `${family}:${char}`;
  let advance = advances.get(key);
  if (advance === undefined) {
    context = context || document.createElement('canvas').getContext('2d');
    if (!context) return 0;
    context.font = `1000px ${family}`;
    advance = Math.round(context.measureText(char).width);
    advances.set(key, advance);
  }
  return advance;
};
