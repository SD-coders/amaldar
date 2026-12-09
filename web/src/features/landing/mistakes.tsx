import { ButtonLink } from '../../components/ui/button'
import { PairReviewMockup } from './pair-review-mockup'
import { Eyebrow, SectionHeading, container } from './section'

export function Mistakes() {
  return (
    <section id="mistakes" aria-labelledby="mistakes-title" class="scroll-mt-0 bg-ink">
      <div class={`${container} flex flex-col gap-12 py-16 md:py-24 xl:flex-row xl:items-center xl:justify-between xl:gap-20`}>
        <div class="flex flex-col gap-6 xl:w-[440px] xl:shrink-0">
          <Eyebrow class="text-[#afb6d2]">разбор ошибок</Eyebrow>
          <SectionHeading id="mistakes-title" class="text-on-accent">
            Ошибка остаётся на экране, пока вы её не разберёте
          </SectionHeading>
          <p class="leading-[25px] text-[#afb6d2]">
            После серии amaldar собирает примеры, где вы ошиблись или думали дольше обычного. Не «плохая серия», а
            список пар, которые стоит повторить.
          </p>
          <div class="flex flex-col gap-4 pt-2">
            <div class="h-px bg-white/[0.18]" />
            <p class="font-mono text-caption text-[#afb6d2]">
              Красный занят только ошибками. Рядом всегда есть значок и текст.
            </p>
          </div>
          <div>
            <ButtonLink href="/register" class="h-[52px]! bg-page! px-7! text-[15px]! text-ink! hover:bg-subtle!">
              Посмотреть пример разбора
            </ButtonLink>
          </div>
        </div>

        <PairReviewMockup />
      </div>
    </section>
  )
}
