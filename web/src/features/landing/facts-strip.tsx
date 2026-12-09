import { container } from './section'

const facts = ['3–5 минут в день', 'без рекламы и наград', 'цифры одной ширины', 'телефон и компьютер']

export function FactsStrip() {
  return (
    <section aria-label="Коротко о сервисе" class="bg-subtle">
      <ul class={`${container} grid grid-cols-2 gap-x-6 gap-y-3 py-6 md:flex md:h-[76px] md:items-center md:justify-between md:py-0`}>
        {facts.map((fact) => (
          <li key={fact} class="font-mono text-caption text-ink-muted">
            {fact}
          </li>
        ))}
      </ul>
    </section>
  )
}
