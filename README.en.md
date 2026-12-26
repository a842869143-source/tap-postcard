<p align="center">
  <a href="https://a842869143-source.github.io/tap-postcard/#en/photo">
    <picture>
      <source media="(max-width: 600px)" srcset="media/post/cover-en-small.webp">
      <img width="100%" src="media/post/cover-en.webp" alt="TapPostcard. Teach phone skills with a picture. Try sending a photo.">
    </picture>
  </a>
</p>

<p align="center">
  <strong>A picture you can practice on.</strong><br>No sign-up or image upload.
</p>

<p align="center">
  <a href="https://a842869143-source.github.io/tap-postcard/#en">Open app</a> · <a href="https://a842869143-source.github.io/tap-postcard/#en/create">Create</a> · <a href="https://a842869143-source.github.io/tap-postcard/#en/open">Open</a> · <a href="https://github.com/a842869143-source/tap-postcard/releases/latest/download/TapPostcard.html">Offline</a> · <a href="README.md">中文</a>
</p>

<p align="center">
  <a href="https://a842869143-source.github.io/tap-postcard/#en/photo"><picture><source media="(max-width: 535px), (min-width: 768px) and (max-width: 900px)" width="44%" srcset="media/post/photo-en.webp"><img width="24%" src="media/post/photo-en.webp" alt="Send a photo in four steps"></picture></a><a href="https://a842869143-source.github.io/tap-postcard/#en/call"><picture><source media="(max-width: 535px), (min-width: 768px) and (max-width: 900px)" width="44%" srcset="media/post/call-en.webp"><img width="24%" src="media/post/call-en.webp" alt="Start a video call in three steps"></picture></a><a href="https://a842869143-source.github.io/tap-postcard/#en/type"><picture><source media="(max-width: 535px), (min-width: 768px) and (max-width: 900px)" width="44%" srcset="media/post/type-en.webp"><img width="24%" src="media/post/type-en.webp" alt="Enlarge text in four steps"></picture></a><a href="https://a842869143-source.github.io/tap-postcard/#en/alarm"><picture><source media="(max-width: 535px), (min-width: 768px) and (max-width: 900px)" width="44%" srcset="media/post/alarm-en.webp"><img width="24%" src="media/post/alarm-en.webp" alt="Set a 7 am alarm in three steps"></picture></a>
</p>

<p align="center">Pick a stamp to try a lesson.</p>

## Send Alex a sunflower

[Start the lesson](https://a842869143-source.github.io/tap-postcard/#en/photo) and follow the circles all the way to **Send**. Alex won’t receive a photo. Try again with the circles off, or repeat just the steps that gave you trouble.

<p align="center">
  <a href="https://a842869143-source.github.io/tap-postcard/#en/photo">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="media/post/practice-en.webp">
      <img width="100%" src="media/post/practice-en.gif" alt="Four taps with close-ups. Tap plus, open the album, pick the sunflower, then tap Send.">
    </picture>
  </a>
</p>

These are simulated screens. No calls go out and no settings change. Zoom in for a closer look, or copy a question that tells someone exactly which step you’re on.

## Match the phone they use

When someone says “My screen doesn’t look like that,” start with the buttons they actually see.

1. **[Pick screenshots](https://a842869143-source.github.io/tap-postcard/#en/create).** Use one picture before each tap, up to five per card. You can start with an example.
2. **Mark the spot.** Cover private details like names, notifications and messages. Tap the button to highlight it and write one short instruction.
3. **Try the taps.** Review every screen, close-up and caption. Send the **original PNG** with the text from **Copy instructions**.

Your family can read the picture as it is. To practice, they save the whole picture, then [choose it in the reader](https://a842869143-source.github.io/tap-postcard/#en/open). The QR on a custom card opens the reader. The link alone carries none of the lesson.

[![The squares along the bottom store the tap positions. Open the full example card.](media/post/strip-en.webp)](examples/en/photo.png)

[See the full example card](examples/en/photo.png). Keep the strip of squares along the bottom. Cropping, stickers or heavy compression can make it unreadable. The picture still works as a guide. Ask for the original file to practice again.

## Teach a group

[Print four take-home cards on one A4 sheet](media/post/lesson-cards-en.pdf). Cut them apart so each person can take the lesson they want to practice. Scan the code to return to that lesson, or tap a card in the downloaded PDF.

[Print one sheet with four lessons](https://a842869143-source.github.io/tap-postcard/#en/sheet) or [save the four codes together](examples/en/classroom.png). First visits need internet. For a room with patchy Wi-Fi, bring the [offline kit](https://github.com/a842869143-source/tap-postcard/releases/latest/download/TapPostcard-kit.zip).

Individual cards &nbsp; [Photos](examples/en/photo.png) · [Video calls](examples/en/call.png) · [Text size](examples/en/type.png) · [Alarms](examples/en/alarm.png)

## Check what you share

Draw the masks yourself. They’re painted into both the full picture and the close-ups before export. **Anyone with the image can see everything left uncovered.** Only practice with cards from people you trust. Skip payments, passwords, one-time codes, ID documents and remote access.

<details>
<summary><strong>How can a PNG become an interactive lesson?</strong></summary>

Each step pairs an unmarked screen with a separate, circled close-up. The visible strip along the bottom holds the title, captions, image sizes and tap coordinates. The reader takes the screen from the visible pixels and draws the hint only when you need it. It needs no PNG metadata or server copy.

The strip is readable and unencrypted. Review the instructions before you share a card.

[Picture format](notes/format.md) · [Tests and compression limits](notes/testing.md) · [Design research in Chinese](notes/design.zh-CN.md)

</details>

<details>
<summary><strong>What stays on my device? What can I practice?</strong></summary>

Screenshots and drafts stay in browser memory. Refreshing or closing the tab discards the draft. The app has no account system, analytics or third-party speech service. Read-aloud only uses voices the browser identifies as local. GitHub Pages receives ordinary page requests.

You can practice one tap at a time. The examples may differ from real screens. Gestures, long presses and typing are outside the current scope. The app cannot control your phone. Sharing and saving pictures or opening offline HTML depend on your browser and messaging app.

[Safety and privacy](SECURITY.md)

</details>

<details>
<summary><strong>Local development and contributions</strong></summary>

Use Node.js 22.18+ and npm. A static build is included. Run `npm start` to [preview locally](http://127.0.0.1:4186). To edit the app, run these commands.

```sh
npm ci
npm run dev
```

`npm run build` generates the Pages site in `docs/` and the portable `dist/TapPostcard.html`. We welcome [new lessons, translations and format tests](CONTRIBUTING.md). Reproduce issues with fictional examples to keep family screenshots private.

[Running tests](notes/testing.md) · [Changelog](CHANGELOG.md)

</details>

---

<p align="center">
  <a href="https://a842869143-source.github.io/tap-postcard/#en"><strong>TapPostcard</strong></a> &nbsp;·&nbsp; <a href="https://github.com/a842869143-source/tap-postcard/releases/latest">Downloads</a> &nbsp;·&nbsp; <a href="CONTRIBUTING.md">Contribute</a> &nbsp;·&nbsp; <a href="LICENSE">MIT</a>
</p>
