# Releases

## 1.4.0

- [Family plans](https://a842869143-source.github.io/tap-postcard/#en/plan/camera,favorite,photo) combine one to four built-in tasks in any order. Choose a preset, share a single link or save an invitation image. Return to each unfinished task in this tab, repeat selected tasks or copy a note to family.
- The offline reader recognizes a plan invitation or one of the two four-code sheets on a single device. Instructions from a v1 practice card still come from its strip. The public handout reader never follows a decoded URL.
- [Teach](https://a842869143-source.github.io/tap-postcard/#en/plan/camera,favorite,photo/class) opens a question for each of the 28 built-in steps. Reveal a close-up, switch lessons, print just the chosen guides or finish with a QR code. A presentation does not give practice credit.
- [Gestures](https://a842869143-source.github.io/tap-postcard/#en/gestures) adds a hold, a swipe, a brightness slider and a two-finger zoom on pictures. Each has a pausable, three-part demo, keyboard support and a single-click alternative.
- [Scam safety](https://a842869143-source.github.io/tap-postcard/#en/safety) offers four fictional situations with explanations, private retries and a one-page printable reminder. See [sources and scope](notes/safety.md).
- Crop an individual screenshot by dragging, selecting corners or adjusting edges. Positions and covers move with the crop. Check any tap outside the selection and use undo to recover a previous step.
- A new indoor illustration distinguishes the two home sets. Help shows the app version and offline availability. The README, walkthrough and kit cover both languages.
- Fixed missed startup links, a mark on the edge of an exported frame, out-of-range dimensions on a second export, repeated presenter key presses and navigation during selected retries. No new runtime dependency or change to the v1 wire format.

## 1.3.1

- The button under a paused family link now describes the actual practice destination. For example, [Bus 12, step 3](https://a842869143-source.github.io/tap-postcard/#en/bus/watch/3) shows the third step and starts a new learner at step 1.
- A short review keeps its own numbering. If you chose steps 2 and 4, watching chapter 4 offers to resume at step 2 of that review.
- Added regression checks for both languages, a full lesson and a nonconsecutive review. The PNG format and classroom materials are unchanged.

## 1.3.0

- [Going out](https://a842869143-source.github.io/tap-postcard/#en/outing) adds four fictional lessons about weather, bus times, the camera and saving favorites. Eight bilingual tasks now cover 28 taps per language. No camera or location permission is requested.
- Practice directly in the close-up and get more specific hints after a missed tap. Each set remembers one unfinished task in this tab. The finish screen explains what happened in the picture and offers another task without starting it.
- Built-in help messages point at a [paused step](https://a842869143-source.github.io/tap-postcard/#en/bus/watch/3). Private messages omit the screenshot, caption, title and link.
- Duplicate steps, undo or redo changes, and apply a cover to matching screenshots in one confirmed action. The editor warns when a cover hides the marked spot. Check every screen and caption before sharing.
- Print one guide, a set of four or use the eight-page handbook. The public PDF cards and handouts support both taps and scans. The offline kit includes two sets of classroom sheets, guides, editable PNGs and GIFs in both languages.
- PNG encoding can run in a short-lived worker. Browsers without that support keep the original export path. The picture format is still v1. The web manifest adds launcher artwork and three shortcuts for supporting devices.

## 1.2.0

- [Watch a demo](https://a842869143-source.github.io/tap-postcard/#en/photo/watch) with a moving hand, focus ring, close-up and controls for speed, pause and step selection. Return to your original practice step. Reduced motion starts paused. Watching alone never marks a task complete.
- Choose any steps after practice. Try just those steps with the circles off, or export a separate PNG that opens in the same reader as a full card.
- Share a demo link or practice link for built-in lessons. Create an animated GIF locally for any reviewed lesson. GIFs play in an image viewer. The original PNG is still required for interactive import.
- Paste a picture in the reader. A separate message for GIFs explains which file to request.
- The home screen now uses the garden illustration from the repository. The release kit includes eight GIFs, both one-tap sunflower samples and cut-out lesson cards.
- The picture format stays at version 1. Cards from previous releases still work.

## 1.1.0

- [Open the redesigned app](https://a842869143-source.github.io/tap-postcard/#en). Choose a practice stamp, open a picture or make one for a family member. The same illustrated tasks appear on the home screen, print sheet and exported cards.
- Read one instruction alongside the practice phone. On smaller screens the controls move below the picture. The zoom target stays aligned as the dialog changes size.
- Completed public tasks show a check for this visit. Reloading clears these marks along with unsaved drafts.
- Preview and redact a picture side by side with the step editor on wider screens. The offline file includes the new artwork and local font subsets.
- Existing v1 pictures, QR destinations and public links still work. Send the full original image to keep the data strip readable.

[中文首页](https://a842869143-source.github.io/tap-postcard/#zh) · [中文界面](media/home-zh.png) · [English preview](media/home-en.png)

## 1.0.0

- Create a picture from one to five screenshots. Mark taps, cover details, reorder screenshots and preview a practice run.
- Share a readable PNG whose visible strip carries text and tap coordinates. Open the picture locally and reuse it as an editable starting point.
- Practice with cues, hide the circles, retry tricky steps or copy a question. Local text-to-speech is optional.
- Try four illustrated phone tasks in simplified Chinese or English. Print all four links as one A4 handout.
- Use GitHub Pages or the standalone HTML. Only a public shell is cached for offline use.
- Some cropped or heavily compressed images cannot be imported. Use the original picture. No physical messaging client compatibility is implied.
