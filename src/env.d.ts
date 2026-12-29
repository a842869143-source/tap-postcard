declare module '*.svg' {
  const src: string
  export default src
}

declare module '*.webp' {
  const src: string
  export default src
}

declare module 'gifenc' {
  type Palette = number[][]
  export function GIFEncoder(): {
    writeFrame(
      indices: Uint8Array,
      width: number,
      height: number,
      options: { palette: Palette; delay: number; repeat?: number; dispose?: number },
    ): void
    finish(): void
    bytes(): Uint8Array<ArrayBuffer>
  }
  export function quantize(
    data: Uint8ClampedArray,
    colors: number,
    options?: { format: 'rgb565' | 'rgb444' },
  ): Palette
  export function applyPalette(
    data: Uint8ClampedArray,
    palette: Palette,
    format?: 'rgb444' | 'rgb565',
  ): Uint8Array
}
