import type { ComponentChildren } from 'preact'

type AuthLayoutProps = {
  preview: ComponentChildren
  children: ComponentChildren
}

export function AuthLayout({ preview, children }: AuthLayoutProps) {
  return (
    <main class="min-h-dvh bg-page xl:grid xl:grid-cols-[640px_1fr]">
      <section class="flex min-h-dvh items-center justify-center px-6 py-12">{children}</section>

      {/* Декоративный пример: скрыт на узких экранах и от скринридеров */}
      <aside class="hidden xl:block" aria-hidden="true">
        {preview}
      </aside>
    </main>
  )
}
