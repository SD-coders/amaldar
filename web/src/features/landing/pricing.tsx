import { ButtonLink } from '../../components/ui/button'
import { cn } from '../../lib/cn'
import { Eyebrow, SectionHeading, container } from './section'

const rows = [
  { name: 'Серии в день', free: '3 серии', paid: 'без ограничений' },
  { name: 'Таблица 10×10', free: 'только время', paid: 'время и ошибки' },
  { name: 'Разбор ошибок', free: 'последние 3 тренировки', paid: 'все 10 и связанные пары' },
  { name: 'История', free: '7 дней', paid: 'вся' },
  { name: 'Реклама и награды', free: 'нет', paid: 'нет' },
]

// Колонки: название строки, бесплатно, подписка
const columns = 'grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] gap-x-3 sm:gap-x-6 xl:grid-cols-[392px_340px_340px]'

export function Pricing() {
  return (
    <section id="pricing" aria-labelledby="pricing-title" class="bg-subtle">
      <div class={`${container} flex flex-col gap-12 py-16 md:pt-24 md:pb-[88px]`}>
        <div class="flex flex-col gap-4 md:max-w-[560px]">
          <Eyebrow>стоимость</Eyebrow>
          <SectionHeading id="pricing-title">Первый подход — бесплатно</SectionHeading>
          <p class="leading-[25px] text-ink-muted">
            Дальше — подписка, если счёт станет привычкой. Одна цена, без пакетов, годовых обязательств и рекламы.
          </p>
        </div>

        <div role="table" aria-label="Сравнение тарифов" class="flex flex-col">
          <div role="row" class={cn(columns, 'items-end border-b border-line pb-5')}>
            <span role="columnheader" class="font-mono text-xs text-ink-muted">
              что входит
            </span>
            <div role="columnheader" class="flex flex-col gap-1">
              <span class="font-medium text-ink">Бесплатно</span>
              <span class="flex flex-wrap items-end gap-x-2">
                <span class="font-mono text-[24px] leading-[37px] font-medium text-ink sm:text-[34px]">0 ₸</span>
                <span class="font-mono text-xs text-ink-muted">без карты</span>
              </span>
            </div>
            <div role="columnheader" class="flex flex-col gap-1">
              <span class="font-medium text-ink">Подписка</span>
              <span class="flex flex-wrap items-end gap-x-2">
                <span class="font-mono text-[24px] leading-[37px] font-medium text-accent sm:text-[34px]">990 ₸</span>
                <span class="font-mono text-xs text-ink-muted">в месяц</span>
              </span>
            </div>
          </div>

          {rows.map((row) => (
            <div key={row.name} role="row" class={cn(columns, 'items-center border-b border-grid py-4')}>
              <span role="rowheader" class="text-label text-ink-muted">
                {row.name}
              </span>
              <span role="cell" class="text-label text-ink">
                {row.free}
              </span>
              <span role="cell" class="text-label text-ink">
                {row.paid}
              </span>
            </div>
          ))}

          {/* В узких колонках подписи кнопок переносятся, поэтому до md кнопки идут друг под другом. */}
          <div class={cn(columns, 'items-center pt-6 max-md:grid-cols-1 max-md:gap-y-3')}>
            <p class="font-mono text-xs text-ink-muted max-md:order-last">
              подписку можно закрыть в любой день
            </p>
            <ButtonLink href="/register" variant="secondary" class="px-4! text-[15px]!">
              Начать бесплатно
            </ButtonLink>
            <ButtonLink href="/register" class="px-4! text-[15px]!">
              Подписаться за 990 ₸
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  )
}
