# NewLine 2027

Landing page for Hackerspace Gent's NewLine event, a show and tell for hackers and makers.

**21-22-23 May 2027** at Hackerspace Gent

## Look

Follows the "xxd -strata" poster: a light grey hexdump, hot pink (`#ff2e6e`), pixel type, and a QR code made of QR codes.

- The hero is a hexdump drawn on canvas (`dump.js`). It dumps the mini-code id table in layers (xxd, the code's rows as bits, uppercase hex, plain text) and dissolves into the white page. The NEWLINE logo is a set of grid cells filled pink; text elements marked `data-clear` punch a hole in the dump
- Below it, the big code (`mosaic.js`): a version 1 QR (21x21, ECC L) for `HTTPS://NEWLINE.GENT`, where every module is itself a code for `HTTPS://NEWLINE.GENT/<id>` (id = module index in base 36, `00`..`c8`). Hover or tap a module to see its code
- Those `/<id>` paths do not exist: GitHub Pages serves `404.html`, which turns them into a "found code" page and counts found codes in localStorage
- Headings and the date use pixel type (`PX` in `codes.js`, glyphs from `blockfont.js`), everything else is JetBrains Mono (self-hosted in `fonts/`, OFL)

## Tech

- Static HTML/CSS/JS, no build process
- qrcode-generator 1.4.4 from cdnjs
- Live schedule pulled from pretalx (`schedule-data.js`)

Serve the folder over http (VS Code Live Server, `python -m http.server`, GitHub Pages). `python -m http.server` does not serve `404.html` for unknown paths, so the found-code page only works on Pages (or open `/404.html` directly).

## Files

- `index.html`, `style.css`, `script.js`: the landing page (decode effect, schedule, DJs, map)
- `codes.js`: the codes (big and mini), the id table, found-code storage, and the pixel type renderer
- `dump.js`: the hexdump hero and the dissolving strip at the bottom
- `mosaic.js`: the code made of codes and its readout
- `404.html`: not found, or a found code
- `blockfont.js`: 5x7 glyph table
- `schedule.html`, `upnext.html`, `schedule.css`: full schedule and "up next" screen for on site (old look, not redesigned yet)
- `newline-2027.ics`: calendar file
