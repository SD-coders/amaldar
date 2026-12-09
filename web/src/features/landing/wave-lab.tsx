import { Eyebrow, SectionHeading, container } from './section'
import { WaveTable, type WaveVariant } from './time-table-mockup'

const variants: Array<{ id: WaveVariant; name: string; note: string }> = [
  { id: 'ridge', name: 'Гребень', note: 'узкая яркая полоса' },
  { id: 'double', name: 'Двойная', note: 'два прохода за цикл' },
  { id: 'ripple', name: 'Круги', note: 'фронт идёт дугой от угла' },
]

export function WaveLab() {
  return (
    <section aria-labelledby="wave-lab-title" class={`${container} flex flex-col gap-12 py-16 md:py-24`}>
      <div class="flex flex-col gap-4 md:max-w-[560px]">
        <Eyebrow>эксперимент</Eyebrow>
        <SectionHeading id="wave-lab-title">Варианты волны</SectionHeading>
        <p class="leading-[25px] text-ink-muted">
          Та же таблица с другим рисунком и скоростью подсветки. Основной вариант остался выше, в блоке «Как это
          работает».
        </p>
      </div>

      <div class="grid gap-8 md:grid-cols-2 xl:gap-6">
        {variants.map((item) => (
          <div key={item.id} class="flex flex-col gap-3">
            <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <h3 class="font-medium text-ink">{item.name}</h3>
              <span class="font-mono text-caption text-ink-muted">{item.note}</span>
            </div>
            <WaveTable variant={item.id} label={`Таблица 10×10, вариант «${item.name}»`} />
          </div>
        ))}
      </div>
    </section>
  )
}
