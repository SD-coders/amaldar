import { ButtonLink } from '../../components/ui/button'
import { container } from './section'

export function FinalCta() {
  return (
    <section aria-labelledby="cta-title" class={`${container} py-12 md:py-[88px]`}>
      <div class="grid-paper flex flex-col items-center gap-5 rounded-lg border border-line bg-surface px-5 py-12 text-center md:px-24 md:py-16">
        <p class="font-mono text-caption text-accent">начните с любого дня</p>
        <h2 id="cta-title" class="max-w-[820px] text-[32px] leading-10 font-medium text-ink sm:text-[44px] sm:leading-12">
          Пять минут — и счёт снова при вас
        </h2>
        <p class="max-w-[540px] text-ink-muted">
          Выберите операцию и решите десять примеров. Дальше станет видно, где именно вы тормозите.
        </p>
        <div class="flex flex-wrap justify-center gap-3 pt-3">
          <ButtonLink href="/practice" class="h-14! px-8!">
            Начать тренировку
          </ButtonLink>
          <ButtonLink href="/register" variant="secondary" class="h-14! px-7!">
            Таблица 10×10
          </ButtonLink>
        </div>
        <p class="font-mono text-xs text-ink-muted">Без карты · 10 примеров · можно закрыть на любом</p>
      </div>
    </section>
  )
}
