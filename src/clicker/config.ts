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

/** Поні за замовчуванням: безкласова, тож класових і персональних навичок не має. */
export const DEFAULT_CHARACTER = 'Поняшка'

/* --- Навички --- */
/** Скільки енергії ульти дає один клік (понад це додають навички). */
export const BASE_ENERGY_PER_CLICK = 1
/** У скільки разів критичний клік більший за звичайний (навички додають зверху). */
export const BASE_CRIT_MULTIPLIER = 2
/** Межа енергії, поки ульти ще немає: щоб шкала не росла безкінечно. */
export const DEFAULT_ENERGY_CAP = 100

/* --- Банер --- */
/** Скільки Іскор коштує одна крутка банера. */
export const PULL_COST_SPARKS = 120

/* --- Таймінги інтерфейсу --- */
/** Як часто перемальовуємо екран і нараховуємо пасивний дохід. */
export const TICK_MS = 200
/** Як часто сам по собі зберігається стан. */
export const AUTOSAVE_MS = 5000
/** Запобіжник: максимум секунд пасивного доходу за один наздогін. */
export const MAX_CATCHUP_SECONDS = 3600
/** Скільки живе цифра, що злітає вгору після кліку. */
export const FLOAT_TEXT_LIFETIME_MS = 900
