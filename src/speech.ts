import type { Lang } from './model.ts'

export function speech(phrase: string, lang: Lang, fallback: () => void) {
  try {
    const synth = window.speechSynthesis
    const voice = synth.getVoices().find(v => v.localService && v.lang.toLowerCase().startsWith(lang))
    // No implicit fallback to a network synthesizer for personal instructions.
    if (!voice) {
      fallback()
      return
    }
    synth.cancel()
    const request = new SpeechSynthesisUtterance(phrase)
    request.voice = voice
    request.lang = voice.lang
    request.rate = 0.84
    request.onerror = e => {
      if (!['interrupted', 'canceled'].includes(e.error)) fallback()
    }
    synth.speak(request)
  } catch {
    fallback()
  }
}
