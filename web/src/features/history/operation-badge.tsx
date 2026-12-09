import type { SeriesOperation } from './history-data'

const symbols: Record<Exclude<SeriesOperation, 'retry'>, string> = {
  add: '+',
  sub: '−',
  mul: '×',
  div: '÷',
  mixed: '±',
}

function RetryIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M3 12a9 9 0 1 0 3-6.7" />
      <path d="M3 4v5h5" />
    </svg>
  )
}

// Значок операции серии. Название серии рядом уже говорит то же словами, поэтому значок скрыт от скринридера.
export function OperationBadge({ operation }: { operation: SeriesOperation }) {
  return (
    <span
      aria-hidden="true"
      class="inline-flex size-7 items-center justify-center rounded-md bg-subtle font-mono text-label text-ink-muted"
    >
      {operation === 'retry' ? <RetryIcon /> : symbols[operation]}
    </span>
  )
}
