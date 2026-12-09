import { Eyebrow, SectionHeading, container } from './section'
import { TimeTableMockup } from './time-table-mockup'

const steps = [
  { title: 'Выберите операцию', text: 'Сложение, вычитание, умножение, деление — по одной или все сразу.' },
  { title: 'Решайте десять примеров', text: 'Десять секунд на ответ. Меню и графики скрыты, пока серия не закончится.' },
  { title: 'Разберите ошибки', text: 'Примеры, где вы ошибались или думали дольше, возвращаются, пока не станут быстрыми.' },
]

export function HowItWorks() {
  return (
    <section
      id="how"
      aria-labelledby="how-title"
      class={`${container} flex scroll-mt-4 flex-col gap-12 py-16 md:pt-[104px] md:pb-24 xl:flex-row xl:items-center xl:justify-between xl:gap-20`}
    >
      <div class="flex flex-col gap-6 xl:w-[440px] xl:shrink-0">
        <Eyebrow>как проходит тренировка</Eyebrow>
        <SectionHeading id="how-title">Десять примеров. Пять минут.</SectionHeading>
        <p class="leading-[25px] text-ink-muted">
          На экране только пример, таймер и последние ответы. Никаких уровней, серий дней и поздравлений — считать
          проще, когда ничего не отвлекает.
        </p>
        <ol>
          {steps.map((step, index) => (
            <li key={step.title} class="flex gap-5 border-b border-grid py-5">
              <span class="font-mono text-caption text-accent">{String(index + 1).padStart(2, '0')}</span>
              <div class="flex flex-1 flex-col gap-1.5">
                <h3 class="font-medium text-ink">{step.title}</h3>
                <p class="text-label text-ink-muted">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <TimeTableMockup />
    </section>
  )
}
