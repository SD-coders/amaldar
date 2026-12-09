import { ButtonLink } from '../../components/ui/button'
import { TrainingCardMockup } from './training-card-mockup'
import { container } from './section'

export function Hero() {
  return (
    <section class={`${container} flex flex-col gap-12 pt-12 pb-16 md:pt-[84px] md:pb-24 xl:flex-row xl:items-center xl:justify-between xl:gap-20`}>
      <div class="flex flex-col gap-6 xl:w-[520px] xl:shrink-0">
        <p class="font-mono text-caption text-ink-muted">тренажёр устного счёта · 3–5 минут в день</p>
        <h1 class="text-[40px] leading-[44px] font-medium text-ink sm:text-[56px] sm:leading-[60px]">
          Устный счёт возвращается за пять минут в день
        </h1>
        <p class="text-lg leading-[27px] text-ink-muted">
          Спокойный тренажёр для взрослых: один пример за раз, десять секунд на ответ и честный разбор ошибок. Без
          персонажей, наград и уровней.
        </p>
        <div class="flex flex-wrap gap-3 pt-2">
          <ButtonLink href="/practice" class="h-14! px-8!">
            Начать тренировку
          </ButtonLink>
          <ButtonLink href="#how" variant="secondary" class="h-14! px-7!">
            Как это работает
          </ButtonLink>
        </div>
        <p class="font-mono text-caption text-ink-muted">Бесплатно · без карты · серия из 10 примеров</p>
      </div>

      <TrainingCardMockup />
    </section>
  )
}
