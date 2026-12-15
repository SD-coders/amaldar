import { operations, type Operation } from './example.ts'

const STORAGE_KEY = 'amaldar.operations'

// Разбирает параметр ops вида "add,multiply". Возвращает null, если параметра
// нет, он пустой или в нём есть неизвестная операция.
export function parseOperations(value: string | null | undefined): Operation[] | null {
  if (!value) return null

  const parts = value.split(',')
  if (parts.some((part) => !operations.includes(part as Operation))) return null

  // Порядок как в operations, без повторов.
  return operations.filter((operation) => parts.includes(operation))
}

// Адрес тренировки с выбранными операциями. Если выбраны все, параметр не нужен.
export function practiceHref(selected: Operation[], mode?: 'review') {
  const path = mode === 'review' ? '/practice?mode=review' : '/practice'
  if (selected.length === 0 || selected.length === operations.length) return path
  return `${path}${mode ? '&' : '?'}ops=${selected.join(',')}`
}

export function loadSavedOperations(): Operation[] {
  try {
    return parseOperations(localStorage.getItem(STORAGE_KEY)) ?? operations
  } catch {
    // localStorage бывает недоступен, например при запрете cookie.
    return operations
  }
}

export function saveOperations(selected: Operation[]) {
  try {
    localStorage.setItem(STORAGE_KEY, selected.join(','))
  } catch {
    // Не запомнили выбор: в следующий раз будут все операции.
  }
}
