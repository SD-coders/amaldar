type FormErrorProps = {
  message?: string
}

export function FormError({ message }: FormErrorProps) {
  // Контейнер с role="alert" есть всегда, чтобы экранный диктор прочитал
  // сообщение, когда оно появится.
  return (
    <p role="alert" class="text-caption text-danger empty:hidden">
      {message}
    </p>
  )
}
