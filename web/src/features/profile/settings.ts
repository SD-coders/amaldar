export type TrainingSettings = {
  exampleSeconds: 5 | 10
  lives: 1 | 3 | 5
  showRecent: boolean
}

export const DEFAULT_SETTINGS: TrainingSettings = { exampleSeconds: 10, lives: 3, showRecent: true }

const STORAGE_KEY = 'amaldar.settings'

// Читает настройки из localStorage. Каждое поле проверяется отдельно,
// непригодное значение заменяется значением по умолчанию.
export function loadSettings(): TrainingSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_SETTINGS }

    const data: unknown = JSON.parse(raw)
    if (typeof data !== 'object' || data === null) return { ...DEFAULT_SETTINGS }
    const { exampleSeconds, lives, showRecent } = data as Record<string, unknown>

    return {
      exampleSeconds: exampleSeconds === 5 || exampleSeconds === 10 ? exampleSeconds : DEFAULT_SETTINGS.exampleSeconds,
      lives: lives === 1 || lives === 3 || lives === 5 ? lives : DEFAULT_SETTINGS.lives,
      showRecent: typeof showRecent === 'boolean' ? showRecent : DEFAULT_SETTINGS.showRecent,
    }
  } catch {
    // localStorage бывает недоступен, а в нём может лежать чужой JSON.
    return { ...DEFAULT_SETTINGS }
  }
}

export function saveSettings(settings: TrainingSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // Не сохранили: в следующий раз будут настройки по умолчанию.
  }
}
