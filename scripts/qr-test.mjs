// In-browser reader used only by tests and the offline release check.
import { build } from 'esbuild'
export const decoder = (
  await build({
    stdin: { contents: "export {default as read} from 'qr/decode.js'", resolveDir: process.cwd() },
    bundle: true,
    format: 'iife',
    globalName: 'verifyQr',
    write: false,
  })
).outputFiles[0].text
