import { readFileSync } from 'fs';
import { join } from 'path';
import { brotliDecompressSync } from 'zlib';
import { PreviewField } from 'src/modules/gift-card/helpers/amasty-contract';
import {
  cardFieldStyle,
  cardFieldText,
  fitCardText
} from 'src/modules/gift-card/helpers/card-text-fit';
import { hasCardGlyph } from 'src/modules/gift-card/helpers/card-charset';
import { prepareCardValue } from 'src/modules/gift-card/helpers/card-emoji';
import { measureCardGlyph } from 'src/modules/gift-card/helpers/card-glyphs';

const files: Record<string, string> = {
  MontserratExtraBold: 'Montserrat-ExtraBold.woff2',
  MontserratMediumItalic: 'Montserrat-MediumItalic.woff2',
  MontserratSemiBold: 'Montserrat-SemiBold.woff2',
  MontserratBold: 'Montserrat-Bold.woff2',
  MontserratRegular: 'Montserrat-Regular.woff2',
  PlayfairDisplaySemiBold: 'PlayfairDisplay-SemiBold.woff2',
  LaBelleAuroreRegular: 'LaBelleAurore-Regular.woff2'
};

/** Glyph advances (per 1000 em) and mapped code points read from the shipped WOFF2 cmap and hmtx tables. */
function readFont (file: string): { advance: (char: string) => number, codes: number[] } {
  const font = readFileSync(join(__dirname, '../../assets/fonts/gift-card', file));
  const tableCount = font.readUInt16BE(12);
  let offset = 48;
  const readBase128 = () => {
    let value = 0;
    for (;;) {
      const byte = font[offset++];
      value = value * 128 + (byte & 0x7f);
      if (!(byte & 0x80)) return value;
    }
  };
  const tables: { index: number, length: number }[] = [];
  for (let i = 0; i < tableCount; i++) {
    const flags = font[offset++];
    const index = flags & 0x3f;
    if (index === 63) offset += 4;
    const original = readBase128();
    const version = flags >> 6;
    const transformed = index === 10 || index === 11 ? version === 0 : version !== 0;
    tables.push({ index, length: transformed ? readBase128() : original });
  }
  const data = brotliDecompressSync(font.subarray(offset, offset + font.readUInt32BE(20)));
  const table: Record<number, Buffer> = {};
  let position = 0;
  for (const entry of tables) {
    table[entry.index] = data.subarray(position, position + entry.length);
    position += entry.length;
  }
  const [cmap, head, hhea, hmtx] = [table[0], table[1], table[2], table[3]];
  const unitsPerEm = head.readUInt16BE(18);
  const metrics = hhea.readUInt16BE(34);
  const glyphs = new Map<number, number>();
  for (let i = 0; i < cmap.readUInt16BE(2); i++) {
    const subtable = cmap.subarray(cmap.readUInt32BE(8 + i * 8));
    if (subtable.readUInt16BE(0) !== 4) continue;
    const segments = subtable.readUInt16BE(6) / 2;
    const ends = 14;
    const starts = ends + segments * 2 + 2;
    const deltas = starts + segments * 2;
    const ranges = deltas + segments * 2;
    for (let segment = 0; segment < segments; segment++) {
      const delta = subtable.readUInt16BE(deltas + segment * 2);
      const range = subtable.readUInt16BE(ranges + segment * 2);
      const start = subtable.readUInt16BE(starts + segment * 2);
      for (let code = start; code <= subtable.readUInt16BE(ends + segment * 2) && code < 0xffff; code++) {
        const index = range ? subtable.readUInt16BE(ranges + segment * 2 + range + (code - start) * 2) : code;
        glyphs.set(code, index && (index + delta) % 65536);
      }
    }
  }
  return {
    advance: char => {
      const glyph = glyphs.get(char.codePointAt(0) as number) || 0;
      return Math.round(hmtx.readUInt16BE(Math.min(glyph, metrics - 1) * 4) * 1000 / unitsPerEm);
    },
    codes: [...glyphs.keys()].filter(code => glyphs.get(code))
  };
}

const fonts = Object.fromEntries(Object.entries(files).map(([family, file]) => [family, readFont(file)]));
// The browser measures with the shipped face, or with a platform fallback font for a character the face lacks.
const fallbackAdvance = 1248;
jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => {
  const context = { font: '', measureText: (char: string) => {
    const font = fonts[context.font.replace('1000px ', '')];
    return { width: font.codes.includes(char.codePointAt(0) as number) ? font.advance(char) : fallbackAdvance };
  } };
  return context as any;
});
const advance = measureCardGlyph;
// The geometry and the final style Magento exports for a standard template (no Custom CSS).
const style = (name: string, width: number, height: number, fontFamily: string, fontSize: number, lineHeight: number): [string, PreviewField] =>
  [name, { name, x: 0, y: 0, width, height, css: '', fontFamily, fontSize, lineHeight, color: '#000' }];
const exported: Record<string, PreviewField> = Object.fromEntries([
  style('to', 205, 30, 'MontserratExtraBold', 52, 62),
  style('message', 205, 56, 'MontserratMediumItalic', 26, 38),
  style('from', 205, 19, 'MontserratSemiBold', 27, 38),
  style('balance', 58, 22, 'MontserratExtraBold', 25, 26),
  style('code', 115, 14, 'MontserratBold', 22, 28)
]);
// Emoji images and generated boxes print as [E] and [B], as in the scratch output of Magento's fitter.
const marked = (line: string) => line.replace(/[\uE000-\uF8FF]/g, '[E]').replace(/\u{F0000}/gu, '[B]');
const fit = (name: string, value: string, balance?: number, override: Partial<PreviewField> = {}) => {
  const field = { ...exported[name], ...override };
  const prepared = ['to', 'from', 'message'].includes(name) ? prepareCardValue(name, value, field.fontFamily) : value;
  const style = cardFieldStyle(field, name === 'to' ? prepared : '', balance);
  const result = style && fitCardText(cardFieldText(name, prepared), style, field, advance);
  if (!result) throw new Error(`${name} does not fit`);
  return { size: Math.round(result.fontSize * 1200 / 580), lines: result.lines.map(marked) };
};
const mixed = 'Merry Christmas! We love you! '.repeat(8);

describe('Card preview text fitting with the shipped fonts', () => {
  it('knows the code points of every shipped face, as Dompdf does', () => {
    for (const [family, { codes }] of Object.entries(fonts)) {
      const shipped = new Set(codes);
      const differing = [];
      // U+0000 maps to .notdef, which Dompdf lists as a zero-width character.
      for (let code = 1; code < 0x10000; code++) {
        if (hasCardGlyph(String.fromCodePoint(code), family) !== shipped.has(code)) differing.push(code);
      }
      expect(differing).toEqual([]);
    }
    expect(hasCardGlyph('🎄')).toBe(false);
  });

  it('keeps the characters of each face apart', () => {
    // Cyrillic: Playfair Display and Montserrat have it, La Belle Aurore does not.
    expect(['MontserratRegular', 'PlayfairDisplaySemiBold', 'LaBelleAuroreRegular'].map(family => hasCardGlyph('Ж', family)))
      .toEqual([true, true, false]);
    // U+01FD is Montserrat's and La Belle Aurore's, not Playfair Display's.
    expect(['MontserratRegular', 'PlayfairDisplaySemiBold', 'LaBelleAuroreRegular'].map(family => hasCardGlyph('ǽ', family)))
      .toEqual([true, false, true]);
    expect(hasCardGlyph('Ж')).toBe(true);
  });

  it('advances a character the face lacks by a space, as Dompdf does, not by the fallback font', () => {
    for (const family of Object.keys(files)) {
      for (const char of ['你', '\u0e01']) {
        expect(advance(family, char)).toBe(advance(family, ' '));
      }
    }
    expect(advance('MontserratBold', '\t')).toBe(0);
  });

  it.each([
    ['to', 'PlayfairDisplaySemiBold', 'Alexandria Smith', 52, 30],
    ['message', 'MontserratRegular', mixed, 26, 56],
    ['from', 'LaBelleAuroreRegular', 'Grandma & Grandpa Smith-Jones', 27, 19]
  ])('fits %s text in %s inside its box with the face\'s own advances', (name, family, value, size, height) => {
    const field = { ...exported[name], width: 205, height, fontFamily: family, fontSize: size, lineHeight: size + 10 };
    const style = cardFieldStyle(field, value);
    const result = style && fitCardText(cardFieldText(name, value), style, field, advance);
    expect(result).toBeTruthy();
    expect(result?.family).toBe(family);
    for (const line of result?.lines || []) {
      const width = Array.from(line).reduce((sum, char) => sum + advance(family, char), 0) * (result?.fontSize || 0) / 1000;
      expect(width).toBeLessThanOrEqual(field.width);
    }
  });

  it.each([
    ['to', 'Sofia', 52, ['Sofia,']],
    ['to', 'i'.repeat(16), 40, ['i'.repeat(16) + ',']],
    ['to', 'Alexandria Smith', 40, ['Alexandria Smith,']],
    ['to', 'ALEXANDRIA SMITH', 38, ['ALEXANDRIA SMITH,']],
    ['to', 'W'.repeat(16), 22, ['W'.repeat(16) + ',']],
    ['message', 'Merry Christmas,', 26, ['Merry Christmas,']],
    ['message', "Merry Christmas!\r\nHope you love it\r\nCan't wait to see\r\nLove,", 26,
      ['Merry Christmas!', 'Hope you love it', "Can't wait to see Love,"]],
    ['message', 'Happy\nholidays\nfrom us', 26, ['Happy', 'holidays', 'from us']],
    ['message', mixed, 15, [
      'Merry Christmas! We love you! Merry Christmas! We ',
      'love you! Merry Christmas! We love you! Merry ',
      'Christmas! We love you! Merry Christmas! We love ',
      'you! Merry Christmas! We love you! Merry Christmas! ',
      'We love you! Merry Christmas! We love you! '
    ]],
    ['message', mixed.toUpperCase(), 13, [
      'MERRY CHRISTMAS! WE LOVE YOU! MERRY CHRISTMAS! WE ',
      'LOVE YOU! MERRY CHRISTMAS! WE LOVE YOU! MERRY ',
      'CHRISTMAS! WE LOVE YOU! MERRY CHRISTMAS! WE LOVE ',
      'YOU! MERRY CHRISTMAS! WE LOVE YOU! MERRY CHRISTMAS! ',
      'WE LOVE YOU! MERRY CHRISTMAS! WE LOVE YOU! '
    ]],
    ['message', 'W'.repeat(240), 10, [...Array(6).fill('W'.repeat(38)), 'W'.repeat(12)]],
    ['message', 'Hi\n\n\n\n\n\n\n\nLove', 26, ['Hi', '', 'Love']],
    // Expected sizes and lines of Magento #37484's CardEmoji::substitute and CardTextFitter::fit with the same fonts.
    ['message', 'Merry Christmas! 🎄 We love you! ', 26, ['Merry Christmas! [E] We love ', 'you! ']],
    ['message', 'Merry Christmas! 🎄 We love you! '.repeat(4), 19, [
      'Merry Christmas! [E] We love you! Merry ',
      'Christmas! [E] We love you! Merry ',
      'Christmas! [E] We love you! Merry ',
      'Christmas! [E] We love you! '
    ]],
    ['message', 'Merry Christmas! 🎄 We love you! '.repeat(6), 16, [
      'Merry Christmas! [E] We love you! Merry Christmas! ',
      '[E] We love you! Merry Christmas! [E] We love you! ',
      'Merry Christmas! [E] We love you! Merry Christmas! ',
      '[E] We love you! Merry Christmas! [E] We love you! '
    ]],
    ['message', '🎄'.repeat(13) + '👩🏽‍💻', 26, ['[E]'.repeat(13), '[E]']],
    ['message', '🫪'.repeat(40) + 'END', 26, ['[B]'.repeat(32), '[B]'.repeat(8) + 'END']],
    ['from', 'Grandma', 27, ['— Grandma']],
    ['from', 'W'.repeat(20), 17, ['— ' + 'W'.repeat(20)]],
    ['code', 'W'.repeat(15), 13, ['W'.repeat(15)]],
    ['code', '0'.repeat(15), 22, ['0'.repeat(15)]]
  ])('fits %s %j like Magento', (name, value, size, lines) => {
    expect(fit(name, value)).toEqual({ size, lines });
  });

  it('counts the recipient\'s characters after substitution, before the comma', () => {
    const start = (name: string, format?: string) =>
      cardFieldStyle(exported.to, prepareCardValue('to', name, exported.to.fontFamily), undefined, format)?.start;
    expect(start('👨‍👩‍👧 Annabelle')).toBe(52);
    expect(fit('to', '👨‍👩‍👧 Annabelle').lines).toEqual(['[E] Annabelle,']);
    expect(start('👨‍👩‍👧 Annabellea')).toBe(52);
    expect(start('👨‍👩‍👧 Annabelleaa')).toBe(40);
    // The space before the selector stays after the selector disappears, so the name has thirteen characters.
    expect(start('Abcdefghijkl \uFE0F')).toBe(40);
    expect(fit('to', 'Abcdefghijkl \uFE0F').lines).toEqual(['Abcdefghijkl ,']);
    for (const name of ['👨‍👩‍👧 Annabelleaa', 'Abcdefghijkl \uFE0F']) {
      expect(start(name, 'petsies-3x2-v1')).toBe(52);
    }
  });

  it.each([
    ['$999.99', 99999, 25],
    ['$1,000.00', 100000, 20],
    ['$99,999.99', 9999999, 20]
  ])('fits the value %s', (value, cents, size) => {
    expect(fit('balance', value, cents)).toEqual({ size, lines: [value] });
  });

  it('keeps the space-joined size for many short lines and restores only the breaks that fit', () => {
    const text = Array(40).fill('Hi!').join('\n');
    const result = fit('message', text);
    expect(result.size).toBe(19);
    expect(result.size).toBe(fit('message', text.replace(/\n/g, ' ')).size);
    expect(result.lines.join('').replace(/\s+/g, '')).toBe('Hi!'.repeat(40));
    expect(result.lines[0]).toBe('Hi!');
    expect(result.lines.length).toBeGreaterThan(3);
  });

  it('takes family, size and starting ratios from the exported style', () => {
    expect(cardFieldStyle({ ...exported.message, fontFamily: 'MontserratBold' }, 'Merry Christmas,'))
      .toMatchObject({ family: 'MontserratBold', start: 26, size: 26, lineHeight: 38 });
    // A recipient size of 65 starts at round(65 × 40 / 52) = 50 for a long name and at 65 otherwise.
    expect(cardFieldStyle({ ...exported.to, fontSize: 65 }, 'Alexandria Smith')).toMatchObject({ start: 50, size: 65 });
    expect(cardFieldStyle({ ...exported.to, fontSize: 65 }, 'Sofia')).toMatchObject({ start: 65 });
    // An amount size of 30 starts at 24 from $1,000.
    expect(cardFieldStyle({ ...exported.balance, fontSize: 30 }, '$1,000.00', 100000)).toMatchObject({ start: 24 });
    expect(cardFieldStyle({ ...exported.balance, fontSize: 30 }, '$999.99', 99999)).toMatchObject({ start: 30 });
  });

  it('does not reduce the Petsies starting sizes for a long name or a $1,000 value', () => {
    const petsies = (name: string, family: string, size: number, lineHeight: number, width: number, height: number) =>
      ({ name, x: 0, y: 0, width, height, css: '', fontFamily: family, fontSize: size, lineHeight, color: '#000' });
    expect(cardFieldStyle(petsies('to', 'PlayfairDisplaySemiBold', 50, 60, 228, 29), 'Alexandria Smith', undefined, 'petsies-3x2-v1'))
      .toMatchObject({ start: 50, size: 50 });
    expect(cardFieldStyle(petsies('balance', 'MontserratSemiBold', 24, 30, 73, 15), '$1,000.00', 100000, 'petsies-3x2-v1'))
      .toMatchObject({ start: 24, size: 24 });
  });

  it('wraps a Petsies message with the Magento face advances', () => {
    const field = { name: 'message', x: 0, y: 0, width: 228, height: 50, css: '', fontFamily: 'MontserratRegular', fontSize: 23, lineHeight: 34, color: '#000' };
    const style = cardFieldStyle(field, '', undefined, 'petsies-3x2-v1');
    const result = style && fitCardText('Wishing you both a special day together!', style, field, advance);
    expect(result?.lines).toEqual(['Wishing you both a special day ', 'together!']);
  });

  it('draws only the five elements and only with an exported style', () => {
    expect(cardFieldStyle({ ...exported.to, name: 'title' }, '')).toBeUndefined();
    expect(cardFieldStyle({ ...exported.to, name: 'logo' }, '')).toBeUndefined();
  });
});
