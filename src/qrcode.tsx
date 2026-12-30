import { qrMatrix } from './postcard.ts'

export function Code({ url }: { url: string }) {
  const matrix = qrMatrix(url)
  let path = ''
  matrix.forEach((row, y) =>
    row.forEach((dot, x) => {
      if (dot) path += 'M' + x + ' ' + y + 'h1v1h-1Z'
    }),
  )
  return (
    <svg
      viewBox={'0 0 ' + matrix.length + ' ' + matrix.length}
      width="168"
      height="168"
      class="qr"
      aria-hidden="true"
    >
      <rect width="100%" height="100%" fill="white" />
      <path fill="#18274b" shape-rendering="crispEdges" d={path} />
    </svg>
  )
}
