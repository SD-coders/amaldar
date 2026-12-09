import { container } from './section'

const linkClass =
  'rounded-sm text-label text-ink hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'

const columns = [
  {
    title: 'Приложение',
    links: [
      { href: '/app', label: 'Главная' },
      { href: '/practice', label: 'Тренировка' },
      { href: '/table', label: 'Таблица 10×10' },
      { href: '/history', label: 'История' },
    ],
  },
  {
    title: 'О проекте',
    links: [
      { href: '#how', label: 'Как это работает' },
      { href: '#mistakes', label: 'Разбор ошибок' },
      { href: '#pricing', label: 'Стоимость' },
    ],
  },
]

export function LandingFooter() {
  return (
    <footer class="border-t border-grid">
      <div class={`${container} flex flex-col gap-8 pt-12 pb-11`}>
        <div class="flex flex-col gap-10 md:flex-row md:justify-between">
          <div class="flex flex-col gap-2.5 md:w-[280px]">
            <span class="text-xl font-medium text-ink">amaldar</span>
            <p class="text-caption text-ink-muted">
              Тренажёр устного счёта для взрослых. Тетрадь в клетку, синие чернила, красный только для ошибок.
            </p>
          </div>

          <div class="grid grid-cols-2 gap-6 md:flex md:gap-0">
            {columns.map((column) => (
              <nav key={column.title} aria-label={column.title} class="flex flex-col gap-2.5 md:w-[200px]">
                <h2 class="font-mono text-xs font-normal text-ink-muted">{column.title}</h2>
                {column.links.map((link) => (
                  <a key={link.href} href={link.href} class={linkClass}>
                    {link.label}
                  </a>
                ))}
              </nav>
            ))}
          </div>
        </div>

        <div class="flex items-center justify-between gap-4 border-t border-grid pt-4 font-mono text-xs">
          <p class="text-ink-muted">© amaldar · без наград, уровней и рекламы</p>
          <p aria-hidden="true" class="shrink-0 text-accent">
            + − × ÷
          </p>
        </div>
      </div>
    </footer>
  )
}
