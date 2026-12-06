/* Повідомлення про помилки зрозумілою мовою.
   Appwrite повертає type на кшталт 'user_invalid_credentials'. */

const MESSAGES: Record<string, string> = {
  user_already_exists: 'Такий email уже зареєстровано — спробуйте увійти.',
  user_email_already_exists: 'Такий email уже зареєстровано — спробуйте увійти.',
  user_invalid_credentials: 'Невірний email або пароль.',
  user_blocked: 'Акаунт заблоковано.',
  user_password_mismatch: 'Паролі не збігаються.',
  password_recently_used: 'Цей пароль уже використовувався — візьміть інший.',
  password_personal_data: 'Пароль не має містити ваш email чи ім’я.',
  general_rate_limit_exceeded: 'Забагато спроб. Зачекайте хвилину й спробуйте ще раз.',
  general_argument_invalid: 'Перевірте email і пароль: пароль має бути не коротшим за 8 символів.',
  user_session_already_exists: 'Ви вже увійшли.',
  project_unknown: 'Невірний projectId у public/appwrite-config.js.',
  general_access_forbidden: 'Appwrite не впізнав домен. Додайте його в Settings → Platforms → Web App.',
}

/** Схоже на AppwriteException, але без залежності від самого SDK. */
interface MaybeAppwriteError {
  type?: unknown
  code?: unknown
  message?: unknown
}

export function describeError(error: unknown): string {
  const details = (error ?? {}) as MaybeAppwriteError
  const type = typeof details.type === 'string' ? details.type : ''
  if (type && MESSAGES[type]) return MESSAGES[type]

  if (details.code === 401) return 'Потрібно увійти.'
  if (details.code === 404) return 'Не знайдено: перевірте databaseId і таблиці в налаштуваннях.'

  const message = typeof details.message === 'string' ? details.message : ''
  if (message.includes('Failed to fetch') || message.includes('NetworkError')) {
    return 'Немає зв’язку з Appwrite. Перевірте інтернет і endpoint у налаштуваннях.'
  }
  return message || 'Невідома помилка Appwrite.'
}
