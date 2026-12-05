/* Усі «магічні числа» клікера в одному місці. */

/** Ціна Іскри в бітсах: перші 10 по 1000, наступні 10 по 1500, далі 2250 і т.д. */
export const SPARK_BASE_COST = 1000
export const SPARK_COST_GROWTH = 1.5
export const SPARKS_PER_TIER = 10

/** Скільки копій попереднього покращення треба, щоб відкрити наступне. */
export const UNLOCK_PREVIOUS_COUNT = 10

/** Попереджаємо про погіршення, якщо в діючого бусту лишилося більше 10% часу. */
export const DOWNGRADE_WARNING_TIME_SHARE = 0.10

/** Скільки кліків за секунду припускаємо, коли рахуємо ціну бусту. */
export const ASSUMED_CLICKS_PER_SECOND = 2

/** Ключ у localStorage. */
export const SAVE_KEY = 'ponyClickerSave_v2'

/** Персонаж за замовчуванням. Поки що це лише ім'я — вигляд і бонуси згодом. */
export const DEFAULT_CHARACTER = 'Поняшка'

/* --- Таймінги інтерфейсу --- */
/** Як часто перемальовуємо екран і нараховуємо пасивний дохід. */
export const TICK_MS = 200
/** Як часто сам по собі зберігається стан. */
export const AUTOSAVE_MS = 5000
/** Запобіжник: максимум секунд пасивного доходу за один наздогін. */
export const MAX_CATCHUP_SECONDS = 3600
/** Скільки живе цифра, що злітає вгору після кліку. */
export const FLOAT_TEXT_LIFETIME_MS = 900
