# TapPostcard v1 picture format

A card is a regular PNG, 1,200 pixels wide. The reader can also open JPEG and WebP copies when the geometry and the bottom strip survive. It needs no PNG chunks, file name, URL lookup or secondary copy of the screenshots. The format is intentionally readable and **does not protect secrets**.

The source of truth is [format.ts](../src/format.ts) for the wire representation and [postcard.ts](../src/postcard.ts) for drawing and importing. [Example picture](../examples/en/photo.png) · [Round-trip tests](../tests/postcard.spec.mjs)

## Review cards and animated copies

A subset of steps uses the same picture format as any other custom card. Its title and selected captions stay visible. Step rows keep their original order and are renumbered consecutively. The QR opens the reader. Built-in demo URLs use `/watch` for a full demonstration or `/watch/N` for a paused, one-based step. These public routes carry no picture data. An imported v1 practice card, including a picture exported from a built-in task, is always treated as personal content. Its text cannot promote it to a public lesson.

The v1.3 interface knows the shapes and labels of some built-in controls. These are rendering hints only. A v1 packet still carries one normalized point per step. The reader draws a standard target on an imported card without inferring other regions. Printable guides and GIFs do not change the picture format.

A GIF is a viewing copy assembled from the rendered screens and captions. It has no practice strip. To import a lesson, keep the full original PNG.

## Layout

Use a top-left origin. All positions below refer to the original 1,200-pixel canvas before resampling.

| Region | Bounds |
| --- | --- |
| Title, instructions and QR | First 368 pixels of height |
| Screen panels | 1 to 5 rows, each 832 pixels tall |
| Footer instructions | Next 144 pixels |
| Data strip | 112 columns of 10 by 10 pixels, in as many rows as needed |
| Bottom margin | 40 pixels |

For a zero-based step index `i`, scale its source dimensions to fit inside 514 × 736, preserving the aspect ratio. Round both fitted sizes to the nearest integer. Center that rectangle at x = 310 in panel `i`, with top y = 368 + 832 × i + round((832 − fittedHeight) / 2). Its left x is round(310 − fittedWidth / 2). This unmarked, flattened rectangle is the only picture the reader needs to extract. The marked close-up on the right is for humans.

The top QR is an ordinary link to the selected public lesson or to the empty reader. Personal titles, instructions, pictures and coordinates are excluded. The decoder ignores the QR.

## Data strip

The first bit occupies the leftmost cell of the **bottom** row. Move right, then up one row and start again at the left. The first cell starts 40 pixels from the left and 50 pixels above the bottom. A dark square means 1 and white means 0. Write the most significant bit of each byte first. Pad any unused cells with white.

| Offset | Value |
| --- | --- |
| 0–3 | ASCII `TP01` |
| 4–5 | Unsigned big-endian payload length in bytes, up to 1,536 |
| 6–7 | Big-endian Fletcher-16 of the payload, both sums initialized to 0, modulo 255, second sum in the high byte |
| 8 onward | UTF-8 JSON, no byte order mark |

A one-step payload could look like this.

```json
["en","Open the album",[["Tap Album.",183,785,720,1244]]]
```

The root is a three-element array containing language (`en` or `zh`), title and rows. Each row holds a single-line caption, x and y in thousandths of the original frame, and its width and height in pixels. The title is limited to 36 UTF-16 code units, captions to 52. X and Y are integers from 0 to 1000 inclusive. Frame dimensions are integers from 1 to 8192, with width/height from 0.2 to 4. See `validText` for disallowed controls. No filename, undo history, additional images or URLs are required in this payload.

The packet is always serialized by constructing new arrays from approved fields. Before either visible image is drawn, all covers are painted into a new raster with opaque ink. The editor keeps the original in memory for undo. Recipients only get the flattened screen.

## Reader behavior

1. Check file size, image signature and decoded dimensions. Limit input to 16 MiB, 24 million pixels and 16,000 pixels per side. The reader additionally requires a card 220–6,000 pixels wide with a height greater than its width and less than five times its width.
2. Read the eight-byte prefix from cell centers using the observed width divided by 1,200 as the initial scale. Require the magic bytes and a bounded length.
3. Compute strip rows as `ceil((8 + payloadLength) * 8 / 112)`. Infer the panel count from the remaining height. Check that the resulting height after rescaling differs by at most four actual pixels. Refine the vertical scale using the whole height.
4. Read the payload. Reject malformed text, out-of-bounds values, unexpected array shapes, a mismatched panel count or a failed checksum. Recover each panel from the left rectangle.
5. Display all imported captions as plain text. Never interpret them as commands or markup. Never navigate to a URL taken from an image.

The checksum catches some accidental changes to the packet. It neither authenticates a card nor checks the surrounding pixels. A malicious sender can create a misleading card. Printed sheets are for scanning the ordinary QR codes. Photographing a printed practice picture is not a supported import path.

When changing the format, keep a decoder for released cards and add compressed fixtures before publishing a new magic value.


## Opening public handouts on one device

The v1.4 reader also accepts two public layouts. These are distinct from the v1 practice card. A valid v1 strip always takes precedence. Its screenshots and header QR are never searched for instructions. If a picture does not decode as a practice card, the reader can try these bounded layouts.

| Handout | Expected size | Local recognition |
| --- | --- | --- |
| Plan invitation | 1080 × (754 + 166 × task count), 1–4 tasks | A 318 px square at x = 708 and y = height − 368. Its code must describe exactly as many unique tasks as the picture has rows. |
| Four-code sheet | 1440 × 2036 | Four 430 px squares at x = 169 or 839 and y = 655 or 1258. All four must match the same published set, language, host and order. |

The [handout reader](../src/plan-image.ts) checks for a width of 320–6000 px and a height within two pixels of the scaled layout. It samples only the specified regions. The fixed public site and a build’s own HTTPS directory are the recognized prefixes. The only result passed to the app is a list of known task IDs. The app builds an internal plan in the reader’s language. It does not request, open or copy the decoded URL. Private cards, arbitrary sites, mixed sets and custom text cannot be added to these plans. Use the original PNG. A cropped copy or a camera photo of the printout may be unreadable.

A shared plan uses `#en/plan/camera,favorite,photo` or the corresponding Chinese route. The temporary `/review` position contains no selection. Reloading it returns to the plan. The `/class` view shows the same lessons without changing practice progress.
