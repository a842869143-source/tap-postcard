# README artwork

These files support the [Chinese](../../README.md) and [English](../../README.en.md) repository pages. The offline app does not load them.

| Files | Source and purpose |
| --- | --- |
| `together-*.webp` | The README opens the three-lesson photo plan. Each frame shows a real practice screen from that plan. The desktop and mobile compositions are separate. |
| `gestures-*.webp`, `safety-*.webp`, `plan-*.webp`, `teach-*.webp` | Four linked activities using the app's felt icons and localized labels. |
| `reminders-*.webp` | The safety exercise, captured before any choice. The messages are fictional. |
| `park-*.webp` | A four-tap photo lesson in a felt sunflower garden. Each animation uses nine frames from the actual practice flow, with a separate layout for narrow screens. Only the phone and its caption change. |
| `cover-*.webp` | A still of the last task in the photo plan for readers who prefer reduced motion. Place the narrow, reduced-motion source first in each picture. |
| `photo-*`, `call-*`, `type-*`, `alarm-*` | Four linked tickets, one per task. Check that the step counts in the artwork and alternative text match the lessons. |
| `weather-*`, `bus-*`, `camera-*`, `favorite-*` | Four outing tickets. The offline home page supplies the labels, counts, colors and badges during `npm run showcase`. |
| `handbook-*.pdf` | Eight one-page A4 guides from the print layout. Run `npm run examples` to regenerate and `npm run verify:materials` to decode the printed codes. |
| `handbook-*.webp` | The public bus lesson in print preview, surrounded by the original park artwork. |
| `review-*.webp` | The actual third photo demo step and the last two steps selected for review. Run `npm run showcase` after building for the separate wide and narrow panels in both languages. |
| `make-*.webp` | The current editor after reopening the single-step sunflower sample. Regenerate with `npm run showcase`. Link them to the full PNG below. |
| `sunflower-*.png` | One-step cards exported by the app using the fictional photo album. Open each PNG in the reader and tap the sunflower in the top row. The QR code opens the reader in the corresponding language. Preserve the entire card, including the strip of squares. |
| `class-*.webp` | A preview of the cut-out cards in the printable PDF. |
| `lesson-cards-*.pdf` | Four take-home cards per A4 page. Each QR code and PDF link opens the same built-in lesson. Check both the language and task after changing a route. |
| `practice-*.gif`, `practice-*.webp` | Optional close-ups of the photo lesson and a still of the final step. |
| `strip-*.webp` | A detail from each [sample postcard](../../examples) showing why its bottom edge matters. Import the complete example PNG to practice. |

The felt characters, objects, room and garden backgrounds were made for TapPostcard with OpenAI image generation. The screens and exported cards use only fictional content from [lessons.ts](../../src/lessons.ts) and [outing.ts](../../src/outing.ts). Display lettering uses [Fredoka](https://github.com/google/fonts/tree/main/ofl/fredoka) and [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc). The app ships its own [illustrations and font subsets](../../art/README.md) for offline use.

When updating the artwork, check the repository home and the English file view separately. The sidebar leaves different amounts of room for the two pages. Test narrow and wide windows, light and dark themes, and reduced motion. Open each ticket and confirm the language and lesson. Keep private screenshots out of the repository.
