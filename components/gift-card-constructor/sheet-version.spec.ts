import { existsSync } from 'fs';
import { join } from 'path';
import { EMOJI_SET } from 'src/modules/gift-card/helpers/card-emoji';

const fonts = join(__dirname, '../../assets/fonts/gift-card');

describe('Gift card emoji sheets', () => {
  it.each(['avif', 'webp'])('ships the %s sheet of the version the app indexes', extension => {
    expect(existsSync(join(fonts, `emoji-${EMOJI_SET.version}.${extension}`))).toBe(true);
  });
});
