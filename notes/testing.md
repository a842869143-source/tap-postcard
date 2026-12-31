# Testing and limits

## Reproduce the checks

Start with Node.js 22.18 or newer and npm. The project binds the development and test server to loopback.

```sh
npm ci
npx playwright install chromium webkit
npm run check
```

The default tests use Chromium or a standard Windows Chrome installation if present. Set `TEST_ENGINE=webkit` to repeat browser checks with Playwright WebKit. An optional `TEST_BROWSER` sets the path to the matching executable. For example, in PowerShell after installing Playwright browsers, run the following.

```powershell
$env:TEST_ENGINE = 'webkit'
npm run e2e
```

Run `npm run examples` after a build to export the included fictional cards, re-open them in isolated offline tabs and render the classroom PDFs. This step uses Chromium. Run `npm run demo` to capture the current release walkthrough from those example cards. Run `npm run showcase` to render bilingual [README panels](../media/post/README.md), including the responsive three-scene covers. The animation commands also need ffmpeg with GIF, H.264 and animated WebP output. `python scripts/pack.py` uses Python 3's standard library to bundle the offline HTML, exercise images, instructions and PDFs. Use `python scripts/pack.py --release` after generating the two MP4 files to also produce a list of SHA-256 checksums. None of these steps publishes anything.

## Version 1.4.0 test notes

All 41 Node tests passed. On Windows, Chrome passed 97 browser tests. Playwright WebKit passed 96 and skipped the Chromium-only test that injects a multi-touch sequence through the DevTools Protocol. These are browser and emulated phone checks. Physical phones, assistive hardware, paper scans, chat services and classroom use still need hands-on testing.

- [Plan tests](../tests/plan.spec.mjs) open a saved invitation and both four-code sheets offline on the same device. They check the order, language, invalid or mixed codes, separate progress, selected retries and what goes into the reply and link. [Classroom tests](../tests/classroom.spec.mjs) check hidden answers, keyboard navigation, the take-home code and the return to practice.
- [Gesture tests](../tests/gestures.spec.mjs) cover all four exercises, paused motion, one-tap alternatives and canceled touches. In a separate Chrome replay, 11 of 20 quick taps on Next after a swipe were initially missed. After the fix the same scenario advanced correctly 24 times in 24 attempts. [Safety tests](../tests/safety.spec.mjs) cover both choices, explanations, local retries and the printable reminder.
- [Cropping](../tests/crop.spec.mjs) and [picture transport](../tests/transport.spec.mjs) cover clipping, keeping covers and targets aligned, undo, masked pixels, original edge colors and a second export. The five-step JPEG test below still read 24 of 27 copies per engine. Keep the complete PNG.
- In a separate offline check, each engine read 18 v1.3.1 cards in the new reader, the 18 new cards in v1.3.1 and the 18 new cards in the new reader. Titles, first instructions and step counts matched. This comparison covers the existing **card** format. Opening an invitation or a four-code sheet as a plan needs v1.4.0 or later.
- A separate layout sweep in each engine covered 30 views, 20 viewports from 320 × 568 to 1920 × 1080 including landscape, two languages and two text sizes. The 2,400 cases per engine reported no horizontal overflow or undersized visible controls under the selected checks. This does not measure legibility for individual readers.
- On loopback, the v1.3.1 offline cache updated to v1.4.0 in both engines. The open page stayed in place until reload. The new cache contained only six public files. Five routes reopened offline. [Journey tests](../tests/journey.spec.mjs) also check all four shortcuts and the offline status shown when a cached file is missing.

### Check the finished classroom files

After `npm run examples`, run `npm run verify:materials`. This optional release check requires Poppler's `pdfinfo` and `pdftoppm` on PATH and the same Chromium browser as the example generator. It reads the delivered PNG files, renders the PDFs at 144 dpi and decodes QR pixels in a separate offline page. It compares 78 QR targets and 42 PDF link annotations with the public language and lesson routes. These include the two one-step samples, which must point to the reader, both plan invitations and both one-page safety reminders. Keep a physical scan test on the release checklist when a printer and phone are available.

## Version 1.3.1 test notes

The release passed 22 Node tests and 63 Playwright tests in each of Chrome and Playwright WebKit on Windows. The mobile viewports use browser emulation. These checks do not establish real iOS or Android installation behavior, physical print quality, accessibility with assistive hardware or learning outcomes in families.

- [Outing](../tests/outing.spec.mjs) and [target tests](../tests/outing.test.mjs) cover touch, wrong adjacent controls, zoom coordinate mapping, voice fallback, tab-only resume and a short landscape viewport. [Help tests](../tests/share.spec.mjs) send no messages. They check the copied public step link in a separate tab, malformed steps and the absence of private captions and links. A shared chapter may differ from the actual practice destination. Regression assertions compare the button caption and destination for a fresh learner, a returning learner and a short review.
- [Editor tests](../tests/editor-upgrade.spec.mjs) and [history tests](../tests/history.test.mjs) cover undo boundaries, native input composition, duplication, reordering, repeated masks, painted pixel checks and interrupted edits. [Paper tests](../tests/guide.spec.mjs) cover one to five steps, check boxes, focus return, original screen coordinates, flattening and review subsets.
- [Accessibility tests](../tests/accessibility.spec.mjs) run axe on 18 views across two flows. The small English print button now includes the visible word “Print” in its accessible name.
- A separate browser layout sweep covered both home screens and 28 demo steps, Chinese and English, both text sizes and 14 viewports from 320 × 568 to 1600 × 1000. Each engine checked 1,680 combinations for horizontal overflow, selected label clipping and overlap between the magnifier and marked target. No violations were observed in this sweep.
- For compatibility, each browser read the eight original task PNGs from each of the v1.0.0, v1.1.0 and v1.2.0 Git tags. The v1.2.0 reader also recognized all 16 current task PNGs. The check compared step counts with networking disabled. The five-step JPEG stress test read 24 of 27 copies in each engine. The three 720 px long-edge copies are too narrow. Send the original PNG file.
- The standalone file includes pictures, fonts, lessons and the PNG worker. The web cache contains only the HTML shell, manifest, SVG and three launcher PNGs. [Offline tests](../tests/journey.spec.mjs) reopen the three app shortcuts after disconnecting the test context.

## Version 1.2 test notes

All nine unit tests passed. The 34 browser tests passed in both Chrome and Playwright WebKit on Windows. These were isolated test profiles, with simulated phone viewports. No physical iPhone or Android device or messaging service was tested.

- [Demo and review tests](../tests/rehearsal.spec.mjs) check the return step, hidden circles, reduced motion, pause, replay, clipboard paste, selected steps in an exported PNG and GIF-only fallback. Sharing and clipboard writes are intercepted without sending files to anyone.
- [Sharing codes](../tests/sheet.spec.mjs) are rasterized and read back for both languages, four tasks and two destinations. Keeping the preview height stable prevented the mode selector from moving under a pointer during loading.
- [Layout tests](../tests/appearance.spec.mjs) cover small, large-text and landscape screens. A separate sweep checked all 14 built-in steps at 16 viewport sizes, in two languages and both text sizes. The final 896 states had no horizontal overflow, blocked targets or undersized player buttons under those checks. Automated accessibility checks are a starting point for hands-on testing.
- In Chrome, the isolated offline GIF test decoded both frames of a one-step synthetic card. The colored test patch was absent after masking. This checks a known rectangle. Users must verify their own covers, titles and instructions.
- An offline check opened all ten included single-task PNGs in both the 1.1 and 1.2 readers, comparing first instructions and step counts. The 1.1 reader also opened a new two-step review PNG in the intended order. All eight exported GIFs decoded at 640 × 936 with two frames per step.
- The five-step JPEG transport test below again read 24 of 27 copies in each engine. The three copies with a **720 px long edge** were only 176 px wide and failed. Share the original complete PNG.

## Version 1.1 test notes

Six unit tests passed. All 24 browser tests passed in both Chrome and Playwright WebKit on Windows, including the checks in [appearance.spec.mjs](../tests/appearance.spec.mjs). The tests cover loading the local artwork and fonts, the lifetime of a completion check and the position of a magnified target while it animates.

For release review, each engine also rendered 522 combinations of 29 viewport sizes (320 to 1,670 CSS pixels wide), two languages and the home, photo, reader, maker start and classroom pages. Both text sizes were checked wherever the toggle is present. There was no horizontal page overflow or clipping of the practice controls. Short screens can still require vertical scrolling. Long English task names can use two lines.

The v1.0 reader at `c07aad9` opened all eight new sample cards offline in Chrome. The v1.1 reader opened all eight previous samples. These checks inspected the first picture and step count. The JPEG results below were also reproduced in both engines. Individual phone models and messaging apps were outside these tests.

## Version 1.0 test notes

Local Windows runs used Chrome 159 and Playwright WebKit 27.2, with touch emulation and viewport checks from 320 to 1,392 CSS pixels wide. All six unit tests and the 20 browser checks in each engine passed. These are software tests, not trials on a physical phone or with families.

| Area | What the test actually checks |
| --- | --- |
| Practice | Four full tap sequences, hiding cues, misses, local retry, zoom, help, keyboard activation and no fallback to a remote voice |
| Creation | Synthetic screenshot, two-corner and drag redaction, preview, consent control, actual PNG download, re-import, masked pixel and remix |
| Delivery | Stubbed share sheet and clipboard, public routes without personal data, image-only payload and conditional download UI |
| Local use | Portable file with network disabled, offline refresh after service worker readiness, public cache key inventory |
| Accessibility | axe-core checks on seven UI states plus manual visual inspection. No certification of conformance |
| Printing | Four QR destinations per language, one A4 page in Chromium and manual rendering of the resulting PDFs |

The UI tests never send messages or inspect the user's clipboard. System speech, native share destinations, real print hardware, third-party webviews, screen readers and individual versions of messaging apps need separate device testing.

## How small can a card get?

The transport test uses one synthetic five-step lesson with Chinese captions. It resizes the whole image once with the browser canvas and encodes it as JPEG. Success requires all captions, five steps, title and tap positions within 0.001 of the originals. It does not measure picture legibility or whether a phone camera can read the QR code.

| Long edge, pixels | JPEG quality inputs | Chrome | WebKit |
| --- | --- | --- | --- |
| 2560, 2048, 1920, 1600, 1440, 1280, 1080, 960 | 0.82, 0.55, 0.35 | 24 of 24 read | 24 of 24 read |
| 720 | Same three | 0 of 3 read | 0 of 3 read |
| 70 px removed from bottom of original | PNG | Rejected | Rejected |

An earlier 8-pixel-cell prototype rejected all three 1080-pixel variants. The published layout uses 10-pixel cells. At 720 pixels on the long edge this particular card was only 176 pixels wide, below the 220-pixel reader limit. Other text lengths, step counts, resizing kernels, low quality, overlays and repeated forwarding can change the result. The original PNG remains the best way to share a personal card. The test writes the individual outcomes under `dist/qa/`.

Another test covers cards with one, three and five panels as PNG, two resized JPEG variants and a WebP encoding request. It checks the recovered caption, a covered area and a visible target, and decodes the reader QR separately. A browser may fall back to PNG for unsupported canvas encodings.

## When trying a real device

1. Begin with a public practice link. Check if the last tap feels safe and the circles can be hidden.
2. Use the sample editor to make a fictional card. Send a copy to yourself or a willing partner. Record where saving and selecting a picture become confusing.
3. Repeat with the original file if the chat app recompressed it. Compare pixel dimensions. Never put a private screenshot in an issue.
4. If offline use matters, load the portable file separately. The web cache can be unavailable or evicted.
