import { cn } from '../lib/cn'

type AvatarProps = {
  emoji?: string
  // Имя, из которого берём букву, если эмодзи не выбран.
  name: string
  size?: 'sm' | 'lg'
}

const sizes = {
  sm: { box: 'size-7 rounded-sm', letter: 'text-label', emoji: 'text-base' },
  lg: { box: 'size-16 rounded-md', letter: 'text-[28px] leading-9', emoji: 'text-[36px]' },
}

export function Avatar({ emoji, name, size = 'sm' }: AvatarProps) {
  const style = sizes[size]
  // Имя может начинаться с эмодзи: charAt разрезал бы его пополам.
  const letter = (Array.from(name)[0] ?? '').toUpperCase()

  return (
    <span
      aria-hidden="true"
      class={cn(
        'flex shrink-0 items-center justify-center font-medium',
        style.box,
        emoji
          ? cn('border border-line bg-surface leading-none', style.emoji)
          : cn('bg-accent text-on-accent', style.letter),
      )}
    >
      {emoji || letter}
    </span>
  )
}
