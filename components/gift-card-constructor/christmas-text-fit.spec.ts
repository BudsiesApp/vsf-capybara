import { readFileSync } from 'fs';
import { join } from 'path';
import { brotliDecompressSync } from 'zlib';
import {
  christmasFieldStyle,
  christmasFieldText,
  fitChristmasText
} from 'src/modules/gift-card/helpers/christmas-text-fit';
import { hasChristmasGlyph } from './christmas-charset';
import { measureChristmasGlyph } from './christmas-glyphs';

const files: Record<string, string> = {
  MontserratExtraBold: 'Montserrat-ExtraBold.woff2',
  MontserratMediumItalic: 'Montserrat-MediumItalic.woff2',
  MontserratSemiBold: 'Montserrat-SemiBold.woff2',
  MontserratBold: 'Montserrat-Bold.woff2'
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
const advance = measureChristmasGlyph;
const boxes: Record<string, { width: number, height: number }> = {
  to: { width: 205, height: 30 },
  message: { width: 205, height: 56 },
  from: { width: 205, height: 19 },
  balance: { width: 58, height: 22 },
  code: { width: 115, height: 14 }
};
const fit = (name: string, value: string, balance?: number) => {
  const style = christmasFieldStyle(name, value, balance);
  const result = style && fitChristmasText(christmasFieldText(name, value), style, boxes[name], advance);
  if (!result) throw new Error(`${name} does not fit`);
  return { size: Math.round(result.fontSize * 1200 / 580), lines: result.lines };
};
const mixed = 'Merry Christmas! We love you! '.repeat(8);

describe('Christmas preview text fitting with the shipped fonts', () => {
  it('reads the same advances as the Magento source faces', () => {
    expect(advance('MontserratExtraBold', 'W')).toBeGreaterThan(advance('MontserratExtraBold', 'i'));
    expect(advance('MontserratMediumItalic', ' ')).toBeGreaterThan(0);
  });

  it('knows the code points of every shipped face, as Dompdf does', () => {
    for (const { codes } of Object.values(fonts)) {
      const shipped = new Set(codes);
      const differing = [];
      // U+0000 maps to .notdef, which Dompdf lists as a zero-width character.
      for (let code = 1; code < 0x10000; code++) {
        if (hasChristmasGlyph(String.fromCodePoint(code)) !== shipped.has(code)) differing.push(code);
      }
      expect(differing).toEqual([]);
    }
    expect(hasChristmasGlyph('🎄')).toBe(false);
  });

  it('advances a character the face lacks by a space, as Dompdf does, not by the fallback font', () => {
    for (const family of Object.keys(files)) {
      for (const char of ['🎄', '\ufe0f', '你', '\u2764']) {
        expect(advance(family, char)).toBe(advance(family, ' '));
      }
    }
    expect(advance('MontserratBold', '\t')).toBe(0);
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
    ['message', 'Merry Christmas! 🎄 We love you! ', 26, ['Merry Christmas! 🎄 We love you! ']],
    ['message', 'Merry Christmas! 🎄 We love you! '.repeat(4), 19, [
      'Merry Christmas! 🎄 We love you! Merry ',
      'Christmas! 🎄 We love you! Merry Christmas! ',
      '🎄 We love you! Merry Christmas! 🎄 We love ',
      'you! '
    ]],
    ['message', 'Merry Christmas! 🎄 We love you! '.repeat(6), 16, [
      'Merry Christmas! 🎄 We love you! Merry Christmas! 🎄 ',
      'We love you! Merry Christmas! 🎄 We love you! Merry ',
      'Christmas! 🎄 We love you! Merry Christmas! 🎄 We ',
      'love you! Merry Christmas! 🎄 We love you! '
    ]],
    ['from', 'Grandma', 27, ['— Grandma']],
    ['from', 'W'.repeat(20), 17, ['— ' + 'W'.repeat(20)]],
    ['code', 'W'.repeat(15), 13, ['W'.repeat(15)]],
    ['code', '0'.repeat(15), 22, ['0'.repeat(15)]]
  ])('fits %s %j like Magento', (name, value, size, lines) => {
    expect(fit(name, value)).toEqual({ size, lines });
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

  it('shows full-length real text with a 16-character recipient and 20-character sender in both cases', () => {
    for (const transform of [(text: string) => text, (text: string) => text.toUpperCase()]) {
      expect(fit('to', transform('Alexandria Smith')).lines).toEqual([transform('Alexandria Smith') + ',']);
      expect(fit('from', transform('Grandma and Grandpa!')).lines).toEqual(['— ' + transform('Grandma and Grandpa!')]);
      expect(fit('message', transform(mixed)).lines.join('')).toBe(transform(mixed));
    }
  });
});
