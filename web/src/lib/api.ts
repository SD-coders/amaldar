// Коды ошибок, которые сервер сейчас возвращает в теле {"error": "..."}.
export type ApiErrorCode =
  | 'invalid_email'
  | 'invalid_password'
  | 'email_taken'
  | 'invalid_credentials'
  | 'authentication_required'
  | 'invalid_name'
  | 'invalid_nickname'
  | 'invalid_avatar'
  | 'nickname_taken'
  | 'internal_error'
  // Коды клиента: запрос не дошёл до сервера или ответ нельзя разобрать.
  | 'network_error'
  | 'unexpected_response'

export class ApiError extends Error {
  readonly code: ApiErrorCode | (string & {})
  readonly status: number

  constructor(code: string, status: number) {
    super(code)
    this.name = 'ApiError'
    this.code = code
    this.status = status
  }
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export async function request<T>(
  method: Method,
  path: string,
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const init: RequestInit = { method, signal, headers: { Accept: 'application/json' } }
  if (body !== undefined) {
    init.headers = { ...init.headers, 'Content-Type': 'application/json' }
    init.body = JSON.stringify(body)
  }

  let response: Response
  try {
    response = await fetch(`/api${path}`, init)
  } catch {
    throw new ApiError('network_error', 0)
  }

  if (!response.ok) {
    throw new ApiError(await readErrorCode(response), response.status)
  }
  if (response.status === 204) {
    return undefined as T
  }
  try {
    return (await response.json()) as T
  } catch {
    throw new ApiError('unexpected_response', response.status)
  }
}

async function readErrorCode(response: Response): Promise<string> {
  try {
    const data: unknown = await response.json()
    if (data && typeof data === 'object' && 'error' in data && typeof data.error === 'string') {
      return data.error
    }
  } catch {
    // Тело не JSON: например, прокси вернул HTML-страницу.
  }
  return response.status >= 500 ? 'internal_error' : 'unexpected_response'
}

export const api = {
  get: <T>(path: string, signal?: AbortSignal) => request<T>('GET', path, undefined, signal),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, body),
}
