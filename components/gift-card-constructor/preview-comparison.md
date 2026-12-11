# Comparing the Christmas preview with Magento's email image

The unit tests (`christmas-text-fit.spec.ts`) check the fitter against Magento's golden fixtures with the shipped
fonts. This manual check compares the rendered preview with images that Magento generates, for each of the five
`budsies-christmas-2026` designs. Run it in a development environment only; it creates gift card accounts.

## Inputs

| Design (image id) | Recipient | Sender | Value | Message |
| --- | --- | --- | --- | --- |
| 61 Layout A OG | `Sofia` | `Grandma` | 175 | `Merry Christmas, sweetie! Can't wait to see what you draw. Love you!` |
| 62 Snow Day light blue | `Alexandria-Rosie` | `Grandma & Grandpa Jo` | 1000 | 240 characters of prose, e.g. `Merry Christmas to our favorite little artist! We can't wait to see what you dream up this year. Draw anything you like - a dragon, a cat, a robot or a brand new friend - and Budsies will sew it just for you. Lots of love and hugs!` |
| 63 Snow Day navy | `SOFIA MARTINEZ` | `GRANDMA` | 50 | `Hi!` on ten lines |
| 64 Holly Jolly | `Emma` | `Mom` | 155 | `Merry Christmas!`, a blank line, `Love,`, `Mom` |
| 65 Candy Cane | `Max` | `Santa` | 2100 | 128 × `W` |
| 64 Holly Jolly | `Emma 🎅` | `Mom` | 155 | `Merry Christmas! 🎄 We love you! ` |
| 61 Layout A OG | `Sofia` | `Grandma` | 175 | 4 × `Merry Christmas! 🎄 We love you! `, then `❤️ ✨ 你好` |

Keep messages within the storefront's 240-character limit, or the two sides get different text.

## Steps

1. In Magento (Budsies store view), create a gift card account per row with that image, recipient name, sender name,
   message and initial value, and call `Amasty\GiftCard\Model\Image\EmailImageProvider::get($image, $code)` for it.
   The image is written to `pub/media/amasty/amgcard/image/generated_images_cache/<code>.jpg` (1813 × 1209).
2. On `/giftcards/`, choose "Other amount" with the same value, go to step 2, choose the design and enter the same
   recipient, sender and message. Screenshot `._preview .constructor-preview ._viewport` with a device scale factor of
   about 3.25 and scale it to 1813 × 1209.
3. Compare the two images: every field's position, font, size, colour, tilt, line breaks and punctuation must match.
   The code differs on purpose (`XXXX-XXXX-XXXX` in the preview), and Dompdf's baseline can sit about one pixel lower.
4. Delete the test accounts.

The last two rows use characters the Montserrat faces lack. Dompdf advances each such character by a space but
prints a run of them as .notdef boxes 500 units apart, one per UTF-16 unit, so the boxes overlap the next text; the
preview must show the same boxes and line breaks, not emoji from a fallback font.

Result for #37353 (2026-12-11): all seven cases matched in size, lines and punctuation.
