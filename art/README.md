# App artwork and type

The stitched portraits and twelve objects were made for TapPostcard with OpenAI image generation. These are local, transparent WebP exports of the project's [original illustrations](../media/post/README.md). The production build embeds the artwork, envelope, wordmark, paper grain, stitched edge and fonts in the HTML.

- `room.webp` and `room-small.webp` show the family indoors. They have separate compositions for broad and narrow screens. The plane and its stitched flight path are inline SVG. Keep the people clear of both buttons at the 620 px breakpoint.
- `garden.webp` and `garden-small.webp` are the landscape used for practice photos and the illustrated walkthrough.
- `teatime.webp` accompanies the safety exercise. `workshop.webp` holds four patches for gestures, scam safety, plans and teaching, read left to right from the top.
- `family.webp` is the 860 × 716 portrait used on the classroom sheet.
- `park.webp` is the outing panorama. The home page and classroom sheet use different views of this illustration.
- `app-192.png`, `app-512.png` and `app-maskable.png` are opaque launcher icons. Regenerate them from `icon.svg` with `npm run icons`, then rebuild.
- `patches.webp` and `outing.webp` are 660 × 660 sprites. Read each from left to right, then top to bottom, in the matching `groups` order in [model.ts](../src/model.ts). Keep the complete square for each badge.
- `card-sc.woff` (TapPostcard SC) is a static subset of [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc) at weight 720. It covers the Chinese interface text.
- `card-latin.woff` (TapPostcard Rounded) is a static subset of [Fredoka](https://github.com/google/fonts/tree/main/ofl/fredoka) at weight 565 and width 100.

Both font subsets are renamed derivatives under the [SIL Open Font License 1.1](OFL.txt). FontTools was used to subset and instantiate the variable fonts. To extend the Chinese character set after editing the interface, run `python scripts/subset-sc.py /path/to/NotoSansSC-VF.ttf` with FontTools and a local Noto Sans SC variable font. The script keeps the existing coverage, includes new interface characters, and preserves the license and renamed family. The app uses the device's fonts for body text and missing characters. No external font host is required. Keep the license in both HTML builds and in the offline kit.
