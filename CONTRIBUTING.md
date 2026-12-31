# Contributing to TapPostcard

A useful first contribution is a small, reproducible improvement that makes one tap easier to learn. Issues and pull requests in Chinese or English are welcome.

## Protect the people you are helping

Use the fictional lessons or original illustrations. Keep family pictures, phone numbers, account names, screenshots of private apps, recordings and real messages out of public issues, fixtures and commits. Do not request a person's original image when debugging an import. Reproduce the problem with a fictional card compressed the same way.

## Pick a small change

- **Test a delivery path.** Save a built-in picture. Recompress it with a messaging app or local editor. Report the input and output dimensions, browser, format and whether the card opened.
- **Improve an instruction.** Explain the action with one short sentence. Avoid jargon, shaming, countdowns and forced sharing.
- **Build a safe lesson.** Start with one ordinary task. Draw synthetic screens in `src/lessons.ts` or `src/outing.ts` with the shared phone art. Keep each four-task set in `src/model.ts` aligned with its sprite, sheet and kit. Update the task names, count, completion note, hit zones in `src/targets.ts` and optional outlines in `src/cues.ts`. Add a question for every step in `src/classroom-steps.ts`. Add real touch points and adjacent misses to the journey or outing tests. Check both languages, print, motion preferences and large text.
- **Improve a gesture.** Include a single-click alternative, keyboard access and a reduced-motion demonstration. Check that pausing also stops the illustration. For safety prompts follow the [sources and review notes](notes/safety.md).
- **Translate or improve accessibility.** Check the complete path from an incoming link to the final independent attempt. Include the generated picture and classroom sheet.
- **Improve the format.** Keep a reader for published versions, use documented bounds and add a round-trip test. The reader must never navigate to a URL, execute code or post data from a card.

## Check the submission

Use Node 22.18+ with npm. Run `npm ci`, then `npm run dev`. See [testing](notes/testing.md) for browsers. Before submitting, run `npm run format` and `npm run check`. Include changes to the published build in `docs/` when application code changes. The repository uses this folder for its static GitHub Pages site.

Explain what you tested, what still needs a real device and how to reproduce the behavior. Marketing materials and examples use only the synthetic screens. Generate the sample gallery with `npm run examples`. If a route or printed layout changes, run `npm run verify:materials` with Poppler installed. It checks rendered QR targets and real PDF annotations.

By contributing, you agree to license your contribution under the project's [MIT license](LICENSE).
