# TapPostcard

**Turn phone screenshots into a picture your family can practice on.** Read the picture as a visual guide, or open it in TapPostcard and try the taps. Even Send is simulated.

**[Try sending a photo](https://a842869143-source.github.io/tap-postcard/#en/photo)** · [Make a card](https://a842869143-source.github.io/tap-postcard/#en/create) · [Open a picture](https://a842869143-source.github.io/tap-postcard/#en/open) · [Offline HTML](https://github.com/a842869143-source/tap-postcard/releases/latest/download/TapPostcard.html) · [简体中文](README.md)

[![A saved picture becomes a practice session. Try the plus button, album, sunflower and Send, then try again with the circles hidden.](media/demo-en.gif)](https://a842869143-source.github.io/tap-postcard/#en/photo)

## Send someone a first lesson

| Task | Link to practice | Printable picture |
| --- | --- | --- |
| Pick a photo and tap Send | [Try it](https://a842869143-source.github.io/tap-postcard/#en/photo) | [Four steps](examples/en/photo.png) |
| Start a video call | [Try it](https://a842869143-source.github.io/tap-postcard/#en/call) | [Three steps](examples/en/call.png) |
| Increase the text size | [Try it](https://a842869143-source.github.io/tap-postcard/#en/type) | [Four steps](examples/en/type.png) |
| Set a 7 am alarm | [Try it](https://a842869143-source.github.io/tap-postcard/#en/alarm) | [Three steps](examples/en/alarm.png) |

These screens are original illustrations. Real phones and apps differ. Follow the circles, hide them on the next round, or retry just the tricky steps. There is no score or timer. Zoom in for a closer look or copy a question to send to someone you trust.

For a library, class or kitchen wall, [print a one-page sheet](https://a842869143-source.github.io/tap-postcard/#en/sheet) or [save the four codes together](examples/en/classroom.png). First-time visitors need internet. For offline sessions, bring the [starter kit](https://github.com/a842869143-source/tap-postcard/releases/latest/download/TapPostcard-kit.zip).

## Match the phone they use

1. [Make a card](https://a842869143-source.github.io/tap-postcard/#en/create). Pick one screenshot before each tap, up to five steps. You can try the example pictures first.
2. Cover private details by dragging a rectangle or tapping opposite corners. Mark a spot on each screen and write a short instruction.
3. Preview the taps. Review the entire picture, including close-ups and captions.
4. Send the original PNG and the text from **Copy instructions**. The recipient saves the whole picture and [opens it here](https://a842869143-source.github.io/tap-postcard/#en/open).

The QR on a personal card opens the reader. The link alone does not carry the screenshots. Preserve the bottom strip. If a messenger crops or heavily compresses a card, ask for the original file. You can still read it as an ordinary picture.

## What makes the picture reusable?

Each panel pairs an unmarked screenshot with a circled close-up. The visible strip along the bottom carries the title, instructions, frame sizes and tap positions. The reader reconstructs each screen from the visible pixels, so it can hide hints without needing a second copy of the lesson. This works without a hosted database or PNG metadata.

[Open format](notes/format.md) · [Tests and limits](notes/testing.md) · [Design research in Chinese](notes/design.zh-CN.md)

## Privacy and limits

- The app handles screenshots in browser memory. It has no accounts, backend, analytics or remote speech integration. Read-aloud uses only voices the browser identifies as local. GitHub Pages receives ordinary requests when serving the website.
- Masks are painted into the picture before rendering both the frame and its close-up. **Redaction is manual.** Check every panel before sharing. Anyone with a copy can read the captions and uncovered pixels. The strip is unencrypted. Refreshing or closing the tab discards the in-memory draft.
- Practice only with trusted people. Skip payments, passwords, codes, identity documents and remote control. A picture cannot establish who made it or whether the instructions are safe.
- One tap per step. No real calls, app control, gestures or text entry. Sharing, saving and opening local HTML files depend on the browser and messaging app.

## Develop

Node.js 22.18+ and npm. A static build is included. Run `npm start` to preview it at [127.0.0.1:4186](http://127.0.0.1:4186). To edit the app, run `npm ci`, then `npm run dev`.

`npm run build` generates the Pages site in `docs/` and the portable `dist/TapPostcard.html`. See [testing](notes/testing.md) and [contributing](CONTRIBUTING.md) for browser setup, translations, sample lessons and format tests.

[MIT](LICENSE) · [Safety and privacy](SECURITY.md) · [Changelog](CHANGELOG.md)
