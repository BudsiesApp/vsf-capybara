# Gift card preview fonts

The Christmas gift card preview (`budsies-christmas-2026` rendering profile) must measure and draw text with the same
faces as Magento's email image. These files are lossless WOFF2 conversions of the Montserrat files bundled in Magento
module `Budsies_GiftCard` (`view/base/web/fonts/`, added in #37352), licensed under the SIL Open Font License (`OFL.txt`).

| WOFF2 | Source TTF | Source SHA-256 |
| --- | --- | --- |
| `Montserrat-ExtraBold.woff2` | `Montserrat-ExtraBold.ttf` | `d3ac6a843d3ba6d5cafd44cf39e437055c8aed7e261010f595f57d3c7b3e2c1b` |
| `Montserrat-MediumItalic.woff2` | `Montserrat-MediumItalic.ttf` | `b544641c1fde7c5228a26ddade08870a9c1dc7426446828fc8aa8acab2521a45` |
| `Montserrat-SemiBold.woff2` | `Montserrat-SemiBold.ttf` | `b4e1563393d73fdff491a869441245aef31add2ec03d9c97a6dae4de07c52fd0` |
| `Montserrat-Bold.woff2` | `Montserrat-Bold.ttf` | `bc6e854971cea46b463be6f9eef4d9cd52f51cfc1fc0dd90c9d3e6483dc0ec61` |

Conversion, without subsetting:

```sh
uvx --with brotli --from fonttools fonttools ttLib.woff2 compress -o Montserrat-Bold.woff2 Montserrat-Bold.ttf
```

After conversion, every table except the reconstructed `glyf`/`loca`/`head` is byte-identical to the source, and the
glyph set, outlines and `hmtx` advances are unchanged. Replace these files only together with Magento's fonts, then
rerun `christmas-text-fit.spec.ts`, which fits Magento's golden fixtures with the advances read from these files.
